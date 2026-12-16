# Graph Traversal: BFS, 0-1 BFS, and DFS

Breadth-First Search (BFS) and Depth-First Search (DFS) are the two foundational linear-time graph traversals. Almost every advanced graph algorithm in this chapter — shortest paths, topological ordering, bridge finding, strongly connected components, and network flow — is built directly on top of the structural invariants of BFS and DFS.

---

## When to Use Which Traversal

| Technique | Edge Weights | Core Data Structure | Time Complexity | Primary Use Cases |
|---|---|---|---|---|
| **BFS** | Uniform ($w = 1$) | FIFO `deque` | $O(V + E)$ | Shortest unweighted path, multi-source wavefronts, level-by-level expansion |
| **0-1 BFS** | Binary ($w \in \{0, 1\}$) | Double-ended `deque` | $O(V + E)$ | Minimum edge reversals, grid portals, free-vs-paid moves without a heap |
| **DFS** | Any (unweighted structure) | Call stack / explicit `list` | $O(V + E)$ | Cycle detection, edge classification, subtrees, Euler tour, Tarjan algorithms |
| **Dijkstra** | Arbitrary $w \ge 0$ | Min-heap (`heapq`) | $O((V + E) \log V)$ | General non-negative weights where 0-1 BFS does not apply |

---

## Structural Properties and Proofs

### 1. The BFS Layer Invariant

Let $\delta(s, v)$ denote the minimum number of edges on any path from source $s$ to vertex $v$. BFS maintains a FIFO queue initialized with $s$ at `dist[s] = 0`. Whenever an unvisited neighbor $v$ of $u$ is discovered, we immediately set `dist[v] = dist[u] + 1` and push $v$ to the back of the queue.

**Theorem (BFS Shortest-Path Invariant).** At every moment during BFS, the queue contains vertices with at most two distinct distance values: zero or more vertices of distance $k$ at the front, followed by zero or more vertices of distance $k + 1$ at the back. Consequently, every reachable vertex $v$ is first discovered with `dist[v]` $= \delta(s, v)$.

**Proof (by induction on $k$).** Initially the queue holds only $s$ with $\delta(s, s) = 0$. Suppose every vertex at distance $\le k$ has been enqueued in non-decreasing distance order with exact distance $\delta(s, \cdot)$. Every vertex $v$ with $\delta(s, v) = k + 1$ has at least one predecessor $u$ with $\delta(s, u) = k$ and no predecessor at distance $< k$ (otherwise $\delta(s, v) \le k$). Thus $v$ cannot be discovered before layer $k$ is popped, and it is guaranteed to be discovered when the first such $u$ in layer $k$ is popped, receiving `dist[v] = k + 1` $= \delta(s, v)$ and entering the back of the queue after all remaining layer-$k$ vertices. $\square$

### 2. Multi-Source BFS

Suppose you have a set of starting vertices $S = \{s_1, s_2, \dots, s_r\}$ (for example, all fire cells on a grid) and want $\min_{s \in S} \delta(s, v)$ for every vertex $v$. Imagine adding a virtual super-source $s^*$ with a 1-weight edge to every $s_i \in S$, then running standard BFS from $s^*$. After popping $s^*$, the queue contains exactly $s_1, \dots, s_r$ all at layer $1$. Shifting all distances down by $1$ shows that **initializing the queue with every $s_i \in S$ at `dist[s_i] = 0` computes all multi-source shortest distances in a single $O(V + E)$ pass.**

### 3. 0-1 BFS and the Deque Invariant

When every edge has weight $w \in \{0, 1\}$, we can replace Dijkstra's $O(\log V)$ priority queue with a `collections.deque`:
- Relaxing an edge $(u, v)$ of weight $0$ when `dist[u] < dist[v]` sets `dist[v] = dist[u]` and executes `dq.appendleft(v)`.
- Relaxing an edge $(u, v)$ of weight $1$ when `dist[u] + 1 < dist[v]` sets `dist[v] = dist[u] + 1` and executes `dq.append(v)`.

**Why it is $O(V + E)$ and exact:** By the same induction as standard BFS, when $u$ is popped from the front with distance $k$, the deque only holds vertices of distance $k$ (at the front) and $k + 1$ (at the back). Pushing a 0-weight relaxation to the front inserts another value $k$; pushing a 1-weight relaxation to the back inserts $k + 1$. Thus vertices are still settled in non-decreasing order of true shortest distance, matching Dijkstra's greedy property without any heap overhead. Unlike unweighted BFS, a vertex may enter the deque at distance $k + 1$ and later be pushed to the front at distance $k$, so we relax using `if nd < dist[v]` and skip stale pops with `if d > dist[u]: continue` (or check `dist[v]` directly).

