import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import test, { after, before } from 'node:test'
import { checkDeviceToken, emptyStore, issueDeviceToken, upsertUser } from './leaderboard.mjs'
import { clientIp, createAppServer, parseFiniteNumber, refreshAllLinkedUsers } from './server.mjs'

let server
let baseUrl
let savedOpenCodeKey

before(async () => {
  savedOpenCodeKey = process.env.OPENCODE_API_KEY
  delete process.env.OPENCODE_API_KEY
  server = createAppServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { address, port } = server.address()
  baseUrl = `http://${address}:${port}`
})

after(async () => {
  if (savedOpenCodeKey === undefined) delete process.env.OPENCODE_API_KEY
  else process.env.OPENCODE_API_KEY = savedOpenCodeKey
  server?.closeAllConnections?.()
  await new Promise(resolve => server.close(resolve))
})

test('GET and HEAD /api/health report server status with no-store', async () => {
  const res = await fetch(`${baseUrl}/api/health`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') ?? '', /^application\/json/)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(typeof data.judgeConfigured, 'boolean')
  assert.equal(typeof data.drillCount, 'number')
  assert.ok(data.drillCount > 0)
  assert.equal(data.problemCacheLoaded, true)
  assert.equal(typeof data.leaderboardUsers, 'number')
  assert.equal(typeof data.uptimeSec, 'number')
  assert.ok(data.uptimeSec >= 0)

  const head = await fetch(`${baseUrl}/api/health`, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(head.headers.get('cache-control'), 'no-store')
  assert.equal(await head.text(), '')
})

test('GET / returns HTML with security headers and static assets use expected cache-control', async () => {
  const res = await fetch(`${baseUrl}/`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') ?? '', /^text\/html/)
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
  assert.equal(res.headers.get('cache-control'), 'no-cache')
  const csp = res.headers.get('content-security-policy') ?? ''
  assert.match(csp, /default-src 'self'/)
  assert.match(csp, /frame-ancestors 'none'/)
  const html = await res.text()
  assert.match(html, /<html/i)

  const jsRes = await fetch(`${baseUrl}/app.js`)
  assert.equal(jsRes.status, 200)
  assert.equal(jsRes.headers.get('cache-control'), 'no-cache')

  const distFiles = await readdir(new URL('../dist/', import.meta.url))
  const fontFile = distFiles.find(name => name.endsWith('.woff2'))
  assert.ok(fontFile, 'expected a bundled .woff2 asset in dist/')
  const fontRes = await fetch(`${baseUrl}/${fontFile}`)
  assert.equal(fontRes.status, 200)
  assert.equal(fontRes.headers.get('cache-control'), 'public, max-age=3600')
})

test('POST /api/tutor supports non-capstone drills and tracks previous hints', async () => {
  const firstRes = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      drill: '01-prefix-queries',
      question: 'How do I answer each range sum query in O(1)?',
      previous: []
    })
  })
  assert.equal(firstRes.status, 200)
  const first = await firstRes.json()
  assert.equal(typeof first.hint, 'string')
  assert.ok(first.hint.length > 0)
  assert.equal(first.reviewed, true)

  const secondRes = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      drill: '01-prefix-queries',
      question: 'Still stuck on indexing.',
      previous: [first.hint]
    })
  })
  assert.equal(secondRes.status, 200)
  const second = await secondRes.json()
  assert.equal(typeof second.hint, 'string')
  assert.notEqual(second.hint, first.hint)
  assert.equal(second.reviewed, true)

  const badHintRes = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      drill: '01-prefix-queries',
      question: 'Help?',
      previous: ['not a reviewed hint for this drill']
    })
  })
  assert.equal(badHintRes.status, 400)
})

test('POST /api/tutor supports legacy chapter lesson IDs for Python and C++', async () => {
  for (const course of [undefined, 'cpp']) {
    const res = await fetch(`${baseUrl}/api/tutor`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        lesson: '01_Foundations_and_Complexity',
        question: 'Why does my answer fail when all numbers are negative?',
        previous: [],
        ...(course ? { course } : {})
      })
    })
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(typeof data.hint, 'string')
    assert.ok(data.hint.length > 0)
    assert.equal(data.reviewed, true)
  }
})

