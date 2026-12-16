# Bellman-Ford, SPFA, and Floyd-Warshall

When edge weights can be negative, Dijkstra's greedy invariant collapses. **Bellman-Ford** handles arbitrary signed weights from a single source and detects negative cycles in $O(V E)$, while **Floyd-Warshall** solves all-pairs shortest paths in $O(V^3)$ with just four lines of DP.

---

## Algorithm Choice Guide

| Algorithm | Weight Domain | Scope | Time Complexity | Best Used When |
|---|---|---|---|---|
| **Dijkstra** | $w \ge 0$ | Single-source | $O((V + E) \log V)$ | All weights non-negative |
| **Bellman-Ford** | Any integer ($w < 0$ allowed) | Single-source | $O(V E)$ | Negative weights, negative-cycle detection, or $V E \le 10^7$ |
| **SPFA** | Any integer ($w < 0$ allowed) | Single-source | Avg fast, worst $O(V E)$ | Random/sparse graphs with negative edges; avoid on adversarial Codeforces rounds |
| **Floyd-Warshall** | Any integer (detects negative cycles via `dist[i][i] < 0`) | All-pairs | $O(V^3)$ | $V \le 400$, all-pairs queries, transitive closure, or minimum-weight cycle |

---

## Formal Proofs and Structural Properties

### 1. Bellman-Ford: The $V - 1$ Pass Theorem

Initialize `dist[s] = 0` and `dist[v] = INF` for $v \ne s$. Each **pass** iterates over every directed edge $(u, v, w) \in E$ and performs:
$$\text{if } \text{dist}[u] < \text{INF} \text{ and } \text{dist}[u] + w < \text{dist}[v]: \quad \text{dist}[v] \leftarrow \text{dist}[u] + w$$

**Theorem (Path-Length Invariant).** After $k$ full passes ($k \ge 0$), `dist[v]` is less than or equal to the minimum weight of every path from $s$ to $v$ using at most $k$ edges.

**Proof (by induction on $k$).** Base case $k = 0$: only $s$ is reachable in $0$ edges with cost $0$. Inductive step: suppose the claim holds after $k - 1$ passes. Let $P = (s = v_0 \to v_1 \to \dots \to v_m = v)$ be a minimum-weight path of $m \le k$ edges. Its prefix $s \leadsto v_{m-1}$ uses $m - 1 \le k - 1$ edges, so before pass $k$ we already have `dist[v_{m-1}]` $\le w(s \leadsto v_{m-1})$. During pass $k$, edge $(v_{m-1}, v_m)$ is relaxed, giving:
$$\text{dist}[v] \le \text{dist}[v_{m-1}] + w(v_{m-1}, v) \le w(P)$$
If no negative cycle is reachable from $s$, every shortest path is simple and uses at most $V - 1$ edges. Therefore, after $V - 1$ passes, `dist[v]` $= \delta(s, v)$ for every vertex $v$. $\square$

### 2. Negative-Cycle Detection and Propagating $-\infty$

Run a **$V$-th pass** over all edges.
- If no edge relaxes, no negative cycle is reachable from $s$ and all distances are exact.
- If edge $(u, v, w)$ relaxes on pass $V$ (`dist[u] + w < dist[v]`), then $v$ can be reached from $s$ with arbitrarily small cost ($-\infty$), proving a reachable negative cycle exists.

**Critical Catch — Propagating $-\infty$:** A single $V$-th pass is **not** enough to identify *all* vertices whose shortest path is $-\infty$! A vertex $z$ located far downstream of a negative cycle might not relax on pass $V$ itself. To mark every vertex with distance $-\infty$:
1. Collect all vertices $v$ that relax on pass $V$ into a queue (or mark `neg_inf[v] = True`).
2. Run BFS/DFS along outgoing edges from those vertices — every vertex reachable from a negative cycle also has shortest path $-\infty$. (Equivalently, run $V - 1$ additional Bellman-Ford passes setting `neg_inf[v] = True` whenever `neg_inf[u]` or `dist[u] + w < dist[v]`.)

**Note on SPFA (Shortest Path Faster Algorithm):** SPFA keeps a FIFO queue of vertices whose `dist[u]` just decreased and relaxes only their outgoing edges, tracking `in_queue[v]` and `relax_count[v]` (a vertex popped $\ge V$ times implies a negative cycle). While fast on random inputs, standard grid or star-chain graphs easily force $\Theta(V E)$ work, so prefer plain Bellman-Ford when $V E$ is small.

