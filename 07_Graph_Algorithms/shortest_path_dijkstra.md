# Dijkstra's Shortest Path Algorithm

Dijkstra's algorithm computes single-source shortest paths from a source $s$ to every vertex in a weighted directed or undirected graph whenever **all edge weights are non-negative** ($w(u, v) \ge 0$). Combined with state-space modeling, it solves a massive share of competitive programming shortest-path problems.

---

## Algorithm Choice Guide

| Algorithm | Weight Constraint | Time Complexity | Best Used When |
|---|---|---|---|
| **BFS** | $w = 1$ | $O(V + E)$ | Unweighted shortest path |
| **0-1 BFS** | $w \in \{0, 1\}$ | $O(V + E)$ | Binary edge weights (avoids heap log factor) |
| **Dijkstra (Binary Heap)** | $w \ge 0$ | $O((V + E) \log V)$ | Default for sparse graphs ($V, E \le 3 \times 10^5$) |
| **Dijkstra (Dense Array)** | $w \ge 0$ | $O(V^2)$ | Dense graphs ($E = \Theta(V^2), V \le 5000$) where heap pushes cost $O(V^2 \log V)$ |
| **Bellman-Ford** | Any integer ($w < 0$ allowed) | $O(V E)$ | Negative edges or negative-cycle detection |

---

## Formal Proofs and Structural Properties

### 1. Greedy Correctness Proof ($w \ge 0$)

Let $\delta(s, v)$ be the true shortest-path distance from $s$ to $v$. Dijkstra maintains tentative distances `dist[v]` (initially $\infty$, with `dist[s] = 0`) and repeatedly settles the unsettled vertex $u$ with minimum `dist[u]`, adding $u$ to the settled set $S$ and relaxing all outgoing edges $(u, v, w)$.

**Theorem.** If $w(e) \ge 0$ for every edge $e \in E$, then whenever a vertex $u$ is added to $S$, we have `dist[u]` $= \delta(s, u)$.

**Proof (by contradiction).** Suppose not, and let $u$ be the **first** vertex settled with `dist[u]` $> \delta(s, u)$. Clearly $u \ne s$ because `dist[s]` $= 0 = \delta(s, s)$, and $u$ must be reachable from $s$ (otherwise $\delta(s, u) = \infty =$ `dist[u]`). Consider a true shortest path $P$ from $s$ to $u$. Since $s \in S$ and $u \notin S$ just before $u$ is settled, $P$ must cross from $S$ to $V \setminus S$ for the first time along some edge $(x, y)$ with $x \in S$ and $y \notin S$:
$$s \leadsto x \to y \leadsto u$$
Because $u$ is the *first* vertex settled incorrectly and $x$ was settled earlier, `dist[x]` $= \delta(s, x)$. When $x$ was settled, edge $(x, y)$ was relaxed, so:
$$\text{dist}[y] \le \text{dist}[x] + w(x, y) = \delta(s, x) + w(x, y) = \delta(s, y)$$
Now here is where **non-negative weights are essential**: since the subpath $y \leadsto u$ has total weight $\ge 0$, we have $\delta(s, y) \le \delta(s, u)$. Combining these inequalities gives:
$$\text{dist}[y] \le \delta(s, y) \le \delta(s, u) < \text{dist}[u]$$
Since $y \notin S$ was in the unsettled pool when Dijkstra chose $u$ as the minimum, having `dist[y]` $< \text{dist}[u]$ is a contradiction. $\square$

### 2. Exact Counterexample with a Negative Edge

Consider 3 vertices (`0, 1, 2`) with directed edges:
- `0 -> 1` (weight `2`)
- `0 -> 2` (weight `5`)
- `2 -> 1` (weight `-4`)

Run Dijkstra from `s = 0`:
1. Settle `0` (`dist = [0, 2, 5]`).
2. Minimum unsettled vertex is `1` (`dist[1] = 2`). If Dijkstra marks `1` as settled permanently, it commits `dist[1] = 2`, which is **wrong**: the true shortest path is `0 -> 2 -> 1` with cost `5 + (-4) = 1`.
3. Even if you omit a `visited` flag and allow re-popping `1`, an adversarial chain of $k$ negative triangles forces **exponential** $O(2^{V/3})$ heap pushes (TLE!). Whenever negative edges can be traversed, switch to Bellman-Ford or Johnson's reweighting.

