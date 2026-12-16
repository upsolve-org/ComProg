# Prefix Sums and Difference Arrays

## Intuition and Recognition

Prefix sums and difference arrays are dual linear-time array transformations. Together they convert two of the most frequent $O(NQ)$ brute-force bottlenecks into $O(N + Q)$:

- **Prefix Sums (Static Range Queries):** You have an unchanging array (or 2D grid) and $Q \le 2 \times 10^5$ queries asking for the sum (or XOR) of a contiguous range $[L, R]$ or submatrix $[r_1, r_2] \times [c_1, c_2]$. Naively looping over every query takes $O(NQ)$ ($\approx 4 \times 10^{10}$ ops, TLE). Precomputing cumulative sums drops each query to $O(1)$.
- **Difference Arrays (Offline Range Updates):** You have $M \le 2 \times 10^5$ operations adding $+V$ to every index in $[L, R]$, followed by reading the final array (or running static range queries afterward). Naively updating each interval takes $O(MN)$ (TLE). Recording only the two endpoint deltas drops each update to $O(1)$, followed by a single $O(N)$ reconstruction pass.

When updates and queries are **interleaved** (you must answer a sum query *between* point or range updates), static prefix sums no longer suffice—that is when you upgrade to a Fenwick Tree or Segment Tree (Chapter 05).

## Mathematical Foundation and Invariants

### 1. 1D Prefix Sum Invariant

Given a 0-indexed array $A[0 \dots N-1]$, define the 1-padded prefix array $P[0 \dots N]$ by:
$$P[0] = 0, \qquad P[k] = \sum_{i=0}^{k-1} A[i] \quad \text{for } 1 \le k \le N$$
By telescoping cancellation, for any $0 \le L \le R < N$:
$$P[R + 1] - P[L] = \sum_{i=0}^{R} A[i] - \sum_{i=0}^{L-1} A[i] = \sum_{i=L}^{R} A[i]$$
Because $P[0] = 0$ is a sentinel for the empty prefix, the formula $P[R + 1] - P[L]$ works identically for $L = 0$ without any `if L == 0` branch.

**Invertibility requirement:** Range extraction $P[R+1] \circ P[L]^{-1}$ requires an **associative operator with inverses** (a group), such as addition (`+` / `-`), modular addition, or bitwise XOR (`^`, which is its own inverse). Operators without inverses—such as `min`, `max`, and `gcd`—cannot subtract out the prefix $[0, L-1]$; they only answer *prefix* queries $[0, R]$ directly (for arbitrary $[L, R]$ range `min`/`max`, use a Sparse Table or Segment Tree).

### 2. Discrete Calculus: Linearity of Difference Arrays

Define the forward difference array $D[0 \dots N]$ of an array $A[0 \dots N-1]$ (setting $A[-1] = 0$) by:
$$D[i] = A[i] - A[i - 1] \quad (0 \le i < N)$$
Taking the prefix sum of $D$ recovers $A$ identically:
$$\sum_{j=0}^{i} D[j] = (A[0] - 0) + (A[1] - A[0]) + \dots + (A[i] - A[i - 1]) = A[i]$$
Now suppose we add $+V$ to every element $A[k]$ for $L \le k \le R$. How does $D[i] = A[i] - A[i - 1]$ change?
- For $i < L$ or $i > R + 1$: neither $A[i]$ nor $A[i-1]$ changed, so $\Delta D[i] = 0$.
- For $L < i \le R$: both $A[i]$ and $A[i-1]$ increased by $+V$, so $(A[i]+V) - (A[i-1]+V) = A[i] - A[i-1]$, meaning $\Delta D[i] = 0$.
- At $i = L$: $A[L]$ increased by $+V$ while $A[L-1]$ did not, so $\Delta D[L] = +V$.
- At $i = R + 1$: $A[R]$ increased by $+V$ while $A[R+1]$ did not, so $\Delta D[R + 1] = -V$.

By linearity, $M$ range additions can be accumulated onto $D$ in arbitrary order in $O(1)$ each, then converted back to $A$ in a single $O(N)$ prefix pass.

### 3. 2D Prefix Sum Inclusion-Exclusion Proof

For an $R \times C$ matrix $G[0 \dots R-1][0 \dots C-1]$, define $P[r][c]$ ($0 \le r \le R$, $0 \le c \le C$) as the sum of all cells in $[0, r-1] \times [0, c-1]$ (with row 0 and column 0 equal to 0).

- **Build recurrence:** Adding the top rectangle $P[r][c+1]$ and left rectangle $P[r+1][c]$ counts the overlapping upper-left rectangle $P[r][c]$ **twice**, so subtract it once and add cell $G[r][c]$:
$$P[r+1][c+1] = G[r][c] + P[r][c+1] + P[r+1][c] - P[r][c]$$
- **Query formula for $[r_1, r_2] \times [c_1, c_2]$:** Start from the full prefix $P[r_2+1][c_2+1]$, subtract the strip above ($P[r_1][c_2+1]$) and the strip to the left ($P[r_2+1][c_1]$). The upper-left corner $[0, r_1-1] \times [0, c_1-1]$ was subtracted twice, so add $P[r_1][c_1]$ back once:
$$\text{Sum}(r_1, c_1, r_2, c_2) = P[r_2+1][c_2+1] - P[r_1][c_2+1] - P[r_2+1][c_1] + P[r_1][c_1]$$

