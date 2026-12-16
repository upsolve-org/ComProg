import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import test, { after, before } from 'node:test'
import { createAppServer } from './server.mjs'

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
