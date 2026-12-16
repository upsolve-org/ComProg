# Interval and Range Dynamic Programming

Interval DP solves problems on contiguous subarrays or substrings `[l, r]` where the optimal answer for `[l, r]` is obtained either by **splitting** `[l, r]` into `[l, k]` and `[k + 1, r]` (merging two adjacent blocks) or by **peeling endpoints** (`[l + 1, r - 1]`, `[l + 1, r]`, `[l, r - 1]`). Whenever you see $N \le 500$ with adjacent merges, parenthesization, burst/removal operations, or palindrome subproblems, Interval DP is the primary candidate.

---

## 1. State Design Framework: Interval Splitting & Endpoint Peeling

| Component | Split-Merge Interval DP (Matrix Chain / Stone Merging) | Endpoint-Shrinking Interval DP (Palindromes) |
|---|---|---|
| **State** | $dp[l][r]$: optimal cost to merge/solve contiguous range $[l, r]$ | $dp[l][r]$: optimal value (or boolean `is_pal`) on substring $S[l \dots r]$ |
| **Base Case** | $dp[i][i] = 0$ (single element needs no merge) | $dp[i][i] = 1$ (length 1); $dp[i][i - 1] = 0$ (empty interval) |
| **Transition** | $dp[l][r] = \min_{l \le k < r}\big(dp[l][k] + dp[k+1][r] + \text{cost}(l, k, r)\big)$ | If $S[l] = S[r]$: combine from $dp[l+1][r-1]$; else from $dp[l+1][r], dp[l][r-1]$ (or split) |
| **Evaluation Order** | **Length-first**: `length = 2..N`, then `l = 0..N-length`, `r = l + length - 1` | **Length-first** (or equivalently `l` descending, `r` ascending) |
| **Answer** | $dp[0][N - 1]$ (or $\min_{0 \le l < N} dp[l][l + N - 1]$ on a circle) | $dp[0][N - 1]$ |
| **Reconstruction** | Store `opt[l][r] = k` (winning split point) and recursively print `(left * right)` | Walk pointers $(l, r)$ inward based on which transition matched |

### Why Length-First Order Is Mandatory

Every transition for $[l, r]$ of length $L = r - l + 1$ queries subintervals $[l, k]$ and $[k + 1, r]$ of lengths $k - l + 1 < L$ and $r - k < L$ (or $[l + 1, r - 1]$ of length $L - 2$). Sweeping `l` ascending and `r` ascending **fails** because `dp[k + 1][r]` has a larger left endpoint `k + 1 > l` and has not been computed yet!

Two valid topological orders exist:
1. **Length-first:** `for length in range(2, n + 1): for l in range(n - length + 1): r = l + length - 1`
2. **Reverse-left:** `for l in range(n - 1, -1, -1): for r in range(l + 1, n):` (often slightly more cache-friendly because `dp[l]` stays hot in the inner loop).

---

## 2. Three Essential Interval DP Archetypes

### A. Matrix Chain Multiplication
Given $N$ matrices where matrix $i$ ($0 \le i < N$) has dimensions $d_i \times d_{i+1}$, multiplying the product of $[l, k]$ (dimensions $d_l \times d_{k+1}$) with the product of $[k+1, r]$ (dimensions $d_{k+1} \times d_{r+1}$) costs $d_l \cdot d_{k+1} \cdot d_{r+1}$ scalar multiplications:
$$dp[l][r] = \min_{l \le k < r} \left(dp[l][k] + dp[k+1][r] + d_l \cdot d_{k+1} \cdot d_{r+1}\right)$$

### B. Stone Merging & Circular Ring Doubling (`A + A`)
Given $N$ piles of stones $a_0, \dots, a_{N-1}$, merging two adjacent piles combines them into one pile at a cost equal to the sum of stones in the new pile. For a linear row, the final merge of $[l, k]$ and $[k+1, r]$ always adds the exact range sum $S(l, r) = \text{pref}[r + 1] - \text{pref}[l]$:
$$dp[l][r] = S(l, r) + \min_{l \le k < r} \left(dp[l][k] + dp[k+1][r]\right)$$

