# Mo's Algorithm and Square-Root Decomposition

Square-root techniques trade logarithmic complexity for simple $O(\sqrt{N})$ block structures, solving range frequency queries and hub-heavy graph problems where Segment Trees cannot merge intervals. This lesson covers optimal block size $B = \lfloor N / \sqrt{Q} \rfloor$, serpentine Mo's sorting, the mandatory expand-before-shrink pointer invariant, block-level lazy decomposition, and $O(M\sqrt{M})$ triangle counting.

## 1. Mo's Algorithm: Offline Range Queries

Given a static array $A[0 \dots N - 1]$ and $Q$ offline inclusive range queries $[L_i, R_i]$, maintain a live interval $[l, r]$ supporting $O(1)$ transitions `add(idx)` and `remove(idx)`.

### Optimal Block Size $B = \lfloor N / \sqrt{Q} \rfloor$

Group queries by $\lfloor L_i / B \rfloor$, sorting within each block by $R_i$. Total pointer moves:
- **Left pointer `l`:** Moves at most $B$ per query within a block plus $O(N)$ across block transitions: $O(Q \cdot B)$.
- **Right pointer `r`:** Sweeps monotonically across $[0, N - 1]$ once per block across $\lceil N / B \rceil$ blocks: $O(N^2 / B)$.

Balancing $Q \cdot B = N^2 / B$ gives the optimal block width:

$$B = \max\!\left(1, \left\lfloor \frac{N}{\sqrt{Q}} \right\rfloor\right) \implies \text{Total moves} = O\bigl(N\sqrt{Q}\bigr)$$

When $Q \ne N$, this beats the naive $B = \lfloor \sqrt{N} \rfloor$ bound $O((N + Q)\sqrt{N})$.

### Serpentine (Even/Odd Block Zigzag) Comparator

If every block sorts $R_i$ ascending, finishing block $b$ at $r \approx N - 1$ forces $r$ to travel all the way back to $0$ at the start of block $b + 1$. Reversing the order of $R_i$ on **odd** blocks lets $r$ sweep right-to-left on the way back, cutting pointer movement by nearly **2x**:

```cpp
if (bx != by) return bx < by;
return (bx & 1) ? (x.r > y.r) : (x.r < y.r);
```

### Strict Pointer-Order Rule: EXPAND Before SHRINK

Always execute the two **expansion** loops strictly **before** the two **shrink** loops:

```cpp
while (l > q.l) add(--l);
while (r < q.r) add(++r);
while (l < q.l) remove(l++);
while (r > q.r) remove(r--);
```

**Why is this non-negotiable?** Consider jumping from $[5, 6]$ to $[1, 2]$. If you ran `while (r > q.r) remove(r--);` first, `r` would drop from $6 \to 5 \to 4 \to 3 \to 2$, calling `remove(4)` and `remove(3)` on elements **outside** $[5, 6]$! Their frequency counters would dip to `-1` and silently corrupt the answer for every later query. Expanding first turns $[5, 6] \to [1, 6]$ (always valid!) before shrinking $[1, 6] \to [1, 2]$.

## 2. Block-Level Lazy Square-Root Decomposition

For **online** range-add and range-sum queries on $A[0 \dots N - 1]$, partition into blocks of size $B = \lfloor \sqrt{N} \rfloor$ storing `block_sum[b]` (true sum including pending updates) and `lazy[b]` (pending uniform increment):

- **Partial left & right blocks ($\le 2B$ elements):** Update `a[i]` and `block_sum[b]` directly on updates; read `a[i] + lazy[b]` on queries.
- **Complete interior blocks ($\le N / B$ blocks):** Update `lazy[b] += delta; block_sum[b] += delta * B;` in $O(1)$ per block; read `block_sum[b]` in $O(1)$ per block.

Both range update and range query take $O(\sqrt{N})$ time.

## 3. Heavy-Light Vertex Degree Splitting ($O(M\sqrt{M})$ Triangles)

To count all triangles in a simple undirected graph $(V, E)$ with $|V| = N, |E| = M$:

