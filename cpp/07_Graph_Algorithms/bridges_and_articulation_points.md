# Bridges, Articulation Points, and Bridge Trees

In an undirected graph $G = (V, E)$, a **bridge** (cut edge) is an edge whose deletion increases the number of connected components. An **articulation point** (cut vertex) is a vertex whose deletion — together with all incident edges — increases the number of connected components. Tarjan's DFS algorithm identifies all bridges and cut vertices in a single $O(V + E)$ traversal.

---

## Structural Comparison Guide

| Concept | Definition | Tarjan Condition (Tree Edge $u \to v$) | Root Rule | Resulting Decomposition |
|---|---|---|---|---|
| **Bridge (Cut Edge)** | Removing edge $(u, v)$ disconnects $G$ | `low[v] > tin[u]` (strict) | Same condition applies to root | Deleting all bridges yields **2-Edge-Connected Components** (contracted into the **Bridge Tree**) |
| **Articulation Point (Cut Vertex)** | Removing vertex $u$ disconnects $G$ | `low[v] >= tin[u]` (non-strict) | Root $r$ is a cut vertex **iff** `children > 1` | Partitions edges into **Biconnected Components** (Block-Cut Tree) |
| **Parallel Edges** | Multiple edges between $u$ and $v$ | Neither edge is a bridge | Track **parent edge ID**, not parent vertex | Handled cleanly via `eid == pe` |

---

## Formal Definitions and Proofs

Run DFS from every unvisited vertex, assigning strictly increasing entry timestamps `tin[u]` (`0, 1, 2, ...`). Since $G$ is undirected, every edge is either a **tree edge** or a **back edge** (forward and cross edges never exist).

### 1. Definition of `low[u]`

Define `low[u]` as the smallest discovery time reachable from the DFS subtree of $u$ by moving down zero or more tree edges and taking **at most one** back edge:
$$\text{low}[u] = \min\Big(\text{tin}[u],\; \min_{(u, w) \text{ back edge}} \text{tin}[w],\; \min_{(u, v) \text{ tree edge}} \text{low}[v]\Big)$$

> **Why Back Edges Must Use `tin[w]`, Not `low[w]`:** On a back edge $(u, w)$, writing `low[u] = min(low[u], low[w])` breaks articulation-point detection! It lets `u` jump past `w` to an ancestor above `w`, even if every real path out of `u`'s subtree passes through `w`. Always use `tin[w]` for back edges and `low[v]` only when returning from tree children.

### 2. Why Bridges Require Strict `low[v] > tin[u]`

A back edge can never be a bridge because the tree path between its endpoints already keeps them connected. For a **tree edge** $u \to v$, removing $(u, v)$ separates $v$'s subtree $T_v$ from the rest of the component **if and only if** no edge in $G \setminus \{(u, v)\}$ links $T_v$ to $V \setminus T_v$. Since undirected DFS has no cross edges, any such link must be a back edge from $T_v$ to $u$ or an ancestor of $u$ (`tin[w] <= tin[u]`).
- If `low[v] <= tin[u]`, an alternate path exists back to $u$ or higher.
- If `low[v] > tin[u]`, no back edge escapes $T_v$, so **$(u, v)$ is a bridge**. $\square$

### 3. Why Articulation Points Require `low[v] >= tin[u]` and Root `children > 1`

When **vertex** $u$ is removed:
- **Non-root $u$:** Deleting $u$ removes $u$ itself, so a back edge from child subtree $T_v$ that only reaches $u$ (`tin[w] == tin[u]`) no longer connects $T_v$ to $u$'s parent. Subtree $T_v$ disconnects **if and only if** it cannot reach a *strict* ancestor of $u$ — i.e., `low[v] >= tin[u]`.
- **Root $r$:** Because `tin[r]` is minimal in its component, `low[v] >= tin[r]` holds trivially for every child $v$. Instead, since distinct subtrees of the root have no cross edges between them in an undirected DFS tree, deleting $r$ disconnects the component **if and only if** $r$ has at least two DFS tree children (`children > 1`).

### 4. Handling Parallel Edges via Edge ID

Suppose vertices `u` and `p` share **two parallel edges** with IDs `e1` and `e2`.
- **Buggy check `if (v == parent) continue;`:** Skips *both* `e1` and `e2` when DFS stands at `u`, making `u` blind to the second edge and falsely flagging `(p, u)` as a bridge.
- **Correct check `if (eid == pe) continue;`:** Stores `(neighbor, eid)` in `adj` and passes the parent **edge ID** `pe`. Only `e1` is skipped; `e2` is seen as a back edge to `p`, lowering `low[u]` to `tin[p]` so neither parallel edge is misreported as a bridge.

### 5. Bridge Tree (2-Edge-Connected Components)

Deleting all bridges breaks $G$ into **2-edge-connected components (2-ECCs)** — maximal subgraphs where every pair of vertices has at least two edge-disjoint paths. Contracting each 2-ECC to one node turns $G$ into the **Bridge Tree**, allowing tree algorithms (LCA, diameter, tree DP) to answer edge-connectivity queries.

---

## Worked Step-by-Step Dry Run

Take 6 vertices (`0..5`) and 7 undirected edges (`e4` and `e5` are **parallel edges**):
- `e0`: `(0, 1)`, `e1`: `(1, 2)`, `e2`: `(2, 0)` (triangle `0-1-2`)
- `e3`: `(0, 5)`
- `e4`: `(2, 3)`, `e5`: `(2, 3)` (parallel edges)
- `e6`: `(3, 4)`

