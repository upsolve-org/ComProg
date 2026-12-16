import { randomUUID } from 'node:crypto'

// The judge runs one program at a time, so submissions wait here and browsers poll for
// their place. A classroom shares one address: the address cap is loose, and the cap
// per browser is what keeps one person from filling the line.
export class JudgeQueue {
  #waiting = []
  #jobs = new Map()
  #recent = new Map()
  #active = 0
  #sweepTimer = null

  constructor({
    concurrency = 1,
    maxWaiting = 60,
    maxJobs = 500,
    perClient = 12,
    perAddress = 120,
    window = 60_000,
    keep = 300_000,
    sweepInterval = 60_000,
    now = Date.now
  } = {}) {
    Object.assign(this, { concurrency, maxWaiting, maxJobs, perClient, perAddress, window, keep, sweepInterval, now })
    if (this.sweepInterval > 0) {
      this.#sweepTimer = setInterval(() => this.#sweep(), this.sweepInterval)
      this.#sweepTimer.unref?.()
    }
  }

  close() {
    if (this.#sweepTimer) {
      clearInterval(this.#sweepTimer)
      this.#sweepTimer = null
    }
  }

  #count(key) {
    const since = this.now() - this.window
    return (this.#recent.get(key) ?? []).filter(time => time > since)
  }

  #evictOverflow() {
    if (this.#jobs.size <= this.maxJobs) return
    const finished = []
    for (const [id, job] of this.#jobs) {
      if (job.doneAt !== undefined) finished.push([id, job.doneAt])
    }
    finished.sort((a, b) => a[1] - b[1])
    const excess = this.#jobs.size - this.maxJobs
    for (let i = 0; i < excess && i < finished.length; i++) {
      this.#jobs.delete(finished[i][0])
    }
  }

  #sweep() {
    const time = this.now()
    for (const [id, job] of this.#jobs) if (job.doneAt !== undefined && time - job.doneAt > this.keep) this.#jobs.delete(id)
    this.#evictOverflow()
    for (const key of this.#recent.keys()) if (!this.#count(key).length) this.#recent.delete(key)
  }

  add({ client, address }, task) {
    this.#sweep()
    const keys = [['client:' + address + ':' + client, this.perClient], ['address:' + address, this.perAddress]]
    const pending = [...this.#jobs.values()].some(job => job.doneAt === undefined && job.owner === keys[0][0])
    if (pending) return { error: 'Your last submission is still being checked. Wait for its result first.' }
    if (keys.some(([key, max]) => this.#count(key).length >= max)) {
      return { error: 'You are submitting very quickly. Try again in a minute.' }
    }
    if (this.#waiting.length >= this.maxWaiting) return { error: 'The judge line is full. Try again shortly.' }
    for (const [key] of keys) this.#recent.set(key, [...this.#count(key), this.now()])
    const id = randomUUID()
    this.#jobs.set(id, { owner: keys[0][0], task })
    this.#evictOverflow()
    this.#waiting.push(id)
    this.#next()
    return { id }
  }

  #next() {
    while (this.#active < this.concurrency && this.#waiting.length) {
      const job = this.#jobs.get(this.#waiting.shift())
      this.#active++
      job.running = true
      Promise.resolve().then(job.task).catch(error => {
        console.error('judge failed:', error?.message ?? error)
        return { status: 'unavailable' }
      }).then(result => {
        Object.assign(job, { result, doneAt: this.now(), task: undefined })
        this.#active--
        this.#evictOverflow()
        this.#next()
      })
    }
  }

  view(id) {
    this.#sweep()
    const job = this.#jobs.get(id)
    if (!job) return
    if (job.doneAt !== undefined) return { state: 'done', result: job.result }
    return job.running ? { state: 'running' } : { state: 'waiting', ahead: this.#waiting.indexOf(id) + this.#active }
  }
}
