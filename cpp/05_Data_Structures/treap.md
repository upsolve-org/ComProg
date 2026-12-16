# Treap (Randomized BST & Implicit Treap)

A **Treap** (Tree + Heap) is a randomized balanced binary search tree whose entire functionality comes from two recursive functions: **`split`** and **`merge`**.

When keys are replaced by implicit positions (subtree sizes), an **Implicit Treap** supports **insert/erase at arbitrary index, cut-and-paste of subarrays, lazy range reversal `[l, r]`, and range aggregate queries** in **$O(\log N)$ expected time** — tasks impossible for a standard Segment Tree.

---

## 1. Invariants and Proof of $O(\log N)$ Expected Height

Every node holds a value `val`, subtree size `sz`, and random priority `prio`. Two invariants always hold:

1. **In-Order (BST) Invariant:** Reading the tree in-order gives the exact current sequence (or sorted keys in a keyed Treap).
2. **Max-Heap Invariant:** Every parent has higher priority than its children (`prio[v] > prio[left[v]]` and `prio[v] > prio[right[v]]`).

### Proof of $O(\log N)$ Expected Depth

**Uniqueness:** Given $N$ elements with distinct priorities $p_1, \dots, p_N$, the Treap shape is **unique** — the highest-priority element must be the root, recursively splitting left and right. Therefore its distribution is identical to a **Random BST** built by inserting elements in decreasing order of priority (a uniformly random permutation), regardless of how adversarial the query sequence is.

**Indicator-Variable Proof:** Fix position $j \in \{1, \dots, N\}$. Another node $i \ne j$ is a proper ancestor of $j$ if and only if $p_i$ is the **strict maximum** among all $|i - j| + 1$ priorities in the closed interval between $i$ and $j$. Since priorities are i.i.d. uniform, every element in that interval has equal probability of winning:
$$\Pr(i \text{ is an ancestor of } j) = \frac{1}{|i - j| + 1}.$$
By linearity of expectation:
$$\mathbb{E}[\text{depth}(j)] = \sum_{i \ne j} \frac{1}{|i - j| + 1} = \sum_{d=1}^{j-1} \frac{1}{d + 1} + \sum_{d=1}^{N-j} \frac{1}{d + 1} < 2 H_N - 2 = O(\log N).$$
Moreover, the maximum height across all $N$ nodes stays $O(\log N)$ with high probability.

---

## 2. Split, Merge, and Lazy Reversal

### `split(v, k)` — Cut First `k` Elements

1. If `v == 0`, return `{0, 0}`.
2. Call **`push(v)` FIRST** (if `rev` is pending, `left` and `right` are still swapped!).
3. Let `left_sz = t[t[v].left].sz`.
4. If `k <= left_sz`, split `t[v].left` by `k`, reattach the right piece to `t[v].left`, call `pull(v)`, and return `{a, v}`.
5. Otherwise split `t[v].right` by `k - left_sz - 1`, reattach the left piece to `t[v].right`, call `pull(v)`, and return `{v, b}`.

### `merge(a, b)` — Concatenate `a` Before `b`

1. If `a == 0 || b == 0`, return `a + b`.
2. Whoever has higher priority stays on top: call `push` on that root, recursively merge its inner child with the other tree, call `pull`, and return it.

### The 3-Way Split Pattern on 1-Based `[l, r]`

```cpp
auto [rest, after] = split(root, r);
auto [before, mid] = split(rest, l - 1);
// Operate on mid in O(1):
//   Reverse [l, r]:     if (mid) t[mid].rev ^= true;
//   Query sum [l, r]:   long long ans = t[mid].sum;
//   Cut-and-paste end:  root = merge(merge(before, after), mid);
root = merge(merge(before, mid), after);
```

---

## 3. Worked Step-by-Step Dry Run

Initial sequence: `[1, 2, 3, 4, 5, 6]`.

1. **Reverse `[2, 5]`:**
   - `split(root, 5)` $\to$ `rest = [1, 2, 3, 4, 5]`, `after = [6]`.
   - `split(rest, 1)` $\to$ `before = [1]`, `mid = [2, 3, 4, 5]`.
   - Flip `t[mid].rev ^= true` ($O(1)$). Logical sequence of `mid` is `[5, 4, 3, 2]`.
   - Re-merge $\to$ logical sequence `[1, 5, 4, 3, 2, 6]`.
2. **Reverse `[1, 3]`:**
   - `split(root, 3)`: descending into `mid` calls `push(mid)` **before** reading `t[t[mid].left].sz`, swapping `mid`'s children and pushing `rev` down one level. The split cleanly separates `[1, 5, 4]` from `[3, 2, 6]`.
   - `split(rest, 0)` $\to$ `before = 0`, `mid = [1, 5, 4]`.
   - Flip `t[mid].rev ^= true` $\to$ logical `[4, 5, 1]`.
   - Re-merge $\to$ **`[4, 5, 1, 3, 2, 6]`**.

---

## 4. Complete C++20 Implementation (Flat Pool Implicit Treap: Reverse + Sum)

