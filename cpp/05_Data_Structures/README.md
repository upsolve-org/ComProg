# C++ Module 05: Data Structures

C++20 gives you both battle-tested STL containers (`vector`, `deque`, `set`, `map`, `priority_queue`) and the raw speed to run custom tree structures at $N, Q = 2 \times 10^5$–$10^6$ within a 1-second time limit. Mastery comes from matching each problem to the lightest structure whose **worst-case** complexity fits, keeping memory contiguous, and respecting container invariants.

---

## Data-Structure Selection Matrix

Here $N$ is the array or set size, $Q$ is the number of operations, and $\alpha(N) \le 4$ is the inverse Ackermann function.

| Structure | Static / Dynamic | Supported Operations | Build | Query | Update | Space | Best Use Case |
|---|---|---|---|---|---|---|---|
| Prefix Sums | Static | Range sum, XOR (invertible ops) | $O(N)$ | $O(1)$ | $O(N)$ | $O(N)$ | Immutable array, range sum/XOR |
| Difference Array | Offline batch | Range add, final array read | $O(N)$ | $O(N)$ final | $O(1)$ | $O(N)$ | All range updates before all queries |
| Monotonic Stack / Deque | Linear scan | Nearest greater/smaller, sliding min/max | — | $O(1)$ amort. | $O(1)$ amort. | $O(N)$ | Histogram, sliding-window extrema, DP optimization |
| Disjoint Set Union (DSU) | Dynamic sets | Merge sets, connectivity, size/parity | $O(N)$ | $O(\alpha(N))$ | $O(\alpha(N))$ | $O(N)$ | Kruskal MST, interval skipping, bipartite DSU |
| Sparse Table | Static | Idempotent range ops (`min`, `max`, `gcd`, `&`, `\|`) | $O(N \log N)$ | $O(1)$ | None | $O(N \log N)$ | Static RMQ, $O(1)$ Euler-tour LCA |
| Fenwick Tree (BIT) | Dynamic | Point add + prefix sum; 2-BIT range add + sum; $k$-th element | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(N)$ | Fastest range sum, inversions, order stats |
| Segment Tree | Dynamic | Point update + any associative monoid; $O(\log N)$ tree walk | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(2N)$–$O(4N)$ | Non-invertible range ops (`min`, `gcd`, max subarray) |
| Lazy Segment Tree | Dynamic | Range update (add, assign, affine $ax+b$) + range monoid query | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(4N)$ | Online range updates + range queries |
| Persistent Segment Tree | Multi-version | Point update creating a new version; range $k$-th smallest | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O((N+Q)\log N)$ | Online static range $k$-th, versioned queries |
| `std::set` / `std::map` | Dynamic sorted | Insert, erase, predecessor/successor (`lower_bound`) | — | $O(\log N)$ | $O(\log N)$ | $O(N)$ | Ordered keys without rank queries |
| GNU PBDS `tree` | Dynamic sorted | All `std::set` ops + `order_of_key` + `find_by_order` | — | $O(\log N)$ | $O(\log N)$ | $O(N)$ | Online order statistics over $10^{18}$ keys |
| Implicit Treap | Dynamic sequence | Split, merge, insert/erase at index, range reverse, range sum | $O(N \log N)$ | $O(\log N)$ exp. | $O(\log N)$ exp. | $O(N)$ | Cut-and-paste blocks, range reversals |

### Choosing the Minimal Structure

1. **No updates after build?**
   - Invertible (`+`, `^`): **Prefix Sums** ($O(1)$).
   - Idempotent (`min`, `max`, `gcd`, `&`, `|`): **Sparse Table** ($O(1)$).
   - Online static range $k$-th smallest or range distinct count: **Persistent Segment Tree** ($O(\log N)$).
2. **Only merging sets (connectivity / Kruskal / next unused cell)?**
   - **DSU** with path halving and union by size ($O(\alpha(N))$).
   - Need undo in LIFO order? **Rollback DSU** without compression ($O(\log N)$).
3. **Nearest greater/smaller element or sliding-window min/max?**
   - **Monotonic Stack** (`vector<int>`) or **Monotonic Deque** (`deque<int>`), $O(N)$ total.
4. **Point update + range query?**
   - Sum/XOR or frequency rank: **Fenwick Tree** ($O(N)$ memory, minimal cache misses).
   - `min`, `max`, `gcd`, or struct monoids: **Iterative Segment Tree** (or recursive if you need $O(\log N)$ tree walk).
5. **Range update + range query?**
   - Range add + range sum: **Two Fenwick Trees** or **Lazy Segment Tree**.
   - Range assign, affine $ax + b$, range min/max, bit flip: **Lazy Segment Tree**.
6. **Dynamic order statistics without shifting indices?**
   - **GNU PBDS `tree`** (online, arbitrary 64-bit keys) or **Coordinate-Compressed Fenwick Tree** (portable, faster constant factor).
7. **Sequence edits that change indices (insert/erase in middle, reverse subarray, move block)?**
   - **Implicit Treap** ($O(\log N)$ expected per split/merge).

---

## C++20 Idioms and Memory Discipline

