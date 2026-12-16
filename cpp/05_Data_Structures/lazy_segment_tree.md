# Lazy Segment Tree

A **Lazy Segment Tree** supports both **range updates** (range add, range assign, range multiply, affine $ax + b$, bit flip) and **range queries** in $O(\log N)$ time per operation. Instead of updating all $O(N)$ leaves in a range, it stamps a deferred update **tag** onto the $O(\log N)$ maximal covered nodes and pushes tags down only when a future traversal must inspect their children.

---

## 1. Tag Composition Algebra

Every Lazy Segment Tree consists of a data monoid $(S, \oplus, e)$ and an update-tag monoid $(F, \circ, \text{id})$ acting on $S$. Before coding, write down four rules:

1. **Identity tag $\text{id}$:** changes nothing.
2. **Apply tag $f$ to node summary:** updates `tree[v]` over `len` elements in $O(1)$.
3. **Tag composition $f_{\text{new}} \circ f_{\text{old}}$:** merges a newer tag onto an existing pending tag on the same node.
4. **Distributivity:** applying $f$ to a node equals applying $f$ to both children and combining.

| Update | Query | Effect on Node (`len`) | Composition ($f_{\text{new}} \circ f_{\text{old}}$) | Identity |
|---|---|---|---|---|
| Add $+b$ | Sum | `sum += b * len` | $b_1 + b_2$ | $0$ |
| Add $+b$ | Min / Max | `val += b` | $b_1 + b_2$ | $0$ |
| Assign $= c$ | Sum | `sum = c * len` | $c_{\text{new}}$ (discards old) | `has_set = false` |
| Flip bits (`XOR 1`) | Count of 1s | `ones = len - ones` | `old ^ new` | `false` |
| Affine $x \mapsto a x + b$ | Sum | `sum = a * sum + b * len` | $(a_2 a_1,\; a_2 b_1 + b_2)$ | $(1, 0)$ |

### Unifying Range Assign and Range Add via Affine Tags $(a, b)$

When a problem mixes **range assign** and **range add** (or range multiply), writing ad-hoc `has_assign` + `lazy_add` branches is error-prone. Instead, encode every update as an affine function $x \mapsto a x + b$:

- **Range assign** ($x \leftarrow c$): $(a, b) = (0, c)$.
- **Range add** ($x \leftarrow x + d$): $(a, b) = (1, d)$.
- **Range multiply** ($x \leftarrow m \cdot x$): $(a, b) = (m, 0)$.
- **Identity (no pending tag):** $(a, b) = (1, 0)$.

Composing a new tag $(a_2, b_2)$ after an existing tag $(a_1, b_1)$ yields:
$$a_2(a_1 x + b_1) + b_2 = (a_2 a_1)\,x + (a_2 b_1 + b_2).$$
Check the interaction automatically:
- Assign $(0, c)$ after Add $(1, d)$ gives $(0, c)$ — erases the pending add.
- Add $(1, d)$ after Assign $(0, c)$ gives $(0, c + d)$ — shifts the pending assignment.
- Assigning `0` is $(0, 0) \ne (1, 0)$, so there is zero sentinel collision!

### The Push-Down Invariant

Every node obeys one invariant before and after every call:

> **`tree[v]` is ALWAYS up-to-date** (incorporating `v`'s own tag). **`lazy[v]` stores deferred updates already applied to `v`, NOT YET applied to `v`'s children.**

Therefore, **`push(v)` MUST execute strictly BEFORE recursing into `2 * v` or `2 * v + 1` in BOTH `update` and `query`**:
- Omitting `push` in `query` reads stale child summaries.
- Omitting `push` in `update` lets a newer update land on a child before the parent's older tag is pushed down, inverting chronological order!

---

## 2. Worked Step-by-Step Dry Run (Affine Lazy Tree)

Array $a = [1, 2, 3, 4]$ ($N = 4$). Each node shows `(sum, mul, add)`:

```text
Initial:
v=1 [0..4): (10, 1, 0)
  v=2 [0..2): (3, 1, 0)  -> v=4 [0..1): (1, 1, 0), v=5 [1..2): (2, 1, 0)
  v=3 [2..4): (7, 1, 0)  -> v=6 [2..3): (3, 1, 0), v=7 [3..4): (4, 1, 0)
```

| Step | Operation | Trace | Key Node States `(sum, mul, add)` |
|---|---|---|---|
| 1 | Assign `[0, 3) = 5`, tag `(0, 5)` | `v=1` partial $\to$ `push(1)` (id). `v=2` `[0..2)` **fully covered**: `sum = 0*3 + 5*2 = 10`, tag `(0, 5)`, **return** (`v=4, 5` untouched). `v=3` partial $\to$ `v=6` `[2..3)` **fully covered**: `(5, 0, 5)`. Pull up: `v=3` sum `5 + 4 = 9`, `v=1` sum `10 + 9 = 19`. | `v=1 (19,1,0)`, `v=2 (10,0,5)`, `v=4 (1,1,0)` (stale), `v=6 (5,0,5)` |
| 2 | Add `[1, 4) += 2`, tag `(1, 2)` | `v=1` partial $\to$ `v=2` partial $\to$ **`push(2)` pushes `(0, 5)` to `v=4, 5` first** (`v=4, 5` become `(5, 0, 5)`, `v=2` resets to `(1, 0)`). Then `v=5` `[1..2)` applies `(1, 2)` $\to$ `(7, 0, 7)`. `v=3` `[2..4)` **fully covered**: `sum = 9 + 2*2 = 13`, tag `(1, 2)`. Pull up: `v=2` sum `5 + 7 = 12`, `v=1` sum `12 + 13 = 25`. | `v=4 (5,0,5)`, `v=5 (7,0,7)`, `v=3 (13,1,2)` |
| 3 | Query sum `[0, 3)` | `v=2` `[0..2)` fully covered $\to$ `12`. `v=3` partial $\to$ **`push(3)` pushes `(1, 2)` to `v=6, 7`** (`v=6` becomes `5 + 2 = 7`, `v=7` becomes `4 + 2 = 6`). `v=6` `[2..3)` returns `7`. | Answer = `12 + 7 = 19`. Actual array `[5, 7, 7, 6]` has `[0, 3)` sum `19`. |

---

## 3. Range Add + Range Sum (Minimal Template)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct LazyAddSegTree {
    int n;
    vector<long long> sum, lazy;

    explicit LazyAddSegTree(const vector<long long>& a)
        : n((int)a.size()), sum(4 * max(1, n), 0), lazy(4 * max(1, n), 0) {
        if (n > 0) build(1, 0, n, a);
    }

    void build(int v, int lo, int hi, const vector<long long>& a) {
        if (lo + 1 == hi) {
            sum[v] = a[lo];
            return;
        }
        int mid = (lo + hi) / 2;
        build(2 * v, lo, mid, a);
        build(2 * v + 1, mid, hi, a);
        sum[v] = sum[2 * v] + sum[2 * v + 1];
    }

    void apply(int v, int len, long long delta) {
        sum[v] += delta * len;
        lazy[v] += delta;
    }

    void push(int v, int lo, int mid, int hi) {
        if (lazy[v] == 0) return;
        apply(2 * v, mid - lo, lazy[v]);
        apply(2 * v + 1, hi - mid, lazy[v]);
        lazy[v] = 0;
    }

    void update(int v, int lo, int hi, int ql, int qr, long long delta) {
        if (qr <= lo || hi <= ql) return;
        if (ql <= lo && hi <= qr) {
            apply(v, hi - lo, delta);
            return;
        }
        int mid = (lo + hi) / 2;
        push(v, lo, mid, hi);
        update(2 * v, lo, mid, ql, qr, delta);
        update(2 * v + 1, mid, hi, ql, qr, delta);
        sum[v] = sum[2 * v] + sum[2 * v + 1];
    }

    long long query(int v, int lo, int hi, int ql, int qr) {
        if (qr <= lo || hi <= ql) return 0;
        if (ql <= lo && hi <= qr) return sum[v];
        int mid = (lo + hi) / 2;
        push(v, lo, mid, hi);
        return query(2 * v, lo, mid, ql, qr) + query(2 * v + 1, mid, hi, ql, qr);
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    LazyAddSegTree st(a);
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 1) {
            long long x;
            cin >> x;
            st.update(1, 0, n, l - 1, r, x);
        } else {
            cout << st.query(1, 0, n, l - 1, r) << '\n';
        }
    }
}
```

---

## 4. Affine Lazy Segment Tree (Assign + Add + Multiply Modulo $M$)

This handles CSES Range Updates and Sums (set `MOD = 0` or remove `% MOD` for exact 64-bit sums) and AtCoder Library's Range Affine Range Sum (`MOD = 998244353`).

```cpp
#include <bits/stdc++.h>
using namespace std;

