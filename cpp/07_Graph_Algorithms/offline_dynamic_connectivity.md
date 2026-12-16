# Offline Dynamic Connectivity: Time Segment Tree and Rollback DSU

A standard Disjoint Set Union (DSU) merges components in nearly $O(1)$ time, but cannot delete an edge once merged. Whenever all edge insertions, deletions, and connectivity queries are known **offline**, a **Time Segment Tree** paired with a **Rollback DSU** answers every query in $O((Q + M) \log Q \log N)$.

---

## Algorithm Choice Guide

| Dynamic Setting | Best Algorithm | Time Complexity | Key Idea |
|---|---|---|---|
| **Insertions only** | Standard DSU (path compression + union by size) | $O((Q + M) \alpha(N))$ | Direct `unite` and `find` |
| **Deletions only (offline)** | **Reverse Time** + Standard DSU | $O((Q + M) \alpha(N))$ | Start from all surviving edges and replay queries backwards as insertions |
| **Insertions + Deletions (offline)** | **Time Segment Tree + Rollback DSU** | $O((Q + M) \log Q \log N)$ | Place each edge's lifetime `[l, r)` on $O(\log Q)$ tree nodes and DFS with $O(1)$ rollback |
| **Insertions + Deletions (online)** | Link-Cut Tree / Euler Tour Tree | $O(Q \log N)$ or $O(Q \log^2 N)$ | Heavy pointer trees; only needed for online/interactive queries |

---

## Formal Proofs and Structural Properties

### 1. Edge Lifetimes on a Time Segment Tree

Number the $Q$ events $0, 1, \dots, Q - 1$ (any $M$ initial edges start at time $0$). Every undirected edge $e = (u, v)$ is alive on one or more half-open intervals $[l, r) \subseteq [0, Q)$:
- Inserted at $l$ and removed at $r$ $\implies$ lifetime $[l, r)$.
- Inserted at $l$ and never removed $\implies$ lifetime $[l, Q)$.

Build a segment tree over $[0, Q)$ and attach each edge interval $[l, r)$ to the canonical segment tree nodes covering $[l, r)$:
1. Every interval $[l, r)$ decomposes into at most $2 \lceil \log_2 Q \rceil = O(\log Q)$ nodes.
2. For every leaf $t \in [0, Q)$, the union of edge lists along the root-to-leaf path to $t$ is **exactly the set of edges present at time $t$**.

A single DFS traversal solves all queries:
- **Enter node `v`:** record `snap = dsu.snapshot()`, then `dsu.unite(u, v)` for every edge in `tree[v]`.
- **Leaf `[t, t + 1)`:** answer the query at time $t$ (e.g., `dsu.components` or `dsu.find(x) == dsu.find(y)`).
- **Exit node `v`:** call `dsu.rollback(snap)` to restore the exact state before entering `v`.

### 2. Rollback DSU: Why Union-by-Size Works and Path Compression Breaks

Each successful merge attaches the smaller root `a` under the larger root `b`, modifying only `parent[a] = b`, `sz[b] += sz[a]`, and `components--`, and pushing `{a, b}` onto `history`. Rolling back pops `{a, b}` and reverses all three assignments in $O(1)$.

**Theorem (Worst-Case $O(\log N)$ Height Without Path Compression).** Union-by-size (`sz[a] <= sz[b]`) *without* path compression guarantees every tree has height $\le \lfloor \log_2 N \rfloor$, giving **worst-case** $O(\log N)$ time per `find(x)`.

**Proof.** A vertex's depth increases by $1$ only when its root `a` is attached under a root `b` with `sz[b] >= sz[a]`. After the merge, `sz[b]` is at least $2 \cdot \text{sz}[a]$, so the component size at least doubles on every depth increment. Because component size cannot exceed $N$, depth is bounded by $\lfloor \log_2 N \rfloor$. $\square$

