import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { createServer, request as httpRequest } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { cgroupCandidates, execute, normalize, resolveCgroupDir, sanitize } from '../judge/sandbox.mjs'
import { JudgeQueue } from './judge-queue.mjs'
import { privateCases } from './judge-cases.mjs'
import { callJudge, judgeConfigured, judgeSubmission, runCpp } from './judge.mjs'
import { labs } from './labs.mjs'

const configured = true

test('an accepted submission sends every hidden test and returns only a verdict', async () => {
  const suite = privateCases(0, labs[0])
  assert.deepEqual(await judgeSubmission(privateCases(0, labs[0]), 'submitted code', {
    configured,
    call: async job => {
      assert.equal(job.language, 'python')
      assert.equal(job.code, 'submitted code')
      assert.deepEqual(job.tests, suite.map(({ input, expected }) => ({ input, expected })))
      return { status: 'accepted', seconds: 0.1 }
    }
  }), { status: 'accepted' })
})

test('a failure never exposes which test failed or its data', async () => {
  assert.deepEqual(await judgeSubmission(privateCases(0, labs[0]), 'code', {
    configured, call: async () => ({ status: 'wrong_answer', test: 3, output: 'secret' })
  }), { status: 'wrong_answer', stage: 'correctness' })
})

test('a stress failure is reported as one, and binary search has a maximum-query workload', async () => {
  const suite = privateCases(2, labs[2])
  const last = suite.length - 1
  assert.equal(suite[last].input.split('\n')[0], '200000 200000')
  assert.equal(suite[last].expected.split('\n').length, 200_000)
  assert.deepEqual(await judgeSubmission(suite, 'code', {
    configured, call: async () => ({ status: 'time_limit', test: last })
  }), { status: 'time_limit', stage: 'stress' })
})

test('compile errors reach the learner for submissions and runs', async () => {
  const call = async job => {
    assert.equal(job.language, 'cpp')
    return { status: 'compile_error', message: 'main.cpp:1:1: error: nope' }
  }
  const expected = { status: 'compile_error', message: 'main.cpp:1:1: error: nope' }
  assert.deepEqual(await judgeSubmission(privateCases(0, labs[0]), 'bad', { language: 'cpp', configured, call }), expected)
  assert.deepEqual(await runCpp('bad', [''], { configured, call }), expected)
})

test('a C++ run sends the visible inputs and returns each output', async () => {
  const results = [{ status: 'ok', output: '49\n', stderr: '' }, { status: 'time_limit', output: '', stderr: '' }]
  assert.deepEqual(await runCpp('code', ['7', '8'], {
    configured,
    call: async job => {
      assert.deepEqual(job, { language: 'cpp', code: 'code', inputs: ['7', '8'] })
      return { status: 'done', results }
    }
  }), { status: 'done', results })
})

test('all assignments have hidden edge cases and algorithmic assignments have stress cases', () => {
  for (const [index, lab] of labs.entries()) {
    const suite = privateCases(index, lab)
    assert.ok(suite.length >= 7, lab.title)
    if (index) assert.ok(suite.some(item => item.stress), lab.title)
  }
})

test('the judge stays unavailable until its address, token and certificate are all set', async () => {
  assert.equal(judgeConfigured({ JUDGE_URL: 'https://x', JUDGE_TOKEN: 't' }), false)
  assert.equal(judgeConfigured({ JUDGE_URL: 'https://x', JUDGE_TOKEN: 't', JUDGE_CERT: 'c' }), true)
  const call = () => assert.fail('No judge should be called')
  assert.deepEqual(await judgeSubmission(privateCases(0, labs[0]), 'code', { configured: false, call }), { status: 'unavailable' })
  assert.deepEqual(await runCpp('code', [''], { configured: false, call }), { status: 'unavailable' })
})

test('output comparison ignores spacing at line ends but not content', () => {
  assert.equal(normalize('1  2 \r\n3\n\n'), normalize('1 2\n3'))
  assert.notEqual(normalize('1\n2'), normalize('1 2'))
})

test('compiler messages keep errors with their source line and drop the noise', () => {
  const message = sanitize('main.cpp: In function \'int main()\':\nmain.cpp:2:3: error: \'x\' was not declared\n    2 |   x++;\n/usr/include/a.h:1:1: note: internal', 'int main(){\n  x++;\n}')
  assert.equal(message, 'main.cpp:2:3: error: \'x\' was not declared\n  x++;')
})

const settle = () => new Promise(resolve => setTimeout(resolve, 5))

test('the line runs one program at a time, in order, and shows each place', async () => {
  const queue = new JudgeQueue()
  const finish = []
  const add = client => queue.add({ client, address: 'school' }, () => new Promise(resolve => finish.push(resolve))).id
  const [a, b, c] = ['a', 'b', 'c'].map(add)
  await settle()
  assert.equal(finish.length, 1)
  assert.deepEqual(queue.view(a), { state: 'running' })
  assert.deepEqual(queue.view(b), { state: 'waiting', ahead: 1 })
  assert.deepEqual(queue.view(c), { state: 'waiting', ahead: 2 })
  finish[0]({ status: 'accepted' })
  await settle()
  assert.deepEqual(queue.view(a), { state: 'done', result: { status: 'accepted' } })
  assert.deepEqual(queue.view(b), { state: 'running' })
  assert.deepEqual(queue.view(c), { state: 'waiting', ahead: 1 })
})