1. Orient every edge $\{u, v\}$ from smaller degree to larger degree, breaking ties by smaller vertex ID: `(deg[u], u) < (deg[v], v)`.
2. The resulting directed graph is a strict DAG, and **every** vertex satisfies $d^+(u) \le \sqrt{2M}$!
   - *Proof:* Each out-neighbor $v$ of $u$ has $\deg(v) \ge \deg(u) \ge d^+(u)$, so:
   $$(d^+(u))^2 \le \sum_{u \to v} \deg(v) \le \sum_{w \in V} \deg(w) = 2M \implies d^+(u) \le \sqrt{2M}$$
3. Every undirected triangle corresponds to a **unique** directed triple $u \to v$, $v \to w$, $u \to w$.
4. For each $u$, mark `stamp[v] = u` for all $u \to v$, then for each $u \to v$ and $v \to w$, increment `triangles` whenever `stamp[w] == u`.
5. Total work: $\sum_{(u \to v) \in E} d^+(v) \le M\sqrt{2M} = O(M\sqrt{M})$!

## 4. Worked Dry Run (Mo's Algorithm: Distinct Values)

Array $A = [1, 2, 1, 3, 2, 1]$ ($N = 6$), $Q = 4$, $B = \lfloor 6 / \sqrt{4} \rfloor = 3$:
- Queries: $q_0 = [0, 2]$, $q_1 = [1, 5]$, $q_2 = [3, 5]$, $q_3 = [2, 3]$.
- Serpentine sorted order: $q_0 = [0, 2]$, $q_3 = [2, 3]$, $q_1 = [1, 5]$ (block 0, $R$ asc), $q_2 = [3, 5]$ (block 1, $R$ desc).

Start with `l = 0, r = -1`, `freq = {0, 0, 0}`, `distinct = 0`:

| Query | Expand Moves | Shrink Moves | Active $[l, r]$ | `freq[1, 2, 3]` | `distinct` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $q_0 = [0, 2]$ | `r: -1->2` add `1, 2, 1` | none | $[0, 2]$ | `[2, 1, 0]` | $2$ |
| $q_3 = [2, 3]$ | `r: 2->3` add `3` | `l: 0->2` rem `1, 2` | $[2, 3]$ | `[1, 0, 1]` | $2$ |
| $q_1 = [1, 5]$ | `l: 2->1` add `2`; `r: 3->5` add `2, 1` | none | $[1, 5]$ | `[2, 2, 1]` | $3$ |
| $q_2 = [3, 5]$ | none | `l: 1->3` rem `2, 1` | $[3, 5]$ | `[1, 1, 1]` | $3$ |

## 5. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct MoQuery {
    int l, r, id;
};

vector<int> mo_distinct_queries(const vector<int>& raw, vector<MoQuery> queries) {
    int n = (int)raw.size();
    int q = (int)queries.size();
    if (q == 0) return {};

    // Coordinate compression for O(1) array indexing
    vector<int> vals = raw;
    ranges::sort(vals);
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    vector<int> a(n);
    for (int i = 0; i < n; i++) {
        a[i] = (int)(lower_bound(vals.begin(), vals.end(), raw[i]) - vals.begin());
    }

    int block = max(1, (int)(n / sqrt((double)q)));
    sort(queries.begin(), queries.end(), [block](const MoQuery& x, const MoQuery& y) {
        int bx = x.l / block, by = y.l / block;
        if (bx != by) return bx < by;
        return (bx & 1) ? (x.r > y.r) : (x.r < y.r);
    });

    vector<int> freq(vals.size(), 0), ans(q, 0);
    int distinct = 0, l = 0, r = -1;
    auto add = [&](int idx) {
        if (freq[a[idx]]++ == 0) ++distinct;
    };
    auto remove = [&](int idx) {
        if (--freq[a[idx]] == 0) --distinct;
    };

    for (const auto& qr : queries) {
        // EXPAND before SHRINK
        while (l > qr.l) add(--l);
        while (r < qr.r) add(++r);
        while (l < qr.l) remove(l++);
        while (r > qr.r) remove(r--);
        ans[qr.id] = distinct;
    }
    return ans;
}

struct LazySqrtSum {
    int n = 0, b = 1;
    vector<long long> a, block_sum, lazy;

