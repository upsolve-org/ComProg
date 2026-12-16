# Session Card: Recursion and Stacks

**Core rule:** Default Linux stacks (often 8 MB on local machines and some judges) hold only $\approx 8 \times 10^4$ to $1.5 \times 10^5$ recursive frames; on graphs or trees with $N \ge 2 \times 10^5$, either write an explicit `vector` stack with a saved `next[u]` edge cursor or confirm the judge grants a 256 MB stack.

## Stack Depth & Pattern Reference

| Situation | Depth Limit Risk | Recommended Plain C++20 Approach |
|---|---|---|
| Tree/graph path with $N = 2 \times 10^5$ | Stack overflow (SIGSEGV) on 8 MB stack | Explicit `vector` stack + `next[u]` cursor (or BFS order) |
| Tree DP (bottom-up post-order) | Needs children computed before parent | BFS/stack to build `order[]`, then loop `order` in reverse |
| Euler tour (`tin`, `tout`) without recursion | Needs entry and exit timestamps | Push `(u, 0)` on enter; pop & set `tout[u]` when `next[u] == adj[u].size()` |
| Small backtracking ($N \le 25$) | Negligible depth ($\le 25$ frames) | Plain function or C++20 self-passing lambda `auto dfs = [&](auto&& self, int i)` |
| Local Linux testing | Local `ulimit -s` is 8 MB even when CF is 256 MB | Run `ulimit -s unlimited` locally before testing line trees |

## Copy-Ready Plain C++20 Iterative Post-Order DFS & Euler Tour

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        --u; --v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    // Iterative DFS with per-node edge cursor: exact O(V + E), zero recursion
    vector<int> parent(n, -1), next_edge(n, 0), tin(n), tout(n), sub(n, 1);
    vector<int> st{0};
    int timer = 0;
    tin[0] = timer++;

    while (!st.empty()) {
        int u = st.back();
        if (next_edge[u] < (int)adj[u].size()) {
            int v = adj[u][next_edge[u]++];
            if (v == parent[u]) continue;
            parent[v] = u;
            tin[v] = timer++;
            st.push_back(v);
        } else {
            tout[u] = timer;  // subtree of u is half-open [tin[u], tout[u])
            st.pop_back();
            if (parent[u] != -1) sub[parent[u]] += sub[u];
        }
    }

    for (int i = 0; i < n; i++) {
        cout << i + 1 << ": [" << tin[i] << ", " << tout[i] << ") sub=" << sub[i] << '\n';
    }
}
```

## Bug vs. Fix

**1. Re-scanning `adj[u]` from index 0 on every stack revisit turns DFS into $O(N^2)$ TLE:**

```cpp
// BUG: on a star graph, revisiting root u scans all previous children every time -> O(N^2)
while (!st.empty()) {
    int u = st.back();
    bool pushed = false;
    for (int v : adj[u]) {
        if (!seen[v]) { seen[v] = 1; st.push_back(v); pushed = true; break; }
    }
    if (!pushed) st.pop_back();
}

// FIX: maintain next_edge[u] so every adjacency entry is inspected at most once -> O(V + E)
if (next_edge[u] < (int)adj[u].size()) {
    int v = adj[u][next_edge[u]++];
    if (!seen[v]) { seen[v] = 1; st.push_back(v); }
} else {
    st.pop_back();
}
```

**2. Huge local arrays inside a recursive function blow up the stack in just $10^3$ calls:**

```cpp
// BUG: 4 KB local array per call * 2000 depth = 8 MB -> instant SIGSEGV
void dfs(int u) {
    int local_buf[1000];
    // ...
}

// FIX: keep scratch buffers outside recursion (or switch to iterative stack)
vector<int> shared_buf(1000);
```

**3. Capturing a recursive lambda via `std::function` adds virtual-call overhead:**

```cpp
// BUG: std::function heap-allocates and prevents inlining on 2e5 calls
function<void(int, int)> dfs = [&](int u, int p) { /* ... */ };

// FIX: zero-overhead generic self-parameter lambda (C++14/20)
auto dfs = [&](auto&& self, int u, int p) -> void {
    for (int v : adj[u]) if (v != p) self(self, v, u);
};
```

## Pre-Submission Reminders

- Always test tree algorithms on a **chain/line graph** ($1-2-3-\dots-N$) and a **star graph** ($1$ connected to $2\dots N$); chains expose stack overflow, stars expose $O(\text{deg}^2)$ bugs.
- For pure Tree DP where only parent-child order matters, a 10-line BFS `order` array traversed in reverse (`for (int i = n - 1; i >= 0; i--)`) is even shorter than an explicit DFS stack.
