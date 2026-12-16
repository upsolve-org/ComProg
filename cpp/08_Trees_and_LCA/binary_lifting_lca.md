# Binary Lifting and Lowest Common Ancestor (LCA)

The **Lowest Common Ancestor** $\text{LCA}(u, v)$ of vertices $u$ and $v$ in a rooted tree is their deepest common ancestor. **Binary lifting** precomputes power-of-2 ancestor jumps in $O(N \log N)$, answering $k$-th ancestor, LCA, tree distance, and static path aggregates (such as maximum edge weight on a path) in $O(\log N)$ per query.

---

## 1. The Power-of-2 Recurrence

Define $\text{up}[k][u]$ as the $2^k$-th ancestor of vertex $u$ (or `-1` if $u$ has fewer than $2^k$ ancestors). Once BFS/DFS fills parents `up[0][u]` (with `up[0][root] = -1`), fill levels $k = 1, \dots, \text{LOG} - 1$ using:

$$\text{up}[k][u] = \begin{cases} \text{up}[k - 1]\bigl[\text{up}[k - 1][u]\bigr] & \text{if } \text{up}[k - 1][u] \ne -1 \\ -1 & \text{otherwise} \end{cases}$$

Choose `LOG = max(1, (int)bit_width((unsigned)n))` from C++20 `<bit>` so $2^{\text{LOG}} > N$. Putting `k` as the outer dimension `vector<vector<int>> up(LOG, vector<int>(n, -1))` keeps each level contiguous in memory, dramatically improving cache locality over `up[u][k]`.

---

## 2. Core Queries in $O(\log N)$

### $k$-th Ancestor
Iterate over the set bits of $k$ (or loop `b = 0; k > 0 && u != -1; k >>= 1, b++`): whenever `k & 1`, jump `u = up[b][u]`. Returns `-1` cleanly if $k > \text{depth}[u]$.

### LCA Query
1. If `depth[u] < depth[v]`, swap `u` and `v`.
2. Lift `u` upward by `diff = depth[u] - depth[v]` so both vertices sit at equal depth.
3. If `u == v`, return `u`.
4. Loop `k` downward from `LOG - 1` to `0`: if `up[k][u] != up[k][v]`, simultaneously set `u = up[k][u]` and `v = up[k][v]`.
5. Return `up[0][u]`.

Step 4 is binary search on the monotone predicate "do the $d$-th ancestors of $u$ and $v$ differ?". Jumping only when they differ lands $u$ and $v$ on the exact children of $\text{LCA}(u, v)$ below it.

### Path Distance and Path Aggregates
- **Distance:** Precompute `dist[u]` (root-to-$u$ sum of edge weights). Then:
  $$\text{distance}(u, v) = \text{dist}[u] + \text{dist}[v] - 2 \cdot \text{dist}[\text{LCA}(u, v)]$$
- **Maximum edge weight on path $u \to v$:** Maintain a parallel table `mx[k][u]` storing the maximum edge weight across the $2^k$ edges above $u$:
  $$\text{mx}[k][u] = \max\bigl(\text{mx}[k - 1][u],\ \text{mx}[k - 1][\text{up}[k - 1][u]]\bigr)$$
  Combine `mx[k][u]` (and `mx[k][v]`) on every jump taken during the LCA query, plus `mx[0][u]` and `mx[0][v]` on the final single step. The exact same pattern works for `min`, `gcd`, XOR, or matrix multiplication.

---

## 3. Tree Difference Arrays (Offline Path Updates)

To add $+w$ to every vertex or edge on $Q$ paths $(u_i, v_i)$ and print all final values:

Let $l = \text{LCA}(u, v)$:
- **Vertex paths ($u \dots v$ inclusive):**
  - `diff[u] += w; diff[v] += w; diff[l] -= w;`
  - `if (up[0][l] != -1) diff[up[0][l]] -= w;`
- **Edge paths (each edge stored at its child endpoint):**
  - `diff[u] += w; diff[v] += w; diff[l] -= 2 * w;`

