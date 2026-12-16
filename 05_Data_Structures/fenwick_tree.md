# Fenwick Tree (Binary Indexed Tree / BIT)

A **Fenwick Tree** (Binary Indexed Tree) maintains an array $a[1 \dots N]$ under point additions and prefix-sum queries in $O(\log N)$ time and $O(N)$ memory, using 1-based indexing and only a few bitwise instructions. In Python and PyPy3, a Fenwick Tree is typically **2x to 3x faster** and half the memory of a Segment Tree for any invertible aggregate (`+`, `^`).

---

## 1. Bit-Responsibility Mechanics (`i & -i`)

### Isolating the Lowest Set Bit

In two's complement binary arithmetic, $-i = (\sim i) + 1$. Flipping all bits turns trailing zeros into trailing ones and the lowest `1` into a `0`; adding `1` carries through all trailing ones back into that exact lowest bit position and stops. Therefore:
$$\text{lowbit}(i) = i \mathbin{\&} (-i) = 2^{k}$$
where $k$ is the number of trailing zero bits in the binary representation of $i$.

### What Each Cell Stores

Cell `bit[i]` (for $1 \le i \le N$) stores the sum of the half-open interval of length $\text{lowbit}(i)$ ending at $i$:
$$\text{bit}[i] = \sum_{j = i - \text{lowbit}(i) + 1}^{i} a[j] = \text{sum}\bigl((i - \text{lowbit}(i),\, i]\bigr).$$

Here is the exact bit-responsibility layout for $N = 8$:

```text
Index i  Binary  lowbit(i)  Interval covered by bit[i]
-------------------------------------------------------
1        0001    1          [1, 1]              = a[1]
2        0010    2          [1, 2]              = a[1..2]
3        0011    1          [3, 3]              = a[3]
4        0100    4          [1, 4]              = a[1..4]
5        0101    1          [5, 5]              = a[5]
6        0110    2          [5, 6]              = a[5..6]
7        0111    1          [7, 7]              = a[7]
8        1000    8          [1, 8]              = a[1..8]

Visual coverage (indices 1..8):
bit[8]: [===============================================]  (1..8)
bit[4]: [=====================]                            (1..4)
bit[2]: [=========]            bit[6]: [=========]         (1..2), (5..6)
bit[1]: [=]  bit[3]: [=]       bit[5]: [=]  bit[7]: [=]    singletons
```

### Proof of Query and Update Correctness

1. **Prefix Sum (`i -= i & -i`):** Clearing the lowest set bit steps from $i$ to $i' = i - \text{lowbit}(i)$. Since `bit[i]` covers $(i', i]$ and the next step covers $(i' - \text{lowbit}(i'), i']$, the intervals are strictly disjoint and partition $[1, i]$ completely. Each iteration removes one `1`-bit from $i$, so at most $\text{popcount}(i) \le \lfloor \log_2 N \rfloor + 1$ steps occur.
2. **Point Update (`i += i & -i`):** Which indices $j \ge i$ cover index $i$? Index $j$ covers $i$ if and only if $j - \text{lowbit}(j) < i \le j$, which means $j$ agrees with $i$ above $\text{lowbit}(j)$ and has a `1` at bit $\text{lowbit}(j)$ where $i$ has a `0` (followed by zeros in $j$). Adding `i & -i` carries into the smallest higher `0`-bit of $i$, generating the **exact** ascending sequence of covering indices in at most $\lfloor \log_2 N \rfloor + 1$ steps.
3. **$O(N)$ Linear Build:** Every index $i$ has a unique immediate parent $p = i + (i \mathbin{\&} (-i))$. Initializing `bit[1..N] = a[1..N]` and running `if p <= n: bit[p] += bit[i]` for $i = 1 \dots N$ builds the entire tree in $O(N)$ time instead of $O(N \log N)$.

---

## 2. Worked Step-by-Step Dry Run

Let $a = [3, 1, 4, 1, 5, 9, 2, 6]$ (1-based indices $1 \dots 8$).

**Initial `bit[1..8]` after $O(N)$ build:**