### 4. Bipartite Graphs and 2-Coloring

An undirected graph $G$ is **bipartite** if $V$ can be partitioned into two sets $A, B$ such that every edge connects $A$ to $B$.

**Theorem.** An undirected graph $G$ is bipartite if and only if it contains no cycle of odd length.

**Proof.** ($\Rightarrow$) Along any cycle, vertices alternate between $A$ and $B$, so returning to the start requires an even number of edges. ($\Leftarrow$) Run BFS from an arbitrary root $r$ in each connected component, coloring $v$ by `color[v] = dist[v] % 2`. If an edge $(u, v)$ connects two vertices of the same color, then `dist[u]` and `dist[v]` have the same parity. Let $w$ be the lowest common ancestor of $u$ and $v$ in the BFS tree. The closed walk $w \leadsto u - v \leadsto w$ has length $(\text{dist}[u] - \text{dist}[w]) + 1 + (\text{dist}[v] - \text{dist}[w])$, which is odd, so it contains an odd simple cycle. Otherwise, every edge joins opposite colors and $G$ is bipartite. $\square$

### 5. DFS Tree and Edge Classification

Assign every vertex a 3-state color during DFS: `0` (unvisited / white), `1` (currently on recursion stack / gray), and `2` (completely finished / black), along with entry time `tin[u]` and exit time `tout[u]`. Every directed edge $(u, v)$ explored from $u$ falls into one of four classes:

| Edge Type | Condition when exploring $(u, v)$ | Interval Relationship | Significance |
|---|---|---|---|
| **Tree edge** | `state[v] == 0` | `tin[u] < tin[v] < tout[v] < tout[u]` | Forms the DFS spanning forest |
| **Back edge** | `state[v] == 1` | `tin[v] < tin[u] < tout[u] < tout[v]` | Points to an ancestor; **exists iff directed graph has a cycle** |
| **Forward edge** | `state[v] == 2` and `tin[u] < tin[v]` | `tin[u] < tin[v] < tout[v] < tout[u]` | Points to an already-finished descendant |
| **Cross edge** | `state[v] == 2` and `tin[v] < tin[u]` | `tout[v] < tin[u]` | Connects disjoint subtrees or sibling branches |

**Crucial Undirected Simplification:** In an undirected graph, **forward and cross edges never exist**. When exploring $(u, v)$ from $u$, if $v$ were already finished (`state[v] == 2`), then $v$ would already have inspected edge $(v, u)$ while $u$ was still white, making $(v, u)$ a tree edge — contradiction. Hence every non-tree edge in an undirected DFS tree connects a vertex to one of its ancestors (a back edge). This single fact underpins Tarjan's bridge and articulation-point algorithms.

---

## Worked Step-by-Step Dry Run: 0-1 BFS

Consider 5 vertices (`0..4`) with directed edges:
- `0 -> 1` (cost 1), `0 -> 2` (cost 0)
- `2 -> 3` (cost 1), `1 -> 3` (cost 0)
- `3 -> 4` (cost 0), `2 -> 4` (cost 1)

Goal: shortest distance from `0` to all vertices. Initialize `dist = [0, INF, INF, INF, INF]`, `dq = [0]`.

1. **Pop front `0` (`dist[0] = 0`):**
   - Edge `0 -> 1` (w=1): `dist[1] = 1`, `append(1)` -> `dq = [1]`.
   - Edge `0 -> 2` (w=0): `dist[2] = 0`, `appendleft(2)` -> `dq = [2, 1]`.
2. **Pop front `2` (`dist[2] = 0`):** Notice `2` is processed *before* `1` because its distance is `0`!
   - Edge `2 -> 3` (w=1): `dist[3] = 1`, `append(3)` -> `dq = [1, 3]`.
   - Edge `2 -> 4` (w=1): `dist[4] = 1`, `append(4)` -> `dq = [1, 3, 4]`.
3. **Pop front `1` (`dist[1] = 1`):**
   - Edge `1 -> 3` (w=0): `1 + 0 = 1`, not `< dist[3]` (1), no update.
4. **Pop front `3` (`dist[3] = 1`):**
   - Edge `3 -> 4` (w=0): `1 + 0 = 1`, not `< dist[4]` (1), no update.
5. **Pop front `4` (`dist[4] = 1`):** no outgoing edges.

Final distances: `[0, 1, 0, 1, 1]`. Notice how the deque's distances were always sorted: `[0] -> [0, 1] -> [1, 1, 1]`.

