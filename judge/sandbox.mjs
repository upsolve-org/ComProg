import { spawn } from 'node:child_process'
import { access, readFile } from 'node:fs/promises'

// One throwaway container per submission: compile once, then run every test in it.
// Expected outputs are compared here and never enter the container. Time and memory
// are read from the container's cgroup, where student code cannot tamper with them.

const IMAGE = process.env.SANDBOX_IMAGE || 'comprog-sandbox'
const LABEL = 'comprog-judge=1'
const CGROUP_ROOT = '/sys/fs/cgroup'
const PROG_DIR = '/tmp/.prog'
const WORK_DIR = '/tmp/work'
const MB = 1024 * 1024
const COMPILE = { memory: 512, cpu: 15, wall: 30, output: MB }
const LIMITS = {
  python: { memory: 256, cpu: 5 },
  cpp: { memory: 256, cpu: 2 }
}
const PROGRAM = {
  python: { file: PROG_DIR + '/main.py', command: ['python3', '-I', '-B', PROG_DIR + '/main.py'] },
  cpp: { file: PROG_DIR + '/main.cpp', command: [PROG_DIR + '/main'] }
}
const RESET_SCRIPT = [
  'for _ in 1 2; do',
  '  for p in /proc/[0-9]*; do',
  '    pid=${p#/proc/}',
  '    case "$pid" in 1|"$$") continue ;; esac',
  '    kill -9 "$pid" 2>/dev/null || true',
  '  done',
  'done',
  'for f in /tmp/* /tmp/.[!.]* /tmp/..?*; do',
  '  [ -e "$f" ] || [ -L "$f" ] || continue',
  '  [ "$f" = /tmp/.prog ] && continue',
  '  if [ -d "$f" ] && [ ! -L "$f" ]; then chmod -R u+rwx "$f" 2>/dev/null || true; fi',
  '  rm -rf "$f"',
  'done',
  'mkdir -p ' + WORK_DIR
].join('\n')

function docker(args, { input, output = MB, onData } = {}) {
  return new Promise(resolve => {
    const child = spawn('docker', args)
    const out = [], err = []
    let bytes = 0, overflow = false
    const collect = list => chunk => {
      bytes += chunk.length
      if (bytes > output) {
        if (!overflow) onData?.('overflow')
        overflow = true
      } else list.push(chunk)
    }
    child.stdout.on('data', collect(out))
    child.stderr.on('data', collect(err))
    child.stdin.on('error', () => {}) // The program may exit without reading its input.
    child.on('error', error => resolve({ exit: -1, stdout: '', stderr: error.message, overflow }))
    child.on('close', exit => resolve({
      exit, overflow, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8')
    }))
    child.stdin.end(input ?? '')
  })
}

async function must(args, options) {
  const result = await docker(args, options)
  if (result.exit !== 0) throw new Error('docker ' + args[0] + ' failed: ' + result.stderr.slice(0, 500))
  return result.stdout.trim()
}

const field = (text, name) => Number(new RegExp('^' + name + ' (\\d+)', 'm').exec(text)?.[1] ?? 0)

export function cgroupCandidates(id, root = CGROUP_ROOT) {
  return [
    `${root}/system.slice/docker-${id}.scope/`,
    `${root}/docker/${id}/`
  ]
}

export async function resolveCgroupDir(id, {
  root = CGROUP_ROOT,
  exists = async path => { await access(path); return true }
} = {}) {
  for (const dir of cgroupCandidates(id, root)) {
    try {
      if (await exists(dir + 'cpu.stat')) return dir
    } catch { /* Try the next Docker cgroup driver layout. */ }
  }
  throw new Error('cgroup directory not found for container ' + id)
}

async function usage(id, dir) {
  const base = dir ?? await resolveCgroupDir(id)
  const [cpu, memory] = await Promise.all([
    readFile(base + 'cpu.stat', 'utf8'), readFile(base + 'memory.events', 'utf8')
  ])
  return { cpu: field(cpu, 'usage_usec') / 1e6, oom: field(memory, 'oom_kill') }
}

// Runs one command in the sandbox under a CPU budget, with a wall clock for idle programs.
export async function execute(id, command, {
  cpu, wall = cpu * 2 + 10, input, output, workdir = WORK_DIR, cgroupDir,
  runDocker = docker, readUsage = usage, pollMs = 50
}) {
  const before = await readUsage(id, cgroupDir)
  const started = Date.now()
  let stopped
  let finished = false
  let killPromise = null
  const stop = reason => {
    if (stopped || finished) return
    stopped = reason
    killPromise = runDocker(['kill', id])
  }
  let checking = false
  const timer = setInterval(async () => {
    if (checking || finished || stopped) return
    checking = true
    try {
      const current = await readUsage(id, cgroupDir)
      if (finished || stopped) return
      if (current.cpu - before.cpu > cpu || Date.now() - started > wall * 1000) stop('time_limit')
    } catch { /* The container is already gone. */ }
    finally { checking = false }
  }, pollMs)
  let result
  try {
    result = await runDocker(['exec', '-i', '-w', workdir, id, ...command], {
      input, output, onData: () => stop('output_limit')
    })
  } finally {
    finished = true
    clearInterval(timer)
  }
  if (killPromise) await killPromise
  if (stopped) return { status: stopped }
  const after = await readUsage(id, cgroupDir) // Throws when the sandbox died, which is our fault, not the student's.
  const seconds = after.cpu - before.cpu
  if (after.oom > before.oom) return { status: 'memory_limit' }
  if (seconds > cpu) return { status: 'time_limit' }
  return { status: result.exit === 0 ? 'ok' : 'runtime_error', seconds, stdout: result.stdout, stderr: result.stderr }
}

