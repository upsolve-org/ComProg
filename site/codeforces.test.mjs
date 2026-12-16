import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import {
  buildSignedUrl,
  fetchCodeforcesAccount,
  filterAndSortProblems,
  packProblems,
  parseProblemsetHTML,
  ratingTier,
  scrapeCodeforcesProblems,
  sortLeaderboard,
  unpackProblems,
  upsertLeaderboardEntry,
  validateHandle
} from './codeforces.mjs'
import { chapterAssessments } from './assessments.mjs'
import { recommendedByChapter } from './recommended.mjs'

const sampleProblems = [
  { id: '4A', contestId: 4, index: 'A', name: 'Watermelon', rating: 800, tags: ['brute force', 'math'], solvedCount: 550000 },
  { id: '71A', contestId: 71, index: 'A', name: 'Way Too Long Words', rating: 800, tags: ['strings'], solvedCount: 490000 },
  { id: '455A', contestId: 455, index: 'A', name: 'Boredom', rating: 1500, tags: ['dp'], solvedCount: 95000 },
  { id: '20C', contestId: 20, index: 'C', name: 'Dijkstra?', rating: 1900, tags: ['graphs', 'shortest paths'], solvedCount: 72000 },
  { id: '1999G2', contestId: 1999, index: 'G2', name: 'Ruler (hard version)', rating: 1700, tags: ['binary search', 'interactive', 'math'], solvedCount: 18000 },
  { id: '2100F', contestId: 2100, index: 'F', name: 'Unrated Mystery', rating: null, tags: ['dp', 'graphs'], solvedCount: 300 }
]

test('packProblems and unpackProblems preserve tags, ratings, and URLs', () => {
  const packed = packProblems(sampleProblems)
  assert.equal(packed.total, 6)
  assert.ok(packed.tags.includes('math'))
  assert.equal(packed.tagCounts.math, 2)

  const unpacked = unpackProblems(packed)
  assert.equal(unpacked.problems.length, 6)
  assert.equal(unpacked.problems[0].id, '4A')
  assert.equal(unpacked.problems[0].rating, 800)
  assert.deepEqual(unpacked.problems[0].tags, ['brute force', 'math'])
  assert.equal(unpacked.problems[0].url, 'https://codeforces.com/problemset/problem/4/A')
  assert.equal(unpacked.problems[5].rating, null)
})

test('filterAndSortProblems filters per tag and sorts by rating ascending and descending', () => {
  const byMathAsc = filterAndSortProblems(sampleProblems, { tags: ['math'], sort: 'rating-asc' })
  assert.deepEqual(byMathAsc.map(p => p.id), ['4A', '1999G2'])

  const byMathDesc = filterAndSortProblems(sampleProblems, { tags: ['math'], sort: 'rating-desc' })
  assert.deepEqual(byMathDesc.map(p => p.id), ['1999G2', '4A'])

  const multiTagAll = filterAndSortProblems(sampleProblems, { tags: ['math', 'binary search'], tagMode: 'all' })
  assert.deepEqual(multiTagAll.map(p => p.id), ['1999G2'])

  const multiTagAny = filterAndSortProblems(sampleProblems, { tags: ['dp', 'strings'], tagMode: 'any', sort: 'rating-asc' })
  assert.deepEqual(multiTagAny.map(p => p.id), ['71A', '455A'])

  const rangeFiltered = filterAndSortProblems(sampleProblems, { minRating: 1400, maxRating: 1800, sort: 'rating-asc' })
  assert.deepEqual(rangeFiltered.map(p => p.id), ['455A', '1999G2'])

  const withUnrated = filterAndSortProblems(sampleProblems, { tags: ['dp'], includeUnrated: true, sort: 'rating-asc' })
  assert.deepEqual(withUnrated.map(p => p.id), ['455A', '2100F'])

  const searched = filterAndSortProblems(sampleProblems, { search: 'dijkstra' })
  assert.deepEqual(searched.map(p => p.id), ['20C'])

  const solvedOnly = filterAndSortProblems(sampleProblems, { onlySolved: 'solved', solvedIds: new Set(['455A']) })
  assert.deepEqual(solvedOnly.map(p => p.id), ['455A'])
})

test('scrapeCodeforcesProblems merges problems and solved counts from API response', async () => {
  const list = await scrapeCodeforcesProblems({
    apiKey: 'test-api-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        status: 'OK',
        result: {
          problems: [
            { contestId: 4, index: 'A', name: 'Watermelon', rating: 800, tags: ['brute force', 'math'] },
            { contestId: 455, index: 'A', name: 'Boredom', rating: 1500, tags: ['dp'] }
          ],
          problemStatistics: [
            { contestId: 4, index: 'A', solvedCount: 550123 },
            { contestId: 455, index: 'A', solvedCount: 95100 }
          ]
        }
      })
    })
  })
  assert.equal(list.length, 2)
  assert.equal(list[0].id, '4A')
  assert.equal(list[0].solvedCount, 550123)
  assert.equal(list[1].rating, 1500)
})

