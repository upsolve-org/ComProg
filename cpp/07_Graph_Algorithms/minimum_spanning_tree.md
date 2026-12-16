# Minimum Spanning Trees and Kruskal Reconstruction Trees

Given a connected, undirected, weighted graph $G = (V, E)$, a **Minimum Spanning Tree (MST)** selects $V - 1$ edges connecting all $V$ vertices with minimum total weight. Unlike Dijkstra, MST algorithms handle **zero and negative edge weights** automatically because only the *relative ordering* of weights matters.

---

## Algorithm Choice Guide

| Algorithm | Time Complexity | Core Structure | Best Used When |
|---|---|---|---|
| **Kruskal** | $O(E \log E)$ | `sort` + DSU | Default for sparse graphs ($E \le 5 \times 10^5$); naturally handles forests and builds the Kruskal Reconstruction Tree |
| **Prim (Dense)** | $O(V^2)$ | `minEdge[V]` + `inMst[V]` | Complete or dense graphs ($V \le 5000, E = \Theta(V^2)$) such as Euclidean MSTs without storing $O(V^2)$ edges |
| **Prim (Sparse)** | $O((V + E) \log V)$ | `priority_queue` | Graph already in adjacency-list form where edge extraction is inconvenient |

---

## Formal Proofs and Structural Properties

### 1. The Cut Property

A **cut** $(S, V \setminus S)$ partitions $V$ into two non-empty subsets. An edge **crosses** the cut if its endpoints belong to opposite sides.

**Theorem (Cut Property).** Let $e = (u, v)$ be a minimum-weight edge crossing a cut $(S, V \setminus S)$. Then some MST contains $e$ (and if $e$ is strictly lighter than every other crossing edge, *every* MST contains $e$).

**Proof (Exchange Argument).** Let $T$ be any MST not containing $e$. Adding $e$ to $T$ closes a unique cycle $C$. Since $e$ crosses $(S, V \setminus S)$, the path between $u$ and $v$ in $T$ must also cross the cut at some edge $f \ne e$, with $w(e) \le w(f)$. Replacing $f$ with $e$ produces a spanning tree $T' = (T \setminus \{f\}) \cup \{e\}$ of total weight $w(T) - w(f) + w(e) \le w(T)$. Hence $T'$ is also an MST (and if $w(e) < w(f)$, this contradicts $T$ being optimal). $\square$

- **Kruskal's correctness:** When Kruskal picks the lightest remaining edge $e = (u, v)$ connecting two different DSU components, $e$ is a minimum-weight edge crossing $(C_u, V \setminus C_u)$, so taking $e$ is always safe.
- **Prim's correctness:** Prim grows a set $S$ and always adds the lightest edge crossing $(S, V \setminus S)$.

### 2. The Cycle Property

**Theorem (Cycle Property).** If $e$ is the strictly heaviest edge on some cycle $C$ in $G$, then $e$ belongs to **no** MST.

**Proof.** If $e \in T$ for an MST $T$, removing $e$ splits $T$ into components $(A, B)$. The path $C \setminus \{e\}$ must cross $(A, B)$ via some edge $f$ with $w(f) < w(e)$, yielding a strictly lighter spanning tree $(T \setminus \{e\}) \cup \{f\}$ — contradiction. $\square$

### 3. Bottleneck Paths and the Kruskal Reconstruction Tree (KRT)

**Theorem (Minimax Path Property).** For every pair $(u, v)$, the unique path between $u$ and $v$ in any MST minimizes the **maximum edge weight** over all paths between $u$ and $v$ in $G$.

*Proof sketch:* If another path $P$ used only edges strictly lighter than the heaviest edge $e^*$ on the MST path, removing $e^*$ splits the MST into $(A, B)$, and $P$ must cross $(A, B)$ with an edge lighter than $e^*$, contradicting the Cut Property.

**Kruskal Reconstruction Tree (KRT):**
1. Initialize $V$ leaf nodes `0 .. V - 1`.
2. Sort edges by weight ascending. Whenever `(u, v, w)` connects two distinct DSU roots `ru` and `rv`:
   - Allocate a new internal node `p` (`V, V + 1, ...`) with `val[p] = w`.
   - Set `children[p] = {ru, rv}`.
   - Set `dsuParent[ru] = dsuParent[rv] = p` (so `p` is the new component root).
3. **Why KRT is an Olympiad superpower:**
   - It is a binary tree of $\le 2V - 1$ nodes where node weights are **monotonically non-decreasing** toward the root.
   - The minimax (bottleneck) edge weight between $u$ and $v$ is `val[LCA(u, v)]`.
   - All vertices reachable from $u$ using edges of weight $\le W$ are **exactly the leaves in the subtree** of the highest ancestor of $u$ with `val[anc] <= W`, found in $O(\log V)$ with binary lifting!

---

## Worked Step-by-Step Dry Run

Consider 5 vertices (`0..4`) with 7 sorted undirected edges:
`(0,1,1)`, `(2,3,2)`, `(1,2,3)`, `(0,2,4)`, `(3,4,5)`, `(1,4,6)`, `(0,4,9)`.

