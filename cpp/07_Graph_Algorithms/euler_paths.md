# Euler Paths, Euler Circuits, and Hierholzer's Algorithm

An **Euler path** traverses every **edge** of a graph exactly once; an **Euler circuit** does the same while starting and ending at the same vertex. Unlike Hamiltonian paths (NP-hard), Euler paths and circuits admit simple degree-parity criteria and linear $O(V + E)$ construction via **Hierholzer's algorithm**.

---

## Existence Criteria and Algorithm Choice Guide

| Graph Type | Goal | Degree Condition | Connectivity Condition | Start Vertex |
|---|---|---|---|---|
| **Undirected** | Euler Circuit | Every vertex has **even** degree | All vertices with $\deg(v) > 0$ lie in one component | Any vertex with $\deg(v) > 0$ (or required start) |
| **Undirected** | Euler Path | Exactly **0** or **2** vertices have odd degree | All vertices with $\deg(v) > 0$ lie in one component | One of the odd-degree vertices (if 2); else any $\deg(v) > 0$ |
| **Directed** | Euler Circuit | $\text{in}(v) = \text{out}(v)$ for every $v$ | All non-isolated vertices lie in one strongly connected component | Any vertex with $\text{out}(v) > 0$ |
| **Directed** | Euler Path | All $\text{in} = \text{out}$, OR one $s$ with $\text{out}(s) - \text{in}(s) = 1$ and one $t$ with $\text{in}(t) - \text{out}(t) = 1$ | Verified automatically by `path.size() == m + 1` | Unique $s$ with $\text{out}(s) - \text{in}(s) = 1$ (if any); else any $\text{out}(v) > 0$ |

> **Hierholzer vs Fleury:** Fleury tests bridge status at each step ($O(E^2)$). **Hierholzer's algorithm** uses a current-edge pointer `ptr[u]` and constructs the exact walk in $O(V + E)$.

---

## Formal Proofs and Structural Properties

### 1. Degree Parity and Non-Isolated Connectivity

**Necessity:** Every pass through an intermediate vertex consumes $2$ incident undirected edges (or $1$ incoming and $1$ outgoing directed edge). Only distinct endpoints $s \ne t$ can have odd degree (undirected) or imbalance $\pm 1$ (directed).

**Non-Isolated Connectivity:** Degree conditions alone fail on disconnected edge components (such as two disjoint triangles where every vertex has degree $2$). Meanwhile, **isolated vertices** ($\deg(v) = 0$) carry no edges and do not disqualify a graph. Checking the degree conditions plus `(int)path.size() == m + 1` after Hierholzer is both necessary and sufficient for every case (including parallel edges and self-loops).

### 2. Hierholzer's Algorithm and Cycle Splicing Proof

Maintain an explicit stack `st = {start}`, a current-edge pointer `ptr[u] = 0`, and an output list `circuit`:
1. Let `u = st.back()`. Skip any already-used edges by advancing `ptr[u]`.
2. If `ptr[u] < adj[u].size()`: mark that edge used, increment `ptr[u]`, and push its destination `v` onto `st`.
3. Otherwise: `u` has no unused edges left — pop `u` and append `u` to `circuit`.
4. Reverse `circuit` at the end.

**Why it works:** Starting from $s$, parity ensures the initial walk can only run out of edges at the mandatory finish vertex $t$ (or $s$ for a circuit). Every remaining unused edge now forms an Eulerian subgraph where every vertex has even degree (or $\text{in} = \text{out}$). As the stack unwinds, any vertex $u$ that still has unused edges initiates a closed sub-circuit returning to $u$. Recording vertices in postorder and reversing splices every sub-circuit cleanly into the main walk at $u$.

### 3. Why `ptr[u]` Is Mandatory for $O(V + E)$

Consider a star of $E/2$ two-edge loops attached to vertex `0`. Vertex `0` has degree $E$ and is visited $E/2$ times on the stack.
- Scanning `adj[0]` from index `0` on every visit takes $\Theta(E^2)$ time -> **TLE!**
- Maintaining `ptr[u]` (which never resets) guarantees each entry in `adj[u]` is inspected **at most once**, keeping total runtime strictly $O(V + E)$.

### 4. Application: De Bruijn Sequences

To build a cyclic string of length $\Sigma^k$ containing every length-$k$ string over an alphabet of size $\Sigma$ exactly once, form a directed graph whose vertices are all $\Sigma^{k-1}$ strings of length $k - 1$, with an edge labeled $c$ from $s$ to $\text{suffix}_{k-2}(s) + c$. Every vertex has $\text{in} = \text{out} = \Sigma$, and a single run of directed Hierholzer outputs the sequence in $O(\Sigma^k)$.

---

## Worked Step-by-Step Dry Run (Directed Euler Circuit)

Take 4 vertices (`0..3`) with 5 directed edges:
`adj[0] = {1}`, `adj[1] = {3, 2}`, `adj[2] = {1}`, `adj[3] = {0}`. Every vertex has `in == out`.
Start with `st = {0}`, `ptr = {0, 0, 0, 0}`, `circuit = {}`:
1. `0 -> 1` (`ptr[0]=1`): `st = {0, 1}`.
2. `1 -> 3` (`ptr[1]=1`): `st = {0, 1, 3}`.
3. `3 -> 0` (`ptr[3]=1`): `st = {0, 1, 3, 0}`.
4. `0` stuck -> pop `0`, `circuit = {0}`.
5. `3` stuck -> pop `3`, `circuit = {0, 3}`.
6. `1` still has edge `1 -> 2` (`ptr[1]=2`): `st = {0, 1, 2}`.
7. `2 -> 1` (`ptr[2]=1`): `st = {0, 1, 2, 1}`.
8. `1` stuck -> pop `1`, `circuit = {0, 3, 1}`.
9. `2` stuck -> pop `2`, `circuit = {0, 3, 1, 2}`.
10. `1` stuck -> pop `1`, `circuit = {0, 3, 1, 2, 1}`.
11. `0` stuck -> pop `0`, `circuit = {0, 3, 1, 2, 1, 0}`.

