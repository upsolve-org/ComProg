import { request } from 'node:https'
import { privateCases } from './judge-cases.mjs'

// Client for the judge service in ../judge. Student code never runs on this server.

const unavailable = { status: 'unavailable' }
const MAX_REPLY = 16 * 1024 * 1024
const MAX_SHOWN = 100_000

export const judgeConfigured = (env = process.env) =>
  Boolean(env.JUDGE_URL && env.JUDGE_TOKEN && env.JUDGE_CERT)

// JUDGE_CERT is the judge's own certificate, base64 encoded. Only that certificate is trusted.
export function callJudge(job, { env = process.env, timeout = 150_000 } = {}) {
  return new Promise((resolve, reject) => {
    const body = Buffer.from(JSON.stringify(job))
    const req = request(new URL('/judge', env.JUDGE_URL), {
      method: 'POST',
      ca: Buffer.from(env.JUDGE_CERT, 'base64'),
      signal: AbortSignal.timeout(timeout),
      headers: {
        authorization: 'Bearer ' + env.JUDGE_TOKEN, 'content-type': 'application/json', 'content-length': body.length
      }
    }, async res => {
      try {
        const chunks = []
        let bytes = 0
        for await (const chunk of res) {
          bytes += chunk.length
          if (bytes > MAX_REPLY) throw new Error('judge reply is too large')
          chunks.push(chunk)
        }
        if (res.statusCode !== 200) throw new Error('judge answered ' + res.statusCode)
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
    req.end(body)
  })
}

// The browser gets a verdict, never the hidden test that produced it.
export async function judgeSubmission(index, lab, code, {
  language = 'python', call = callJudge, configured = judgeConfigured()
} = {}) {
  if (!configured) return unavailable
  const cases = privateCases(index, lab)
  const result = await call({ language, code, tests: cases.map(({ input, expected }) => ({ input, expected })) })
  if (result.status === 'accepted') return { status: 'accepted' }
  if (result.status === 'compile_error') return { status: 'compile_error', message: String(result.message ?? '') }
  return { status: result.status, stage: cases[result.test]?.stress ? 'stress' : 'correctness' }
}

// One run with the learner's own input. Its output goes back to the browser.
export async function runCpp(code, input, { call = callJudge, configured = judgeConfigured() } = {}) {
  if (!configured) return unavailable
  const result = await call({ language: 'cpp', code, input })
  if (result.status === 'compile_error') return { status: 'compile_error', message: String(result.message ?? '') }
  if (!['ok', 'runtime_error'].includes(result.status)) return { status: result.status }
  const output = [result.output, result.stderr].filter(Boolean).join('\n')
  return {
    status: result.status,
    output: output.length > MAX_SHOWN ? output.slice(0, MAX_SHOWN) + '\n… output shortened' : output
  }
}
