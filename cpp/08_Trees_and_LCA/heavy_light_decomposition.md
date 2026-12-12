# Heavy-light decomposition

A segment tree answers questions about a range of an array. Heavy-light decomposition cuts a tree into chains, so that a path in the tree becomes a few ranges of one array.

## 1. The Cut

For each vertex, call the child with the largest subtree its **heavy** child. Following heavy children gives chains. Every other edge is **light**.

When you go down a light edge, the subtree size drops to less than half. So any path from the root crosses at most $\log_2 n$ light edges, and any path in the tree touches $O(\log n)$ chains.

## 2. Positions

Give each vertex a position so that every chain takes consecutive places: visit the heavy child first. Each subtree also becomes one range, so subtree queries come for free.

## 3. A Path Query

While $u$ and $v$ are on different chains, take the one whose chain starts deeper, answer for the range from the top of its chain to it, and jump to the parent of the top. When both are on the same chain, answer for the range between them.

The program keeps a value on each vertex. Query `1 v x` sets the value of $v$, and query `2 u v` prints the largest value on the path from $u$ to $v$.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> value(n);
    for (auto& x : value) cin >> x;
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u - 1].push_back(v - 1);
        adj[v - 1].push_back(u - 1);
    }

    vector<int> parent(n, -1), depth(n, 0), size(n, 1), heavy(n, -1), order = {0};
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) {
            if (v == parent[u]) continue;
            parent[v] = u;
            depth[v] = depth[u] + 1;
            order.push_back(v);
        }
    }
    for (int i = n - 1; i > 0; i--) {
        int v = order[i], p = parent[v];
        size[p] += size[v];
        if (heavy[p] == -1 || size[v] > size[heavy[p]]) heavy[p] = v;
    }

    vector<int> top(n), pos(n);
    int next = 0;
    for (int u : order) {                // start a chain at the root and below light edges
        if (parent[u] != -1 && heavy[parent[u]] == u) continue;
        for (int v = u; v != -1; v = heavy[v]) {
            top[v] = u;
            pos[v] = next++;
        }
    }

    vector<long long> tree(2 * n);
    for (int v = 0; v < n; v++) tree[n + pos[v]] = value[v];
    for (int i = n - 1; i > 0; i--) tree[i] = max(tree[2 * i], tree[2 * i + 1]);
    auto rangeMax = [&](int l, int r) {  // both ends included
        long long best = LLONG_MIN;
        for (l += n, r += n + 1; l < r; l /= 2, r /= 2) {
            if (l % 2 == 1) best = max(best, tree[l++]);
            if (r % 2 == 1) best = max(best, tree[--r]);
        }
        return best;
    };

    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int v;
            long long x;
            cin >> v >> x;
            int i = n + pos[v - 1];
            tree[i] = x;
            for (i /= 2; i > 0; i /= 2) tree[i] = max(tree[2 * i], tree[2 * i + 1]);
        } else {
            int u, v;
            cin >> u >> v;
            u--, v--;
            long long best = LLONG_MIN;
            while (top[u] != top[v]) {
                if (depth[top[u]] < depth[top[v]]) swap(u, v);
                best = max(best, rangeMax(pos[top[u]], pos[u]));
                u = parent[top[u]];
            }
            if (pos[u] > pos[v]) swap(u, v);
            best = max(best, rangeMax(pos[u], pos[v]));
            cout << best << '\n';
        }
    }
}
```

Example input:

```text
5 4
1 5 2 4 3
1 2
1 3
3 4
3 5
2 2 4
2 4 5
1 3 9
2 2 4
```

Example output:

```text
5
4
9
```

In the final range, the vertex with the smaller position is the lowest common ancestor. So this also answers LCA queries, without extra memory.

## 4. Values on Edges

Store the value of an edge at its lower vertex. On the final chain, skip the topmost vertex, because its edge leads out of the path.

## 5. When You Do Not Need It

- If no values change, binary lifting is shorter.
- If you only ask for sums on paths and change single vertices, an Euler tour with a Fenwick tree works in $O(\log n)$.

Use heavy-light decomposition when values change and you need a maximum, or when a whole path changes at once.

## 6. Complexity

Building takes $O(n)$. A path query takes $O(\log^2 n)$: $O(\log n)$ chains, with one segment tree query each.
