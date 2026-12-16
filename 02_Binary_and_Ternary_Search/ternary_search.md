# Ternary Search on Real and Integer Domains

## Intuition and Recognition

Binary search requires a monotonic predicate (crossing a threshold once). Many contest optimization problems instead minimize a convex ("U-shaped") cost function $f(x)$ or maximize a concave ("hill-shaped") reward function $f(x)$ whose slope changes sign once at an unknown extremum $x^*$. Examples include:
- Finding the point $x$ on a line (or $(x, y)$ in the plane) minimizing total weighted distance $\sum w_i \sqrt{(x - x_i)^2 + y_i^2}$ to $N$ targets.
- Finding the optimal time $t \ge 0$ when the maximum pairwise distance (or bounding box) of $N$ moving points is minimized.
- Optimizing a cost function formed as a sum of convex terms (since the sum of convex functions is always convex, and the pointwise maximum of convex functions is also convex!).

When evaluating $f(x)$ is cheap ($O(1)$ or $O(N)$) and $f$ is strictly unimodal on $[L, R]$, **Ternary Search** locates $x^*$ in $O(\log(R - L))$ evaluations without needing closed-form calculus.

## Mathematical Foundation and Invariants

### 1. Strict Unimodality Definition

A function $f: [L, R] \to \mathbb{R}$ is **strictly unimodal (minimization / valley)** if there exists a unique $x^* \in [L, R]$ such that:
- For all $a < b \le x^*$: $f(a) > f(b)$ (strictly decreasing on $[L, x^*]$).
- For all $x^* \le a < b$: $f(a) < f(b)$ (strictly increasing on $[x^*, R]$).

(For maximization / peak, reverse both inequalities.)

### 2. Proof of the Elimination Invariant and $2/3$ Shrink Rate

Choose two interior probe points $m_1 < m_2$ in $[lo, hi]$:
$$m_1 = lo + \frac{hi - lo}{3}, \qquad m_2 = hi - \frac{hi - lo}{3}$$

Consider the minimization case (valley at $x^*$):
- **Case 1: $f(m_1) < f(m_2)$.** Could $x^*$ lie in $[m_2, hi]$? Suppose for contradiction $x^* \ge m_2$. Then $m_1 < m_2 \le x^*$, so strict decrease on $[L, x^*]$ forces $f(m_1) > f(m_2)$, contradicting $f(m_1) < f(m_2)$. Therefore $x^* \in [lo, m_2]$, and we safely set `hi = m2`.
- **Case 2: $f(m_1) > f(m_2)$.** Symmetrically, $x^*$ cannot lie in $[lo, m_1]$, so $x^* \in [m_1, hi]$, and we safely set `lo = m1`.
- **Case 3: $f(m_1) == f(m_2)$.** Under **strict** unimodality, $m_1$ must lie strictly left of $x^*$ and $m_2$ strictly right of $x^*$ (so $x^* \in (m_1, m_2)$). Setting either `lo = m1` or `hi = m2` preserves $x^* \in [lo, hi]$!

After every iteration, the new interval length is:
$$L_{k+1} = \frac{2}{3} L_k \implies L_k = \left(\frac{2}{3}\right)^k L_0$$
How many iterations $k$ reach precision $\varepsilon$?
$$\left(\frac{2}{3}\right)^k L_0 \le \varepsilon \iff k \ge \frac{\ln(L_0 / \varepsilon)}{\ln(3/2)} \approx 2.466 \ln(L_0 / \varepsilon) \approx 1.71 \log_2(L_0 / \varepsilon)$$
- For $L_0 = 10^9$ and $\varepsilon = 10^{-9}$: $k \ge 2.466 \ln(10^{18}) \approx 103$.
- Running **150 to 200 iterations** gives $(2/3)^{200} \approx 6 \times 10^{-36}$, saturating 64-bit floating-point precision completely.

### 3. Why Plateaus Break Ternary Search

