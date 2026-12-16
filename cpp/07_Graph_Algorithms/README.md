# C++ Module 07: Graph Algorithms

Graph theory is the backbone of competitive programming. Whenever a problem models pairwise relationships, state transitions, dependencies, or capacities, the underlying object is a graph $G = (V, E)$ with $|V| = V$ vertices and $|E| = E$ edges. In C++20, combining compact contiguous storage with the right algorithm for the weight domain lets you handle $V, E \le 5 \times 10^5$ comfortably inside a 1-second time limit.

---

## Graph Representations in C++20

| Representation | C++ Type | Space | Check $(u, v)$ | Iterate $\text{adj}[u]$ | Best Used When |
|---|---|---|---|---|---|
| **Adjacency List** | `vector<vector<int>>` or `vector<vector<pair<int, long long>>>` | $O(V + E)$ | $O(\deg(u))$ | $O(\deg(u))$ | Default for sparse graphs ($E \le 5 \times 10^5$) |
| **Edge List** | `vector<array<long long, 3>>` or `struct Edge` | $O(E)$ | $O(E)$ | $O(E)$ | Kruskal's MST, Bellman-Ford, offline edge intervals |
| **Adjacency Matrix** | `vector<vector<long long>>` | $O(V^2)$ | $O(1)$ | $O(V)$ | Dense graphs ($V \le 500$), Floyd-Warshall, dense Prim |
| **Flat CSR / Edge Pool** | `head[V]`, `to[2E]`, `nxt[2E]` | $O(V + E)$ | $O(\deg(u))$ | $O(\deg(u))$ | Tight memory/cache bounds or edge-index pairing (`i ^ 1`) in Dinic |

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        --u;
        --v;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w}); // Omit for directed graphs
    }
    cout << adj[0].size() << '\n';
}
```

> **64-bit Safety Rule:** Even if every edge weight fits in a 32-bit `int` ($w \le 10^9$), a path of $10^5$ edges can sum to $10^{14}$. Store distances, MST totals, and flow capacities in `long long`, using `const long long INF = 4e18;` (large enough to exceed any path, small enough that `INF + w` will not overflow `LLONG_MAX`).

---

## Master Algorithm Choice Guide

### 1. Shortest Paths

| Algorithm | Weight Domain | Sources / Targets | Time Complexity | When to Choose |
|---|---|---|---|---|
| **BFS** | Uniform ($w = 1$) | Single- or multi-source | $O(V + E)$ | Unweighted graphs, minimum grid moves, multi-source wavefronts |
| **0-1 BFS** | $w \in \{0, 1\}$ | Single- or multi-source | $O(V + E)$ | `deque<int>`: push 0-weight neighbors to front, 1-weight to back |
| **DAG DP** | Any integer (negative allowed) | Single-source on a DAG | $O(V + E)$ | Graph is acyclic; relax outgoing edges in topological order |
| **Dijkstra** | Non-negative ($w \ge 0$) | Single-source | $O((V + E) \log V)$ | Min-heap `priority_queue<..., greater<>>`; fails on negative edges |
| **Bellman-Ford** | Any integer (negative allowed) | Single-source | $O(V E)$ | Small graphs ($V E \le 2 \times 10^7$) with negative edges or negative cycles |
| **SPFA** | Any integer (negative allowed) | Single-source | Avg fast, worst $O(V E)$ | Queue-based Bellman-Ford; vulnerable to anti-SPFA hack graphs on Codeforces |
| **Floyd-Warshall** | Any integer (no negative cycle) | All-pairs | $O(V^3)$ | $V \le 500$, all-pairs queries, transitive closure (`bitset` gives $O(V^3/64)$) |

### 2. Spanning Trees

| Algorithm | Time Complexity | Data Structure | When to Choose |
|---|---|---|---|
| **Kruskal** | $O(E \log E)$ | `sort` + DSU | Default for sparse graphs; directly builds the Kruskal Reconstruction Tree |
| **Prim (sparse)** | $O((V + E) \log V)$ | `priority_queue` | Adjacency list already given and edges are generated dynamically |
| **Prim (dense)** | $O(V^2)$ | Linear scan over `min_e[V]` | Complete/dense graphs ($V \le 5000, E = \Theta(V^2)$), e.g., Euclidean MST |

### 3. Directed Structure, Connectivity, and Flow

| Problem | Primary Algorithms | Time Complexity | Key Choice Distinction |
|---|---|---|---|
| **Topological Sort** | Kahn's BFS vs DFS Postorder | $O(V + E)$ | Kahn's detects cycles automatically and supports lexicographical min-heap order |
| **Bridges & Cut Vertices** | Tarjan DFS (`tin` / `low`) | $O(V + E)$ | Track parent **edge ID**, not parent vertex, to handle parallel edges correctly |
| **Strongly Connected Components** | Kosaraju vs Tarjan | $O(V + E)$ | Kosaraju uses $G^T$ and 2 passes (already produces topological order); Tarjan is 1 pass with a stack |
| **Euler Path / Circuit** | Hierholzer's Algorithm | $O(V + E)$ | Check degree parity and edge connectivity; pop or advance `ptr[u]` so each edge is inspected once |
| **Max Flow / Bipartite Matching** | Dinic vs Edmonds-Karp | $O(V^2 E)$ vs $O(V E^2)$ | Always use Dinic with current-arc pointer `ptr[]`; achieves $O(E \sqrt{V})$ on bipartite/unit-capacity networks |
| **Dynamic Connectivity (Offline)** | Time Segment Tree + Rollback DSU | $O((Q + M) \log Q \log V)$ | Reverse queries if deletion-only; forbid path compression in Rollback DSU |

---

## Chapter Roadmap

1. **BFS and DFS** (`graph_traversal_bfs_dfs.md`) — Layer invariant, multi-source BFS, 0-1 BFS deque invariant, bipartite 2-coloring, and DFS tree edge classification.
2. **Topological Sort** (`topological_sort.md`) — Kahn's algorithm, cycle detection, lexicographically smallest ordering with a min-heap, and DP on DAGs.
3. **Dijkstra's Algorithm** (`shortest_path_dijkstra.md`) — Greedy proof, negative-edge counterexample, lazy deletion necessity, path reconstruction, and state-space graphs `(u, k)`.
4. **Bellman-Ford and Floyd-Warshall** (`shortest_path_bellman_floyd.md`) — $V-1$ pass theorem, negative-cycle propagation of $-\infty$, SPFA traps, and Floyd-Warshall's `k`-outer invariant.
5. **Minimum Spanning Trees** (`minimum_spanning_tree.md`) — Cut and cycle property proofs, Kruskal + DSU, dense vs sparse Prim, and Kruskal Reconstruction Trees for bottleneck paths.
6. **Bridges and Cut Vertices** (`bridges_and_articulation_points.md`) — `tin` and `low` definitions, strict vs non-strict conditions, root special case, parallel edges via edge ID, and bridge trees.
7. **Strongly Connected Components** (`strongly_connected_components.md`) — Kosaraju and Tarjan proofs, condensation DAG, and full 2-SAT reduction.
8. **Euler Paths and Circuits** (`euler_paths.md`) — Directed and undirected degree parity, non-isolated connectivity, and linear-time Hierholzer's algorithm.
9. **Network Flow and Matching** (`max_flow_and_matching.md`) — Residual graphs, Max-Flow Min-Cut theorem, Dinic with current-arc optimization, bipartite matching, Konig's theorem, and Hall's theorem.
10. **Offline Dynamic Connectivity** (`offline_dynamic_connectivity.md`) — Deletion-only reversal, time segment tree edge intervals, rollback DSU without path compression, and dynamic bipartiteness.

---

## Worked Warmup: Lazy Dijkstra in Plain C++20

For a directed graph with non-negative weights, we push `(dist, vertex)` pairs into a min-heap (`greater<>`). When a shorter path to `v` is found, we push the improved pair rather than decreasing the old key; the stale pair is discarded on pop by `if (d != dist[u]) continue;`.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u - 1].push_back({v - 1, w});
    }

    const long long INF = 4e18;
    vector<long long> dist(n, INF);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    dist[0] = 0;
    pq.push({0, 0});

    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d != dist[u]) continue; // Discard stale heap entry
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }

    for (int i = 0; i < n; i++) {
        cout << (dist[i] == INF ? -1 : dist[i]) << (i + 1 == n ? '\n' : ' ');
    }
}
```