struct AffineLazySegTree {
    static constexpr long long MOD = 998244353;
    int n;
    vector<long long> sum, mul, add;

    explicit AffineLazySegTree(const vector<long long>& a)
        : n((int)a.size()),
          sum(4 * max(1, n), 0),
          mul(4 * max(1, n), 1),
          add(4 * max(1, n), 0) {
        if (n > 0) build(1, 0, n, a);
    }

    void build(int v, int lo, int hi, const vector<long long>& a) {
        if (lo + 1 == hi) {
            sum[v] = (a[lo] % MOD + MOD) % MOD;
            return;
        }
        int mid = (lo + hi) / 2;
        build(2 * v, lo, mid, a);
        build(2 * v + 1, mid, hi, a);
        sum[v] = (sum[2 * v] + sum[2 * v + 1]) % MOD;
    }

    void apply(int v, int len, long long a, long long b) {
        sum[v] = (sum[v] * a + b * len) % MOD;
        mul[v] = (mul[v] * a) % MOD;
        add[v] = (add[v] * a + b) % MOD;
    }

    void push(int v, int lo, int mid, int hi) {
        if (mul[v] == 1 && add[v] == 0) return;
        apply(2 * v, mid - lo, mul[v], add[v]);
        apply(2 * v + 1, hi - mid, mul[v], add[v]);
        mul[v] = 1;
        add[v] = 0;
    }

    void update(int v, int lo, int hi, int ql, int qr, long long a, long long b) {
        if (qr <= lo || hi <= ql) return;
        if (ql <= lo && hi <= qr) {
            apply(v, hi - lo, a, b);
            return;
        }
        int mid = (lo + hi) / 2;
        push(v, lo, mid, hi);
        update(2 * v, lo, mid, ql, qr, a, b);
        update(2 * v + 1, mid, hi, ql, qr, a, b);
        sum[v] = (sum[2 * v] + sum[2 * v + 1]) % MOD;
    }

    long long query(int v, int lo, int hi, int ql, int qr) {
        if (qr <= lo || hi <= ql) return 0;
        if (ql <= lo && hi <= qr) return sum[v];
        int mid = (lo + hi) / 2;
        push(v, lo, mid, hi);
        return (query(2 * v, lo, mid, ql, qr) + query(2 * v + 1, mid, hi, ql, qr)) % MOD;
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    AffineLazySegTree st(a);
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 0) { // affine x -> b*x + c on [l, r)
            long long b, c;
            cin >> b >> c;
            st.update(1, 0, n, l, r, b, c);
        } else {
            cout << st.query(1, 0, n, l, r) << '\n';
        }
    }
}
```

Example input (`0 l r b c` applies `x -> b*x + c` on `[l, r)`, `1 l r` queries sum on `[l, r)`):

```text
4 4
1 2 3 4
0 0 3 0 5
0 1 4 1 2
1 0 3
1 0 4
```

Example output:

```text
19
25
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Forgotten `push()` in `query()` | Child nodes still miss ancestor's pending tag | Always call `push()` before descending in BOTH `update` and `query` |
| Sentinel `0` for "no assign" | Range-assign `0` is silently ignored | Use a separate `bool has_assign`, or affine `(mul, add)` with identity `(1, 0)` |
| Missing `* len` on range sum | Adds `b` once per node instead of once per leaf | Multiply `b` by `(hi - lo)` in `apply` |
| Overflow on `b * len` or `sum` | `int * int` overflows 32 bits | Keep `sum`, `mul`, `add`, `b` as `long long` |
| Array size `2 * n` | Recursive tree accesses indices up to almost `4 * n` | Always size arrays to `4 * n` |

| Operation | Time | Space |
|---|---|---|
| Build | $O(N)$ | $O(4N)$ |
| Range Update (Add / Assign / Affine) | $O(\log N)$ | $O(4N)$ |
| Range Query | $O(\log N)$ | $O(4N)$ |
