# Sparse Table

A **Sparse Table** preprocesses an **immutable (static)** array $a[0 \dots N-1]$ in $O(N \log N)$ time and space so that any range query over an **idempotent** associative operation (`min`, `max`, `gcd`, bitwise `&`, bitwise `|`) is answered in **$O(1)$** worst-case time.

---

## 1. Core Mechanics and the Idempotence Requirement

### Power-of-Two DP Table

Define `st[j][i]` to be the aggregate of the $2^j$ elements starting at index $i$:
$$\text{st}[j][i] = \bigoplus_{t = i}^{i + 2^j - 1} a[t] \qquad \bigl(0 \le j \le \lfloor \log_2 N \rfloor,\; 0 \le i \le N - 2^j\bigr).$$

Base case: `st[0][i] = a[i]`.
Recurrence: every block of length $2^j$ splits into two disjoint blocks of length $2^{j-1}$:
$$\text{st}[j][i] = \text{st}[j - 1][i] \;\oplus\; \text{st}[j - 1][i + 2^{j-1}].$$

Building all $\lfloor \log_2 N \rfloor + 1$ rows takes $O(N \log N)$ time and space.

### Proof of the $O(1)$ Overlap Query

An associative operation $\oplus$ is **idempotent** if $x \oplus x = x$ for every $x$ (`min`, `max`, `gcd`, `&`, `|`).

**Theorem.** *For any half-open interval $[l, r)$ of length $L = r - l \ge 1$, let $j = \lfloor \log_2 L \rfloor$. Then the two length-$2^j$ blocks $[l, l + 2^j)$ and $[r - 2^j, r)$ lie completely inside $[l, r)$ and their union equals $[l, r)$.*

**Proof.** By definition of $j = \lfloor \log_2 L \rfloor$, we have $2^j \le L < 2^{j+1} = 2^j + 2^j$.
- Since $2^j \le L = r - l$, both $l + 2^j \le r$ and $l \le r - 2^j$ hold, so neither block extends outside $[l, r)$.
- Since $L < 2 \cdot 2^j$, we have $r - 2^j = l + L - 2^j < l + 2^j$, so the two blocks overlap (or touch when $L = 2^j$).
- Therefore $[l, l + 2^j) \cup [r - 2^j, r) = [l, r)$. Because $\oplus$ is associative and idempotent, combining `st[j][l]` and `st[j][r - (1 << j)]` produces the exact aggregate of $[l, r)$ even though elements in $[r - 2^j, l + 2^j)$ are included twice. $\square$

### What About Non-Idempotent Operations? ($O(\log N)$ Disjoint Query)

If $\oplus$ is associative but **not** idempotent (`+`, `^`, `*`, matrix product), overlapping blocks double-count the intersection and produce the **wrong answer**.
- For invertible ops (`+`, `^`), just use **Prefix Sums** ($O(N)$ build, $O(1)$ query)!
- For non-invertible, non-idempotent associative ops (e.g., matrix product or semigroup combine), decompose $L = r - l$ into **disjoint** powers of two in $O(\log N)$: walk $j$ from $K$ down to $0$; whenever $l + 2^j \le r$, merge `st[j][l]` into `ans` and advance $l \leftarrow l + 2^j$.

### Precomputed `lg[]` Table vs `bit_length()`

Computing `j = (r - l).bit_length() - 1` in Python is exact and fast, or you can precompute an integer lookup table:
```python
lg = [0] * (n + 1)
for i in range(2, n + 1):
    lg[i] = lg[i >> 1] + 1
```
Never use `int(math.log2(L))` — floating-point rounding can be off by $1$ near powers of two!

---

## 2. Worked Step-by-Step Dry Run

Let $a = [5, 2, 8, 1, 9, 3]$ ($N = 6$) with range **minimum**:

| Row $j$ (len $2^j$) | `i=0` | `i=1` | `i=2` | `i=3` | `i=4` | `i=5` |
|---|---|---|---|---|---|---|
| `j=0` (len 1) | `5` `[0..1)` | `2` `[1..2)` | `8` `[2..3)` | `1` `[3..4)` | `9` `[4..5)` | `3` `[5..6)` |
| `j=1` (len 2) | `2` `[0..2)` | `2` `[1..3)` | `1` `[2..4)` | `1` `[3..5)` | `3` `[4..6)` | — |
| `j=2` (len 4) | `1` `[0..4)` | `1` `[1..5)` | `1` `[2..6)` | — | — | — |

1. **Query `min` on `[0, 5)`** (`a[0..4] = [5, 2, 8, 1, 9]`):
   - Length $L = 5$, $j = \lfloor \log_2 5 \rfloor = 2$ ($2^2 = 4$).
   - Left block: `st[2][0]` covers `[0, 4)` $\to 1$.
   - Right block: `st[2][5 - 4] = st[2][1]` covers `[1, 5)` $\to 1$.
   - Overlap `[1, 4)` is counted twice, harmless for `min`: `min(1, 1) = 1`.