## Step-by-Step Worked Dry Runs

### Trace A: 1D Difference Array Reconstruction

Start with $N = 5$, initial array `A = [0, 0, 0, 0, 0]`, so `diff = [0, 0, 0, 0, 0, 0]` (length $N + 1 = 6$). Apply three range updates $(L, R, V)$:

| Operation | Update Applied | `diff` (indices `0..5`) |
|---|---|---|
| Initial | — | `[0, 0, 0, 0, 0, 0]` |
| Add `+2` on `[1, 3]` | `diff[1] += 2`, `diff[4] -= 2` | `[0, 2, 0, 0, -2, 0]` |
| Add `+5` on `[0, 1]` | `diff[0] += 5`, `diff[2] -= 5` | `[5, 2, -5, 0, -2, 0]` |
| Add `+1` on `[2, 4]` | `diff[2] += 1`, `diff[5] -= 1` | `[5, 2, -4, 0, -2, -1]` |

Now sweep `i = 0..4` accumulating `running += diff[i]`:
- `i = 0`: `0 + 5 = 5`
- `i = 1`: `5 + 2 = 7`
- `i = 2`: `7 + (-4) = 3`
- `i = 3`: `3 + 0 = 3`
- `i = 4`: `3 + (-2) = 1`
Final array: `[5, 7, 3, 3, 1]`. Notice index `5` (`diff[5] = -1`) is never printed, yet allocating length $N + 1$ prevented an out-of-bounds crash when $R = N - 1 = 4$.

### Trace B: 2D Prefix Sum on a $3 \times 3$ Grid

Grid $G$:
```text
Row 0:  1  2  3
Row 1:  4  5  6
Row 2:  7  8  9
```

Built $4 \times 4$ table $P$:
```text
      c=0  c=1  c=2  c=3
r=0:    0    0    0    0
r=1:    0    1    3    6
r=2:    0    5   12   21
r=3:    0   12   27   45
```

Query rectangle $(r_1, c_1) = (1, 1)$ to $(r_2, c_2) = (2, 2)$ (the submatrix `[[5, 6], [8, 9]]`, true sum $28$):
$$P[3][3] - P[1][3] - P[3][1] + P[1][1] = 45 - 6 - 12 + 1 = 28$$

## Clean Reference Implementations

### 1. 1D Prefix Sum and 1D Difference Array

```python
class PrefixSum1D:
    def __init__(self, arr):
        n = len(arr)
        self.pref = [0] * (n + 1)
        for i, x in enumerate(arr):
            self.pref[i + 1] = self.pref[i] + x

    def query(self, left: int, right: int) -> int:
        """Sum of arr[left..right] inclusive (0-indexed)."""
        if left > right:
            return 0
        return self.pref[right + 1] - self.pref[left]


class DifferenceArray1D:
    def __init__(self, n: int, initial=None):
        self.n = n
        self.diff = [0] * (n + 1)
        if initial is not None:
            prev = 0
            for i, x in enumerate(initial):
                self.diff[i] = x - prev
                prev = x

    def range_add(self, left: int, right: int, val: int) -> None:
        """Add val to every index in [left, right] inclusive (0-indexed)."""
        self.diff[left] += val
        self.diff[right + 1] -= val

    def materialize(self) -> list[int]:
        res = [0] * self.n
        running = 0
        for i in range(self.n):
            running += self.diff[i]
            res[i] = running
        return res
```

### 2. 2D Prefix Sum and 2D Difference Array

```python
class PrefixSum2D:
    def __init__(self, grid):
        rows = len(grid)
        cols = len(grid[0]) if rows else 0
        self.pref = [[0] * (cols + 1) for _ in range(rows + 1)]
        for r in range(rows):
            row_p = self.pref[r + 1]
            prev_p = self.pref[r]
            row_g = grid[r]
            acc = 0
            for c in range(cols):
                acc += row_g[c]
                row_p[c + 1] = prev_p[c + 1] + acc

    def query(self, r1: int, c1: int, r2: int, c2: int) -> int:
        """Sum of subgrid [r1..r2] x [c1..c2] inclusive (0-indexed)."""
        if r1 > r2 or c1 > c2:
            return 0
        p = self.pref
        return p[r2 + 1][c2 + 1] - p[r1][c2 + 1] - p[r2 + 1][c1] + p[r1][c1]


class DifferenceArray2D:
    def __init__(self, rows: int, cols: int):
        self.rows = rows
        self.cols = cols
        self.diff = [[0] * (cols + 2) for _ in range(rows + 2)]

    def rect_add(self, r1: int, c1: int, r2: int, c2: int, val: int) -> None:
        """Add val to all cells in [r1..r2] x [c1..c2] inclusive (0-indexed)."""
        d = self.diff
        d[r1][c1] += val
        d[r1][c2 + 1] -= val
        d[r2 + 1][c1] -= val
        d[r2 + 1][c2 + 1] += val

    def materialize(self) -> list[list[int]]:
        R, C = self.rows, self.cols
        d = self.diff
        out = [[0] * C for _ in range(R)]
        for r in range(R):
            for c in range(C):
                val = d[r][c]
                if r > 0:
                    val += out[r - 1][c]
                if c > 0:
                    val += out[r][c - 1]
                if r > 0 and c > 0:
                    val -= out[r - 1][c - 1]
                out[r][c] = val
        return out
```

