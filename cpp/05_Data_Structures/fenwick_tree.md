# Fenwick Tree (Binary Indexed Tree / BIT)

A **Fenwick Tree** (Binary Indexed Tree) maintains prefix aggregates over a 1-based array $a[1 \dots N]$ in $O(\log N)$ time and $O(N)$ memory with an exceptionally small constant factor. For any invertible operation (`+`, `^`), a Fenwick Tree is shorter, uses half the memory, and has better cache locality than a Segment Tree.

---

## 1. Binary Bit-Responsibility (`i & -i`)

In two's complement arithmetic, $-i = (\sim i) + 1$. Every trailing `0` of $i$ flips to `1`, the lowest `1` flips to `0`, and adding `1` propagates a carry to restore exactly that lowest set bit:
$$\text{lowbit}(i) = i \mathbin{\&} (-i) = 2^{k}, \quad k = \text{ctz}(i).$$

Each cell `bit[i]` ($1 \le i \le N$) stores the sum of the half-open interval of length $\text{lowbit}(i)$ ending at $i$:
$$\text{bit}[i] = \sum_{j = i - \text{lowbit}(i) + 1}^{i} a[j].$$

Bit-responsibility layout for $N = 8$:

```text
Index i  Binary  lowbit(i)  Interval covered by bit[i]
-------------------------------------------------------
1        0001    1          [1, 1]   = a[1]
2        0010    2          [1, 2]   = a[1..2]
3        0011    1          [3, 3]   = a[3]
4        0100    4          [1, 4]   = a[1..4]
5        0101    1          [5, 5]   = a[5]
6        0110    2          [5, 6]   = a[5..6]
7        0111    1          [7, 7]   = a[7]
8        1000    8          [1, 8]   = a[1..8]

bit[8]: [===============================================]  (1..8)
bit[4]: [=====================]                            (1..4)
bit[2]: [=========]            bit[6]: [=========]         (1..2), (5..6)
bit[1]: [=]  bit[3]: [=]       bit[5]: [=]  bit[7]: [=]
```

### Why `i -= i & -i` and `i += i & -i` Work

- **Query (`i -= i & -i`):** Stepping from $i$ to $i - \text{lowbit}(i)$ peels off the interval $(i - \text{lowbit}(i), i]$ and repeats on the remaining prefix. The intervals are disjoint and cover $[1, i]$ in $\text{popcount}(i) \le \lfloor \log_2 N \rfloor + 1$ steps.
- **Update (`i += i & -i`):** An index $j$ contains $i$ iff $j - \text{lowbit}(j) < i \le j$. Repeatedly adding $\text{lowbit}(i)$ carries into the lowest higher `0`-bit, generating every covering ancestor in ascending order in $\le \lfloor \log_2 N \rfloor + 1$ steps.
- **$O(N)$ Build:** Each cell $i$ has a single immediate parent $p = i + (i \mathbin{\&} (-i))$. Adding `bit[i]` into `bit[p]` for $i = 1 \dots N$ initializes the tree in $O(N)$ time.

---

## 2. Worked Step-by-Step Dry Run

Start with 1-based $a = [3, 1, 4, 1, 5, 9, 2, 6]$:

| Index $i$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| $a[i]$ | 3 | 1 | 4 | 1 | 5 | 9 | 2 | 6 |
| Covered | `[1..1]` | `[1..2]` | `[3..3]` | `[1..4]` | `[5..5]` | `[5..6]` | `[7..7]` | `[1..8]` |
| `bit[i]` | 3 | 4 | 4 | 9 | 5 | 14 | 2 | 31 |

1. **`add(3, +2)`** ($a[3]: 4 \to 6$):
   - $i = 3$: `bit[3]` becomes $6$; $i \leftarrow 3 + 1 = 4$.
   - $i = 4$: `bit[4]` becomes $11$; $i \leftarrow 4 + 4 = 8$.
   - $i = 8$: `bit[8]` becomes $33$; $i \leftarrow 16 > 8$, stop.
2. **`prefix(7)`**:
   - `bit[7] + bit[6] + bit[4] = 2 + 14 + 11 = 27`.
3. **`kth(12)`** (smallest $i$ with $\text{prefix}(i) \ge 12$, `pos = 0`, `k = 12`):
   - `step = 8`: `bit[8] = 33 >= 12` $\to$ skip.
   - `step = 4`: `bit[4] = 11 < 12` $\to$ `pos = 4`, `k = 12 - 11 = 1`.
   - `step = 2`: `bit[6] = 14 >= 1` $\to$ skip.
   - `step = 1`: `bit[5] = 5 >= 1` $\to$ skip.
   - Return `pos + 1 = 5`. Verify: $\text{prefix}(4) = 11 < 12 \le 16 = \text{prefix}(5)$.

---

## 3. Point Add, Range Sum, $O(N)$ Build, and $O(\log N)$ Binary Lifting

