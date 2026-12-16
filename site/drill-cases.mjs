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
  },
  '00-debug': {
    solve(input) {
      const data = numbers(input)
      const t = data[0]
      let p = 1
      for (let tc = 1; tc <= t; tc++) {
        const n = data[p++]
        let cur = data[p], best = data[p]
        for (let i = 1; i < n; i++) {
          const x = data[p + i]
          cur = cur + x > x ? cur + x : x
          if (cur > best) best = cur
        }
        p += n
        if (best < 0) return `${tc} ${best}`
      }
      return 'ALL PASS'
    },
    small(r) {
      const t = r(1, 5)
      const rows = [t]
      for (let i = 0; i < t; i++) {
        const n = r(1, 8)
        rows.push(n)
        const allNeg = r(0, 3) === 0
        rows.push(list(n, () => allNeg ? r(-9, -1) : r(-6, 5)))
      }
      return join(rows)
    },
    large(r) {
      const mixed = list(100_000, () => r(-1000, 1000))
      mixed[50_000] = 1000
      const allNeg = list(100_000, () => r(-1_000_000_000, -1))
      const passRows = [1000]
      for (let i = 0; i < 1000; i++) {
        passRows.push(200)
        const arr = list(200, () => r(-1000, -1))
        arr[r(0, 199)] = 0
        passRows.push(arr)
      }
      return [join([2, 100_000, mixed, 100_000, allNeg]), join(passRows)]
    }
  },
  '01-backtrack': {
    solve(input) {
      const lines = input.trim().split(/\r?\n/)
      const n = Number(lines[0])
      const blocked = new Int32Array(n)
      for (let r = 0; r < n; r++) {
        const row = lines[r + 1].trim()
        let mask = 0
        for (let c = 0; c < n; c++) if (row[c] === '*') mask |= 1 << c
        blocked[r] = mask
      }
      const all = (1 << n) - 1
      const dfs = (row, cols, d1, d2) => {
        if (row === n) return 1
        let avail = all & ~(cols | d1 | d2 | blocked[row])
        let ways = 0
        while (avail) {
          const bit = avail & -avail
          avail ^= bit
          ways += dfs(row + 1, cols | bit, (d1 | bit) << 1, (d2 | bit) >>> 1)
        }
        return ways
      }
      return dfs(0, 0, 0, 0)
    },
    small(r) {
      const n = r(1, 7)
      return join([n, ...list(n, () => list(n, () => r(0, 5) === 0 ? '*' : '.').join(''))])
    },
    large(r) {
      const open11 = join([11, ...list(11, () => '.'.repeat(11))])
      const grid12 = list(12, () => Array(12).fill('.'))
      for (let i = 0; i < 4; i++) grid12[r(0, 11)][r(0, 11)] = '*'
      return [open11, join([12, ...grid12.map(row => row.join(''))])]
    }
  },
  '05-sparse': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const kMax = 32 - Math.clz32(n)
      const st = Array.from({ length: kMax }, () => new Int32Array(n))
      for (let i = 0; i < n; i++) st[0][i] = data[2 + i]
      for (let k = 1; k < kMax; k++) {
        const prev = st[k - 1], cur = st[k], half = 1 << (k - 1), limit = n - (1 << k) + 1
        for (let i = 0; i < limit; i++) cur[i] = prev[i] < prev[i + half] ? prev[i] : prev[i + half]
      }
      const out = new Array(q)
      for (let i = 0; i < q; i++) {
        const l = data[2 + n + 2 * i] - 1, r = data[3 + n + 2 * i] - 1
        const j = 31 - Math.clz32(r - l + 1)
        const a = st[j][l], b = st[j][r - (1 << j) + 1]
        out[i] = a < b ? a : b
      }
      return out.join('\n')
    },
    make: (r, n, q, v) => join([[n, q], list(n, () => r(-v, v)), ...list(q, () => [r(1, n), r(1, n)].sort((a, b) => a - b))]),
    small(r) { return this.make(r, r(1, 10), r(1, 8), 20) },
    large(r) { return [this.make(r, 150_000, 200_000, 1_000_000_000)] }
  },
  '05-lazy': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const initPref = new BigInt64Array(n + 1)
      for (let i = 1; i <= n; i++) initPref[i] = initPref[i - 1] + BigInt(data[1 + i])
      const b1 = new BigInt64Array(n + 2), b2 = new BigInt64Array(n + 2)
      const addBit = (bit, i, v) => { for (; i <= n + 1; i += i & -i) bit[i] += v }
      const sumBit = (bit, i) => { let s = 0n; for (; i > 0; i -= i & -i) s += bit[i]; return s }
      const pref = x => BigInt(x) * sumBit(b1, x) - sumBit(b2, x)
      const out = []
      let p = 2 + n
      for (let i = 0; i < q; i++) {
        const type = data[p++], l = data[p++], r = data[p++]
        if (type === 1) {
          const v = BigInt(data[p++])
          addBit(b1, l, v)
          addBit(b1, r + 1, -v)
          addBit(b2, l, v * BigInt(l - 1))
          addBit(b2, r + 1, -v * BigInt(r))
        } else {
          out.push((initPref[r] - initPref[l - 1] + pref(r) - pref(l - 1)).toString())
        }
      }
      return out.join('\n')
    },
    make(r, n, q, v, dv) {
      const ops = list(q, i => {
        const [a, b] = [r(1, n), r(1, n)].sort((x, y) => x - y)
        return i % 2 === 0 && i !== q - 1 ? [1, a, b, r(-dv, dv)] : [2, a, b]
      })
      return join([[n, q], list(n, () => r(-v, v)), ...ops])
    },
    small(r) { return this.make(r, r(1, 10), r(2, 10), 15, 10) },
    large(r) { return [this.make(r, 100_000, 100_000, 1_000_000, 100_000)] }
  },
  '05-persist': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const a = data.slice(2, 2 + n)
      const vals = [...new Set(a)].sort((x, y) => x - y)
      const m = vals.length
      const maxNodes = n * (33 - Math.clz32(Math.max(1, m))) + 10
      const left = new Int32Array(maxNodes), right = new Int32Array(maxNodes), count = new Int32Array(maxNodes)
      const roots = new Int32Array(n + 1)
      let ptr = 1
      for (let i = 0; i < n; i++) {
        const rank = firstTrue(0, m, idx => vals[idx] >= a[i])
        let old = roots[i], l = 0, r = m
        const root = ptr
        while (true) {
          const node = ptr++
          count[node] = count[old] + 1
          left[node] = left[old]
          right[node] = right[old]
          if (r - l === 1) break
          const mid = (l + r) >> 1
          if (rank < mid) {
            old = left[old]
            r = mid
            left[node] = ptr
          } else {
            old = right[old]
            l = mid
            right[node] = ptr
          }
        }
        roots[i + 1] = root
      }
      const out = new Array(q)
      for (let i = 0; i < q; i++) {
        const ql = data[2 + n + 3 * i], qr = data[3 + n + 3 * i]
        let k = data[4 + n + 3 * i]
        let u = roots[ql - 1], v = roots[qr], l = 0, r = m
        while (r - l > 1) {
          const mid = (l + r) >> 1
          const inLeft = count[left[v]] - count[left[u]]
          if (k <= inLeft) {
            u = left[u]; v = left[v]; r = mid
          } else {
            k -= inLeft; u = right[u]; v = right[v]; l = mid
          }
        }
        out[i] = vals[l]
      }
      return out.join('\n')
    },
    make(r, n, q, v) {
      const qs = list(q, () => {
        const [a, b] = [r(1, n), r(1, n)].sort((x, y) => x - y)
        return [a, b, r(1, b - a + 1)]
      })
      return join([[n, q], list(n, () => r(-v, v)), ...qs])
    },
    small(r) { return this.make(r, r(1, 10), r(1, 8), 6) },
    large(r) { return [this.make(r, 50_000, 50_000, 1_000_000_000)] }
  },
  '05-treap': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const left = new Int32Array(n + 1), right = new Int32Array(n + 1), size = new Int32Array(n + 1)
      const flip = new Uint8Array(n + 1), prio = new Uint32Array(n + 1)
      let seed = 0x9E3779B9
      for (let i = 1; i <= n; i++) {
        size[i] = 1
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        prio[i] = seed
      }
      const push = v => {
        if (!v || !flip[v]) return
        const tmp = left[v]; left[v] = right[v]; right[v] = tmp
        if (left[v]) flip[left[v]] ^= 1
        if (right[v]) flip[right[v]] ^= 1
        flip[v] = 0
      }
      const pull = v => { size[v] = size[left[v]] + 1 + size[right[v]] }
      const split = (v, k) => {
        if (!v) return [0, 0]
        push(v)
        const ls = size[left[v]]
        if (k <= ls) {
          const [a, b] = split(left[v], k)
          left[v] = b
          pull(v)
          return [a, v]
        }
        const [a, b] = split(right[v], k - ls - 1)
        right[v] = a
        pull(v)
        return [v, b]
      }
      const merge = (a, b) => {
        if (!a || !b) return a || b
        if (prio[a] > prio[b]) {
          push(a)
          right[a] = merge(right[a], b)
          pull(a)
          return a
        }
        push(b)
        left[b] = merge(a, left[b])
        pull(b)
        return b
      }
      let root = 0
      for (let i = 1; i <= n; i++) root = merge(root, i)
      for (let i = 0; i < q; i++) {
        const l = data[2 + 2 * i], r = data[3 + 2 * i]
        const [rest, after] = split(root, r)
        const [before, block] = split(rest, l - 1)
        if (block) flip[block] ^= 1
        root = merge(merge(before, block), after)
      }
      const out = [], stack = []
      let v = root
      while (stack.length || v) {
        while (v) { push(v); stack.push(v); v = left[v] }
        v = stack.pop()
        out.push(v)
        v = right[v]
      }
      return out.join(' ')
    },
    make: (r, n, q) => join([[n, q], ...list(q, () => [r(1, n), r(1, n)].sort((a, b) => a - b))]),
    small(r) { return this.make(r, r(1, 10), r(0, 10)) },
    large(r) { return [this.make(r, 50_000, 50_000)] }
  },
  '06-digit': {
    solve(input) {
      const [lowStr, highStr, kStr] = input.trim().split(/\s+/)
      const low = BigInt(lowStr), high = BigInt(highStr), k = Number(kStr)
      const countUpTo = x => {
        if (x < 0n) return 0n
        let free = Array(k).fill(0n)
        let tight = 0
        for (const ch of x.toString()) {
          const lim = ch.charCodeAt(0) - 48
          const next = Array(k).fill(0n)
          for (let s = 0; s < k; s++) {
            const ways = free[s]
            if (ways === 0n) continue
            for (let d = 0; d < 10; d++) next[(s + d) % k] += ways
          }
          for (let d = 0; d < lim; d++) next[(tight + d) % k] += 1n
          tight = (tight + lim) % k
          free = next
        }
        return free[0] + (tight === 0 ? 1n : 0n)
      }
      return (countUpTo(high) - countUpTo(low - 1n)).toString()
    },
    small(r) {
      const [a, b] = [r(0, 500), r(0, 500)].sort((x, y) => x - y)
      return `${a} ${b} ${r(1, 15)}`
    },
    large: () => ['0 1000000000000000000 97', '123456789012345678 987654321098765432 83']
  },
  '06-matpow': {
    solve(input) {
      const tokens = input.trim().split(/\s+/).map(BigInt)
      const k = Number(tokens[0]), n = tokens[1]
      const c = tokens.slice(2, 2 + k).map(x => x % MOD)
      const f = tokens.slice(2 + k, 2 + 2 * k).map(x => x % MOD)
      if (n < BigInt(k)) return f[Number(n)].toString()
      const mul = (A, B) => {
        const C = Array.from({ length: k }, () => Array(k).fill(0n))
        for (let i = 0; i < k; i++) {
          for (let m = 0; m < k; m++) {
            const aim = A[i][m]
            if (aim === 0n) continue
            for (let j = 0; j < k; j++) C[i][j] = (C[i][j] + aim * B[m][j]) % MOD
          }
        }
        return C
      }
      let base = Array.from({ length: k }, (_, i) => i === 0 ? [...c] : Array.from({ length: k }, (_, j) => j === i - 1 ? 1n : 0n))
      let res = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => i === j ? 1n : 0n))
      for (let e = n - BigInt(k) + 1n; e > 0n; e >>= 1n) {
        if (e & 1n) res = mul(res, base)
        base = mul(base, base)
      }
      let ans = 0n
      for (let i = 0; i < k; i++) ans = (ans + res[0][i] * f[k - 1 - i]) % MOD
      return ans.toString()
    },
    small(r) {
      const k = r(1, 4), n = r(0, 15)
      return join([[k, n], list(k, () => r(0, 10)), list(k, () => r(0, 10))])
    },
    large(r) {
      return [
        join([[15, '1000000000000000000'], list(15, () => r(0, 1_000_000_006)), list(15, () => r(0, 1_000_000_006))]),
        join([[20, '999999999999999999'], list(20, () => r(0, 1_000_000_006)), list(20, () => r(0, 1_000_000_006))])
      ]
    }
  },
  '06-dp-opt': {
    solve(input) {
      const tokens = input.trim().split(/\s+/)
      const n = Number(tokens[0]), fixed = BigInt(tokens[1])
      const chain = [[0n, 0n]]
      let head = 0, p = 0n, dp = 0n
      const useless = (a, b, c) => (c[1] - a[1]) * (a[0] - b[0]) <= (b[1] - a[1]) * (a[0] - c[0])
      for (let i = 0; i < n; i++) {
        p += BigInt(tokens[2 + i])
        while (chain.length - head >= 2 &&
          chain[head + 1][0] * p + chain[head + 1][1] <= chain[head][0] * p + chain[head][1]) head++
        dp = chain[head][0] * p + chain[head][1] + p * p + fixed
        const line = [-2n * p, dp + p * p]
        while (chain.length - head >= 2 && useless(chain[chain.length - 2], chain[chain.length - 1], line)) chain.pop()
        chain.push(line)
      }
      return dp.toString()
    },
    small(r) {
      const n = r(1, 10), c = r(0, 50)
      return join([[n, c], list(n, () => r(1, 10))])
    },
    large(r) {
      return [
        join([[100_000, 1_000_000_000], list(100_000, () => r(1, 1000))]),
        join([[100_000, 50_000], list(100_000, () => r(1, 200))])
      ]
    }
  },
  '07-scc': {
    solve(input) {
      const data = numbers(input), [n, m] = data
      const adj = list(n + 1, () => []), rev = list(n + 1, () => [])
      for (let i = 0; i < m; i++) {
        const u = data[2 + 2 * i], v = data[3 + 2 * i]
        adj[u].push(v)
        rev[v].push(u)
      }
      const seen = new Uint8Array(n + 1), at = new Int32Array(n + 1), order = []
      const stack = []
      for (let s = 1; s <= n; s++) {
        if (seen[s]) continue
        seen[s] = 1
        stack.push(s)
        while (stack.length) {
          const u = stack[stack.length - 1]
          if (at[u] === adj[u].length) {
            order.push(u)
            stack.pop()
          } else {
            const v = adj[u][at[u]++]
            if (!seen[v]) { seen[v] = 1; stack.push(v) }
          }
        }
      }
      const rep = new Int32Array(n + 1)
      let count = 0
      const todo = []
      for (let idx = order.length - 1; idx >= 0; idx--) {
        const s = order[idx]
        if (rep[s]) continue
        count++
        const nodes = [s]
        rep[s] = -1
        todo.push(s)
        let mn = s
        while (todo.length) {
          const u = todo.pop()
          for (const v of rev[u]) {
            if (!rep[v]) {
              rep[v] = -1
              if (v < mn) mn = v
              nodes.push(v)
              todo.push(v)
            }
          }
        }
        for (const u of nodes) rep[u] = mn
      }
      return `${count}\n${Array.from(rep.subarray(1)).join(' ')}`
    },
    small(r) {
      const n = r(1, 8), m = r(0, 14)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n)])])
    },
    large(r) {
      const n = 100_000, rows = []
      for (let i = 1; i < 50_000; i++) rows.push([i, i + 1])
      rows.push([50_000, 1])
      for (let i = 50_001; i < n; i++) rows.push([i, i + 1])
      rows.push([50_000, 50_001])
      while (rows.length < 200_000) rows.push([r(1, n), r(1, n)])
      return [join([[n, rows.length], ...rows])]
    }
  },
  '07-euler': {
    solve(input) {
      const data = numbers(input), [n, m] = data
      const adj = list(n + 1, () => []), indeg = new Int32Array(n + 1), outdeg = new Int32Array(n + 1)
      for (let i = 0; i < m; i++) {
        const u = data[2 + 2 * i], v = data[3 + 2 * i]
        adj[u].push(v)
        outdeg[u]++
        indeg[v]++
      }
      if (outdeg[1] !== indeg[1] + 1 || indeg[n] !== outdeg[n] + 1) return '-1'
      for (let v = 2; v < n; v++) if (outdeg[v] !== indeg[v]) return '-1'
      for (let v = 1; v <= n; v++) adj[v].sort((a, b) => b - a)
      const stack = [1], path = []
      while (stack.length) {
        const u = stack[stack.length - 1]
        if (adj[u].length) stack.push(adj[u].pop())
        else path.push(stack.pop())
      }
      if (path.length !== m + 1) return '-1'
      path.reverse()
      return path.join(' ')
    },
    makeWalk(r, n, m, breakIt) {
      const rows = []
      let cur = 1
      for (let i = 0; i < m - 1; i++) {
        const nxt = r(1, n)
        rows.push([cur, nxt])
        cur = nxt
      }
      rows.push([cur, n])
      if (breakIt && rows.length >= 2) rows[0] = [n, 1]
      for (let i = rows.length - 1; i > 0; i--) {
        const j = r(0, i);
        [rows[i], rows[j]] = [rows[j], rows[i]]
      }
      return join([[n, rows.length], ...rows])
    },
    small(r) { return this.makeWalk(r, r(2, 6), r(2, 10), r(0, 3) === 0) },
    large(r) {
      const valid = this.makeWalk(r, 50_000, 100_000, false)
      const discRows = [[2, 3], [3, 2]]
      let cur = 1
      for (let i = 0; i < 99_997; i++) {
        const nxt = r(4, 50_000)
        discRows.push([cur, nxt])
        cur = nxt
      }
      discRows.push([cur, 50_000])
      return [valid, join([[50_000, discRows.length], ...discRows])]
    }
  },
  '07-flow': {
    solve(input) {
      const data = numbers(input), [n, m] = data
      const to = new Int32Array(2 * m), nxt = new Int32Array(2 * m), cap = new Float64Array(2 * m)
      const head = new Int32Array(n + 1).fill(-1)
      let ec = 0
      const addEdge = (u, v, c) => {
        to[ec] = v; cap[ec] = c; nxt[ec] = head[u]; head[u] = ec++
        to[ec] = u; cap[ec] = 0; nxt[ec] = head[v]; head[v] = ec++
      }
      for (let i = 0; i < m; i++) addEdge(data[2 + 3 * i], data[3 + 3 * i], data[4 + 3 * i])
      const dist = new Int32Array(n + 1), cur = new Int32Array(n + 1), q = new Int32Array(n + 1)
      const bfs = () => {
        dist.fill(-1)
        let qh = 0, qt = 0
        dist[1] = 0
        q[qt++] = 1
        while (qh < qt) {
          const u = q[qh++]
          for (let e = head[u]; e !== -1; e = nxt[e]) {
            if (cap[e] > 0 && dist[to[e]] === -1) {
              dist[to[e]] = dist[u] + 1
              q[qt++] = to[e]
            }
          }
        }
        return dist[n] !== -1
      }
      const dfs = (u, pushed) => {
        if (u === n || pushed === 0) return pushed
        for (let e = cur[u]; e !== -1; e = nxt[e]) {
          cur[u] = e
          const v = to[e]
          if (cap[e] > 0 && dist[v] === dist[u] + 1) {
            const tr = dfs(v, pushed < cap[e] ? pushed : cap[e])
            if (tr > 0) {
              cap[e] -= tr
              cap[e ^ 1] += tr
              return tr
            }
          }
        }
        return 0
      }
      let flow = 0
      while (bfs()) {
        cur.set(head)
        while (true) {
          const pushed = dfs(1, Infinity)
          if (!pushed) break
          flow += pushed
        }
      }
      return flow
    },
    small(r) {
      const n = r(2, 7), m = r(0, 14)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n), r(1, 20)])])
    },
    large(r) {
      const layered = []
      for (let u = 2; u <= 101; u++) layered.push([1, u, r(500_000_000, 1_000_000_000)])
      for (let u = 2; u <= 101; u++) {
        for (let k = 0; k < 4; k++) layered.push([u, 102 + r(0, 99), r(100_000_000, 1_000_000_000)])
      }
      for (let u = 102; u <= 201; u++) {
        for (let k = 0; k < 4; k++) layered.push([u, 202 + r(0, 99), r(100_000_000, 1_000_000_000)])
      }
      for (let u = 202; u <= 301; u++) {
        for (let k = 0; k < 4; k++) layered.push([u, 302 + r(0, 97), r(100_000_000, 1_000_000_000)])
      }
      for (let u = 302; u <= 399; u++) layered.push([u, 400, r(500_000_000, 1_000_000_000)])

      const bip = []
      for (let i = 0; i < 200; i++) bip.push([1, 2 + i, 1])
      for (let i = 0; i < 200; i++) bip.push([202 + i, 402, 1])
      for (let i = 0; i < 1400; i++) bip.push([2 + r(0, 199), 202 + r(0, 199), 1])
      return [join([[400, layered.length], ...layered]), join([[402, bip.length], ...bip])]
    }
  },
  '07-dyncon': {
    solve(input) {
      const tokens = input.trim().split(/\s+/)
      const n = Number(tokens[0]), q = Number(tokens[1])
      const tree = Array.from({ length: 4 * q + 5 }, () => [])
      const asked = new Uint8Array(q)
      const addInterval = (ql, qr, u, v) => {
        const todo = [1, 0, q]
        while (todo.length) {
          const r = todo.pop(), l = todo.pop(), node = todo.pop()
          if (qr <= l || r <= ql) continue
          if (ql <= l && r <= qr) { tree[node].push(u, v); continue }
          const mid = (l + r) >> 1
          todo.push(2 * node + 1, mid, r, 2 * node, l, mid)
        }
      }
      const since = new Map()
      const stride = n + 1
      let p = 2
      for (let i = 0; i < q; i++) {
        const kind = tokens[p++]
        if (kind === '?') { asked[i] = 1; continue }
        const a = Number(tokens[p++]), b = Number(tokens[p++])
        const u = a < b ? a : b, v = a < b ? b : a
        const key = u * stride + v
        if (kind === '+') since.set(key, i)
        else {
          const start = since.get(key)
          since.delete(key)
          addInterval(start, i, u, v)
        }
      }
      for (const [key, start] of since) addInterval(start, q, Math.floor(key / stride), key % stride)
      const parent = Int32Array.from({ length: n + 1 }, (_, i) => i)
      const sz = new Int32Array(n + 1).fill(1)
      const histA = [], histB = [], out = []
      const find = x => { while (parent[x] !== x) x = parent[x]; return x }
      const walk = (node, l, r) => {
        const before = histA.length
        const bucket = tree[node]
        for (let i = 0; i < bucket.length; i += 2) {
          let a = find(bucket[i]), b = find(bucket[i + 1])
          if (a !== b) {
            if (sz[a] > sz[b]) { const t = a; a = b; b = t }
            parent[a] = b
            sz[b] += sz[a]
            histA.push(a); histB.push(b)
          }
        }
        if (r - l === 1) {
          if (asked[l]) out.push(n - histA.length)
        } else {
          const mid = (l + r) >> 1
          walk(2 * node, l, mid)
          walk(2 * node + 1, mid, r)
        }
        while (histA.length > before) {
          const a = histA.pop(), b = histB.pop()
          parent[a] = a
          sz[b] -= sz[a]
        }
      }
      walk(1, 0, q)
      return out.join('\n')
    },
    small(r) {
      const n = r(2, 7), q = r(3, 12)
      const active = [], activeSet = new Set(), ops = []
      for (let i = 0; i < q; i++) {
        if (i === q - 1 || r(0, 2) === 0) { ops.push('?'); continue }
        if (active.length && r(0, 1) === 0) {
          const idx = r(0, active.length - 1)
          const [u, v] = active[idx]
          active[idx] = active[active.length - 1]; active.pop()
          activeSet.delete(u * 100 + v)
          ops.push(`- ${u} ${v}`)
        } else {
          let u = r(1, n), v = r(1, n)
          if (u === v) v = u % n + 1
          if (u > v) [u, v] = [v, u]
          if (activeSet.has(u * 100 + v)) { ops.push('?'); continue }
          activeSet.add(u * 100 + v)
          active.push([u, v])
          ops.push(`+ ${u} ${v}`)
        }
      }
      return join([[n, ops.length], ...ops])
    },
    large(r) {
      const n = 50_000, ops = [], active = [], activeSet = new Set()
      const add = (u, v) => {
        if (u > v) [u, v] = [v, u]
        const key = u * 60_000 + v
        if (u === v || activeSet.has(key)) return false
        activeSet.add(key); active.push([u, v]); ops.push(`+ ${u} ${v}`); return true
      }
      for (let i = 1; i < n; i++) add(i, i + 1)
      while (ops.length < 100_000) {
        const mode = ops.length % 3
        if (mode === 0) ops.push('?')
        else if (mode === 1 && active.length) {
          const idx = r(0, active.length - 1)
          const [u, v] = active[idx]
          active[idx] = active[active.length - 1]; active.pop()
          activeSet.delete(u * 60_000 + v)
          ops.push(`- ${u} ${v}`)
        } else if (!add(r(1, n), r(1, n))) ops.push('?')
      }
      return [join([[n, ops.length], ...ops])]
    }
  },
  '08-hld': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const val = new Int32Array(n + 1)
      for (let i = 1; i <= n; i++) val[i] = data[1 + i]
      const adj = list(n + 1, () => [])
      let p = 2 + n
      for (let i = 0; i < n - 1; i++) {
        const u = data[p++], v = data[p++]
        adj[u].push(v); adj[v].push(u)
      }
      const parent = new Int32Array(n + 1), depth = new Int32Array(n + 1)
      const sz = new Int32Array(n + 1).fill(1), heavy = new Int32Array(n + 1)
      const order = new Int32Array(n)
      let ordLen = 0
      order[ordLen++] = 1
      for (let i = 0; i < ordLen; i++) {
        const u = order[i]
        for (const v of adj[u]) {
          if (v !== parent[u]) {
            parent[v] = u
            depth[v] = depth[u] + 1
            order[ordLen++] = v
          }
        }
      }
      for (let i = ordLen - 1; i >= 1; i--) {
        const v = order[i], par = parent[v]
        sz[par] += sz[v]
        if (!heavy[par] || sz[v] > sz[heavy[par]]) heavy[par] = v
      }
      const top = new Int32Array(n + 1), pos = new Int32Array(n + 1)
      let curPos = 0
      for (let i = 0; i < ordLen; i++) {
        const u = order[i]
        if (parent[u] && heavy[parent[u]] === u) continue
        for (let v = u; v; v = heavy[v]) { top[v] = u; pos[v] = curPos++ }
      }
      const seg = new Int32Array(2 * n)
      for (let v = 1; v <= n; v++) seg[n + pos[v]] = val[v]
      for (let i = n - 1; i > 0; i--) seg[i] = seg[2 * i] > seg[2 * i + 1] ? seg[2 * i] : seg[2 * i + 1]
      const rangeMax = (l, r) => {
        let best = -2_000_000_000
        for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
          if (l & 1) { if (seg[l] > best) best = seg[l]; l++ }
          if (r & 1) { r--; if (seg[r] > best) best = seg[r] }
        }
        return best
      }
      const out = []
      for (let i = 0; i < q; i++) {
        const type = data[p++], a = data[p++], b = data[p++]
        if (type === 1) {
          let idx = n + pos[a]
          seg[idx] = b
          for (idx >>= 1; idx > 0; idx >>= 1) seg[idx] = seg[2 * idx] > seg[2 * idx + 1] ? seg[2 * idx] : seg[2 * idx + 1]
        } else {
          let u = a, v = b, ans = -2_000_000_000
          while (top[u] !== top[v]) {
            if (depth[top[u]] < depth[top[v]]) { const t = u; u = v; v = t }
            const cand = rangeMax(pos[top[u]], pos[u])
            if (cand > ans) ans = cand
            u = parent[top[u]]
          }
          const l = pos[u] < pos[v] ? pos[u] : pos[v], r = pos[u] > pos[v] ? pos[u] : pos[v]
          const cand = rangeMax(l, r)
          if (cand > ans) ans = cand
          out.push(ans)
        }
      }
      return out.join('\n')
    },
    make(r, n, q, parentFn, vMax) {
      const vals = list(n, () => r(-vMax, vMax))
      const es = list(n - 1, i => [parentFn(i + 2), i + 2])
      const qs = list(q, i => i % 3 === 0 && i !== q - 1 ? [1, r(1, n), r(-vMax, vMax)] : [2, r(1, n), r(1, n)])
      return join([[n, q], vals, ...es, ...qs])
    },
    small(r) { return this.make(r, r(1, 10), r(2, 10), v => r(1, v - 1), 20) },
    large(r) {
      return [
        this.make(r, 50_000, 50_000, v => v - 1, 1_000_000_000),
        this.make(r, 50_000, 50_000, v => r(Math.max(1, v - 10), v - 1), 1_000_000_000)
      ]
    }
  },
  '08-centroid': {
    solve(input) {
      const data = numbers(input), [n, k] = data
      const adj = list(n + 1, () => [])
      for (let i = 0; i < n - 1; i++) {
        const u = data[2 + 2 * i], v = data[3 + 2 * i]
        adj[u].push(v); adj[v].push(u)
      }
      const removed = new Uint8Array(n + 1), parent = new Int32Array(n + 1)
      const sz = new Int32Array(n + 1), depth = new Int32Array(n + 1), count = new Int32Array(n + 1)
      const collect = (s, cameFrom, d) => {
        const order = [s]
        parent[s] = cameFrom; depth[s] = d
        for (let i = 0; i < order.length; i++) {
          const u = order[i]
          for (const v of adj[u]) {
            if (v !== parent[u] && !removed[v]) {
              parent[v] = u; depth[v] = depth[u] + 1
              order.push(v)
            }
          }
        }
        return order
      }
      let ans = 0
      const pieces = [1]
      while (pieces.length) {
        const order = collect(pieces.pop(), 0, 0)
        const total = order.length
        let centroid = order[0]
        for (let i = total - 1; i >= 0; i--) {
          const u = order[i]
          let s = 1
          for (const v of adj[u]) if (v !== parent[u] && !removed[v]) s += sz[v]
          sz[u] = s
          if (2 * s >= total) { centroid = u; break }
        }
        removed[centroid] = 1
        count[0] = 1
        let deepest = 0
        for (const start of adj[centroid]) {
          if (removed[start]) continue
          const piece = collect(start, centroid, 1)
          for (let i = 0; i < piece.length; i++) {
            const d = depth[piece[i]]
            if (d <= k) ans += count[k - d]
          }
          for (let i = 0; i < piece.length; i++) {
            const d = depth[piece[i]]
            if (d <= k) count[d]++
          }
          const maxD = depth[piece[piece.length - 1]]
          if (maxD > deepest) deepest = maxD
          pieces.push(start)
        }
        const clearTo = deepest < k ? deepest : k
        for (let d = 0; d <= clearTo; d++) count[d] = 0
      }
      return ans
    },
    small(r) {
      const n = r(1, 12), k = r(1, n)
      return join([[n, k], ...list(n - 1, i => [r(1, i + 1), i + 2])])
    },
    large(r) {
      return [
        join([[50_000, 15], ...list(49_999, i => [r(Math.max(1, i - 20), i + 1), i + 2])]),
        join([[50_000, 2], ...list(49_999, i => [1, i + 2])]),
        join([[50_000, 500], ...list(49_999, i => [i + 1, i + 2])])
      ]
    }
  },
  '09-divsum': {
    solve(input) {
      const [n, m] = input.trim().split(/\s+/).map(BigInt)
      let ans = (n % MOD) * (m % MOD) % MOD
      const last = n < m ? n : m
      for (let l = 1n; l <= last;) {
        const q = n / l
        let r = n / q
        if (r > last) r = last
        const sum = (l + r) * (r - l + 1n) / 2n
        ans = (ans - (q % MOD) * (sum % MOD) % MOD + MOD) % MOD
        l = r + 1n
      }
      return ans.toString()
    },
    small: r => `${r(1, 500)} ${r(1, 500)}`,
    large: () => ['1000000000000 1000000000000', '999999999989 1000000000000']
  },
  '09-crt': {
    solve(input) {
      const tokens = input.trim().split(/\s+/).map(BigInt)
      const egcd = (a, b) => {
        let oa = a, ob = b, x0 = 1n, x1 = 0n
        while (ob !== 0n) {
          const q = oa / ob;
          [oa, ob] = [ob, oa - q * ob];
          [x0, x1] = [x1, x0 - q * x1]
        }
        return [oa, x0]
      }
      const t = Number(tokens[0]), out = []
      let p = 1
      for (let tc = 0; tc < t; tc++) {
        const n = Number(tokens[p++])
        let r = 0n, m = 1n, ok = true
        for (let i = 0; i < n; i++) {
          const r2 = tokens[p++], m2 = tokens[p++]
          if (!ok) continue
          const [g, x] = egcd(m, m2)
          const diff = r2 - r
          if (diff % g !== 0n) { ok = false; continue }
          const step = m2 / g
          const k = (((diff / g) % step + step) % step) * ((x % step + step) % step) % step
          r += m * k
          m *= step
          r = (r % m + m) % m
        }
        out.push(ok ? `${r} ${m}` : '-1')
      }
      return out.join('\n')
    },
    small(r) {
      const t = r(1, 5), rows = [t]
      for (let tc = 0; tc < t; tc++) {
        const n = r(1, 4)
        rows.push(n)
        for (let i = 0; i < n; i++) {
          const m = r(1, 15)
          rows.push([r(0, m - 1), m])
        }
      }
      return join(rows)
    },
    large(r) {
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
      const rows = [1000]
      for (let tc = 0; tc < 1000; tc++) {
        const x = BigInt(r(0, 1_000_000_000)) * 1_000_000_000n + BigInt(r(0, 999_999_999))
        const n = 15
        rows.push(n)
        const breakCase = tc % 5 === 0
        for (let i = 0; i < n; i++) {
          const m = BigInt(primes[i]) * BigInt(primes[(i + 1) % n])
          let rem = x % m
          if (breakCase && i === n - 1) rem = (rem + 1n) % m
          rows.push([rem.toString(), m.toString()])
        }
      }
      return [join(rows)]
    }
  },
  '09-geom': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const pts = list(n, i => [data[1 + 2 * i], data[2 + 2 * i]])
      pts.sort((a, b) => a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1])
      const uniq = []
      for (let i = 0; i < n; i++) {
        if (!i || pts[i][0] !== pts[i - 1][0] || pts[i][1] !== pts[i - 1][1]) uniq.push(pts[i])
      }
      if (uniq.length < 3) return `${uniq.length} 0`
      const cross = (a, b, c) => BigInt(b[0] - a[0]) * BigInt(c[1] - a[1]) - BigInt(b[1] - a[1]) * BigInt(c[0] - a[0])
      const hull = []
      for (const p of uniq) {
        while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0n) hull.pop()
        hull.push(p)
      }
      const lower = hull.length
      for (let i = uniq.length - 2; i >= 0; i--) {
        const p = uniq[i]
        while (hull.length > lower && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0n) hull.pop()
        hull.push(p)
      }
      hull.pop()
      let area2 = 0n
      for (let i = 0; i < hull.length; i++) {
        const a = hull[i], b = hull[(i + 1) % hull.length]
        area2 += BigInt(a[0]) * BigInt(b[1]) - BigInt(a[1]) * BigInt(b[0])
      }
      if (area2 < 0n) area2 = -area2
      return `${hull.length} ${area2}`
    },
    small(r) {
      const n = r(1, 12)
      return join([n, ...list(n, () => [r(-10, 10), r(-10, 10)])])
    },
    large(r) {
      const pts = []
      for (let i = 0; i < 2000; i++) {
        const ang = (2 * Math.PI * i) / 2000
        pts.push([Math.round(100_000_000 * Math.cos(ang)), Math.round(100_000_000 * Math.sin(ang))])
      }
      for (let i = 0; i < 98_000; i++) pts.push([r(-70_000_000, 70_000_000), r(-70_000_000, 70_000_000)])
      return [join([pts.length, ...pts])]
    }
  },
  '09-rand': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const pos = new Map()
      const cand = new Int32Array(2 * n), cnt = new Int32Array(2 * n)
      for (let i = 0; i < n; i++) {
        const x = data[2 + i]
        cand[n + i] = x; cnt[n + i] = 1
        let arr = pos.get(x)
        if (!arr) { arr = []; pos.set(x, arr) }
        arr.push(i + 1)
      }
      for (let i = n - 1; i > 0; i--) {
        const c1 = cand[2 * i], k1 = cnt[2 * i], c2 = cand[2 * i + 1], k2 = cnt[2 * i + 1]
        if (c1 === c2) { cand[i] = c1; cnt[i] = k1 + k2 }
        else if (k1 >= k2) { cand[i] = c1; cnt[i] = k1 - k2 }
        else { cand[i] = c2; cnt[i] = k2 - k1 }
      }
      const lowerBound = (arr, target) => {
        let lo = 0, hi = arr.length
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (arr[mid] < target) lo = mid + 1
          else hi = mid
        }
        return lo
      }
      const out = new Array(q)
      for (let i = 0; i < q; i++) {
        const l = data[2 + n + 2 * i], r = data[3 + n + 2 * i]
        let c = 0, k = 0
        for (let a = l - 1 + n, b = r + n; a < b; a >>= 1, b >>= 1) {
          if (a & 1) {
            if (c === cand[a]) k += cnt[a]
            else if (k >= cnt[a]) k -= cnt[a]
            else { c = cand[a]; k = cnt[a] - k }
            a++
          }
          if (b & 1) {
            b--
            if (c === cand[b]) k += cnt[b]
            else if (k >= cnt[b]) k -= cnt[b]
            else { c = cand[b]; k = cnt[b] - k }
          }
        }
        const arr = pos.get(c)
        const occ = arr ? lowerBound(arr, r + 1) - lowerBound(arr, l) : 0
        out[i] = 2 * occ > r - l + 1 ? c : -1
      }
      return out.join('\n')
    },
    small(r) {
      const n = r(1, 12), q = r(1, 10)
      return join([[n, q], list(n, () => r(1, 4)), ...list(q, () => [r(1, n), r(1, n)].sort((a, b) => a - b))])
    },
    large(r) {
      const n = 100_000, q = 100_000
      const a = list(n, i => i % 3 !== 0 ? Math.floor(i / 5000) + 1 : r(1, 1_000_000_000))
      const qs = list(q, i => {
        if (i % 2 === 0) {
          const blk = r(0, 19) * 5000
          const [x, y] = [r(blk + 1, blk + 5000), r(blk + 1, blk + 5000)].sort((u, v) => u - v)
          return [x, y]
        }
        return [r(1, n), r(1, n)].sort((u, v) => u - v)
      })
      return [join([[n, q], a, ...qs])]
    }
  },
  '10-sethash': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const MASK64 = (1n << 64n) - 1n
      const mix64 = z => {
        z = (z + 0x9e3779b97f4a7c15n) & MASK64
        z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64
        z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64
        return z ^ (z >> 31n)
      }
      const code = new Map()
      const seen = new Map([[0n, 1]])
      let h = 0n, ans = 0
      for (let i = 1; i <= n; i++) {
        const x = data[i]
        let c = code.get(x)
        if (c === undefined) {
          const bx = BigInt(x)
          c = (mix64(bx) << 64n) | mix64(bx ^ 0x517cc1b727220a95n)
          code.set(x, c)
        }
        h ^= c
        const prev = seen.get(h) || 0
        ans += prev
        seen.set(h, prev + 1)
      }
      return ans
    },
    small(r) {
      const n = r(1, 12)
      return join([n, list(n, () => r(1, 4))])
    },
    large(r) {
      return [
        join([200_000, list(200_000, () => r(1, 6))]),
        join([200_000, list(200_000, () => 1_000_000_000)])
      ]
    }
  },
  '11-grundy': {
    solve(input) {
      const data = numbers(input), [m, n] = data
      const moves = data.slice(2, 2 + m)
      let maxH = 0
      for (let i = 0; i < n; i++) if (data[2 + m + i] > maxH) maxH = data[2 + m + i]
      const g = new Int32Array(maxH + 1)
      const stamp = new Int32Array(m + 2)
      for (let x = 1; x <= maxH; x++) {
        for (let j = 0; j < m; j++) {
          const s = moves[j]
          if (s <= x) {
            const v = g[x - s]
            if (v <= m) stamp[v] = x
          }
        }
        let mex = 0
        while (stamp[mex] === x) mex++
        g[x] = mex
      }
      let xor = 0
      for (let i = 0; i < n; i++) xor ^= g[data[2 + m + i]]
      return xor ? 'First' : 'Second'
    },
    small(r) {
      const m = r(1, 5), n = r(1, 6)
      const moves = [...new Set(list(m + 4, () => r(1, 10)))].slice(0, m)
      return join([[moves.length, n], moves, list(n, () => r(0, 15))])
    },
    large(r) {
      const moves = list(100, i => i * 7 + 1)
      const heaps1 = list(100_000, () => r(0, 10_000))
      const half = list(50_000, () => r(0, 10_000))
      const heaps2 = [...half, ...half]
      return [join([[100, 100_000], moves, heaps1]), join([[100, 100_000], moves, heaps2])]
    }
  },
  '01-fast-io': {
    solve(input) {
      const data = numbers(input), n = data[0], M = 1_000_000_007
      let sum = 0, h = 0
      for (let i = 0; i < n; i++) {
        const a = data[1 + 2 * i], b = data[2 + 2 * i]
        sum += a + b
        const d = ((a - b) % M + M) % M
        h = (h * 131 + d) % M
      }
      return `${sum} ${h}`
    },
    small: r => {
      const n = r(1, 12)
      return join([n, ...list(n, () => [r(-25, 25), r(-25, 25)])])
    },
    large: r => [join([200_000, ...list(200_000, i => i % 1000 === 0
      ? [r(0, 1) ? 1_000_000_000 : -1_000_000_000, r(0, 1) ? 1_000_000_000 : -1_000_000_000]
      : [r(-10_000_000, 10_000_000), r(-10_000_000, 10_000_000)])])]
  },
  '05-segtree': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const INF = 2_000_000_000
      const minV = new Int32Array(2 * n), cntV = new Int32Array(2 * n)
      for (let i = 0; i < n; i++) {
        minV[n + i] = data[2 + i]
        cntV[n + i] = 1
      }
      for (let i = n - 1; i > 0; i--) {
        const l = i << 1, r = l | 1
        if (minV[l] < minV[r]) { minV[i] = minV[l]; cntV[i] = cntV[l] }
        else if (minV[r] < minV[l]) { minV[i] = minV[r]; cntV[i] = cntV[r] }
        else { minV[i] = minV[l]; cntV[i] = cntV[l] + cntV[r] }
      }
      const out = []
      for (let qi = 0; qi < q; qi++) {
        const type = data[2 + n + 3 * qi], a = data[3 + n + 3 * qi], b = data[4 + n + 3 * qi]
        if (type === 1) {
          let p = n + a - 1
          minV[p] = b
          cntV[p] = 1
          for (p >>= 1; p > 0; p >>= 1) {
            const l = p << 1, r = l | 1
            if (minV[l] < minV[r]) { minV[p] = minV[l]; cntV[p] = cntV[l] }
            else if (minV[r] < minV[l]) { minV[p] = minV[r]; cntV[p] = cntV[r] }
            else { minV[p] = minV[l]; cntV[p] = cntV[l] + cntV[r] }
          }
        } else {
          let L = a - 1 + n, R = b + n, best = INF, c = 0
          while (L < R) {
            if (L & 1) {
              if (minV[L] < best) { best = minV[L]; c = cntV[L] }
              else if (minV[L] === best) c += cntV[L]
              L++
            }
            if (R & 1) {
              R--
              if (minV[R] < best) { best = minV[R]; c = cntV[R] }
              else if (minV[R] === best) c += cntV[R]
            }
            L >>= 1
            R >>= 1
          }
          out.push(`${best} ${c}`)
        }
      }
      return out.join('\n')
    },
    make: (r, n, q, v) => join([[n, q], list(n, () => r(-v, v)), ...list(q, i => i % 2
      ? [2, ...[r(1, n), r(1, n)].sort((x, y) => x - y)] : [1, r(1, n), r(-v, v)])]),
    small(r) { return this.make(r, r(1, 10), r(2, 10), 4) },
    large(r) {
      const n = 100_000, q = 80_000
      const a = list(n, i => i % 5 === 0 ? r(-1_000_000_000, 1_000_000_000) : r(-15, 15))
      const qs = list(q, i => i % 2
        ? [2, ...[r(1, n), r(1, n)].sort((x, y) => x - y)]
        : [1, r(1, n), i % 10 === 0 ? r(-1_000_000_000, 1_000_000_000) : r(-15, 15)])
      return [join([[n, q], a, ...qs])]
    }
  },
  '05-ordered-set': {
    solve(input) {
      const data = numbers(input), q = data[0]
      const raw = []
      for (let i = 0; i < q; i++) if (data[1 + 2 * i] === 1) raw.push(data[2 + 2 * i])
      raw.sort((a, b) => a - b)
      const vals = []
      for (let i = 0; i < raw.length; i++) if (i === 0 || raw[i] !== raw[i - 1]) vals.push(raw[i])
      const m = vals.length
      const lower = x => {
        let lo = 0, hi = m
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (vals[mid] < x) lo = mid + 1
          else hi = mid
        }
        return lo
      }
      const present = new Uint8Array(m + 1), bit = new Int32Array(m + 1)
      let size = 0, maxPow = 1
      while ((maxPow << 1) <= m) maxPow <<= 1
      const add = (i, d) => { for (; i <= m; i += i & -i) bit[i] += d }
      const sum = i => { let s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s }
      const out = []
      for (let i = 0; i < q; i++) {
        const type = data[1 + 2 * i], x = data[2 + 2 * i]
        if (type === 1) {
          const idx = lower(x) + 1
          if (!present[idx]) { present[idx] = 1; size++; add(idx, 1) }
        } else if (type === 2) {
          const pos = lower(x)
          if (pos < m && vals[pos] === x && present[pos + 1]) { present[pos + 1] = 0; size--; add(pos + 1, -1) }
        } else if (type === 3) {
          if (x < 1 || x > size) out.push('INVALID')
          else {
            let idx = 0, rem = x
            for (let step = maxPow; step > 0; step >>= 1) {
              if (idx + step <= m && bit[idx + step] < rem) {
                idx += step
                rem -= bit[idx]
              }
            }
            out.push(vals[idx])
          }
        } else {
          out.push(sum(lower(x)))
        }
      }
      return out.join('\n')
    },
    small: r => {
      const q = r(5, 16)
      return join([q, ...list(q, () => {
        const t = r(1, 4)
        return t === 3 ? [3, r(1, 6)] : [t, r(-6, 6)]
      })])
    },
    large: r => {
      const q = 50_000, pool = list(12_000, () => r(-1_000_000_000, 1_000_000_000))
      const ops = list(q, i => {
        if (i < 10_000) return [1, pool[r(0, pool.length - 1)]]
        const t = r(1, 4)
        if (t === 3) return [3, r(1, 12_500)]
        return [t, pool[r(0, pool.length - 1)]]
      })
      return [join([q, ...ops])]
    }
  },
  '06-interval-dp': {
    solve(input) {
      const [n, ...a] = numbers(input)
      if (n <= 1) return 0
      const pref = new Float64Array(n + 1)
      for (let i = 0; i < n; i++) pref[i + 1] = pref[i] + a[i]
      const dp = new Float64Array(n * n)
      for (let len = 2; len <= n; len++) {
        for (let l = 0; l <= n - len; l++) {
          const r = l + len - 1, cost = pref[r + 1] - pref[l]
          let best = Infinity
          for (let m = l; m < r; m++) {
            const v = dp[l * n + m] + dp[(m + 1) * n + r]
            if (v < best) best = v
          }
          dp[l * n + r] = best + cost
        }
      }
      return dp[n - 1]
    },
    small: r => { const n = r(1, 8); return join([n, list(n, () => r(1, 20))]) },
    large: r => [
      join([200, list(200, () => r(1, 1_000_000))]),
      join([200, list(200, i => i % 2 ? 1_000_000 : 1)])
    ]
  },
  '06-tree-dp': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * Math.max(0, n - 1))
      const nxt = new Int32Array(2 * Math.max(0, n - 1))
      let ptr = 0
      for (let i = 0; i < n - 1; i++) {
        const u = data[1 + n + 2 * i], v = data[2 + n + 2 * i]
        to[ptr] = v; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const parent = new Int32Array(n + 1), order = new Int32Array(n)
      order[0] = 1
      let tail = 1
      for (let h = 0; h < tail; h++) {
        const u = order[h]
        for (let e = head[u]; e !== -1; e = nxt[e]) {
          const v = to[e]
          if (v !== parent[u]) {
            parent[v] = u
            order[tail++] = v
          }
        }
      }
      const take = new Float64Array(n + 1), skip = new Float64Array(n + 1)
      for (let u = 1; u <= n; u++) take[u] = data[u]
      for (let i = n - 1; i >= 1; i--) {
        const u = order[i], p = parent[u]
        take[p] += skip[u]
        skip[p] += take[u] > skip[u] ? take[u] : skip[u]
      }
      return Math.max(take[1], skip[1])
    },
    small: r => {
      const n = r(1, 10)
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const treeEdges = list(n - 1, i => [perm[r(0, i)], perm[i + 1]])
      return join([n, list(n, () => r(1, 25)), ...treeEdges])
    },
    large: r => {
      const n = 100_000
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      // 60,000-node deep spine + 40,000 random branches tests both recursion depth and branching DP.
      const spine = 60_000
      const treeEdges = list(n - 1, i => i < spine - 1 ? [perm[i], perm[i + 1]] : [perm[r(0, i)], perm[i + 1]])
      return [join([n, list(n, () => r(1, 1_000_000_000)), ...treeEdges])]
    }
  },
  '06-bitmask-dp': {
    solve(input) {
      const data = numbers(input), n = data[0], total = 1 << n
      const dp = new Float64Array(total).fill(Infinity)
      const pc = new Uint8Array(total)
      dp[0] = 0
      for (let mask = 1; mask < total; mask++) pc[mask] = pc[mask >> 1] + (mask & 1)
      for (let mask = 0; mask < total - 1; mask++) {
        const base = dp[mask], row = 1 + pc[mask] * n
        for (let j = 0; j < n; j++) {
          if (mask & (1 << j)) continue
          const nxt = mask | (1 << j), cand = base + data[row + j]
          if (cand < dp[nxt]) dp[nxt] = cand
        }
      }
      return dp[total - 1]
    },
    small: r => { const n = r(1, 6); return join([n, ...list(n, () => list(n, () => r(0, 20)))]) },
    large: r => [join([16, ...list(16, () => list(16, () => r(0, 1_000_000_000)))])]
  },
  '07-bellman-floyd': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1]
      const eu = new Int32Array(m), ev = new Int32Array(m), ew = new Float64Array(m)
      const adj = list(n + 1, () => [])
      for (let i = 0; i < m; i++) {
        const u = data[2 + 3 * i], v = data[3 + 3 * i], w = data[4 + 3 * i]
        eu[i] = u; ev[i] = v; ew[i] = w
        adj[u].push(v)
      }
      const dist = new Float64Array(n + 1).fill(Infinity)
      dist[1] = 0
      for (let round = 0; round < n - 1; round++) {
        let changed = false
        for (let i = 0; i < m; i++) {
          const u = eu[i], v = ev[i]
          if (dist[u] !== Infinity && dist[u] + ew[i] < dist[v]) {
            dist[v] = dist[u] + ew[i]
            changed = true
          }
        }
        if (!changed) break
      }
      if (dist[n] === Infinity) return 'UNREACHABLE'
      const vis = new Uint8Array(n + 1), queue = []
      for (let i = 0; i < m; i++) {
        const u = eu[i], v = ev[i]
        if (dist[u] !== Infinity && dist[u] + ew[i] < dist[v] && !vis[v]) {
          vis[v] = 1
          queue.push(v)
        }
      }
      for (let h = 0; h < queue.length; h++) {
        const u = queue[h]
        if (u === n) return 'NEGATIVE CYCLE'
        for (const v of adj[u]) if (!vis[v]) { vis[v] = 1; queue.push(v) }
      }
      return dist[n]
    },
    small: r => {
      const n = r(2, 6), m = r(1, 10)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n), r(-5, 9)])])
    },
    large: r => {
      // Case 1: valid shortest path through negative edges + irrelevant negative cycle on dead-end branch.
      const n = 1000
      const e1 = []
      for (let i = 1; i < n - 2; i++) e1.push([i, i + 1, i % 2 ? -1_000_000 : 1_000_005])
      e1.push([n - 2, n, -500_000])
      // Dead-end negative cycle at (n-1) <-> (n-1) reachable from 1, cannot reach n.
      e1.push([1, n - 1, 10], [n - 1, n - 1, -100])
      while (e1.length < 2000) {
        const u = r(1, n - 3), v = r(u + 1, n - 2)
        e1.push([u, v, r(1, 10_000_000)])
      }
      // Case 2: negative cycle reachable from 1 and reaching n.
      const e2 = list(n - 1, i => [i + 1, i + 2, r(-100, 100)])
      e2.push([502, 500, -1_000_000])
      while (e2.length < 2000) {
        const u = r(1, n - 1), v = r(u + 1, n)
        e2.push([u, v, r(10, 1_000_000)])
      }
      return [join([[n, e1.length], ...e1]), join([[n, e2.length], ...e2])]
    }
  },
  '07-mst': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1]
      const order = new Int32Array(m)
      for (let i = 0; i < m; i++) order[i] = i
      order.sort((a, b) => data[4 + 3 * a] - data[4 + 3 * b])
      const parent = new Int32Array(n + 1), sz = new Int32Array(n + 1)
      for (let i = 1; i <= n; i++) { parent[i] = i; sz[i] = 1 }
      const find = x => {
        while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] }
        return x
      }
      let total = 0, used = 0
      for (let i = 0; i < m; i++) {
        const idx = order[i]
        let a = find(data[2 + 3 * idx]), b = find(data[3 + 3 * idx])
        if (a === b) continue
        if (sz[a] < sz[b]) { const t = a; a = b; b = t }
        parent[b] = a
        sz[a] += sz[b]
        total += data[4 + 3 * idx]
        if (++used === n - 1) break
      }
      return used === n - 1 ? total : 'IMPOSSIBLE'
    },
    small: r => {
      const n = r(1, 8), m = r(0, 14)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n), r(1, 20)])])
    },
    large: r => {
      const n = 100_000, m = 150_000
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const rows = list(n - 1, i => [perm[r(0, i)], perm[i + 1], r(1, 1_000_000_000)])
      while (rows.length < m) rows.push([r(1, n), r(1, n), r(1, 1_000_000_000)])
      return [join([[n, m], ...rows])]
    }
  },
  '07-bridges': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * m), nxt = new Int32Array(2 * m), eid = new Int32Array(2 * m)
      let ptr = 0
      for (let i = 0; i < m; i++) {
        const u = data[2 + 2 * i], v = data[3 + 2 * i]
        if (u === v) continue
        to[ptr] = v; eid[ptr] = i; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; eid[ptr] = i; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const tin = new Int32Array(n + 1), low = new Int32Array(n + 1)
      const iter = new Int32Array(n + 1), parentEdge = new Int32Array(n + 1).fill(-1)
      const parentNode = new Int32Array(n + 1), children = new Int32Array(n + 1)
      const isArtic = new Uint8Array(n + 1), stack = new Int32Array(n + 1)
      let timer = 0, bridges = 0
      for (let root = 1; root <= n; root++) {
        if (tin[root]) continue
        tin[root] = low[root] = ++timer
        iter[root] = head[root]
        parentNode[root] = 0
        parentEdge[root] = -1
        let top = 0
        stack[top++] = root
        while (top > 0) {
          const u = stack[top - 1], e = iter[u]
          if (e !== -1) {
            iter[u] = nxt[e]
            const id = eid[e]
            if (id === parentEdge[u]) continue
            const v = to[e]
            if (!tin[v]) {
              tin[v] = low[v] = ++timer
              parentNode[v] = u
              parentEdge[v] = id
              children[u]++
              iter[v] = head[v]
              stack[top++] = v
            } else if (tin[v] < low[u]) {
              low[u] = tin[v]
            }
          } else {
            top--
            const p = parentNode[u]
            if (p !== 0) {
              if (low[u] < low[p]) low[p] = low[u]
              if (low[u] > tin[p]) bridges++
              if (parentNode[p] !== 0 && low[u] >= tin[p]) isArtic[p] = 1
            } else if (children[u] >= 2) {
              isArtic[u] = 1
            }
          }
        }
      }
      let artic = 0
      for (let i = 1; i <= n; i++) artic += isArtic[i]
      return `${bridges} ${artic}`
    },
    small: r => {
      const n = r(1, 9), m = r(0, 14)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n)])])
    },
    large: r => {
      const n = 100_000, rows = []
      // Long chain of 95,000 + small disconnected cycles + local chords + parallel edges.
      for (let i = 1; i < 95_000; i++) rows.push([i, i + 1])
      for (let i = 1; i <= 90_000; i += 6) rows.push([i, i + 3])
      for (let i = 2; i <= 40_000; i += 4) rows.push([i, i + 1]) // parallel edges cancelling bridges
      for (let i = 95_001; i < n; i++) rows.push([i, i + 1])
      rows.push([n, 95_001])
      while (rows.length < 150_000) {
        const u = r(1, 90_000)
        rows.push([u, Math.min(95_000, u + r(1, 8))])
      }
      return [join([[n, rows.length], ...rows])]
    }
  },
  '09-bitwise': {
    solve(input) {
      const data = numbers(input), n = data[0]
      let ans = 0
      for (let bit = 29; bit >= 0; bit--) {
        const cand = ans | (1 << bit)
        let count = 0
        for (let i = 1; i <= n; i++) {
          if ((data[i] & cand) === cand && ++count === 2) {
            ans = cand
            break
          }
        }
      }
      return ans
    },
    small: r => { const n = r(2, 12); return join([n, list(n, () => r(0, 63))]) },
    large: r => [join([100_000, list(100_000, () => r(0, 1_000_000_000))])]
  },
  '10-rolling-hash': {
    solve(input) {
      const tokens = input.trim().split(/\s+/)
      const s = tokens[0], n = s.length, q = Number(tokens[1])
      const M1 = 1_000_000_007, M2 = 1_000_000_009, B1 = 131, B2 = 137
      const mul = (a, b, m) => ((a >>> 15) * b % m * 32768 + (a & 32767) * b) % m
      const h1 = new Int32Array(n + 1), p1 = new Int32Array(n + 1)
      const h2 = new Int32Array(n + 1), p2 = new Int32Array(n + 1)
      p1[0] = p2[0] = 1
      for (let i = 0; i < n; i++) {
        const c = s.charCodeAt(i) - 96
        h1[i + 1] = (h1[i] * B1 + c) % M1
        p1[i + 1] = (p1[i] * B1) % M1
        h2[i + 1] = (h2[i] * B2 + c) % M2
        p2[i + 1] = (p2[i] * B2) % M2
      }
      const out = Array(q)
      for (let i = 0; i < q; i++) {
        const l1 = +tokens[2 + 4 * i], r1 = +tokens[3 + 4 * i]
        const l2 = +tokens[4 + 4 * i], r2 = +tokens[5 + 4 * i]
        if (r1 - l1 !== r2 - l2) { out[i] = 'NO'; continue }
        const len = r1 - l1 + 1
        let a1 = h1[r1] - mul(h1[l1 - 1], p1[len], M1); if (a1 < 0) a1 += M1
        let b1 = h1[r2] - mul(h1[l2 - 1], p1[len], M1); if (b1 < 0) b1 += M1
        if (a1 !== b1) { out[i] = 'NO'; continue }
        let a2 = h2[r1] - mul(h2[l1 - 1], p2[len], M2); if (a2 < 0) a2 += M2
        let b2 = h2[r2] - mul(h2[l2 - 1], p2[len], M2); if (b2 < 0) b2 += M2
        out[i] = a2 === b2 ? 'YES' : 'NO'
      }
      return out.join('\n')
    },
    small: r => {
      const n = r(1, 16), q = r(3, 12)
      const s = list(n, () => String.fromCharCode(97 + r(0, 2))).join('')
      const qs = list(q, i => {
        if (i % 2 === 0) {
          const len = r(1, n), l1 = r(1, n - len + 1), l2 = r(1, n - len + 1)
          return [l1, l1 + len - 1, l2, l2 + len - 1]
        }
        return [...[r(1, n), r(1, n)].sort((a, b) => a - b), ...[r(1, n), r(1, n)].sort((a, b) => a - b)]
      })
      return join([s, q, ...qs])
    },
    large: r => {
      const n = 100_000, q = 80_000
      const chars = Array(n).fill('a')
      for (let i = 4999; i < n; i += 5000) chars[i] = 'b'
      const s = chars.join('')
      const qs = list(q, i => {
        if (i % 2 === 0) {
          const len = r(20_000, 49_000)
          const l1 = r(1, n - len + 1), l2 = r(1, n - len + 1)
          return [l1, l1 + len - 1, l2, l2 + len - 1]
        }
        const blk1 = r(0, 9) * 5000 + 1, blk2 = r(0, 9) * 5000 + 1, len = r(10_000, 40_000)
        return [blk1, blk1 + len - 1, blk2, blk2 + len - 1]
      })
      return [join([s, q, ...qs])]
    }
  },
  '10-trie': {
    solve(input) {
      const tokens = input.trim().split(/\s+/), q = Number(tokens[0])
      let totalIns = 1
      for (let i = 0; i < q; i++) if (tokens[1 + 2 * i] === '1') totalIns += tokens[2 + 2 * i].length
      const next = new Int32Array(totalIns * 26), pass = new Int32Array(totalIns)
      let nodes = 1
      const out = []
      for (let i = 0; i < q; i++) {
        const op = tokens[1 + 2 * i], word = tokens[2 + 2 * i]
        if (op === '1') {
          let cur = 0
          for (let j = 0; j < word.length; j++) {
            const idx = cur * 26 + (word.charCodeAt(j) - 97)
            let nxt = next[idx]
            if (!nxt) nxt = next[idx] = nodes++
            cur = nxt
            pass[cur]++
          }
        } else {
          let cur = 0
          for (let j = 0; j < word.length; j++) {
            cur = next[cur * 26 + (word.charCodeAt(j) - 97)]
            if (!cur) break
          }
          out.push(cur ? pass[cur] : 0)
        }
      }
      return out.join('\n')
    },
    small: r => {
      const q = r(4, 15)
      const word = () => list(r(1, 5), () => String.fromCharCode(97 + r(0, 2))).join('')
      return join([q, ...list(q, () => [r(1, 2), word()])])
    },
    large: r => {
      const q = 40_000
      const word = (lo, hi) => list(r(lo, hi), () => String.fromCharCode(97 + r(0, 3))).join('')
      const ops = []
      const longBase = 'a'.repeat(400)
      for (let i = 0; i < 20; i++) ops.push([1, longBase + String.fromCharCode(97 + (i % 4))])
      for (let i = 0; i < 20; i++) ops.push([2, longBase.slice(0, 200 + i * 5)])
      while (ops.length < q) {
        const t = ops.length % 2 === 0 ? 1 : 2
        ops.push([t, t === 1 ? word(3, 6) : word(1, 5)])
      }
      return [join([ops.length, ...ops])]
    }
  },
  '11-mo-sqrt': {
    solve(input) {
      const data = numbers(input), [n, q] = data
      const qHead = new Int32Array(n + 1).fill(-1)
      const qNext = new Int32Array(q), qL = new Int32Array(q)
      for (let i = 0; i < q; i++) {
        const l = data[2 + n + 2 * i], r = data[3 + n + 2 * i]
        qL[i] = l
        qNext[i] = qHead[r]
        qHead[r] = i
      }
      const bit = new Int32Array(n + 1), ans = new Int32Array(q), lastPos = new Map()
      const add = (i, d) => { for (; i <= n; i += i & -i) bit[i] += d }
      const sum = i => { let s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s }
      for (let r = 1; r <= n; r++) {
        const v = data[1 + r], prev = lastPos.get(v)
        if (prev !== undefined) add(prev, -1)
        lastPos.set(v, r)
        add(r, 1)
        const total = sum(r)
        for (let qi = qHead[r]; qi !== -1; qi = qNext[qi]) ans[qi] = total - sum(qL[qi] - 1)
      }
      return Array.from(ans).join('\n')
    },
    small: r => {
      const n = r(1, 12), q = r(2, 10)
      return join([[n, q], list(n, () => r(1, 6)), ...list(q, () => [r(1, n), r(1, n)].sort((a, b) => a - b))])
    },
    large: r => {
      const n = 50_000, q = 50_000
      const a = list(n, i => i % 4 === 0 ? r(1, 1_000_000_000) : r(1, 600))
      const qs = list(q, () => [r(1, n), r(1, n)].sort((x, y) => x - y))
      return [join([[n, q], a, ...qs])]
    }
  },
  '00-interval-merge': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const L = new Float64Array(n), R = new Float64Array(n), idx = new Int32Array(n)
      for (let i = 0; i < n; i++) {
        L[i] = data[1 + 2 * i]
        R[i] = data[2 + 2 * i]
        idx[i] = i
      }
      idx.sort((a, b) => L[a] !== L[b] ? L[a] - L[b] : R[a] - R[b])
      let curL = L[idx[0]], curR = R[idx[0]], total = 0
      for (let i = 1; i < n; i++) {
        const l = L[idx[i]], r = R[idx[i]]
        if (l <= curR) {
          if (r > curR) curR = r
        } else {
          total += curR - curL
          curL = l
          curR = r
        }
      }
      total += curR - curL
      return total
    },
    small: r => {
      const n = r(1, 10)
      const rows = list(n, () => {
        const a = r(-20, 20), b = r(-20, 20)
        return a <= b ? [a, b] : [b, a]
      })
      return join([n, ...rows])
    },
    large: r => {
      const n = 100_000, rows = []
      // Mix wide 10^15 spans, nested intervals, touching runs, and degenerate points.
      rows.push([-1_000_000_000_000_000, -500_000_000_000_000])
      rows.push([500_000_000_000_000, 1_000_000_000_000_000])
      for (let i = 2; i < n; i++) {
        if (i % 5 === 0) {
          const base = r(-1_000_000, 1_000_000) * 1_000_000_000
          rows.push([base, Math.min(1_000_000_000_000_000, base + r(0, 50_000_000))])
        } else {
          const base = r(-10_000_000, 10_000_000)
          rows.push([base, base + r(0, 5000)])
        }
      }
      return [join([n, ...rows])]
    }
  },
  '01-2d-prefix': {
    solve(input) {
      const data = numbers(input), R = data[0], C = data[1], Q = data[2]
      const W = C + 1, pref = new Float64Array((R + 1) * W)
      let p = 3
      for (let i = 1; i <= R; i++) {
        const row = i * W, up = (i - 1) * W
        for (let j = 1; j <= C; j++) {
          pref[row + j] = data[p++] + pref[up + j] + pref[row + j - 1] - pref[up + j - 1]
        }
      }
      const out = Array(Q)
      for (let k = 0; k < Q; k++) {
        const r1 = data[p++], c1 = data[p++], r2 = data[p++], c2 = data[p++]
        out[k] = pref[r2 * W + c2] - pref[(r1 - 1) * W + c2] - pref[r2 * W + c1 - 1] + pref[(r1 - 1) * W + c1 - 1]
      }
      return out.join('\n')
    },
    make: (r, R, C, Q, v) => join([
      [R, C, Q],
      ...list(R, () => list(C, () => r(-v, v))),
      ...list(Q, () => {
        const [r1, r2] = [r(1, R), r(1, R)].sort((a, b) => a - b)
        const [c1, c2] = [r(1, C), r(1, C)].sort((a, b) => a - b)
        return [r1, c1, r2, c2]
      })
    ]),
    small(r) { return this.make(r, r(1, 6), r(1, 6), r(2, 8), 20) },
    large(r) { return [this.make(r, 316, 316, 50_000, 1_000_000_000)] }
  },
  '02-kth-pair-sum': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      const A = new Float64Array(n), B = new Float64Array(n)
      for (let i = 0; i < n; i++) A[i] = data[2 + i]
      for (let i = 0; i < n; i++) B[i] = data[2 + n + i]
      A.sort()
      B.sort()
      return firstTrue(A[0] + B[0], A[n - 1] + B[n - 1], mid => {
        let cnt = 0, j = n - 1
        for (let i = 0; i < n; i++) {
          const ai = A[i]
          while (j >= 0 && ai + B[j] > mid) j--
          cnt += j + 1
        }
        return cnt >= k
      })
    },
    small: r => {
      const n = r(1, 8), k = r(1, n * n)
      return join([[n, k], list(n, () => r(-15, 15)), list(n, () => r(-15, 15))])
    },
    large: r => {
      const n = 40_000, k = 800_000_000
      return [join([[n, k], list(n, () => r(-1_000_000_000, 1_000_000_000)), list(n, () => r(-1_000_000_000, 1_000_000_000))])]
    }
  },
  '03-exact-k-distinct': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      const ids = new Int32Array(n), map = new Map()
      let m = 0
      for (let i = 0; i < n; i++) {
        const v = data[2 + i]
        let id = map.get(v)
        if (id === undefined) { id = m++; map.set(v, id) }
        ids[i] = id
      }
      const freq = new Int32Array(m)
      const atMost = limit => {
        if (limit <= 0) return 0
        freq.fill(0)
        let left = 0, distinct = 0, total = 0
        for (let right = 0; right < n; right++) {
          if (freq[ids[right]]++ === 0) distinct++
          while (distinct > limit) {
            if (--freq[ids[left++]] === 0) distinct--
          }
          total += right - left + 1
        }
        return total
      }
      return atMost(k) - atMost(k - 1)
    },
    small: r => {
      const n = r(1, 10), k = r(1, n)
      return join([[n, k], list(n, () => r(-5, 5))])
    },
    large: r => {
      const n = 100_000
      const pool = list(600, () => r(-1_000_000_000, 1_000_000_000))
      return [
        join([[n, 1], Array(n).fill(1_000_000_000)]),
        join([[n, 300], list(n, () => pool[r(0, pool.length - 1)])])
      ]
    }
  },
  '04-smith-schedule': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const d = new Int32Array(n), w = new Int32Array(n), idx = new Int32Array(n)
      for (let i = 0; i < n; i++) {
        d[i] = data[1 + 2 * i]
        w[i] = data[2 + 2 * i]
        idx[i] = i
      }
      idx.sort((a, b) => d[a] * w[b] - d[b] * w[a])
      let time = 0n, total = 0n
      for (let i = 0; i < n; i++) {
        const j = idx[i]
        time += BigInt(d[j])
        total += BigInt(w[j]) * time
      }
      return total.toString()
    },
    small: r => {
      const n = r(1, 8)
      return join([n, ...list(n, () => [r(1, 15), r(1, 15)])])
    },
    large: r => {
      const n = 100_000
      return [join([n, ...list(n, () => [r(1, 10_000), r(1, 10_000)])])]
    }
  },
  '04-regret-greedy': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const taken = new Heap((a, b) => a < b)
      let sum = 0
      for (let i = 1; i <= n; i++) {
        const x = data[i]
        sum += x
        taken.push(x)
        if (sum < 0) sum -= taken.pop()
      }
      return taken.items.length
    },
    small: r => {
      const n = r(1, 10)
      return join([n, list(n, () => r(-10, 10))])
    },
    large: r => {
      const n = 100_000
      const a = list(n, i => i % 3 === 0 ? r(1, 1_000_000_000) : r(-1_000_000_000, -1))
      return [join([n, a])]
    }
  },
  '08-subtree-sum-euler': {
    solve(input) {
      const data = numbers(input), n = data[0], q = data[1]
      const val = new Float64Array(n + 1)
      for (let i = 1; i <= n; i++) val[i] = data[1 + i]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * Math.max(1, n - 1)), nxt = new Int32Array(2 * Math.max(1, n - 1))
      let p = 2 + n, ptr = 0
      for (let i = 0; i < n - 1; i++) {
        const u = data[p++], v = data[p++]
        to[ptr] = v; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const tin = new Int32Array(n + 1), tout = new Int32Array(n + 1)
      const parent = new Int32Array(n + 1), iter = new Int32Array(n + 1), stack = new Int32Array(n + 1)
      let timer = 0, top = 0
      tin[1] = ++timer
      iter[1] = head[1]
      stack[top++] = 1
      while (top > 0) {
        const u = stack[top - 1], e = iter[u]
        if (e !== -1) {
          iter[u] = nxt[e]
          const v = to[e]
          if (v !== parent[u]) {
            parent[v] = u
            tin[v] = ++timer
            iter[v] = head[v]
            stack[top++] = v
          }
        } else {
          tout[u] = timer
          top--
        }
      }
      const bit = new Float64Array(n + 1)
      const add = (i, d) => { for (; i <= n; i += i & -i) bit[i] += d }
      const sum = i => { let s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s }
      for (let u = 1; u <= n; u++) add(tin[u], val[u])
      const out = []
      for (let i = 0; i < q; i++) {
        const type = data[p++], u = data[p++]
        if (type === 1) {
          const x = data[p++]
          add(tin[u], x - val[u])
          val[u] = x
        } else {
          out.push(sum(tout[u]) - sum(tin[u] - 1))
        }
      }
      return out.join('\n')
    },
    make(r, n, q, spine, vMax) {
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 1; i--) { const j = r(1, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const vals = list(n, () => r(-vMax, vMax))
      const es = list(n - 1, i => {
        const u = i < spine - 1 ? perm[i] : perm[r(0, i)]
        const v = perm[i + 1]
        return r(0, 1) ? [u, v] : [v, u]
      })
      const qs = list(q, i => i % 2 === 0 && i !== q - 1 ? [1, r(1, n), r(-vMax, vMax)] : [2, r(1, n)])
      return join([[n, q], vals, ...es, ...qs])
    },
    small(r) { const n = r(1, 10); return this.make(r, n, r(2, 10), 1, 20) },
    large(r) { return [this.make(r, 80_000, 80_000, 40_000, 1_000_000_000)] }
  },
  '08-lca-dist': {
    solve(input) {
      const data = numbers(input), n = data[0], q = data[1]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * Math.max(1, n - 1)), nxt = new Int32Array(2 * Math.max(1, n - 1))
      let p = 2, ptr = 0
      for (let i = 0; i < n - 1; i++) {
        const u = data[p++], v = data[p++]
        to[ptr] = v; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const LOG = 18
      const depth = new Int32Array(n + 1), order = new Int32Array(n)
      const up = Array.from({ length: LOG }, () => new Int32Array(n + 1))
      up[0][1] = 1
      let tail = 0
      order[tail++] = 1
      for (let h = 0; h < tail; h++) {
        const u = order[h]
        for (let e = head[u]; e !== -1; e = nxt[e]) {
          const v = to[e]
          if (v !== up[0][u]) {
            up[0][v] = u
            depth[v] = depth[u] + 1
            order[tail++] = v
          }
        }
      }
      for (let j = 1; j < LOG; j++) {
        const prev = up[j - 1], cur = up[j]
        for (let v = 1; v <= n; v++) cur[v] = prev[prev[v]]
      }
      const out = Array(q)
      for (let i = 0; i < q; i++) {
        let u = data[p++], v = data[p++]
        const du = depth[u], dv = depth[v]
        if (depth[u] < depth[v]) { const t = u; u = v; v = t }
        let diff = depth[u] - depth[v]
        for (let j = 0; diff > 0; j++, diff >>= 1) if (diff & 1) u = up[j][u]
        if (u !== v) {
          for (let j = LOG - 1; j >= 0; j--) {
            if (up[j][u] !== up[j][v]) { u = up[j][u]; v = up[j][v] }
          }
          u = up[0][u]
        }
        out[i] = du + dv - 2 * depth[u]
      }
      return out.join('\n')
    },
    make(r, n, q, spine) {
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const es = list(n - 1, i => {
        const u = i < spine - 1 ? perm[i] : perm[r(0, i)]
        const v = perm[i + 1]
        return r(0, 1) ? [u, v] : [v, u]
      })
      const qs = list(q, () => [r(1, n), r(1, n)])
      return join([[n, q], ...es, ...qs])
    },
    small(r) { const n = r(1, 10); return this.make(r, n, r(2, 10), 1) },
    large(r) { return [this.make(r, 100_000, 100_000, 50_000)] }
  },
  '09-ncr-mod': {
    solve(input) {
      const data = numbers(input), q = data[0]
      let maxN = 0
      for (let i = 0; i < q; i++) if (data[1 + 2 * i] > maxN) maxN = data[1 + 2 * i]
      const M = 1_000_000_007
      const mul = (a, b) => ((a >>> 15) * b % M * 32768 + (a & 32767) * b) % M
      const fact = new Int32Array(maxN + 1), invFact = new Int32Array(maxN + 1)
      fact[0] = 1
      for (let i = 1; i <= maxN; i++) fact[i] = mul(fact[i - 1], i)
      let base = fact[maxN], exp = M - 2, inv = 1
      while (exp > 0) {
        if (exp & 1) inv = mul(inv, base)
        base = mul(base, base)
        exp >>>= 1
      }
      invFact[maxN] = inv
      for (let i = maxN; i >= 1; i--) invFact[i - 1] = mul(invFact[i], i)
      const out = Array(q)
      for (let i = 0; i < q; i++) {
        const n = data[1 + 2 * i], r = data[2 + 2 * i]
        out[i] = mul(mul(fact[n], invFact[r]), invFact[n - r])
      }
      return out.join('\n')
    },
    small: r => {
      const q = r(1, 10)
      return join([q, ...list(q, () => { const n = r(0, 30); return [n, r(0, n)] })])
    },
    large: r => {
      const q = 100_000
      const qs = list(q, i => {
        if (i === 0) return [200_000, 100_000]
        if (i === 1) return [200_000, 0]
        if (i === 2) return [200_000, 200_000]
        const n = r(1, 200_000)
        return [n, r(0, n)]
      })
      return [join([q, ...qs])]
    }
  },
  '10-kmp-prefix-counts': {
    solve(input) {
      const s = input.trim(), n = s.length
      const pi = new Int32Array(n)
      for (let i = 1, k = 0; i < n; i++) {
        while (k > 0 && s.charCodeAt(i) !== s.charCodeAt(k)) k = pi[k - 1]
        if (s.charCodeAt(i) === s.charCodeAt(k)) k++
        pi[i] = k
      }
      const period = n - pi[n - 1]
      const cnt = new Float64Array(n + 1)
      for (let i = 0; i < n; i++) cnt[pi[i]]++
      for (let len = n - 1; len >= 1; len--) cnt[pi[len - 1]] += cnt[len]
      let total = 0
      for (let len = 1; len <= n; len++) total += cnt[len] + 1
      return `${period} ${total}`
    },
    small: r => {
      const n = r(1, 16), alpha = r(0, 1) ? 'ab' : 'abc'
      return list(n, () => alpha[r(0, alpha.length - 1)]).join('')
    },
    large: () => ['a'.repeat(200_000), 'ab'.repeat(99_999) + 'a', 'a'.repeat(100_000) + 'b' + 'a'.repeat(99_999)]
  },
  '01-subarray-sum-k': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      const counts = new Map([[0, 1]])
      let pref = 0, ans = 0
      for (let i = 0; i < n; i++) {
        pref += data[2 + i]
        const hit = counts.get(pref - k)
        if (hit) ans += hit
        counts.set(pref, (counts.get(pref) ?? 0) + 1)
      }
      return ans
    },
    small: r => {
      const n = r(1, 10)
      return join([[n, r(-10, 10)], list(n, () => r(-6, 6))])
    },
    large: r => [
      join([[100_000, 0], list(100_000, () => 0)]),
      join([[100_000, 1_000_000_000], list(100_000, () => r(-2, 2) * 1_000_000_000)])
    ]
  },
  '02-min-max-partition': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      let low = 0, high = 0
      for (let i = 0; i < n; i++) {
        const x = data[2 + i]
        if (x > low) low = x
        high += x
      }
      return firstTrue(low, high, cap => {
        let parts = 1, cur = 0
        for (let i = 0; i < n; i++) {
          const x = data[2 + i]
          if (cur + x > cap) { parts++; cur = x }
          else cur += x
        }
        return parts <= k
      })
    },
    small: r => {
      const n = r(1, 10), k = r(1, n)
      return join([[n, k], list(n, () => r(1, 20))])
    },
    large: r => [
      join([[100_000, 37], list(100_000, () => r(1, 1_000_000_000))]),
      join([[100_000, 50_000], list(100_000, i => i % 2 === 0 ? 1_000_000_000 : 1)])
    ]
  },
  '03-sliding-window-max': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      const dq = new Int32Array(n)
      let head = 0, tail = 0
      const out = Array(n - k + 1)
      for (let i = 0; i < n; i++) {
        if (head < tail && dq[head] <= i - k) head++
        const v = data[2 + i]
        while (head < tail && data[2 + dq[tail - 1]] <= v) tail--
        dq[tail++] = i
        if (i >= k - 1) out[i - k + 1] = data[2 + dq[head]]
      }
      return out.join(' ')
    },
    small: r => {
      const n = r(1, 12), k = r(1, n)
      return join([[n, k], list(n, () => r(-20, 20))])
    },
    large: r => [
      join([[80_000, 25_000], list(80_000, () => r(-1_000_000_000, 1_000_000_000))]),
      join([[80_000, 40_000], list(80_000, i => 80_000 - i)])
    ]
  },
  '04-min-rooms': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const ev = new Float64Array(2 * n)
      const OFF = 1_000_000_000
      for (let i = 0; i < n; i++) {
        ev[2 * i] = (data[1 + 2 * i] + OFF) * 2 + 1
        ev[2 * i + 1] = (data[2 + 2 * i] + OFF) * 2
      }
      ev.sort()
      let cur = 0, best = 0
      for (let i = 0; i < 2 * n; i++) {
        cur += ev[i] % 2 === 1 ? 1 : -1
        if (cur > best) best = cur
      }
      return best
    },
    small: r => {
      const n = r(1, 10)
      return join([n, ...list(n, () => { const l = r(-10, 10); return [l, l + r(1, 10)] })])
    },
    large: r => [
      join([100_000, ...list(100_000, () => {
        const l = r(-50_000, 50_000) * 10_000
        return [l, l + r(1, 10_000) * 10_000]
      })]),
      join([20_000, ...list(19_999, i => [i, i + 1]), [0, 20_000]])
    ]
  },
  '05-hist-rect': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const st = new Int32Array(n + 1)
      let top = 0, best = 0
      for (let i = 0; i <= n; i++) {
        const h = i < n ? data[1 + i] : 0
        while (top > 0 && data[1 + st[top - 1]] >= h) {
          const height = data[1 + st[--top]]
          const width = top === 0 ? i : i - st[top - 1] - 1
          const area = height * width
          if (area > best) best = area
        }
        st[top++] = i
      }
      return best
    },
    small: r => {
      const n = r(1, 12)
      return join([n, list(n, () => r(0, 15))])
    },
    large: r => [
      join([100_000, list(100_000, () => r(0, 1_000_000_000))]),
      join([100_000, list(100_000, i => Math.min(i + 1, 100_000 - i) * 20_000)])
    ]
  },
  '05-inversions': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const a = new Int32Array(n), sorted = new Int32Array(n)
      for (let i = 0; i < n; i++) a[i] = sorted[i] = data[1 + i]
      sorted.sort()
      let m = 0
      for (let i = 0; i < n; i++) if (i === 0 || sorted[i] !== sorted[i - 1]) sorted[m++] = sorted[i]
      const bit = new Int32Array(m + 1)
      let inv = 0
      for (let i = 0; i < n; i++) {
        const x = a[i]
        let lo = 0, hi = m - 1
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (sorted[mid] < x) lo = mid + 1
          else hi = mid
        }
        const rk = lo + 1
        let le = 0
        for (let j = rk; j > 0; j -= j & -j) le += bit[j]
        inv += i - le
        for (let j = rk; j <= m; j += j & -j) bit[j]++
      }
      return inv
    },
    small: r => {
      const n = r(1, 12)
      return join([n, list(n, () => r(-8, 8))])
    },
    large: r => [
      join([100_000, list(100_000, i => 100_000 - i)]),
      join([100_000, list(100_000, () => r(-1_000_000_000, 1_000_000_000))])
    ]
  },
  '06-coin-ways': {
    solve(input) {
      const data = numbers(input), n = data[0], x = data[1]
      const M = 1_000_000_007, dp = new Int32Array(x + 1)
      dp[0] = 1
      for (let i = 0; i < n; i++) {
        const c = data[2 + i]
        for (let s = c; s <= x; s++) {
          let v = dp[s] + dp[s - c]
          if (v >= M) v -= M
          dp[s] = v
        }
      }
      return dp[x]
    },
    small: r => {
      const n = r(1, 5), x = r(0, 25), used = new Set(), coins = []
      while (coins.length < n) {
        const c = r(1, 15)
        if (!used.has(c)) { used.add(c); coins.push(c) }
      }
      return join([[n, x], coins])
    },
    large: r => {
      const used = new Set(), coins = []
      while (coins.length < 100) {
        const c = r(2, 400)
        if (!used.has(c)) { used.add(c); coins.push(c) }
      }
      return [
        join([[100, 50_000], list(100, i => i + 1)]),
        join([[100, 49_999], coins])
      ]
    }
  },
  '06-edit-distance': {
    solve(input) {
      const [s, t] = input.trim().split(/\r?\n/)
      const n = s.length, m = t.length
      let prev = new Int32Array(m + 1), cur = new Int32Array(m + 1)
      for (let j = 0; j <= m; j++) prev[j] = j
      for (let i = 1; i <= n; i++) {
        cur[0] = i
        const ci = s.charCodeAt(i - 1)
        for (let j = 1; j <= m; j++) {
          let v = prev[j - 1] + (ci === t.charCodeAt(j - 1) ? 0 : 1)
          if (prev[j] + 1 < v) v = prev[j] + 1
          if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1
          cur[j] = v
        }
        const tmp = prev; prev = cur; cur = tmp
      }
      return prev[m]
    },
    small: r => {
      const alpha = 'abcd'
      const s = list(r(1, 8), () => alpha[r(0, 3)]).join('')
      const t = list(r(1, 8), () => alpha[r(0, 3)]).join('')
      return `${s}\n${t}`
    },
    large: r => {
      const alpha = 'abcd'
      const s1 = list(1000, () => alpha[r(0, 3)]).join('')
      const t1 = list(1000, () => alpha[r(0, 3)]).join('')
      const s2 = list(1000, () => alpha[r(0, 3)]).join('')
      const chars = []
      for (let i = 0; i < 1000; i++) {
        const op = r(0, 19)
        if (op === 0) continue
        if (op === 1) chars.push(alpha[r(0, 3)])
        else if (op === 2) { chars.push(s2[i]); if (chars.length < 1000) chars.push(alpha[r(0, 3)]) }
        else chars.push(s2[i])
      }
      return [`${s1}\n${t1}`, `${s2}\n${chars.slice(0, 1000).join('')}`]
    }
  },
  '06-reroot-dist': {
    solve(input) {
      const data = numbers(input), n = data[0]
      if (n === 1) return '0 0'
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * (n - 1)), nxt = new Int32Array(2 * (n - 1))
      let ptr = 0
      for (let i = 0; i < n - 1; i++) {
        const u = data[1 + 2 * i], v = data[2 + 2 * i]
        to[ptr] = v; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const order = new Int32Array(n), parent = new Int32Array(n + 1), depth = new Int32Array(n + 1)
      let tail = 0
      order[tail++] = 1
      let rootSum = 0
      for (let h = 0; h < tail; h++) {
        const u = order[h]
        for (let e = head[u]; e !== -1; e = nxt[e]) {
          const v = to[e]
          if (v !== parent[u]) {
            parent[v] = u
            depth[v] = depth[u] + 1
            rootSum += depth[v]
            order[tail++] = v
          }
        }
      }
      const sub = new Int32Array(n + 1).fill(1)
      for (let i = n - 1; i >= 1; i--) {
        const u = order[i]
        sub[parent[u]] += sub[u]
      }
      const ans = new Float64Array(n + 1)
      ans[1] = rootSum
      let minD = rootSum, maxD = rootSum
      for (let i = 1; i < n; i++) {
        const u = order[i]
        const d = ans[parent[u]] + n - 2 * sub[u]
        ans[u] = d
        if (d < minD) minD = d
        if (d > maxD) maxD = d
      }
      return `${minD} ${maxD}`
    },
    make(r, n, spine) {
      if (n === 1) return '1'
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const es = list(n - 1, i => {
        const u = i < spine - 1 ? perm[i] : perm[r(0, i)]
        const v = perm[i + 1]
        return r(0, 1) ? [u, v] : [v, u]
      })
      return join([n, ...es])
    },
    small(r) { return this.make(r, r(1, 12), 1) },
    large(r) { return [this.make(r, 100_000, 100_000), this.make(r, 100_000, 30_000)] }
  },
  '07-01-bfs': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(Math.max(1, m)), wt = new Uint8Array(Math.max(1, m)), nxt = new Int32Array(Math.max(1, m))
      for (let i = 0; i < m; i++) {
        const u = data[2 + 3 * i], v = data[3 + 3 * i], w = data[4 + 3 * i]
        to[i] = v; wt[i] = w; nxt[i] = head[u]; head[u] = i
      }
      const INF = 1_000_000_000
      const dist = new Int32Array(n + 1).fill(INF), done = new Uint8Array(n + 1)
      const dq = new Int32Array(2 * m + 4)
      let h = m + 2, t = m + 2
      dist[1] = 0
      dq[t++] = 1
      while (h < t) {
        const u = dq[h++]
        if (done[u]) continue
        done[u] = 1
        const du = dist[u]
        for (let e = head[u]; e !== -1; e = nxt[e]) {
          const v = to[e], w = wt[e], nd = du + w
          if (nd < dist[v]) {
            dist[v] = nd
            if (w === 0) dq[--h] = v
            else dq[t++] = v
          }
        }
      }
      return dist[n] === INF ? -1 : dist[n]
    },
    small: r => {
      const n = r(2, 10), m = r(0, 22)
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n), r(0, 1)])])
    },
    large: r => {
      const n = 100_000, n2 = 50_000
      const es1 = [...list(n - 1, i => [i + 1, i + 2, r(0, 1)]), ...list(100_001, () => [r(1, n), r(1, n), r(0, 1)])]
      const es2 = [[1, n2, 1], ...list(n2 - 1, i => [i + 1, i + 2, 0])]
      return [join([[n, es1.length], ...es1]), join([[n2, es2.length], ...es2])]
    }
  },
  '07-bipartite': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1]
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * Math.max(1, m)), nxt = new Int32Array(2 * Math.max(1, m))
      let ptr = 0
      for (let i = 0; i < m; i++) {
        const u = data[2 + 2 * i], v = data[3 + 2 * i]
        to[ptr] = v; nxt[ptr] = head[u]; head[u] = ptr++
        to[ptr] = u; nxt[ptr] = head[v]; head[v] = ptr++
      }
      const color = new Int8Array(n + 1).fill(-1), q = new Int32Array(n)
      let total = 0
      for (let s = 1; s <= n; s++) {
        if (color[s] !== -1) continue
        color[s] = 0
        let h = 0, t = 0, c0 = 1, c1 = 0
        q[t++] = s
        while (h < t) {
          const u = q[h++], cu = color[u]
          for (let e = head[u]; e !== -1; e = nxt[e]) {
            const v = to[e]
            if (color[v] === -1) {
              color[v] = cu ^ 1
              if (color[v] === 0) c0++
              else c1++
              q[t++] = v
            } else if (color[v] === cu) return -1
          }
        }
        total += c0 > c1 ? c0 : c1
      }
      return total
    },
    small: r => {
      const n = r(2, 10), m = r(0, 14)
      if (r(0, 1)) {
        const side = list(n + 1, () => r(0, 1))
        const left = [], right = []
        for (let i = 1; i <= n; i++) (side[i] ? right : left).push(i)
        if (!left.length || !right.length) return join([[n, 0]])
        return join([[n, m], ...list(m, () => [left[r(0, left.length - 1)], right[r(0, right.length - 1)]])])
      }
      return join([[n, m], ...list(m, () => [r(1, n), r(1, n)])])
    },
    large: r => {
      const n = 100_000
      const comps = 5, chunk = n / comps
      const es1 = []
      for (let c = 0; c < comps; c++) {
        const base = c * chunk + 1
        const leftSize = Math.floor(chunk * (0.2 + 0.12 * c))
        for (let i = 0; i < 40_000; i++) {
          const u = base + r(0, leftSize - 1)
          const v = base + leftSize + r(0, chunk - leftSize - 1)
          es1.push(r(0, 1) ? [u, v] : [v, u])
        }
      }
      const n2 = 50_000
      const es2 = list(59_997, () => [r(1, 24_998), r(24_999, 49_997)])
      es2.push([49_998, 49_999], [49_999, 50_000], [50_000, 49_998])
      return [join([[n, es1.length], ...es1]), join([[n2, es2.length], ...es2])]
    }
  },
  '09-totient-sum': {
    solve(input) {
      const n = Number(input.trim())
      const phi = new Int32Array(n + 1), isComp = new Uint8Array(n + 1), primes = new Int32Array(n)
      phi[1] = 1
      let pc = 0, sum = 1
      for (let i = 2; i <= n; i++) {
        if (!isComp[i]) { primes[pc++] = i; phi[i] = i - 1 }
        sum += phi[i]
        for (let j = 0; j < pc; j++) {
          const p = primes[j], v = i * p
          if (v > n) break
          isComp[v] = 1
          if (i % p === 0) { phi[v] = phi[i] * p; break }
          phi[v] = phi[i] * (p - 1)
        }
      }
      return sum
    },
    small: r => String(r(1, 80)),
    large: () => ['1000000', '999983']
  },
  '09-linear-congruence': {
    solve(input) {
      const data = numbers(input), t = data[0], out = Array(t)
      for (let i = 0; i < t; i++) {
        const a = data[1 + 3 * i], b = data[2 + 3 * i], m = data[3 + 3 * i]
        let oldR = a, r = m, oldS = 1, s = 0
        while (r !== 0) {
          const q = Math.floor(oldR / r)
          const tr = oldR - q * r; oldR = r; r = tr
          const ts = oldS - q * s; oldS = s; s = ts
        }
        if (b % oldR !== 0) { out[i] = -1; continue }
        const m1 = m / oldR, b1 = b / oldR
        const x0 = ((oldS % m1) + m1) % m1
        out[i] = ((x0 >>> 15) * b1 % m1 * 32768 + (x0 & 32767) * b1) % m1
      }
      return out.join('\n')
    },
    small: r => {
      const t = r(1, 10)
      return join([t, ...list(t, () => { const m = r(1, 40); return [r(0, m - 1), r(0, m - 1), m] })])
    },
    large: r => {
      const t = 50_000
      const qs = list(t, i => {
        if (i === 0) return [0, 0, 1_000_000_000]
        if (i === 1) return [0, 7, 1_000_000_000]
        if (i % 3 === 0) {
          const g = r(2, 500), m1 = r(2, 2_000_000), m = g * m1
          return [g * r(1, m1 - 1), g * r(0, m1 - 1), m]
        }
        const m = r(500_000_000, 1_000_000_000)
        return [r(0, m - 1), r(0, m - 1), m]
      })
      return [join([t, ...qs])]
    }
  },
  '10-max-xor-pair': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const c0 = new Int32Array(30 * n + 5), c1 = new Int32Array(30 * n + 5)
      let nodes = 1
      const insert = x => {
        let u = 0
        for (let b = 29; b >= 0; b--) {
          if ((x >>> b) & 1) {
            if (!c1[u]) c1[u] = nodes++
            u = c1[u]
          } else {
            if (!c0[u]) c0[u] = nodes++
            u = c0[u]
          }
        }
      }
      insert(data[1])
      let best = 0
      for (let i = 2; i <= n; i++) {
        const x = data[i]
        let u = 0, cur = 0
        for (let b = 29; b >= 0; b--) {
          const bit = (x >>> b) & 1
          if (bit ? c0[u] : c1[u]) {
            cur |= 1 << b
            u = bit ? c0[u] : c1[u]
          } else {
            u = bit ? c1[u] : c0[u]
          }
        }
        if (cur > best) best = cur
        insert(x)
      }
      return best
    },
    small: r => {
      const n = r(2, 12)
      return join([n, list(n, () => r(0, 63))])
    },
    large: r => {
      const n = 100_000, MAX = (1 << 30) - 1
      const a = list(n, i => i < 50_000 ? r(0, MAX) : (0x2AAA0 << 12) | r(0, 4095))
      a[62345] = 0x15555555
      a[87654] = 0x2AAAAAAA
      return [join([n, a])]
    }
  },
  '11-misere-nim': {
    solve(input) {
      const data = numbers(input), t = data[0], out = Array(t)
      let p = 1
      for (let tc = 0; tc < t; tc++) {
        const n = data[p++]
        let xorSum = 0, hasTwo = false
        for (let i = 0; i < n; i++) {
          const x = data[p++]
          xorSum ^= x
          if (x >= 2) hasTwo = true
        }
        out[tc] = (hasTwo ? xorSum !== 0 : xorSum === 0) ? 'FIRST' : 'SECOND'
      }
      return out.join('\n')
    },
    small: r => {
      const t = r(1, 6), rows = [t]
      for (let i = 0; i < t; i++) {
        const n = r(1, 5)
        rows.push(n, r(0, 2) === 0 ? list(n, () => 1) : list(n, () => r(1, 6)))
      }
      return join(rows)
    },
    large: r => {
      const t = 1000, rows = [t]
      for (let i = 0; i < t; i++) {
        const mode = i % 4
        const n = mode === 0 ? 100 : mode === 1 ? 99 : mode === 2 ? 101 : 100
        let a
        if (mode === 0 || mode === 1) a = list(n, () => 1)
        else if (mode === 2) {
          a = list(n, () => r(1, 1_000_000_000))
          let x = 0
          for (let j = 0; j < n - 1; j++) x ^= a[j]
          a[n - 1] = x === 0 ? 1 : x
        } else a = list(n, () => r(1, 1_000_000_000))
        rows.push(n, a)
      }
      return [join(rows)]
    }
  },
  '01-2d-diff': {
    solve(input) {
      const data = numbers(input), R = data[0], C = data[1], Q = data[2], W = C + 2
      const diff = new Float64Array((R + 2) * W)
      let p = 3
      for (let i = 0; i < Q; i++) {
        const r1 = data[p++], c1 = data[p++], r2 = data[p++], c2 = data[p++], v = data[p++]
        diff[r1 * W + c1] += v
        diff[r1 * W + c2 + 1] -= v
        diff[(r2 + 1) * W + c1] -= v
        diff[(r2 + 1) * W + c2 + 1] += v
      }
      let best = -Infinity, sum = 0n
      for (let r = 1; r <= R; r++) {
        const row = r * W, prev = row - W
        for (let c = 1; c <= C; c++) {
          const val = (diff[row + c] += diff[prev + c] + diff[row + c - 1] - diff[prev + c - 1])
          if (val > best) best = val
          sum += BigInt(val)
        }
      }
      return `${best} ${sum}`
    },
    make: (r, R, C, Q, vmax) => join([[R, C, Q], ...list(Q, () => {
      let r1 = r(1, R), r2 = r(1, R), c1 = r(1, C), c2 = r(1, C)
      if (r1 > r2) [r1, r2] = [r2, r1]
      if (c1 > c2) [c1, c2] = [c2, c1]
      return [r1, c1, r2, c2, r(-vmax, vmax)]
    })]),
    small(r) { return this.make(r, r(1, 7), r(1, 7), r(0, 12), 15) },
    large(r) { return [this.make(r, 300, 300, 50_000, 10_000_000), this.make(r, 1, 100_000, 25_000, 10_000_000)] }
  },
  '02-max-min-dist': {
    solve(input) {
      const data = numbers(input), n = data[0], k = data[1]
      const x = new Float64Array(n)
      for (let i = 0; i < n; i++) x[i] = data[2 + i]
      x.sort()
      let lo = 0, hi = x[n - 1] - x[0]
      while (lo < hi) {
        const mid = Math.floor((lo + hi + 1) / 2)
        let cnt = 1, last = x[0]
        for (let i = 1; i < n && cnt < k; i++) {
          if (x[i] - last >= mid) { last = x[i]; cnt++ }
        }
        if (cnt >= k) lo = mid
        else hi = mid - 1
      }
      return lo
    },
    small: r => {
      const n = r(2, 10), k = r(2, n)
      return join([[n, k], list(n, () => r(0, 40))])
    },
    large: r => [
      join([[100_000, 1_000], list(100_000, () => r(0, 999_999) * 1_000_000 + r(0, 999_999))]),
      join([[50_000, 25_000], [0, 1_000_000_000_000, ...list(49_998, () => r(0, 999_999) * 1_000_000 + r(0, 999_999))]])
    ]
  },
  '03-shortest-cover': {
    solve(input) {
      const data = numbers(input), n = data[0]
      const id = new Map(), a = new Int32Array(n)
      let D = 0
      for (let i = 0; i < n; i++) {
        const v = data[1 + i]
        let k = id.get(v)
        if (k === undefined) { k = D++; id.set(v, k) }
        a[i] = k
      }
      const cnt = new Int32Array(D)
      let have = 0, l = 0, best = n
      for (let r = 0; r < n; r++) {
        if (++cnt[a[r]] === 1) have++
        while (have === D) {
          const len = r - l + 1
          if (len < best) best = len
          if (--cnt[a[l++]] === 0) have--
        }
      }
      return best
    },
    small: r => {
      const n = r(1, 14), k = r(1, 6)
      return join([n, list(n, () => r(-k, k))])
    },
    large: r => {
      const n = 100_000, D = 500
      const vals = list(D, i => (i - 250) * 3_000_000 + r(0, 999))
      const a = list(n, () => vals[r(0, D - 1)])
      for (let i = 0; i < D; i++) a[70_000 + i] = vals[i]
      const b = list(n, i => i - 50_000)
      return [join([n, a]), join([n, b])]
    }
  },
  '05-segtree-gcd': {
    solve(input) {
      const tokens = input.trim().split(/\s+/)
      const n = Number(tokens[0]), q = Number(tokens[1])
      let sz = 1
      while (sz < n) sz <<= 1
      const tree = new BigInt64Array(2 * sz)
      const gcd = (a, b) => {
        while (b !== 0n) { const t = a % b; a = b; b = t }
        return a
      }
      for (let i = 0; i < n; i++) tree[sz + i] = BigInt(tokens[2 + i])
      for (let i = sz - 1; i >= 1; i--) tree[i] = gcd(tree[i << 1], tree[(i << 1) | 1])
      const out = []
      let p = 2 + n
      for (let i = 0; i < q; i++) {
        const type = Number(tokens[p++])
        if (type === 1) {
          let idx = Number(tokens[p++]) - 1 + sz
          tree[idx] = BigInt(tokens[p++])
          for (idx >>= 1; idx >= 1; idx >>= 1) tree[idx] = gcd(tree[idx << 1], tree[(idx << 1) | 1])
        } else {
          let l = Number(tokens[p++]) - 1 + sz
          let r = Number(tokens[p++]) - 1 + sz
          let g = 0n
          while (l <= r && g !== 1n) {
            if (l & 1) g = gcd(g, tree[l++])
            if (!(r & 1)) g = gcd(g, tree[r--])
            l >>= 1
            r >>= 1
          }
          out.push(g.toString())
        }
      }
      return out.join('\n')
    },
    small: r => {
      const n = r(1, 10), q = r(2, 12), base = r(1, 12)
      const val = () => base * r(1, 12) * (r(0, 3) ? 1 : r(1, 5))
      const qs = list(q, i => i === q - 1 || r(0, 1)
        ? [2, ...[r(1, n), r(1, n)].sort((a, b) => a - b)]
        : [1, r(1, n), val()])
      return join([[n, q], list(n, val), ...qs])
    },
    large: r => {
      const n = 100_000, q = 100_000
      const G1 = 1_000_000_007n, G2 = 999_999_937n
      const pick = idx => {
        if (idx % 500 === 0) return (G1 * BigInt(r(1, 900_000_000))).toString()
        const g = idx < 50_000 ? G1 : G2
        return (g * BigInt(r(1, 120) * (idx % 3 === 0 ? 6 : 2))).toString()
      }
      const a = list(n, pick)
      const qs = list(q, i => {
        if (i % 3 === 0) return [1, r(1, n), pick(i)]
        let l, rr
        if (i % 6 === 1) { l = r(1, 50_000); rr = r(1, 50_000) }
        else if (i % 6 === 2) { l = r(50_001, n); rr = r(50_001, n) }
        else { l = r(1, n); rr = r(1, n) }
        if (l > rr) [l, rr] = [rr, l]
        return [2, l, rr]
      })
      return [join([[n, q], a, ...qs])]
    }
  },
  '06-knapsack-large-w': {
    solve(input) {
      const data = numbers(input), n = data[0], W = data[1]
      let maxV = 0
      for (let i = 0; i < n; i++) maxV += data[3 + 2 * i]
      const INF = W + 1
      const dp = new Float64Array(maxV + 1).fill(INF)
      dp[0] = 0
      let curV = 0
      for (let i = 0; i < n; i++) {
        const w = data[2 + 2 * i], v = data[3 + 2 * i]
        if (w > W) continue
        for (let s = curV; s >= 0; s--) {
          const nw = dp[s] + w
          if (nw < dp[s + v]) dp[s + v] = nw
        }
        curV += v
      }
      for (let s = curV; s >= 0; s--) if (dp[s] <= W) return s
      return 0
    },
    small: r => {
      const n = r(1, 10), W = r(1, 100)
      return join([[n, W], ...list(n, () => [r(1, 60), r(1, 20)])])
    },
    large: r => [
      join([[100, 1_000_000_000], ...list(100, () => [r(5_000_000, 40_000_000), r(1, 1_000)])]),
      join([[100, 999_999_999], ...list(100, () => [r(10_000_000, 60_000_000), r(500, 1_000)])])
    ]
  },
  '06-sos-dp': {
    solve(input) {
      const data = numbers(input), B = data[0], Q = data[1], sz = 1 << B
      const f = new Float64Array(sz)
      for (let m = 0; m < sz; m++) f[m] = data[2 + m]
      for (let bit = 0; bit < B; bit++) {
        const step = 1 << bit
        for (let m = 0; m < sz; m++) if (m & step) f[m] += f[m ^ step]
      }
      const out = Array(Q)
      for (let i = 0; i < Q; i++) out[i] = f[data[2 + sz + i]]
      return out.join('\n')
    },
    small: r => {
      const B = r(1, 5), sz = 1 << B, Q = r(1, Math.min(12, sz))
      return join([[B, Q], list(sz, () => r(-20, 20)), ...list(Q, () => r(0, sz - 1))])
    },
    large: r => {
      const B = 18, sz = 1 << B, Q = 50_000
      return [join([[B, Q], list(sz, () => r(-1_000_000_000, 1_000_000_000)), ...list(Q, i => i === 0 ? sz - 1 : i === 1 ? 0 : r(0, sz - 1))])]
    }
  },
  '07-floyd-apsp': {
    solve(input) {
      const data = numbers(input), n = data[0], m = data[1], q = data[2]
      const INF = 1e18
      const dist = new Float64Array(n * n).fill(INF)
      for (let i = 0; i < n; i++) dist[i * n + i] = 0
      let p = 3
      for (let i = 0; i < m; i++) {
        const u = data[p++] - 1, v = data[p++] - 1, w = data[p++]
        if (w < dist[u * n + v]) { dist[u * n + v] = w; dist[v * n + u] = w }
      }
      for (let k = 0; k < n; k++) {
        const kn = k * n
        for (let i = 0; i < n; i++) {
          const in_ = i * n, dik = dist[in_ + k]
          if (dik === INF) continue
          for (let j = 0; j < n; j++) {
            const nd = dik + dist[kn + j]
            if (nd < dist[in_ + j]) dist[in_ + j] = nd
          }
        }
      }
      const out = Array(q)
      for (let i = 0; i < q; i++) {
        const d = dist[(data[p++] - 1) * n + (data[p++] - 1)]
        out[i] = d === INF ? -1 : d
      }
      return out.join('\n')
    },
    small: r => {
      const n = r(1, 8), m = r(0, 16), q = r(1, 12)
      return join([[n, m, q], ...list(m, () => [r(1, n), r(1, n), r(1, 20)]), ...list(q, () => [r(1, n), r(1, n)])])
    },
    large: r => {
      const n = 250, q = 50_000
      const es = []
      for (let i = 1; i < 220; i++) es.push([i, i + 1, r(1, 10_000)])
      for (let i = 0; i < 19_000; i++) es.push([r(1, 220), r(1, 220), r(1, 1_000_000_000)])
      for (let i = 221; i < 250; i++) es.push([i, i + 1, 1_000_000_000])
      const qs = list(q, i => i === 0 ? [221, 250] : i === 1 ? [1, 250] : [r(1, n), r(1, n)])
      return [join([[n, es.length, q], ...es, ...qs])]
    }
  },
  '08-tree-diameter': {
    solve(input) {
      const data = numbers(input), n = data[0]
      if (n <= 1) return 0
      const head = new Int32Array(n + 1).fill(-1)
      const to = new Int32Array(2 * n), nxt = new Int32Array(2 * n)
      const wt = new Float64Array(2 * n)
      let ec = 0
      for (let i = 0; i < n - 1; i++) {
        const u = data[1 + 3 * i], v = data[2 + 3 * i], w = data[3 + 3 * i]
        to[ec] = v; wt[ec] = w; nxt[ec] = head[u]; head[u] = ec++
        to[ec] = u; wt[ec] = w; nxt[ec] = head[v]; head[v] = ec++
      }
      const dist = new Float64Array(n + 1), q = new Int32Array(n)
      const bfs = start => {
        dist.fill(-1)
        dist[start] = 0
        let h = 0, t = 0, far = start
        q[t++] = start
        while (h < t) {
          const u = q[h++], du = dist[u]
          if (du > dist[far]) far = u
          for (let e = head[u]; e !== -1; e = nxt[e]) {
            const v = to[e]
            if (dist[v] < 0) { dist[v] = du + wt[e]; q[t++] = v }
          }
        }
        return [far, dist[far]]
      }
      return bfs(bfs(1)[0])[1]
    },
    small: r => {
      const n = r(1, 12)
      const perm = list(n, i => i + 1)
      for (let i = n - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const es = list(n - 1, i => {
        const u = perm[r(0, i)], v = perm[i + 1]
        return r(0, 1) ? [u, v, r(1, 20)] : [v, u, r(1, 20)]
      })
      return join([n, ...es])
    },
    large: r => {
      const n1 = 100_000
      const perm = list(n1, i => i + 1)
      for (let i = n1 - 1; i > 0; i--) { const j = r(0, i); [perm[i], perm[j]] = [perm[j], perm[i]] }
      const es1 = list(n1 - 1, i => [perm[r(Math.max(0, i - 15), i)], perm[i + 1], r(1, 1_000_000_000)])
      const n2 = 80_000
      const es2 = list(n2 - 1, i => [i + 1, i + 2, 1_000_000_000])
      return [join([n1, ...es1]), join([n2, ...es2])]
    }
  },
  '09-primality-64': {
    solve(input) {
      const tokens = input.trim().split(/\s+/)
      const t = Number(tokens[0]), out = Array(t)
      const bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]
      const modPow = (base, exp, mod) => {
        let res = 1n, b = base % mod, e = exp
        while (e > 0n) {
          if (e & 1n) res = (res * b) % mod
          b = (b * b) % mod
          e >>= 1n
        }
        return res
      }
      const isPrime = n => {
        if (n < 2n) return false
        for (const p of bases) {
          if (n === p) return true
          if (n % p === 0n) return false
        }
        let d = n - 1n, s = 0
        while ((d & 1n) === 0n) { d >>= 1n; s++ }
        for (const a of bases) {
          let x = modPow(a, d, n)
          if (x === 1n || x === n - 1n) continue
          let witness = true
          for (let r = 1; r < s; r++) {
            x = (x * x) % n
            if (x === n - 1n) { witness = false; break }
          }
          if (witness) return false
        }
        return true
      }
      for (let i = 0; i < t; i++) out[i] = isPrime(BigInt(tokens[1 + i])) ? 'YES' : 'NO'
      return out.join('\n')
    },
    small: r => {
      const t = r(2, 12)
      return join([t, ...list(t, () => r(1, 1_000))])
    },
    large: r => {
      const tricky = [
        '1', '2', '3', '4', '561', '1105', '1729', '2047', '2465', '2821', '6601', '8911', '41041',
        '1373653', '25326001', '3215031751', '2152302898747', '3474749660383', '341550071728321',
        '999999874000003969', '999999866000004473', '999999999999999989', '999999999999999967',
        '999999999999999947', '1000000000000000000'
      ]
      const rest = list(2_000 - tricky.length, i => {
        if (i % 5 === 0) return (BigInt(r(1, 999_999_999)) * 1_000_000_000n + BigInt(r(0, 499_999_999)) * 2n + 1n).toString()
        const hi = BigInt(r(0, 999_999_999)) * 1_000_000_000n + BigInt(r(1, 999_999_999))
        return (hi > 1_000_000_000_000_000_000n ? 1_000_000_000_000_000_000n : hi).toString()
      })
      return [join([2_000, ...tricky, ...rest])]
    }
  },
  '10-longest-palindrome': {
    solve(input) {
      const s = input.trim(), n = s.length
      const m = 2 * n + 3
      const t = new Uint16Array(m)
      t[0] = 1
      t[m - 1] = 2
      for (let i = 0; i < n; i++) {
        t[2 * i + 1] = 3
        t[2 * i + 2] = s.charCodeAt(i)
      }
      t[2 * n + 1] = 3
      const p = new Int32Array(m)
      let c = 0, r = 0, best = 1
      for (let i = 1; i < m - 1; i++) {
        const mir = 2 * c - i
        if (i < r) p[i] = Math.min(r - i, p[mir])
        while (t[i + 1 + p[i]] === t[i - 1 - p[i]]) p[i]++
        if (i + p[i] > r) { c = i; r = i + p[i] }
        if (p[i] > best) best = p[i]
      }
      return best
    },
    small: r => {
      const n = r(1, 20), alpha = r(2, 4)
      return list(n, () => String.fromCharCode(97 + r(0, alpha - 1))).join('')
    },
    large: r => {
      const s1 = 'a'.repeat(100_000)
      const chars = list(100_000, () => String.fromCharCode(97 + r(0, 25)))
      const halfOdd = list(20_000, () => String.fromCharCode(97 + r(0, 25)))
      for (let i = 0; i < 20_000; i++) {
        chars[5_000 + i] = halfOdd[i]
        chars[45_000 - i] = halfOdd[i]
      }
      const halfEven = list(20_000, () => String.fromCharCode(97 + r(0, 25)))
      for (let i = 0; i < 20_000; i++) {
        chars[52_000 + i] = halfEven[i]
        chars[91_999 - i] = halfEven[i]
      }
      return [s1, chars.join('')]
    }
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
