# Connectivity when edges come and go

A disjoint set union handles new edges easily, but it cannot remove one. If you may read all queries before answering, there are two ways around this.

## 1. Only Removals: Go Backwards

Read everything, remove all the edges that will be removed, and process the queries from last to first. Each removal becomes an insertion, which is what a disjoint set union does well.

## 2. Both: Split Time into a Tree

Each edge is present from the moment it is added until it is removed. Build a segment tree over time, and put each edge into the $O(\log q)$ nodes that cover its lifetime.

Then walk the tree from the root. On entering a node, join the edges stored there. On leaving it, undo them. At a leaf, exactly the edges that exist at that moment are joined.

## 3. A Disjoint Set That Can Undo

Remember each change on a stack. To undo, restore the last one. This forbids path compression, because it changes too many parents at once. Joining the smaller set into the larger one is enough to keep every `find` at $O(\log n)$.

The program handles three kinds of queries: `+ u v` adds an edge, `- u v` removes it, and `?` asks for the number of connected components.

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> parent_, size_;
vector<pair<int, int>> history;          // (child, parent) of each join
int components;

int find(int v) {
    while (parent_[v] != v) v = parent_[v];
    return v;
}

void join(int a, int b) {
    a = find(a), b = find(b);
    if (a == b) return;
    if (size_[a] > size_[b]) swap(a, b);
    parent_[a] = b;
    size_[b] += size_[a];
    history.push_back({a, b});
    components--;
}

void undoTo(size_t length) {
    while (history.size() > length) {
        auto [a, b] = history.back();
        history.pop_back();
        parent_[a] = a;
        size_[b] -= size_[a];
        components++;
    }
}

vector<vector<pair<int, int>>> tree;
vector<bool> asked;

void addEdge(int node, int l, int r, int from, int to, pair<int, int> e) {
    if (to <= l || r <= from) return;
    if (from <= l && r <= to) {
        tree[node].push_back(e);
        return;
    }
    int mid = (l + r) / 2;
    addEdge(2 * node, l, mid, from, to, e);
    addEdge(2 * node + 1, mid, r, from, to, e);
}

void walk(int node, int l, int r) {
    size_t before = history.size();
    for (auto [u, v] : tree[node]) join(u, v);
    if (r - l == 1) {
        if (asked[l]) cout << components << '\n';
    } else {
        int mid = (l + r) / 2;
        walk(2 * node, l, mid);
        walk(2 * node + 1, mid, r);
    }
    undoTo(before);
}

int main() {
    int n, q;
    cin >> n >> q;
    components = n;
    parent_.resize(n);
    iota(parent_.begin(), parent_.end(), 0);
    size_.assign(n, 1);
    tree.resize(4 * q);
    asked.resize(q);
    map<pair<int, int>, int> since;      // edge -> time it was added
    for (int i = 0; i < q; i++) {
        char type;
        cin >> type;
        if (type == '?') {
            asked[i] = true;
            continue;
        }
        int u, v;
        cin >> u >> v;
        pair<int, int> e = {min(u, v) - 1, max(u, v) - 1};
        if (type == '+') {
            since[e] = i;
        } else {
            addEdge(1, 0, q, since[e], i, e);
            since.erase(e);
        }
    }
    for (auto [e, start] : since) addEdge(1, 0, q, start, q, e);
    walk(1, 0, q);
}
```

Example input:

```text
3 7
?
+ 1 2
?
+ 2 3
?
- 1 2
?
```

Example output:

```text
3
2
1
2
```

An edge that is never removed lives until the end.

## 4. The Same Trick Elsewhere

This method works for any structure that can add quickly and undo, but cannot delete:

- checking whether a graph has two sides, by storing the parity of the path to the parent;
- a knapsack whose items come and go;
- a set of vectors under XOR.

## 5. Complexity

Each edge goes to $O(\log q)$ nodes, and each join takes $O(\log n)$. The total is $O(q \log q \log n)$.
