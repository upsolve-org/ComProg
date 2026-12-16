# Tree Basics and Euler Tour

A tree on $N$ vertices has $N - 1$ edges and a unique simple path between any two vertices. Rooting the tree at vertex $0$ induces a parent-child hierarchy where every vertex $u$ owns a **subtree** $\text{sub}(u)$. The **Euler tour** flattens this hierarchy into a 1D array so that every subtree corresponds to a single contiguous interval `[tin[u], tout[u]]`.

---

## 1. Subtree Flattening via Euler Tour

In a preorder DFS with a 0-based `timer`, assign `tin[u] = timer++` on entry and `tout[u] = timer - 1` after leaving all children of $u$. Because `timer` advances once per vertex, all $N$ vertices occupy distinct slots in `[0, N - 1]`:

- Vertex $v$ lies in $\text{sub}(u)$ if and only if:
  $$\text{tin}[u] \le \text{tin}[v] \le \text{tout}[u]$$
- Subtree size is $\text{sz}[u] = \text{tout}[u] - \text{tin}[u] + 1$.
- **Ancestor check in $O(1)$:** `tin[u] <= tin[v] && tin[v] <= tout[u]`.

Placing `val[u]` at `flat[tin[u]]` reduces tree operations to standard 1D Fenwick / Segment Tree queries:

- **Point update at $u$ + subtree sum at $u$:** Update `tin[u]`, query `[tin[u], tout[u]]` in $O(\log N)$.
- **Subtree add $+x$ + point query at $u$:** Add $+x$ at `tin[u]`, add $-x$ at `tout[u] + 1`, and query prefix sum at `tin[u]`.
- **Root-to-$v$ path sum with point updates:** Place $+val[u]$ at `tin[u]` and $-val[u]$ at `tout[u] + 1` in a Fenwick tree of size $N + 1$. Any vertex $w$ outside the root-to-$v$ path either has `tin[w] > tin[v]` (uncounted) or `tout[w] < tin[v]` (contributes $+val[w] - val[w] = 0$), leaving the exact sum along the root-to-$v$ path!

---

## 2. Iterative DFS Avoiding Stack Overflow on $N = 2 \times 10^5$

On Windows or judges with an 8 MB call-stack cap, recursive DFS on a path graph $1 - 2 - \dots - 200000$ can overflow the stack and crash with a runtime error (`SIGSEGV`). Using an explicit `vector<int> st` with bitwise-complement exit markers (`~u < 0`) is just as short, avoids stack overflow completely, and has lower constant overhead:

- Pop `u`. If `u >= 0`: assign `tin[u] = timer++`, push `~u`, then push every neighbor `v != parent[u]` (iterating in reverse if you want ascending visit order).
- If `u < 0`: decode `int node = ~u`, set `tout[node] = timer - 1`, and compute `sz[node] = tout[node] - tin[node] + 1`.

---

## 3. Tree Diameter and the 2-BFS Proof

The **diameter** is the maximum distance between any two vertices in the tree. For non-negative edge weights, two BFS passes find it in $O(N)$:

1. Run BFS from an arbitrary vertex $s$; let $x$ be a farthest vertex from $s$.
2. Run BFS from $x$; let $y$ be a farthest vertex from $x$.
3. The path $x \to y$ is a diameter.

**Proof:** Let $(u, v)$ be any true diameter, and suppose $x$ is not an endpoint of any diameter.
- **If paths $P(s, x)$ and $P(u, v)$ intersect:** Let $w$ be the vertex on $P(u, v)$ closest to $s$. Since $x$ maximizes distance from $s$, $d(s, x) \ge d(s, u)$ and $d(s, x) \ge d(s, v)$, so $d(w, x) \ge \max(d(w, u), d(w, v))$. Choosing the endpoint (say $v$) whose path from $w$ does not share edges with $P(w, x)$ gives:
  $$d(x, v) = d(x, w) + d(w, v) \ge d(u, w) + d(w, v) = d(u, v)$$
  so $(x, v)$ is a diameter — contradiction.