**Circular Ring Trick:** What if the $N$ piles lie on a **circle** (pile $N - 1$ is adjacent to pile $0$)? Any valid sequence of $N - 1$ merges leaves **one** circular adjacency unbroken, effectively cutting the ring into a linear segment of length $N$ starting at some index $l \in [0, N - 1]$.
- Construct the doubled array $B = A + A$ of length $2N$.
- Run standard linear Interval DP on $B$ up to length $N$.
- The circular optimum is simply:
$$\text{Answer} = \min_{0 \le l < N} dp[l][l + N - 1]$$
This runs in $O(N^3)$ time instead of trying $N$ separate linear cuts in $O(N^4)$! (And with Knuth's optimization from Lesson 09, Stone Merging even drops to $O(N^2)$!)

### C. Palindrome Partitioning (Minimum Cuts in $O(N^2)$)
Partition string $S$ into the fewest palindromic substrings:
1. First compute `is_pal[l][r]` in $O(N^2)$ using endpoint-peeling interval DP:
   `is_pal[l][r] = (S[l] == S[r]) and (r - l <= 2 or is_pal[l + 1][r - 1])`.
2. Then run a 1D prefix DP:
   $$cut[i] = \min_{\substack{0 \le j \le i \\ \text{is\_pal}[j][i]}} \left(cut[j - 1] + 1\right), \quad cut[-1] = -1$$
This avoids a naive $O(N^3)$ split DP on `[l, r]` and solves minimum palindrome partitioning in $O(N^2)$ time.

---

## 3. Worked Dry Runs

### Dry Run A: Matrix Chain Multiplication (`dims = [10, 30, 5, 60]`, $N = 3$ Matrices)
Matrices: $M_0 (10 \times 30)$, $M_1 (30 \times 5)$, $M_2 (5 \times 60)$.

| Length | Interval $[l, r]$ | Splits $k$ Evaluated | $dp[l][r]$ | `opt[l][r]` |
|---|---|---|---|---|
| $1$ | $[0,0], [1,1], [2,2]$ | base cases | $0, 0, 0$ | `-` |
| $2$ | $[0, 1]$ | $k=0$: $0 + 0 + 10 \cdot 30 \cdot 5 = 1500$ | $1500$ | $0$ |
| $2$ | $[1, 2]$ | $k=1$: $0 + 0 + 30 \cdot 5 \cdot 60 = 9000$ | $9000$ | $1$ |
| $3$ | $[0, 2]$ | $k=0$: $0 + 9000 + 10 \cdot 30 \cdot 60 = 27000$; $k=1$: $1500 + 0 + 10 \cdot 5 \cdot 60 = 4500$ | $4500$ | $1$ |

Reconstruction from `opt[0][2] = 1`: `((M0 * M1) * M2)` with minimum cost $4500$.

### Dry Run B: Circular Stone Merging (`A = [4, 2, 5]`, Doubled `B = [4, 2, 5, 4, 2, 5]`)

| Length | Window $[l, r]$ | Stones | Best Merge Cost $dp[l][r]$ |
|---|---|---|---|
| $2$ | $[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]$ | `[4,2], [2,5], [5,4], [4,2], [2,5]` | $6,\; 7,\; 9,\; 6,\; 7$ |
| $3$ | $[0, 2]$ | `[4, 2, 5]` | $11 + \min(6+0, 0+7) = 17$ |
| $3$ | $[1, 3]$ | `[2, 5, 4]` | $11 + \min(7+0, 0+9) = 18$ |
| $3$ | $[2, 4]$ | `[5, 4, 2]` | $11 + \min(9+0, 0+6) = 17$ |

Circular minimum = $\min(dp[0][2], dp[1][3], dp[2][4]) = 17$ (merge $4$ and $2$ first for $6$, then merge $6$ and $5$ for $11$).

---

## 4. Clean Python 3 / PyPy3 Implementation

```python
import sys


def matrix_chain_with_reconstruction(dims):
    n = len(dims) - 1
    INF = 10**18
    dp = [[0] * n for _ in range(n)]
    opt = [[-1] * n for _ in range(n)]

    for length in range(2, n + 1):
        for l in range(n - length + 1):
            r = l + length - 1
            best = INF
            best_k = l
            dl = dims[l]
            dr = dims[r + 1]
            for k in range(l, r):
                cost = dp[l][k] + dp[k + 1][r] + dl * dims[k + 1] * dr
                if cost < best:
                    best = cost
                    best_k = k
            dp[l][r] = best
            opt[l][r] = best_k

    def build(l, r):
        if l == r:
            return f"M{l}"
        k = opt[l][r]
        return f"({build(l, k)} * {build(k + 1, r)})"

    return dp[0][n - 1], build(0, n - 1)


def circular_stone_merge(stones):
    n = len(stones)
    if n <= 1:
        return 0
    arr = stones + stones
    m = 2 * n
    pref = [0] * (m + 1)
    for i, x in enumerate(arr):
        pref[i + 1] = pref[i] + x

    INF = 10**18
    dp = [[0] * m for _ in range(m)]
    for length in range(2, n + 1):
        for l in range(m - length + 1):
            r = l + length - 1
            seg_sum = pref[r + 1] - pref[l]
            best = INF
            row_l = dp[l]
            for k in range(l, r):
                cand = row_l[k] + dp[k + 1][r]
                if cand < best:
                    best = cand
            row_l[r] = best + seg_sum

    return min(dp[l][l + n - 1] for l in range(n))


def min_palindrome_cuts(s):
    n = len(s)
    is_pal = [[False] * n for _ in range(n)]
    for l in range(n - 1, -1, -1):
        for r in range(l, n):
            if s[l] == s[r] and (r - l <= 2 or is_pal[l + 1][r - 1]):
                is_pal[l][r] = True

    cut = [0] * n
    for r in range(n):
        if is_pal[0][r]:
            cut[r] = 0
        else:
            best = r
            for l in range(1, r + 1):
                if is_pal[l][r] and cut[l - 1] + 1 < best:
                    best = cut[l - 1] + 1
            cut[r] = best
    return cut[n - 1] if n > 0 else 0


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    dims = data[1:1 + n + 1]
    cost, expr = matrix_chain_with_reconstruction(dims)
    sys.stdout.write(f"{cost}\n{expr}\n")


if __name__ == "__main__":
    main()
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Iterating `l` ascending and `r` ascending | `dp[k + 1][r]` is read before it is computed (reads `0` or `INF`) | Use length-first (`length = 2..N`) or `l` descending, `r` ascending |
| Confusing `k` bounds ($l \le k < r$ vs $l \le k \le r$) | Out-of-bounds `dp[r + 1][r]` or infinite self-dependency | Split `[l, r]` into non-empty `[l, k]` and `[k + 1, r]`, so $l \le k < r$ |
| Computing length up to $2N$ in circular doubling | Wastes $8\times$ time ($O((2N)^3)$ instead of $O(N^3)$) | Cap outer loop at `length <= N`, checking `l` up to `2N - length` |
| Off-by-one in Matrix Chain `dims` array | $N$ matrices have $N + 1$ dimension numbers (`dims[0..N]`) | Matrix $i$ has size `dims[i] x dims[i + 1]`; split cost uses `dims[l] * dims[k + 1] * dims[r + 1]` |
| Missing `r - l <= 2` guard in palindrome DP | Reads `is_pal[l + 1][r - 1]` with `l + 1 > r - 1` | Short-circuit `(r - l <= 2 or is_pal[l + 1][r - 1])` |

| Problem | Time Complexity | Space Complexity | Typical $N$ |
|---|---|---|---|
| Matrix Chain Multiplication | $O(N^3)$ | $O(N^2)$ | $N \le 500$ |
| Linear / Circular Stone Merging | $O(N^3)$ ($O(N^2)$ w/ Knuth) | $O(N^2)$ | $N \le 500$ ($N \le 3000$ w/ Knuth) |
| Palindrome Min-Cut Partitioning | $O(N^2)$ | $O(N^2)$ | $N \le 5000$ |
| Burst Balloons / Optimal BST | $O(N^3)$ | $O(N^2)$ | $N \le 500$ |
