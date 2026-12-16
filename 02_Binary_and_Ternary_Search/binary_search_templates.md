# Binary Search Templates and Binary Search on Answer

## Intuition and Recognition

Binary search is the primary $O(\log W)$ tool for locating a boundary in a monotonic structure. While beginners associate it only with looking up a value in a sorted array, its highest-leverage role in contests is **Binary Search on the Answer**: transforming an optimization problem ("find the smallest capacity $X$ such that...") into a yes/no decision problem ("is capacity $X$ feasible?").

Reach for binary search immediately when you spot any of these cues:
- A sorted array (or sortable array) with $Q \le 2 \times 10^5$ queries asking for the first/last element meeting a threshold or the count of elements in $[L, R]$.
- Optimization phrasing: **"minimize the maximum ..."**, **"maximize the minimum ..."**, **"find the $k$-th smallest ..."**, or **"find the earliest time $t$ when ..."**.
- Huge answer bounds ($X \le 10^9$ or $10^{18}$) paired with a greedy or linear feasibility check that runs in $O(N)$ or $O(N \log N)$, yielding $O(N \log X)$ total time.

## Mathematical Foundation and Loop Invariants

Almost every binary search bug—off-by-one answers and infinite loops—disappears once you write down and enforce a formal **loop invariant**.

### 1. Monotonicity Condition

A boolean predicate $P: [L, R] \cap \mathbb{Z} \to \{\text{False}, \text{True}\}$ is **monotone non-decreasing** if:
$$x < y \implies P(x) \le P(y)$$
That is, $P$ evaluates to `False` on a prefix $[L, x^* - 1]$ and `True` on the suffix $[x^*, R]$ (with $x^* = R + 1$ if $P$ is never `True`).

### 2. Three Equivalent Invariant Styles

**Style A: Half-open `[lo, hi)` (for first `True` in `[L, R]`).**
- Initialize `lo = L`, `hi = R + 1` (notice `hi` starts **one past** the last valid index, representing "no valid element found").
- **Invariant:** For every $i < lo$, $P(i) = \text{False}$. For every $i \ge hi$ (within the domain), $P(i) = \text{True}$.
- Loop condition: `while lo < hi:`.
- Midpoint: `mid = lo + (hi - lo) // 2`. Because `lo < hi`, we strictly have `lo <= mid < hi`.
- Branch: if `P(mid)` is `True`, set `hi = mid` (strictly decreases `hi - lo` since `mid < hi`); otherwise set `lo = mid + 1` (strictly decreases `hi - lo` since `mid + 1 > lo`).
- Termination: `hi - lo` strictly decreases on every iteration, so the loop **must** terminate with `lo == hi == x*`.

**Style B: Closed `[lo, hi]` with explicit `ans` variable.**
- Initialize `lo = L`, `hi = R`, `ans = sentinel` (`R + 1` for first `True`, `L - 1` for last `True`).
- **Invariant:** Every candidate outside `[lo, hi]` has already been settled, and `ans` holds the best valid value seen so far.
- Loop condition: `while lo <= hi:`.
- Both branches strictly move past `mid` (`hi = mid - 1` or `lo = mid + 1`), making infinite loops structurally impossible.

**Style C: Sentinel `(lo, hi]` where `P(lo)` is guaranteed `False` and `P(hi)` is guaranteed `True`.**
- Loop condition: `while hi - lo > 1:`.
- Midpoint: `mid = lo + (hi - lo) // 2` satisfies `lo < mid < hi`.
- Update: `if P(mid): hi = mid` else `lo = mid`.
- On exit, `hi == lo + 1`, so `lo` is the **last `False`** and `hi` is the **first `True`** simultaneously!

### 3. Iteration Bound and Floating-Point Precision

On an integer domain of size $W = R - L + 1$, each iteration cuts the remaining candidates by at least half, so the total number of calls to `P` is at most $\lceil \log_2 W \rceil$ ($\le 30$ for $W = 10^9$, $\le 60$ for $W = 10^{18}$).

On a real interval $[L, R]$, running $K$ iterations shrinks the interval width to $(R - L) \cdot 2^{-K}$. Choosing $K = 80$ shrinks $[0, 10^9]$ to $10^9 / 2^{80} < 10^{-15}$; choosing $K = 100$ shrinks $[0, 10^{12}]$ to $< 10^{-18}$, exceeding IEEE 754 `float` precision without risking an infinite loop from `while hi - lo > eps`.

## Step-by-Step Worked Dry Runs

### Trace A: `lower_bound` and `upper_bound` on Duplicates

Array `A = [1, 4, 4, 4, 7]` (`len = 5`), target `x = 4`.

