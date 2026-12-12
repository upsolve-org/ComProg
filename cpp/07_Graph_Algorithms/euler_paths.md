# Euler paths and circuits

An Euler path uses every edge exactly once. An Euler circuit also ends where it started. Do not confuse them with a Hamiltonian path, which visits every vertex once and is much harder to find.

## 1. When Does One Exist?

All edges must lie in one connected piece. Then count:

| | Circuit | Path |
|---|---|---|
| Undirected | every degree is even | exactly two vertices have an odd degree |
| Directed | in-degree equals out-degree everywhere | the start has one extra edge out, the end has one extra edge in |

The reason is simple: each time the path passes through a vertex, it uses one edge to come in and one to go out.

## 2. Hierholzer's Algorithm

Walk along unused edges until you are stuck. You can only get stuck at the end of the path. Then step back. Each time you step back from a vertex, add it to the answer. If that vertex still has unused edges, the walk continues from there and its detour lands in the right place.

The program reads an undirected graph and prints an Euler path, or -1. The vertices come out in reverse order, which is also a valid path.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> adj(n);          // (neighbour, edge number)
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        u--, v--;
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
    }

    int start = -1, odd = 0;
    for (int v = 0; v < n; v++) {
        if (adj[v].size() % 2 == 1) {
            odd++;
            if (odd == 1) start = v;
        }
    }
    for (int v = 0; v < n && start == -1; v++) {
        if (!adj[v].empty()) start = v;
    }
    if (start == -1) start = 0;

    vector<bool> used(m, false);
    vector<int> path = {start}, answer;
    while (!path.empty()) {
        int u = path.back();
        while (!adj[u].empty() && used[adj[u].back().second]) adj[u].pop_back();
        if (adj[u].empty()) {
            answer.push_back(u);
            path.pop_back();
        } else {
            auto [v, id] = adj[u].back();
            adj[u].pop_back();
            used[id] = true;
            path.push_back(v);
        }
    }

    if (odd > 2 || (int)answer.size() != m + 1) {
        cout << -1 << '\n';
        return 0;
    }
    for (int v : answer) cout << v + 1 << ' ';
    cout << '\n';
}
```

Example input:

```text
4 5
1 2
2 3
3 1
3 4
4 1
```

Example output:

```text
3 2 1 3 4 1
```

Two details matter:

- Mark edges as used, not vertices. Give each edge a number so that both directions share it.
- Remove each edge from its list when you look at it. Otherwise a vertex with many edges is scanned again and again, and the time becomes quadratic.

## 3. Check Connectivity at the End

There is no need for a separate search. If the answer has fewer than $m + 1$ vertices, some edges were never reached, so no Euler path exists.

## 4. Where It Appears

- **Words that chain together.** Each word is an edge from its first letter to its last.
- **Strings with every short pattern.** Each pattern of length $k$ is an edge between its first $k-1$ and last $k-1$ letters.
- **Giving directions to edges** so that each vertex has as many in as out. Join the odd vertices to one extra vertex, then follow an Euler circuit.

## 5. Complexity

Every edge is looked at twice, so the time is $O(n + m)$.