Run DFS from `0` (`pe = -1`):
1. `0`: `tin[0] = low[0] = 0`.
2. `e0` (`0 -> 1`): `tin[1] = low[1] = 1` (`children[0] = 1`).
3. `e1` (`1 -> 2`): `tin[2] = low[2] = 2`.
4. `e2` (`2 -> 0`, back edge): `low[2] = min(2, tin[0]) = 0`.
5. `e4` (`2 -> 3`): `tin[3] = low[3] = 3`.
6. At `3`, `e4 == pe` skipped; `e5` (`3 -> 2`, `e5 != e4`) is a back edge: `low[3] = min(3, tin[2]) = 2`.
7. `e6` (`3 -> 4`): `tin[4] = low[4] = 4`. Return from `4`:
   - `low[4] = 4 > tin[3] = 3` -> **`e6 = (3, 4)` is a bridge**.
   - `low[4] = 4 >= tin[3] = 3` (non-root `3`) -> **`3` is a cut vertex**.
8. Return from `3` to `2`:
   - `low[3] = 2` is NOT `> tin[2] = 2` -> **`(2, 3)` is NOT a bridge** (parallel edge!).
   - `low[3] = 2 >= tin[2] = 2` (non-root `2`) -> **`2` is a cut vertex**.
9. Return `2 -> 1 -> 0`: `low[1] = 0`, `low[0] = 0`.
10. `e3` (`0 -> 5`): `tin[5] = low[5] = 5` (`children[0] = 2`). Return: `low[5] = 5 > tin[0] = 0` -> **`e3 = (0, 5)` is a bridge**.
11. Finish root `0`: `children[0] == 2 > 1` -> **`0` is a cut vertex**.

Output: Bridges `{(0, 5), (3, 4)}`, Cut vertices `{0, 2, 3}`.

---

## C++20 Implementation

This program finds all bridges (by edge ID, safe under parallel edges and self-loops), all articulation points, and includes a clean 2-ECC / Bridge Tree component labeler.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<pair<int, int>> edges(m);
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        --u;
        --v;
        edges[i] = {u, v};
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
    }

    vector<int> tin(n, -1), low(n, 0);
    vector<bool> isBridge(m, false), isCut(n, false);
    int timer = 0;

    function<void(int, int)> dfs = [&](int u, int pe) {
        tin[u] = low[u] = timer++;
        int children = 0;
        for (auto [v, eid] : adj[u]) {
            if (eid == pe) continue; // Skip only the exact parent tree edge
            if (tin[v] != -1) {
                low[u] = min(low[u], tin[v]); // Back edge: always use tin[v]
            } else {
                ++children;
                dfs(v, eid);
                low[u] = min(low[u], low[v]);
                if (low[v] > tin[u]) isBridge[eid] = true;
                if (pe != -1 && low[v] >= tin[u]) isCut[u] = true;
            }
        }
        if (pe == -1 && children > 1) isCut[u] = true;
    };

    for (int i = 0; i < n; i++) {
        if (tin[i] == -1) dfs(i, -1);
    }

    // Optional: label 2-edge-connected components (nodes of the Bridge Tree)
    vector<int> comp(n, -1);
    int compCount = 0;
    for (int i = 0; i < n; i++) {
        if (comp[i] != -1) continue;
        queue<int> q;
        comp[i] = compCount;
        q.push(i);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (auto [v, eid] : adj[u]) {
                if (!isBridge[eid] && comp[v] == -1) {
                    comp[v] = compCount;
                    q.push(v);
                }
            }
        }
        ++compCount;
    }

    vector<int> bridges, cuts;
    for (int i = 0; i < m; i++) if (isBridge[i]) bridges.push_back(i);
    for (int i = 0; i < n; i++) if (isCut[i]) cuts.push_back(i);

    cout << bridges.size() << ' ' << cuts.size() << '\n';
    for (int eid : bridges) {
        cout << edges[eid].first + 1 << ' ' << edges[eid].second + 1 << '\n';
    }
    if (cuts.empty()) {
        cout << "NONE\n";
    } else {
        for (int i = 0; i < (int)cuts.size(); i++) {
            cout << cuts[i] + 1 << (i + 1 == (int)cuts.size() ? '\n' : ' ');
        }
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Using `if (v == parent) continue;` | Ignores parallel edges to `parent` and falsely reports them as bridges | Pass parent **edge ID** `pe` and check `if (eid == pe) continue;` |
| Writing `low[u] = min(low[u], low[v])` on back edges | Chains across a cut vertex to a higher ancestor, failing articulation-point checks | Use `tin[v]` for back edges and `low[v]` only for DFS tree children |
| Checking `low[v] >= tin[u]` without `pe != -1` | Marks every DFS root with at least 1 child as a cut vertex | Use `pe != -1 && low[v] >= tin[u]` for non-roots and `children > 1` for roots |
| Checking `adj[root].size() > 1` instead of DFS `children > 1` | A root inside a triangle has degree 2 but only 1 DFS tree child | Count only transitions where `tin[v] == -1` |
| Pushing `u` into a `vector` without `isCut[u]` | Produces duplicate cut vertices when multiple child subtrees satisfy `low[v] >= tin[u]` | Mark `vector<bool> isCut(n, false)` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Tarjan's Bridges & Articulation Points | $O(V + E)$ | $O(V + E)$ |
| 2-Edge-Connected Components / Bridge Tree | $O(V + E)$ | $O(V + E)$ |
