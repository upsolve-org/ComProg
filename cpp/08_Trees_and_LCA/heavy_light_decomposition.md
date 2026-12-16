# Heavy-Light Decomposition (HLD)

A Segment Tree answers dynamic range queries and range updates on a 1D array in $O(\log N)$. **Heavy-Light Decomposition (HLD)** partitions any rooted tree into vertex-disjoint chains so that every simple path between two vertices breaks into at most $O(\log N)$ contiguous array segments, enabling dynamic path queries and updates in $O(\log^2 N)$.

---

## 1. Heavy Edges and the $\log_2 N$ Proof

Root the tree at vertex `0` and compute subtree sizes `sz[u]`. For each non-leaf vertex `u`:

- Pick one child `h` maximizing `sz[h]` and mark `(u, h)` as a **heavy edge** (`heavy[u] = h`).
- Mark all other edges `(u, c)` to remaining children as **light edges**.

Connecting consecutive heavy edges partitions the tree into disjoint **heavy chains**, each identified by its shallowest vertex `head[u]`.

**Theorem:** Any path from the root to any vertex $v$ crosses at most $\lfloor \log_2 N \rfloor$ light edges.

**Proof:** Let $(p, c)$ be a light edge from parent $p$ to child $c$. Because $p$ has a heavy child $h \ne c$ with $\text{sz}[h] \ge \text{sz}[c]$ and disjoint subtrees:

$$\text{sz}[p] \ge 1 + \text{sz}[h] + \text{sz}[c] > 2 \cdot \text{sz}[c] \implies \text{sz}[c] < \frac{\text{sz}[p]}{2}$$

Each light edge strictly more than halves the subtree size. Starting from $\text{sz}[\text{root}] = N$ and remaining $\ge 1$, a root-to-$v$ path can cross at most $\lfloor \log_2 N \rfloor$ light edges. Therefore, any path $u \to v$ decomposes into at most $2 \lfloor \log_2 N \rfloor + 1 = O(\log N)$ heavy-chain segments.

---

## 2. Heavy-Child-First Euler Numbering

During the second traversal that assigns flat positions `pos[u]`, **visit `heavy[u]` immediately after `u`, before any light children of `u`**.

This single rule yields two crucial properties simultaneously:

1. **Contiguous heavy chains:** Every heavy chain segment from `head[u]` down to `u` occupies the exact contiguous slice `[pos[head[u]], pos[u]]`.
2. **Contiguous subtrees:** Because the traversal is still a DFS preorder, the entire subtree of `u` occupies `[pos[u], pos[u] + sz[u] - 1]`.

Using an iterative stack for Pass 2 (push all light children first, then push `heavy[u]` last so LIFO pops `heavy[u]` first) avoids recursion depth limits on $N = 2 \times 10^5$ chains while preserving both properties!

---

## 3. Vertex Queries vs. Edge Queries

To aggregate along path $u \to v$:

1. While `head[u] != head[v]`:
   - If `depth[head[u]] < depth[head[v]]`, swap `u` and `v` so `u` is on the chain whose head sits deeper.
   - Query the Segment Tree on `[pos[head[u]], pos[u]]`.
   - Jump across the light edge above `u`'s chain: `u = parent[head[u]]`.
2. Now `u` and `v` lie on the same heavy chain. If `pos[u] > pos[v]`, swap `u` and `v`. Now `u` is $\text{LCA}(u, v)$!
   - **Vertex weights:** Query `[pos[u], pos[v]]`.
   - **Edge weights:** Store each edge $(p, c)$'s weight at its **child vertex** $c$. On the final chain, `u = LCA(u, v)` stores the edge going *above* the LCA, which is NOT on the path! Therefore, if `u != v`, query `[pos[u] + 1, pos[v]]` (skipping `pos[u]`).

---

## 4. Worked Dry Run

7-vertex tree rooted at `0` with edges `(0,1), (0,2), (1,3), (1,4), (3,5), (2,6)` and vertex values `[4, 7, 2, 9, 1, 6, 8]`:

1. Subtree sizes: `sz = [7, 4, 2, 2, 1, 1, 1]`.
   Heavy children: `heavy[0] = 1`, `heavy[1] = 3`, `heavy[3] = 5`, `heavy[2] = 6`.
2. Heavy-child-first positions `pos`:
   - `0 -> 1 -> 3 -> 5` (head `0`): `pos = 0, 1, 2, 3`
   - `4` (head `4`): `pos = 4`
   - `2 -> 6` (head `2`): `pos = 5, 6`
   - Flat values array: `[4, 7, 9, 6, 1, 2, 8]`.
   - Subtree of `1` = `[pos[1], pos[1] + sz[1] - 1] = [1, 4]` -> `{1, 3, 5, 4}`.
3. Query max vertex on path `5` to `6`:
   - `head[5] = 0 (depth 0)`, `head[6] = 2 (depth 1)`. Swap so `u = 6`, `v = 5`.
   - Query `[pos[2], pos[6]] = [5, 6]` -> `max(2, 8) = 8`. Jump `u = parent[2] = 0`.
   - Same chain (`head[0] == head[5] == 0`): `pos[0] = 0 <= pos[5] = 3`.
   - Vertex query `[0, 3]` -> `max(4, 7, 9, 6) = 9`. Overall answer: `9`.
   - (For edge weights, final step queries `[pos[0] + 1, pos[5]] = [1, 3]`.)

---

## 5. Clean C++20 Implementation (HLD + Iterative Segment Tree)

Fully iterative HLD supporting:
- `1 v x`: set vertex `v`'s value to `x`.
- `2 u v`: query maximum vertex value on path `u -> v`.
- `3 u`: query maximum vertex value in subtree of `u`.

