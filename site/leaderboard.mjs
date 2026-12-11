// Persistent, competitive Codeforces leaderboard.
//
// The store keeps every linked user with the first-accepted time of each problem they
// solved, so the board can rank all-time, this month and this week from one sync.
// Joining requires proving ownership of the handle: the user submits a compilation
// error to a named problem, which only the account owner can do.
import { createHash, randomBytes } from 'node:crypto'
import { readFile, rename, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { buildSignedUrl, validateHandle } from './codeforces.mjs'

export const STORE_VERSION = 2
export const PERIODS = ['all', 'month', 'week']
export const CHALLENGE_TTL_MS = 10 * 60_000
const MAX_DEVICE_TOKENS = 5

// Short, famous problems: easy to find, and any submission to them is harmless.
export const CHALLENGE_PROBLEMS = [
  { contestId: 4, index: 'A', name: 'Watermelon' },
  { contestId: 1, index: 'A', name: 'Theatre Square' },
  { contestId: 71, index: 'A', name: 'Way Too Long Words' },
  { contestId: 231, index: 'A', name: 'Team' },
  { contestId: 158, index: 'A', name: 'Next Round' },
  { contestId: 282, index: 'A', name: 'Bit++' }
]

const key = handle => String(handle ?? '').toLowerCase()
const hashToken = token => createHash('sha256').update(String(token)).digest('hex')

export function emptyStore() {
  return { version: STORE_VERSION, users: {} }
}

// Accepts the v1 file (a sorted array of entries) or a v2 store.
export function migrateStore(raw) {
  const store = emptyStore()
  const list = Array.isArray(raw) ? raw : Object.values(raw?.users ?? {})
  for (const item of list) {
    const handle = validateHandle(item?.handle)
    if (!handle) continue
    store.users[key(handle)] = {
      handle,
      rating: Number.isFinite(item.rating) ? item.rating : null,
      maxRating: Number.isFinite(item.maxRating) ? item.maxRating : null,
      rank: item.rank ?? 'unrated',
      maxRank: item.maxRank ?? 'unrated',
      avatar: typeof item.avatar === 'string' ? item.avatar : '',
      solvedCount: Number(item.solvedCount) || 0,
      solves: item.solves && typeof item.solves === 'object' ? { ...item.solves } : {},
      tokens: Array.isArray(item.tokens) ? item.tokens.slice(-MAX_DEVICE_TOKENS) : [],
      firstLinkedAt: item.firstLinkedAt ?? item.updatedAt ?? null,
      updatedAt: item.updatedAt ?? null
    }
  }
  return store
}

// Calendar periods in a fixed UTC offset (hours), so "this week" starts Monday 00:00
// local time for everyone on the board.
export function periodStart(period, nowMs = Date.now(), offsetHours = 8) {
  if (period !== 'week' && period !== 'month') return 0
  const shift = offsetHours * 3600_000
  const local = new Date(nowMs + shift)
  let start
  if (period === 'month') {
    start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1)
  } else {
    const daysSinceMonday = (local.getUTCDay() + 6) % 7
    start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysSinceMonday)
  }
  return start - shift
}

export function upsertUser(store, profile, now = Date.now()) {
  const handle = validateHandle(profile?.handle)
  if (!handle) throw new Error('Profile has no valid handle.')
  const existing = store.users[key(handle)]
  const stamp = new Date(now).toISOString()
  store.users[key(handle)] = {
    handle,
    rating: profile.rating ?? null,
    maxRating: profile.maxRating ?? null,
    rank: profile.rank ?? 'unrated',
    maxRank: profile.maxRank ?? 'unrated',
    avatar: profile.avatar ?? '',
    solvedCount: Number(profile.solvedCount) || 0,
    solves: profile.solves && typeof profile.solves === 'object' ? { ...profile.solves } : (existing?.solves ?? {}),
    tokens: existing?.tokens ?? [],
    firstLinkedAt: existing?.firstLinkedAt ?? stamp,
    updatedAt: stamp
  }
  return store.users[key(handle)]
}

export function getUser(store, handle) {
  return store.users[key(handle)] ?? null
}

export function removeUser(store, handle) {
  const k = key(handle)
  if (!store.users[k]) return false
  delete store.users[k]
  return true
}

// Device tokens let a browser that verified once re-sync and leave without verifying
// again. Only hashes are stored.
export function issueDeviceToken(store, handle) {
  const user = getUser(store, handle)
  if (!user) throw new Error('Unknown user.')
  const token = randomBytes(24).toString('base64url')
  user.tokens = [...(user.tokens ?? []), hashToken(token)].slice(-MAX_DEVICE_TOKENS)
  return token
}

