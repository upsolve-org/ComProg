# Segment Tree

A **Segment Tree** maintains an array $a[0 \dots N-1]$ under point updates and range queries over any **associative monoid** in $O(\log N)$ time per operation and $O(N)$ build time. Unlike a Fenwick Tree, it supports non-invertible operations (`min`, `max`, `gcd`, max subarray sum, matrix product) and enables **$O(\log N)$ tree walking** to replace $O(\log^2 N)$ binary-search-over-queries.

---

## 1. Monoid Algebra and Tree Geometry

A Segment Tree requires a **monoid** $(S, \oplus, e)$:

1. **Associativity:** $(x \oplus y) \oplus z = x \oplus (y \oplus z)$.
2. **Identity $e$:** $x \oplus e = e \oplus x = x$.

Commutativity is **not** required. For non-commutative merges (such as matrix multiplication or maximum subarray sum `(sum, pref, suff, best)`), left-child values must always appear on the left of right-child values.

### Why Queries Visit $O(\log N)$ Nodes

At any level of the tree, at most two nodes can partially overlap the query range $[l, r)$ (one containing $l$, one containing $r$). Every node strictly between them is fully covered and stops recursing immediately. Over $\lceil \log_2 N \rceil + 1$ levels, at most $4 \lceil \log_2 N \rceil = O(\log N)$ nodes are visited.

### Memory Sizing: `2 * N` Iterative vs `4 * N` Recursive

- **Iterative (`2 * N`):** Leaves live at `[n, 2n)`, internal nodes at `[1, n)`. Zero recursion, half the memory, and ~2x faster in C++20.
- **Recursive (`4 * N`):** Splitting `[lo, hi)` at `mid = (lo + hi) / 2` with children `2 * v` and `2 * v + 1` can place leaves at depth $\lceil \log_2 N \rceil + 1$ when $N$ is not a power of 2. With $P = 2^{\lceil \log_2 N \rceil} < 2N$, the maximum node index is strictly less than $2P < 4N$. Always size recursive trees to `4 * n`.

---

## 2. Worked Step-by-Step Dry Run

Let $a = [5, 2, 8, 1, 9, 3]$ ($N = 6$) in an iterative `2 * N` max tree (`tree[6..11] = a`):

- `tree[5] = max(tree[10], tree[11]) = max(9, 3) = 9` (covers `a[4..5]`)
- `tree[4] = max(tree[8], tree[9]) = max(8, 1) = 8` (covers `a[2..3]`)
- `tree[3] = max(tree[6], tree[7]) = max(5, 2) = 5` (covers `a[0..1]`)
- `tree[2] = max(tree[4], tree[5]) = max(8, 9) = 9` (covers `a[2..5]`)
- `tree[1] = max(tree[2], tree[3]) = max(9, 5) = 9` (covers `a[0..5]`)

Trace **query `[1, 5)`** (`a[1..4] = [2, 8, 1, 9]`):

| Step | `l` | `r` | Action on `l` | Action on `r` | `res_l` | `res_r` |
|---|---|---|---|---|---|---|
| Init | $1 + 6 = 7$ | $5 + 6 = 11$ | — | — | $-\infty$ | $-\infty$ |
| 1 | 7 (odd) | 11 (odd) | `res_l = merge(res_l, tree[7]=2)`, `l=8` | `r=10`, `res_r = merge(tree[10]=9, res_r)` | $2$ | $9$ |
| Shift | $4$ | $5$ | — | — | $2$ | $9$ |
| 2 | 4 (even) | 5 (odd) | none | `r=4`, `res_r = merge(tree[4]=8, res_r)` | $2$ | $9$ |
| Shift | $2$ | $2$ | stop (`l == r`) | — | $2$ | $9$ |

Final answer: `merge(res_l, res_r) = max(2, 9) = 9`. Keeping `res_l` and `res_r` separate preserves strict left-to-right operand order for non-commutative monoids.

---

## 3. Iterative Segment Tree (Non-Commutative Monoid: Max Subarray Sum)

This template demonstrates a non-commutative struct monoid (`Node`) in a zero-overhead iterative tree.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    long long sum, pref, suff, best;
};

Node make_leaf(long long x) {
    long long pos = max(0LL, x);
    return {x, pos, pos, pos};
}

Node merge_node(const Node& a, const Node& b) {
    return {
        a.sum + b.sum,
        max(a.pref, a.sum + b.pref),
        max(b.suff, b.sum + a.suff),
        max({a.best, b.best, a.suff + b.pref})
    };
}

struct IterativeSegTree {
    int n;
    vector<Node> tree;
    Node id{0, 0, 0, 0};

    explicit IterativeSegTree(const vector<long long>& a) : n((int)a.size()), tree(2 * n, id) {
        for (int i = 0; i < n; i++) tree[n + i] = make_leaf(a[i]);
        for (int i = n - 1; i >= 1; i--) tree[i] = merge_node(tree[2 * i], tree[2 * i + 1]);
    }