### 3. Floyd-Warshall: The `k`-Outer-Loop Invariant

Define the 3D DP state:
$$dp[k][i][j] = \text{shortest path from } i \text{ to } j \text{ using only intermediate vertices in } \{0, 1, \dots, k - 1\}$$
Base case ($k = 0$, no intermediate vertices allowed): `dp[0][i][i] = 0`, `dp[0][i][j] = min edge weight (i -> j)` (or `INF` if none).
When we allow vertex $k$ as an intermediate vertex, an optimal path either avoids $k$ or visits $k$ once (assuming no negative cycle through $k$):
$$dp[k + 1][i][j] = \min\Big(dp[k][i][j],\; dp[k][i][k] + dp[k][k][j]\Big)$$
Because row $k$ and column $k$ never change during phase $k$ (assuming `dist[k][k] >= 0`), we drop the first dimension and update `dist[i][j]` in place with **`k` as the outermost loop**.

**Why putting `k` in the inner loop (`for i: for j: for k:`) breaks correctness:**
Consider a 4-vertex path `0 -> 3 -> 2 -> 1`, each edge of weight `1`:
- Initial finite entries: `(0,3)=1`, `(3,2)=1`, `(2,1)=1`.
- If `k` is the **innermost** loop (`i=0, j=1, k=0..3`): when evaluating `(0, 1)`, neither `dist[0][2]` nor `dist[3][1]` has been computed yet (both are still `INF`), so `dist[0][1]` stays `INF` forever!
- With `k` **outermost**: `k=2` sets `dist[3][1] = 2`, and then `k=3` combines `dist[0][3] + dist[3][1] = 1 + 2 = 3`.

### 4. Floyd-Warshall Extensions: Transitive Closure and Minimum-Weight Cycle