After processing all $Q$ updates, sweep `order` (the BFS topological order) in reverse:
```cpp
for (int i = n - 1; i >= 1; i--) {
    int u = order[i];
    diff[up[0][u]] += diff[u];
}
```
Each vertex's final `diff[u]` equals the exact total added across all paths containing it, in $O(N + Q \log N)$ total time.

---

## 4. Comparison: Binary Lifting vs. $O(1)$ Euler-Tour RMQ LCA

Recording every vertex upon entry AND upon returning from each child produces an Euler tour of length $M = 2N - 1$ with `first[u]` marking the first index of `u`. Then $\text{LCA}(u, v)$ is simply the minimum-depth vertex in `euler[first[u] .. first[v]]`. A Sparse Table over `euler` answers pure LCA queries in **$O(1)$** time!

| Criterion | Binary Lifting | Euler-Tour + Sparse Table RMQ |
|---|---|---|
| Build Time | $O(N \log N)$ | $O(N \log N)$ |
| Query Time | $O(\log N)$ | $O(1)$ |
| Memory at $N = 2 \times 10^5$ | $\approx 14$ MB (`up` only) | $\approx 30$ MB ($2N \log(2N)$) |
| $k$-th Ancestor & Path Max/Min | Supported natively | Not supported |
| When to Prefer | Default choice; aggregates & $k$-th ancestor | $Q \ge 10^6$ pure LCA queries (e.g., virtual trees) |

---

## 5. Worked Dry Run

Weighted tree rooted at `0` (1-indexed input `1..6`), edges `(1,2,4), (1,3,7), (2,4,5), (2,5,2), (4,6,9)`:
- 0-indexed: `(0,1,4), (0,2,7), (1,3,5), (1,4,2), (3,5,9)`.
- `depth = [0, 1, 1, 2, 2, 3]`, `dist = [0, 4, 7, 9, 6, 18]`.
- Level 0: `up[0] = [-1, 0, 0, 1, 1, 3]`, `mx[0] = [0, 4, 7, 5, 2, 9]`.
- Level 1 ($2^1 = 2$): `up[1][5] = up[0][3] = 1`, `mx[1][5] = max(9, 5) = 9`; `up[1][3] = 0`, `mx[1][3] = 5`; `up[1][4] = 0`, `mx[1][4] = 4`.

Query `(u=5, v=4)` (vertices 6 and 5 in 1-based input):
1. `diff = depth[5] - depth[4] = 1`. Jump `bit = 0`: `ans = max(0, mx[0][5]) = 9`, `u = up[0][5] = 3`.
2. `u = 3 != v = 4`. For `k = 1`: `up[1][3] == up[1][4] == 0` (skip). For `k = 0`: `up[0][3] == up[0][4] == 1` (skip).
3. Final step: `ans = max({9, mx[0][3], mx[0][4]}) = 9`, `lca = up[0][3] = 1` (vertex 2).
4. Weighted distance: `dist[5] + dist[4] - 2 * dist[1] = 18 + 6 - 2 * 4 = 16`.

---

## 6. Clean C++20 Implementation