Trace on the 6-vertex graph with edges $1\to 2\ (1)$, $1\to 3\ (5)$, $2\to 3\ (2)$, $2\to 4\ (3)$, $3\to 5\ (1)$, $4\to 5\ (2)$, $4\to 6\ (6)$, $5\to 6\ (2)$ (0-indexed vertices `0..5`):
- Settle `0` (`d=0`): push `(1, 1)` and `(5, 2)`.
- Settle `1` (`d=1`): relax `2` to `3`, `3` to `4`; push `(3, 2)`, `(4, 3)`.
- Settle `2` (`d=3`): relax `4` to `4`; push `(4, 4)`.
- Settle `3` (`d=4`): relax `5` to `10`; push `(10, 5)`.
- Settle `4` (`d=4`): relax `5` to `6`; push `(6, 5)`.
- Pop `(5, 2)`: `5 != dist[2]` (`3`), skipped.
- Settle `5` (`d=6`); pop `(10, 5)`: skipped.

Output: `0 1 3 4 4 6`.

---

## Pre-Submission C++20 Graph Checklist

- **Indexing:** Convert 1-based input once on read (`--u; --v;`), keep internal arrays 0-based, and add 1 on output.
- **Unreachable sentinels:** Check `dist[v] == INF` (or `-1` for BFS) before printing or adding weights to avoid overflow.
- **Disconnected graphs:** Loop `for (int i = 0; i < n; i++)` around unvisited vertices for DFS, SCC, bridges, and 2-coloring.
- **Multi-edges and self-loops:** Never assume the graph is simple unless stated; pass edge IDs for bridges and `used[edge_id]` for undirected Euler tours.
- **Stack size:** Linux judges usually give 256 MB stack, while Windows local runs default to 1–8 MB; test deep recursive DFS or use an explicit stack when $V \ge 2 \times 10^5$.
