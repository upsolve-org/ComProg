# Module 07: Graph Algorithms

Graph theory is the backbone of competitive programming. Whenever a problem models pairwise relationships, transitions between states, dependencies, or capacity constraints, the underlying object is a graph $G = (V, E)$ with $|V| = V$ vertices and $|E| = E$ edges. Choosing the right representation and matching the edge-weight domain to the right algorithm turns an intimidating statement into a clean, linear or near-linear solution.

---

## Graph Representations in Python

Every graph algorithm starts with how you store $G$ in memory. For typical contest bounds ($V, E \le 2 \times 10^5$), an adjacency list is the default.

| Representation | Space | Check edge $(u, v)$ | Iterate neighbors of $u$ | Best used when |
|---|---|---|---|---|
| **Adjacency List** (`list[list]`) | $O(V + E)$ | $O(\deg(u))$ | $O(\deg(u))$ | Sparse graphs ($E \ll V^2$), BFS, DFS, Dijkstra, Dinic |
| **Edge List** (`list[tuple]`) | $O(E)$ | $O(E)$ | $O(E)$ | Kruskal's MST, Bellman-Ford, offline edge intervals |
| **Adjacency Matrix** (`list[list[int]]`) | $O(V^2)$ | $O(1)$ | $O(V)$ | Dense graphs ($V \le 500$), Floyd-Warshall, dense Prim |
| **Implicit Graph** (no stored edges) | $O(V)$ | $O(1)$ | $O(\deg(u))$ | Grids (4/8 directions), bitmask transitions, state-space `(u, k)` |

```python
import sys


def read_weighted_graph():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return 0, []
    n, m = data[0], data[1]
    adj = [[] for _ in range(n)]
    idx = 2
    for _ in range(m):
        u, v, w = data[idx] - 1, data[idx + 1] - 1, data[idx + 2]
        idx += 3
        adj[u].append((v, w))
        adj[v].append((u, w))  # Omit this line for directed graphs
    return n, adj
```

> **Python & PyPy3 Performance Note:** Always read bulk input with `sys.stdin.buffer.read().split()`. For deep graphs ($V \ge 10^5$), Python's default recursion limit ($1000$) causes `RecursionError`, and even raising it via `sys.setrecursionlimit(300_000)` incurs heavy call-frame overhead. Prefer iterative DFS with an explicit stack whenever path lengths can reach $10^5$.

---

## Master Algorithm Choice Guide

### 1. Shortest Paths

| Algorithm | Weight Domain | Sources / Targets | Time Complexity | When to Choose |
|---|---|---|---|---|
| **BFS** | All weights equal ($w = 1$) | Single- or multi-source | $O(V + E)$ | Unweighted graphs, minimum steps on grids, multi-source wavefronts |
| **0-1 BFS** | $w \in \{0, 1\}$ | Single- or multi-source | $O(V + E)$ | Deque replaces heap; push 0-weight to front, 1-weight to back |
| **DAG DP** | Any real/integer (even negative) | Single-source on a DAG | $O(V + E)$ | Graph is acyclic; relax edges in topological order |
| **Dijkstra** | Non-negative ($w \ge 0$) | Single-source | $O((V + E) \log V)$ | Standard weighted shortest path; fails if any reachable weight is negative |
| **Bellman-Ford** | Any integer (negative allowed) | Single-source | $O(V E)$ | Small graphs ($V E \le 10^7$) with negative edges or negative-cycle detection |
| **SPFA** | Any integer (negative allowed) | Single-source | Avg fast, worst $O(V E)$ | Queue-based Bellman-Ford; avoid on adversarial Codeforces tests unless needed |
| **Floyd-Warshall** | Any integer (no negative cycle) | All-pairs | $O(V^3)$ | $V \le 400$, all-pairs queries, transitive closure, or minimum-weight cycle |

### 2. Spanning Trees

| Algorithm | Time Complexity | Data Structure | When to Choose |
|---|---|---|---|
| **Kruskal** | $O(E \log E)$ | Sort + DSU | Default for sparse graphs ($E \le 5 \times 10^5$); naturally yields Kruskal Reconstruction Tree |
| **Prim (sparse)** | $O((V + E) \log V)$ | Min-heap (`heapq`) | Graph already stored as adjacency list and edges cannot easily be extracted |
| **Prim (dense)** | $O(V^2)$ | Unsorted `min_edge` array | Complete or dense graphs ($V \le 5000, E = \Theta(V^2)$) where sorting $E$ edges is too slow |

### 3. Directed Structure, Connectivity, and Flow

| Problem | Primary Algorithms | Time Complexity | Key Choice Distinction |
|---|---|---|---|
| **Topological Sort** | Kahn's BFS vs DFS Postorder | $O(V + E)$ | Kahn's detects cycles directly and supports lexicographical min-heap order ($O((V+E)\log V)$) |
| **Bridges & Cut Vertices** | Tarjan DFS (`tin` / `low`) | $O(V + E)$ | Pass parent **edge ID** (not parent vertex) so parallel edges do not corrupt `low[u]` |
| **Strongly Connected Components** | Kosaraju vs Tarjan | $O(V + E)$ | Kosaraju needs $G^T$ and 2 passes (simple, iterative-friendly); Tarjan runs in 1 pass using a stack and `on_stack` |
| **Euler Path / Circuit** | Hierholzer's Algorithm | $O(V + E)$ | Check degree parity + edge connectivity first; use `adj[u].pop()` or pointer to avoid $O(E^2)$ |
| **Max Flow / Bipartite Matching** | Dinic vs Edmonds-Karp | $O(V^2 E)$ vs $O(V E^2)$ | Always prefer Dinic with current-arc pointer `ptr[]`; runs in $O(E \sqrt{V})$ on bipartite/unit-capacity graphs |
| **Dynamic Connectivity (Offline)** | Time Segment Tree + Rollback DSU | $O((Q + M) \log Q \log V)$ | Use reversal if deletion-only; never use path compression in Rollback DSU |