**Why Path Compression Breaks Rollback DSU:**
Path compression's $O(\alpha(N))$ bound is strictly *amortized* — a single `find` may walk $\Theta(\log N)$ or $\Theta(N)$ edges and pay for it by permanently shortening future lookups. With rollbacks, an adversary can repeatedly execute a deep `find` and immediately undo the compression, breaking amortization and causing $\Theta(Q \cdot N)$ runtime and huge rollback stacks. Always omit path compression in Rollback DSU.

### 3. Complexity Proof

At most $M + Q$ edge intervals exist. Each interval lands in $O(\log Q)$ nodes, creating $O((Q + M) \log Q)$ total edge entries across the tree. During DFS, every entry executes one `unite` ($O(\log N)$ worst-case) and at most one rollback ($O(1)$), yielding **$O((Q + M) \log Q \log N)$ time** and $O((Q + M) \log Q + N)$ space.

### 4. Extending the Time Segment Tree to Other Structures

Any structure supporting fast insertions and $O(1)$ stack rollback immediately becomes offline-dynamic:
- **Dynamic Bipartiteness:** Store `parity[x]` (XOR edge parity to `parent[x]`) in Rollback DSU. Merging `u, v` with roots `ru != rv` sets `parity[ru] = par(u) ^ par(v) ^ 1`; if `ru == rv` and `par(u) == par(v)`, an odd cycle exists. Save `oldBipartite` on the stack to roll back in $O(1)$.
- **Dynamic 0-1 Knapsack:** Copy the $O(W)$ DP array down each recursion level ($O(Q W \log Q)$).
- **Dynamic XOR Basis:** Insert vectors on entry and clear modified basis slots on exit ($O(Q B \log Q)$).

---

## Worked Step-by-Step Dry Run

Take $N = 3$ vertices (`0, 1, 2`) and $Q = 7$ queries (`t = 0..6`):
`t=0: ?`, `t=1: + 1 2`, `t=2: ?`, `t=3: + 2 3`, `t=4: ?`, `t=5: - 1 2`, `t=6: ?`.

1. **Lifetimes (0-indexed vertices):**
   - `(0, 1)`: `[1, 5)` -> placed in segment tree nodes `[1, 3)` and `[3, 5)`.
   - `(1, 2)`: `[3, 7)` -> placed in segment tree node `[3, 7)`.
2. **DFS Walk (`components = 3`):**
   - Enter `[0, 3)` -> leaf `[0, 1)`: `?` -> prints **`3`**.
   - Enter `[1, 3)`: `unite(0, 1)` -> `components = 2`. Leaf `[2, 3)`: `?` -> prints **`2`**. Exit `[1, 3)`: rollback `(0, 1)` -> `components = 3`.
   - Enter `[3, 7)`: `unite(1, 2)` -> `components = 2`.
     - Enter `[3, 5)`: `unite(0, 1)` -> `components = 1`. Leaf `[4, 5)`: `?` -> prints **`1`**. Exit `[3, 5)`: rollback `(0, 1)` -> `components = 2`.
     - Enter `[5, 7)` -> leaf `[6, 7)`: `?` -> prints **`2`**.
   - Exit `[3, 7)`: rollback `(1, 2)` -> `components = 3`.

Output: `3`, `2`, `1`, `2`.

---

## C++20 Implementation

This clean C++20 implementation combines a `RollbackDSU` (union-by-size, zero path compression) with a Time Segment Tree, safely handling parallel edge insertions and `q == 0`.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct RollbackDSU {
    vector<int> parent, sz;
    vector<pair<int, int>> history; // (child, parent)
    int components;

    RollbackDSU(int n) : parent(n), sz(n, 1), components(n) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) const {
        // NO path compression: height <= floor(log2(n)) via union-by-size
        while (parent[x] != x) x = parent[x];
        return x;
    }

    bool unite(int u, int v) {
        int a = find(u), b = find(v);
        if (a == b) return false;
        if (sz[a] > sz[b]) swap(a, b);
        parent[a] = b;
        sz[b] += sz[a];
        history.push_back({a, b});
        --components;
        return true;
    }

    size_t snapshot() const { return history.size(); }

    void rollback(size_t snap) {
        while (history.size() > snap) {
            auto [a, b] = history.back();
            history.pop_back();
            parent[a] = a;
            sz[b] -= sz[a];
            ++components;
        }
    }
};