test('a crashed judge call becomes unavailable and does not block the line', async t => {
  t.mock.method(console, 'error', () => {})
  const queue = new JudgeQueue()
  const first = queue.add({ client: 'a', address: 'x' }, async () => { throw new Error('down') }).id
  const second = queue.add({ client: 'b', address: 'x' }, async () => ({ status: 'accepted' })).id
  await settle()
  assert.equal(queue.view(first).result.status, 'unavailable')
  assert.equal(queue.view(second).result.status, 'accepted')
})

test('limits apply per browser, so classmates on one network do not block each other', async () => {
  let time = 0
  const queue = new JudgeQueue({ perClient: 2, now: () => time })
  const submit = client => queue.add({ client, address: 'school' }, async () => ({ status: 'accepted' }))
  assert.ok(submit('a').id)
  assert.match(submit('a').error, /still being checked/)
  await settle()
  assert.ok(submit('a').id)
  await settle()
  assert.match(submit('a').error, /quickly/)
  assert.ok(submit('b').id)
  await settle()
  time = 61_000
  assert.ok(submit('a').id)
})

test('results expire and unknown submissions are not found', async () => {
  let time = 0
  const queue = new JudgeQueue({ now: () => time })
  const { id } = queue.add({ client: 'a', address: 'x' }, async () => ({ status: 'accepted' }))
  await settle()
  time = 301_000
  queue.add({ client: 'b', address: 'x' }, async () => ({ status: 'accepted' }))
  assert.equal(queue.view(id), undefined)
  assert.equal(queue.view('nope'), undefined)
})

test('sanitize strips ANSI escapes, handles fatal errors, falls back cleanly, and truncates long output', () => {
  const colored = '\x1b[01mmain.cpp:1:10:\x1b[m \x1b[01;31mfatal error: \x1b[mno_such.h: No such file\r\n' +
    'main.cpp:1:10: fatal error: no_such.h: No such file\r\n'
  assert.equal(
    sanitize(colored, '#include <no_such.h>\r\nint main() {}'),
    'main.cpp:1:10: fatal error: no_such.h: No such file\n  #include <no_such.h>'
  )

  const fallback = sanitize('\x1b[31mcollect2: error: ld returned 1 exit status\x1b[0m\n\nline two', '')
  assert.equal(fallback, 'collect2: error: ld returned 1 exit status\nline two')

  const longDiag = Array.from({ length: 6 }, (_, i) => `main.cpp:${i + 1}:1: error: ${'x'.repeat(300)}`).join('\n')
  const truncated = sanitize(longDiag, 'int a;\n'.repeat(6))
  assert.equal(truncated.length, 1502)
  assert.ok(truncated.endsWith('\n…'))
})

test('normalize collapses tabs and spaces per line and trims outer blank lines', () => {
  assert.equal(normalize('\n  \t1\t\t2   3 \r\n\t4   5\t\r\n\n'), '1 2 3\n4 5')
  assert.equal(normalize('   \r\n  '), '')
})

