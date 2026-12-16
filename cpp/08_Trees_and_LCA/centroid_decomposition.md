# Centroid Decomposition

Divide-and-conquer on a 1D array splits at the midpoint so every subproblem halves in size. **Centroid Decomposition** generalizes this exact idea to trees: repeatedly find and remove a **centroid** so every remaining connected component has size at most $\lfloor N / 2 \rfloor$, and recurse independently on each component.

---

## 1. Centroid Existence Proof ($\le N / 2$)

**Definition:** Vertex $c$ in an $N$-vertex tree $T$ is a **centroid** if deleting $c$ leaves connected components each of size at most $\lfloor N / 2 \rfloor$.

**Theorem:** Every tree has at least one centroid (and at most two adjacent centroids).

**Proof:** Root $T$ arbitrarily and compute subtree sizes `sz[u]`. Start at `u = root`; while `u` has a child `v` with `sz[v] > N / 2`, move `u = v`.
1. Since `sz[u]` strictly decreases at each step, the walk terminates at some vertex `c`.
2. By termination, every child `v` of `c` satisfies `sz[v] <= N / 2`.
3. For the remaining component above `c` (size `N - sz[c]`): if `c == root`, its size is `0 <= N / 2`. Otherwise we moved into `c` specifically because `sz[c] > N / 2`, which forces:
   $$N - \text{sz}[c] < N - \frac{N}{2} = \frac{N}{2}$$
Hence every component after deleting `c` has size $\le \lfloor N / 2 \rfloor$, proving `c` is a centroid.

---

## 2. Centroid Tree Height and Path Decomposition

Linking each centroid `c` to the centroids of its resulting sub-components builds the **centroid tree**:

1. **Height $\le \lfloor \log_2 N \rfloor$:** Every descent step at least halves component size, so each vertex has at most $\lfloor \log_2 N \rfloor + 1$ centroid ancestors.
2. **Total $O(N \log N)$ work:** Components at the same decomposition depth are pairwise vertex-disjoint, so visiting every vertex in every component across all levels performs at most $N (\lfloor \log_2 N \rfloor + 1) = O(N \log N)$ work.
3. **Path Decomposition Theorem:** For any two vertices $u, v \in T$, let $c = \text{LCA}_{\text{centroid}}(u, v)$. Since removing $c$ disconnects $u$ and $v$, $c$ must lie on the unique simple path $u \to v$ in $T$, so:
   $$\text{dist}_T(u, v) = \text{dist}_T(u, c) + \text{dist}_T(c, v)$$

---

## 3. Application 1: Counting Paths of Exact Length $K$

To count unordered pairs $(u, v)$ with $\text{dist}(u, v) = K$ in $O(N \log N)$ without double counting paths inside the same child subtree:

At each centroid $c$:
- Set `cnt[0] = 1` (representing $c$ itself), tracking `maxDepth = 0`.
- For each unremoved neighbor `nxt` of `c`:
  1. **Query phase:** Collect distances `sub` of all vertices in `nxt`'s component from `c` (ignoring depths $> K$). For each `d` in `sub`, add `cnt[K - d]` to `ans`.
  2. **Insert phase:** After querying the ENTIRE child subtree, increment `cnt[d]++` for each `d` in `sub` and update `maxDepth = max(maxDepth, d)`.
- **Targeted reset:** Loop `d = 0..maxDepth` setting `cnt[d] = 0`. Never clear `0..K`!

Splitting Query before Insert ensures every counted pair either starts at `c` or joins vertices in **different** branches of `c`, so every length-$K$ path is counted at its unique highest centroid in the centroid tree.

---

## 4. Application 2: Dynamic Closest-Marked-Node Queries

Problem (Codeforces 342E, *Xenia and Tree*): Initially vertex `0` is marked. Process $Q$ operations:
- `1 u`: mark vertex `u`.
- `2 u`: output minimum distance from `u` to any marked vertex.

During centroid decomposition, run a BFS from each centroid `c` within its component and append `{c, dist(u, c)}` to `ancestors[u]`. Keep `best[c] = INF` for each centroid `c`.