Binary lifting walks bits from `1 << __lg(n)` down to `1`. Whenever `pos` is a multiple of `2 * step`, `bit[pos + step]` holds the exact sum of `(pos, pos + step]`. Checking `bit[pos + step] < k` avoids calling `prefix` inside a binary search, improving $O(\log^2 N)$ to $O(\log N)$.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    explicit Fenwick(const vector<long long>& a) : n((int)a.size()), bit(n + 1, 0) {
        for (int i = 1; i <= n; i++) {
            bit[i] += a[i - 1];
            int parent = i + (i & -i);
            if (parent <= n) bit[parent] += bit[i];
        }
    }

    void add(int i, long long delta) {
        for (; i <= n; i += i & -i) bit[i] += delta;
    }

    long long prefix(int i) const {
        long long sum = 0;
        for (; i > 0; i -= i & -i) sum += bit[i];
        return sum;
    }

    long long range_sum(int l, int r) const {
        if (l > r) return 0;
        return prefix(r) - prefix(l - 1);
    }

    // Smallest 1-based index i with prefix(i) >= k (requires all values >= 0).
    int kth(long long k) const {
        int pos = 0;
        int max_step = n > 0 ? (1 << __lg(n)) : 0;
        for (int step = max_step; step > 0; step >>= 1) {
            if (pos + step <= n && bit[pos + step] < k) {
                pos += step;
                k -= bit[pos];
            }
        }
        return pos + 1;
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    Fenwick fw(a);
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i;
            long long delta;
            cin >> i >> delta;
            fw.add(i, delta);
        } else if (type == 2) {
            int l, r;
            cin >> l >> r;
            cout << fw.range_sum(l, r) << '\n';
        } else {
            long long k;
            cin >> k;
            cout << fw.kth(k) << '\n';
        }
    }
}
```

---

## 4. Range-Add and Range-Sum with Two Fenwick Trees

Let $d$ be the difference array with $a[k] = \sum_{i=1}^{k} d[i]$. Adding $v$ to $a[l \dots r]$ updates `d[l] += v` and `d[r + 1] -= v`. Expanding the prefix sum up to $x$:
$$\sum_{k=1}^{x} a[k] = \sum_{k=1}^{x} \sum_{i=1}^{k} d[i] = \sum_{i=1}^{x} (x - i + 1)\,d[i] = (x + 1)\sum_{i=1}^{x} d[i] - \sum_{i=1}^{x} i \cdot d[i].$$

Keep two BITs: `b1` stores $d[i]$ and `b2` stores $i \cdot d[i]$. This handles range-add and range-sum in $O(\log N)$ with ~25 lines of code and much lower overhead than a Lazy Segment Tree.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct RangeFenwick {
    int n;
    vector<long long> b1, b2;

    explicit RangeFenwick(int n) : n(n), b1(n + 2, 0), b2(n + 2, 0) {}

    void add_bit(vector<long long>& b, int i, long long delta) {
        for (; i <= n; i += i & -i) b[i] += delta;
    }

    long long sum_bit(const vector<long long>& b, int i) const {
        long long res = 0;
        for (; i > 0; i -= i & -i) res += b[i];
        return res;
    }

    void range_add(int l, int r, long long v) {
        add_bit(b1, l, v);
        add_bit(b1, r + 1, -v);
        add_bit(b2, l, v * l);
        add_bit(b2, r + 1, -v * (r + 1));
    }

    long long prefix(int x) const {
        return (x + 1LL) * sum_bit(b1, x) - sum_bit(b2, x);
    }

    long long range_sum(int l, int r) const {
        return prefix(r) - prefix(l - 1);
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    RangeFenwick fw(n);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        fw.range_add(i, i, x);
    }
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 1) {
            long long v;
            cin >> v;
            fw.range_add(l, r, v);
        } else {
            cout << fw.range_sum(l, r) << '\n';
        }
    }
}
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Infinite loop on `add(0, delta)` | `0 & -0 == 0`, so `i += 0` loops forever | Strictly use 1-based indices ($1 \dots N$) |
| 32-bit overflow in `v * l` or `prefix(x)` | `int * int` overflows before widening to `long long` | Keep `v` and `(x + 1LL)` as `long long` |
| Using BIT for range `min` / `max` | Subtraction is required for `[l, r] = prefix(r) - prefix(l - 1)` | Use a Segment Tree or Sparse Table |
| Calling `kth` with negative elements | Prefix sums must be non-decreasing | Only use `kth` on non-negative weights/frequencies |
| `__lg(0)` undefined behavior | `n == 0` has no highest set bit | Guard `n > 0 ? (1 << __lg(n)) : 0` |

| Operation | Time | Space |
|---|---|---|
| Linear Build | $O(N)$ | $O(N)$ |
| Point Add / Prefix Sum / Range Sum | $O(\log N)$ | $O(N)$ |
| Range Add + Point Query (1 BIT) | $O(\log N)$ | $O(N)$ |
| Range Add + Range Sum (2 BITs) | $O(\log N)$ | $O(2N)$ |
| Binary Lifting `kth` | $O(\log N)$ | $O(N)$ |