**`lower_bound` (first index with `A[i] >= 4`, half-open `[lo, hi)`):**

| Step | `lo` | `hi` | `mid` | `A[mid]` | `A[mid] >= 4`? | Update |
|---|---|---|---|---|---|---|
| Init | 0 | 5 | — | — | — | Invariant: `[0, 0)` `< 4`, `[5, 5)` `>= 4` |
| 1 | 0 | 5 | 2 | 4 | True | `hi = 2` |
| 2 | 0 | 2 | 1 | 4 | True | `hi = 1` |
| 3 | 0 | 1 | 0 | 1 | False | `lo = 1` |
| End | 1 | 1 | — | — | Loop stops | Returns `1` |

**`upper_bound` (first index with `A[i] > 4`, half-open `[lo, hi)`):**

| Step | `lo` | `hi` | `mid` | `A[mid]` | `A[mid] > 4`? | Update |
|---|---|---|---|---|---|---|
| Init | 0 | 5 | — | — | — | Invariant: `[0, 0)` `<= 4`, `[5, 5)` `> 4` |
| 1 | 0 | 5 | 2 | 4 | False | `lo = 3` |
| 2 | 3 | 5 | 4 | 7 | True | `hi = 4` |
| 3 | 3 | 4 | 3 | 4 | False | `lo = 4` |
| End | 4 | 4 | — | — | Loop stops | Returns `4` |

Count of `4`s in `A` is `upper_bound(A, 4) - lower_bound(A, 4) = 4 - 1 = 3`.

### Trace B: Binary Search on Answer (Aggressive Cows)

Stalls at `pos = [1, 2, 4, 8, 9]`, place $C = 3$ cows maximizing the minimum distance $d$ between any two cows. Predicate `can_place(d)`: greedily place the first cow at `pos[0]`, then place the next cow at the earliest stall $\ge \text{last} + d$. Notice `can_place(d)` is monotone `True ... True False ... False`, so we want **last `True`** in `[1, 8]`:

| Step | `lo` | `hi` | `mid` | Placed stalls (greedy) | `can_place(mid)` | Update (`ans`) |
|---|---|---|---|---|---|---|
| 1 | 1 | 8 | 4 | `1, 8` (only 2 cows) | False | `hi = 3` (`ans = 0`) |
| 2 | 1 | 3 | 2 | `1, 4, 8` (3 cows) | True | `ans = 2, lo = 3` |
| 3 | 3 | 3 | 3 | `1, 4, 8` (3 cows) | True | `ans = 3, lo = 4` |
| End | 4 | 3 | — | — | Stops | Returns `3` |

## Clean Reference Implementations

### 1. Manual `lower_bound`, `upper_bound`, and `bisect` Helpers

```python
import bisect


def lower_bound(arr, target):
    """First index i in [0, len(arr)] with arr[i] >= target."""
    lo, hi = 0, len(arr)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo


def upper_bound(arr, target):
    """First index i in [0, len(arr)] with arr[i] > target."""
    lo, hi = 0, len(arr)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] <= target:
            lo = mid + 1
        else:
            hi = mid
    return lo


def count_in_range(sorted_arr, left_val, right_val):
    """Count of elements x in sorted_arr with left_val <= x <= right_val."""
    if left_val > right_val:
        return 0
    return bisect.bisect_right(sorted_arr, right_val) - bisect.bisect_left(sorted_arr, left_val)
```

### 2. Generic Predicate Search (First `True` & Last `True`)

```python
def binary_search_first_true(lo: int, hi: int, check) -> int:
    """
    Minimum integer x in [lo, hi] where check(x) is True.
    Assumes False...False True...True. Returns hi + 1 if none exists.
    """
    ans = hi + 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if check(mid):
            ans = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return ans


def binary_search_last_true(lo: int, hi: int, check) -> int:
    """
    Maximum integer x in [lo, hi] where check(x) is True.
    Assumes True...True False...False. Returns lo - 1 if none exists.
    """
    ans = lo - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if check(mid):
            ans = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return ans
```

### 3. Binary Search on Answer: Aggressive Cows (Maximize Minimum Distance)

```python
def maximize_min_distance(stalls: list[int], cows: int) -> int:
    pos = sorted(stalls)

    def feasible(dist: int) -> bool:
        placed = 1
        last = pos[0]
        for x in pos[1:]:
            if x - last >= dist:
                placed += 1
                last = x
                if placed == cows:
                    return True
        return placed >= cows

    return binary_search_last_true(0, pos[-1] - pos[0], feasible)
```

### 4. Continuous Floating-Point Binary Search (Fixed Iterations)