test('buildSignedUrl and parseProblemsetHTML and ratingTier handle edge cases', () => {
  const publicUrl = buildSignedUrl('problemset.problems', {}, 'key-only', '')
  assert.equal(publicUrl, 'https://codeforces.com/api/problemset.problems')
  const randomSignedUrl = buildSignedUrl('problemset.problems', { tags: 'dp' }, 'myKey', 'mySecret')
  assert.match(randomSignedUrl, /apiKey=myKey/)
  assert.match(randomSignedUrl, /apiSig=\d{6}[0-9a-f]{128}/)

  const deterministicUrl = buildSignedUrl(
    'problemset.problems',
    { tags: 'binary search&x=1#frag', Zebra: '1', alpha: '2' },
    'myKey',
    'mySecret',
    '654321'
  )
  assert.match(deterministicUrl, /apiSig=654321[0-9a-f]{128}$/)
  // ASCII order puts uppercase 'Zebra' before lowercase 'alpha' and 'apiKey'.
  const queryPart = deterministicUrl.split('?')[1].split('&apiSig=')[0]
  const keys = queryPart.split('&').map(pair => pair.split('=')[0])
  assert.deepEqual(keys, ['Zebra', 'alpha', 'apiKey', 'tags', 'time'])
  // Special characters in parameter values are properly URL-encoded.
  assert.ok(queryPart.includes('tags=binary%20search%26x%3D1%23frag'))
  assert.equal(new URL(deterministicUrl).searchParams.get('tags'), 'binary search&x=1#frag')

  const html = `
    <tr>
      <td class="id"><a href="/problemset/problem/4/A">4A</a></td>
      <td><a href="/problemset/problem/4/A">Watermelon</a><a class="notice">math</a><a class="notice">brute force</a></td>
      <td><span class="ProblemRating">800</span></td>
      <td><a title="Participants solved the problem">x550000</a></td>
    </tr>`
  const parsed = parseProblemsetHTML(html)
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].id, '4A')
  assert.equal(parsed[0].name, 'Watermelon')
  assert.equal(parsed[0].rating, 800)
  assert.deepEqual(parsed[0].tags, ['math', 'brute force'])

  assert.equal(ratingTier(800).className, 'cf-newbie')
  assert.equal(ratingTier(1500).className, 'cf-specialist')
  assert.equal(ratingTier(2400).className, 'cf-gm')
})

test('fetchCodeforcesAccount and leaderboard sorting rank users by problems solved', async () => {
  assert.equal(validateHandle('tourist'), 'tourist')
  assert.equal(validateHandle('bad handle!'), '')

  const profile = await fetchCodeforcesAccount('tourist', {
    fetchImpl: async url => {
      if (url.includes('user.info')) {
        return {
          ok: true,
          json: async () => ({
            status: 'OK',
            result: [{ handle: 'tourist', rating: 3800, maxRating: 4009, rank: 'legendary grandmaster', maxRank: 'legendary grandmaster' }]
          })
        }
      }
      return {
        ok: true,
        json: async () => ({
          status: 'OK',
          result: [
            { verdict: 'OK', problem: { contestId: 4, index: 'A', name: 'Watermelon' } },
            { verdict: 'OK', problem: { contestId: 4, index: 'A', name: 'Watermelon' } },
            { verdict: 'WRONG_ANSWER', problem: { contestId: 20, index: 'C', name: 'Dijkstra?' } },
            { verdict: 'OK', problem: { contestId: 455, index: 'A', name: 'Boredom' } }
          ]
        })
      }
    }
  })

  assert.equal(profile.handle, 'tourist')
  assert.equal(profile.rating, 3800)
  assert.equal(profile.solvedCount, 2)
  assert.deepEqual(profile.solvedIds, ['4A', '455A'])

  let board = []
  board = upsertLeaderboardEntry(board, { handle: 'alice', rating: 1600, maxRating: 1650, rank: 'expert', solvedCount: 120 })
  board = upsertLeaderboardEntry(board, { handle: 'bob', rating: 1400, maxRating: 1450, rank: 'specialist', solvedCount: 340 })
  board = upsertLeaderboardEntry(board, { handle: 'charlie', rating: 1900, maxRating: 1950, rank: 'candidate master', solvedCount: 340 })
  board = upsertLeaderboardEntry(board, { handle: 'ALICE', rating: 1700, maxRating: 1700, rank: 'expert', solvedCount: 410 })

  const ranked = sortLeaderboard(board)
  assert.equal(ranked.length, 3)
  assert.deepEqual(ranked.map(r => [r.position, r.handle, r.solvedCount]), [
    [1, 'ALICE', 410],
    [2, 'charlie', 340],
    [3, 'bob', 340]
  ])
})