---

## Chapter Roadmap

1. **BFS and DFS** (`graph_traversal_bfs_dfs.md`) — Layer invariant, multi-source BFS, 0-1 BFS deque invariant, bipartite 2-coloring, and DFS tree edge classification.
2. **Topological Sort** (`topological_sort.md`) — Kahn's algorithm, cycle detection, lexicographically smallest ordering with a min-heap, and DP on DAGs.
3. **Dijkstra's Algorithm** (`shortest_path_dijkstra.md`) — Greedy proof, negative-edge counterexample, lazy deletion necessity, path reconstruction, and layered state-space graphs `(u, k)`.
4. **Bellman-Ford and Floyd-Warshall** (`shortest_path_bellman_floyd.md`) — $V-1$ pass theorem, negative-cycle propagation of $-\infty$, SPFA worst-case traps, and Floyd-Warshall's `k`-outer invariant.
5. **Minimum Spanning Trees** (`minimum_spanning_tree.md`) — Cut and cycle property proofs, Kruskal + DSU, dense vs sparse Prim, and Kruskal Reconstruction Trees for bottleneck queries.
6. **Bridges and Cut Vertices** (`bridges_and_articulation_points.md`) — `tin` and `low` definitions, strict vs non-strict conditions, root special case, parallel edges via edge ID, and bridge trees.
7. **Strongly Connected Components** (`strongly_connected_components.md`) — Kosaraju and Tarjan proofs, condensation DAG, and full 2-SAT reduction.
8. **Euler Paths and Circuits** (`euler_paths.md`) — Directed and undirected degree parity, non-isolated connectivity, and linear-time Hierholzer's algorithm.
9. **Network Flow and Matching** (`max_flow_and_matching.md`) — Residual networks, Max-Flow Min-Cut theorem, Dinic with current-arc optimization, bipartite matching, Konig's theorem, and Hall's theorem.
10. **Offline Dynamic Connectivity** (`offline_dynamic_connectivity.md`) — Deletion-only reversal, time segment tree edge intervals, rollback DSU without path compression, and dynamic bipartiteness.

---

## Worked Warmup: Choosing and Tracing Shortest Paths

Consider a 6-vertex directed graph with edges:
- $0 \to 1$ (weight 1), $0 \to 2$ (weight 5)
- $1 \to 2$ (weight 2), $1 \to 3$ (weight 3)
- $2 \to 4$ (weight 1)
- $3 \to 4$ (weight 2), $3 \to 5$ (weight 6)
- $4 \to 5$ (weight 2)

All edge weights are non-negative, so **Dijkstra** applies. When vertex `0` is settled, `heap` contains `(1, 1)` and `(5, 2)`. Settling `1` discovers the better path $0 \to 1 \to 2$ of cost `3` and pushes `(3, 2)`. Later, when the stale entry `(5, 2)` is popped, `d > dist[2]` (`5 > 3`) drops it immediately in $O(1)$ without re-scanning `adj[2]`.

```python
import heapq

INF = 10**18


def dijkstra(adj, start):
    n = len(adj)
    dist = [INF] * n
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue  # Stale entry: u already settled with a smaller distance
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return dist


graph = [
    [(1, 1), (2, 5)],
    [(2, 2), (3, 3)],
    [(4, 1)],
    [(4, 2), (5, 6)],
    [(5, 2)],
    [],
]
print(dijkstra(graph, 0))  # [0, 1, 3, 4, 4, 6]
```

Trace of settled distances:
1. Pop `(0, 0)`: `dist = [0, 1, 5, INF, INF, INF]`.
2. Pop `(1, 1)`: relax `2` to `3` and `3` to `4`.
3. Pop `(3, 2)`: relax `4` to `4`.
4. Pop `(4, 3)`: `4 + 2 = 6` does not improve `4`; relax `5` to `10`.
5. Pop `(4, 4)`: relax `5` from `10` to `6`.
6. Pop `(5, 2)`: stale (`5 > 3`), skipped.
7. Pop `(6, 5)`: settled; pop `(10, 5)`: stale (`10 > 6`), skipped.

Final distances: `[0, 1, 3, 4, 4, 6]`.

---

## Pre-Submission Graph Checklist

- **Indexing:** Convert 1-based input to 0-based immediately on read, and add 1 back only when printing.
- **Disconnected graphs:** Run outer loops `for u in range(n)` for DFS, bipartite check, SCC, bridges, and topological sort; never assume the graph is connected.
- **Special edges:** Ask whether self-loops or parallel (multiple) edges can appear in the input. They affect bridges, Euler paths, and offline dynamic connectivity.
- **Infinity & overflow:** Use `INF = 10**18` for weighted shortest paths (never `10**9`, since $V \cdot w_{\max}$ can reach $10^{14}$).
- **Recursion depth:** For $V > 10^4$ in Python, prefer iterative BFS/DFS or raise `sys.setrecursionlimit` cautiously.
