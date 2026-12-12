import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, sanitize } from '../judge/sandbox.mjs'
import { JudgeQueue } from './judge-queue.mjs'
import { privateCases } from './judge-cases.mjs'
import { judgeConfigured, judgeSubmission, runCpp } from './judge.mjs'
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
