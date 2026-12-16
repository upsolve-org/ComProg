# Dijkstra's Shortest Path Algorithm

Dijkstra's algorithm finds single-source shortest paths from a source $s$ to every vertex in a directed or undirected graph whenever **all edge weights are non-negative** ($w(u, v) \ge 0$). Paired with state-space modeling, it is the single most frequently used weighted shortest-path algorithm in competitive programming.

---

## Algorithm Choice Guide

| Algorithm | Weight Constraint | Time Complexity | Best Used When |
|---|---|---|---|
| **BFS** | $w = 1$ | $O(V + E)$ | Unweighted shortest path |
| **0-1 BFS** | $w \in \{0, 1\}$ | $O(V + E)$ | Binary edge weights without heap overhead |
| **Dijkstra (Binary Heap)** | $w \ge 0$ | $O((V + E) \log V)$ | Default for sparse graphs ($V, E \le 5 \times 10^5$) |
| **Dijkstra (Dense Array)** | $w \ge 0$ | $O(V^2)$ | Dense graphs ($E = \Theta(V^2), V \le 5000$) where heap operations cost $O(V^2 \log V)$ |
| **Bellman-Ford** | Any integer ($w < 0$ allowed) | $O(V E)$ | Negative edge weights or negative-cycle detection |

---

## Formal Proofs and Structural Properties

### 1. Greedy Correctness Proof ($w \ge 0$)

Let $\delta(s, v)$ denote the true shortest-path distance from $s$ to $v$. Dijkstra maintains tentative distances `dist[v]` (initially $\infty$, with `dist[s] = 0`) and repeatedly settles the unsettled vertex $u$ minimizing `dist[u]`, moving $u$ into the settled set $S$ and relaxing every outgoing edge $(u, v, w)$.

**Theorem.** If $w(e) \ge 0$ for all $e \in E$, then whenever a vertex $u$ is added to $S$, we have `dist[u]` $= \delta(s, u)$.

**Proof (by contradiction).** Suppose some vertex is settled with an inaccurate distance, and let $u$ be the **first** such vertex, so `dist[u]` $> \delta(s, u)$. Clearly $u \ne s$ and $u$ is reachable from $s$. Take a true shortest path $P$ from $s$ to $u$. Because $s \in S$ and $u \notin S$ just before $u$ is settled, $P$ must cross from $S$ to $V \setminus S$ via some first edge $(x, y)$ with $x \in S$ and $y \notin S$:
$$s \leadsto x \to y \leadsto u$$
Since $u$ is the first incorrectly settled vertex and $x$ was settled earlier, `dist[x]` $= \delta(s, x)$. Relaxing $(x, y)$ when $x$ was settled ensured:
$$\text{dist}[y] \le \text{dist}[x] + w(x, y) = \delta(s, x) + w(x, y) = \delta(s, y)$$
Because **every edge weight is non-negative**, the suffix $y \leadsto u$ has weight $\ge 0$, so $\delta(s, y) \le \delta(s, u)$. Chaining inequalities yields:
$$\text{dist}[y] \le \delta(s, y) \le \delta(s, u) < \text{dist}[u]$$
Thus unsettled vertex $y$ had strictly smaller key than $u$ at the moment $u$ was picked as the minimum — contradiction. $\square$

### 2. Exact Counterexample with a Negative Edge

Take 3 vertices (`0, 1, 2`) and directed edges:
- `0 -> 1` (weight `2`)
- `0 -> 2` (weight `5`)
- `2 -> 1` (weight `-4`)

Running Dijkstra from `s = 0`:
1. Settle `0` (`dist = [0, 2, 5]`).
2. Next smallest key is `1` (`dist[1] = 2`). If `1` is marked permanently settled, Dijkstra reports `dist[1] = 2`, missing the shorter path `0 -> 2 -> 1` of weight `5 - 4 = 1`.
3. Even if you allow re-settling vertices without a `visited` array, chaining $k$ negative gadgets forces $\Omega(2^{V/3})$ heap extractions (TLE). Never apply Dijkstra when reachable negative weights exist.

### 3. Why Lazy Deletion (`if (d != dist[u]) continue;`) Is Mandatory

`std::priority_queue` does not provide decrease-key. Instead, each relaxation pushes a fresh `{dist[v], v}` pair, leaving outdated pairs in the heap. Checking `if (d != dist[u]) continue;` (or `d > dist[u]`) discards stale copies in $O(1)$.

**What breaks if you omit it?** Suppose vertex $u$ has $\Theta(V)$ outgoing edges and is relaxed $\Theta(V)$ times by progressively cheaper paths before its earlier copies are popped. Without the stale check, every stale pop scans all $\deg(u)$ outgoing edges again, blowing up the total work from $O((V + E) \log V)$ to $\Theta(V^2)$ or $\Theta(V E)$. With the check, every vertex executes its neighbor loop **at most once**, keeping the total number of edge relaxations bounded by $E$.

### 4. State-Space (Layered) Graphs `(u, k)`

When a shortest-path problem tracks an auxiliary parameter (for instance, using at most $K$ half-price discount coupons, parity of edges, or fuel remaining), lift each vertex $u$ to a state `(u, j)` with $0 \le j \le K$:
- Normal edge $(u, v, w)$: transition `(u, j) -> (v, j)` with weight $w$.
- Discount edge (if `j < K`): transition `(u, j) -> (v, j + 1)` with weight `w / 2` (or `0`).

The lifted graph has $V(K + 1)$ states and at most $2E(K + 1)$ non-negative edges, solved cleanly by standard Dijkstra in $O((V + E) K \log(VK))$.