test('resolveCgroupDir supports both systemd and cgroupfs Docker layouts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'comprog-cgroup-'))
  try {
    const id = 'abc123def456'
    const [systemdDir, cgroupfsDir] = cgroupCandidates(id, root)
    await mkdir(cgroupfsDir, { recursive: true })
    await writeFile(join(cgroupfsDir, 'cpu.stat'), 'usage_usec 1000\n')
    assert.equal(await resolveCgroupDir(id, { root }), cgroupfsDir)

    await mkdir(systemdDir, { recursive: true })
    await writeFile(join(systemdDir, 'cpu.stat'), 'usage_usec 1000\n')
    assert.equal(await resolveCgroupDir(id, { root }), systemdDir)

    await assert.rejects(() => resolveCgroupDir('missing', { root }), /cgroup directory not found/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('execute ignores an in-flight usage poll that settles after docker exec finishes', async () => {
  let resolveExec
  let resolvePoll
  let usageCalls = 0
  const kills = []

  const runPromise = execute('cid', ['python3', '/tmp/.prog/main.py'], {
    cpu: 2,
    pollMs: 5,
    runDocker: (args) => {
      if (args[0] === 'kill') {
        kills.push(args)
        return Promise.resolve({ exit: 0, stdout: '', stderr: '' })
      }
      return new Promise(resolve => { resolveExec = resolve })
    },
    readUsage: () => {
      usageCalls++
      if (usageCalls === 1) return Promise.resolve({ cpu: 1.0, oom: 0 })
      if (usageCalls === 2) return new Promise(resolve => { resolvePoll = resolve })
      return Promise.resolve({ cpu: 1.2, oom: 0 })
    }
  })

  // Wait until the interval poll has started and is awaiting readUsage().
  while (!resolvePoll) await settle()
  // Test finishes while the poll is still in flight.
  resolveExec({ exit: 0, stdout: '42\n', stderr: '' })
  const result = await runPromise
  // Now the stale poll resolves above the CPU limit; it must NOT kill the container.
  resolvePoll({ cpu: 99, oom: 0 })
  await settle()

  assert.equal(result.status, 'ok')
  assert.equal(result.stdout, '42\n')
  assert.deepEqual(kills, [])
})

test('execute awaits docker kill completion before returning time_limit or output_limit', async () => {
  let killFinished = false
  let resolveKill
  let resolveExec

  const tlPromise = execute('cid-tl', ['/tmp/.prog/main'], {
    cpu: 1,
    pollMs: 5,
    runDocker: (args) => {
      if (args[0] === 'kill') {
        // Simulate docker exec exiting as soon as kill starts, while kill finishes slightly later.
        setTimeout(() => resolveExec({ exit: 137, stdout: '', stderr: '' }), 5)
        return new Promise(resolve => {
          resolveKill = () => {
            killFinished = true
            resolve({ exit: 0, stdout: '', stderr: '' })
          }
        })
      }
      return new Promise(resolve => { resolveExec = resolve })
    },
    readUsage: (() => {
      let n = 0
      return () => Promise.resolve({ cpu: ++n === 1 ? 0 : 2, oom: 0 })
    })()
  })

  while (!resolveKill) await settle()
  let settledEarly = false
  tlPromise.then(() => { settledEarly = true })
  await new Promise(resolve => setTimeout(resolve, 25))
  assert.equal(settledEarly, false, 'execute must wait for killPromise before resolving')
  resolveKill()
  assert.deepEqual(await tlPromise, { status: 'time_limit' })
  assert.equal(killFinished, true)

  let outputKillFinished = false
  let resolveOutputKill
  const olPromise = execute('cid-ol', ['/tmp/.prog/main'], {
    cpu: 5,
    pollMs: 50,
    runDocker: (args, opts) => {
      if (args[0] === 'kill') {
        return new Promise(resolve => {
          resolveOutputKill = () => {
            outputKillFinished = true
            resolve({ exit: 0, stdout: '', stderr: '' })
          }
        })
      }
      opts.onData('overflow')
      return Promise.resolve({ exit: 137, stdout: '', stderr: '' })
    },
    readUsage: () => Promise.resolve({ cpu: 0, oom: 0 })
  })

  while (!resolveOutputKill) await settle()
  resolveOutputKill()
  assert.deepEqual(await olPromise, { status: 'output_limit' })
  assert.equal(outputKillFinished, true)
})

test('callJudge handles valid replies, HTTP errors, invalid JSON, and destroys oversized streams', async () => {
  let mode = 'ok'
  let streamClosed = false
  let sawAuth = ''
  let sawBody = ''

  const server = createServer(async (req, res) => {
    sawAuth = req.headers.authorization ?? ''
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    sawBody = Buffer.concat(chunks).toString('utf8')

    if (mode === 'ok') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ status: 'accepted', seconds: 0.05 }))
    }
    if (mode === 'status') {
      res.writeHead(429, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: 'busy' }))
    }
    if (mode === 'badjson') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end('{not-json')
    }
    if (mode === 'oversize') {
      streamClosed = false
      res.writeHead(200, { 'content-type': 'application/json' })
      res.on('close', () => { streamClosed = true })
      res.write('x'.repeat(128))
      // Leave the response open; client must destroy the socket rather than waiting for EOF.
    }
  })

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const env = {
    JUDGE_URL: `http://127.0.0.1:${port}`,
    JUDGE_TOKEN: 'secret-token',
    JUDGE_CERT: Buffer.from('unused-for-http').toString('base64')
  }
  try {
    const ok = await callJudge({ language: 'python', code: 'print(1)', tests: [] }, {
      env, request: httpRequest, maxReply: 64
    })
    assert.deepEqual(ok, { status: 'accepted', seconds: 0.05 })
    assert.equal(sawAuth, 'Bearer secret-token')
    assert.deepEqual(JSON.parse(sawBody), { language: 'python', code: 'print(1)', tests: [] })

    mode = 'status'
    await assert.rejects(
      () => callJudge({ language: 'python', code: '', tests: [] }, { env, request: httpRequest }),
      /judge answered 429/
    )

    mode = 'badjson'
    await assert.rejects(
      () => callJudge({ language: 'python', code: '', tests: [] }, { env, request: httpRequest }),
      SyntaxError
    )

    mode = 'oversize'
    await assert.rejects(
      () => callJudge({ language: 'python', code: '', tests: [] }, {
        env, request: httpRequest, maxReply: 64, timeout: 2000
      }),
      /judge reply is too large/
    )
    for (let i = 0; i < 40 && !streamClosed; i++) await settle()
    assert.equal(streamClosed, true, 'oversized reply must destroy the socket promptly')
  } finally {
    server.closeAllConnections?.()
    await new Promise(resolve => server.close(resolve))
  }
})
