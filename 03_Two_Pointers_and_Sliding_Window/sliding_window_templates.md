# Sliding Windows

A sliding window maintains a contiguous subarray `[L, R]` as its endpoints sweep left-to-right across an array or string. Instead of recomputing an aggregate over `[L, R]` from scratch in $O(R - L + 1)$ time, you update it incrementally in $O(1)$ whenever `R` absorbs a new element or `L` evicts an old one.

## Intuition and Recognition

Identify which of the four sliding-window regimes fits the problem before writing any code:

1. **Fixed-length window (length $K$):** `R` runs from $K$ to $N - 1$ while `L = R - K + 1` moves in lockstep. The aggregate only needs an insert of `a[R]` and an eviction of `a[R - K]`. For non-invertible extrema (minimum or maximum over every length-$K$ window), replace the scalar accumulator with a **monotonic deque**.
2. **Variable-length longest valid window (downward-closed predicate):** Validity holds under shrinking. Expand `R` by $1$, then shrink `L` while the window is **invalid** until validity is restored. Update `best = max(best, R - L + 1)` *after* the `while` loop.
3. **Variable-length shortest covering window (upward-closed predicate):** Validity holds under expanding. Expand `R` by $1$, then while the window is **valid**, record `best = min(best, R - L + 1)` *inside* the `while` loop and shrink `L` to try to tighten it further.
4. **Exact-$K$ counting via subtraction:** When the predicate is "exactly $K$ distinct elements" (or "exactly $K$ special items"), it is neither upward-closed nor downward-closed. Compute `at_most(K) - at_most(K - 1)` using two downward-closed windows.

### Monotonicity Requirement and Why Negative Elements Break It

Variable sliding windows on subarray sums require **non-negative elements** ($a[i] \ge 0$). Only then is the subarray sum monotone with respect to window inclusion: expanding never decreases the sum and shrinking never increases it.

**Counterexample with negative values:** Let `a = [3, -2, 4, -3, 2]` and `S = 2`, asking for the longest subarray with sum $\le 2$.

- At `R = 0`, `[3]` has sum $3 > 2$, so a sliding window shrinks `L` to `1` (discarding index `0` permanently).
- Yet the entire array `[0..4]` has sum $3 - 2 + 4 - 3 + 2 = 4$ and prefix `[0..3] = [3, -2, 4, -3]` has sum $2 \le 2$ with length $4$. Because `L = 0` was already evicted, the sliding window misses `[0..3]` and reports length $3$ (`[-2, 4, -3]` or `[4, -3, 2]`).

When negative values are present:
- For **shortest subarray with sum $\ge S$**: build prefix sums $P[0..N]$ and maintain a monotonic increasing deque of candidate starting indices $j$ (LeetCode 862 / Codeforces classic), still $O(N)$.
- For **longest subarray with sum $\le S$**: build prefix sums $P[0..N]$, maintain prefix-minimum indices or a coordinate-compressed Fenwick tree, and query the earliest $j$ with $P[j] \ge P[i] - S$ in $O(N \log N)$.
- For **count of subarrays with exact sum $= S$**: prefix sums + hash map in $O(N)$.

## Formal Proofs and Amortized Analysis

### Amortized $O(N)$ Pointer-Movement Bound

In every variable sliding window:
- `R` starts at `0` and advances by `+1` in each of the $N$ outer iterations.
- `L` starts at `0`, never moves left, and never exceeds `R + 1` (at `L = R + 1` the window is empty).
- Total increments of `R` $= N$; total increments of `L` $\le N$.
- Therefore the combined number of element insertions and evictions is at most $2N$. With $O(1)$ work per add/remove, the runtime is $\Theta(N)$.

### Proof of `exact_k = at_most(k) - at_most(k - 1)`

Let $S_k$ be the set of all subarrays $[i, j]$ containing at most $k$ distinct values, and let $E_k$ be the set containing exactly $k$ distinct values. For every integer $k \ge 1$, $S_{k-1} \subseteq S_k$ and $E_k = S_k \setminus S_{k-1}$. Hence:

$$|E_k| = |S_k| - |S_{k-1}|$$

For a fixed right endpoint $R$, let $L(R)$ be the smallest index such that $[L(R), R]$ has at most $k$ distinct elements. Because removing elements from the left cannot increase the distinct count, a subarray $[i, R]$ belongs to $S_k$ if and only if $L(R) \le i \le R$. There are exactly $R - L(R) + 1$ such indices $i$, and summing over $R = 0, \dots, N - 1$ counts every element of $S_k$ once.

### Proof of the Monotonic Deque $O(N)$ Bound