- **Flat pools over `new`**: for persistent segment trees and treaps, store nodes in a `vector<Node>` (with `reserve(...)`) and index children by `int` rather than raw pointers. Indices are 4 bytes instead of 8 bytes, eliminate heap fragmentation, and keep cache lines dense.
- **Avoid `unordered_map` without a custom hash**: on Codeforces, adversarial tests can trigger $O(N^2)$ hash collisions against GNU `std::hash<int>`. Either use `map`, coordinate compression + `vector`, or a `splitmix64` custom hash.
- **Use member `lower_bound` on `set`/`map`**: `s.lower_bound(x)` is $O(\log N)$, whereas `std::lower_bound(s.begin(), s.end(), x)` runs in $O(N)$ because bidirectional iterators are not random-access.
- **No iterator kept across an `erase`**: erasing invalidates the erased iterator on associative containers and can invalidate all iterators on `vector` after reallocation.
- **64-bit sums**: always store sums and prefix aggregates in `long long` when $N \le 2 \times 10^5$ and $|a_i| \le 10^9$.

---

## Core Templates at a Glance

### Disjoint Set Union (Path Halving + Union by Size)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> parent, sz;
    int components;
    explicit DSU(int n) : parent(n), sz(n, 1), components(n) {
        iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) {
        while (parent[x] != x) x = parent[x] = parent[parent[x]];
        return x;
    }
    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a;
        sz[a] += sz[b];
        components--;
        return true;
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    DSU dsu(n);
    while (q--) {
        int a, b;
        cin >> a >> b;
        dsu.unite(a - 1, b - 1);
        cout << dsu.components << '\n';
    }
}
```

### Fenwick Tree (1-Based Point Add, Range Sum)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> bit(n + 1, 0);
    auto add = [&](int i, long long delta) {
        for (; i <= n; i += i & -i) bit[i] += delta;
    };
    auto prefix = [&](int i) {
        long long sum = 0;
        for (; i > 0; i -= i & -i) sum += bit[i];
        return sum;
    };
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        add(i, x);
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << prefix(r) - prefix(l - 1) << '\n';
    }
}
```

### Iterative Segment Tree (0-Based Point Add, Range Sum)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    int base = 1;
    while (base < n) base <<= 1;
    vector<long long> tree(2 * base, 0);
    for (int i = 0; i < n; i++) cin >> tree[base + i];
    for (int i = base - 1; i >= 1; i--) tree[i] = tree[2 * i] + tree[2 * i + 1];

    auto add = [&](int pos, long long delta) {
        for (int i = base + pos; i > 0; i >>= 1) tree[i] += delta;
    };
    auto query = [&](int l, int r) { // [l, r)
        long long ans = 0;
        for (l += base, r += base; l < r; l >>= 1, r >>= 1) {
            if (l & 1) ans += tree[l++];
            if (r & 1) ans += tree[--r];
        }
        return ans;
    };

    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
        if (type == 1) add(a - 1, b);
        else cout << query(a - 1, b) << '\n';
    }
}
```

---

## Pre-Submission Checklist

- Worst-case time and memory of the chosen structure fit the problem limits (beware `N * log N` memory in sparse tables and persistent segment trees).
- Every Fenwick index is strictly $\ge 1$; `add(0, delta)` loops forever.
- Every recursive segment tree allocates at least `4 * n` nodes; every lazy tree calls `push()` before recursing in both `update` and `query`.
- Persistent pool size is pre-reserved (`(n + q) * 25`) so `vector` reallocations do not invalidate references during `insert`.
- PBDS multiset uses `pair<long long, int>` with `less<>`, never `less_equal<>` (which breaks `erase` and `find`).

---

## Lesson Roadmap

1. **Disjoint Set Union** (`dsu_disjoint_set_union.md`) — Path halving, union by size, inverse Ackermann analysis, rollback DSU, and weighted/bipartite DSU.
2. **Fenwick Tree** (`fenwick_tree.md`) — Lowbit intervals, $O(N)$ build, dual-BIT range-add/range-sum, and $O(\log N)$ binary lifting.
3. **Segment Tree** (`segment_tree.md`) — Monoid algebra, iterative vs recursive trees, non-commutative merges, and $O(\log N)$ tree walking.
4. **Monotonic Stack and Queue** (`monotonic_stack_and_queue.md`) — Nearest greater/smaller, largest rectangle in histogram, sliding-window maximum, and amortized $O(N)$ proof.
5. **Ordered Set with PBDS** (`ordered_set_pbds.md`) — `__gnu_pbds::tree`, `order_of_key`, `find_by_order`, multiset via `{val, uid}`, and why `less_equal` breaks `erase`.
6. **Sparse Table** (`sparse_table.md`) — Idempotence, $O(1)$ overlap vs $O(\log N)$ disjoint queries, precomputed `lg[]`, binary lifting, and $O(1)$ LCA.
7. **Lazy Segment Tree** (`lazy_segment_tree.md`) — Tag composition algebra (assign + add, affine $ax + b$), push-down order invariant, and sentinel pitfalls.
8. **Persistent Segment Tree** (`persistent_segment_tree.md`) — Path copying, node-0 sentinel, static range $k$-th smallest, and `N * 25` pool sizing.
9. **Treap** (`treap.md`) — Randomized heap-priority balance proof, split/merge invariants, and implicit treap with lazy reversal.
