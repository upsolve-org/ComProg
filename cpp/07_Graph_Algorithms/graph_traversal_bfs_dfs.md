# Graph Traversal: BFS, 0-1 BFS, and DFS

Breadth-First Search (BFS) and Depth-First Search (DFS) are the two foundational linear-time graph traversals. Nearly every graph algorithm in this chapter — shortest paths, topological sort, bridges, strongly connected components, and Dinic's max flow — rests directly on the invariants established by BFS and DFS.

---

## When to Use Which Traversal

| Technique | Edge Weights | Core Container | Time Complexity | Primary Use Cases |
|---|---|---|---|---|
| **BFS** | Uniform ($w = 1$) | `queue<int>` | $O(V + E)$ | Unweighted shortest path, grid moves, multi-source wavefronts |
| **0-1 BFS** | Binary ($w \in \{0, 1\}$) | `deque<int>` | $O(V + E)$ | Minimum edge reversals, free-vs-paid transitions without a heap |
| **DFS** | Any (unweighted structure) | Recursion / `vector` stack | $O(V + E)$ | Directed cycle detection, edge classification, subtrees, Tarjan algorithms |
| **Dijkstra** | Arbitrary $w \ge 0$ | `priority_queue` | $O((V + E) \log V)$ | General non-negative weights where 0-1 BFS does not apply |

---

## Structural Properties and Proofs

### 1. The BFS Layer Invariant

Let $\delta(s, v)$ denote the minimum number of edges on a path from source $s$ to $v$. BFS maintains a FIFO queue initialized with $s$ at `dist[s] = 0`. When an unvisited neighbor $v$ of $u$ is discovered, we immediately set `dist[v] = dist[u] + 1` and push $v$ to the back.

**Theorem (BFS Shortest-Path Invariant).** Throughout BFS, the queue contains vertices of at most two consecutive distance layers: vertices at distance $k$ at the front, followed by vertices at distance $k + 1$ at the back. Every reachable vertex $v$ is first discovered with `dist[v]` $= \delta(s, v)$.

**Proof (by induction on $k$).** Initially the queue holds only $s$ with $\delta(s, s) = 0$. Assume all vertices at distance $\le k$ are enqueued in non-decreasing order with exact distance $\delta(s, \cdot)$. Any vertex $v$ with $\delta(s, v) = k + 1$ has at least one predecessor $u$ with $\delta(s, u) = k$ and none at distance $< k$ (otherwise $\delta(s, v) \le k$). Thus $v$ cannot be discovered before layer $k$ is popped, and is guaranteed to be discovered when the first such $u$ is popped, receiving `dist[v] = k + 1` $= \delta(s, v)$ behind all remaining layer-$k$ vertices. $\square$

### 2. Multi-Source BFS

To compute $\min_{s \in S} \delta(s, v)$ from a set of sources $S = \{s_1, \dots, s_r\}$ simultaneously, imagine adding a virtual super-source $s^*$ with edges of weight $1$ to every $s_i \in S$. One step of BFS from $s^*$ populates the queue with all $s_i \in S$ at layer $1$. Shifting distances down by $1$ proves that **pushing all $s_i \in S$ with `dist[s_i] = 0` before the main `while` loop solves multi-source shortest paths in one $O(V + E)$ sweep.**

### 3. 0-1 BFS and the Deque Invariant

When every edge weight satisfies $w \in \{0, 1\}$, we replace Dijkstra's `priority_queue` with a `deque<int>`:
- If `w == 0` and `dist[u] < dist[v]`: set `dist[v] = dist[u]` and call `dq.push_front(v)`.
- If `w == 1` and `dist[u] + 1 < dist[v]`: set `dist[v] = dist[u] + 1` and call `dq.push_back(v)`.

**Why it is $O(V + E)$ and exact:** When $u$ is popped from the front at distance $k$, every vertex in `dq` has distance $k$ or $k + 1$, with all $k$'s preceding all $(k + 1)$'s. Pushing a 0-weight improvement to the front adds another $k$ at the front; pushing a 1-weight improvement to the back adds $k + 1$ at the back. Thus the deque remains sorted, and vertices are settled in non-decreasing shortest-path order just like Dijkstra. A vertex may be pushed once via a 1-edge (distance $k+1$) and later pushed to the front via a 0-edge (distance $k$), so we test `dist[u] + w < dist[v]` rather than a boolean `visited` array.

