# Practice Walkthrough: Foundations and Complexity

This walkthrough applies the core Chapter 01 primitives—linear scans, prefix sums, difference arrays, and hash-backed prefix lookups—to three classic contest problems. For formal proofs and templates behind these techniques, see [[prefix_sums_and_diff_arrays|Prefix Sums and Difference Arrays]] and [[fast_io_and_templates|Fast I/O and Templates]].

## Problem 1: Maximum Subarray Sum (Kadane's Algorithm)

**Statement:** Given an array $A[0 \dots N-1]$ of $N \le 2 \times 10^5$ integers (which may be negative), find the maximum sum of a **non-empty** contiguous subarray $A[l \dots r]$.

### Intuition and Correctness Sketch

Brute force tests all $\binom{N+1}{2}$ pairs $(l, r)$ in $O(N^2)$ time, which times out at $N = 2 \times 10^5$. Instead, fix the right endpoint $r$ and ask for the best subarray *ending at* $r$. There are only two choices: extend the optimal subarray ending at $r - 1$, or start a new single-element subarray at $r$:
$$\text{curr}[r] = \max\bigl(A[r],\ \text{curr}[r - 1] + A[r]\bigr)$$

**Invariant:** After processing index $r$, `curr` holds $\max_{0 \le l \le r} \sum_{k=l}^{r} A[k]$ and `best` holds $\max_{0 \le l \le j \le r} \sum_{k=l}^{j} A[k]$. Because every non-empty subarray has a unique right endpoint $r$, taking $\max_r \text{curr}[r]$ guarantees optimality in $O(N)$ time and $O(1)$ extra space. (Equivalently, with prefix sums $P$, $\max_{l < r}(P[r] - P[l]) = \max_r (P[r] - \min_{l < r} P[l])$.)

### Worked Dry Run

Input: `A = [-2, 1, -3, 4, -1, 2, 1, -5, 4]`.

| Index `r` | `x = A[r]` | `curr = max(x, curr + x)` | `best` | Best Subarray Ending at `r` |
| :---: | :---: | :---: | :---: | :--- |
| 0 | `-2` | `-2` | `-2` | `[-2]` |
| 1 | `1` | `1` | `1` | `[1]` |
| 2 | `-3` | `-2` | `1` | `[1, -3]` |
| 3 | `4` | `4` | `4` | `[4]` |
| 4 | `-1` | `3` | `4` | `[4, -1]` |
| 5 | `2` | `5` | `5` | `[4, -1, 2]` |
| 6 | `1` | `6` | `6` | `[4, -1, 2, 1]` |
| 7 | `-5` | `1` | `6` | `[4, -1, 2, 1, -5]` |
| 8 | `4` | `5` | `6` | `[4, -1, 2, 1, -5, 4]` |

Final answer: `6` (subarray `[4, -1, 2, 1]`). On an all-negative input like `[-5, -2, -8]`, `curr` takes `-5, -2, -8` and `best` returns `-2`.

### Python 3 Implementation

```python
def max_subarray_sum(arr: list[int]) -> int:
    """Return the maximum sum of any non-empty contiguous subarray in O(N)."""
    curr = best = arr[0]
    for x in arr[1:]:
        curr = x if curr < 0 else curr + x
        if curr > best:
            best = curr
    return best


assert max_subarray_sum([-2, 1, -3, 4, -1, 2, 1, -5, 4]) == 6
assert max_subarray_sum([-5, -2, -8]) == -2
```

## Problem 2: Offline Range Additions and Range Sum Queries

**Statement:** Start with a zero-initialized array $A[0 \dots N-1]$ ($N \le 2 \times 10^5$). First apply $M \le 2 \times 10^5$ range additions $(L, R, V)$ adding $V$ to every $A[i]$ with $L \le i \le R$. Afterward, answer $Q \le 2 \times 10^5$ queries asking for $\sum_{i=a}^{b} A[i]$.

### Intuition and Correctness Sketch

Because **all** updates precede **all** queries, we avoid dynamic data structures and compose two linear passes:
1. **Difference array pass:** Allocate `diff` of length $N + 1$. For each $(L, R, V)$, execute `diff[L] += V` and `diff[R + 1] -= V`.
2. **Double prefix pass:** First sweep `diff` left to right to reconstruct $A[i] = \sum_{j=0}^{i} \text{diff}[j]$. Second, build the 1-padded prefix sum $P[0] = 0$, $P[k] = \sum_{i=0}^{k-1} A[i]$.

**Invariant:** By telescoping cancellation, each update contributes $+V$ for $i \in [L, R]$ and $+V - V = 0$ for $i > R$. Once $A$ is reconstructed, $P[b + 1] - P[a]$ returns the exact sum over $[a, b]$ in $O(1)$ without boundary branches.

### Worked Dry Run

Input: $N = 5$, updates `(1, 3, 2)`, `(0, 2, 4)`, `(3, 4, -1)`, queries `(1, 3)` and `(0, 4)`.

