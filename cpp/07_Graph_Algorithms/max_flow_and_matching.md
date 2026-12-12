# Network flow and matching

Think of edges as pipes with a capacity. How much water can go from a source $s$ to a sink $t$? Many problems that mention neither water nor pipes turn into this question.

## 1. The Idea

Find a path from $s$ to $t$ with room left on every edge, and push as much as fits. For each edge you use, add the same amount of room in the opposite direction. That lets a later path undo a bad choice. When no path is left, the flow is as large as possible.

## 2. Dinic's Algorithm

Repeat until $t$ cannot be reached:

1. Run a BFS from $s$ and give each vertex its distance.
2. Run depth-first searches that only go to vertices one step farther. Keep a pointer for each vertex so that a dead edge is never tried twice.

The program reads $n$, $m$ and $m$ directed edges with capacities. It prints the maximum flow from vertex 1 to vertex $n$.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Edge {
    int to;
    long long room;
};

vector<Edge> edges;
vector<vector<int>> adj;
vector<int> dist, at;

void addEdge(int u, int v, long long capacity) {
    adj[u].push_back(edges.size());
    edges.push_back({v, capacity});
    adj[v].push_back(edges.size());
    edges.push_back({u, 0});
}

bool bfs(int s, int t) {
    fill(dist.begin(), dist.end(), -1);
    dist[s] = 0;
    queue<int> q;
    q.push(s);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int i : adj[u]) {
            if (edges[i].room > 0 && dist[edges[i].to] == -1) {
                dist[edges[i].to] = dist[u] + 1;
                q.push(edges[i].to);
            }
        }
    }
    return dist[t] != -1;
}

long long dfs(int u, int t, long long limit) {
    if (u == t) return limit;
    for (; at[u] < (int)adj[u].size(); at[u]++) {
        int i = adj[u][at[u]], v = edges[i].to;
        if (edges[i].room == 0 || dist[v] != dist[u] + 1) continue;
        long long pushed = dfs(v, t, min(limit, edges[i].room));
        if (pushed > 0) {
            edges[i].room -= pushed;
            edges[i ^ 1].room += pushed;
            return pushed;
        }
    }
    return 0;
}

int main() {
    int n, m;
    cin >> n >> m;
    adj.resize(n);
    dist.resize(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long capacity;
        cin >> u >> v >> capacity;
        addEdge(u - 1, v - 1, capacity);
    }
    long long flow = 0;
    while (bfs(0, n - 1)) {
        at.assign(n, 0);
        while (long long pushed = dfs(0, n - 1, LLONG_MAX)) flow += pushed;
    }
    cout << flow << '\n';
}
```

Example input:

```text
4 5
1 2 3
1 3 2
2 3 5
2 4 2
3 4 3
```

Example output:

```text
5
```

Edges are stored in pairs, so the opposite of edge `i` is always `i ^ 1`.

## 3. Minimum Cut

A cut is a set of edges whose removal separates $s$ from $t$. The smallest total capacity of a cut equals the maximum flow. To find one, take the vertices you can still reach from $s$ at the end. The cut consists of the edges that leave this set.

## 4. Matching

You have workers and jobs, and each worker can do some of the jobs. To pair up as many as possible, connect $s$ to every worker, every worker to the jobs they can do, and every job to $t$, all with capacity 1. The maximum flow is the number of pairs. On such graphs Dinic's algorithm takes $O(m \sqrt{n})$.

In any graph with two sides:

- the smallest set of vertices that touches every edge has the same size as the largest matching;
- the largest set of vertices with no edge between them has size $n$ minus the largest matching.

## 5. How to Recognize a Flow Problem

- Small limits, with $n$ up to a few hundred or a few thousand.
- Each item is used a limited number of times.
- You choose a set to keep, and pay for every pair that gets separated. That is a minimum cut.
- A limit on a vertex: split it into an "in" and an "out" vertex joined by an edge with that capacity.

## 6. Complexity

Dinic's algorithm takes $O(n^2 m)$ in the worst case. In practice it is far faster. Python is slow for flow, so write large cases in C++.
