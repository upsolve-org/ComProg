import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, readdir, stat } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { labs } from './labs.mjs'
import { cppLabs } from './labs-cpp.mjs'
import { tutorReply } from './tutor.mjs'
import { judgeConfigured, judgeSubmission, runCpp } from './judge.mjs'
import { JudgeQueue } from './judge-queue.mjs'
import { drillCases } from './drill-cases.mjs'
import {
  fetchCodeforcesAccount,
  packProblems,
  scrapeCodeforcesProblems,
  validateHandle
} from './codeforces.mjs'
import {
  PERIODS,
  challengeSatisfied,
  checkDeviceToken,
  createChallenge,
  fetchRecentSubmissions,
  getUser,
  issueDeviceToken,
  loadStore,
  rankBoard,
  removeUser,
  saveStore,
  upsertUser
} from './leaderboard.mjs'

const dist = new URL('../dist/', import.meta.url)
const dataDir = new URL('../data/', import.meta.url)
const leaderboardFile = new URL('codeforces-leaderboard.json', dataDir)
const types = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', png: 'image/png', vtt: 'text/vtt', mp4: 'video/mp4'
}
const cachedAssetExts = new Set(['woff', 'woff2', 'ttf', 'png'])
const assets = new Map((await readdir(dist, { withFileTypes: true }))
  .filter(file => file.isFile() && types[file.name.split('.').pop()])
  .map(file => ['/' + file.name, file.name]))
const curriculum = JSON.parse(await readFile(new URL('course.json', dist), 'utf8'))
const cppCurriculum = JSON.parse(await readFile(new URL('course-cpp.json', dist), 'utf8'))
const exercises = new Map(labs.map((lab, index) => [curriculum[index].id, lab]))
const cppExercises = new Map(cppLabs.map((lab, index) => [cppCurriculum[index].id, lab]))
const drills = new Map(curriculum.flatMap(chapter => chapter.assessments.map(drill => [drill.id, drill])))
const limits = new Map()
let budget = { until: 0, count: 0 }
let inFlight = 0
const judgeQueue = new JudgeQueue()
let cfCache = null
let cfLastRefresh = 0
let cfRefreshPromise = null
let cfLinkBudget = { until: 0, count: 0 }
const cdn = 'https://cdn.jsdelivr.net'

try {
  cfCache = await readFile(new URL('codeforces-problems.json', dist))
  cfLastRefresh = Date.now()
} catch { /* Will scrape on first request if missing */ }

const cfStore = await loadStore(leaderboardFile)
const cfChallenges = new Map()
const cfSyncedAt = new Map()
const cfOffsetHours = Number(process.env.LEADERBOARD_UTC_OFFSET ?? 8)
const cfRefreshMs = Math.max(2, Number(process.env.LEADERBOARD_REFRESH_MINUTES ?? 10)) * 60_000
const cfApi = () => ({ apiKey: process.env.CF_API_KEY, apiSecret: process.env.CF_API_SECRET })
let cfBoardRefresh = { lastAt: 0, nextAt: Date.now() + 15_000, running: false }
let cfSaveChain = Promise.resolve()

// Saves are chained so two writers never interleave on the same file.
function saveLeaderboard() {
  cfSaveChain = cfSaveChain
    .then(() => saveStore(leaderboardFile, cfStore))
    .catch(err => console.error('leaderboard save failed:', err?.message ?? err))
  return cfSaveChain
}

function boardPayload(period) {
  return {
    period,
    entries: rankBoard(cfStore, period, Date.now(), cfOffsetHours),
    totalUsers: Object.keys(cfStore.users).length,
    lastRefreshAt: cfBoardRefresh.lastAt ? new Date(cfBoardRefresh.lastAt).toISOString() : null,
    nextRefreshAt: new Date(cfBoardRefresh.nextAt).toISOString(),
    refreshing: cfBoardRefresh.running
  }
}