---

## Python Implementation

The following self-contained script implements:
1. Unweighted BFS with path reconstruction
2. 0-1 BFS with a `deque`
3. Bipartite 2-coloring across all connected components
4. Iterative 3-color DFS for directed cycle detection (safe for $V = 2 \times 10^5$ without recursion-limit crashes)

```python
import sys
from collections import deque

INF = 10**18


def bfs_shortest_path(n, adj, start, target):
    dist = [-1] * n
    parent = [-1] * n
    dist[start] = 0
    dq = deque([start])

    while dq:
        u = dq.popleft()
        if u == target:
            break
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                parent[v] = u
                dq.append(v)

    if dist[target] == -1:
        return -1, []

    path = []
    cur = target
    while cur != -1:
        path.append(cur)
        cur = parent[cur]
    path.reverse()
    return dist[target], path


def zero_one_bfs(n, adj_w, start):
    """adj_w[u] contains pairs (v, w) with w in {0, 1}."""
    dist = [INF] * n
    dist[start] = 0
    dq = deque([start])

    while dq:
        u = dq.popleft()
        du = dist[u]
        for v, w in adj_w[u]:
            nd = du + w
            if nd < dist[v]:
                dist[v] = nd
                if w == 0:
                    dq.appendleft(v)
                else:
                    dq.append(v)
    return dist


def is_bipartite(n, adj):
    color = [-1] * n
    for root in range(n):
        if color[root] != -1:
            continue
        color[root] = 0
        dq = deque([root])
        while dq:
            u = dq.popleft()
            for v in adj[u]:
                if color[v] == -1:
                    color[v] = color[u] ^ 1
                    dq.append(v)
                elif color[v] == color[u]:
                    return False, []
    return True, color


def has_directed_cycle(n, adj):
    """Iterative 3-color DFS: 0 = unvisited, 1 = on stack, 2 = finished."""
    state = [0] * n
    for root in range(n):
        if state[root] != 0:
            continue
        stack = [(root, 0)]
        state[root] = 1
        while stack:
            u, idx = stack[-1]
            if idx < len(adj[u]):
                stack[-1] = (u, idx + 1)
                v = adj[u][idx]
                if state[v] == 1:
                    return True  # Back edge found
                if state[v] == 0:
                    state[v] = 1
                    stack.append((v, 0))
            else:
                state[u] = 2
                stack.pop()
    return False


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m, s, t = data[0], data[1], data[2] - 1, data[3] - 1
    adj = [[] for _ in range(n)]
    pos = 4
    for _ in range(m):
        u, v = data[pos] - 1, data[pos + 1] - 1
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    d, path = bfs_shortest_path(n, adj, s, t)
    bipartite, _ = is_bipartite(n, adj)
    out = [str(d)]
    if d != -1:
        out.append(" ".join(str(x + 1) for x in path))
    out.append("YES" if bipartite else "NO")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Marking `visited[u]` on **pop** instead of on **push** in BFS | The same vertex gets pushed once per incoming edge, blowing up queue size to $O(E)$ or causing TLE/MLE on grids | Always set `dist[v] = dist[u] + 1` (or `visited[v] = True`) *before* pushing `v` onto the queue |
| Using `if visited[v]` instead of `if nd < dist[v]` in 0-1 BFS | A vertex first reached by a 1-edge may later be reached by a 0-edge at a smaller distance | Relax strictly with `if dist[u] + w < dist[v]`, never a boolean visited array |
| Running bipartite check from vertex `0` only | Misses odd cycles in disconnected components | Loop `for root in range(n): if color[root] == -1:` |
| Using 2-state `visited` for directed cycle detection | Confuses a harmless **cross edge** or **forward edge** with a cycle (e.g., $0 \to 1$, $0 \to 2$, $1 \to 2$) | Use 3 states (`0` unvisited, `1` active on stack, `2` finished) and flag only `state[v] == 1` |
| Deep recursive DFS in Python on path graphs ($V = 2 \times 10^5$) | Hits default recursion limit (1000) or overflows C stack / slows PyPy | Use an explicit stack `(u, edge_index)` as in `has_directed_cycle` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Unweighted BFS / Multi-source BFS | $O(V + E)$ | $O(V)$ |
| 0-1 BFS | $O(V + E)$ | $O(V)$ (at most $2V$ pushes total) |
| Bipartite 2-Coloring | $O(V + E)$ | $O(V)$ |
| 3-Color DFS & Edge Classification | $O(V + E)$ | $O(V)$ |
