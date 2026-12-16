# Network Flow, Dinic's Algorithm, and Bipartite Matching

A **flow network** models routing a quantity from a source $s$ to a sink $t$ through directed edges with capacities $c(u, v) \ge 0$. Through the **Max-Flow Min-Cut Theorem**, maximum flow unifies bipartite matching, minimum vertex cover, edge-disjoint paths, and project-selection optimization into a single algorithmic tool: **Dinic's algorithm**.

---

## Algorithm Choice Guide

| Algorithm | General Complexity | Bipartite / Unit-Capacity Complexity | When to Choose |
|---|---|---|---|
| **Dinic (with `ptr[]`)** | $O(V^2 E)$ | $O(E \sqrt{V})$ (bipartite / unit-vertex) | **Default choice for every contest flow and matching problem** |
| **Edmonds-Karp** | $O(V E^2)$ | $O(V E)$ | Simple single-path BFS augmenting; too slow on large dense or bipartite graphs |
| **Ford-Fulkerson (DFS)** | $O(E \cdot F^*)$ | $O(V E)$ | Pseudo-polynomial — TLEs on large capacities ($10^9$); avoid in contests |
| **Kuhn's DFS Matching** | N/A | $O(V E)$ worst-case | Only when bipartite graph is tiny ($V \le 1000$) and ultra-short code is needed |

---

## Formal Proofs and Structural Properties

### 1. Residual Graph and the Max-Flow Min-Cut Theorem

Given a valid flow $f$ obeying capacity constraints ($0 \le f(e) \le c(e)$) and conservation at every vertex $v \notin \{s, t\}$, the **residual network** $G_f$ keeps:
- Forward edge $(u, v)$ with residual capacity $c(u, v) - f(u, v)$ (how much more can be pushed).
- Backward edge $(v, u)$ with residual capacity $f(u, v)$ (how much existing flow can be pushed back / rerouted).

An **$s$-$t$ cut** $(S, T)$ is a partition of $V$ with $s \in S$ and $t \in T$; its capacity is $c(S, T) = \sum_{u \in S,\, v \in T} c(u, v)$. By conservation, every flow satisfies $|f| = f(S, T) - f(T, S) \le c(S, T)$ for every cut (weak duality).

**Theorem (Max-Flow Min-Cut).** The following three statements are equivalent for any flow $f$:
1. $f$ is a maximum $s$-$t$ flow.
2. The residual graph $G_f$ contains no directed path from $s$ to $t$ (no augmenting path).
3. $|f| = c(S, T)$ for some $s$-$t$ cut $(S, T)$.

**Proof.** $(3) \Rightarrow (1)$ follows from weak duality ($|f| \le c(S, T)$ for all flows). $(1) \Rightarrow (2)$ holds because any augmenting path with bottleneck $\Delta > 0$ strictly increases $|f|$ by $\Delta$. For $(2) \Rightarrow (3)$: let $S$ be the set of all vertices reachable from $s$ in $G_f$ via edges of positive residual capacity, and $T = V \setminus S$. Since $s \in S$ and $t \notin S$, $(S, T)$ is an $s$-$t$ cut. Every original edge $(u, v)$ from $S$ to $T$ must have $0$ residual capacity ($f(u, v) = c(u, v)$), and every edge from $T$ to $S$ must carry $0$ flow (otherwise its backward edge would make $u \in S$). Thus $|f| = f(S, T) - f(T, S) = c(S, T) - 0 = c(S, T)$. $\square$

### 2. Dinic's Algorithm and the Current-Arc Optimization (`ptr[]`)

Dinic repeats two phases until `t` is unreachable from `s`:
1. **BFS Level Graph:** Compute shortest residual distances `level[v]` from `s` along edges with `cap > 0`. Restrict DFS to **level edges** satisfying `level[v] == level[u] + 1`.
2. **DFS Blocking Flow:** Push flow from `s` to `t` along level edges until every `s -> t` path in the level graph has at least one saturated edge. Maintain an array **`ptr[u]`** remembering the next unexplored adjacency entry of `u` in the current phase.

**Why Dinic Runs in $O(V^2 E)$ (and Why `ptr[]` Is Mandatory):**
- Every blocking flow eliminates all shortest augmenting paths of length `level[t]`, so `level[t]` **strictly increases** after every BFS phase -> at most $V - 1$ phases!
- Inside one phase, `ptr[u]` only increments when edge `adj[u][ptr[u]]` is completely saturated OR returns `0` flow (proving no more flow can ever pass through it in this phase). Crucially, if an edge is only *partially* saturated (because a downstream edge was the bottleneck), we must **not** increment `ptr[u]` — it still has residual capacity!
- Thus across one phase, `ptr[]` advances at most $O(E)$ times total, and each successful augmentation saturates at least one edge along a path of length $\le V$ ($O(VE)$ work per phase). Total time: $O(V^2 E)$. Without `ptr[]`, DFS re-explores dead-end subgraphs repeatedly and degrades to exponential time!