function publicProfile(user, extra = {}) {
  return {
    handle: user.handle,
    rating: user.rating,
    maxRating: user.maxRating,
    rank: user.rank,
    maxRank: user.maxRank,
    avatar: user.avatar,
    solvedCount: user.solvedCount,
    updatedAt: user.updatedAt,
    ...extra
  }
}

// Re-sync every linked account on a timer, one at a time with a gap between users,
// so standings move without anyone pressing a button.
async function refreshAllLinkedUsers() {
  if (cfBoardRefresh.running) return
  cfBoardRefresh.running = true
  try {
    for (const user of Object.values(cfStore.users)) {
      if (Date.now() - (cfSyncedAt.get(user.handle.toLowerCase()) ?? 0) < 60_000) continue
      try {
        const profile = await fetchCodeforcesAccount(user.handle, cfApi())
        if (getUser(cfStore, user.handle)) upsertUser(cfStore, profile)
        cfSyncedAt.set(user.handle.toLowerCase(), Date.now())
      } catch (err) {
        if (err?.code === 'NOT_FOUND') console.warn('leaderboard: handle vanished:', user.handle)
        else console.warn('leaderboard refresh failed:', user.handle, err?.message ?? err)
      }
      await new Promise(resolve => setTimeout(resolve, 2_500))
    }
    await saveLeaderboard()
  } finally {
    cfBoardRefresh = { lastAt: Date.now(), nextAt: Date.now() + cfRefreshMs, running: false }
  }
}

async function refreshCodeforcesCache() {
  if (cfRefreshPromise) return cfRefreshPromise
  cfRefreshPromise = (async () => {
    try {
      const problems = await scrapeCodeforcesProblems({
        apiKey: process.env.CF_API_KEY,
        apiSecret: process.env.CF_API_SECRET
      })
      const packed = packProblems(problems)
      cfCache = Buffer.from(JSON.stringify(packed), 'utf8')
      cfLastRefresh = Date.now()
      return packed
    } finally {
      cfRefreshPromise = null
    }
  })()
  return cfRefreshPromise
}

function allowance(ip) {
  const now = Date.now()
  if (now >= budget.until) {
    budget = { until: now + 60_000, count: 0 }
    limits.clear()
  }
  const count = limits.get(ip) ?? 0
  if (count >= 12 || budget.count >= 40 || inFlight >= 4) return false
  limits.set(ip, count + 1)
  budget.count++
  return true
}

function json(res, status, data) {
  res.writeHead(status, { 'content-type': types.json, 'cache-control': 'no-store' })
  res.end(res.req?.method === 'HEAD' ? undefined : JSON.stringify(data))
}

async function readJSON(req, limit) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > limit) return { __tooLarge: true }
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

const tooLarge = body => body?.__tooLarge === true

// Behind a reverse proxy the socket address is the proxy, so the first hop of
// the forwarded chain is the real client used for per-client budgeting.
function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim()
  return first || req.socket.remoteAddress || 'unknown'
}

function originMismatch(req) {
  const origin = req.headers.origin
  const host = req.headers.host
  if (!origin || !host || origin === 'null') return !!origin
  try {
    return new URL(origin).host !== host
  } catch {
    return true
  }
}

function refused(req) {
  const site = req.headers['sec-fetch-site']
  if (site) {
    if (site !== 'same-origin') return 'origin'
  } else if (originMismatch(req)) {
    return 'origin'
  }
  if (!req.headers['content-type']?.startsWith('application/json')) return 'type'
  return ''
}

function enqueue(req, res, body, task) {
  const client = typeof body.client === 'string' ? body.client.slice(0, 64) : ''
  const { id, error } = judgeQueue.add({ client, address: clientIp(req) }, task)
  return error ? json(res, 429, { error }) : json(res, 202, { id, ...judgeQueue.view(id) })
}