Also includes `queryPathEdges(u, v)` and `lca(u, v)` methods ready for contest use.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct HLD {
    int n;
    vector<int> parent, depth, sz, heavy, head, pos;
    vector<long long> seg;

    HLD(int n, const vector<vector<int>>& adj, const vector<long long>& val, int root = 0)
        : n(n), parent(n, -1), depth(n, 0), sz(n, 1), heavy(n, -1),
          head(n, 0), pos(n, 0), seg(2 * n, LLONG_MIN) {
        // Pass 1: iterative BFS + reverse pass for sz and heavy child
        vector<int> order;
        order.reserve(n);
        order.push_back(root);
        for (int i = 0; i < (int)order.size(); i++) {
            int u = order[i];
            for (int v : adj[u]) {
                if (v == parent[u]) continue;
                parent[v] = u;
                depth[v] = depth[u] + 1;
                order.push_back(v);
            }
        }
        for (int i = n - 1; i >= 1; i--) {
            int u = order[i], p = parent[u];
            sz[p] += sz[u];
            if (heavy[p] == -1 || sz[u] > sz[heavy[p]]) heavy[p] = u;
        }

        // Pass 2: iterative heavy-child-first DFS (both chains and subtrees contiguous)
        int timer = 0;
        vector<pair<int, int>> st = {{root, root}};
        while (!st.empty()) {
            auto [u, h] = st.back();
            st.pop_back();
            head[u] = h;
            pos[u] = timer++;
            for (int v : adj[u]) {
                if (v != parent[u] && v != heavy[u]) st.push_back({v, v});
            }
            if (heavy[u] != -1) st.push_back({heavy[u], h});
        }

        // Build iterative Segment Tree over pos[0..n-1]
        for (int u = 0; u < n; u++) seg[n + pos[u]] = val[u];
        for (int i = n - 1; i >= 1; i--) seg[i] = max(seg[2 * i], seg[2 * i + 1]);
    }

    void updateVertex(int u, long long x) {
        int i = n + pos[u];
        seg[i] = x;
        for (i >>= 1; i > 0; i >>= 1) seg[i] = max(seg[2 * i], seg[2 * i + 1]);
    }

    long long rangeMax(int l, int r) const {
        long long res = LLONG_MIN;
        for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
            if (l & 1) res = max(res, seg[l++]);
            if (r & 1) res = max(res, seg[--r]);
        }
        return res;
    }

    long long queryPathVertices(int u, int v) const {
        long long res = LLONG_MIN;
        while (head[u] != head[v]) {
            if (depth[head[u]] < depth[head[v]]) swap(u, v);
            res = max(res, rangeMax(pos[head[u]], pos[u]));
            u = parent[head[u]];
        }
        if (pos[u] > pos[v]) swap(u, v);
        return max(res, rangeMax(pos[u], pos[v]));
    }

    long long queryPathEdges(int u, int v) const {
        long long res = LLONG_MIN;
        while (head[u] != head[v]) {
            if (depth[head[u]] < depth[head[v]]) swap(u, v);
            res = max(res, rangeMax(pos[head[u]], pos[u]));
            u = parent[head[u]];
        }
        if (pos[u] > pos[v]) swap(u, v);
        if (u != v) res = max(res, rangeMax(pos[u] + 1, pos[v]));
        return res;
    }

    long long querySubtree(int u) const {
        return rangeMax(pos[u], pos[u] + sz[u] - 1);
    }

    int lca(int u, int v) const {
        while (head[u] != head[v]) {
            if (depth[head[u]] < depth[head[v]]) swap(u, v);
            u = parent[head[u]];
        }
        return pos[u] < pos[v] ? u : v;
    }
};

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

    HLD hld(n, adj, val, 0);
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int v;
            long long x;
            cin >> v >> x;
            hld.updateVertex(v - 1, x);
        } else if (type == 2) {
            int u, v;
            cin >> u >> v;
            cout << hld.queryPathVertices(u - 1, v - 1) << '\n';
        } else {
            int u;
            cin >> u;
            cout << hld.querySubtree(u - 1) << '\n';
        }
    }
}
```

Example input:

```text
5 4
1 5 2 4 3
1 2
1 3
3 4
3 5
2 2 4
2 4 5
1 3 9
2 2 4
```

Example output:

```text
5
4
9
```

---

## 6. Common Pitfalls and Edge Cases

- **Swapping by `depth[u]` instead of `depth[head[u]]`:** You MUST compare `depth[head[u]] < depth[head[v]]`. Comparing `depth[u]` can climb past the LCA and walk off the root into `parent[0] == -1`.
- **Missing `pos[u] + 1` on edge queries:** For edge weights stored at the deeper endpoint, skip `pos[u]` on the final chain and check `if (u != v)` first so `(u, u)` does not query an empty range `[pos[u] + 1, pos[u]]`.
- **Updating an edge `(a, b)`:** Before calling `updateVertex`, pick the deeper endpoint (`int child = (depth[a] > depth[b] ? a : b)`).
- **Non-commutative path queries (e.g., matrix product, string hash):** Track `leftAns` (climbing from `u`) and `rightAns` (climbing from `v`) separately, storing both forward and reversed aggregates in each Segment Tree node so direction along the path is preserved.
- **Assigning positions by BFS instead of heavy-first DFS:** Assigning chains in BFS order keeps chains contiguous, but **breaks** subtree contiguity (`[pos[u], pos[u] + sz[u] - 1]`). Always use heavy-child-first DFS.

---

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| HLD + Iterative Segment Tree Build | $O(N)$ | $O(N)$ |
| Point Update (vertex or edge) | $O(\log N)$ | $O(1)$ |
| Path Query (point updates) | $O(\log^2 N)$ | $O(1)$ |
| Path Range Update (with Lazy Segtree) | $O(\log^2 N)$ | $O(1)$ |
| Subtree Query / Subtree Update | $O(\log N)$ | $O(1)$ |
| LCA Query via HLD | $O(\log N)$ | $O(1)$ |