    void update(int pos, long long val) {
        int i = pos + n;
        tree[i] = make_leaf(val);
        for (i >>= 1; i > 0; i >>= 1) tree[i] = merge_node(tree[2 * i], tree[2 * i + 1]);
    }

    Node query(int l, int r) const { // [l, r)
        Node res_l = id, res_r = id;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if (l & 1) res_l = merge_node(res_l, tree[l++]);
            if (r & 1) res_r = merge_node(tree[--r], res_r);
        }
        return merge_node(res_l, res_r);
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    IterativeSegTree st(a);
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int pos;
            long long val;
            cin >> pos >> val;
            st.update(pos - 1, val);
        } else {
            int l, r;
            cin >> l >> r;
            cout << st.query(l - 1, r).best << '\n';
        }
    }
}
```

---

## 4. Recursive Segment Tree with $O(\log N)$ Tree Walking

**Problem:** Given `l` and `x`, find the smallest index $i \ge l$ with $a[i] \ge x$ (or `-1`).

Instead of $O(\log^2 N)$ binary search + range max query, walk straight down the tree:
1. Prune if `hi <= ql` or `tree[v] < x`.
2. If `lo + 1 == hi`, return `lo`.
3. Try the left child; only enter the right child if the left returns `-1`.

Every completely contained node with `tree[v] >= x` immediately descends along a single root-to-leaf path without backtracking, bounding total visits by $O(\log N)$.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct MaxSegTree {
    int n;
    vector<long long> tree;

    explicit MaxSegTree(const vector<long long>& a) : n((int)a.size()), tree(4 * max(1, n), LLONG_MIN) {
        if (n > 0) build(1, 0, n, a);
    }

    void build(int v, int lo, int hi, const vector<long long>& a) {
        if (lo + 1 == hi) {
            tree[v] = a[lo];
            return;
        }
        int mid = (lo + hi) / 2;
        build(2 * v, lo, mid, a);
        build(2 * v + 1, mid, hi, a);
        tree[v] = max(tree[2 * v], tree[2 * v + 1]);
    }

    void update(int v, int lo, int hi, int pos, long long val) {
        if (lo + 1 == hi) {
            tree[v] = val;
            return;
        }
        int mid = (lo + hi) / 2;
        if (pos < mid) update(2 * v, lo, mid, pos, val);
        else update(2 * v + 1, mid, hi, pos, val);
        tree[v] = max(tree[2 * v], tree[2 * v + 1]);
    }

    // Smallest index i >= ql with a[i] >= x, or -1 if none exists.
    int first_at_least(int v, int lo, int hi, int ql, long long x) const {
        if (hi <= ql || tree[v] < x) return -1;
        if (lo + 1 == hi) return lo;
        int mid = (lo + hi) / 2;
        int left_ans = first_at_least(2 * v, lo, mid, ql, x);
        if (left_ans != -1) return left_ans;
        return first_at_least(2 * v + 1, mid, hi, ql, x);
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    MaxSegTree st(a);
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int pos;
            long long val;
            cin >> pos >> val;
            st.update(1, 0, n, pos, val);
        } else {
            int ql;
            long long x;
            cin >> ql >> x;
            cout << st.first_at_least(1, 0, n, ql, x) << '\n';
        }
    }
}
```

Example input:

```text
6 4
5 2 8 1 9 3
2 1 7
2 3 9
1 4 4
2 3 9
```

Example output:

```text
2
4
-1
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Sizing recursive tree to `2 * n` | Non-power-of-two $N$ accesses indices up to almost $4N$ | Always allocate `4 * n` for recursive trees |
| Merging both sides into one `res` in iterative query | Breaks non-commutative operations (right nodes end up on the left) | Maintain separate `res_l` and `res_r` |
| Wrong identity value (`0` for `min`/`max`) | Fails on negative or all-positive arrays | Use `LLONG_MAX` / `LLONG_MIN` |
| Using `int` for sums or subarray totals | $2 \times 10^5 \times 10^9$ overflows 32-bit `int` | Store sums in `long long` |
| Off-by-one between `[l, r]` and `[l, r)` | Inconsistent `mid` split causes infinite recursion or missed leaf | Stick strictly to half-open `[lo, hi)` |

| Operation | Iterative (`2 * N`) | Recursive (`4 * N`) |
|---|---|---|
| Build | $O(N)$ | $O(N)$ |
| Point Update | $O(\log N)$ | $O(\log N)$ |
| Range Query | $O(\log N)$ | $O(\log N)$ |
| Tree Walk (`first_at_least`) | $O(\log N)$ (power-of-2 base) | $O(\log N)$ |
| Memory | $O(2N)$ | $O(4N)$ |
