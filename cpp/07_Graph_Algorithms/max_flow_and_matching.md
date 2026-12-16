# Network Flow, Dinic's Algorithm, and Bipartite Matching

A **flow network** routes flow from a source $s$ to a sink $t$ through directed edges with capacities $c(u, v) \ge 0$. Through the **Max-Flow Min-Cut Theorem**, maximum flow unifies bipartite matching, minimum vertex cover, edge-disjoint paths, and project-selection optimization under one fast algorithm: **Dinic's algorithm**.

---

## Algorithm Choice Guide

| Algorithm | General Complexity | Bipartite / Unit-Capacity Complexity | When to Choose |
|---|---|---|---|
| **Dinic (with `ptr[]`)** | $O(V^2 E)$ | $O(E \sqrt{V})$ (bipartite / unit-vertex) | **Default choice for every contest flow and matching task** |
| **Edmonds-Karp** | $O(V E^2)$ | $O(V E)$ | Simple BFS single-path augmenting; too slow on large networks |
| **Ford-Fulkerson (DFS)** | $O(E \cdot F^*)$ | $O(V E)$ | Pseudo-polynomial — TLEs on large capacities ($10^9$) |
| **Kuhn's DFS Matching** | N/A | $O(V E)$ worst-case | Only for very small bipartite graphs ($V \le 1000$) |

---

## Formal Proofs and Structural Properties

### 1. Residual Graph and the Max-Flow Min-Cut Theorem

Given a feasible flow $f$ satisfying capacity bounds ($0 \le f(e) \le c(e)$) and flow conservation at every $v \notin \{s, t\}$, the **residual network** $G_f$ stores edges in index pairs `(i, i ^ 1)`:
- Forward edge `i` $(u \to v)$ has residual capacity $c(u, v) - f(u, v)$.
- Reverse edge `i ^ 1` $(v \to u)$ has residual capacity $f(u, v)$, allowing later paths to cancel and reroute flow.

An **$s$-$t$ cut** $(S, T)$ partitions $V$ with $s \in S, t \in T$ and has capacity $c(S, T) = \sum_{u \in S,\, v \in T} c(u, v)$. By conservation, every feasible flow obeys $|f| \le c(S, T)$ (weak duality).

**Theorem (Max-Flow Min-Cut).** For any feasible flow $f$, the following are equivalent:
1. $f$ is a maximum $s$-$t$ flow.
2. $G_f$ contains no $s \leadsto t$ augmenting path of positive residual capacity.
3. $|f| = c(S, T)$ for some $s$-$t$ cut $(S, T)$.

**Proof.** $(3) \Rightarrow (1)$ follows from weak duality. $(1) \Rightarrow (2)$ holds because any augmenting path raises $|f|$. For $(2) \Rightarrow (3)$: let $S$ be the set of vertices reachable from $s$ in $G_f$ along edges with `cap > 0`, and $T = V \setminus S$. Since $t \notin S$, $(S, T)$ is a valid cut. Every forward edge crossing $S \to T$ must have `cap == 0` ($f = c$), and every original edge crossing $T \to S$ must have $f = 0$ (else its reverse edge would pull its tail into $S$). Thus $|f| = f(S, T) - f(T, S) = c(S, T)$. $\square$

### 2. Dinic's Algorithm and the Current-Arc Optimization (`ptr[]`)

Dinic alternates two steps until `t` becomes unreachable:
1. **BFS Level Graph:** Compute shortest residual distances `level[v]` from `s` using `cap > 0`. Restrict DFS strictly to level edges where `level[v] == level[u] + 1`.
2. **DFS Blocking Flow:** Push flow along level edges until no `s -> t` path remains in the level graph, advancing a per-vertex **current-arc pointer `ptr[u]`** so dead edges are never retried in the same phase.