test('fetchCodeforcesAccount marks an unknown handle as NOT_FOUND', async () => {
  const failed = async () => ({
    ok: true,
    json: async () => ({ status: 'FAILED', comment: 'handles: User with handle nosuchuser123 not found' })
  })
  await assert.rejects(fetchCodeforcesAccount('nosuchuser123', { fetchImpl: failed }), err => {
    assert.equal(err.code, 'NOT_FOUND')
    assert.match(err.message, /not found/i)
    return true
  })

  // An OK response with an empty result list is also a definitive "not found".
  const empty = async () => ({ ok: true, json: async () => ({ status: 'OK', result: [] }) })
  await assert.rejects(fetchCodeforcesAccount('nosuchuser123', { fetchImpl: empty }), err => {
    assert.equal(err.code, 'NOT_FOUND')
    return true
  })
})

test('fetchCodeforcesAccount leaves upstream failures without NOT_FOUND and passes an abort signal', async () => {
  const signals = []
  const unreachable = async (url, options) => {
    signals.push(options?.signal)
    throw new Error('fetch failed')
  }
  await assert.rejects(fetchCodeforcesAccount('tourist', { fetchImpl: unreachable }), err => {
    assert.notEqual(err.code, 'NOT_FOUND')
    return true
  })
  assert.equal(signals.length, 1, "requests are sequential, so a dead network stops at user.info")
  assert.ok(signals.every(signal => signal instanceof AbortSignal))

  const serverError = async () => ({
    ok: false,
    status: 503,
    json: async () => null
  })
  await assert.rejects(fetchCodeforcesAccount('tourist', { fetchImpl: serverError }), err => {
    assert.notEqual(err.code, 'NOT_FOUND')
    return true
  })

  const rateLimited = async () => ({
    ok: true,
    json: async () => ({ status: 'FAILED', comment: 'Call limit exceeded' })
  })
  await assert.rejects(fetchCodeforcesAccount('tourist', { fetchImpl: rateLimited }), err => {
    assert.notEqual(err.code, 'NOT_FOUND')
    assert.match(err.message, /Call limit exceeded/)
    return true
  })

  const badSig = async () => ({
    ok: true,
    json: async () => ({ status: 'FAILED', comment: 'apiSig: Incorrect signature' })
  })
  await assert.rejects(fetchCodeforcesAccount('tourist', { fetchImpl: badSig }), err => {
    assert.notEqual(err.code, 'NOT_FOUND')
    assert.match(err.message, /Incorrect signature/)
    return true
  })
})

test('scrapeCodeforcesProblems passes an abort signal to the fetch implementation', async () => {
  let signal
  await scrapeCodeforcesProblems({
    apiKey: 'key',
    apiSecret: 'secret',
    fetchImpl: async (_url, options) => {
      signal = options?.signal
      return { ok: true, json: async () => ({ status: 'OK', result: { problems: [] } }) }
    }
  })
  assert.ok(signal instanceof AbortSignal)
})

test('every chapter has multiple coding assessments with >= 6 test cases and verified Codeforces recommendations', () => {
  const packed = JSON.parse(fs.readFileSync(new URL('./public/codeforces-problems.json', import.meta.url), 'utf8'))
  const byId = new Map(unpackProblems(packed).problems.map(p => [p.id, p]))
  const chapters = Object.keys(chapterAssessments)
  assert.equal(chapters.length, 12)
  let totalDrills = 0
  for (const ch of chapters) {
    const drills = chapterAssessments[ch]
    assert.ok(drills.length >= 2, `${ch} should have at least 2 coding assessments`)
    for (const d of drills) {
      totalDrills++
      assert.ok(d.cases.length >= 6, `${d.id} should have at least 6 test cases`)
      assert.ok(d.hints.length >= 3, `${d.id} should have hints`)
    }
    const rec = recommendedByChapter[ch]
    assert.ok(rec && rec.problems.length >= 5, `${ch} should have >= 5 recommended CF problems`)
    for (const p of rec.problems) {
      assert.ok(byId.has(p.id), `Recommended problem ${p.id} in ${ch} must exist in scraped CF dataset`)
    }
  }
  assert.ok(totalDrills >= 28)
})
