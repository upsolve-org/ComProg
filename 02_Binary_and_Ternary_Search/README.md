# Binary and Ternary Search

Binary search and ternary search reduce massive search spaces—up to $10^{18}$ integers or continuous real intervals—down to a handful of probes. In competitive programming, locating an element in a sorted array is only the beginning; the signature contest application is **Binary Search on the Answer**, which converts difficult optimization problems ("minimize the maximum..." or "maximize the minimum...") into straightforward feasibility checks.

## Monotonicity and Binary Search

Binary search applies to any boolean predicate $P(x) \in \{\text{False}, \text{True}\}$ over an ordered domain $[L, R]$ whenever $P$ is **monotonic**, meaning it flips truth value at most once:
$$\text{False, False, } \dots, \text{ False, True, True, } \dots, \text{ True}$$
or the reverse:
$$\text{True, True, } \dots, \text{ True, False, False, } \dots, \text{ False}$$

Each probe at the midpoint $m = \lfloor (lo + hi) / 2 \rfloor$ discards half of the remaining candidates. Over an interval of width $W = R - L + 1$, binary search terminates in at most $\lceil \log_2 W \rceil$ evaluations—only 60 probes for $W = 10^{18}$.

### Worked Example: Finding the First Index $\ge \text{target}$

On `a = [1, 10, 10, 10, 20, 30]` with predicate `a[i] >= 10`, maintain the invariant that the answer (if one exists) lies in `[lo, hi]` or has already been recorded in `ans`:

```python
def first_at_least(a, target):
    lo, hi, ans = 0, len(a) - 1, -1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if a[mid] >= target:
            ans = mid          # valid candidate; search left for an earlier one
            hi = mid - 1
        else:
            lo = mid + 1
    return ans


a = [1, 10, 10, 10, 20, 30]
print(first_at_least(a, 10))  # 1 (first of the three 10s)
print(first_at_least(a, 15))  # 4 (value 20)
print(first_at_least(a, 99))  # -1 (none)
```

Trace for `target = 10`:
1. `lo = 0, hi = 5 -> mid = 2`, `a[2] = 10 >= 10` holds: `ans = 2, hi = 1`.
2. `lo = 0, hi = 1 -> mid = 0`, `a[0] = 1 >= 10` fails: `lo = 1`.
3. `lo = 1, hi = 1 -> mid = 1`, `a[1] = 10 >= 10` holds: `ans = 1, hi = 0`.
4. `lo = 1 > hi = 0`: loop stops and returns `1`.

## Built-In C-Speed Binary Search: `bisect`

For sorted Python lists, the standard library `bisect` module runs in C:
- `bisect.bisect_left(a, x)`: first index `i` where `a[i] >= x` (or `len(a)` if all elements are `< x`).
- `bisect.bisect_right(a, x)`: first index `i` where `a[i] > x` (or `len(a)` if all elements are `<= x`).
- Count of elements equal to `x`: `bisect_right(a, x) - bisect_left(a, x)`.
- Count of elements in inclusive value range `[L, R]`: `bisect_right(a, R) - bisect_left(a, L)`.

## Floating-Point Binary Search

On real domains, never write `while hi - lo > 1e-9`. When `lo` and `hi` are near $10^9$, IEEE 754 `float` (53 bits of significand) has spacing $\approx 2 \times 10^{-7} > 10^{-9}$, causing an **infinite loop**. Instead, execute a fixed iteration count (80 to 100 iterations):
$$\frac{hi - lo}{2^{100}} < 10^{-30} \cdot (hi - lo)$$
which achieves full 64-bit IEEE double precision with guaranteed termination.

```python
def float_bisect(lo, hi, check, iterations=100):
    for _ in range(iterations):
        mid = (lo + hi) * 0.5
        if check(mid):
            hi = mid
        else:
            lo = mid
    return (lo + hi) * 0.5
```

## Ternary Search on Unimodal Functions

When an objective function $f(x)$ is **strictly unimodal** (strictly decreasing to a unique minimum then strictly increasing, or strictly increasing to a unique peak then strictly decreasing), evaluating two interior trisection points:
$$m_1 = lo + \frac{hi - lo}{3}, \qquad m_2 = hi - \frac{hi - lo}{3}$$
eliminates one-third of the search interval on every step. For integer domains, stop when `hi - lo <= 2` and inspect the remaining $\le 3$ integers directly—or even better, binary search on the discrete derivative `f(mid) <= f(mid + 1)` whenever no flat plateaus exist.

## Included Source Files

- `binary_search_templates.md` — Loop invariants, lower/upper bound, `bisect`, binary search on answer, fractional maximization, and real bisection.
- `ternary_search.md` — Unimodality proofs, continuous and integer ternary search, golden-section search, and 2D nested optimization.
