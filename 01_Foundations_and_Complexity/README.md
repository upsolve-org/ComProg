# Foundations and Complexity

Before studying trees, graphs, or dynamic programming, two core competencies determine whether your code runs in time and passes every test case: estimating **asymptotic time and space complexity** directly from constraints, and mastering linear-time array primitives (**Prefix Sums**, **Difference Arrays**) alongside **Complete Search and Backtracking** for small inputs.

## Asymptotic Complexity and Operation Budgets

Online judges typically grant 1.0 to 2.0 seconds per test file and 256 MB of RAM. To decide whether an algorithm will pass before writing a single line of code, compute its worst-case operation count as a function of the maximum constraints and compare against the language's throughput:

- **C++20 (`-O2`):** roughly $10^8$ to $3 \times 10^8$ simple operations per second.
- **PyPy 3 (JIT-compiled):** roughly $3 \times 10^7$ to $10^8$ simple integer-loop operations per second.
- **CPython 3 (interpreted):** roughly $5 \times 10^6$ to $10^7$ pure-Python loop operations per second (faster when work happens inside C built-ins).

| Constraint $N$ | Safe Time Complexity | Worst-Case Operations | Typical Algorithms and Primitives |
|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | Permutation search, backtracking |
| $N \le 20$ | $O(2^N)$ or $O(N \cdot 2^N)$ | $\le 2 \times 10^7$ | Bitmask enumeration, bitmask DP |
| $N \le 40$ | $O(N \cdot 2^{N/2})$ | $\le 2 \times 10^7$ | Meet-in-the-middle |
| $N \le 400$ | $O(N^3)$ | $\le 6.4 \times 10^7$ | Floyd-Warshall, interval DP, matrix multiplication |
| $N \le 3000$ | $O(N^2)$ | $\le 9 \times 10^6$ | Double loops, 2D prefix grid, quadratic DP |
| $N \le 2 \times 10^5$ | $O(N \log N)$ or $O(N)$ | $\le 3.6 \times 10^6$ | Sorting, binary search, prefix sums, DSU, segment tree |
| $N \le 10^7$ | $O(N)$ | $\le 10^7$ | Linear sieve, prefix/difference passes |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Primality test, divisor enumeration |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, binary exponentiation, closed form |

**Multi-testcase rule:** When a statement gives $T \le 10^5$ test cases and guarantees $\sum N \le 2 \times 10^5$, an $O(N)$ solution per test case performs $O(\sum N) = O(2 \times 10^5)$ total work—provided you never allocate or clear a fixed `MAX_N` array inside each test case.

**Space complexity rule:** In CPython, a single `int` object inside a list uses roughly 36 bytes (pointer + object). A list of $10^6$ integers takes ~36 MB; a $2000 \times 2000$ 2D list of integers ($4 \times 10^6$ cells) takes ~150 MB. Flattening 2D tables into 1D lists or using `array.array` keeps memory well under a 256 MB limit.

## Prefix Sums: Static Range Queries in $O(1)$

Given a static array $A[0 \dots N-1]$, build a 1-padded prefix array `pref` of length $N + 1$ defined by:
$$\text{pref}[0] = 0, \qquad \text{pref}[k] = \sum_{i=0}^{k-1} A[i] \quad (1 \le k \le N)$$
Then any inclusive 0-indexed range sum $[L, R]$ is answered in $O(1)$ time with zero edge-case branches:
$$\sum_{i=L}^{R} A[i] = \text{pref}[R + 1] - \text{pref}[L]$$

Worked example on `A = [3, 1, 4, 1, 5]`:
`pref = [0, 3, 4, 8, 9, 14]`, so `sum(1, 3) = pref[4] - pref[1] = 9 - 3 = 6` (matching `1 + 4 + 1 = 6`). Answering $Q$ queries costs $O(N + Q)$ total instead of $O(NQ)$.

```python
def build_prefix(arr):
    pref = [0] * (len(arr) + 1)
    for i, x in enumerate(arr):
        pref[i + 1] = pref[i] + x
    return pref


pref = build_prefix([3, 1, 4, 1, 5])
print(pref[4] - pref[1])  # 6 -> sum of [1, 4, 1]
```

In two dimensions, let $P[r][c]$ store the sum of the submatrix $[0, r-1] \times [0, c-1]$. By inclusion-exclusion, any rectangle $(r_1, c_1)$ to $(r_2, c_2)$ inclusive is answered in $O(1)$:
$$\text{Sum}(r_1, c_1, r_2, c_2) = P[r_2 + 1][c_2 + 1] - P[r_1][c_2 + 1] - P[r_2 + 1][c_1] + P[r_1][c_1]$$

## Difference Arrays: Offline Range Updates in $O(1)$

A difference array is the exact discrete inverse of a prefix sum. To add $+V$ to every element in $A[L \dots R]$ across $M$ updates before reading the final array:
- `diff[L] += V`
- `diff[R + 1] -= V`

After all $M$ updates, one left-to-right prefix sum pass reconstructs the entire array in $O(N)$ time, giving $O(M + N)$ total instead of $O(MN)$.

```python
n = 5
diff = [0] * (n + 1)
for l, r, v in [(1, 3, 2), (0, 1, 5), (2, 4, 1)]:
    diff[l] += v
    diff[r + 1] -= v

res = []
running = 0
for i in range(n):
    running += diff[i]
    res.append(running)
print(res)  # [5, 7, 3, 3, 1]
```

## Complete Search and Backtracking

When $N \le 20$ (subsets) or $N \le 10$ (permutations), exhaustive search is not a fallback—it is the intended exact algorithm. Two core patterns cover almost every small-constraint problem:

1. **Bitmask enumeration:** Every integer `mask` in $[0, 2^N - 1]$ represents a unique subset of $N$ items, iterating without recursion overhead.
2. **Backtracking with pruning:** Build a candidate one decision at a time, maintain incremental validity invariants (such as occupied columns and diagonals in $N$-Queens), prune dead branches immediately, and undo every state mutation upon returning. When $N \le 40$, splitting into two halves of size $N / 2$ (meet-in-the-middle) reduces $2^{40}$ to $2 \cdot 2^{20} \approx 2 \times 10^6$.

## Included Source Files

- `fast_io_and_templates.md` — Bulk tokenization, byte-stream parsing, interactive flushing, and reusable contest skeletons.
- `prefix_sums_and_diff_arrays.md` — 1D/2D prefix sums, 1D/2D difference arrays, inclusion-exclusion proof, and subarray-sum hashing.
- `complete_search_and_backtracking.md` — Bitmask subsets, pruned backtracking, N-Queens invariants, and meet-in-the-middle.