Execute Kruskal + KRT (`nextNode = 5`):
1. `(0, 1, w=1)`: `find(0) != find(1)` -> take (`total = 1`), create node `5` (`val[5] = 1`, children `{0, 1}`).
2. `(2, 3, w=2)`: `find(2) != find(3)` -> take (`total = 3`), create node `6` (`val[6] = 2`, children `{2, 3}`).
3. `(1, 2, w=3)`: `find(1)=5 != find(2)=6` -> take (`total = 6`), create node `7` (`val[7] = 3`, children `{5, 6}`).
4. `(0, 2, w=4)`: `find(0)=7 == find(2)=7` -> skip (heaviest edge on cycle `0-1-2-0`).
5. `(3, 4, w=5)`: `find(3)=7 != find(4)=4` -> take (`total = 11`), create node `8` (`val[8] = 5`, children `{7, 4}`).
6. `taken == 4 == n - 1`: done! MST weight = `11`.

On the resulting KRT, `LCA(0, 3) = 7` gives bottleneck `val[7] = 3`, and climbing from `0` while `val <= 3` lands on node `7`, whose leaf subtree is `{0, 1, 2, 3}`.

---

## C++20 Implementation

This program implements Kruskal's MST with DSU, the Kruskal Reconstruction Tree builder, and dense $O(V^2)$ Prim's algorithm.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long INF = 4e18;

struct Edge {
    int u, v;
    long long w;
};

struct DSU {
    vector<int> parent, sz;
    DSU(int n) : parent(n), sz(n, 1) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }
    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a;
        sz[a] += sz[b];
        return true;
    }
};

pair<bool, long long> kruskalMst(int n, vector<Edge> edges) {
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.w < b.w; });
    DSU dsu(n);
    long long total = 0;
    int taken = 0;
    for (const auto& e : edges) {
        if (dsu.unite(e.u, e.v)) {
            total += e.w;
            if (++taken == n - 1) break;
        }
    }
    return {taken == n - 1, total};
}

struct KRT {
    int nodeCount;
    vector<long long> val;
    vector<array<int, 2>> child;
    vector<int> dsuParent;

    int find(int x) { return dsuParent[x] == x ? x : dsuParent[x] = find(dsuParent[x]); }

    KRT(int n, vector<Edge> edges) : nodeCount(n), val(2 * n, 0), child(2 * n, {-1, -1}), dsuParent(2 * n) {
        iota(dsuParent.begin(), dsuParent.end(), 0);
        sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.w < b.w; });
        for (const auto& e : edges) {
            int ru = find(e.u), rv = find(e.v);
            if (ru == rv) continue;
            int p = nodeCount++;
            val[p] = e.w;
            child[p] = {ru, rv};
            dsuParent[ru] = dsuParent[rv] = p;
        }
    }
};

pair<bool, long long> primDense(int n, const vector<vector<long long>>& w) {
    vector<bool> inMst(n, false);
    vector<long long> minEdge(n, INF);
    minEdge[0] = 0;
    long long total = 0;

    for (int step = 0; step < n; step++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!inMst[i] && (u == -1 || minEdge[i] < minEdge[u])) u = i;
        }
        if (u == -1 || minEdge[u] == INF) return {false, 0};
        inMst[u] = true;
        total += minEdge[u];
        for (int v = 0; v < n; v++) {
            if (!inMst[v] && w[u][v] < minEdge[v]) minEdge[v] = w[u][v];
        }
    }
    return {true, total};
}

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<Edge> edges(m);
    for (auto& e : edges) {
        cin >> e.u >> e.v >> e.w;
        --e.u;
        --e.v;
    }

    auto [ok, total] = kruskalMst(n, edges);
    if (!ok) cout << "IMPOSSIBLE\n";
    else cout << total << '\n';
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Not checking `taken == n - 1` | Reports a partial spanning forest sum as a valid MST on disconnected graphs | Check `taken == n - 1` (works even for `n == 1`, where `taken == 0`) |
| Using `int` for `total` | Sum of $2 \times 10^5$ edges of weight $10^9$ reaches $2 \times 10^{14}$ | Always store MST totals and edge weights in `long long` |
| Running Kruskal on dense graphs ($V = 5000, E = 1.25 \times 10^7$) | Allocating and sorting $O(V^2)$ edges exceeds memory/time limits | Switch to dense $O(V^2)$ Prim computing weights on demand |
| Using union-by-size when building a KRT | Makes an old leaf or internal node the root instead of the newly created node `p` | Always set `dsuParent[ru] = dsuParent[rv] = p` (path compression alone is still $O(\log V)$) |
| Assuming unique MST when equal-weight edges exist | Multiple MSTs can share the same weight with different edge sets | Handle equal-weight batches carefully if testing whether an edge is mandatory/possible |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Kruskal + DSU | $O(E \log E + E \alpha(V))$ | $O(V + E)$ |
| Prim (Dense Array) | $O(V^2)$ | $O(V)$ (with implicit edge weights) |
| Prim (Binary Heap) | $O((V + E) \log V)$ | $O(V + E)$ |
| Kruskal Reconstruction Tree Build | $O(E \log E)$ | $O(V)$ nodes |