### 4. Bipartite Graphs and 2-Coloring

An undirected graph $G$ is **bipartite** if $V$ can be split into $A \cup B$ with no edges inside $A$ or inside $B$.

**Theorem.** An undirected graph $G$ is bipartite if and only if it has no odd-length cycle.

**Proof.** ($\Rightarrow$) Walking around any cycle alternates sets $A$ and $B$, so its length must be even. ($\Leftarrow$) Run BFS per component and set `color[v] = dist[v] & 1`. If an edge $(u, v)$ satisfies `color[u] == color[v]`, let $w$ be the lowest common ancestor of $u$ and $v$ in the BFS tree. Then the closed walk $w \leadsto u - v \leadsto w$ has length $(\text{dist}[u] - \text{dist}[w]) + 1 + (\text{dist}[v] - \text{dist}[w])$, which is odd, so it contains an odd simple cycle. Otherwise every edge joins opposite colors. $\square$

### 5. DFS Tree and Edge Classification

Track three states during DFS: `0` (unvisited / white), `1` (active on call stack / gray), and `2` (finished / black), along with entry/exit timestamps `tin[u]` and `tout[u]`. Every directed edge $(u, v)$ inspected from $u$ belongs to one of four categories:

| Edge Type | Condition at inspection of $(u, v)$ | Timestamp Order | Structural Meaning |
|---|---|---|---|
| **Tree edge** | `state[v] == 0` | `tin[u] < tin[v] < tout[v] < tout[u]` | Part of the DFS spanning forest |
| **Back edge** | `state[v] == 1` | `tin[v] < tin[u] < tout[u] < tout[v]` | Points to an ancestor; **exists iff directed $G$ has a cycle** |
| **Forward edge** | `state[v] == 2 && tin[u] < tin[v]` | `tin[u] < tin[v] < tout[v] < tout[u]` | Shortcut to an already-finished descendant |
| **Cross edge** | `state[v] == 2 && tin[v] < tin[u]` | `tout[v] < tin[u]` | Joins two non-ancestor subtrees |

**Undirected Graph Simplification:** An undirected DFS tree has **only tree edges and back edges** — never forward or cross edges. If $v$ were already finished (`state[v] == 2`) when $u$ inspected $(u, v)$, then $v$ would have inspected $(v, u)$ while $u$ was white, making $(v, u)$ a tree edge (contradiction). Every non-tree edge in an undirected graph therefore connects a vertex to an ancestor, which is why Tarjan's bridge and articulation-point conditions work.

---

## Worked Step-by-Step Dry Run: 0-1 BFS

Take 5 vertices (`0..4`) with directed edges:
- `0 -> 1` (w=1), `0 -> 2` (w=0)
- `2 -> 3` (w=1), `1 -> 3` (w=0)
- `3 -> 4` (w=0), `2 -> 4` (w=1)

Start at `0` with `dist = [0, INF, INF, INF, INF]`, `dq = [0]`:
1. **Pop front `0` (`d = 0`):**
   - `0 -> 1` (w=1): `dist[1] = 1`, `push_back(1)` -> `dq = [1]`.
   - `0 -> 2` (w=0): `dist[2] = 0`, `push_front(2)` -> `dq = [2, 1]`.
2. **Pop front `2` (`d = 0`):** `2` overtakes `1` at the front of the deque.
   - `2 -> 3` (w=1): `dist[3] = 1`, `push_back(3)` -> `dq = [1, 3]`.
   - `2 -> 4` (w=1): `dist[4] = 1`, `push_back(4)` -> `dq = [1, 3, 4]`.
3. **Pop front `1` (`d = 1`):** `1 -> 3` gives `1 + 0 = 1`, not `< dist[3]`, skipped.
4. **Pop front `3` (`d = 1`):** `3 -> 4` gives `1 + 0 = 1`, not `< dist[4]`, skipped.
5. **Pop front `4` (`d = 1`):** done.

Final distances: `[0, 1, 0, 1, 1]`.

---

## C++20 Implementation

This complete program demonstrates unweighted BFS with path reconstruction, 0-1 BFS, bipartite 2-coloring across all components, and 3-color DFS edge classification / directed cycle detection.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long INF = 4e18;