Using a flat `vector<Node>` with sentinel node `0` (`sz = 0, sum = 0`) eliminates pointer overhead and avoids `nullptr` dereference bugs — just guard child indices before mutating `rev` so node `0` stays clean! Always use `mt19937` (never `rand()`, which only has 15 bits on Windows).

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    long long val = 0;
    long long sum = 0;
    int sz = 0;
    int left = 0;
    int right = 0;
    uint32_t prio = 0;
    bool rev = false;
};

struct ImplicitTreap {
    vector<Node> t;
    mt19937 rng;
    int root = 0;

    explicit ImplicitTreap(int reserve_n = 0)
        : t(1), rng((uint32_t)chrono::steady_clock::now().time_since_epoch().count()) {
        // t[0] is the empty sentinel with sz = 0, sum = 0, rev = false.
        t.reserve(reserve_n + 1);
    }

    int new_node(long long val) {
        int id = (int)t.size();
        t.push_back({val, val, 1, 0, 0, rng(), false});
        return id;
    }

    void pull(int v) {
        if (!v) return;
        int l = t[v].left, r = t[v].right;
        t[v].sz = t[l].sz + 1 + t[r].sz;
        t[v].sum = t[l].sum + t[v].val + t[r].sum;
    }

    void push(int v) {
        if (!v || !t[v].rev) return;
        swap(t[v].left, t[v].right);
        if (t[v].left) t[t[v].left].rev = !t[t[v].left].rev;
        if (t[v].right) t[t[v].right].rev = !t[t[v].right].rev;
        t[v].rev = false;
    }

    // Split v into (first k elements, remaining elements).
    pair<int, int> split(int v, int k) {
        if (!v) return {0, 0};
        push(v);
        int left_sz = t[t[v].left].sz;
        if (k <= left_sz) {
            auto [a, b] = split(t[v].left, k);
            t[v].left = b;
            pull(v);
            return {a, v};
        }
        auto [a, b] = split(t[v].right, k - left_sz - 1);
        t[v].right = a;
        pull(v);
        return {v, b};
    }

    int merge(int a, int b) {
        if (!a || !b) return a + b;
        if (t[a].prio > t[b].prio) {
            push(a);
            t[a].right = merge(t[a].right, b);
            pull(a);
            return a;
        }
        push(b);
        t[b].left = merge(a, t[b].left);
        pull(b);
        return b;
    }

    void push_back(long long val) {
        root = merge(root, new_node(val));
    }

    void reverse_range(int l, int r) { // 1-based inclusive [l, r]
        auto [rest, after] = split(root, r);
        auto [before, mid] = split(rest, l - 1);
        if (mid) t[mid].rev = !t[mid].rev;
        root = merge(merge(before, mid), after);
    }

    long long range_sum(int l, int r) { // 1-based inclusive [l, r]
        auto [rest, after] = split(root, r);
        auto [before, mid] = split(rest, l - 1);
        long long ans = t[mid].sum;
        root = merge(merge(before, mid), after);
        return ans;
    }

    void dump(int v, vector<long long>& out) {
        if (!v) return;
        push(v);
        dump(t[v].left, out);
        out.push_back(t[v].val);
        dump(t[v].right, out);
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    ImplicitTreap treap(n);
    for (int i = 1; i <= n; i++) treap.push_back(i);

    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 1) treap.reverse_range(l, r);
        else cout << treap.range_sum(l, r) << '\n';
    }

    vector<long long> seq;
    seq.reserve(n);
    treap.dump(treap.root, seq);
    for (int i = 0; i < n; i++) {
        cout << seq[i] << (i + 1 == n ? '\n' : ' ');
    }
}
```

Example input (`1 l r` reverses `[l, r]`, `2 l r` prints sum of `[l, r]`, then prints final sequence):

```text
6 3
1 2 5
2 1 3
1 1 3
```

Example output:

```text
10
4 5 1 3 2 6
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Checking `t[t[v].left].sz` before `push(v)` in `split` | Pending reversal puts the logical left subtree in `right` | Always call `push(v)` first in `split`, `merge`, and traversal |
| `nullptr` dereference or dirty sentinel `t[0]` | Accessing `node->left->sz` without null guard, or flipping `t[0].rev` | Use sentinel `0` with `sz = 0` AND guard `if (child)` before toggling `rev` |
| Using `rand()` for priorities | `RAND_MAX = 32767` on Windows causes frequent priority ties | Always use 32-bit `mt19937` (or `mt19937_64`) |
| Missing `pull(v)` after mutating children | Subtree `sz` and `sum` become stale immediately | Call `pull(v)` after every child assignment in `split` and `merge` |
| Splitting `l - 1` first and then `r` instead of `r - l + 1` | Removing the first `l - 1` nodes shifts remaining indices by `l - 1` | Split at `r` first, then `l - 1` (or `l - 1`, then `r - l + 1`) |

| Operation | Expected Time | Space |
|---|---|---|
| Build ($N$ merges) | $O(N \log N)$ | $O(N)$ |
| `split` / `merge` | $O(\log N)$ expected | $O(1)$ |
| Insert / Erase / Cut-and-Paste | $O(\log N)$ expected | $O(1)$ per node |
| Range Reverse / Range Sum / Range Lazy | $O(\log N)$ expected | $O(1)$ |