Iterative BFS construction, answering LCA, weighted path distance, maximum edge weight on a path, $k$-th ancestor, and providing the tree difference array helper.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct BinaryLifting {
    int n, LOG;
    vector<int> depth, order;
    vector<long long> dist;
    vector<vector<int>> up;
    vector<vector<long long>> mx;

    BinaryLifting(int n, const vector<vector<pair<int, long long>>>& adj, int root = 0)
        : n(n), LOG(max(1, (int)bit_width((unsigned)n))),
          depth(n, 0), dist(n, 0),
          up(LOG, vector<int>(n, -1)),
          mx(LOG, vector<long long>(n, 0)) {
        order.reserve(n);
        order.push_back(root);
        for (int i = 0; i < (int)order.size(); i++) {
            int u = order[i];
            for (auto [v, w] : adj[u]) {
                if (v == up[0][u]) continue;
                up[0][v] = u;
                mx[0][v] = w;
                depth[v] = depth[u] + 1;
                dist[v] = dist[u] + w;
                order.push_back(v);
            }
        }
        for (int k = 1; k < LOG; k++) {
            for (int u = 0; u < n; u++) {
                int mid = up[k - 1][u];
                if (mid != -1) {
                    up[k][u] = up[k - 1][mid];
                    mx[k][u] = max(mx[k - 1][u], mx[k - 1][mid]);
                }
            }
        }
    }

    int kthAncestor(int u, int k) const {
        for (int b = 0; k > 0 && u != -1; k >>= 1, b++) {
            if (k & 1) u = up[b][u];
        }
        return u;
    }

    pair<int, long long> lcaAndMaxEdge(int u, int v) const {
        if (depth[u] < depth[v]) swap(u, v);
        long long best = 0;
        int diff = depth[u] - depth[v];
        for (int b = 0; diff > 0; diff >>= 1, b++) {
            if (diff & 1) {
                best = max(best, mx[b][u]);
                u = up[b][u];
            }
        }
        if (u == v) return {u, best};
        for (int k = LOG - 1; k >= 0; k--) {
            if (up[k][u] != up[k][v]) {
                best = max({best, mx[k][u], mx[k][v]});
                u = up[k][u];
                v = up[k][v];
            }
        }
        best = max({best, mx[0][u], mx[0][v]});
        return {up[0][u], best};
    }

    long long distance(int u, int v) const {
        auto [l, _] = lcaAndMaxEdge(u, v);
        return dist[u] + dist[v] - 2 * dist[l];
    }

    vector<long long> applyVertexPathAdds(const vector<tuple<int, int, long long>>& updates) const {
        vector<long long> diff(n, 0);
        for (auto [u, v, w] : updates) {
            auto [l, _] = lcaAndMaxEdge(u, v);
            diff[u] += w;
            diff[v] += w;
            diff[l] -= w;
            if (up[0][l] != -1) diff[up[0][l]] -= w;
        }
        for (int i = n - 1; i >= 1; i--) {
            int u = order[i];
            diff[up[0][u]] += diff[u];
        }
        return diff;
    }
};

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u - 1].push_back({v - 1, w});
        adj[v - 1].push_back({u - 1, w});
    }

    BinaryLifting tree(n, adj, 0);
    while (q--) {
        int u, v;
        cin >> u >> v;
        --u;
        --v;
        auto [l, maxEdge] = tree.lcaAndMaxEdge(u, v);
        cout << l + 1 << ' ' << tree.distance(u, v) << ' ' << maxEdge << '\n';
    }
}
```

Example input:

```text
6 2
1 2 4
1 3 7
2 4 5
2 5 2
4 6 9
6 5
6 3
```

Example output:

```text
2 16 9
1 25 9
```

---

## 7. Common Pitfalls and Edge Cases

- **Indexing `up[k - 1][-1]`:** Always guard `if (mid != -1)` before reading `up[k - 1][mid]`, otherwise C++ hits out-of-bounds undefined behavior!
- **Too-small `LOG`:** For $N = 2 \times 10^5$, $2^{17} = 131072 < N$, so `LOG = 18` is required. Computing `max(1, (int)bit_width((unsigned)n))` avoids off-by-one guesses (note `bit_width(1u) = 1`, `bit_width(200000u) = 18`).
- **Negative edge weights in `mx`:** If edge weights can be negative, initialize `best = LLONG_MIN` instead of `0` (and handle `u == v` separately as having no edges).
- **Looping `k` upward instead of downward:** Simultaneous LCA lifting MUST loop `k = LOG - 1` down to `0`.
- **Self-loop root vs. `-1` root:** If you set `up[0][root] = root` (self-loop), LCA still works cleanly, but `kthAncestor(u, k)` will clamp at `root` instead of signaling "no such ancestor". Use `-1` whenever $k$-th ancestor queries can overshoot the root.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Build `up` (and `mx`) table | $O(N \log N)$ | $O(N \log N)$ |
| $k$-th Ancestor Query | $O(\log N)$ | $O(1)$ |
| LCA / Distance / Static Path Aggregate | $O(\log N)$ | $O(1)$ |
| Offline Tree Difference Array ($Q$ paths) | $O(N + Q \log N)$ | $O(N)$ |
| Euler-Tour + Sparse Table RMQ LCA (alternative) | $O(N \log N)$ build, $O(1)$ query | $O(N \log N)$ |