To find $\max(a[i - K + 1 .. i])$ for every $i \ge K - 1$, maintain a deque `dq` of indices in strictly increasing index order and strictly decreasing value order (`a[dq[0]] > a[dq[1]] > ...`). Whenever a new index `i` arrives, any older index `j < i` in the deque with `a[j] <= a[i]` can **never** be the maximum of the current window or any future window (because `i` is both larger-or-equal and expires strictly later). Popping `j` from the back is lossless. Each of the $N$ indices enters the back once and leaves (from front or back) at most once: at most $2N$ deque operations total, hence $O(N)$.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Variable Longest Window with Sum $\le S$

Input: `arr = [2, 1, 5, 1, 1]`, `max_s = 7`.

| `R` | `arr[R]` | Sum after add | Shrink actions | Valid `[L..R]` | `curr_sum` | Length | `max_len` |
| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | 2 | 2 | none | `[0..0]` | 2 | 1 | 1 |
| 1 | 1 | 3 | none | `[0..1]` | 3 | 2 | 2 |
| 2 | 5 | 8 | pop `arr[0]=2` (`L`: 0 -> 1) | `[1..2]` | 6 | 2 | 2 |
| 3 | 1 | 7 | none | `[1..3]` | 7 | 3 | 3 |
| 4 | 1 | 8 | pop `arr[1]=1` (`L`: 1 -> 2) | `[2..4]` | 7 | 3 | 3 |

Answer: `3` (achieved by `[1, 5, 1]` and `[5, 1, 1]`).

### Dry Run 2: Shortest Covering Window

Input: `s = "ABACBC"`, target `t = "ABC"` (need 1 `'A'`, 1 `'B'`, 1 `'C'`; `required = 3`).

| `R` | `s[R]` | `formed` | Inner shrink while `formed == 3` | Best window |
| :---: | :---: | :---: | :--- | :--- |
| 0 | `'A'` | 1 | — | none |
| 1 | `'B'` | 2 | — | none |
| 2 | `'A'` | 2 | — | none |
| 3 | `'C'` | 3 | Record `[0..3]="ABAC"` (len 4); pop `s[0]='A'` (`L`->1, still `formed=3`); record `[1..3]="BAC"` (len 3); pop `s[1]='B'` (`L`->2, `formed=2`, stop) | `"BAC"` (len 3) |
| 4 | `'B'` | 3 | Record `[2..4]="ACB"` (len 3); pop `s[2]='A'` (`L`->3, `formed=2`, stop) | `"BAC"` (len 3) |
| 5 | `'C'` | 2 | — | `"BAC"` (len 3) |

### Dry Run 3: Counting Subarrays with At Most $K$ Distinct Elements

Input: `arr = [1, 2, 1, 3, 2]`, `k = 2`.

| `R` | `arr[R]` | Shrink actions | Valid `[L..R]` | `distinct` | Added `R - L + 1` | Running `total` |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | 1 | none | `[0..0]` = `[1]` | 1 | 1 | 1 |
| 1 | 2 | none | `[0..1]` = `[1, 2]` | 2 | 2 | 3 |
| 2 | 1 | none | `[0..2]` = `[1, 2, 1]` | 2 | 3 | 6 |
| 3 | 3 | pop `arr[0]=1` (count of `1` drops 2 -> 1), then pop `arr[1]=2` (count of `2` drops 1 -> 0, `L`: 0 -> 2) | `[2..3]` = `[1, 3]` | 2 | 2 | 8 |
| 4 | 2 | pop `arr[2]=1` (`L`: 2 -> 3) | `[3..4]` = `[3, 2]` | 2 | 2 | 10 |

For `k = 1` on the same array, every single element is distinct from its neighbors, so `at_most(1) = 5`. Therefore `exact(2) = 10 - 5 = 5` subarrays (`[1,2]`, `[2,1]`, `[1,2,1]`, `[1,3]`, `[3,2]`).

## Clean Python Reference Implementations

### 1. Fixed-Length Window Sum and Monotonic Deque Maximum

```python
from collections import deque


def max_fixed_window_sum(arr, k):
    """
    Maximum sum over all contiguous subarrays of exact length k (1 <= k <= len(arr)).
    Works for ANY integers (including negative numbers).
    Time: O(N), Space: O(1).
    """
    window_sum = sum(arr[:k])
    best = window_sum
    for i in range(k, len(arr)):
        window_sum += arr[i] - arr[i - k]
        if window_sum > best:
            best = window_sum
    return best


def sliding_window_maximum(arr, k):
    """
    Returns the maximum of every contiguous window of length k.
    Time: O(N), Space: O(K).
    """
    dq = deque()  # stores indices with strictly decreasing values in arr
    res = []
    for i, x in enumerate(arr):
        while dq and arr[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            res.append(arr[dq[0]])
    return res
```

### 2. Variable-Length Longest Subarray with Sum $\le S$

