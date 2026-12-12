# Centroid decomposition

Divide and conquer on an array splits it in the middle. A tree has a middle too. Splitting there lets you count or search over all paths quickly.

## 1. The Centroid

The centroid is a vertex whose removal leaves no piece larger than half of the tree. Every tree has one. To find it, start anywhere and keep walking into the piece that is larger than half, until there is none.

## 2. The Method

1. Find the centroid $c$.
2. Handle every path that passes through $c$.
3. Remove $c$ and repeat in each remaining piece.

Every path is handled exactly once: at the first centroid that lies on it. Because the size at least halves each time, each vertex takes part in at most $\log_2 n + 1$ rounds.

## 3. Counting Paths of Length $k$

For a fixed centroid, collect the distances from it, one piece at a time. A vertex at distance $d$ pairs with every earlier vertex at distance $k - d$. Update the counts only after the whole piece is done. Otherwise you would pair two vertices of the same piece, whose path does not go through the centroid.

The program reads $n$, $k$ and the edges, and prints the number of pairs of vertices at distance exactly $k$.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u - 1].push_back(v - 1);
        adj[v - 1].push_back(u - 1);
    }

    vector<bool> removed(n, false);
    vector<int> parent(n), size(n), depth(n);
    // Lists a piece starting at s, parents before children.
    auto collect = [&](int s, int from, int d) {
        vector<int> order = {s};
        parent[s] = from;
        depth[s] = d;
        for (int i = 0; i < (int)order.size(); i++) {
            int u = order[i];
            for (int v : adj[u]) {
                if (v == parent[u] || removed[v]) continue;
                parent[v] = u;
                depth[v] = depth[u] + 1;
                order.push_back(v);
            }
        }
        return order;
    };

    long long answer = 0;
    vector<long long> count(n + 1, 0);
    vector<int> pieces = {0};
    while (!pieces.empty()) {
        int s = pieces.back();
        pieces.pop_back();
        vector<int> order = collect(s, -1, 0);
        int total = order.size(), centroid = s;
        for (int i = total - 1; i >= 0; i--) {
            int u = order[i];
            size[u] = 1;
            for (int v : adj[u]) {
                if (v != parent[u] && !removed[v]) size[u] += size[v];
            }
            if (2 * size[u] >= total) {  // the deepest such vertex is a centroid
                centroid = u;
                break;
            }
        }

        removed[centroid] = true;
        count[0] = 1;
        int deepest = 0;
        for (int start : adj[centroid]) {
            if (removed[start]) continue;
            vector<int> piece = collect(start, centroid, 1);
            for (int v : piece) {
                if (depth[v] <= k) answer += count[k - depth[v]];
            }
            for (int v : piece) {
                count[depth[v]]++;
                deepest = max(deepest, depth[v]);
            }
            pieces.push_back(start);
        }
        fill(count.begin(), count.begin() + deepest + 1, 0);
    }
    cout << answer << '\n';
}
```

Example input:

```text
5 2
1 2
2 3
3 4
2 5
```

Example output:

```text
4
```

After each centroid, clear only the counts you used. Clearing the whole array each time would cost $O(n^2)$.

## 4. The Centroid Tree

Let the parent of each centroid be the centroid of the round before. The new tree has depth at most $\log_2 n$. For any two vertices, the path between them goes through their lowest common ancestor in this new tree.

This answers questions such as "how far is the nearest red vertex?" while colors change. Each vertex updates its $O(\log n)$ ancestors, and a query looks at the same ancestors.

## 5. Practical Advice

- Mark removed centroids in an array, and skip them in every search.
- Use a loop instead of recursion for the searches. The pieces can be long paths.

## 6. Complexity

Each round looks at every vertex once, so the total is $O(n \log n)$.