## Key Patterns and Contest Variations

### 1. Subarrays with Target Sum $K$ (Prefix Sum + Hash Map)

Because $\sum_{i=L}^{R} A[i] = P[R+1] - P[L]$, counting pairs $(L, R)$ with $L \le R$ and sum equal to $K$ is equivalent to counting earlier prefix sums equal to $P[R+1] - K$. This handles **negative numbers** where two pointers fails!

```python
import random

MASK = random.getrandbits(64)


def count_subarrays_with_sum(arr, target):
    freq = {0 ^ MASK: 1}  # empty prefix P[0] = 0 occurs once
    pref = 0
    ans = 0
    for x in arr:
        pref += x
        ans += freq.get((pref - target) ^ MASK, 0)
        key = pref ^ MASK
        freq[key] = freq.get(key, 0) + 1
    return ans
```

### 2. Subarrays Divisible by $M$

A subarray $[L, R]$ has sum divisible by $M$ if and only if $P[R+1] \equiv P[L] \pmod M$. Count how many times each remainder `r = pref % M` has appeared before (`freq[0] = 1` initially). In Python, `pref % M` is always in `[0, M - 1]` even when `pref` is negative—unlike C++, where negative `%` can be negative.

### 3. Prefix XOR Queries

Since $a \oplus a = 0$, the XOR of $[L, R]$ is `px[R + 1] ^ px[L]`. Combining prefix XOR with a hash map counts subarrays with XOR equal to $K$ in $O(N)$ using `px ^ K`.

### 4. Prefix Sums + Difference Arrays Combined (Offline Range Add, Then Static Range Sum)

First apply all $M$ range additions to `diff` ($O(M)$). Reconstruct `A` via one prefix pass ($O(N)$). Then build `pref` on `A` via a second prefix pass ($O(N)$) to answer $Q$ range-sum queries in $O(1)$ each—total $O(N + M + Q)$ without a segment tree!

### 5. Sweep-Line Coordinate Compression with Sparse Difference Maps

When interval endpoints reach $L, R \le 10^9$ (too large for an array of size $10^9$), store only the $2M$ event pairs `(L, +V)` and `(R + 1, -V)` in a list, sort by coordinate in $O(M \log M)$, and sweep from left to right.

## Common Pitfalls and Edge-Case Traps

- **Off-by-one on `diff[R + 1]`.** For 0-indexed $R \in [0, N-1]$, `diff` must have length at least `N + 1`. For 1-indexed $R \in [1, N]$, `diff` must have length at least `N + 2` so `diff[N + 1]` is valid.
- **Forgetting `freq[0] = 1` in prefix-sum hash maps.** Without seeding the empty prefix $P[0] = 0$, every valid subarray starting at index $0$ is missed!
- **Trying to use subtraction for Range Min/Max.** `preMin[R] - preMin[L]` is meaningless because `min` has no inverse. Use prefix+suffix min/max when removing a single element or splitting at one index, or a Sparse Table / Segment Tree for arbitrary $[L, R]$.
- **Unnormalized 2D rectangle corners.** If input queries can give `r1 > r2` or `c1 > c2`, swap them (`if r1 > r2: r1, r2 = r2, r1`) before querying `PrefixSum2D`.
- **Using `[[0] * (C + 1)] * (R + 1)`.** Aliases every row to the same list and silently corrupts the entire 2D prefix table.

## Exact Time and Space Complexity Table

| Structure / Operation | Build / Reconstruct | Single Query / Update | Space Complexity |
|---|---|---|---|
| 1D Prefix Sum | $O(N)$ | $O(1)$ query | $O(N)$ |
| 1D Difference Array | $O(N)$ materialize | $O(1)$ range add | $O(N)$ |
| 2D Prefix Sum ($R \times C$) | $O(RC)$ | $O(1)$ rectangle query | $O(RC)$ |
| 2D Difference Array ($R \times C$) | $O(RC)$ materialize | $O(1)$ rectangle add | $O(RC)$ |
| Subarray Sum $= K$ (Prefix + Dict) | $O(N)$ single pass | — | $O(N)$ |
| Sparse Difference Events ($M$ intervals) | $O(M \log M)$ sort + sweep | $O(1)$ record event | $O(M)$ |