| Stage | Indices `0..5` (or `0..4`) | Explanation |
| :--- | :--- | :--- |
| After updates (`diff`) | `[4, 2, 0, -5, -2, 1]` | `+4` at 0, `-4` at 3; `+2` at 1, `-2` at 4; `-1` at 3, `+1` at 5 |
| Prefix 1 (`arr`) | `[4, 6, 6, 1, -1]` | Running sum of `diff[0..4]` |
| Prefix 2 (`pref`) | `[0, 4, 10, 16, 17, 16]` | 1-padded cumulative sum of `arr` |
| Query `[1, 3]` | `pref[4] - pref[1] = 17 - 4 = 13` | Matches `6 + 6 + 1 = 13` |
| Query `[0, 4]` | `pref[5] - pref[0] = 16 - 0 = 16` | Matches `4 + 6 + 6 + 1 - 1 = 16` |

### Python 3 Implementation

```python
def range_update_and_query(
    n: int,
    updates: list[tuple[int, int, int]],
    queries: list[tuple[int, int]],
) -> list[int]:
    """Apply offline [l, r] += v updates, then answer [a, b] sum queries."""
    diff = [0] * (n + 1)
    for l, r, v in updates:
        diff[l] += v
        diff[r + 1] -= v

    pref = [0] * (n + 1)
    running = 0
    for i in range(n):
        running += diff[i]
        pref[i + 1] = pref[i] + running

    return [pref[b + 1] - pref[a] for a, b in queries]


assert range_update_and_query(
    5, [(1, 3, 2), (0, 2, 4), (3, 4, -1)], [(1, 3), (0, 4)]
) == [13, 16]
```

## Problem 3: Counting Subarrays with Target Sum $K$

**Statement:** Given $N \le 2 \times 10^5$ integers $A[0 \dots N-1]$ (including negatives and zeros) and a target $K$, count the number of pairs $(l, r)$ with $0 \le l \le r < N$ such that $\sum_{i=l}^{r} A[i] = K$.

### Intuition and Correctness Sketch

Negative values break sliding-window monotonicity, so rewrite the subarray condition using 1-padded prefix sums:
$$\sum_{i=l}^{r} A[i] = K \iff P[r + 1] - P[l] = K \iff P[l] = P[r + 1] - K$$

**Invariant:** Before recording $P[r + 1]$, the dictionary `freq` maps every prefix sum value $s$ to the exact count of indices $l \in [0, r]$ with $P[l] = s$. Seeding `freq = {0: 1}` accounts for the empty prefix $P[0] = 0$, ensuring subarrays starting at index $0$ are counted. Querying `freq.get(pref - k, 0)` before incrementing `freq[pref]` prevents counting empty subarrays when $K = 0$.

### Worked Dry Run

Input: `A = [1, 2, -1, 2, 1]`, `K = 3`. Start with `pref = 0`, `freq = {0: 1}`, `ans = 0`.

| Index `r` | `x = A[r]` | New `pref` | Needed `pref - 3` | Matches Added | Matched Subarray |
| :---: | :---: | :---: | :---: | :---: | :--- |
| 0 | `1` | `1` | `-2` | `0` | — |
| 1 | `2` | `3` | `0` | `+1` | `[1, 2]` |
| 2 | `-1` | `2` | `-1` | `0` | — |
| 3 | `2` | `4` | `1` | `+1` | `[2, -1, 2]` |
| 4 | `1` | `5` | `2` | `+1` | `[2, 1]` |

Total matching subarrays: `3`.

### Python 3 Implementation

```python
import random


def count_subarrays_with_sum(arr: list[int], target: int) -> int:
    """Count contiguous subarrays summing to target in expected O(N) time."""
    salt = random.getrandbits(32)
    freq: dict[int, int] = {0 ^ salt: 1}
    pref = 0
    total = 0
    for x in arr:
        pref += x
        total += freq.get((pref - target) ^ salt, 0)
        key = pref ^ salt
        freq[key] = freq.get(key, 0) + 1
    return total


assert count_subarrays_with_sum([1, 2, -1, 2, 1], 3) == 3
assert count_subarrays_with_sum([0, 0, 0], 0) == 6
```

## Common Pitfalls

- **Initializing Kadane's `best = 0`:** Returns `0` on all-negative arrays when a non-empty subarray is required. Always seed `curr = best = arr[0]`.
- **Forgetting `diff` length $N + 1$:** Writing `diff[r + 1] -= v` on a length-$N$ list raises `IndexError` whenever $r = N - 1$.
- **Omitting `freq[0] = 1` or updating before querying:** Missing `0` drops subarrays starting at index $0$; incrementing `freq[pref]` before adding `freq[pref - k]` falsely counts empty subarrays when $K = 0$.
- **Unprotected integer keys in Codeforces Python `dict`:** Adversarial anti-hash tests can force $O(N^2)$ hash collisions on raw integer keys; XORing keys with a random 32-bit `salt` eliminates deterministic hacks.

## Complexity Summary

| Problem | Technique | Time Complexity | Extra Space |
| :--- | :--- | :---: | :---: |
| Maximum Subarray Sum | Kadane's DP / prefix min | $O(N)$ | $O(1)$ |
| Offline Range Add + Sum Query | Difference array + prefix sum | $O(N + M + Q)$ | $O(N)$ |
| Subarrays with Target Sum $K$ | Prefix sum + salted hash map | $O(N)$ expected | $O(N)$ |