**Why Dinic Achieves $O(E \sqrt{V})$ on Bipartite / Unit-Vertex-Capacity Networks:**
In a bipartite matching network, every vertex $v \notin \{s, t\}$ has either in-capacity $1$ or out-capacity $1$.
- For the first $\sqrt{V}$ phases, each blocking-flow phase saturates and discards every edge it touches in $O(E)$ total time -> $O(E \sqrt{V})$.
- After $\sqrt{V}$ phases, `level[t] >= sqrt(V)`. Every remaining unit of flow in $G_f$ decomposes into **vertex-disjoint** $s \leadsto t$ paths of length $\ge \sqrt{V}$, each consuming at least $\sqrt{V}$ internal vertices. Since there are only $V$ vertices, at most $V / \sqrt{V} = \sqrt{V}$ units of flow remain, so at most $\sqrt{V}$ additional phases can happen -> $O(E \sqrt{V})$ total!

### 3. Bipartite Matching, Konig's Theorem, and Hall's Theorem

Model a bipartite graph $(L, R, E)$ as a flow network:
- Edges $s \to u$ (capacity $1$) for $u \in L$.
- Edges $u \to v$ (capacity $1$, or $\infty$ if extracting a vertex cover) for $(u, v) \in E$.
- Edges $v \to t$ (capacity $1$) for $v \in R$.

Because all capacities are integers, the maximum flow is integral and equals the **Maximum Matching** size $|\text{MM}|$.

- **Konig's Theorem:** In any bipartite graph, $|\text{Minimum Vertex Cover}| = |\text{Maximum Matching}|$, and $|\text{Maximum Independent Set}| = |L| + |R| - |\text{MM}|$.
  - *Constructive proof via Min-Cut:* Give $L \to R$ edges capacity $\infty$ (so no $L \to R$ edge can belong to a finite min-cut). Run Dinic and let $S$ be the vertices reachable from $s$ in the final residual graph $G_f$. The finite-capacity cut edges are $s \to u$ ($u \in L \setminus S$) and $v \to t$ ($v \in R \cap S$). Their total capacity is $|L \setminus S| + |R \cap S| = |\text{MM}|$, and no edge $(u, v) \in E$ can have $u \in S$ and $v \notin S$ (else $v$ would be reachable in $G_f$). Hence $\text{MVC} = (L \setminus S) \cup (R \cap S)$ is a minimum vertex cover!
- **Hall's Marriage Theorem:** A matching covering all of $L$ exists **if and only if** $|N(X)| \ge |X|$ for every subset $X \subseteq L$ (where $N(X) \subseteq R$ is the neighborhood of $X$).
  - *Proof via Min-Cut:* With $\infty$ capacity on $L \to R$ edges, every finite cut $(S, T)$ has $N(S \cap L) \subseteq S \cap R$, so its capacity is $|L \setminus S| + |S \cap R| \ge |L| - |S \cap L| + |N(S \cap L)|$. This is $\ge |L|$ for all cuts iff $|N(X)| \ge |X|$ for all $X \subseteq L$. $\square$

### 4. Classic Flow Modeling Tricks

- **Vertex capacity $c(v)$:** Split $v$ into $v_{\text{in}}$ and $v_{\text{out}}$ joined by one edge $v_{\text{in}} \to v_{\text{out}}$ of capacity $c(v)$; redirect incoming edges to $v_{\text{in}}$ and outgoing edges from $v_{\text{out}}$.
- **Minimum Cut / Project Selection:** Items with profit $p_i > 0$ get edge $s \to i$ (cap $p_i$); items with cost $c_j > 0$ get edge $j \to t$ (cap $c_j$); dependency "if $i$ chosen then $j$ must be chosen" gets edge $i \to j$ (cap $\infty$). Maximum profit $= \sum p_i - \text{MinCut}(s, t)$.

---

## Worked Step-by-Step Dry Run (Dinic + Min-Cut)

Take 4 vertices (`0=s, 1, 2, 3=t`) with 5 directed edges:
`0->1 (3)`, `0->2 (2)`, `1->2 (5)`, `1->3 (2)`, `2->3 (3)`.

1. **Phase 1 BFS from `0`:** `level = [0, 1, 1, 2]`.
   - DFS along level edges:
     - Path `0 -> 1 -> 3` pushes `min(3, 2) = 2`. Remaining caps: `0->1 (1)`, `1->3 (0)`. (`1->3` saturated!)
     - Path `0 -> 2 -> 3` pushes `min(2, 3) = 2`. Remaining caps: `0->2 (0)`, `2->3 (1)`. (`0->2` saturated!)
   - Note `1 -> 2` is NOT a level edge in Phase 1 because `level[1] == level[2] == 1`!
   - Phase 1 blocking flow = `4`.
2. **Phase 2 BFS from `0`:**
   - `0 -> 1` has cap `1` -> `level[1] = 1`. (`0 -> 2` has cap `0`, unusable.)
   - `1 -> 2` has cap `5` -> `level[2] = 2`.
   - `2 -> 3` has cap `1` -> `level[3] = 3` (strictly increased from `2` to `3`!).
   - DFS pushes `1` along `0 -> 1 -> 2 -> 3`. Now `0->1 (0)` and `2->3 (0)`.
   - Phase 2 blocking flow = `1`. Total flow = `5`.