async function resetSandbox(id) {
  await must(['exec', id, 'sh', '-c', RESET_SCRIPT])
}

export function sanitize(diagnostic, code) {
  const source = code.replace(/\r\n/g, '\n').split('\n')
  const lines = diagnostic.replace(/\r\n/g, '\n').replace(/\x1b\[[0-9;]*m/g, '').split('\n')
  const kept = []
  for (const line of lines) {
    const where = /^main\.cpp:(\d+):\d+: (?:fatal )?error: /.exec(line)
    if (!where) continue
    const text = source[Number(where[1]) - 1]
    kept.push(text?.trim() ? line + '\n  ' + text.trim() : line)
  }
  const message = ([...new Set(kept)].slice(0, 8).join('\n') ||
    lines.filter(line => line.trim()).slice(0, 8).join('\n'))
  return message.length > 1500 ? message.slice(0, 1500) + '\n…' : message
}

export const normalize = output =>
  output.trim().split(/\r?\n/).map(line => line.trim().replace(/[ \t]+/g, ' ')).join('\n')

// With `tests`, returns a verdict. With `inputs`, runs each one and returns the outputs.
export async function judge({ language, code, tests, inputs }) {
  const program = PROGRAM[language]
  const limits = LIMITS[language]
  const memory = language === 'cpp' ? COMPILE.memory : limits.memory
  const id = await must(['run', '-d', '--rm', '--pull', 'never', '--label', LABEL,
    '--network', 'none', '--ipc', 'none', '--read-only', '--tmpfs', '/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777',
    '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges=true', '--user', '65534:65534',
    '--memory', memory + 'm', '--memory-swap', memory + 'm', '--cpus', '1', '--cpu-shares', '512',
    '--pids-limit', '64', '--ulimit', 'nofile=64:64', '--ulimit', 'core=0', '--ulimit', 'stack=268435456:268435456',
    '--log-driver', 'none', IMAGE, 'sleep', '300'])
  try {
    const cgroupDir = await resolveCgroupDir(id)
    await must(['exec', '-i', id, 'sh', '-c', `mkdir -p ${PROG_DIR} ${WORK_DIR} && cat > ${program.file}`], { input: code })
    if (language === 'cpp') {
      const built = await execute(id, ['g++', '-O2', '-std=gnu++20', '-o', 'main', 'main.cpp'], {
        ...COMPILE, workdir: PROG_DIR, cgroupDir
      })
      if (built.status === 'time_limit') return { status: 'compile_error', message: 'Compiling took too long.' }
      if (built.status === 'memory_limit') return { status: 'compile_error', message: 'Compiling used too much memory.' }
      if (built.status === 'output_limit') return { status: 'compile_error', message: 'The compiler reported too many errors.' }
      if (built.status !== 'ok') return { status: 'compile_error', message: sanitize(built.stderr, code) }
      await must(['exec', id, 'sh', '-c', `chmod 0555 ${PROG_DIR}/main && chmod 0444 ${PROG_DIR}/main.cpp && chmod 0555 ${PROG_DIR}`])
      await must(['update', '--memory', limits.memory + 'm', '--memory-swap', limits.memory + 'm', id])
    } else {
      await must(['exec', id, 'sh', '-c', `chmod 0444 ${program.file} && chmod 0555 ${PROG_DIR}`])
    }
    if (!tests) {
      const results = []
      for (const [index, input] of inputs.entries()) {
        if (index > 0) await resetSandbox(id)
        const { status, stdout = '', stderr = '' } = await execute(id, program.command, {
          cpu: limits.cpu, input, output: MB, cgroupDir
        })
        results.push({ status, output: stdout, stderr })
        // These two stop the container, so the remaining inputs cannot run.
        if (status === 'time_limit' || status === 'output_limit') break
      }
      return { status: 'done', results }
    }
    let slowest = 0
    for (const [index, test] of tests.entries()) {
      if (index > 0) await resetSandbox(id)
      const result = await execute(id, program.command, {
        cpu: limits.cpu, input: test.input, output: 8 * MB, cgroupDir
      })
      if (result.status !== 'ok') return { status: result.status, test: index }
      if (normalize(result.stdout) !== normalize(test.expected)) return { status: 'wrong_answer', test: index }
      slowest = Math.max(slowest, result.seconds)
    }
    return { status: 'accepted', seconds: Math.round(slowest * 1000) / 1000 }
  } finally {
    await docker(['rm', '-f', id])
  }
}

// Containers also expire on their own after five minutes.
export async function cleanup() {
  const left = await must(['ps', '-aq', '--filter', 'label=' + LABEL])
  if (left) await docker(['rm', '-f', ...left.split('\n')])
}
