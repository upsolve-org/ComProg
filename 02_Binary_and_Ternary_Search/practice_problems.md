# Practice Walkthrough: Binary and Ternary Search

This walkthrough demonstrates the three primary contest search patterns: maximizing a minimum via binary search on the answer, minimizing a maximum via half-open binary search, and optimizing a strictly convex continuous objective via ternary search. For full loop invariants and template variants, see [[binary_search_templates|Binary Search Templates]] and [[ternary_search|Ternary Search]].

## Problem 1: Aggressive Cows (Maximize the Minimum Distance)

**Statement:** Given $N \le 2 \times 10^5$ stall positions $X[0 \dots N-1]$ on a line and $C$ cows ($2 \le C \le N$), assign each cow to a distinct stall to **maximize** the minimum distance between any two cows.

### Intuition and Correctness Sketch

Directly picking stall subsets is exponential, so flip the question into a feasibility check $P(d)$: *"Can we place $C$ cows so every adjacent pair is at least $d$ apart?"* If spacing $d$ is achievable, every smaller spacing $d' < d$ is also achievable, giving a monotone sequence `True, ..., True, False, ..., False` over $[0, X_{\max} - X_{\min}]$.

**Invariant and Greedy Proof:** Sort $X$ ascending. To test $P(d)$, place cow 1 at $X[0]$ and place each subsequent cow at the leftmost stall $\ge \text{last} + d$. By an exchange argument, shifting the $k$-th cow of any valid placement as far left as possible never reduces the remaining room for cows $k+1 \dots C$. In the binary search over `[lo, hi]`, every distance $> hi$ is proven infeasible and `ans` holds the largest distance proven feasible so far.

### Worked Dry Run

Input: `stalls = [1, 2, 8, 4, 9]` (sorted: `[1, 2, 4, 8, 9]`), `C = 3`. Search bounds: `lo = 0`, `hi = 9 - 1 = 8`.

| Step | `lo` | `hi` | `mid` | Greedy Placement with Gap $\ge \text{mid}$ | Feasible? | Update |
| :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| 1 | 0 | 8 | 4 | `1 -> 8` (only 2 cows) | False | `hi = 3` |
| 2 | 0 | 3 | 1 | `1 -> 2 -> 4` (3 cows) | True | `ans = 1, lo = 2` |
| 3 | 2 | 3 | 2 | `1 -> 4 -> 8` (3 cows) | True | `ans = 2, lo = 3` |
| 4 | 3 | 3 | 3 | `1 -> 4 -> 8` (3 cows) | True | `ans = 3, lo = 4` |

Loop exits with `lo = 4 > hi = 3` and returns `3`.

### Python 3 Implementation

```python
def max_min_distance(stalls: list[int], cows: int) -> int:
    """Return the largest achievable minimum gap between any two placed cows."""
    pos = sorted(stalls)

    def can_place(min_gap: int) -> bool:
        placed = 1
        last = pos[0]
        for x in pos[1:]:
            if x - last >= min_gap:
                placed += 1
                last = x
                if placed == cows:
                    return True
        return False

    lo, hi = 0, pos[-1] - pos[0]
    ans = 0
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if can_place(mid):
            ans = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return ans


assert max_min_distance([1, 2, 8, 4, 9], 3) == 3
assert max_min_distance([5, 5, 5], 3) == 0
```

## Problem 2: Array Division (Minimize the Maximum Subarray Sum)

**Statement:** Partition an array $A[0 \dots N-1]$ of $N \le 2 \times 10^5$ positive integers into at most $K$ contiguous subarrays so that the **maximum** subarray sum is as small as possible.

### Intuition and Correctness Sketch

Let $Q(cap)$ be the predicate: *"Can $A$ be split into at most $K$ contiguous blocks whose sums are each $\le cap$?"* Since increasing $cap$ can only decrease or preserve the number of blocks needed, $Q(cap)$ is monotone `False, ..., False, True, ..., True` on the interval $[\max(A), \sum A]$.

**Invariant:** To test $Q(cap)$, greedily append elements to the current block until the next element would exceed $cap$, then open a new block. By Greedy Stays Ahead, after $b$ blocks this covers at least as long a prefix as any other valid partition with cap $cap$. Using half-open `[lo, hi)` initialized to `lo = max(arr)`, `hi = sum(arr)`, every value `< lo` is `False` and `hi` is guaranteed `True`; termination at `lo == hi` yields the exact minimum feasible cap.

### Worked Dry Run

Input: `A = [2, 4, 7, 3, 5]`, `K = 3`. Bounds: `lo = max(A) = 7`, `hi = sum(A) = 21`.

| Step | `lo` | `hi` | `mid` | Greedy Blocks with Sum $\le \text{mid}$ | Blocks $\le 3$? | Update |
| :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| 1 | 7 | 21 | 14 | `[2, 4, 7]`, `[3, 5]` (2 blocks) | True | `hi = 14` |
| 2 | 7 | 14 | 10 | `[2, 4]`, `[7]`, `[3, 5]` (3 blocks) | True | `hi = 10` |
| 3 | 7 | 10 | 8 | `[2, 4]`, `[7]`, `[3, 5]` (3 blocks) | True | `hi = 8` |
| 4 | 7 | 8 | 7 | `[2, 4]`, `[7]`, `[3]`, `[5]` (4 blocks) | False | `lo = 8` |

Loop stops at `lo == hi == 8` and returns `8`.

### Python 3 Implementation