- **If $P(s, x)$ and $P(u, v)$ are vertex-disjoint:** Let $a \in P(s, x)$ and $b \in P(u, v)$ be the unique endpoints of the connecting bridge path ($d(a, b) > 0$). Maximality of $d(s, x)$ forces $d(a, x) \ge d(a, b) + \max(d(b, u), d(b, v))$, hence:
  $$d(x, v) = d(x, a) + d(a, b) + d(b, v) > d(b, u) + d(b, v) = d(u, v)$$
  contradicting $(u, v)$ being a diameter.

Thus $x$ is guaranteed to be a diameter endpoint, and the second BFS from $x$ achieves the true diameter.

---

## 4. Tree Centers vs. Tree Centroids

- **Center(s):** Vertices minimizing maximum distance $\max_v d(c, v)$. Every tree has **1 center** (even diameter $D$) or **2 adjacent centers** (odd diameter $D$), located at the midpoint(s) of every diameter.
- **Centroid(s):** Vertices whose removal leaves every remaining connected component of size $\le \lfloor N / 2 \rfloor$. Every tree has **1 or 2 adjacent centroids**, found in $O(N)$ directly from `sz[u]`: check that `n - sz[u] <= n / 2` and `sz[v] <= n / 2` for every child `v` of `u`. Centroids minimize $\sum_v d(c, v)$.

---

## 5. Worked Dry Run

Tree on 6 vertices rooted at 0 (1-indexed input `1..6`) with edges `(1,2), (1,3), (2,4), (2,5), (3,6)` and values `[5, 3, 2, 4, 1, 6]`:

| Vertex (1-based) | `tin` | `tout` | `sz` | Subtree Interval |
|---|---|---|---|---|
| 1 | 0 | 5 | 6 | `[0, 5]` (all nodes) |
| 2 | 1 | 3 | 3 | `[1, 3]` (`{2, 4, 5}`) |
| 4 | 2 | 2 | 1 | `[2, 2]` (`{4}`) |
| 5 | 3 | 3 | 1 | `[3, 3]` (`{5}`) |
| 3 | 4 | 5 | 2 | `[4, 5]` (`{3, 6}`) |
| 6 | 5 | 5 | 1 | `[5, 5]` (`{6}`) |

Flattened values by `tin`: `[5, 3, 4, 1, 2, 6]`.
- Subtree sum of vertex 2 = sum over `[1, 3]` = `3 + 4 + 1 = 8`.
- Update vertex 4 from `4` to `10` -> add `+6` at Fenwick index `tin[3] = 2`.
- New subtree sum of vertex 2 = `14`.

---

## 6. Clean C++20 Implementation

Complete program implementing iterative Euler tour, Fenwick subtree queries, 2-BFS diameter/centers, and centroid finding. Handles:
- `1 u x`: set vertex $u$'s value to $x$.
- `2 u`: output the sum of values in vertex $u$'s subtree.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {
        for (int i = idx + 1; i <= n; i += i & -i) bit[i] += delta;
    }

    long long prefixSum(int idx) const {
        long long s = 0;
        for (int i = idx + 1; i > 0; i -= i & -i) s += bit[i];
        return s;
    }

    long long rangeSum(int l, int r) const {
        return prefixSum(r) - (l > 0 ? prefixSum(l - 1) : 0);
    }
};

struct DiameterInfo {
    int length;
    int endA, endB;
    vector<int> centers;
};