- **Update `mark(u)`:** For each `[c, d]` in `ancestors[u]`, set `best[c] = min(best[c], d)`.
- **Query `closest(u)`:** Return $\min_{[c, d] \in \text{ancestors}[u]} (d + \text{best}[c])$.

By the triangle inequality, `d + best[c]` never underestimates the true distance; at $c^* = \text{LCA}_{\text{centroid}}(u, r^*)$ (where $r^*$ is the closest marked vertex), `dist(u, c*) + dist(c*, r*) == dist(u, r*)`, so the minimum is exact — in **$O(\log N)$ per update and query** with no LCA table required!

---

## 5. Worked Dry Run: Length $K = 2$ on Path `1 - 2 - 3 - 4 - 5`

1. Component `{0, 1, 2, 3, 4}` (size 5): centroid is `2`.
   - `cnt[0] = 1`.
   - Branch `1` (`{1, 0}`): distances `[1, 2]`.
     - Query: `cnt[1] + cnt[0] = 0 + 1 = 1` (path `0-2`). `ans = 1`.
     - Insert: `cnt[1] = 1, cnt[2] = 1`.
   - Branch `3` (`{3, 4}`): distances `[1, 2]`.
     - Query: `cnt[1] + cnt[0] = 1 + 1 = 2` (paths `1-3` and `2-4`). `ans = 3`.
     - Insert: `cnt[1] = 2, cnt[2] = 2`.
   - Reset `cnt[0..2] = 0`, mark `removed[2] = true`.
2. Sub-components `{0, 1}` and `{3, 4}` each have max distance `1 < 2`, adding `0`.

Final answer: **3** paths of length 2.

---

## 6. Clean C++20 Implementation

Complete program implementing exact-length-$K$ path counting (with iterative component discovery so deep trees never overflow the stack) plus the reusable `DynamicClosestMarked` centroid structure.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long countPathsOfLengthK(int n, const vector<vector<int>>& adj, int k) {
    if (k <= 0 || k >= n) return 0;
    vector<char> removed(n, 0);
    vector<int> parent(n, -1), sz(n, 0), cnt(k + 1, 0);
    vector<int> order, sub;
    long long ans = 0;

    auto findCentroid = [&](int start) {
        order.clear();
        order.push_back(start);
        parent[start] = -1;
        for (int i = 0; i < (int)order.size(); i++) {
            int u = order[i];
            for (int v : adj[u]) {
                if (!removed[v] && v != parent[u]) {
                    parent[v] = u;
                    order.push_back(v);
                }
            }
        }
        int compSize = (int)order.size();
        for (int u : order) sz[u] = 1;
        for (int i = compSize - 1; i >= 1; i--) sz[parent[order[i]]] += sz[order[i]];

        int c = start, prev = -1;
        while (true) {
            int nxt = -1;
            for (int v : adj[c]) {
                if (!removed[v] && v != prev && sz[v] > compSize / 2) {
                    nxt = v;
                    break;
                }
            }
            if (nxt == -1) return c;
            prev = c;
            c = nxt;
        }
    };

    vector<int> compStack = {0};
    while (!compStack.empty()) {
        int entry = compStack.back();
        compStack.pop_back();
        int c = findCentroid(entry);
        removed[c] = 1;

        cnt[0] = 1;
        int maxDepth = 0;
        for (int nxt : adj[c]) {
            if (removed[nxt]) continue;
            sub.clear();
            vector<tuple<int, int, int>> bfs = {{nxt, c, 1}};
            for (int i = 0; i < (int)bfs.size(); i++) {
                auto [u, p, d] = bfs[i];
                if (d > k) continue;
                sub.push_back(d);
                if (d < k) {
                    for (int w : adj[u]) {
                        if (!removed[w] && w != p) bfs.push_back({w, u, d + 1});
                    }
                }
            }
            for (int d : sub) ans += cnt[k - d];
            for (int d : sub) {
                cnt[d]++;
                maxDepth = max(maxDepth, d);
            }
        }
        for (int d = 0; d <= maxDepth; d++) cnt[d] = 0;

        for (int nxt : adj[c]) {
            if (!removed[nxt]) compStack.push_back(nxt);
        }
    }
    return ans;
}