pair<int, vector<int>> bfsShortestPath(int n, const vector<vector<int>>& adj, int start, int target) {
    vector<int> dist(n, -1), parent(n, -1);
    queue<int> q;
    dist[start] = 0;
    q.push(start);

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        if (u == target) break;
        for (int v : adj[u]) {
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                parent[v] = u;
                q.push(v);
            }
        }
    }

    if (dist[target] == -1) return {-1, {}};
    vector<int> path;
    for (int cur = target; cur != -1; cur = parent[cur]) path.push_back(cur);
    reverse(path.begin(), path.end());
    return {dist[target], path};
}

vector<long long> zeroOneBfs(int n, const vector<vector<pair<int, int>>>& adjW, int start) {
    vector<long long> dist(n, INF);
    deque<int> dq;
    dist[start] = 0;
    dq.push_front(start);

    while (!dq.empty()) {
        int u = dq.front();
        dq.pop_front();
        for (auto [v, w] : adjW[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                if (w == 0) dq.push_front(v);
                else dq.push_back(v);
            }
        }
    }
    return dist;
}

bool isBipartite(int n, const vector<vector<int>>& adj, vector<int>& color) {
    color.assign(n, -1);
    for (int root = 0; root < n; root++) {
        if (color[root] != -1) continue;
        queue<int> q;
        color[root] = 0;
        q.push(root);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v : adj[u]) {
                if (color[v] == -1) {
                    color[v] = color[u] ^ 1;
                    q.push(v);
                } else if (color[v] == color[u]) {
                    return false;
                }
            }
        }
    }
    return true;
}

bool hasDirectedCycle(int n, const vector<vector<int>>& adj) {
    vector<int> state(n, 0); // 0 = white, 1 = gray, 2 = black
    function<bool(int)> dfs = [&](int u) {
        state[u] = 1;
        for (int v : adj[u]) {
            if (state[v] == 1) return true; // Back edge
            if (state[v] == 0 && dfs(v)) return true;
        }
        state[u] = 2;
        return false;
    };
    for (int i = 0; i < n; i++) {
        if (state[i] == 0 && dfs(i)) return true;
    }
    return false;
}

int main() {
    int n, m, s, t;
    if (!(cin >> n >> m >> s >> t)) return 0;
    --s;
    --t;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        --u;
        --v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    auto [d, path] = bfsShortestPath(n, adj, s, t);
    vector<int> color;
    bool bip = isBipartite(n, adj, color);

    cout << d << '\n';
    if (d != -1) {
        for (int i = 0; i < (int)path.size(); i++) {
            cout << path[i] + 1 << (i + 1 == (int)path.size() ? '\n' : ' ');
        }
    }
    cout << (bip ? "YES" : "NO") << '\n';
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Marking `visited[u]` on **pop** instead of **push** in BFS | Vertices get queued repeatedly before being popped, causing $O(E)$ queue bloat and TLE on grids | Set `dist[v] = dist[u] + 1` immediately upon discovery before `q.push(v)` |
| Using a boolean `visited` array in 0-1 BFS | A vertex reached first by a 1-edge cannot be improved later by a 0-edge | Relax strictly with `if (dist[u] + w < dist[v])` |
| Starting bipartite BFS only from vertex `0` | Misses odd cycles in other connected components | Loop `for (int root = 0; root < n; root++)` |
| Detecting directed cycles with a 2-state `visited` array | Flags cross and forward edges in DAGs (e.g., $0 \to 1$, $0 \to 2$, $1 \to 2$) as false cycles | Use 3 states (`0/1/2`) and flag only edges to state `1` |
| Assuming `zeroOneBfs` works for weights $w \in \{0, 2, 5\}$ | Deque only stays sorted when weights are $0$ and a single constant $c$ | Use Dijkstra whenever more than one positive weight exists |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Unweighted BFS / Multi-source BFS | $O(V + E)$ | $O(V)$ |
| 0-1 BFS | $O(V + E)$ | $O(V)$ |
| Bipartite 2-Coloring | $O(V + E)$ | $O(V)$ |
| 3-Color DFS & Edge Classification | $O(V + E)$ | $O(V)$ |