test('POST /api/tutor rejects cross-origin, oversized, and non-JSON requests', async () => {
  const crossSite = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': 'cross-site'
    },
    body: JSON.stringify({ drill: '01-prefix-queries', question: 'Hi', previous: [] })
  })
  assert.equal(crossSite.status, 403)

  const badOrigin = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://evil.example'
    },
    body: JSON.stringify({ drill: '01-prefix-queries', question: 'Hi', previous: [] })
  })
  assert.equal(badOrigin.status, 403)

  const nonJson = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: 'hello'
  })
  assert.equal(nonJson.status, 415)

  const oversized = await fetch(`${baseUrl}/api/tutor`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      drill: '01-prefix-queries',
      question: 'a'.repeat(13_000),
      previous: []
    })
  })
  assert.equal(oversized.status, 413)
})

test('GET /api/codeforces and /api/codeforces/leaderboard return 200 JSON', async () => {
  const cfRes = await fetch(`${baseUrl}/api/codeforces`)
  assert.equal(cfRes.status, 200)
  assert.match(cfRes.headers.get('content-type') ?? '', /^application\/json/)
  assert.equal(cfRes.headers.get('cache-control'), 'public, max-age=300')
  const cfData = await cfRes.json()
  assert.ok(cfData && typeof cfData === 'object')

  const lbRes = await fetch(`${baseUrl}/api/codeforces/leaderboard`)
  assert.equal(lbRes.status, 200)
  assert.match(lbRes.headers.get('content-type') ?? '', /^application\/json/)
  assert.equal(lbRes.headers.get('cache-control'), 'no-store')
  const lbData = await lbRes.json()
  assert.equal(lbData.period, 'all')
  assert.ok(Array.isArray(lbData.entries))
  assert.equal(typeof lbData.totalUsers, 'number')
})

test('GET /api/judge/does-not-exist returns 404', async () => {
  const res = await fetch(`${baseUrl}/api/judge/does-not-exist`)
  assert.equal(res.status, 404)
  assert.match(res.headers.get('content-type') ?? '', /^application\/json/)
  const data = await res.json()
  assert.equal(typeof data.error, 'string')
})

test('GET /runner.html sets frame-ancestors self in CSP', async () => {
  const res = await fetch(`${baseUrl}/runner.html`)
  assert.equal(res.status, 200)
  const csp = res.headers.get('content-security-policy') ?? ''
  assert.match(csp, /sandbox allow-scripts/)
  assert.match(csp, /frame-ancestors 'self'/)
})

test('parseFiniteNumber guards non-numeric and out-of-range env values', () => {
  assert.equal(parseFiniteNumber(undefined, 8), 8)
  assert.equal(parseFiniteNumber('', 8), 8)
  assert.equal(parseFiniteNumber('not-a-number', 8), 8)
  assert.equal(parseFiniteNumber('NaN', 10, { min: 2 }), 10)
  assert.equal(parseFiniteNumber('Infinity', 10, { min: 2 }), 10)
  assert.equal(parseFiniteNumber('0', 8, { min: -14, max: 14 }), 0)
  assert.equal(parseFiniteNumber('-5', 8, { min: -14, max: 14 }), -5)
  assert.equal(parseFiniteNumber('1', 10, { min: 2, max: 1440 }), 2)
  assert.equal(parseFiniteNumber('15', 10, { min: 2, max: 1440 }), 15)
})