3. **Phase 3 BFS from `0`:** No outgoing edge from `0` has positive residual capacity -> `level = [0, -1, -1, -1]`, `level[3] == -1`, stop!
4. **Min-Cut extraction:** Reachable set $S = \{0\}$, $T = \{1, 2, 3\}$. Saturated edges from $S$ to $T$: `0->1 (3)` and `0->2 (2)`, cut capacity `3 + 2 = 5 == max_flow`!

---

## Python Implementation

Below is a clean, reusable Dinic class supporting general max flow, exact min-cut extraction, and bipartite matching / Konig vertex cover.

```python
import sys
from collections import deque

INF = 10**18


class Dinic:
    def __init__(self, n):
        self.n = n
        self.adj = [[] for _ in range(n)]
        self.to = []
        self.cap = []

    def add_edge(self, u, v, capacity):
        """Adds directed edge u -> v with given capacity and reverse edge v -> u with capacity 0."""
        self.adj[u].append(len(self.to))
        self.to.append(v)
        self.cap.append(capacity)
        self.adj[v].append(len(self.to))
        self.to.append(u)
        self.cap.append(0)

    def _bfs(self, s, t):
        level = [-1] * self.n
        level[s] = 0
        dq = deque([s])
        while dq:
            u = dq.popleft()
            for eid in self.adj[u]:
                if self.cap[eid] > 0:
                    v = self.to[eid]
                    if level[v] == -1:
                        level[v] = level[u] + 1
                        dq.append(v)
        return level

    def _dfs(self, u, t, pushed, level, ptr):
        if u == t or pushed == 0:
            return pushed
        adj_u = self.adj[u]
        while ptr[u] < len(adj_u):
            eid = adj_u[ptr[u]]
            v = self.to[eid]
            if self.cap[eid] > 0 and level[v] == level[u] + 1:
                tr = self._dfs(v, t, min(pushed, self.cap[eid]), level, ptr)
                if tr > 0:
                    self.cap[eid] -= tr
                    self.cap[eid ^ 1] += tr
                    return tr
            ptr[u] += 1  # Only advance when edge is dead or saturated
        return 0

    def max_flow(self, s, t):
        flow = 0
        while True:
            level = self._bfs(s, t)
            if level[t] == -1:
                break
            ptr = [0] * self.n
            while True:
                pushed = self._dfs(s, t, INF, level, ptr)
                if pushed == 0:
                    break
                flow += pushed
        return flow

    def min_cut_reachable(self, s):
        """After max_flow(s, t), returns boolean list S of vertices reachable from s in G_f."""
        vis = [False] * self.n
        vis[s] = True
        dq = deque([s])
        while dq:
            u = dq.popleft()
            for eid in self.adj[u]:
                if self.cap[eid] > 0:
                    v = self.to[eid]
                    if not vis[v]:
                        vis[v] = True
                        dq.append(v)
        return vis


def solve():
    sys.setrecursionlimit(200_000)
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    dinic = Dinic(n)
    pos = 2
    for _ in range(m):
        u, v, c = data[pos] - 1, data[pos + 1] - 1, data[pos + 2]
        pos += 3
        dinic.add_edge(u, v, c)

    sys.stdout.write(f"{dinic.max_flow(0, n - 1)}\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Omitting the current-arc pointer `ptr[u]` | DFS revisits dead-end subgraphs repeatedly inside one phase, causing exponential blowup / TLE | Maintain `ptr[u]` per BFS phase and never reset it until the next BFS |
| Incrementing `ptr[u]` *before* checking if `tr > 0` | Skips a partially saturated edge that still has remaining capacity for the next augmentation | Only increment `ptr[u]` when `tr == 0` (or when `cap[eid] == 0`) |
| Adding undirected capacity `c` as two separate `add_edge` calls with 4 entries vs 1 paired entry | Both work, but creating `add_edge(u, v, c)` with reverse cap `c` saves half the edges | For undirected graphs, set reverse edge initial capacity to `c` (not `0`) |
| Extracting Min-Cut using `cap[eid] == 0` over ALL edges | A saturated edge can still have both endpoints in $S$ or both in $T$ (not on the cut!) | Run reachability BFS in $G_f$ to get $S$, then take original edges with `u in S` and `v not in S` |
| Using Python recursion without `sys.setrecursionlimit` on long paths | Default limit 1000 crashes when `level[t] > 1000` | Raise `sys.setrecursionlimit` or use an iterative path stack in Dinic |

| Network Type | Dinic Complexity | Space Complexity |
|---|---|---|
| General capacities | $O(V^2 E)$ | $O(V + E)$ |
| Bipartite matching / unit vertex capacities | $O(E \sqrt{V})$ | $O(V + E)$ |
| General unit edge capacities | $O(E \min(V^{2/3}, E^{1/2}))$ | $O(V + E)$ |