2. **Query `min` on `[1, 3)`** (`a[1..2] = [2, 8]`):
   - Length $L = 2$, $j = 1$ ($2^1 = 2$).
   - `min(st[1][1], st[1][1]) = min(2, 2) = 2`.
3. **Disjoint $O(\log N)$ Query (example for sum on `[0, 5)`):**
   - $5 = 4 + 1$: take `st[2][0]` (`[0, 4)`) and advance $l \to 4$; skip $j = 1$ ($4 + 2 > 5$); take `st[0][4]` (`[4, 5)`) and advance $l \to 5$. Every index is covered **exactly once**.

---

## 3. Clean Implementations in Python

### $O(1)$ Range Minimum Query (Fastest Pythonic Row Build)

Using `list(map(min, row, row[half:]))` pushes the inner loop into C inside CPython, building $N = 2 \times 10^5$ very rapidly.

```python
import sys


class SparseTable:
    """Static O(1) range query for any idempotent op (min, max, gcd, &, |)."""

    def __init__(self, arr, op=min):
        self.n = len(arr)
        self.op = op
        self.lg = [0] * (self.n + 1)
        for i in range(2, self.n + 1):
            self.lg[i] = self.lg[i >> 1] + 1
        self.st = [list(arr)]
        half = 1
        while 2 * half <= self.n:
            prev = self.st[-1]
            self.st.append(list(map(op, prev, prev[half:])))
            half <<= 1

    def query(self, l, r):
        """Return op(a[l..r-1]) over half-open [l, r) in O(1)."""
        j = self.lg[r - l]
        row = self.st[j]
        return self.op(row[l], row[r - (1 << j)])

    def query_disjoint(self, l, r, identity):
        """Return op(a[l..r-1]) in O(log N) for non-idempotent associative ops."""
        ans = identity
        j = len(self.st) - 1
        while j >= 0 and l < r:
            step = 1 << j
            if l + step <= r:
                ans = self.op(ans, self.st[j][l])
                l += step
            j -= 1
        return ans


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    data = list(map(int, tokens))
    n, q = data[0], data[1]
    arr = data[2:2 + n]
    st = SparseTable(arr, min)
    out = []
    pos = 2 + n
    for _ in range(q):
        l, r = data[pos] - 1, data[pos + 1]
        pos += 2
        out.append(str(st.query(l, r)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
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

## 4. High-Leverage Contest Applications

### 1. Binary Lifting on GCD / AND / OR and the $O(\log V)$ Distinct-Values Theorem

For a fixed left endpoint $l$, as $r$ increases from $l$ to $N - 1$, $\gcd(a[l \dots r])$ can only decrease — and whenever it decreases, it drops by **at least a factor of 2**! Thus there are at most $\lfloor \log_2 V \rfloor + 1$ distinct GCD values starting at any fixed $l$ (and similarly at most $\text{bit\_width}(V)$ distinct bitwise AND or OR values).

Using a GCD Sparse Table, you can binary-lift from $l$ in $O(\log N)$ to find the exact interval $[r_1, r_2]$ where $\gcd(a[l \dots r]) = g$, allowing you to count all subarrays with a target GCD in $O(N \log N \log V)$ total time!

### 2. $O(1)$ Lowest Common Ancestor (Euler Tour + RMQ)

Record every vertex visited in an Euler tour of length $2N - 1$ along with its depth. The LCA of $u$ and $v$ is the minimum-depth vertex appearing between `first[u]` and `first[v]`. A Sparse Table over the Euler tour answers every LCA query in **$O(1)$** after $O(N \log N)$ preprocessing.

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Using $O(1)$ overlap query for range sum / XOR | Addition and XOR are not idempotent ($x + x \ne x$) | Use Prefix Sums for `+`/`^`, or `query_disjoint` for non-invertible semigroups |
| Using `int(math.log2(L))` | Floating-point inaccuracy near powers of 2 | Use precomputed `lg[]` or `L.bit_length() - 1` |
| Storing `st[i][j]` instead of `st[j][i]` | Poor cache locality and breaks vectorized `map(op, prev, prev[half:])` | Always index level `j` as the outer dimension `st[j][i]` |
| Memory overflow at $N = 10^6$ | $20 \times 10^6$ Python ints exceed 256 MB | Check memory ($N \log N$); use Segment Tree or C++ if $N \ge 5 \times 10^5$ |
| Trying to handle point updates | Changing `a[i]` invalidates up to $O(N)$ table cells | Switch to a Segment Tree |

| Operation | Idempotent (`min`/`max`/`gcd`/`&`/`\|`) | Non-Idempotent Associative |
|---|---|---|
| Build Time | $O(N \log N)$ | $O(N \log N)$ |
| Query Time | $O(1)$ | $O(\log N)$ (disjoint decomposition) |
| Point Update | Not supported | Not supported |
| Space | $O(N \log N)$ | $O(N \log N)$ |