struct DynamicClosestMarked {
    static constexpr int INF = 1e9;
    vector<vector<pair<int, int>>> ancestors;
    vector<int> best;

    DynamicClosestMarked(int n, const vector<vector<int>>& adj)
        : ancestors(n), best(n, INF) {
        vector<char> removed(n, 0);
        vector<int> parent(n, -1), sz(n, 0), order;
        vector<int> compStack = {0};

        while (!compStack.empty()) {
            int start = compStack.back();
            compStack.pop_back();
            order.clear();
            order.push_back(start);
            parent[start] = -1;
            for (int i = 0; i < (int)order.size(); i++) {
                int u = order[i];
                for (int v : adj[u]) {
                    if (!removed[v] && v != parent[u]) {
                        parent[v] = u;
                        order.push_back(v);
                    }
                }
            }
            int compSize = (int)order.size();
            for (int u : order) sz[u] = 1;
            for (int i = compSize - 1; i >= 1; i--) sz[parent[order[i]]] += sz[order[i]];

            int c = start, prev = -1;
            while (true) {
                int nxt = -1;
                for (int v : adj[c]) {
                    if (!removed[v] && v != prev && sz[v] > compSize / 2) {
                        nxt = v;
                        break;
                    }
                }
                if (nxt == -1) break;
                prev = c;
                c = nxt;
            }

            vector<tuple<int, int, int>> bfs = {{c, -1, 0}};
            for (int i = 0; i < (int)bfs.size(); i++) {
                auto [u, p, d] = bfs[i];
                ancestors[u].push_back({c, d});
                for (int v : adj[u]) {
                    if (!removed[v] && v != p) bfs.push_back({v, u, d + 1});
                }
            }
            removed[c] = 1;
            for (int v : adj[c]) {
                if (!removed[v]) compStack.push_back(v);
            }
        }
    }

    void mark(int u) {
        for (auto [c, d] : ancestors[u]) best[c] = min(best[c], d);
    }

    int closest(int u) const {
        int res = INF;
        for (auto [c, d] : ancestors[u]) res = min(res, d + best[c]);
        return res;
    }
};

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u - 1].push_back(v - 1);
        adj[v - 1].push_back(u - 1);
    }
    cout << countPathsOfLengthK(n, adj, k) << '\n';
}
```

Example input:

```text
5 2
1 2
2 3
3 4
4 5
```

Example output:

```text
3
```

---

## 7. Common Pitfalls and Edge Cases

- **`fill(cnt.begin(), cnt.end(), 0)` inside the centroid loop:** Clearing all `k + 1` entries at every centroid turns $O(N \log N)$ into $O(NK)$! Always reset only `0..maxDepth`.
- **32-bit overflow on path counts:** On a star graph with $N = 2 \times 10^5$ and $K = 2$, the number of length-2 paths is $\binom{N - 1}{2} \approx 2 \times 10^{10}$, which overflows `int`. Always accumulate `ans` in `long long`.
- **Double counting paths within one child subtree:** Never update `cnt` before finishing queries for the entire child subtree of `c`.
- **Using global `n` instead of `compSize`:** The centroid threshold is `sz[v] > compSize / 2` for the **current component**, never `n / 2`.
- **Uninitialized `INF` overflow in `d + best[c]`:** Use `INF = 1e9` (not `INT_MAX`) so `d + INF` never triggers signed integer overflow!

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Build Centroid Tree + Ancestor Distances | $O(N \log N)$ | $O(N \log N)$ |
| Count Paths of Exact Length $K$ | $O(N \log N)$ | $O(N)$ |
| Count Paths with Length in $[L, R]$ (BIT) | $O(N \log^2 N)$ | $O(N)$ |
| Dynamic Closest Marked Node (Mark / Query) | $O(\log N)$ | $O(N \log N)$ |
| Maximum Centroid Tree Depth | $\le \lfloor \log_2 N \rfloor$ | — |
