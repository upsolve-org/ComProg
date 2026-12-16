import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:https'
import { cleanup, judge } from './sandbox.mjs'

// Private service for the ComProg website. It runs programs and returns verdicts; nothing else.

const digest = text => createHash('sha256').update(text).digest()
const secret = digest('Bearer ' + readFileSync(process.env.TOKEN_FILE, 'utf8').trim())
const MAX_BODY = 24 * 1024 * 1024
const MAX_WAITING = 4
let waiting = 0
let last = Promise.resolve()
let shuttingDown = false

function reply(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(data))
}

const text = (value, max) => typeof value === 'string' && value.length <= max

function valid(job) {
  if (!['python', 'cpp'].includes(job?.language) || !text(job.code, 30_000)) return false
  if (job.tests === undefined) {
    return Array.isArray(job.inputs) && job.inputs.length > 0 && job.inputs.length <= 20 &&
      job.inputs.every(input => text(input, 30_000))
  }
  return Array.isArray(job.tests) && job.tests.length > 0 && job.tests.length <= 100 &&
    job.tests.every(test => text(test?.input, MAX_BODY) && text(test?.expected, MAX_BODY))
}

const server = createServer({
  cert: readFileSync(process.env.TLS_CERT), key: readFileSync(process.env.TLS_KEY), minVersion: 'TLSv1.3'
}, async (req, res) => {
  if (!timingSafeEqual(digest(req.headers.authorization ?? ''), secret)) {
    res.setHeader('connection', 'close')
    return reply(res, 401, { error: 'unauthorized' })
  }
  if (shuttingDown) return reply(res, 503, { error: 'shutting down' })
  if (req.method === 'GET' && req.url === '/health') return reply(res, 200, { ok: true, waiting })
  if (req.method !== 'POST' || req.url !== '/judge') return reply(res, 404, { error: 'not found' })
  if (waiting >= MAX_WAITING) return reply(res, 429, { error: 'busy' })
  waiting++
  try {
    const chunks = []
    let bytes = 0
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > MAX_BODY) return reply(res, 413, { error: 'too large' })
      chunks.push(chunk)
    }
    let job
    try { job = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { /* rejected below */ }
    if (!valid(job)) return reply(res, 400, { error: 'invalid job' })
    const disconnected = () =>
      shuttingDown || res.destroyed || res.writableEnded || req.socket?.destroyed || (!req.complete && req.destroyed)
    // One at a time: two programs sharing this CPU would distort each other's timing.
    const turn = last.then(() => {
      if (disconnected()) return null
      return judge(job)
    })
    last = turn.catch(() => {})
    const started = Date.now()
    const result = await turn
    if (result === null || res.destroyed || res.writableEnded) return
    console.log(job.language, job.tests ? 'submit' : 'run', result.status, Date.now() - started + 'ms')
    reply(res, 200, result)
  } catch (error) {
    console.error('judge failed:', error.message)
    if (!res.headersSent && !res.destroyed) reply(res, 500, { error: 'judge failed' })
  } finally {
    waiting--
  }
})

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log('judge shutting down on', signal)
  server.close(() => {})
  server.closeIdleConnections?.()
  await Promise.race([
    last.catch(() => {}),
    new Promise(resolve => setTimeout(resolve, 10_000).unref())
  ])
  try {
    await cleanup()
  } catch (error) {
    console.error('cleanup failed:', error.message)
  }
  process.exit(0)
}

process.on('SIGTERM', () => { void shutdown('SIGTERM') })
process.on('SIGINT', () => { void shutdown('SIGINT') })

await cleanup()
server.listen(Number(process.env.PORT || 8443), () => console.log('judge ready'))
