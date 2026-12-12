import { privateCases } from './judge-cases.mjs'

// Server-only tests for the drills: the visible cases, small random ones, and full-size
// ones that a slow solution cannot finish. Expected answers come from the solvers here.

const MOD = 1_000_000_007n
const numbers = text => text.trim().split(/\s+/).map(Number)
const join = rows => rows.map(row => Array.isArray(row) ? row.join(' ') : row).join('\n')

function generator(seed) {
  let state = seed >>> 0
  return (low, high) => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return low + Math.floor(((t ^ t >>> 14) >>> 0) / 2 ** 32 * (high - low + 1))
  }
}
const list = (n, make) => Array.from({ length: n }, (_, i) => make(i))

function firstTrue(low, high, test) {
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (test(middle)) high = middle
    else low = middle + 1
  }
  return low
}

class Heap {
  items = []
  constructor(less) { this.less = less }
  push(value) {
    const { items, less } = this
    let i = items.push(value) - 1
    for (let up; i && less(items[i], items[up = (i - 1) >> 1]); i = up) [items[i], items[up]] = [items[up], items[i]]
  }
  pop() {
    const { items, less } = this
    const top = items[0], last = items.pop()
    if (items.length) {
      items[0] = last
      for (let i = 0; ;) {
        let best = i
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < items.length && less(items[child], items[best])) best = child
        if (best === i) break;
        [items[i], items[best]] = [items[best], items[i]]
        i = best
      }
    }
    return top
  }
}

const edges = (data, width) => list(data[1], i => data.slice(2 + i * width, 2 + (i + 1) * width))