export function checkDeviceToken(store, handle, token) {
  const user = getUser(store, handle)
  if (!user || typeof token !== 'string' || !token) return false
  return (user.tokens ?? []).includes(hashToken(token))
}

export function rankBoard(store, period = 'all', nowMs = Date.now(), offsetHours = 8) {
  const since = periodStart(period, nowMs, offsetHours) / 1000
  const rows = Object.values(store.users).map(user => {
    const times = Object.values(user.solves ?? {}).map(Number).filter(Number.isFinite)
    const periodSolved = period === 'all'
      ? (Number(user.solvedCount) || 0)
      : times.filter(t => t >= since).length
    const last = times.length ? Math.max(...times) : 0
    return {
      handle: user.handle,
      rating: user.rating ?? null,
      maxRating: user.maxRating ?? null,
      rank: user.rank ?? 'unrated',
      maxRank: user.maxRank ?? 'unrated',
      avatar: user.avatar ?? '',
      solvedCount: Number(user.solvedCount) || 0,
      periodSolved,
      lastSolvedAt: last ? new Date(last * 1000).toISOString() : null,
      firstLinkedAt: user.firstLinkedAt ?? null,
      updatedAt: user.updatedAt ?? null
    }
  })
  rows.sort((a, b) =>
    (b.periodSolved - a.periodSolved) ||
    (b.solvedCount - a.solvedCount) ||
    ((b.rating ?? -1) - (a.rating ?? -1)) ||
    a.handle.localeCompare(b.handle))
  // Ties share a position so equal effort ranks equally.
  let position = 0
  return rows.map((row, i) => {
    const prev = rows[i - 1]
    if (!prev || prev.periodSolved !== row.periodSolved || prev.solvedCount !== row.solvedCount) position = i + 1
    return { position, ...row }
  })
}

export function createChallenge(handle, now = Date.now(), pick = Math.random) {
  const problem = CHALLENGE_PROBLEMS[Math.floor(pick() * CHALLENGE_PROBLEMS.length) % CHALLENGE_PROBLEMS.length]
  return {
    id: randomBytes(12).toString('base64url'),
    handle,
    problem,
    issuedAt: now,
    expiresAt: now + CHALLENGE_TTL_MS
  }
}

// A challenge passes when the account submitted a compilation error to the named
// problem after the challenge was issued (with a little clock-skew slack).
export function challengeSatisfied(challenge, submissions) {
  if (!challenge || !Array.isArray(submissions)) return false
  const since = Math.floor(challenge.issuedAt / 1000) - 30
  return submissions.some(sub =>
    sub?.verdict === 'COMPILATION_ERROR' &&
    Number(sub?.problem?.contestId) === challenge.problem.contestId &&
    String(sub?.problem?.index) === challenge.problem.index &&
    Number(sub?.creationTimeSeconds) >= since)
}

export async function fetchRecentSubmissions(handle, {
  apiKey = process.env.CF_API_KEY ?? '',
  apiSecret = process.env.CF_API_SECRET ?? '',
  fetchImpl = fetch,
  count = 20
} = {}) {
  const url = buildSignedUrl('user.status', { handle, from: '1', count: String(count) }, apiKey, apiSecret)
  const res = await fetchImpl(url, {
    headers: { accept: 'application/json', 'user-agent': 'ComProg-Leaderboard/1.0' },
    signal: AbortSignal.timeout(15_000)
  })
  const payload = await res.json().catch(() => null)
  if (payload?.status !== 'OK' || !Array.isArray(payload.result)) {
    const err = new Error(payload?.comment || 'Could not load recent submissions.')
    if (payload?.status === 'FAILED' && /not found/i.test(payload?.comment ?? '')) err.code = 'NOT_FOUND'
    throw err
  }
  return payload.result
}

export async function loadStore(fileUrl) {
  for (const url of [fileUrl, new URL(fileUrl.href + '.bak')]) {
    try {
      return migrateStore(JSON.parse(await readFile(url, 'utf8')))
    } catch { /* Try the backup, then start empty */ }
  }
  return emptyStore()
}

// Write to a temp file and rename, so a crash mid-write never corrupts the board.
// The previous good file is kept as .bak.
export async function saveStore(fileUrl, store) {
  const dir = new URL('./', fileUrl)
  await mkdir(dir, { recursive: true })
  const tmp = new URL(fileUrl.href + '.tmp')
  await writeFile(tmp, JSON.stringify(store), 'utf8')
  await copyFile(fileUrl, new URL(fileUrl.href + '.bak')).catch(() => {})
  await rename(tmp, fileUrl)
}
