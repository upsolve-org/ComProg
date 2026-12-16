# Sparse Table

A **Sparse Table** preprocesses a **static** array $a[0 \dots N-1]$ in $O(N \log N)$ time and memory so any range query for an **idempotent** associative operation (`min`, `max`, `gcd`, bitwise `&`, bitwise `|`) runs in **$O(1)$** worst-case time.

---

## 1. Power-of-Two DP and the Idempotence Theorem

Define `st[j][i]` as the aggregate over the $2^j$ elements starting at $i$:
$$\text{st}[j][i] = \bigoplus_{t = i}^{i + 2^j - 1} a[t] \qquad \bigl(0 \le j \le \lfloor \log_2 N \rfloor,\; 0 \le i \le N - 2^j\bigr).$$

Base case `st[0][i] = a[i]`, transition:
$$\text{st}[j][i] = \text{st}[j - 1][i] \;\oplus\; \text{st}[j - 1][i + 2^{j-1}].$$

### Why $O(1)$ Overlap Queries Require Idempotence

An associative operator $\oplus$ is **idempotent** iff $x \oplus x = x$ for all $x$ (`min`, `max`, `gcd`, `&`, `|`).

**Proof of Coverage:** For any query $[l, r)$ of length $L = r - l \ge 1$, set $j = \lfloor \log_2 L \rfloor$. Then $2^j \le L < 2^{j+1}$, so:
1. $l + 2^j \le r$ and $r - 2^j \ge l$ (both blocks stay inside $[l, r)$).
2. $r - 2^j = l + L - 2^j < l + 2^j$ (the two blocks overlap or touch).

Hence $[l, l + 2^j) \cup [r - 2^j, r) = [l, r)$. Because $\oplus$ is idempotent, counting elements in the overlap $[r - 2^j, l + 2^j)$ twice leaves the result unchanged:
$$\text{query}(l, r) = \text{st}[j][l] \;\oplus\; \text{st}[j][r - 2^j].$$

### $O(\log N)$ Disjoint Query for Non-Idempotent Operations

For non-idempotent associative operations (`+`, `^`, `*`, matrix multiplication), overlapping blocks corrupt the answer.
- If the operation is invertible (`+`, `^`), use **Prefix Sums** ($O(1)$ query, $O(N)$ memory).
- If it is non-invertible and non-idempotent (e.g., matrix product), decompose $L = r - l$ into **disjoint** powers of two in $O(\log N)$: loop $j$ from $K$ down to $0$; if $l + 2^j \le r$, combine `st[j][l]` into `ans` and advance $l \mathrel{+}= 2^j$.

### Precomputed `lg[]` Array

Precompute `lg[1] = 0; lg[i] = lg[i >> 1] + 1;` for $i = 2 \dots N$. It is portable across all C++ compilers, runs in a single L1-cached array read, and avoids floating-point rounding bugs in `(int)log2(len)`. (On GCC/Clang, `bit_width((unsigned)len) - 1` from C++20 `<bit>` or `__lg(len)` is also exact and $O(1)$.)

---

## 2. Worked Step-by-Step Dry Run

Array $a = [5, 2, 8, 1, 9, 3]$ ($N = 6$) with range **minimum**:

| Level $j$ (len $2^j$) | `i=0` | `i=1` | `i=2` | `i=3` | `i=4` | `i=5` |
|---|---|---|---|---|---|---|
| `j=0` (len 1) | `5` `[0..1)` | `2` `[1..2)` | `8` `[2..3)` | `1` `[3..4)` | `9` `[4..5)` | `3` `[5..6)` |
| `j=1` (len 2) | `2` `[0..2)` | `2` `[1..3)` | `1` `[2..4)` | `1` `[3..5)` | `3` `[4..6)` | — |
| `j=2` (len 4) | `1` `[0..4)` | `1` `[1..5)` | `1` `[2..6)` | — | — | — |

1. **Overlap $O(1)$ RMQ on `[0, 5)`** (`a[0..4] = [5, 2, 8, 1, 9]`):
   - $L = 5$, `j = lg[5] = 2`, $2^j = 4$.
   - `min(st[2][0], st[2][5 - 4]) = min(st[2][0], st[2][1]) = min(1, 1) = 1`.
2. **Disjoint $O(\log N)$ Sum Query on `[0, 5)`**:
   - `j = 2`: `0 + 4 <= 5` $\to$ merge `st[2][0]` (`[0..4)`), `l = 4`.
   - `j = 1`: `4 + 2 > 5` $\to$ skip.
   - `j = 0`: `4 + 1 <= 5` $\to$ merge `st[0][4]` (`[4..5)`), `l = 5`.