    explicit LazySqrtSum(const vector<long long>& init) : n((int)init.size()), a(init) {
        b = max(1, (int)sqrt((double)n));
        int num_blocks = (n + b - 1) / b;
        block_sum.assign(num_blocks, 0);
        lazy.assign(num_blocks, 0);
        for (int i = 0; i < n; i++) block_sum[i / b] += a[i];
    }

    void range_add(int l, int r, long long delta) {
        int bl = l / b, br = r / b;
        if (bl == br) {
            for (int i = l; i <= r; i++) a[i] += delta;
            block_sum[bl] += delta * (r - l + 1);
            return;
        }
        int left_end = (bl + 1) * b;
        for (int i = l; i < left_end; i++) a[i] += delta;
        block_sum[bl] += delta * (left_end - l);
        for (int blk = bl + 1; blk < br; blk++) {
            lazy[blk] += delta;
            block_sum[blk] += delta * b;
        }
        for (int i = br * b; i <= r; i++) a[i] += delta;
        block_sum[br] += delta * (r - br * b + 1);
    }

    long long range_sum(int l, int r) const {
        int bl = l / b, br = r / b;
        long long total = 0;
        if (bl == br) {
            for (int i = l; i <= r; i++) total += a[i] + lazy[bl];
            return total;
        }
        for (int i = l; i < (bl + 1) * b; i++) total += a[i] + lazy[bl];
        for (int blk = bl + 1; blk < br; blk++) total += block_sum[blk];
        for (int i = br * b; i <= r; i++) total += a[i] + lazy[br];
        return total;
    }
};

long long count_triangles(int n, const vector<pair<int, int>>& edges) {
    vector<int> deg(n, 0);
    for (auto [u, v] : edges) {
        deg[u]++;
        deg[v]++;
    }
    vector<vector<int>> dag(n);
    for (auto [u, v] : edges) {
        if (tie(deg[u], u) < tie(deg[v], v)) dag[u].push_back(v);
        else dag[v].push_back(u);
    }
    vector<int> stamp(n, -1);
    long long triangles = 0;
    for (int u = 0; u < n; u++) {
        for (int v : dag[u]) stamp[v] = u;
        for (int v : dag[u]) {
            for (int w : dag[v]) {
                if (stamp[w] == u) triangles++;
            }
        }
    }
    return triangles;
}

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<int> a(n);
    for (int& x : a) cin >> x;
    vector<MoQuery> queries(q);
    for (int i = 0; i < q; i++) {
        cin >> queries[i].l >> queries[i].r;
        queries[i].id = i;
    }
    vector<int> ans = mo_distinct_queries(a, queries);
    for (int x : ans) cout << x << '\n';
}
```

Example input:

```text
6 4
1 2 1 3 2 1
0 2
1 5
3 5
2 3
```

Example output:

```text
2
3
3
2
```

## 6. Common Pitfalls

- **Wrong pointer order in Mo's algorithm:** Putting `remove` loops before `add` loops lets `r < l` transiently on disjoint jumps, corrupting `freq` to negative counts. Always **expand first, shrink second**.
- **Initializing `r = 0` instead of `r = -1`:** The initial empty window is `[0, -1]`, NOT `[0, 0]`.
- **1-indexed input vs 0-indexed array:** If queries come 1-indexed `[L, R]`, decrement both `l` and `r` before running Mo's algorithm or `LazySqrtSum`.
- **Missing `bl == br` guard in Lazy Sqrt Decomposition:** Without the same-block guard, left-partial and right-partial loops overlap and double-count elements inside the block.
- **Skipping coordinate compression:** Using `unordered_map<int, int>` inside `add`/`remove` causes TLE on $N, Q = 2 \times 10^5$.

## 7. Complexity Summary

| Algorithm / Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Mo's Algorithm ($B = \lfloor N/\sqrt{Q} \rfloor$) | $O((N + Q)\log Q + N\sqrt{Q})$ | $O(N + Q)$ |
| Lazy Sqrt Decomposition build | $O(N)$ | $O(N)$ |
| Lazy Sqrt Decomposition range add / range sum | $O(\sqrt{N})$ | $O(1)$ per op |
| Heavy-Light Degree-Oriented Triangle Counting | $O(M\sqrt{M})$ | $O(N + M)$ |
