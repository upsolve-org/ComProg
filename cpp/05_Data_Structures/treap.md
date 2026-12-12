# Treaps

A treap is a sequence you can cut and glue in $O(\log n)$. It moves, removes and reverses whole blocks, which neither an array nor a segment tree can do quickly.

## 1. A Tree with Random Priorities

Each node holds one element and a random priority. The tree keeps two rules:

- The elements read from left to right give the sequence.
- A parent has a higher priority than its children.

Because the priorities are random, the tree has the shape of a random search tree. Its expected depth is $O(\log n)$ for any input.

## 2. Split and Merge

Two short functions do everything:

- `split(t, k)` cuts the sequence into its first $k$ elements and the rest.
- `merge(a, b)` glues two sequences together. The root with the higher priority stays on top.

To work on elements $l \dots r$, split twice, change the middle part, and merge the three parts again.

## 3. Lazy Reversal

To reverse a block, swap the children of every node in it. Do not do that at once. Put a flag on the root of the block, and push the flag down when you go below that node, as in a lazy segment tree.

The program starts with $1, 2, \dots, n$. Each query `l r` reverses that block. It prints the final sequence.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int value, size = 1, left = 0, right = 0;
    unsigned priority;
    bool flip = false;
};

vector<Node> t(1);                       // node 0 is the empty tree

void push(int v) {
    if (!t[v].flip) return;
    swap(t[v].left, t[v].right);
    t[t[v].left].flip = !t[t[v].left].flip;
    t[t[v].right].flip = !t[t[v].right].flip;
    t[v].flip = false;
}

void update(int v) {
    t[v].size = t[t[v].left].size + 1 + t[t[v].right].size;
}

pair<int, int> split(int v, int k) {     // the first k elements, and the rest
    if (v == 0) return {0, 0};
    push(v);
    int leftSize = t[t[v].left].size;
    if (k <= leftSize) {
        auto [a, b] = split(t[v].left, k);
        t[v].left = b;
        update(v);
        return {a, v};
    }
    auto [a, b] = split(t[v].right, k - leftSize - 1);
    t[v].right = a;
    update(v);
    return {v, b};
}

int merge(int a, int b) {
    if (a == 0 || b == 0) return a + b;
    if (t[a].priority > t[b].priority) {
        push(a);
        t[a].right = merge(t[a].right, b);
        update(a);
        return a;
    }
    push(b);
    t[b].left = merge(a, t[b].left);
    update(b);
    return b;
}

void print(int v) {
    if (v == 0) return;
    push(v);
    print(t[v].left);
    cout << t[v].value << ' ';
    print(t[v].right);
}

int main() {
    int n, q;
    cin >> n >> q;
    mt19937 rng(chrono::steady_clock::now().time_since_epoch().count());
    t[0].size = 0;
    int root = 0;
    for (int i = 1; i <= n; i++) {
        Node node;
        node.value = i;
        node.priority = rng();
        t.push_back(node);
        root = merge(root, i);
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        auto [rest, after] = split(root, r);
        auto [before, block] = split(rest, l - 1);
        t[block].flip = !t[block].flip;
        root = merge(merge(before, block), after);
    }
    print(root);
    cout << '\n';
}
```

Example input:

```text
6 2
2 5
1 3
```

Example output:

```text
4 5 1 3 2 6
```

## 4. What Else It Can Do

- **Insert or delete at any position:** split and merge around it.
- **Move a block:** cut it out and glue it in elsewhere.
- **Sum or minimum of a range:** keep the value for the whole subtree in each node and update it together with the size.
- **An ordered set:** split by value instead of by position.

## 5. Do You Need It?

If you only need "how many elements are smaller than $x$", use an ordered set, or a Fenwick tree on sorted values. If only the final sequence matters and there are few queries, follow each position backwards through the queries instead.

## 6. Complexity

Each split and merge takes $O(\log n)$ on average. Building by merging one element at a time takes $O(n \log n)$. A treap in Python is too slow for $10^5$ queries, so use C++ there.