export function createAppServer() {
  return createServer(async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('referrer-policy', 'no-referrer')
  const path = req.url.split('?')[0]
  if (path === '/api/health' && ['GET', 'HEAD'].includes(req.method)) {
    return json(res, 200, {
      ok: true,
      judgeConfigured: judgeConfigured(),
      drillCount: drills.size,
      problemCacheLoaded: Boolean(cfCache),
      leaderboardUsers: Object.keys(cfStore.users).length,
      uptimeSec: Math.floor(process.uptime())
    })
  }
  if (path === '/api/codeforces' && ['GET', 'HEAD'].includes(req.method)) {
    if (!cfCache) {
      await refreshCodeforcesCache().catch(() => {})
    } else if (Date.now() - cfLastRefresh > 6 * 3600_000) {
      refreshCodeforcesCache().catch(err => console.warn('codeforces cache refresh failed:', err?.message ?? err))
    }
    if (!cfCache) return json(res, 503, { error: 'Codeforces problemset unavailable.' })
    res.writeHead(200, { 'content-type': types.json, 'cache-control': 'public, max-age=300' })
    return res.end(req.method === 'HEAD' ? undefined : cfCache)
  }
  if (path === '/api/codeforces/refresh' && req.method === 'POST') {
    const why = refused(req)
    if (why === 'origin') return json(res, 403, { error: 'Refresh from the course.' })
    if (Date.now() - cfLastRefresh < 30_000 && cfCache) {
      res.writeHead(200, { 'content-type': types.json, 'cache-control': 'no-store' })
      return res.end(cfCache)
    }
    try {
      await refreshCodeforcesCache()
      res.writeHead(200, { 'content-type': types.json, 'cache-control': 'no-store' })
      return res.end(cfCache)
    } catch {
      return json(res, 503, { error: 'Could not refresh from Codeforces right now.' })
    }
  }
  if (path === '/api/codeforces/leaderboard' && ['GET', 'HEAD'].includes(req.method)) {
    const period = new URL(req.url, 'http://x').searchParams.get('period')
    return json(res, 200, boardPayload(PERIODS.includes(period) ? period : 'all'))
  }
  if (path === '/api/codeforces/leaderboard' && req.method === 'DELETE') {
    // Moderation: remove a handle. Disabled unless ADMIN_TOKEN is configured.
    const admin = process.env.ADMIN_TOKEN
    if (!admin || req.headers.authorization !== `Bearer ${admin}`) return json(res, 403, { error: 'Forbidden.' })
    const handle = validateHandle(new URL(req.url, 'http://x').searchParams.get('handle'))
    if (!handle || !removeUser(cfStore, handle)) return json(res, 404, { error: 'No such handle on the board.' })
    await saveLeaderboard()
    return json(res, 200, { removed: handle })
  }
  if (['/api/codeforces/link', '/api/codeforces/verify', '/api/codeforces/leave'].includes(path) && req.method === 'POST') {
    const why = refused(req)
    if (why === 'origin') return json(res, 403, { error: 'Link your account from the Training Arena.' })
    if (why === 'type') return json(res, 415, { error: 'Send a JSON request.' })
    let body
    try { body = await readJSON(req, 4_000) } catch { return json(res, 400, { error: 'Invalid request.' }) }
    if (tooLarge(body)) return json(res, 413, { error: 'That request is too long.' })
    const handle = validateHandle(body?.handle)
    if (!handle) {
      return json(res, 400, { error: 'Enter a valid Codeforces handle (3–24 characters).' })
    }
    const now = Date.now()
    if (now >= cfLinkBudget.until) cfLinkBudget = { until: now + 60_000, count: 0 }
    if (cfLinkBudget.count >= 20) {
      return json(res, 429, { error: 'Too many account requests. Try again in a minute.' })
    }
    cfLinkBudget.count++
    const lower = handle.toLowerCase()
    const trusted = checkDeviceToken(cfStore, handle, body?.token)

    if (path === '/api/codeforces/leave') {
      if (!trusted) return json(res, 403, { error: 'Only the device that linked this handle can remove it.' })
      removeUser(cfStore, handle)
      await saveLeaderboard()
      return json(res, 200, { removed: handle })
    }

    try {
      if (path === '/api/codeforces/link' && !trusted) {
        // New handle, or a known handle from a new device: prove ownership first.
        await fetchRecentSubmissions(handle, { ...cfApi(), count: 1 })
        const challenge = createChallenge(handle, now)
        cfChallenges.set(lower, challenge)
        for (const [k, c] of cfChallenges) if (c.expiresAt < now) cfChallenges.delete(k)
        return json(res, 202, { challenge })
      }
      if (path === '/api/codeforces/verify') {
        const challenge = cfChallenges.get(lower)
        if (!challenge || challenge.id !== body?.challengeId || challenge.expiresAt < now) {
          return json(res, 410, { error: 'That verification expired. Start linking again.' })
        }
        const recent = await fetchRecentSubmissions(handle, { ...cfApi(), count: 20 })
        if (!challengeSatisfied(challenge, recent)) {
          return json(res, 409, {
            error: `No compilation error on ${challenge.problem.contestId}${challenge.problem.index} from ${handle} yet. Codeforces can take a few seconds to show it.`
          })
        }
        cfChallenges.delete(lower)
      } else if (now - (cfSyncedAt.get(lower) ?? 0) < 30_000 && getUser(cfStore, handle)) {
        // Trusted re-sync pressed twice in a row: answer from the store.
        const user = getUser(cfStore, handle)
        return json(res, 200, { profile: publicProfile(user, { solvedIds: Object.keys(user.solves ?? {}).filter(k => !k.startsWith('name:')) }), leaderboard: boardPayload('all').entries })
      }
      const profile = await fetchCodeforcesAccount(handle, cfApi())
      const user = upsertUser(cfStore, profile)
      cfSyncedAt.set(lower, Date.now())
      const token = path === '/api/codeforces/verify' ? issueDeviceToken(cfStore, handle) : undefined
      await saveLeaderboard()
      return json(res, 200, {
        profile: publicProfile(user, { solvedIds: profile.solvedIds }),
        token,
        leaderboard: boardPayload('all').entries
      })
    } catch (err) {
      if (err?.code === 'NOT_FOUND') {
        return json(res, 404, { error: `Codeforces handle "${handle}" was not found.` })
      }
      console.error('codeforces account request failed:', path, handle, err?.message ?? err)
      return json(res, 502, { error: 'Could not reach Codeforces right now. Try again shortly.' })
    }
  }
  if (path === '/api/submit' && req.method === 'POST') {
    const why = refused(req)
    if (why === 'origin') return json(res, 403, { error: 'Submit from the course.' })
    if (why === 'type') return json(res, 415, { error: 'Send a JSON request.' })
    let body
    try { body = await readJSON(req, 200_000) } catch { return json(res, 400, { error: 'Invalid submission.' }) }
    if (tooLarge(body)) return json(res, 413, { error: 'Submission is too large.' })
    const language = body?.course === 'cpp' ? 'cpp' : 'python'
    const drill = drills.get(body?.drill)
    if (!drill || typeof body.code !== 'string' || !body.code.trim() || body.code.length > 30_000) {
      return json(res, 400, { error: 'Enter ' + (language === 'cpp' ? 'C++' : 'Python') + ' code of up to 30,000 characters.' })
    }
    if (!judgeConfigured()) return json(res, 503, { status: 'unavailable' })
    return enqueue(req, res, body, () => judgeSubmission(drillCases(drill, labs[drill.labIndex]), body.code, { language }))
  }
  if (path === '/api/run-cpp' && req.method === 'POST') {
    const why = refused(req)
    if (why === 'origin') return json(res, 403, { error: 'Run from the course.' })
    if (why === 'type') return json(res, 415, { error: 'Send a JSON request.' })
    let body
    try { body = await readJSON(req, 200_000) } catch { return json(res, 400, { error: 'Invalid program.' }) }
    if (tooLarge(body)) return json(res, 413, { error: 'Program is too large.' })
    const drill = drills.get(body?.drill)
    if (!drill || typeof body.code !== 'string' || !body.code.trim() || body.code.length > 30_000) {
      return json(res, 400, { error: 'Enter C++ code of up to 30,000 characters.' })
    }
    // Without an input of their own, learners get the drill's visible tests.
    if (body.input !== undefined && typeof body.input !== 'string' || body.input?.length > 30_000) {
      return json(res, 400, { error: 'Custom input must be 30,000 characters or fewer.' })
    }
    if (!judgeConfigured()) return json(res, 503, { status: 'unavailable' })
    return enqueue(req, res, body, () =>
      runCpp(body.code, body.input === undefined ? drill.cases.map(item => item.input) : [body.input]))
  }
  if (path.startsWith('/api/judge/') && req.method === 'GET') {
    const job = judgeQueue.view(path.slice('/api/judge/'.length))
    return job ? json(res, 200, job) : json(res, 404, { error: 'This submission expired. Submit again.' })
  }
  if (path === '/api/tutor' && req.method === 'POST') {
    const why = refused(req)
    if (why === 'origin') return json(res, 403, { error: 'Open the tutor from the course.' })
    if (why === 'type') return json(res, 415, { error: 'Send a JSON request.' })
    let body
    try { body = await readJSON(req, 12_000) } catch { return json(res, 400, { error: 'The tutor could not read this request.' }) }
    if (tooLarge(body)) return json(res, 413, { error: 'Shorten your question and try again.' })
    const { drill, lesson, question, previous, course } = body && typeof body === 'object' ? body : {}
    const source = typeof drill === 'string' && drill
      ? drills.get(drill)
      : (course === 'cpp' ? cppExercises : exercises).get(lesson)
    const target = source && Array.isArray(source.hints)
      ? { title: source.title, task: source.task, hints: source.hints }
      : null
    if (!target || typeof question !== 'string' || !question.trim() || question.length > 1600 ||
        !Array.isArray(previous) || previous.length > target.hints.length || previous.some(hint => !target.hints.includes(hint))) {
      return json(res, 400, { error: 'Enter a question of up to 1,600 characters.' })
    }
    if (!allowance(clientIp(req))) {
      return json(res, 429, { error: 'The tutor is busy. Try again in a minute.' })
    }
    inFlight++
    try {
      return json(res, 200, await tutorReply(target, question, previous))
    } finally {
      inFlight--
    }
  }
  const file = assets.get(path === '/' ? '/index.html' : path)
  if (!file || !['GET', 'HEAD'].includes(req.method)) return json(res, 404, { error: 'Page not found.' })
  const runner = file === 'runner.html'
  res.setHeader('content-security-policy', runner
    ? "sandbox allow-scripts; default-src 'none'; script-src 'self' blob: " + cdn + " 'wasm-unsafe-eval'; worker-src blob:; connect-src " + cdn + "; base-uri 'none'; form-action 'none'"
    : "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  try {
    if (file.endsWith('.mp4')) {
      const url = new URL(file, dist)
      const { size } = await stat(url)
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      const start = range ? Number(range[1]) : 0
      const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1
      if (start > end) {
        res.writeHead(416, { 'content-range': 'bytes */' + size })
        return res.end()
      }
      if (range) res.setHeader('content-range', 'bytes ' + start + '-' + end + '/' + size)
      res.writeHead(range ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': end - start + 1 })
      if (req.method === 'HEAD') return res.end()
      const stream = createReadStream(url, { start, end })
      res.on('close', () => stream.destroy())
      stream.on('error', () => res.destroy())
      return stream.pipe(res)
    }
    const data = await readFile(new URL(file, dist))
    const ext = file.split('.').pop()
    const cacheControl = cachedAssetExts.has(ext) ? 'public, max-age=3600' : 'no-cache'
    res.writeHead(200, { 'content-type': types[ext], 'cache-control': cacheControl })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch {
    json(res, 500, { error: 'Course asset unavailable.' })
  }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  setTimeout(function tick() {
    refreshAllLinkedUsers().finally(() => setTimeout(tick, cfRefreshMs).unref())
  }, 15_000).unref()
  createAppServer().listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', function () {
    console.log('ComProg listening on http://' + this.address().address + ':' + this.address().port)
  })
}