```python
def min_max_subarray_sum(arr: list[int], k: int) -> int:
    """Return the minimum possible maximum sum across at most k contiguous blocks."""
    def feasible(cap: int) -> bool:
        blocks = 1
        curr = 0
        for x in arr:
            if curr + x > cap:
                blocks += 1
                curr = x
                if blocks > k:
                    return False
            else:
                curr += x
        return True

    lo, hi = max(arr), sum(arr)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo


assert min_max_subarray_sum([2, 4, 7, 3, 5], 3) == 8
assert min_max_subarray_sum([10, 10, 10], 1) == 30
```

## Problem 3: Weighted Cubic Meeting Point (Continuous Ternary Search)

**Statement:** Given $N \le 10^5$ houses at real coordinates $x_i$ with positive weights $w_i > 0$, find a meeting coordinate $p \in \mathbb{R}$ minimizing the weighted cubic travel cost:
$$f(p) = \sum_{i=1}^{N} w_i \, |p - x_i|^3$$

### Intuition and Correctness Sketch

Unlike $|p - x_i|$ (solved by the weighted median) or $(p - x_i)^2$ (solved by the weighted mean), cubic distance has no simple single-pass formula. However, each term $g_i(p) = w_i |p - x_i|^3$ has second derivative $g_i''(p) = 6 w_i |p - x_i| \ge 0$, positive everywhere except $p = x_i$. Any positive weighted sum of strictly convex functions is strictly convex—and therefore **strictly unimodal** with a unique global minimizer $p^* \in [\min x_i, \max x_i]$.

**Invariant:** For two trisection points $m_1 = lo + (hi - lo)/3$ and $m_2 = hi - (hi - lo)/3$, if $f(m_1) < f(m_2)$ then $p^*$ cannot lie in $(m_2, hi]$, so set `hi = m2`; otherwise $p^*$ cannot lie in $[lo, m_1)$, so set `lo = m1`. Running 100 fixed iterations shrinks the bracket by $(2/3)^{100} < 2.5 \times 10^{-18}$, exceeding 64-bit IEEE float precision without epsilon-loop hangs.

### Worked Dry Run

Input: houses `(x=0, w=1)`, `(x=3, w=2)`, `(x=9, w=1)`. Initial bracket: `[0.0, 9.0]`.

| Iter | `lo` | `hi` | `m1` | `f(m1)` | `m2` | `f(m2)` | Decision |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 0.0000 | 9.0000 | 3.0000 | 243.0000 | 6.0000 | 297.0000 | `f(m1) < f(m2)` -> `hi = 6.0000` |
| 2 | 0.0000 | 6.0000 | 2.0000 | 353.0000 | 4.0000 | 191.0000 | `f(m1) >= f(m2)` -> `lo = 2.0000` |
| 3 | 2.0000 | 6.0000 | 3.3333 | 219.0741 | 4.6667 | 192.2593 | `f(m1) >= f(m2)` -> `lo = 3.3333` |
| 4 | 3.3333 | 6.0000 | 4.2222 | 187.9849 | 5.1111 | 211.1509 | `f(m1) < f(m2)` -> `hi = 5.1111` |

After 100 iterations, $p^* \approx 4.309475$ with minimum cost $f(p^*) \approx 187.720872$.

### Python 3 Implementation

```python
def min_cubic_meeting_point(houses: list[tuple[float, float]]) -> tuple[float, float]:
    """Return (best_p, min_cost) minimizing sum(w * |p - x|^3) via ternary search."""
    def cost(p: float) -> float:
        return sum(w * abs(p - x) ** 3 for x, w in houses)

    lo = min(x for x, _ in houses)
    hi = max(x for x, _ in houses)
    for _ in range(100):
        third = (hi - lo) / 3.0
        m1 = lo + third
        m2 = hi - third
        if cost(m1) < cost(m2):
            hi = m2
        else:
            lo = m1
    best_p = 0.5 * (lo + hi)
    return best_p, cost(best_p)


p_opt, c_opt = min_cubic_meeting_point([(0.0, 1.0), (3.0, 2.0), (9.0, 1.0)])
assert abs(p_opt - 4.309475) < 1e-5 and abs(c_opt - 187.720872) < 1e-4
```

## Common Pitfalls

- **Wrong search bounds:** Setting `lo = 1` in Aggressive Cows fails when duplicate stalls force answer `0`; setting `lo = 0` in Array Division instead of `max(arr)` lets a single element exceed `cap` unless guarded inside `feasible`.
- **Infinite loops on float ternary/binary search:** Writing `while hi - lo > 1e-9` can hang forever near large coordinates ($10^9$) because IEEE 754 spacing exceeds `1e-9`. Always use a fixed iteration count (80–100).
- **Applying ternary search to flat plateaus:** If $f(m_1) == f(m_2)$ on a flat plateau away from the extremum, ternary search cannot tell which side holds the optimum. Verify strict unimodality (or strict convexity) before using it.

## Complexity Summary

| Problem | Search Pattern | Time Complexity | Extra Space |
| :--- | :--- | :---: | :---: |
| Aggressive Cows | Binary search on answer (max-min) | $O(N \log N + N \log D)$ | $O(N)$ |
| Array Division | Half-open binary search (min-max) | $O(N \log(\sum A))$ | $O(1)$ |
| Cubic Meeting Point | Continuous ternary search (100 iters) | $O(N \log(W / \varepsilon))$ | $O(1)$ |
