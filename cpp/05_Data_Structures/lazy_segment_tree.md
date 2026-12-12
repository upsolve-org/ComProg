# Segment tree with lazy updates

A plain segment tree changes one element at a time. When an update touches a whole range, write it down at a few nodes and push it further only when you must.

## 1. The Idea

Each node stores two things:

- the answer for its range, always up to date;
- a **pending** update that its children have not heard about yet.

An update visits the same $O(\log n)$ nodes a query would. At a node fully inside the range, change its answer, add to its pending update, and stop. Before going below a node, push its pending update to both children and clear it.

The program handles `1 l r x`, which adds $x$ to every element of a range, and `2 l r`, which prints the sum of a range.

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<long long> sum, pending;

void apply(int node, int length, long long x) {
    sum[node] += x * length;
    pending[node] += x;
}

void push(int node, int l, int mid, int r) {
    apply(2 * node, mid - l, pending[node]);
    apply(2 * node + 1, r - mid, pending[node]);
    pending[node] = 0;
}

// Nodes cover l, ..., r - 1.
void add(int node, int l, int r, int from, int to, long long x) {
    if (to <= l || r <= from) return;
    if (from <= l && r <= to) {
        apply(node, r - l, x);
        return;
    }
    int mid = (l + r) / 2;
    push(node, l, mid, r);
    add(2 * node, l, mid, from, to, x);
    add(2 * node + 1, mid, r, from, to, x);
    sum[node] = sum[2 * node] + sum[2 * node + 1];
}

long long query(int node, int l, int r, int from, int to) {
    if (to <= l || r <= from) return 0;
    if (from <= l && r <= to) return sum[node];
    int mid = (l + r) / 2;
    push(node, l, mid, r);
    return query(2 * node, l, mid, from, to) + query(2 * node + 1, mid, r, from, to);
}

int main() {
    int n, q;
    cin >> n >> q;
    sum.resize(4 * n);
    pending.resize(4 * n);
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        add(1, 0, n, i, i + 1, x);
    }
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 1) {
            long long x;
            cin >> x;
            add(1, 0, n, l - 1, r, x);
        } else {
            cout << query(1, 0, n, l - 1, r) << '\n';
        }
    }
}
```

Example input:

```text
5 4
1 2 3 4 5
2 1 5
1 2 4 10
2 1 3
2 4 5
```

Example output:

```text
15
26
19
```

## 2. What to Define

For any pair of update and query you need three rules:

1. How does an update change the answer of a whole node? For "add $x$" and "sum", add $x$ times the length.
2. How do two pending updates combine? For "add", they add up.
3. What does "no update" look like? For "add", it is 0.

| Update | Query | Effect on a node |
|---|---|---|
| add $x$ | sum | $+\ x \cdot \text{length}$ |
| add $x$ | maximum | $+\ x$ |
| set to $x$ | sum | $x \cdot \text{length}$ |
| flip bits | number of ones | $\text{length} - \text{ones}$ |

## 3. Two Kinds of Updates Together

With both "set" and "add", the order matters. A new "set" erases a pending "add". A new "add" on top of a pending "set" changes the value that will be set. Write this rule on paper before you code it.

## 4. Common Bugs

- Forgetting to push before going down, in the query as well as in the update.
- Using a value as the "no update" mark that is also a legal update, such as 0 for "set to 0".
- Forgetting to multiply by the length.
- Sums that overflow 32 bits.

## 5. Do You Need It?

If all updates come before all queries, a difference array is enough. For "add to a range, read a sum", two Fenwick trees are shorter and faster.

## 6. Complexity

Each operation takes $O(\log n)$. The tree needs about $4n$ nodes.

Python is too slow for this tree at $2 \times 10^5$ updates and queries. Use C++ for limits that large.
