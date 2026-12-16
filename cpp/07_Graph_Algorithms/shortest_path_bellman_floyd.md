# Bellman-Ford, SPFA, and Floyd-Warshall

When edges can carry negative weights, Dijkstra's greedy settlement property fails. **Bellman-Ford** computes single-source shortest paths with negative edges and detects reachable negative cycles in $O(V E)$, while **Floyd-Warshall** solves all-pairs shortest paths in $O(V^3)$ with a remarkably short dynamic program.

---

## Algorithm Choice Guide

| Algorithm | Weight Domain | Scope | Time Complexity | Best Used When |
|---|---|---|---|---|
| **Dijkstra** | $w \ge 0$ | Single-source | $O((V + E) \log V)$ | All weights non-negative |
| **Bellman-Ford** | Any integer ($w < 0$ allowed) | Single-source | $O(V E)$ | Negative weights, negative-cycle detection, or $V E \le 2 \times 10^7$ |
| **SPFA** | Any integer ($w < 0$ allowed) | Single-source | Avg fast, worst $O(V E)$ | Sparse/random negative graphs; avoid on adversarial Codeforces tests |
| **Floyd-Warshall** | Any integer (negative cycle iff `dist[k][k] < 0`) | All-pairs | $O(V^3)$ | $V \le 500$, all-pairs queries, transitive closure (`bitset`), or min-weight cycle |

---

## Formal Proofs and Structural Properties

### 1. Bellman-Ford: The $V - 1$ Pass Theorem

Set `dist[s] = 0` and `dist[v] = INF` for $v \ne s$. Each **pass** scans every directed edge $(u, v, w) \in E$:
$$\text{if } \text{dist}[u] < \text{INF} \text{ and } \text{dist}[u] + w < \text{dist}[v]: \quad \text{dist}[v] \leftarrow \text{dist}[u] + w$$

**Theorem (Path-Length Invariant).** After $k$ full passes ($k \ge 0$), `dist[v]` is at most the minimum weight of any path from $s$ to $v$ using at most $k$ edges.

**Proof (by induction on $k$).** For $k = 0$, only $s$ is reachable in $0$ edges (`dist[s] = 0`). Assume the statement holds after $k - 1$ passes. Let $P = (s = v_0 \to v_1 \to \dots \to v_m = v)$ be an optimal path with $m \le k$ edges. Its prefix to $v_{m-1}$ uses at most $k - 1$ edges, so before pass $k$, `dist[v_{m-1}]` $\le w(s \leadsto v_{m-1})$. Relaxing edge $(v_{m-1}, v)$ during pass $k$ guarantees `dist[v]` $\le w(P)$. When no negative cycle is reachable from $s$, every shortest path is simple and has $\le V - 1$ edges, so $V - 1$ passes yield exact distances $\delta(s, v)$. $\square$

### 2. Negative-Cycle Detection and Propagating $-\infty$

Perform a **$V$-th pass** over all edges:
- If no edge relaxes, no reachable negative cycle exists and `dist` is final.
- If $(u, v, w)$ relaxes on pass $V$, then $v$ is affected by a negative cycle reachable from $s$.

**Why $-\infty$ Must Be Propagated:** A single $V$-th pass only catches edges actively improving on step $V$; a vertex $z$ reachable from the negative cycle via positive edges may not relax on pass $V$ itself. Collect every vertex $v$ relaxed during pass $V$ into a queue and run BFS along outgoing edges — every vertex reached has shortest-path distance $-\infty$.

**Note on SPFA:** SPFA places relaxed vertices into a FIFO queue (guarded by `inQueue[v]`) and flags a negative cycle when any vertex is relaxed $V$ times. While fast on random data, grid and chained-gadget hack inputs force $\Theta(V E)$ worst-case behavior.

### 3. Floyd-Warshall: The `k`-Outer-Loop Invariant

Define the DP table:
$$dp[k][i][j] = \text{shortest path from } i \text{ to } j \text{ whose intermediate vertices all lie in } \{0, 1, \dots, k - 1\}$$
Base case ($k = 0$): `dp[0][i][i] = 0`, `dp[0][i][j] = min edge weight (i -> j)` (else `INF`).
Transition when vertex $k$ becomes allowed:
$$dp[k + 1][i][j] = \min\Big(dp[k][i][j],\; dp[k][i][k] + dp[k][k][j]\Big)$$
Because entries in row $k$ and column $k$ do not change during phase $k$ (when `dist[k][k] >= 0`), we drop the first dimension and update `dist[i][j]` in place with **`k` as the outermost loop**.

**Explicit Counterexample When `k` Is Innermost (`i -> j -> k`):**
Take the 4-vertex path `0 -> 3 -> 2 -> 1`, each edge of weight `1`.
- If `k` is innermost, when `(i, j) = (0, 1)` runs, neither `dist[0][2]` nor `dist[3][1]` has been computed yet (both are still `INF`), so `dist[0][1]` stays `INF` permanently!
- With `k` outermost: `k = 2` computes `dist[3][1] = 2`, and `k = 3` then computes `dist[0][1] = dist[0][3] + dist[3][1] = 3`.

### 4. Extensions: Transitive Closure and Minimum-Weight Cycle

1. **Transitive Closure (`bitset`):** Maintain `bitset<505> reach[505]`. In the `k`-outer loop, `if (reach[i][k]) reach[i] |= reach[k];` runs in $O(V^3 / 64)$, solving $V = 2000$ in under 0.1 seconds!
2. **Minimum-Weight Simple Cycle (Undirected, Positive Weights):** At the start of phase `k` (before updating `dist` with `k`), `dist[i][j]` holds the shortest path using only vertices $< k$. For every pair $0 \le i < j < k$, check `ans = min(ans, dist[i][j] + w[i][k] + w[k][j])`. Any simple cycle whose maximum-index vertex is $k$ is evaluated exactly once.
3. **All-Pairs $-\infty$ Check:** After Floyd-Warshall, pair `(i, j)` has distance $-\infty$ iff there exists `k` with `dist[i][k] < INF`, `dist[k][j] < INF`, and `dist[k][k] < 0`.