**Complexity Proof ($O(V^2 E)$ general, $O(E \sqrt{V})$ bipartite):**
- Every blocking flow saturates at least one edge on every shortest path, so `level[t]` **strictly increases** each phase (at most $V - 1$ phases).
- Within a single phase, `ptr[u]` advances only when an edge returns `0` flow (dead end) or becomes saturated; if an edge is only *partially* saturated, `ptr[u]` stays put! Thus each phase performs at most $O(E)$ dead-end retreats and at most $E$ edge-saturating augmentations of length $\le V$, costing $O(V E)$ per phase -> **$O(V^2 E)$ total**. Omitting `ptr[]` lets DFS revisit dead-end branches exponentially often!
- **Bipartite / Unit-Vertex-Capacity Bound $O(E \sqrt{V})$:** Every vertex $v \notin \{s, t\}$ has unit in- or out-capacity. The first $\sqrt{V}$ phases each take $O(E)$ time (every traversed edge saturates immediately). Afterward, `level[t] >= sqrt(V)`, so any remaining flow decomposes into vertex-disjoint paths of length $\ge \sqrt{V}$; at most $V / \sqrt{V} = \sqrt{V}$ paths can fit, bounding remaining phases by $\sqrt{V}$ -> **$O(E \sqrt{V})$ total**!

### 3. Bipartite Matching, Konig's Theorem, and Hall's Theorem

Build $s \to L$ (cap $1$), $L \to R$ (cap $1$, or `INF` for vertex cover), $R \to t$ (cap $1$). Integral capacities guarantee an integral maximum flow equal to the **Maximum Matching** $|\text{MM}|$.

- **Konig's Theorem:** In any bipartite graph, $|\text{Minimum Vertex Cover}| = |\text{Maximum Matching}|$ and $|\text{Maximum Independent Set}| = |L| + |R| - |\text{MM}|$.
  - With `INF` on $L \to R$ edges, take $S$ = vertices reachable from $s$ in the final residual graph $G_f$. Then **$\text{MVC} = (L \setminus S) \cup (R \cap S)$** touches every edge and has size equal to the min-cut capacity $= |\text{MM}|$.
- **Hall's Marriage Theorem:** A matching saturating all of $L$ exists **if and only if** $|N(X)| \ge |X|$ for every $X \subseteq L$. Directly equivalent to requiring every finite $s$-$t$ cut (which has capacity $|L| - |X| + |N(X)|$) to have capacity $\ge |L|$.

### 4. Modeling Patterns

- **Vertex capacity $c(v)$:** Split $v$ into $v_{\text{in}} \to v_{\text{out}}$ with capacity $c(v)$.
- **Project selection (closure min-cut):** Connect $s \to i$ with profit $p_i > 0$, connect $j \to t$ with cost $c_j > 0$, and connect dependency $i \to j$ with `INF`; max net profit $= \sum p_i - \text{MinCut}(s, t)$.

---

## Worked Step-by-Step Dry Run (Dinic + Min-Cut)

Network with 4 vertices (`0=s, 1, 2, 3=t`) and 5 directed edges:
`0->1 (3)`, `0->2 (2)`, `1->2 (5)`, `1->3 (2)`, `2->3 (3)`.

1. **Phase 1 BFS:** `level = [0, 1, 1, 2]`.
   - DFS pushes `2` along `0 -> 1 -> 3` (`0->1` drops to `1`, `1->3` saturates to `0`).
   - DFS pushes `2` along `0 -> 2 -> 3` (`0->2` saturates to `0`, `2->3` drops to `1`).
   - Edge `1 -> 2` is skipped because `level[2] != level[1] + 1`. Phase 1 flow = `4`.
2. **Phase 2 BFS:** `0 -> 1 (1) -> 2 (5) -> 3 (1)` gives `level = [0, 1, 2, 3]`.
   - DFS pushes `1` along `0 -> 1 -> 2 -> 3` (`0->1` and `2->3` saturate to `0`). Total flow = `5`.
3. **Phase 3 BFS:** `level = [0, -1, -1, -1]`, `t` unreachable -> terminate!
4. **Min-Cut:** $S = \{0\}$, $T = \{1, 2, 3\}$. Cut edges: `0->1 (3)` and `0->2 (2)` -> total capacity `5 == maxFlow`.

---

