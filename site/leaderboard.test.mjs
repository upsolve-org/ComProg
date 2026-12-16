import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  challengeSatisfied,
  checkDeviceToken,
  createChallenge,
  emptyStore,
  fetchRecentSubmissions,
  issueDeviceToken,
  loadStore,
  migrateStore,
  periodStart,
  rankBoard,
  removeUser,
  saveStore,
  upsertUser
} from './leaderboard.mjs'

const day = 86400
// Wednesday 2026-12-09 12:00 UTC (20:00 in UTC+8).
const now = Date.UTC(2026, 11, 9, 12)
const nowSec = now / 1000

test('periodStart uses calendar week (Monday) and month in the configured offset', () => {
  assert.equal(periodStart('all', now, 8), 0)
  // Monday 2026-12-07 00:00 UTC+8 = 2026-12-06 16:00 UTC
  assert.equal(periodStart('week', now, 8), Date.UTC(2026, 11, 6, 16))
  // 2026-12-01 00:00 UTC+8 = 2026-11-30 16:00 UTC
  assert.equal(periodStart('month', now, 8), Date.UTC(2026, 10, 30, 16))
})

test('rankBoard ranks by solves inside the period and shares ties', () => {
  const store = emptyStore()
  upsertUser(store, { handle: 'veteran', rating: 2000, solvedCount: 900, solves: { '1A': nowSec - 400 * day, '2A': nowSec - 20 * day } }, now)
  upsertUser(store, { handle: 'grinder', rating: 1200, solvedCount: 50, solves: { '3A': nowSec - day, '4A': nowSec - 3600, '5A': nowSec - 2 * day } }, now)
  upsertUser(store, { handle: 'newbie', rating: null, solvedCount: 3, solves: { '6A': nowSec - day, '7A': nowSec - 4 * day } }, now)

  assert.deepEqual(rankBoard(store, 'all', now).map(r => [r.position, r.handle]), [[1, 'veteran'], [2, 'grinder'], [3, 'newbie']])
  const week = rankBoard(store, 'week', now)
  assert.deepEqual(week.map(r => [r.position, r.handle, r.periodSolved]), [[1, 'grinder', 3], [2, 'newbie', 1], [3, 'veteran', 0]])
  assert.equal(rankBoard(store, 'month', now)[0].handle, 'grinder')
  assert.ok(!('tokens' in week[0]), 'device token hashes must never be published')

  const tied = emptyStore()
  upsertUser(tied, { handle: 'aa1', rating: 1500, solvedCount: 10, solves: {} }, now)
  upsertUser(tied, { handle: 'bb2', rating: 1900, solvedCount: 10, solves: {} }, now)
  assert.deepEqual(rankBoard(tied, 'all', now).map(r => r.position), [1, 1])
})

test('upsert keeps first link time and device tokens; removal works', () => {
  const store = emptyStore()
  upsertUser(store, { handle: 'Alice', solvedCount: 1, solves: {} }, now)
  const token = issueDeviceToken(store, 'alice')
  upsertUser(store, { handle: 'alice', solvedCount: 9, solves: {} }, now + 1000)
  assert.equal(Object.keys(store.users).length, 1)
  assert.equal(store.users.alice.firstLinkedAt, new Date(now).toISOString())
  assert.ok(checkDeviceToken(store, 'ALICE', token))
  assert.ok(!checkDeviceToken(store, 'alice', 'forged'))
  assert.ok(!store.users.alice.tokens.includes(token), 'only the hash is stored')
  assert.ok(removeUser(store, 'alice'))
  assert.ok(!removeUser(store, 'alice'))
})

test('migrateStore upgrades the old array file', () => {
  const store = migrateStore([{ position: 1, handle: 'bob', rating: 1400, solvedCount: 40, updatedAt: '2026-11-01T00:00:00Z' }, { handle: 'bad handle!' }])
  assert.deepEqual(Object.keys(store.users), ['bob'])
  assert.equal(store.users.bob.solvedCount, 40)
  assert.deepEqual(store.users.bob.solves, {})
})