Suppose $f$ is only *weakly* unimodal with a flat plateau: `A = [5, 5, 5, 2, 5, 5, 5]`. If $m_1 = 2$ and $m_2 = 4$, then $f(m_1) = 5 = f(m_2)$ even though the minimum is at index $3$—or worse, if `A = [5, 5, 5, 5, 5, 2, 5]`, both $m_1 = 2$ and $m_2 = 4$ give `5` while the minimum at index $5$ lies **outside** $[m_1, m_2]$, so setting `hi = m2` discards the answer! Never apply ternary search when a function can have flat segments away from the optimum.

### 4. Golden-Section Search and Discrete Derivative Binary Search

- **Golden-Section Search (continuous):** Instead of splitting at $1/3$ and $2/3$ (which requires **2** fresh evaluations of $f$ per step), split at $m_1 = hi - \frac{hi - lo}{\varphi}$ and $m_2 = lo + \frac{hi - lo}{\varphi}$ where $\varphi = \frac{1 + \sqrt{5}}{2} \approx 1.618$. After shrinking the interval by factor $\varphi^{-1} \approx 0.618$, one of the old interior points lands **exactly** on one of the new interior points! Thus you only call $f$ **once** per iteration, cutting total evaluations by ~30% when $f$ is expensive.
- **Discrete Derivative Binary Search (integers):** On an integer domain with no flat plateaus, minimizing $f(x)$ is equivalent to finding the first integer $x$ where the forward difference $\Delta f(x) = f(x + 1) - f(x) \ge 0$ (i.e., `f(mid) <= f(mid + 1)`). That uses binary search (shrinking by $1/2$ instead of $2/3$ per two calls), which is faster and simpler!

## Step-by-Step Worked Dry Run: Discrete Ternary Search

Minimize $f(x) = (x - 3)^2 + 5$ on the integer domain $[-10, 10]$ (unique minimum at $x^* = 3$, $f(3) = 5$).

Loop invariant: `while hi - lo > 2:`, compute `third = (hi - lo) // 3`, `m1 = lo + third`, `m2 = hi - third`. Because `hi - lo >= 3`, we strictly guarantee `lo < m1 < m2 < hi`.

| Step | `lo` | `hi` | `third` | `m1` | `m2` | `f(m1)` | `f(m2)` | Decision |
|---|---|---|---|---|---|---|---|---|
| 1 | -10 | 10 | 6 | -4 | 4 | `(-7)^2+5 = 54` | `(1)^2+5 = 6` | `f(m1) > f(m2)` -> `lo = -4` |
| 2 | -4 | 10 | 4 | 0 | 6 | `(-3)^2+5 = 14` | `(3)^2+5 = 14` | `f(m1) >= f(m2)` -> `lo = 0` |
| 3 | 0 | 10 | 3 | 3 | 7 | `(0)^2+5 = 5` | `(4)^2+5 = 21` | `f(m1) < f(m2)` -> `hi = 7` |
| 4 | 0 | 7 | 2 | 2 | 5 | `(-1)^2+5 = 6` | `(2)^2+5 = 9` | `f(m1) < f(m2)` -> `hi = 5` |
| 5 | 0 | 5 | 1 | 1 | 4 | `(-2)^2+5 = 9` | `(1)^2+5 = 6` | `f(m1) > f(m2)` -> `lo = 1` |
| 6 | 1 | 5 | 1 | 2 | 4 | `(-1)^2+5 = 6` | `(1)^2+5 = 6` | `f(m1) >= f(m2)` -> `lo = 2` |
| 7 | 2 | 5 | 1 | 3 | 4 | `(0)^2+5 = 5` | `(1)^2+5 = 6` | `f(m1) < f(m2)` -> `hi = 4` |
| Tail | 2 | 4 | — | — | — | `hi - lo == 2` | Loop stops! | Linearly scan `x in {2, 3, 4}` -> `f(2)=6, f(3)=5, f(4)=6` -> **`x* = 3`** |