## C++20 Implementation

This reusable `Dinic` struct implements BFS level graphs, DFS blocking flow with current-arc pointer `ptr[]`, and exact min-cut reachability extraction.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long INF = 4e18;

struct Dinic {
    struct Edge {
        int to;
        long long cap;
    };

    int n;
    vector<Edge> edges;
    vector<vector<int>> adj;
    vector<int> level, ptr;

    Dinic(int n) : n(n), adj(n), level(n), ptr(n) {}

    void addEdge(int u, int v, long long cap, bool undirected = false) {
        adj[u].push_back((int)edges.size());
        edges.push_back({v, cap});
        adj[v].push_back((int)edges.size());
        edges.push_back({u, undirected ? cap : 0});
    }

    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q;
        level[s] = 0;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int eid : adj[u]) {
                if (edges[eid].cap > 0 && level[edges[eid].to] == -1) {
                    level[edges[eid].to] = level[u] + 1;
                    q.push(edges[eid].to);
                }
            }
        }
        return level[t] != -1;
    }

    long long dfs(int u, int t, long long pushed) {
        if (u == t || pushed == 0) return pushed;
        for (int& cid = ptr[u]; cid < (int)adj[u].size(); cid++) {
            int eid = adj[u][cid];
            int v = edges[eid].to;
            if (edges[eid].cap == 0 || level[v] != level[u] + 1) continue;
            long long tr = dfs(v, t, min(pushed, edges[eid].cap));
            if (tr > 0) {
                edges[eid].cap -= tr;
                edges[eid ^ 1].cap += tr;
                return tr;
            }
        }
        return 0;
    }

    long long maxFlow(int s, int t) {
        long long flow = 0;
        while (bfs(s, t)) {
            fill(ptr.begin(), ptr.end(), 0);
            while (long long pushed = dfs(s, t, INF)) {
                flow += pushed;
            }
        }
        return flow;
    }

    // Call after maxFlow(s, t): returns vertices reachable from s in residual graph G_f
    vector<bool> minCutReachable(int s) const {
        vector<bool> vis(n, false);
        queue<int> q;
        vis[s] = true;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int eid : adj[u]) {
                if (edges[eid].cap > 0 && !vis[edges[eid].to]) {
                    vis[edges[eid].to] = true;
                    q.push(edges[eid].to);
                }
            }
        }
        return vis;
    }
};

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    Dinic dinic(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long c;
        cin >> u >> v >> c;
        dinic.addEdge(u - 1, v - 1, c);
    }
    cout << dinic.maxFlow(0, n - 1) << '\n';
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Writing `for (int cid = ptr[u]; ...)` by **value** instead of `int& cid = ptr[u]` by **reference** | `ptr[u]` is never updated, silently disabling current-arc optimization and causing TLE | Always bind `int& cid = ptr[u]` by reference |
| Advancing `ptr[u]` even when `tr > 0` | Skips a partially saturated edge that still has residual capacity | Return immediately when `tr > 0`; `cid++` executes only on `continue` or `tr == 0` |
| Storing flow or capacities in 32-bit `int` | Total flow across multiple $10^9$-capacity pipes overflows `int` | Use `long long` for capacities and `maxFlow` return value |
| Taking all edges with `cap == 0` as the min-cut | Includes saturated edges lying entirely inside $S$ or entirely inside $T$ | Compute `S = minCutReachable(s)` and output original edges with `S[u] && !S[v]` |
| Forgetting to set `L -> R` edges to `INF` when extracting Konig's MVC | Allows `L -> R` edges to enter the cut instead of vertex-cover endpoints | Use `cap = INF` on `L -> R` edges when recovering Minimum Vertex Cover |

| Network Type | Dinic Complexity | Space Complexity |
|---|---|---|
| General capacities | $O(V^2 E)$ | $O(V + E)$ |
| Bipartite matching / unit vertex capacities | $O(E \sqrt{V})$ | $O(V + E)$ |
| General unit edge capacities | $O(E \min(V^{2/3}, E^{1/2}))$ | $O(V + E)$ |