### 3. Why Lazy Deletion (`if d > dist[u]: continue`) Is Mandatory

Python's `heapq` does not support $O(\log V)$ decrease-key. Instead, whenever `dist[v]` improves, we push a new pair `(dist[v], v)` and leave old pairs inside the heap. When a stale pair `(d, u)` is later popped, `d > dist[u]` (equivalently `d != dist[u]`) detects that `u` was already settled at a smaller distance and immediately skips it.

**What breaks if you omit `if d > dist[u]: continue`?**
Every edge relaxation pushes a new copy of `v`, so the same high-degree vertex `u` can be popped up to $\Theta(V)$ times. Without the stale check, every pop re-iterates over all $\deg(u)$ outgoing edges! On a graph with a "hub" vertex $u$ that receives $V/2$ improving paths and has $V/2$ outgoing edges, the total edge-inspection work explodes from $O(E)$ to $\Theta(V^2)$ (or $\Theta(V E)$), causing TLE even when all weights are positive. With the check, each vertex passes the `continue` gate **at most once**, guaranteeing every edge is scanned at most once ($O(E \log V)$).

### 4. State-Space (Layered) Graphs `(u, k)`

Many contest problems add a side constraint to shortest paths:
- You have up to $K$ discount coupons that halve (or zero out) an edge weight.
- You must reach target $t$ using an even number of edges.
- You can pass through at most $K$ toll roads.

Instead of modifying Dijkstra's core loop, **expand the vertex set** into pairs `(u, j)` where `u` is the graph node and `j` ($0 \le j \le K$) tracks the extra state:
- Normal move along edge $(u, v, w)$: `(u, j) -> (v, j)` with weight $w$.
- Coupon move (if `j < K`): `(u, j) -> (v, j + 1)` with weight $w // 2$ (or $0$).

The state graph has $V' = V(K + 1)$ vertices and $E' \le 2E(K + 1)$ edges, all with non-negative weights, so standard Dijkstra solves it in $O((V + E) K \log(VK))$.

---

## Worked Step-by-Step Dry Run

Consider 5 vertices (`0..4`) with directed edges:
`0 -> 1` (4), `0 -> 2` (1), `2 -> 1` (2), `1 -> 3` (1), `2 -> 3` (5), `3 -> 4` (3), `1 -> 4` (8).

Initialize `dist = [0, INF, INF, INF, INF]`, `parent = [-1]*5`, `heap = [(0, 0)]`:

1. **Pop `(0, 0)`:** `0 <= dist[0]` (valid).
   - Relax `1`: `dist[1] = 4`, `parent[1] = 0`, push `(4, 1)`.
   - Relax `2`: `dist[2] = 1`, `parent[2] = 0`, push `(1, 2)`.
2. **Pop `(1, 2)`:** `1 <= dist[2]` (valid).
   - Relax `1`: `1 + 2 = 3 < 4` -> `dist[1] = 3`, `parent[1] = 2`, push `(3, 1)`. (Note `(4, 1)` is now stale!)
   - Relax `3`: `1 + 5 = 6` -> `dist[3] = 6`, `parent[3] = 2`, push `(6, 3)`.
3. **Pop `(3, 1)`:** `3 <= dist[1]` (valid).
   - Relax `3`: `3 + 1 = 4 < 6` -> `dist[3] = 4`, `parent[3] = 1`, push `(4, 3)`. (Now `(6, 3)` is stale!)
   - Relax `4`: `3 + 8 = 11` -> `dist[4] = 11`, `parent[4] = 1`, push `(11, 4)`.
4. **Pop `(4, 1)`:** `4 > dist[1]` (`3`) -> **stale, `continue`!**
5. **Pop `(4, 3)`:** `4 <= dist[3]` (valid).
   - Relax `4`: `4 + 3 = 7 < 11` -> `dist[4] = 7`, `parent[4] = 3`, push `(7, 4)`.