```python
def float_binary_search_first_true(lo: float, hi: float, check, iterations: int = 100) -> float:
    """Finds boundary where continuous monotone check(x) flips from False to True."""
    left, right = float(lo), float(hi)
    for _ in range(iterations):
        mid = (left + right) * 0.5
        if check(mid):
            right = mid
        else:
            left = mid
    return (left + right) * 0.5
```

## Key Patterns and Contest Variations

1. **Minimize the Maximum (Book Allocation / Array Splitting into $K$ Subarrays).**
   Given array $A$ of positive integers, partition into $\le K$ contiguous subarrays minimizing the maximum subarray sum. `feasible(limit)` scans greedily: if any `x > limit` return `False`; otherwise start a new bucket whenever `running + x > limit`, and check `buckets <= K`. Search `first_true` on `[max(A), sum(A)]` in $O(N \log(\sum A))$.
2. **Maximum Ratio / Average Subarray (Fractional Binary Search).**
   To maximize $\frac{\sum_{i \in S} a_i}{\sum_{i \in S} b_i}$ ($b_i > 0$), test whether ratio $\ge x$:
   $$\frac{\sum a_i}{\sum b_i} \ge x \iff \sum_{i \in S} (a_i - x \cdot b_i) \ge 0$$
   This eliminates the division and converts the problem into checking whether the transformed array $c_i = a_i - x \cdot b_i$ has a valid subset/subarray of non-negative sum!
3. **$K$-th Smallest Element in Implicit Sorted Collections.**
   Find the $K$-th smallest value in an $N \times M$ multiplication table or among all pair sums $A_i + B_j$. Binary search the value `mid`, and let `check(mid)` return `count_at_most(mid) >= K`. The first `True` is guaranteed to exist in the collection!
4. **Exponential Search when the Upper Bound Is Unknown.**
   If you do not know `hi` in advance, start with `hi = 1` and double `hi *= 2` until `check(hi)` becomes `True`, then binary search `[hi // 2, hi]`. Total probes remain $O(\log x^*)$.

## Common Pitfalls and Edge-Case Traps

- **Infinite loop when updating `lo = mid` with floor division.**
  If `lo = 3, hi = 4`, then `mid = (lo + hi) // 2 = 3`. Setting `lo = mid` leaves `(lo, hi) = (3, 4)` forever! For a closed `[lo, hi]` last-true loop without `ans`, you **must** round up: `mid = (lo + hi + 1) // 2`—or avoid the trap completely by using `while lo <= hi:` with `ans` and `lo = mid + 1` / `hi = mid - 1`.
- **Upper bound `hi` set too tight.**
  If $N = 2 \times 10^5$ tasks each take $10^9$ seconds, the answer can reach $2 \times 10^{14}$. Setting `hi = 10**9` silently caps the answer and causes WA. Compute the exact safe upper bound from constraints (or find it with exponential doubling).
- **Floating-point `while hi - lo > 1e-9` infinite loop.**
  At magnitude $10^9$, adjacent 64-bit floats differ by $\approx 1.2 \times 10^{-7} > 10^{-9}$, so `mid` rounds to `lo` or `hi` and the loop hangs forever (TLE). Always use a fixed `for _ in range(100):` loop.
- **Forgetting to sort before `bisect` or manual `lower_bound`.**
  Binary search on an unsorted array runs in $O(\log N)$ and silently produces garbage.
- **Applying binary search to a non-monotone predicate.**
  Before coding, prove aloud: "If $X$ is valid, is $X + 1$ guaranteed to be valid?" If not (for instance, parity constraints where even $X$ works and odd $X$ does not), binary search fails—though sometimes splitting into even/odd domains restores monotonicity!

## Exact Time and Space Complexity Table

Let $N$ be array size, $W = R - L + 1$ be the integer answer domain width, $T_{\text{check}}$ be the cost of one predicate call, and $K$ be the fixed iteration count for real domains.

| Operation / Variant | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| `lower_bound` / `upper_bound` / `bisect` | $O(\log N)$ | $O(1)$ extra | Requires pre-sorted array ($O(N \log N)$ once) |
| Binary Search on Answer (integer) | $O(T_{\text{check}} \cdot \log W)$ | $O(S_{\text{check}})$ | $\le 60$ calls for $W \le 10^{18}$ |
| Binary Search on Answer (real) | $O(T_{\text{check}} \cdot K)$ | $O(S_{\text{check}})$ | $K = 80..100$ reaches full `float` precision |
| Exponential Search + Binary Search | $O(T_{\text{check}} \cdot \log x^*)$ | $O(S_{\text{check}})$ | No upper bound required in advance |
| Range frequency query via `bisect` | $O(\log N)$ per query | $O(1)$ extra | `bisect_right(a, R) - bisect_left(a, L)` |