1. **Transitive Closure (Warshall's Algorithm):** Replace `min` and `+` with bitwise OR and AND: `reach[i][j] |= reach[i][k] & reach[k][j]`. In Python, representing each row `reach[i]` as an arbitrary-precision integer bitmask lets you execute `if (reach[i] >> k) & 1: reach[i] |= reach[k]`, running in $O(V^3 / w)$ bit-parallel time!
2. **Minimum-Weight Simple Cycle (Undirected, Positive Weights):** Before updating `dist` for phase `k`, `dist[i][j]` equals the shortest path between $i$ and $j$ using only vertices $< k$. Any simple cycle whose highest-indexed vertex is $k$ consists of two edges `(k, i)` and `(k, j)` ($i < j < k$) plus a shortest path from $i$ to $j$ inside $\{0, \dots, k - 1\}$. Checking `ans = min(ans, dist[i][j] + w[i][k] + w[k][j])` *before* the `k`-update finds the exact minimum-weight simple cycle in $O(V^3)$.
3. **Negative Cycle Detection in All-Pairs:** After Floyd-Warshall completes, if `dist[i][k] < INF`, `dist[k][j] < INF`, and `dist[k][k] < 0`, then the pair `(i, j)` has distance $-\infty$.

---

## Worked Step-by-Step Dry Run

### Bellman-Ford with Negative Cycle Propagation

Consider 5 vertices (`0..4`) with directed edges:
`0 -> 1` (2), `1 -> 2` (3), `2 -> 3` (-2), `3 -> 1` (-2), `3 -> 4` (5).
Notice cycle `1 -> 2 -> 3 -> 1` has total weight `3 - 2 - 2 = -1 < 0`, and `4` is reachable from `3`.

Start at `s = 0`: `dist = [0, INF, INF, INF, INF]`.
- **Pass 1:** `dist = [0, 2, 5, 3, 8]`.
- **Pass 2:** `3 -> 1` relaxes `1` to `3 - 2 = 1`; then `2 -> 4`, `3 -> 2`, `4 -> 7`: `dist = [0, 1, 4, 2, 7]`.
- **Pass 3:** `dist = [0, 0, 3, 1, 6]`.
- **Pass 4 ($V - 1 = 4$):** `dist = [0, -1, 2, 0, 5]`.
- **Pass 5 ($V$-th pass):** `3 -> 1` relaxes `1` from `-1` to `-2`! So `1` is flagged as affected by a negative cycle.
- **Reachability BFS from `{1}`:** visits `1 -> 2 -> 3 -> 4`.
- **Conclusion:** `dist[0] = 0`, while vertices `1, 2, 3, 4` all have shortest-path cost $-\infty$!

---

## Python Implementation

This script implements both Bellman-Ford (with exact $-\infty$ reachability propagation) and Floyd-Warshall (plus bitmask transitive closure).

```python
import sys
from collections import deque

INF = 10**18


def bellman_ford(n, edges, start):
    """
    edges: list of (u, v, w)
    Returns (dist, neg_inf) where neg_inf[v] is True iff shortest path from start to v is -inf.
    """
    dist = [INF] * n
    dist[start] = 0

    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] != INF and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break

    # V-th pass: collect vertices strictly relaxed by a reachable negative cycle
    adj = [[] for _ in range(n)]
    for u, v, _ in edges:
        adj[u].append(v)

    neg_inf = [False] * n
    dq = deque()
    for u, v, w in edges:
        if dist[u] != INF and dist[u] + w < dist[v]:
            if not neg_inf[v]:
                neg_inf[v] = True
                dq.append(v)

    # Propagate -inf to every vertex reachable from any negative cycle
    while dq:
        u = dq.popleft()
        for v in adj[u]:
            if not neg_inf[v]:
                neg_inf[v] = True
                dq.append(v)

    return dist, neg_inf


def floyd_warshall(n, edges, undirected=False):
    dist = [[INF] * n for _ in range(n)]
    for i in range(n):
        dist[i][i] = 0
    for u, v, w in edges:
        if w < dist[u][v]:
            dist[u][v] = w
        if undirected and w < dist[v][u]:
            dist[v][u] = w

    for k in range(n):
        dk = dist[k]
        for i in range(n):
            dik = dist[i][k]
            if dik == INF:
                continue
            di = dist[i]
            for j in range(n):
                if dk[j] != INF and dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    return dist


def transitive_closure_bitset(n, edges):
    """Warshall transitive closure using Python integer bitmasks: O(V^3 / w)."""
    reach = [1 << i for i in range(n)]
    for u, v in edges:
        reach[u] |= 1 << v
    for k in range(n):
        rk = reach[k]
        bit = 1 << k
        for i in range(n):
            if reach[i] & bit:
                reach[i] |= rk
    return reach


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for _ in range(m):
        u, v, w = data[pos] - 1, data[pos + 1] - 1, data[pos + 2]
        pos += 3
        edges.append((u, v, w))

    dist, neg_inf = bellman_ford(n, edges, 0)
    out = []
    for i in range(n):
        if neg_inf[i]:
            out.append("-INF")
        elif dist[i] == INF:
            out.append("INF")
        else:
            out.append(str(dist[i]))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Relaxing unreachable vertices (`INF + (-5) < INF`) in Bellman-Ford or Floyd-Warshall | Creates fake finite paths through disconnected negative edges and shifts `INF` downward | Always guard with `if dist[u] != INF:` (or `if dist[i][k] != INF and dist[k][j] != INF:`) |
| Putting `k` in the innermost loop of Floyd-Warshall | Breaks the inductive invariant on allowed intermediate vertices $\{0 \dots k - 1\}$ | Always write `for k:` outermost, then `for i:`, then `for j:` |
| Overwriting `dist[u][v] = w` instead of `min(dist[u][v], w)` during initialization | Parallel edges lose the cheaper edge, and negative self-loops may overwrite `0` | Use `dist[u][v] = min(dist[u][v], w)` |
| Stopping after checking only the $V$-th pass for $-\infty$ | Vertices downstream of a negative cycle might not relax on pass $V$ itself | Run BFS/DFS from all vertices relaxed on pass $V$ to mark every $-\infty$ vertex |
| Trusting SPFA on Codeforces without checking constraints | Anti-SPFA tests easily trigger $\Theta(V E)$ worst-case time | Use Dijkstra for $w \ge 0$, plain Bellman-Ford for small $V E$ |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Bellman-Ford (+ $-\infty$ propagation) | $O(V E)$ | $O(V + E)$ |
| SPFA | Average fast, worst $O(V E)$ | $O(V + E)$ |
| Floyd-Warshall | $O(V^3)$ | $O(V^2)$ |
| Transitive Closure (Bitmask / Bitset) | $O(V^3 / w)$ | $O(V^2 / w)$ |