Notice Step 2 and Step 6: even when `f(m1) == f(m2)` occurred symmetrically around $x^* = 3$, the invariant $x^* \in [lo, hi]$ stayed intact and converged cleanly to the tail `[2, 4]`.

## Clean Reference Implementations

### 1. Continuous Ternary Search (Minimization and Maximization)

```python
def ternary_search_min_float(lo: float, hi: float, f, iterations: int = 150) -> float:
    """Returns x in [lo, hi] minimizing strictly unimodal f(x)."""
    left, right = float(lo), float(hi)
    for _ in range(iterations):
        m1 = left + (right - left) / 3.0
        m2 = right - (right - left) / 3.0
        if f(m1) < f(m2):
            right = m2
        else:
            left = m1
    return (left + right) * 0.5


def ternary_search_max_float(lo: float, hi: float, f, iterations: int = 150) -> float:
    """Returns x in [lo, hi] maximizing strictly unimodal f(x)."""
    left, right = float(lo), float(hi)
    for _ in range(iterations):
        m1 = left + (right - left) / 3.0
        m2 = right - (right - left) / 3.0
        if f(m1) < f(m2):
            left = m1
        else:
            right = m2
    return (left + right) * 0.5
```

### 2. Golden-Section Search (Half as Many Function Evaluations)

```python
import math

INV_PHI = (math.sqrt(5.0) - 1.0) / 2.0        # ~0.6180339887
INV_PHI2 = (3.0 - math.sqrt(5.0)) / 2.0       # ~0.3819660113


def golden_section_min(lo: float, hi: float, f, iterations: int = 120) -> float:
    """Minimizes strictly unimodal f(x) using only 1 new f() call per iteration."""
    a, b = float(lo), float(hi)
    c = a + INV_PHI2 * (b - a)
    d = a + INV_PHI * (b - a)
    fc, fd = f(c), f(d)

    for _ in range(iterations):
        if fc < fd:
            b, d, fd = d, c, fc
            c = a + INV_PHI2 * (b - a)
            fc = f(c)
        else:
            a, c, fc = c, d, fd
            d = a + INV_PHI * (b - a)
            fd = f(d)
    return (a + b) * 0.5
```

### 3. Discrete Integer Ternary Search & Derivative Binary Search

```python
def ternary_search_min_int(lo: int, hi: int, f) -> int:
    """Returns integer x in [lo, hi] minimizing strictly unimodal f(x)."""
    left, right = lo, hi
    while right - left > 2:
        third = (right - left) // 3
        m1 = left + third
        m2 = right - third
        if f(m1) < f(m2):
            right = m2
        else:
            left = m1

    best_x = left
    best_val = f(left)
    for x in range(left + 1, right + 1):
        val = f(x)
        if val < best_val:
            best_val = val
            best_x = x
    return best_x


def derivative_binary_search_min_int(lo: int, hi: int, f) -> int:
    """
    Faster integer minimizer when f has no flat plateaus:
    finds first x in [lo, hi] where f(x) <= f(x + 1).
    """
    left, right = lo, hi
    while left < right:
        mid = left + (right - left) // 2
        if f(mid) <= f(mid + 1):
            right = mid
        else:
            left = mid + 1
    return left
```

## Key Patterns and Contest Variations

### 1. Nested 2D Ternary Search (Geometric Median / Convex Surface)

If $g(x, y)$ is jointly convex on $[x_L, x_R] \times [y_L, y_R]$ (for instance, minimizing $\sum_{i=1}^{N} \sqrt{(x - x_i)^2 + (y - y_i)^2}$), then the marginal function $h(x) = \min_{y} g(x, y)$ is also convex! We run an outer ternary search over $x$, where evaluating $h(x)$ runs an inner ternary search over $y$:

```python
import math


def geometric_median(points: list[tuple[float, float]]) -> tuple[float, float]:
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    x_lo, x_hi = min(xs), max(xs)
    y_lo, y_hi = min(ys), max(ys)

    def dist_sum(x: float, y: float) -> float:
        return sum(math.hypot(x - px, y - py) for px, py in points)

    def best_y_for(x: float) -> tuple[float, float]:
        best_y = golden_section_min(y_lo, y_hi, lambda y: dist_sum(x, y), iterations=70)
        return best_y, dist_sum(x, best_y)

    best_x = golden_section_min(x_lo, x_hi, lambda x: best_y_for(x)[1], iterations=70)
    best_y, _ = best_y_for(best_x)
    return best_x, best_y
```

Note the iteration budget: $70 \times 70 = 4900$ evaluations of `dist_sum` ($O(N)$ each), comfortably fast for $N \le 1000$, and $(0.618)^{70} \approx 2 \times 10^{-15}$ precision on each axis.

### 2. Recognizing Hidden Convexity

Two algebraic closure rules let you prove unimodality in seconds without taking derivatives:
- **Sum of convex functions is convex:** $\sum c_i \cdot |x - a_i|^p$ ($c_i \ge 0, p \ge 1$) is always convex.
- **Pointwise maximum of convex (or linear) functions is convex:** $\max_i (a_i x + b_i)$ (the upper envelope of lines, such as the maximum distance among $N$ linearly moving particles) is always convex!

## Common Pitfalls and Edge-Case Traps

- **Integer loop condition `while left < right:` (infinite loop!).**
  When `right - left == 2`, `(right - left) // 3 == 0`, so `m1 == left` and `m2 == right`. Setting `left = m1` or `right = m2` makes zero progress and hangs forever (TLE). Always stop at `while right - left > 2:` and finish with a linear scan over `[left, right]`.
- **Applying ternary search to a function with flat plateaus.**
  Any non-optimal flat region where `f(m1) == f(m2)` breaks the elimination proof and causes WA. Check small values or plot/print $f(x)$ on small inputs to verify strict unimodality.
- **Stopping continuous search on `while right - left > eps`.**
  Just like floating-point binary search, precision loss at large coordinates can stall `right - left > 1e-9` forever. Always use a fixed iteration count (120–200 for ternary, 100–120 for golden-section).
- **Forgetting that nested 2D ternary search squares the iteration count.**
  $200 \times 200 = 40{,}000$ outer-inner evaluations times $N = 10^4$ is $4 \times 10^8$ operations (TLE in Python). Use Golden-Section Search with 60–80 iterations per dimension (using half the function calls per step) when precision allows $10^{-6}$ to $10^{-9}$.
- **Confusing minimization and maximization branch directions.**
  For **minimization**, `f(m1) < f(m2)` discards the right third (`right = m2`). For **maximization**, `f(m1) < f(m2)` discards the left third (`left = m1`). Verify on a 3-point mental test `[10, 2, 10]` vs `[0, 10, 0]` before submitting.

## Exact Time and Space Complexity Table

Let $W = R - L + 1$ be the integer domain width, $K$ be the continuous iteration count, and $T_f$ be the cost of one call to $f(x)$.

| Variant | Evaluations of $f$ | Total Time | Space Complexity |
|---|---|---|---|
| Continuous Ternary Search | $2K$ ($K \approx 150$) | $O(K \cdot T_f)$ | $O(S_f)$ |
| Golden-Section Search | $K + 2$ ($K \approx 120$) | $O(K \cdot T_f)$ | $O(S_f)$ |
| Discrete Integer Ternary Search | $\approx 2 \log_{3/2} W + 3$ | $O(T_f \log W)$ | $O(S_f)$ |
| Discrete Derivative Binary Search | $\approx 2 \log_2 W$ | $O(T_f \log W)$ | $O(S_f)$ |
| Nested 2D Golden-Section Search | $(K_x + 2)(K_y + 2)$ | $O(K_x K_y \cdot T_f)$ | $O(S_f)$ |