6. **Pop `(6, 3)`:** `6 > dist[3]` (`4`) -> **stale, `continue`!**
7. **Pop `(7, 4)`:** `7 <= dist[4]` (valid). No outgoing edges.
8. **Pop `(11, 4)`:** `11 > dist[4]` (`7`) -> **stale, `continue`!**

Final distances: `[0, 3, 1, 4, 7]`. Following `parent` back from `4`: `4 <- 3 <- 1 <- 2 <- 0`, giving path `0 -> 2 -> 1 -> 3 -> 4` of cost `1 + 2 + 1 + 3 = 7`.

---

## Python Implementation

Below are both standard Dijkstra with path reconstruction and state-space `(u, k)` Dijkstra (flattening `(u, j)` into integer `u * (k + 1) + j` for low Python overhead).

```python
import heapq
import sys

INF = 10**18


def dijkstra_with_path(n, adj, start, target):
    dist = [INF] * n
    parent = [-1] * n
    dist[start] = 0
    heap = [(0, start)]

    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue  # Mandatory stale-entry check
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                parent[v] = u
                heapq.heappush(heap, (nd, v))

    if dist[target] == INF:
        return -1, []

    path = []
    cur = target
    while cur != -1:
        path.append(cur)
        cur = parent[cur]
    path.reverse()
    return dist[target], path


def dijkstra_k_coupons(n, adj, start, target, k):
    """Shortest path from start to target using at most k halving coupons (w // 2)."""
    stride = k + 1
    dist = [INF] * (n * stride)
    dist[start * stride] = 0
    heap = [(0, start * stride)]

    while heap:
        d, state = heapq.heappop(heap)
        if d > dist[state]:
            continue
        u, used = divmod(state, stride)
        for v, w in adj[u]:
            nxt = v * stride + used
            if d + w < dist[nxt]:
                dist[nxt] = d + w
                heapq.heappush(heap, (d + w, nxt))
            if used < k:
                nxt_disc = nxt + 1
                nd = d + (w // 2)
                if nd < dist[nxt_disc]:
                    dist[nxt_disc] = nd
                    heapq.heappush(heap, (nd, nxt_disc))

    best = min(dist[target * stride : (target + 1) * stride])
    return -1 if best == INF else best


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    adj = [[] for _ in range(n)]
    pos = 2
    for _ in range(m):
        u, v, w = data[pos] - 1, data[pos + 1] - 1, data[pos + 2]
        pos += 3
        adj[u].append((v, w))

    d, path = dijkstra_with_path(n, adj, 0, n - 1)
    if d == -1:
        sys.stdout.write("-1\n")
    else:
        sys.stdout.write(f"{d}\n" + " ".join(str(x + 1) for x in path) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Omitting `if d > dist[u]: continue` | Stale heap entries re-scan `adj[u]` repeatedly, degrading runtime to $O(V^2)$ or $O(V E)$ | Always check `if d > dist[u]: continue` immediately after `heappop` |
| Running Dijkstra when any edge has $w < 0$ | Breaks greedy invariant; either returns wrong answers or takes exponential time | Verify $w \ge 0$ in constraints; otherwise use Bellman-Ford |
| Stopping early on `if u == target: break` with wrong assumption | Safe *only* when checking on pop (after `if d > dist[u]`), **never** when relaxing `v == target` inside the neighbor loop | If early-exiting, break only after popping `u == target` from the min-heap |
| Using `INF = 10**9` | Paths of $10^5$ edges with weight $10^9$ reach $10^{14} > 10^9$ | Always use `INF = 10**18` |
| Storing 3-tuples `(d, u, used)` in `heapq` on large Python inputs | Heavy tuple allocation and comparison overhead | Pack `(u, used)` into one integer `u * (k + 1) + used`, or pack `(d << 20) | state` |

| Variant | Time Complexity | Space Complexity |
|---|---|---|
| Binary-Heap Dijkstra | $O((V + E) \log V)$ | $O(V + E)$ |
| Dense Array Dijkstra | $O(V^2)$ | $O(V^2)$ or $O(V + E)$ |
| State-Space `(u, k)` Dijkstra | $O((V + E) K \log(VK))$ | $O(VK + E)$ |