// Each drill: solve(input) and large(random) inputs. small(random) is the same problem at toy size.
export const drillSuites = {
  '00-multi-test': {
    solve: input => numbers(input).slice(1).map(n => n > 2 && n % 2 === 0 ? 'YES' : 'NO').join('\n'),
    small: r => { const t = r(1, 9); return join([t, ...list(t, () => r(1, 12))]) },
    large: r => [join([1000, ...list(1000, i => 1_000_000_000 - i)])]
  },
  '01-prefix-queries': {
    solve(input) {
      const data = numbers(input), [n, q] = data, sums = [0]
      for (let i = 0; i < n; i++) sums.push(sums[i] + data[2 + i])
      return list(q, i => sums[data[3 + n + 2 * i]] - sums[data[2 + n + 2 * i] - 1]).join('\n')
    },
    make: (r, n, q, v) => join([[n, q], list(n, () => r(-v, v)), ...list(q, () => [r(1, n), r(1, n)].sort((a, b) => a - b))]),
    small(r) { return this.make(r, r(1, 9), r(1, 6), 9) },
    large(r) { return [this.make(r, 200_000, 200_000, 1_000_000_000)] }
  },
  '01-diff-array': {
    solve(input) {
      const data = numbers(input), [n, q] = data, change = Array(n + 2).fill(0)
      for (let i = 0; i < q; i++) {
        const [l, r, v] = data.slice(2 + 3 * i, 5 + 3 * i)
        change[l] += v
        change[r + 1] -= v
      }
      let now = 0
      return list(n, i => now += change[i + 1]).join(' ')
    },
    make: (r, n, q) => join([[n, q], ...list(q, () => [...[r(1, n), r(1, n)].sort((a, b) => a - b), r(-9, 9)])]),
    small(r) { return this.make(r, r(1, 9), r(1, 6)) },
    large(r) { return [this.make(r, 200_000, 200_000)] }
  },
  '02-bs-answer': {
    solve(input) {
      const [, k, ...wood] = numbers(input)
      return firstTrue(0, 1_000_000_001, x => wood.reduce((sum, a) => sum + Math.floor(a / (x + 1)), 0) < k)
    },
    make: (r, n, k, v) => join([[n, k], list(n, () => r(1, v))]),
    small(r) { return this.make(r, r(1, 7), r(1, 20), 30) },
    large(r) { return [this.make(r, 100_000, 1_000_000_000, 1_000_000_000), this.make(r, 100_000, 1, 1_000_000_000)] }
  },
  '02-ternary-peak': {
    solve: input => { const a = numbers(input).slice(1); return a.reduce((best, x, i) => x > a[best] ? i : best, 0) },
    make: (n, peak) => join([n, list(n, i => 1_000_000 - 2 * Math.abs(i - peak) - (i > peak ? 1 : 0))]),
    small(r) { const n = r(3, 12); return this.make(n, r(1, n - 2)) },
    large() { return [this.make(200_000, 199_998), this.make(200_000, 1)] }
  },
  '03-two-sum-sorted': {
    solve(input) {
      const [n, target, ...a] = numbers(input)
      const last = new Map(a.map((value, i) => [value, i]))
      const first = new Map()
      for (let i = 0; i < n; i++) if (!first.has(a[i])) first.set(a[i], i)
      for (let i = 0; i < n; i++) {
        const want = target - a[i]
        if ((last.get(want) ?? -1) <= i) continue
        // With equal values the smallest partner after i is expected.
        return `${i + 1} ${Math.max(first.get(want), i + 1) + 1}`
      }
      return '-1'
    },
    // Distinct values keep the pair for each i unique.
    small(r) {
      const a = [...new Set(list(r(2, 9), () => r(-15, 15)))].sort((x, y) => x - y)
      if (a.length < 2) a.push(a[0] + 1)
      return join([[a.length, r(-20, 20)], a])
    },
    large: () => [join([[200_000, 1], list(200_000, i => 2 * i)]), join([[200_000, 799_993], list(200_000, i => 4 * (i >> 1) + i % 2)])]
  },
  '03-var-window': {
    solve(input) {
      const [n, budget, ...a] = numbers(input)
      let sum = 0, left = 0, best = 0
      for (let right = 0; right < n; right++) {
        sum += a[right]
        while (sum > budget) sum -= a[left++]
        best = Math.max(best, right - left + 1)
      }
      return best
    },
    small: r => { const n = r(1, 9); return join([[n, r(0, 20)], list(n, () => r(0, 9))]) },
    large: r => [join([[200_000, 1_000_000_000_000], list(200_000, () => r(0, 20_000_000))])]
  },
  '04-coord-compress': {
    solve(input) {
      const a = numbers(input).slice(1)
      const rank = new Map([...new Set(a)].sort((x, y) => x - y).map((value, i) => [value, i]))
      return a.map(value => rank.get(value)).join(' ')
    },
    small: r => { const n = r(1, 9); return join([n, list(n, () => r(-4, 4) * 1_000_000_000)]) },
    large: r => [join([200_000, list(200_000, () => r(-1_000_000_000, 1_000_000_000) * 1000)])]
  },
  '05-bit-sum': {
    solve(input) {
      const data = numbers(input), [n, q] = data, tree = Array(n + 1).fill(0)
      const add = (i, v) => { for (; i <= n; i += i & -i) tree[i] += v }
      const sum = i => { let s = 0; for (; i; i -= i & -i) s += tree[i]; return s }
      for (let i = 1; i <= n; i++) add(i, data[1 + i])
      const out = []
      for (let i = 0; i < q; i++) {
        const [type, x, y] = data.slice(2 + n + 3 * i, 5 + n + 3 * i)
        if (type === 1) add(x, y)
        else out.push(sum(y) - sum(x - 1))
      }
      return out.join('\n')
    },
    make: (r, n, q, v) => join([[n, q], list(n, () => r(-v, v)), ...list(q, i => i % 2
      ? [2, ...[r(1, n), r(1, n)].sort((a, b) => a - b)] : [1, r(1, n), r(-v, v)])]),
    small(r) { return this.make(r, r(1, 9), r(2, 9), 9) },
    large(r) { return [this.make(r, 100_000, 100_000, 1_000_000)] }
  },
  '05-mono-nge': {
    solve(input) {
      const a = numbers(input).slice(1), answer = Array(a.length).fill(-1), stack = []
      for (let i = 0; i < a.length; i++) {
        while (stack.length && a[stack.at(-1)] < a[i]) answer[stack.pop()] = a[i]
        stack.push(i)
      }
      return answer.join(' ')
    },
    small: r => { const n = r(1, 9); return join([n, list(n, () => r(0, 9))]) },
    large: r => [join([200_000, list(200_000, i => 200_000 - i)]), join([200_000, list(200_000, () => r(0, 1_000_000_000))])]
  },
  '06-knapsack': {
    solve(input) {
      const [n, capacity, ...items] = numbers(input), best = Array(capacity + 1).fill(0)
      for (let i = 0; i < n; i++) {
        for (let c = capacity; c >= items[2 * i]; c--) best[c] = Math.max(best[c], best[c - items[2 * i]] + items[2 * i + 1])
      }
      return best[capacity]
    },
    make: (r, n, capacity, w) => join([[n, capacity], ...list(n, () => [r(1, w), r(1, 1000)])]),
    small(r) { return this.make(r, r(1, 6), r(1, 20), 12) },
    large(r) { return [this.make(r, 100, 10_000, 400)] }
  },
  '06-lis': {
    solve(input) {
      const tails = []
      for (const x of numbers(input).slice(1)) tails[firstTrue(0, tails.length, i => tails[i] >= x)] = x
      return tails.length
    },
    small: r => { const n = r(1, 10); return join([n, list(n, () => r(-6, 6))]) },
    large: r => [join([200_000, list(200_000, i => i)]), join([200_000, list(200_000, () => r(-1_000_000_000, 1_000_000_000))])]
  },
  '07-topo-sort': {
    solve(input) {
      const data = numbers(input), n = data[0], next = list(n + 1, () => []), degree = Array(n + 1).fill(0)
      for (const [u, v] of edges(data, 2)) {
        next[u].push(v)
        degree[v]++
      }
      const ready = new Heap((a, b) => a < b), order = []
      for (let u = 1; u <= n; u++) if (!degree[u]) ready.push(u)
      while (ready.items.length) {
        const u = ready.pop()
        order.push(u)
        for (const v of next[u]) if (!--degree[v]) ready.push(v)
      }
      return order.length === n ? order.join(' ') : '-1'
    },
    // Edges follow a hidden shuffled order, so the graph has no cycle unless one is added.
    make(r, n, m, cycle) {
      const order = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [order[i], order[j]] = [order[j], order[i]] }
      const rows = list(m, () => { const i = r(0, n - 2); return [order[i], order[r(i + 1, n - 1)]] })
      if (cycle) rows[0] = [rows[1][1], rows[1][0]]
      return join([[n, m], ...rows])
    },
    small(r) { const n = r(3, 7); return this.make(r, n, r(2, 8), r(0, 3) === 0) },
    large(r) { return [this.make(r, 100_000, 100_000), join([[100_000, 99_999], ...list(99_999, i => [100_000 - i, 99_999 - i])])] }
  },
  '07-dijkstra': {
    solve(input) {
      const data = numbers(input), n = data[0], next = list(n + 1, () => []), distance = Array(n + 1).fill(Infinity)
      for (const [u, v, w] of edges(data, 3)) next[u].push([v, w])
      const ready = new Heap((a, b) => a[0] < b[0])
      ready.push([distance[1] = 0, 1])
      while (ready.items.length) {
        const [d, u] = ready.pop()
        if (d > distance[u]) continue
        for (const [v, w] of next[u]) if (d + w < distance[v]) ready.push([distance[v] = d + w, v])
      }
      return Number.isFinite(distance[n]) ? distance[n] : -1
    },
    make: (r, n, m, w) => join([[n, m], ...list(m, () => [r(1, n), r(1, n), r(1, w)])]),
    small(r) { return this.make(r, r(2, 6), r(1, 10), 9) },
    large(r) {
      return [
        join([[100_000, 99_999], ...list(99_999, i => [i + 1, i + 2, 1_000_000_000])]),
        // Every relaxation through the middle layer improves the target, punishing a plain queue.
        join([[50_002, 100_000], ...list(50_000, i => [1, i + 2, i + 1]), ...list(50_000, i => [i + 2, 50_002, 2 * (50_000 - i)])])
      ]
    }
  },
  '08-kth-ancestor': {
    solve(input) {
      const data = numbers(input), [n, q] = data, up = [[0, 0, ...data.slice(2, n + 1)]]
      for (let j = 1; j < 17; j++) up.push(up[j - 1].map(mid => up[j - 1][mid]))
      return list(q, i => {
        let [u, k] = data.slice(n + 1 + 2 * i, n + 3 + 2 * i)
        if (k >= n) return -1
        for (let j = 0; j < 17; j++) if (k >> j & 1) u = up[j][u]
        return u || -1
      }).join('\n')
    },
    make: (r, n, q, parent, depth) => join([[n, q], list(n - 1, i => parent(i + 2)), ...list(q, () => [r(1, n), r(1, depth)])]),
    small(r) { const n = r(2, 9); return this.make(r, n, r(1, 8), v => r(1, v - 1), n) },
    large(r) { return [this.make(r, 100_000, 100_000, v => v - 1, 100_000), this.make(r, 100_000, 100_000, v => r(Math.max(1, v - 50), v - 1), 1_000_000_000)] }
  },
  '09-sieve': {
    solve(input) {
      const n = Number(input), composite = new Uint8Array(n + 1)
      let count = 0
      for (let p = 2; p <= n; p++) {
        if (composite[p]) continue
        count++
        for (let m = p * p; m <= n; m += p) composite[m] = 1
      }
      return count
    },
    small: r => String(r(1, 200)),
    large: () => ['1000000', '999983']
  },
  '09-modpow': {
    solve: input => input.trim().split('\n').slice(1).map(line => {
      let [base, power] = line.split(' ').map(BigInt), result = 1n
      for (base %= MOD; power; power >>= 1n, base = base * base % MOD) if (power & 1n) result = result * base % MOD
      return result
    }).join('\n'),
    small: r => { const t = r(1, 6); return join([t, ...list(t, () => [r(0, 12), r(0, 12)])]) },
    large: r => [join([10_000, ...list(10_000, i => [(10n ** 18n - BigInt(r(0, 1_000_000_000))).toString(), (10n ** 18n - BigInt(i)).toString()])])]
  },
  '10-z-borders': {
    solve(input) {
      const text = input.trim(), border = [0]
      for (let i = 1, k = 0; i < text.length; i++) {
        while (k && text[i] !== text[k]) k = border[k - 1]
        border.push(text[i] === text[k] ? ++k : k)
      }
      return border.at(-1)
    },
    small: r => list(r(1, 10), () => 'ab'[r(0, 1)]).join(''),
    // One letter changed near the middle makes every comparison of long borders late to fail.
    large: () => ['a'.repeat(200_000), 'a'.repeat(100_000) + 'b' + 'a'.repeat(99_999), 'ab'.repeat(99_999) + 'b']
  },
  '11-constructive': {
    solve(input) {
      const n = Number(input)
      if (n === 1) return '1'
      if (n < 4) return 'NO SOLUTION'
      return [...list(Math.floor(n / 2), i => 2 * i + 2), ...list(Math.ceil(n / 2), i => 2 * i + 1)].join(' ')
    },
    small: r => String(r(1, 12)),
    large: () => ['100000', '99999']
  }
}

const cache = new Map()

export function drillCases(drill, lab) {
  if (cache.has(drill.id)) return cache.get(drill.id)
  const visible = drill.cases.map(({ input, expected }) => ({ input, expected, stress: false }))
  let cases
  if (drill.labIndex !== undefined) cases = [...visible, ...privateCases(drill.labIndex, lab)]
  else {
    const suite = drillSuites[drill.id]
    const random = generator([...drill.id].reduce((seed, letter) => seed * 31 + letter.charCodeAt(0) | 0, 7))
    const check = (input, stress) => ({ input, expected: String(suite.solve(input)), stress })
    cases = [...visible, ...list(6, () => check(suite.small(random), false)), ...suite.large(random).map(input => check(input, true))]
  }
  cache.set(drill.id, cases)
  return cases
}