```python
def longest_subarray_sum_at_most_s(arr, max_s):
    """
    Length of the longest contiguous subarray with sum <= max_s.
    Requires arr[i] >= 0 for all i.
    Time: O(N), Space: O(1).
    """
    if max_s < 0:
        return 0
    left = 0
    curr_sum = 0
    max_len = 0
    for right, x in enumerate(arr):
        curr_sum += x
        while curr_sum > max_s:
            curr_sum -= arr[left]
            left += 1
        length = right - left + 1
        if length > max_len:
            max_len = length
    return max_len
```

Notice that when a single element satisfies `arr[right] > max_s` (with `max_s >= 0`), the `while` loop evicts `arr[right]` as well, setting `left = right + 1` and `curr_sum = 0 <= max_s`. The loop terminates naturally and `right - left + 1 = 0`.

### 3. Variable-Length Shortest Covering Window

```python
from collections import Counter, defaultdict


def min_covering_window(s, t):
    """
    Shortest substring of s containing every character of t with at least its multiplicity in t.
    Returns "" if no covering window exists.
    Time: O(|s| + |t|), Space: O(|alphabet|).
    """
    if not t or len(t) > len(s):
        return ""

    need = Counter(t)
    required = len(need)
    window = defaultdict(int)
    formed = 0

    best_len = float("inf")
    best_l = 0
    left = 0

    for right, ch in enumerate(s):
        window[ch] += 1
        if ch in need and window[ch] == need[ch]:
            formed += 1

        # Shrink while the window covers all required characters
        while formed == required:
            if right - left + 1 < best_len:
                best_len = right - left + 1
                best_l = left
            out = s[left]
            window[out] -= 1
            if out in need and window[out] < need[out]:
                formed -= 1
            left += 1

    return "" if best_len == float("inf") else s[best_l : best_l + best_len]
```

### 4. At-Most-$K$ and Exact-$K$ Distinct Subarrays

```python
from collections import defaultdict


def at_most_k_distinct(arr, k):
    """
    Counts contiguous subarrays with at most k distinct values.
    Time: O(N), Space: O(min(N, U)).
    """
    if k <= 0:
        return 0
    counts = defaultdict(int)
    left = 0
    distinct = 0
    total = 0
    for right, x in enumerate(arr):
        if counts[x] == 0:
            distinct += 1
        counts[x] += 1
        while distinct > k:
            out = arr[left]
            counts[out] -= 1
            if counts[out] == 0:
                distinct -= 1
            left += 1
        total += right - left + 1
    return total


def exactly_k_distinct(arr, k):
    """Counts contiguous subarrays with exactly k distinct values in O(N)."""
    if k <= 0:
        return 0
    return at_most_k_distinct(arr, k) - at_most_k_distinct(arr, k - 1)
```

## Common Pitfalls and Edge Cases

1. **Negative elements in variable sum window:** Fixed-length windows (`max_fixed_window_sum`, `sliding_window_maximum`) work with negative numbers; variable-length sum windows do **not**.
2. **`at_most_k_distinct` when `k == 0`:** Without `if k <= 0: return 0`, calling `exactly_k_distinct(arr, 1)` invokes `at_most_k_distinct(arr, 0)`, which is safe only if `k == 0` returns `0` (and `k = -1` would crash with `IndexError`). Always guard `k <= 0`.
3. **Updating `best` on the wrong side of the `while` loop:**
   - For **longest valid** (downward-closed), shrink while *invalid*, then update `best` **after** the `while` loop.
   - For **shortest covering** (upward-closed), shrink while *valid*, and update `best` **inside** the `while` loop before removing `a[left]`.
4. **Initializing `best` to `0` on negative fixed-window sums:** If all elements can be negative, initializing `best = 0` returns `0` instead of the true negative maximum. Always initialize `best = window_sum` (the first complete window) or `-10**18`.
5. **Recomputing `len(counts)` without deleting zero keys:** In `defaultdict(int)`, decrementing `counts[out]` to `0` leaves the key in the dictionary! Track an explicit `distinct` integer counter rather than using `len(counts)`.

## Exact Time and Space Complexity

| Template | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| `max_fixed_window_sum` | $O(N)$ | $O(1)$ | Works with negative numbers |
| `sliding_window_maximum` | $O(N)$ | $O(K)$ | Each index pushed/popped at most once |
| `longest_subarray_sum_at_most_s` | $O(N)$ | $O(1)$ | Requires $a[i] \ge 0$ |
| `min_covering_window` | $O(\|s\| + \|t\|)$ | $O(\|\Sigma\|)$ | Update `best` inside shrink loop |
| `at_most_k_distinct` | $O(N)$ | $O(\min(N, U))$ | Guard `k <= 0` |
| `exactly_k_distinct` | $O(N)$ | $O(\min(N, U))$ | Two linear scans: `atMost(k) - atMost(k-1)` |