---

## Worked Step-by-Step Dry Run

### Bellman-Ford with Negative Cycle Propagation

Take 5 vertices (`0..4`) with directed edges:
`0 -> 1` (2), `1 -> 2` (3), `2 -> 3` (-2), `3 -> 1` (-2), `3 -> 4` (5).
Cycle `1 -> 2 -> 3 -> 1` has sum `-1 < 0`, and `4` lies downstream of `3`.

From `s = 0` (`dist = [0, INF, INF, INF, INF]`):
- **Pass 1:** `[0, 2, 5, 3, 8]`
- **Pass 2:** `[0, 1, 4, 2, 7]`
- **Pass 3:** `[0, 0, 3, 1, 6]`
- **Pass 4 ($V - 1 = 4$):** `[0, -1, 2, 0, 5]`
- **Pass 5 ($V$-th pass):** `3 -> 1` relaxes `1` from `-1` to `-2`; mark `negInf[1] = true`, push `1`.
- **BFS from `{1}`:** visits `1, 2, 3, 4` -> all four are marked `-INF`, while `dist[0] = 0`.

---

## C++20 Implementation

This program implements Bellman-Ford with complete $-\infty$ propagation, Floyd-Warshall, and `bitset` transitive closure.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long INF = 4e18;

struct Edge {
    int u, v;
    long long w;
};

pair<vector<long long>, vector<bool>> bellmanFord(int n, const vector<Edge>& edges, int start) {
    vector<long long> dist(n, INF);
    dist[start] = 0;

    for (int pass = 0; pass < n - 1; pass++) {
        bool changed = false;
        for (const auto& e : edges) {
            if (dist[e.u] != INF && dist[e.u] + e.w < dist[e.v]) {
                dist[e.v] = dist[e.u] + e.w;
                changed = true;
            }
        }
        if (!changed) break;
    }

    vector<vector<int>> adj(n);
    for (const auto& e : edges) adj[e.u].push_back(e.v);

    vector<bool> negInf(n, false);
    queue<int> q;
    for (const auto& e : edges) {
        if (dist[e.u] != INF && dist[e.u] + e.w < dist[e.v]) {
            if (!negInf[e.v]) {
                negInf[e.v] = true;
                q.push(e.v);
            }
        }
    }

    // Propagate -INF to all vertices reachable from any negative cycle
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (!negInf[v]) {
                negInf[v] = true;
                q.push(v);
            }
        }
    }
    return {dist, negInf};
}

vector<vector<long long>> floydWarshall(int n, const vector<Edge>& edges, bool undirected = false) {
    vector<vector<long long>> dist(n, vector<long long>(n, INF));
    for (int i = 0; i < n; i++) dist[i][i] = 0;
    for (const auto& e : edges) {
        dist[e.u][e.v] = min(dist[e.u][e.v], e.w);
        if (undirected) dist[e.v][e.u] = min(dist[e.v][e.u], e.w);
    }

    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            if (dist[i][k] == INF) continue;
            for (int j = 0; j < n; j++) {
                if (dist[k][j] == INF) continue;
                dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]);
            }
        }
    }
    return dist;
}

template <int MAXN>
vector<bitset<MAXN>> transitiveClosure(int n, const vector<Edge>& edges) {
    vector<bitset<MAXN>> reach(n);
    for (int i = 0; i < n; i++) reach[i][i] = 1;
    for (const auto& e : edges) reach[e.u][e.v] = 1;
    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            if (reach[i][k]) reach[i] |= reach[k];
        }
    }
    return reach;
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

    auto [dist, negInf] = bellmanFord(n, edges, 0);
    for (int i = 0; i < n; i++) {
        if (negInf[i]) cout << "-INF\n";
        else if (dist[i] == INF) cout << "INF\n";
        else cout << dist[i] << '\n';
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Relaxing when `dist[u] == INF` | `INF + (-w) < INF` creates fake finite paths from unreachable negative edges | Always check `if (dist[u] != INF)` before relaxing |
| Putting `k` inside `i` and `j` in Floyd-Warshall | Violates the `dp[k][i][j]` intermediate-vertex invariant and misses multi-hop paths | Keep `for (int k = 0; k < n; k++)` as the **outermost** loop |
| Initializing `dist[u][v] = w` instead of `min` | Overwrites a cheaper parallel edge with a worse one | Use `dist[u][v] = min(dist[u][v], w)` |
| Using `LLONG_MAX` as `INF` in Floyd-Warshall | `dist[i][k] + dist[k][j]` overflows signed 64-bit integer if not guarded | Use `const long long INF = 4e18;` and guard `dist[i][k] == INF` |
| Reporting only vertices relaxed on pass $V$ as $-\infty$ | Misses vertices downstream of a negative cycle | Propagate `-INF` via BFS/DFS along outgoing edges from all pass-$V$ relaxed nodes |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Bellman-Ford (+ $-\infty$ propagation) | $O(V E)$ | $O(V + E)$ |
| SPFA | Average fast, worst $O(V E)$ | $O(V + E)$ |
| Floyd-Warshall | $O(V^3)$ | $O(V^2)$ |
| Transitive Closure (`bitset`) | $O(V^3 / 64)$ | $O(V^2 / 64)$ |