| Index $i$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| $a[i]$ | 3 | 1 | 4 | 1 | 5 | 9 | 2 | 6 |
| Interval | `[1..1]` | `[1..2]` | `[3..3]` | `[1..4]` | `[5..5]` | `[5..6]` | `[7..7]` | `[1..8]` |
| `bit[i]` | 3 | 4 | 4 | 9 | 5 | 14 | 2 | 31 |

1. **Point Update `add(3, +2)`** ($a[3]$ changes from $4$ to $6$):
   - $i = 3$ (`0011`): `bit[3] += 2` $\to 6$; $i \leftarrow 3 + 1 = 4$.
   - $i = 4$ (`0100`): `bit[4] += 2` $\to 11$; $i \leftarrow 4 + 4 = 8$.
   - $i = 8$ (`1000`): `bit[8] += 2` $\to 33$; $i \leftarrow 8 + 8 = 16 > 8$, stop.
2. **Prefix Sum `prefix_sum(7)`**:
   - $i = 7$ (`0111`): `res += bit[7]` ($2$); $i \leftarrow 7 - 1 = 6$.
   - $i = 6$ (`0110`): `res += bit[6]` ($14$, total $16$); $i \leftarrow 6 - 2 = 4$.
   - $i = 4$ (`0100`): `res += bit[4]` ($11$, total $27$); $i \leftarrow 4 - 4 = 0$, stop.
   - Check: $3 + 1 + 6 + 1 + 5 + 9 + 2 = 27$. Exact!
3. **Binary Lifting `find_kth(12)`** (smallest $i$ with $\text{prefix}(i) \ge 12$, initial `idx = 0`, `cur = 0`, `step = 8`):
   - `step = 8`: `nxt = 8`, `0 + bit[8] = 33 >= 12` $\to$ skip.
   - `step = 4`: `nxt = 4`, `0 + bit[4] = 11 < 12` $\to$ accept: `idx = 4`, `cur = 11`.
   - `step = 2`: `nxt = 6`, `11 + bit[6] = 25 >= 12` $\to$ skip.
   - `step = 1`: `nxt = 5`, `11 + bit[5] = 16 >= 12` $\to$ skip.
   - Return `idx + 1 = 5`. Check: $\text{prefix}(4) = 11 < 12 \le 16 = \text{prefix}(5)$. Exact!

---

## 3. Standard Fenwick Tree + $O(\log N)$ Binary Lifting

A naive binary search calling `prefix_sum(mid)` finds the $k$-th element in $O(\log^2 N)$. **Binary lifting on the BIT** achieves $O(\log N)$ because when `idx` is a multiple of `2 * step`, `bit[idx + step]` stores the exact sum of `(idx, idx + step]`.