Reverse `circuit`: **`0 -> 1 -> 2 -> 1 -> 3 -> 0`** (`size == 6 == m + 1`).

---

## C++20 Implementation

This program implements linear-time iterative Hierholzer for both undirected graphs (using `used[eid]` for parallel edges and self-loops) and directed graphs.

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> eulerUndirected(
    int n, const vector<pair<int, int>>& edges, bool requireCircuit = false, int fixedStart = -1
) {
    int m = (int)edges.size();
    vector<vector<pair<int, int>>> adj(n);
    vector<int> deg(n, 0);
    for (int i = 0; i < m; i++) {
        auto [u, v] = edges[i];
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
        ++deg[u];
        ++deg[v];
    }

    vector<int> odd;
    for (int i = 0; i < n; i++) {
        if (deg[i] & 1) odd.push_back(i);
    }
    if (requireCircuit && !odd.empty()) return {};
    if (!requireCircuit && odd.size() != 0 && odd.size() != 2) return {};
    if (m == 0) return {fixedStart == -1 ? 0 : fixedStart};

    int start = fixedStart;
    if (start != -1) {
        if (!odd.empty() && start != odd[0] && start != odd[1]) return {};
    } else if (!odd.empty()) {
        start = odd[0];
    } else {
        for (int i = 0; i < n; i++) {
            if (deg[i] > 0) {
                start = i;
                break;
            }
        }
    }

    vector<int> ptr(n, 0), st = {start}, path;
    vector<bool> used(m, false);
    path.reserve(m + 1);

    while (!st.empty()) {
        int u = st.back();
        while (ptr[u] < (int)adj[u].size() && used[adj[u][ptr[u]].second]) {
            ++ptr[u];
        }
        if (ptr[u] < (int)adj[u].size()) {
            auto [v, eid] = adj[u][ptr[u]++];
            used[eid] = true;
            st.push_back(v);
        } else {
            path.push_back(u);
            st.pop_back();
        }
    }

    if ((int)path.size() != m + 1) return {}; // Disconnected edge components
    reverse(path.begin(), path.end());
    return path;
}

vector<int> eulerDirected(int n, const vector<pair<int, int>>& edges, bool requireCircuit = false) {
    int m = (int)edges.size();
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0), outdeg(n, 0);
    for (auto [u, v] : edges) {
        adj[u].push_back(v);
        ++outdeg[u];
        ++indeg[v];
    }

    int startNode = -1, endNode = -1;
    for (int i = 0; i < n; i++) {
        int diff = outdeg[i] - indeg[i];
        if (diff == 1) {
            if (startNode != -1) return {};
            startNode = i;
        } else if (diff == -1) {
            if (endNode != -1) return {};
            endNode = i;
        } else if (diff != 0) {
            return {};
        }
    }
    if (requireCircuit && (startNode != -1 || endNode != -1)) return {};
    if ((startNode == -1) != (endNode == -1)) return {};
    if (m == 0) return {0};

    int start = startNode;
    if (start == -1) {
        for (int i = 0; i < n; i++) {
            if (outdeg[i] > 0) {
                start = i;
                break;
            }
        }
    }

    vector<int> ptr(n, 0), st = {start}, path;
    path.reserve(m + 1);
    while (!st.empty()) {
        int u = st.back();
        if (ptr[u] < (int)adj[u].size()) {
            st.push_back(adj[u][ptr[u]++]);
        } else {
            path.push_back(u);
            st.pop_back();
        }
    }

    if ((int)path.size() != m + 1) return {};
    reverse(path.begin(), path.end());
    return path;
}

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges) {
        cin >> u >> v;
        --u;
        --v;
    }

    vector<int> path = eulerUndirected(n, edges, true, 0);
    if (path.empty()) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (int i = 0; i < (int)path.size(); i++) {
        cout << path[i] + 1 << (i + 1 == (int)path.size() ? '\n' : ' ');
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Missing `ptr[u]` (re-scanning `adj[u]` from 0) | Degrades to $O(E^2)$ on high-degree vertices | Advance `ptr[u]` monotonically (or `pop_back()` from `adj[u]`) |
| Skipping `(int)path.size() != m + 1` | Accepts disconnected graphs whose degrees happen to match | Always require `path.size() == m + 1` |
| Using `std::set` to erase reverse undirected edges | Costs $O(E \log E)$ and silently drops parallel edges unless `multiset` is used | Store `{neighbor, edge_id}` and mark `used[edge_id] = true` in $O(1)$ |
| Forgetting `reverse(path.begin(), path.end())` | Prints directed Euler paths backwards | Always reverse the postorder vector before outputting |
| Starting at vertex `0` unconditionally | Fails if vertex `0` is isolated while all edges lie in another component | Pick `start` from odd-degree / imbalance-1 vertex, else first vertex with `deg > 0` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Hierholzer (Undirected, `ptr[]` + `used[]`) | $O(V + E)$ | $O(V + E)$ |
| Hierholzer (Directed, `ptr[]`) | $O(V + E)$ | $O(V + E)$ |
| Fleury's Algorithm (for comparison) | $O(E^2)$ | $O(V + E)$ |