test('upsert migrates renamed handles while preserving firstLinkedAt and tokens', () => {
  const store = emptyStore()
  upsertUser(store, { handle: 'OldHandle', solvedCount: 10, solves: { '4A': nowSec - day } }, now)
  const token = issueDeviceToken(store, 'OldHandle')

  const renamed = upsertUser(
    store,
    { handle: 'NewHandle', rating: 1700, solvedCount: 12, solves: { '4A': nowSec - day, '71A': nowSec } },
    now + 5000,
    'OldHandle'
  )

  assert.equal(renamed.handle, 'NewHandle')
  assert.deepEqual(Object.keys(store.users), ['newhandle'])
  assert.equal(store.users.oldhandle, undefined)
  assert.equal(renamed.firstLinkedAt, new Date(now).toISOString())
  assert.ok(checkDeviceToken(store, 'NewHandle', token))
})

test('challenge passes only for a fresh compilation error on the named problem', () => {
  const challenge = createChallenge('carol', now, () => 0)
  const ce = { verdict: 'COMPILATION_ERROR', creationTimeSeconds: nowSec + 60, problem: { contestId: 4, index: 'A' } }
  assert.ok(challengeSatisfied(challenge, [ce]))
  assert.ok(!challengeSatisfied(challenge, [{ ...ce, verdict: 'OK' }]))
  assert.ok(!challengeSatisfied(challenge, [{ ...ce, problem: { contestId: 4, index: 'B' } }]))
  assert.ok(!challengeSatisfied(challenge, [{ ...ce, creationTimeSeconds: nowSec - 3600 }]))
  assert.equal(challenge.expiresAt - challenge.issuedAt, 10 * 60_000)
})

test('challenge rejects pre-existing CE within 30s skew window when afterSubmissionId is set', () => {
  const challenge = createChallenge('carol', now, () => 0, 5000)
  assert.equal(challenge.afterSubmissionId, 5000)
  const preExisting = {
    id: 5000,
    verdict: 'COMPILATION_ERROR',
    creationTimeSeconds: nowSec - 5,
    problem: { contestId: 4, index: 'A' }
  }
  const older = { ...preExisting, id: 4999 }
  const missingId = {
    verdict: 'COMPILATION_ERROR',
    creationTimeSeconds: nowSec + 5,
    problem: { contestId: 4, index: 'A' }
  }
  const newer = { ...preExisting, id: 5001, creationTimeSeconds: nowSec + 2 }

  assert.equal(challengeSatisfied(challenge, [preExisting]), false)
  assert.equal(challengeSatisfied(challenge, [older]), false)
  assert.equal(challengeSatisfied(challenge, [missingId]), false)
  assert.equal(challengeSatisfied(challenge, [preExisting, newer]), true)

  const fromOpts = createChallenge('carol', now, () => 0, { afterSubmissionId: 5000 })
  assert.equal(fromOpts.afterSubmissionId, 5000)
  assert.equal(challengeSatisfied(fromOpts, [preExisting]), false)
  assert.equal(challengeSatisfied(fromOpts, [newer]), true)
})

test('fetchRecentSubmissions flags unknown handles', async () => {
  const fetchImpl = async () => ({ json: async () => ({ status: 'FAILED', comment: 'handle: User with handle zz not found' }) })
  await assert.rejects(fetchRecentSubmissions('zz', { fetchImpl, apiKey: '', apiSecret: '' }), err => err.code === 'NOT_FOUND')
})

test('saveStore writes atomically and loadStore falls back to the backup', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lb-'))
  const file = pathToFileURL(join(dir, 'data', 'board.json'))
  const store = emptyStore()
  upsertUser(store, { handle: 'dave', solvedCount: 5, solves: { '1A': nowSec } }, now)
  await saveStore(file, store)
  upsertUser(store, { handle: 'erin', solvedCount: 2, solves: {} }, now)
  await saveStore(file, store)
  assert.deepEqual(Object.keys((await loadStore(file)).users).sort(), ['dave', 'erin'])

  await writeFile(file, '{ truncated', 'utf8')
  const recovered = await loadStore(file)
  assert.deepEqual(Object.keys(recovered.users), ['dave'], 'previous good copy is restored from .bak')
  assert.ok(JSON.parse(await readFile(new URL(file.href + '.bak'), 'utf8')).users.dave)
  const files = await readdir(join(dir, 'data'))
  assert.deepEqual(files.sort(), ['board.json', 'board.json.bak'], 'no stale temp files remain after saveStore')
})