---

## Worked Step-by-Step Dry Run

Consider 5 vertices (`0..4`) with directed edges:
`0 -> 1` (4), `0 -> 2` (1), `2 -> 1` (2), `1 -> 3` (1), `2 -> 3` (5), `3 -> 4` (3), `1 -> 4` (8).

Initialize `dist = [0, INF, INF, INF, INF]`, `parent = [-1, -1, -1, -1, -1]`, `pq = {(0, 0)}`:
1. **Pop `(0, 0)`:** valid. Relax `1 -> 4` (`parent[1]=0`), `2 -> 1` (`parent[2]=0`).
2. **Pop `(1, 2)`:** valid. Relax `1 -> 3` (`parent[1]=2`, making `(4, 1)` stale!), `3 -> 6` (`parent[3]=2`).
3. **Pop `(3, 1)`:** valid. Relax `3 -> 4` (`parent[3]=1`, making `(6, 3)` stale!), `4 -> 11` (`parent[4]=1`).
4. **Pop `(4, 1)`:** `4 != dist[1]` (`3`) -> **stale, skipped!**
5. **Pop `(4, 3)`:** valid. Relax `4 -> 7` (`parent[4]=3`, making `(11, 4)` stale!).
6. **Pop `(6, 3)`:** `6 != dist[3]` (`4`) -> **stale, skipped!**
7. **Pop `(7, 4)`:** valid. Done.
8. **Pop `(11, 4)`:** `11 != dist[4]` (`7`) -> **stale, skipped!**

Final distances: `[0, 3, 1, 4, 7]`. Path reconstruction from `4`: `4 <- 3 <- 1 <- 2 <- 0`, reversed to `0 -> 2 -> 1 -> 3 -> 4` (weight `1 + 2 + 1 + 3 = 7`).

---

## C++20 Implementation

This program implements standard lazy-deletion Dijkstra with path reconstruction alongside state-space `(u, k)` Dijkstra with at most $k$ half-price discount coupons.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long INF = 4e18;

pair<long long, vector<int>> dijkstraWithPath(
    int n, const vector<vector<pair<int, long long>>>& adj, int start, int target
) {
    vector<long long> dist(n, INF);
    vector<int> parent(n, -1);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;

    dist[start] = 0;
    pq.push({0, start});

    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d != dist[u]) continue; // Mandatory stale-entry check
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                parent[v] = u;
                pq.push({dist[v], v});
            }
        }
    }

    if (dist[target] == INF) return {-1, {}};
    vector<int> path;
    for (int cur = target; cur != -1; cur = parent[cur]) path.push_back(cur);
    reverse(path.begin(), path.end());
    return {dist[target], path};
}

long long dijkstraKCoupons(
    int n, const vector<vector<pair<int, long long>>>& adj, int start, int target, int k
) {
    vector<vector<long long>> dist(n, vector<long long>(k + 1, INF));
    using State = tuple<long long, int, int>;
    priority_queue<State, vector<State>, greater<>> pq;

    dist[start][0] = 0;
    pq.push({0, start, 0});

    while (!pq.empty()) {
        auto [d, u, used] = pq.top();
        pq.pop();
        if (d != dist[u][used]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v][used]) {
                dist[v][used] = d + w;
                pq.push({d + w, v, used});
            }
            if (used < k && d + w / 2 < dist[v][used + 1]) {
                dist[v][used + 1] = d + w / 2;
                pq.push({d + w / 2, v, used + 1});
            }
        }
    }

    long long ans = INF;
    for (int j = 0; j <= k; j++) ans = min(ans, dist[target][j]);
    return ans == INF ? -1 : ans;
}

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u - 1].push_back({v - 1, w});
    }

    auto [d, path] = dijkstraWithPath(n, adj, 0, n - 1);
    if (d == -1) {
        cout << -1 << '\n';
        return 0;
    }
    cout << d << '\n';
    for (int i = 0; i < (int)path.size(); i++) {
        cout << path[i] + 1 << (i + 1 == (int)path.size() ? '\n' : ' ');
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Omitting `if (d != dist[u]) continue;` | Stale heap pops re-iterate `adj[u]`, degrading runtime to $O(V^2)$ or $O(V E)$ | Always filter stale entries immediately after `pq.pop()` |
| Using default `priority_queue<pair<long long, int>>` | C++ `priority_queue` is a **max-heap**; pops largest distance first and breaks greedy order | Explicitly pass `vector<...>, greater<>` (or push negated distances) |
| Using `int` for `dist` or `LLONG_MAX` without overflow check | Path sums exceed $2 \times 10^9$, and `LLONG_MAX + w` overflows signed `long long` (UB) | Use `long long` and `const long long INF = 4e18;` |
| Breaking when relaxing `v == target` inside the neighbor loop | First discovery of `target` is not guaranteed optimal (unlike unweighted BFS) | Only break early after **popping** `u == target` from the min-heap |
| Applying Dijkstra on graphs with negative edges | Greedy proof fails; gives wrong answer or exponential runtime | Verify $w \ge 0$, or switch to Bellman-Ford |

| Variant | Time Complexity | Space Complexity |
|---|---|---|
| Binary-Heap Dijkstra | $O((V + E) \log V)$ | $O(V + E)$ |
| Dense Array Dijkstra | $O(V^2)$ | $O(V^2)$ or $O(V + E)$ |
| State-Space `(u, k)` Dijkstra | $O((V + E) K \log(VK))$ | $O(VK + E)$ |