```python
import sys


class FenwickTree:
    """1-based Fenwick Tree with O(N) build and O(log N) binary lifting."""

    def __init__(self, n, arr=None):
        self.n = n
        self.bit = [0] * (n + 1)
        if arr is not None:
            for i in range(1, n + 1):
                self.bit[i] += arr[i - 1]
                parent = i + (i & -i)
                if parent <= n:
                    self.bit[parent] += self.bit[i]

    def add(self, idx, delta):
        """Add delta to 1-based position idx (idx >= 1)."""
        n = self.n
        bit = self.bit
        while idx <= n:
            bit[idx] += delta
            idx += idx & -idx

    def prefix_sum(self, idx):
        """Return sum of a[1..idx]."""
        res = 0
        bit = self.bit
        while idx > 0:
            res += bit[idx]
            idx -= idx & -idx
        return res

    def range_sum(self, left, right):
        """Return sum of a[left..right] inclusive (1-based)."""
        if left > right:
            return 0
        return self.prefix_sum(right) - self.prefix_sum(left - 1)

    def find_kth(self, k):
        """Smallest 1-based index i with prefix_sum(i) >= k (requires all a[i] >= 0)."""
        idx = 0
        cur = 0
        step = 1 << (self.n.bit_length() - 1) if self.n > 0 else 0
        bit = self.bit
        n = self.n
        while step > 0:
            nxt = idx + step
            if nxt <= n and cur + bit[nxt] < k:
                idx = nxt
                cur += bit[nxt]
            step >>= 1
        return idx + 1


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    n, q = int(next(it)), int(next(it))
    arr = [int(next(it)) for _ in range(n)]
    bit = FenwickTree(n, arr)
    out = []
    for _ in range(q):
        op = next(it)
        if op == b"1":
            idx, delta = int(next(it)), int(next(it))
            bit.add(idx, delta)
        elif op == b"2":
            l, r = int(next(it)), int(next(it))
            out.append(str(bit.range_sum(l, r)))
        else:
            k = int(next(it))
            out.append(str(bit.find_kth(k)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

---

## 4. Range-Add and Range-Sum with Two Fenwick Trees

You do **not** need a Lazy Segment Tree for range-add + range-sum! Let $d$ be the difference array so $a[k] = \sum_{i=1}^{k} d[i]$. Adding $v$ to $a[l \dots r]$ simply does `d[l] += v` and `d[r + 1] -= v`. Now compute the prefix sum up to $x$:
$$\sum_{k=1}^{x} a[k] = \sum_{k=1}^{x} \sum_{i=1}^{k} d[i] = \sum_{i=1}^{x} (x - i + 1)\,d[i] = (x + 1)\sum_{i=1}^{x} d[i] - \sum_{i=1}^{x} i \cdot d[i].$$

Maintain two Fenwick Trees:
- `B1` stores $d[i]$,
- `B2` stores $i \cdot d[i]$.

Then:
- `range_add(l, r, v)`: update `B1` at `(l, +v)` and `(r + 1, -v)`, and update `B2` at `(l, +v * l)` and `(r + 1, -v * (r + 1))`.
- `prefix_sum(x)`: return `(x + 1) * B1.prefix_sum(x) - B2.prefix_sum(x)`.

```python
class RangeFenwick:
    """Range-add, range-sum in O(log N) using two Fenwick Trees (1-based)."""

    def __init__(self, n):
        self.n = n
        self.b1 = [0] * (n + 2)
        self.b2 = [0] * (n + 2)

    def _add(self, bit, idx, delta):
        n = self.n
        while idx <= n:
            bit[idx] += delta
            idx += idx & -idx

    def _sum(self, bit, idx):
        res = 0
        while idx > 0:
            res += bit[idx]
            idx -= idx & -idx
        return res

    def range_add(self, l, r, val):
        self._add(self.b1, l, val)
        self._add(self.b1, r + 1, -val)
        self._add(self.b2, l, val * l)
        self._add(self.b2, r + 1, -val * (r + 1))

    def prefix_sum(self, x):
        return (x + 1) * self._sum(self.b1, x) - self._sum(self.b2, x)

    def range_sum(self, l, r):
        return self.prefix_sum(r) - self.prefix_sum(l - 1)
```

In Python, `RangeFenwick` comfortably passes $N, Q = 2 \times 10^5$ where a recursive Lazy Segment Tree would TLE.

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Infinite loop on `add(0, delta)` | `0 & -0 == 0`, so `idx += 0` never terminates | Strictly use 1-based indices ($1 \dots N$); shift 0-based inputs by `+ 1` |
| Using BIT for range `min` / `max` | `range_sum(l, r)` relies on subtraction (invertibility) | Use a Segment Tree or Sparse Table for non-invertible operations |
| Calling `find_kth` with negative entries | Prefix sums are no longer monotone | Only use binary lifting when all underlying weights/frequencies are $\ge 0$ |
| `step = 1 << (n.bit_length() - 1)` when `n == 0` | Negative shift count raises `ValueError` | Guard `n == 0` |
| Updating `range_add` with `r + 1` out of bounds | `r == n` passes `n + 1` to `_add` | Loop checks `while idx <= n`, safely ignoring `n + 1` |

| Operation | Time | Space |
|---|---|---|
| Linear Build | $O(N)$ | $O(N)$ |
| Point Add / Prefix Sum / Range Sum | $O(\log N)$ | $O(N)$ |
| Range Add + Point Query (1 BIT) | $O(\log N)$ | $O(N)$ |
| Range Add + Range Sum (2 BITs) | $O(\log N)$ | $O(2N)$ |
| Binary Lifting `find_kth` | $O(\log N)$ | $O(N)$ |
