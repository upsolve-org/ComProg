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