struct TimeSegTree {
    int q;
    vector<vector<pair<int, int>>> tree;
    vector<bool> asked;

    TimeSegTree(int q) : q(q), tree(4 * max(1, q)), asked(q, false) {}

    void addInterval(int node, int l, int r, int ql, int qr, pair<int, int> edge) {
        if (qr <= l || r <= ql) return;
        if (ql <= l && r <= qr) {
            tree[node].push_back(edge);
            return;
        }
        int mid = (l + r) / 2;
        addInterval(2 * node, l, mid, ql, qr, edge);
        addInterval(2 * node + 1, mid, r, ql, qr, edge);
    }

    void addEdge(int ql, int qr, pair<int, int> edge) {
        if (ql < qr) addInterval(1, 0, q, ql, qr, edge);
    }

    void solve(int node, int l, int r, RollbackDSU& dsu, vector<int>& out) const {
        size_t snap = dsu.snapshot();
        for (auto [u, v] : tree[node]) dsu.unite(u, v);
        if (r - l == 1) {
            if (asked[l]) out.push_back(dsu.components);
        } else {
            int mid = (l + r) / 2;
            solve(2 * node, l, mid, dsu, out);
            solve(2 * node + 1, mid, r, dsu, out);
        }
        dsu.rollback(snap);
    }
};

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    if (q == 0) return 0;

    TimeSegTree seg(q);
    map<pair<int, int>, vector<int>> active; // Stack of start times per edge

    for (int t = 0; t < q; t++) {
        char type;
        cin >> type;
        if (type == '?') {
            seg.asked[t] = true;
            continue;
        }
        int u, v;
        cin >> u >> v;
        --u;
        --v;
        if (u > v) swap(u, v);
        pair<int, int> edge = {u, v};
        if (type == '+') {
            active[edge].push_back(t);
        } else {
            int start = active[edge].back();
            active[edge].pop_back();
            seg.addEdge(start, t, edge);
        }
    }
    for (const auto& [edge, starts] : active) {
        for (int start : starts) seg.addEdge(start, q, edge);
    }

    RollbackDSU dsu(n);
    vector<int> out;
    seg.solve(1, 0, q, dsu, out);
    for (int ans : out) cout << ans << '\n';
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Using path compression in `RollbackDSU::find` | Breaks worst-case complexity under repeated rollbacks and corrupts parent history | Keep `find` completely read-only (`const`), relying solely on union-by-size |
| Forgetting to flush surviving edges in `active` after the input loop | Edges that are never deleted are omitted from `[start, q)` | Loop over all remaining entries in `active` and insert `[start, q)` |
| Using `map<pair<int,int>, int>` when duplicate edges can be added simultaneously | Second `+ u v` overwrites the start time of the first copy | Store a `vector<int>` stack of open start times per canonical `{min(u, v), max(u, v)}` |
| Pushing onto `history` even when `a == b` | Decrements `components` on redundant cycle edges | Return `false` immediately when `a == b` |
| Sizing segment tree `tree(4 * q)` when `q == 0` | Out-of-bounds access on `tree[1]` | Guard `if (q == 0) return 0;` and allocate `4 * max(1, q)` |

| Variant | Time Complexity | Space Complexity |
|---|---|---|
| Deletion-Only Offline (Time Reversal + DSU) | $O((Q + M) \alpha(N))$ | $O(N + M + Q)$ |
| Full Offline Dynamic Connectivity (Time SegTree + Rollback DSU) | $O((Q + M) \log Q \log N)$ | $O((Q + M) \log Q + N)$ |
| Dynamic Bipartiteness (Time SegTree + Parity Rollback DSU) | $O((Q + M) \log Q \log N)$ | $O((Q + M) \log Q + N)$ |