---

## 3. Complete C++20 Implementation (RMQ + Precomputed `lg[]` + Disjoint Query)

Store level `j` as the **outer** dimension `st[j][i]` so building row `j` streams sequentially through row `j - 1` (far better cache locality than `st[i][j]`).

```cpp
#include <bits/stdc++.h>
using namespace std;

template <class T, class Op>
struct SparseTable {
    int n, K;
    vector<int> lg;
    vector<vector<T>> st;
    Op op;

    SparseTable(const vector<T>& a, Op op) : n((int)a.size()), lg(n + 1, 0), op(op) {
        for (int i = 2; i <= n; i++) lg[i] = lg[i >> 1] + 1;
        K = n > 0 ? lg[n] + 1 : 0;
        st.assign(K, {});
        if (n == 0) return;
        st[0] = a;
        for (int j = 1; j < K; j++) {
            int half = 1 << (j - 1);
            int len = n - (1 << j) + 1;
            st[j].resize(len);
            for (int i = 0; i < len; i++) {
                st[j][i] = op(st[j - 1][i], st[j - 1][i + half]);
            }
        }
    }

    // O(1) overlap query on half-open [l, r) for idempotent op.
    T query(int l, int r) const {
        int j = lg[r - l];
        return op(st[j][l], st[j][r - (1 << j)]);
    }

    // O(log N) disjoint query on [l, r) for any associative op.
    T query_disjoint(int l, int r, T identity) const {
        T ans = identity;
        for (int j = K - 1; j >= 0; j--) {
            int step = 1 << j;
            if (l + step <= r) {
                ans = op(ans, st[j][l]);
                l += step;
            }
        }
        return ans;
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& x : a) cin >> x;

    auto min_op = [](int x, int y) { return min(x, y); };
    SparseTable<int, decltype(min_op)> rmq(a, min_op);

    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << rmq.query(l - 1, r) << '\n';
    }
}
```

Example input (1-based inclusive queries):

```text
6 3
5 2 8 1 9 3
1 3
3 5
5 6
```

Example output:

```text
2
1
3
```

---

## 4. Binary Lifting on GCD and $O(1)$ LCA

### Finding the Longest Range with $\gcd(l \dots r) \ge g$ in $O(\log N)$

Walk `j` from `K - 1` down to `0`, maintaining current position `pos = l` and running `cur = 0`. Whenever `pos + (1 << j) <= n` and `std::gcd(cur, st[j][pos]) >= g`, update `cur = std::gcd(cur, st[j][pos])` and advance `pos += (1 << j)`.

**Key Fact:** Fixing $l$ and sweeping $r$ rightward, $\gcd(a[l \dots r])$, bitwise AND, and bitwise OR change at most $O(\log V)$ times (each change divides GCD by $\ge 2$ or clears/sets at least one bit). Combining this with binary lifting counts subarrays with a given GCD/AND/OR in $O(N \log N \log V)$.

### $O(1)$ Lowest Common Ancestor (LCA)

Store `(depth[u], u)` along an Euler tour of length $2N - 1$. The LCA of $u$ and $v$ is the minimum pair in `[first[u], first[v] + 1)` — answered in **$O(1)$** by a Sparse Table.

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Using `query()` on `+`, `^`, `*` | Overlap double-counts the middle segment | Use Prefix Sums for `+`/`^`, or `query_disjoint()` for semigroups |
| Using `(int)log2(r - l)` | Floating-point inaccuracy near powers of 2 | Use precomputed `lg[]` or `std::bit_width` / `__lg` |
| Laying out `st[i][j]` instead of `st[j][i]` | Strided memory access causes cache misses during build | Always keep `j` as the outer dimension `st[j][i]` |
| Memory limit at $N = 10^6$ | $20 \times 10^6$ `long long` entries = 160 MB (320 MB if $2N$) | Use `int` when values fit in 32 bits, or switch to a Segment Tree |
| Empty range `l == r` | `lg[0]` is invalid and `r - (1 << 0)` underflows | Ensure `l < r` before calling `query(l, r)` |

| Operation | Idempotent (`min`/`max`/`gcd`/`&`/`\|`) | Non-Idempotent Associative |
|---|---|---|
| Build Time | $O(N \log N)$ | $O(N \log N)$ |
| Query Time | $O(1)$ | $O(\log N)$ (`query_disjoint`) |
| Point Update | Not supported | Not supported |
| Memory | $O(N \log N)$ | $O(N \log N)$ |
