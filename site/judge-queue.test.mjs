import assert from 'node:assert/strict'
import test from 'node:test'
import { JudgeQueue } from './judge-queue.mjs'

const settle = () => new Promise(resolve => setTimeout(resolve, 5))

test('JudgeQueue view() sweeps expired finished jobs without needing another add()', async () => {
  let time = 0
  const queue = new JudgeQueue({ keep: 1000, sweepInterval: 0, now: () => time })
  const { id } = queue.add({ client: 'a', address: '127.0.0.1' }, async () => ({ status: 'accepted' }))
  await settle()
  assert.deepEqual(queue.view(id), { state: 'done', result: { status: 'accepted' } })
  time = 1001
  assert.equal(queue.view(id), undefined)
  queue.close()
})

test('JudgeQueue enforces maxJobs by evicting oldest finished entries first', async () => {
  let time = 10
  const queue = new JudgeQueue({ maxJobs: 3, perClient: 10, perAddress: 50, sweepInterval: 0, now: () => time })

  const ids = []
  for (let i = 0; i < 4; i++) {
    time += 10
    const { id } = queue.add({ client: `c${i}`, address: '127.0.0.1' }, async () => ({ status: 'accepted', i }))
    ids.push(id)
    await settle()
  }

  assert.equal(queue.view(ids[0]), undefined, 'oldest finished job should be evicted')
  assert.deepEqual(queue.view(ids[1]), { state: 'done', result: { status: 'accepted', i: 1 } })
  assert.deepEqual(queue.view(ids[2]), { state: 'done', result: { status: 'accepted', i: 2 } })
  assert.deepEqual(queue.view(ids[3]), { state: 'done', result: { status: 'accepted', i: 3 } })

  // A running job is not evicted while finished jobs exist to evict.
  let releaseRunning
  time += 10
  const runningId = queue.add({ client: 'runner', address: '127.0.0.1' }, () => new Promise(r => { releaseRunning = r })).id
  await settle()
  assert.equal(queue.view(ids[1]), undefined, 'next oldest finished job evicted to make room')
  assert.deepEqual(queue.view(runningId), { state: 'running' })
  releaseRunning({ status: 'accepted' })
  await settle()
  queue.close()
})

test('JudgeQueue periodic sweep timer cleans expired entries and can be closed cleanly', async () => {
  let time = 0
  const queue = new JudgeQueue({ keep: 10, sweepInterval: 15, now: () => time })
  const { id } = queue.add({ client: 'a', address: '127.0.0.1' }, async () => ({ status: 'accepted' }))
  await settle()
  time = 50
  await new Promise(resolve => setTimeout(resolve, 40))
  assert.equal(queue.view(id), undefined)
  queue.close()
})