test('clientIp trusts proxy headers only from loopback or RFC1918 proxies', () => {
  assert.equal(
    clientIp({ socket: { remoteAddress: '127.0.0.1' }, headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.9' } }),
    '203.0.113.9'
  )
  assert.equal(
    clientIp({ socket: { remoteAddress: '::1' }, headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.9, 10.0.0.5' } }),
    '203.0.113.9'
  )
  assert.equal(
    clientIp({ socket: { remoteAddress: '::ffff:127.0.0.1' }, headers: { 'x-real-ip': '198.51.100.7' } }),
    '198.51.100.7'
  )
  assert.equal(
    clientIp({ socket: { remoteAddress: '192.168.1.10' }, headers: { 'x-forwarded-for': '198.51.100.22' } }),
    '198.51.100.22'
  )
  assert.equal(
    clientIp({ socket: { remoteAddress: '172.20.0.2' }, headers: { 'x-real-ip': '198.51.100.23' } }),
    '198.51.100.23'
  )
  // Direct public caller cannot spoof X-Forwarded-For or X-Real-IP.
  assert.equal(
    clientIp({
      socket: { remoteAddress: '203.0.113.50' },
      headers: { 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '5.6.7.8' }
    }),
    '203.0.113.50'
  )
  assert.equal(
    clientIp({ socket: { remoteAddress: '172.32.0.1' }, headers: { 'x-forwarded-for': '1.2.3.4' } }),
    '172.32.0.1'
  )
})

async function withIsolatedServer(options, fn) {
  const app = createAppServer(options)
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
  const { address, port } = app.address()
  const url = `http://${address}:${port}`
  try {
    return await fn(url)
  } finally {
    app.closeAllConnections?.()
    await new Promise(resolve => app.close(resolve))
  }
}

test('DELETE /api/codeforces/leaderboard validates ADMIN_TOKEN with timing-safe comparison', async () => {
  const store = emptyStore()
  upsertUser(store, { handle: 'alice', solvedCount: 5, solves: {} })
  let saved = 0
  const prevAdmin = process.env.ADMIN_TOKEN
  try {
    await withIsolatedServer({ store, save: async () => { saved++ } }, async url => {
      delete process.env.ADMIN_TOKEN
      const disabled = await fetch(`${url}/api/codeforces/leaderboard?handle=alice`, { method: 'DELETE' })
      assert.equal(disabled.status, 403)

      process.env.ADMIN_TOKEN = 'super-secret-admin-token'
      const wrong = await fetch(`${url}/api/codeforces/leaderboard?handle=alice`, {
        method: 'DELETE',
        headers: { authorization: 'Bearer wrong-token' }
      })
      assert.equal(wrong.status, 403)

      const ok = await fetch(`${url}/api/codeforces/leaderboard?handle=alice`, {
        method: 'DELETE',
        headers: { authorization: 'Bearer super-secret-admin-token' }
      })
      assert.equal(ok.status, 200)
      assert.deepEqual(await ok.json(), { removed: 'alice' })
      assert.equal(saved, 1)
    })
  } finally {
    if (prevAdmin === undefined) delete process.env.ADMIN_TOKEN
    else process.env.ADMIN_TOKEN = prevAdmin
  }
})

test('Codeforces link/verify prevents replay, prevents challenge overwrite, enforces caps, and handles renames', async () => {
  const store = emptyStore()
  let now = Date.UTC(2026, 11, 16, 10, 0, 0)
  const nowSec = Math.floor(now / 1000)
  let recentSubmissions = [
    { id: 9001, verdict: 'COMPILATION_ERROR', creationTimeSeconds: nowSec - 5, problem: { contestId: 4, index: 'A' } }
  ]
  const syncedAt = new Map()
  let saves = 0

  await withIsolatedServer({
    store,
    syncedAt,
    now: () => now,
    pick: () => 0,
    save: async () => { saves++ },
    fetchRecent: async () => recentSubmissions,
    fetchAccount: async () => ({
      handle: 'NewCanonical',
      rating: 1650,
      maxRating: 1700,
      rank: 'expert',
      maxRank: 'expert',
      avatar: '',
      solvedCount: 12,
      solvedIds: ['4A'],
      solves: { '4A': nowSec }
    })
  }, async url => {
    const post = (path, body, extraHeaders = {}) => fetch(`${url}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...extraHeaders },
      body: JSON.stringify(body)
    })

    // User A and User B both request challenges for the same handle without overwriting each other.
    const linkA = await post('/api/codeforces/link', { handle: 'OldAlias' }, { 'x-real-ip': '198.51.100.1' })
    assert.equal(linkA.status, 202)
    const { challenge: chA } = await linkA.json()
    assert.equal(chA.afterSubmissionId, 9001)

    const linkB = await post('/api/codeforces/link', { handle: 'OldAlias' }, { 'x-real-ip': '198.51.100.2' })
    assert.equal(linkB.status, 202)
    const { challenge: chB } = await linkB.json()
    assert.notEqual(chA.id, chB.id)

    const linkC = await post('/api/codeforces/link', { handle: 'OldAlias' }, { 'x-real-ip': '198.51.100.3' })
    assert.equal(linkC.status, 202)

    // 4th active challenge for the same handle hits per-handle cap (3).
    const linkD = await post('/api/codeforces/link', { handle: 'OldAlias' }, { 'x-real-ip': '198.51.100.4' })
    assert.equal(linkD.status, 429)

    // Wrong handle with User A's challengeId is rejected with 410.
    const wrongHandle = await post('/api/codeforces/verify', { handle: 'SomeoneElse', challengeId: chA.id }, { 'x-real-ip': '198.51.100.1' })
    assert.equal(wrongHandle.status, 410)

    // Pre-existing CE (id 9001) within 30s skew window is REJECTED (replay prevention).
    const replayAttempt = await post('/api/codeforces/verify', { handle: 'OldAlias', challengeId: chA.id }, { 'x-real-ip': '198.51.100.1' })
    assert.equal(replayAttempt.status, 409)

    // New CE (id 9002) passes User A's challenge even though User B & C also started challenges!
    recentSubmissions = [
      { id: 9002, verdict: 'COMPILATION_ERROR', creationTimeSeconds: nowSec + 5, problem: { contestId: 4, index: 'A' } },
      ...recentSubmissions
    ]
    const verified = await post('/api/codeforces/verify', { handle: 'OldAlias', challengeId: chA.id }, { 'x-real-ip': '198.51.100.1' })
    assert.equal(verified.status, 200)
    const payload = await verified.json()
    assert.equal(payload.profile.handle, 'NewCanonical')
    assert.equal(typeof payload.token, 'string')
    assert.ok(checkDeviceToken(store, 'NewCanonical', payload.token), 'token must be issued for canonical handle')
    assert.ok(syncedAt.has('newcanonical'), 'cfSyncedAt must track canonical handle')
    assert.equal(syncedAt.has('oldalias'), false)
    assert.equal(saves, 1)
  })
})

test('cfLinkBudget is partitioned per IP so one abusive IP cannot lock out other learners', async () => {
  const store = emptyStore()
  await withIsolatedServer({
    store,
    maxChallengesPerHandle: 50,
    fetchRecent: async () => [{ id: 100 }]
  }, async url => {
    const post = (handle, ip) => fetch(`${url}/api/codeforces/link`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': ip },
      body: JSON.stringify({ handle })
    })

    for (let i = 0; i < 8; i++) {
      const res = await post(`user${i}`, '198.51.100.10')
      assert.equal(res.status, 202)
    }
    const blocked = await post('user8', '198.51.100.10')
    assert.equal(blocked.status, 429)

    // Different learner IP is unaffected.
    const otherLearner = await post('otheruser', '198.51.100.11')
    assert.equal(otherLearner.status, 202)
  })
})

test('refreshAllLinkedUsers migrates renamed handles and skips save/lastAt when 0 users refresh', async () => {
  const store = emptyStore()
  const syncedAt = new Map()
  let now = Date.UTC(2026, 11, 16, 12, 0, 0)
  let boardRefresh = { lastAt: 0, nextAt: now + 15_000, running: false }
  let saves = 0

  // Empty store: must not save or advance lastAt.
  const emptyCount = await refreshAllLinkedUsers({
    store,
    syncedAt,
    delayMs: 0,
    now: () => now,
    save: async () => { saves++ },
    getBoardRefresh: () => boardRefresh,
    setBoardRefresh: next => { boardRefresh = next },
    fetchAccount: async () => { throw new Error('should not be called') }
  })
  assert.equal(emptyCount, 0)
  assert.equal(saves, 0)
  assert.equal(boardRefresh.lastAt, 0)

  // Failed fetch cycle: must not save or advance lastAt.
  upsertUser(store, { handle: 'OldName', solvedCount: 3, solves: {} }, now - 100_000)
  const token = issueDeviceToken(store, 'OldName')
  const origLinkedAt = store.users.oldname.firstLinkedAt

  const failedCount = await refreshAllLinkedUsers({
    store,
    syncedAt,
    delayMs: 0,
    now: () => now,
    save: async () => { saves++ },
    getBoardRefresh: () => boardRefresh,
    setBoardRefresh: next => { boardRefresh = next },
    fetchAccount: async () => { throw new Error('upstream down') }
  })
  assert.equal(failedCount, 0)
  assert.equal(saves, 0)
  assert.equal(boardRefresh.lastAt, 0)

  // Successful rename during refresh: migrates entry, preserves firstLinkedAt & tokens, saves, advances lastAt.
  const okCount = await refreshAllLinkedUsers({
    store,
    syncedAt,
    delayMs: 0,
    now: () => now,
    save: async () => { saves++ },
    getBoardRefresh: () => boardRefresh,
    setBoardRefresh: next => { boardRefresh = next },
    fetchAccount: async () => ({
      handle: 'RenamedUser',
      rating: 1500,
      maxRating: 1550,
      rank: 'specialist',
      maxRank: 'specialist',
      avatar: '',
      solvedCount: 9,
      solves: { '4A': Math.floor(now / 1000) }
    })
  })
  assert.equal(okCount, 1)
  assert.equal(saves, 1)
  assert.equal(boardRefresh.lastAt, now)
  assert.deepEqual(Object.keys(store.users), ['renameduser'])
  assert.equal(store.users.renameduser.firstLinkedAt, origLinkedAt)
  assert.ok(checkDeviceToken(store, 'RenamedUser', token))
  assert.ok(syncedAt.has('renameduser'))
  assert.equal(syncedAt.has('oldname'), false)
})