DiameterInfo computeDiameterAndCenters(int n, const vector<vector<int>>& adj) {
    auto bfs = [&](int start) {
        vector<int> dist(n, -1), par(n, -1);
        queue<int> q;
        dist[start] = 0;
        q.push(start);
        int far = start;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            far = u;
            for (int v : adj[u]) {
                if (dist[v] == -1) {
                    dist[v] = dist[u] + 1;
                    par[v] = u;
                    q.push(v);
                }
            }
        }
        return tuple{far, dist, par};
    };

    auto [x, d1, p1] = bfs(0);
    auto [y, dist, par] = bfs(x);
    vector<int> path;
    for (int cur = y; cur != -1; cur = par[cur]) path.push_back(cur);
    int m = (int)path.size();
    vector<int> centers;
    if (m % 2 == 1) centers.push_back(path[m / 2]);
    else centers = {path[m / 2 - 1], path[m / 2]};
    return {dist[y], x, y, centers};
}

vector<int> findCentroids(int n, const vector<vector<int>>& adj,
                          const vector<int>& parent, const vector<int>& sz) {
    vector<int> centroids;
    for (int u = 0; u < n; u++) {
        int maxComp = n - sz[u];
        for (int v : adj[u]) {
            if (v != parent[u]) maxComp = max(maxComp, sz[v]);
        }
        if (maxComp <= n / 2) centroids.push_back(u);
    }
    return centroids;
}

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> val(n);
    for (auto& x : val) cin >> x;

    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u - 1].push_back(v - 1);
        adj[v - 1].push_back(u - 1);
    }

    // Iterative Euler Tour (safe for N = 2e5 chain trees)
    vector<int> parent(n, -1), depth(n, 0), tin(n), tout(n), sz(n);
    vector<int> st = {0};
    int timer = 0;
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        if (u >= 0) {
            tin[u] = timer++;
            st.push_back(~u);
            for (int i = (int)adj[u].size() - 1; i >= 0; i--) {
                int v = adj[u][i];
                if (v != parent[u]) {
                    parent[v] = u;
                    depth[v] = depth[u] + 1;
                    st.push_back(v);
                }
            }
        } else {
            int node = ~u;
            tout[node] = timer - 1;
            sz[node] = tout[node] - tin[node] + 1;
        }
    }

    Fenwick fw(n);
    for (int u = 0; u < n; u++) fw.add(tin[u], val[u]);

    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int u;
            long long x;
            cin >> u >> x;
            --u;
            fw.add(tin[u], x - val[u]);
            val[u] = x;
        } else {
            int u;
            cin >> u;
            --u;
            cout << fw.rangeSum(tin[u], tout[u]) << '\n';
        }
    }
}
```

Example input:

```text
6 3
5 3 2 4 1 6
1 2
1 3
2 4
2 5
3 6
2 2
1 4 10
2 2
```

Example output:

```text
8
14
```

---

## 7. Common Pitfalls and Edge Cases

- **BFS order is NOT a valid Euler tour:** A BFS visits nodes level-by-level, so a node's subtree is NOT contiguous in BFS order. Always use DFS (iterative stack or recursive) for `[tin[u], tout[u]]`.
- **32-bit overflow on subtree sums:** Even if each vertex value fits in `int` ($\le 10^9$), a subtree sum can reach $2 \times 10^{14}$. Use `long long` in the Fenwick tree.
- **Indexing by `u` instead of `tin[u]`:** All Fenwick / Segment Tree updates and queries operate in Euler-tour coordinates (`tin[u]`, `tout[u]`), never raw vertex IDs.
- **Stack overflow on deep chains:** Recursive DFS can crash at $N = 2 \times 10^5$ on judges with an 8 MB stack; iterative DFS with `~u` exit markers eliminates that risk completely.
- **Negative weights in 2-BFS diameter:** 2-BFS requires non-negative edge weights; with negative weights, use bottom-up Tree DP.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Iterative Euler Tour (`tin`, `tout`, `sz`, `depth`) | $O(N)$ | $O(N)$ |
| Ancestor test (`tin[u] <= tin[v] && tin[v] <= tout[u]`) | $O(1)$ | $O(1)$ |
| 2-BFS Diameter and Centers | $O(N)$ | $O(N)$ |
| Find All Centroids | $O(N)$ | $O(N)$ |
| Fenwick Point Update / Subtree Sum Query | $O(\log N)$ | $O(N)$ |
