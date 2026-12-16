# Ternary Search on Real and Integer Domains (C++20)

## Intuition and Recognition

Binary search finds where a monotone predicate crosses a threshold. Many contest optimization problems instead ask for the minimum of a convex ("U-shaped") cost function $f(x)$ or the maximum of a concave ("hill-shaped") profit function $f(x)$ whose slope flips sign once at an unknown point $x^*$:
- Minimizing total Euclidean or weighted distance $\sum w_i \sqrt{(x - x_i)^2 + y_i^2}$ from a variable point to $N$ fixed targets.
- Finding the instant $t \ge 0$ that minimizes the diameter $\max_i (x_i + v_i t) - \min_i (x_i + v_i t)$ of $N$ moving points.
- Optimizing any sum or pointwise maximum of convex cost functions over an integer or real parameter $x$.

Whenever $f(x)$ is **strictly unimodal** on $[L, R]$ and cheap to evaluate ($O(1)$ or $O(N)$), **Ternary Search** locates $x^*$ in $O(\log(R - L))$ evaluations.

## Mathematical Foundation and Invariants

### 1. Strict Unimodality Definition

A function $f: [L, R] \to \mathbb{R}$ is **strictly unimodal (valley / minimization)** if there exists a unique $x^* \in [L, R]$ such that:
- $a < b \le x^* \implies f(a) > f(b)$ (strictly decreasing left of $x^*$), and
- $x^* \le a < b \implies f(a) < f(b)$ (strictly increasing right of $x^*$).

For maximization (peak), reverse both inequalities.

### 2. Proof of Elimination Invariant and $2/3$ Shrink Rate

On $[lo, hi]$, evaluate two interior trisection points:
$$m_1 = lo + \frac{hi - lo}{3}, \qquad m_2 = hi - \frac{hi - lo}{3}$$
Consider minimization (valley at $x^*$):
- If $f(m_1) < f(m_2)$: suppose for contradiction $x^* \ge m_2$. Then $m_1 < m_2 \le x^*$, so strict decrease forces $f(m_1) > f(m_2)$, contradiction! Hence $x^* \in [lo, m_2]$, and setting `hi = m2` preserves $x^* \in [lo, hi]$.
- If $f(m_1) > f(m_2)$: symmetrically $x^* \notin [lo, m_1]$, so $x^* \in [m_1, hi]$, and setting `lo = m1` preserves the invariant.
- If $f(m_1) == f(m_2)$: under **strict** unimodality, $m_1 < x^* < m_2$, so shrinking either endpoint preserves $x^* \in [lo, hi]$.

Every step multiplies the interval length by $\frac{2}{3}$:
$$L_k = \left(\frac{2}{3}\right)^k L_0$$
To reach accuracy $\varepsilon$ from initial width $L_0$:
$$k \ge \frac{\ln(L_0 / \varepsilon)}{\ln(3/2)} \approx 2.466 \ln(L_0 / \varepsilon)$$
- For $L_0 = 10^9, \varepsilon = 10^{-9}$: $k \ge 103$.
- Running **150 to 200 iterations** shrinks by $(2/3)^{200} \approx 6 \times 10^{-36}$, saturating 64-bit `double` completely.

### 3. Why Plateaus Break Ternary Search

On a weakly unimodal array with a flat segment—such as `{5, 5, 5, 5, 5, 2, 5}`—probing $m_1 = 2$ and $m_2 = 4$ gives $f(m_1) = f(m_2) = 5$ while the true minimum lies *outside* $[m_1, m_2]$ at index $5$. Ternary search cannot tell which side of a flat plateau holds the optimum and may discard the answer! Always verify strict unimodality (no non-optimal plateaus).

### 4. Faster Alternatives: Golden-Section Search and Derivative Binary Search

- **Golden-Section Search (continuous):** Place probes at ratio $\varphi^{-1} = \frac{\sqrt{5} - 1}{2} \approx 0.618$. After shrinking the interval by $0.618$, one previous interior point coincides *exactly* with a new interior point, requiring only **1** new call to $f$ per step instead of **2** (cutting evaluation count by ~30%).
- **Discrete Derivative Binary Search (integers):** Minimizing strictly unimodal $f$ over integers is equivalent to finding the first integer $x$ where $f(x) \le f(x + 1)$. Binary search halves the interval per step with simpler bounds and fewer calls than integer ternary search.

## Step-by-Step Worked Dry Run: Integer Ternary Search

Minimize $f(x) = (x - 3)^2 + 5$ on integer range $[-10, 10]$ (unique minimum at $x^* = 3, f(3) = 5$).
Loop condition `while (hi - lo > 2)` guarantees `(hi - lo) / 3 >= 1`, so `lo < m1 < m2 < hi` strictly holds on every iteration:

| Step | `lo` | `hi` | `third` | `m1` | `m2` | `f(m1)` | `f(m2)` | Branch |
|---|---|---|---|---|---|---|---|---|
| 1 | -10 | 10 | 6 | -4 | 4 | 54 | 6 | `f(m1) > f(m2)` -> `lo = -4` |
| 2 | -4 | 10 | 4 | 0 | 6 | 14 | 14 | `f(m1) >= f(m2)` -> `lo = 0` |
| 3 | 0 | 10 | 3 | 3 | 7 | 5 | 21 | `f(m1) < f(m2)` -> `hi = 7` |
| 4 | 0 | 7 | 2 | 2 | 5 | 6 | 9 | `f(m1) < f(m2)` -> `hi = 5` |
| 5 | 0 | 5 | 1 | 1 | 4 | 9 | 6 | `f(m1) > f(m2)` -> `lo = 1` |
| 6 | 1 | 5 | 1 | 2 | 4 | 6 | 6 | `f(m1) >= f(m2)` -> `lo = 2` |
| 7 | 2 | 5 | 1 | 3 | 4 | 5 | 6 | `f(m1) < f(m2)` -> `hi = 4` |
| Tail | 2 | 4 | — | — | — | `hi - lo == 2` | Stops! | Scan `{2, 3, 4}` -> `f(3) = 5` -> **`x* = 3`** |

## Clean Reference Implementations

### 1. Continuous Ternary Search (Minimization and Maximization)

```cpp
#include <bits/stdc++.h>
using namespace std;

double ternaryMin(double lo, double hi, const function<double(double)>& f, int iters = 150) {
    for (int step = 0; step < iters; step++) {
        double m1 = lo + (hi - lo) / 3.0;
        double m2 = hi - (hi - lo) / 3.0;
        if (f(m1) < f(m2)) hi = m2;
        else lo = m1;
    }
    return (lo + hi) * 0.5;
}

double ternaryMax(double lo, double hi, const function<double(double)>& f, int iters = 150) {
    for (int step = 0; step < iters; step++) {
        double m1 = lo + (hi - lo) / 3.0;
        double m2 = hi - (hi - lo) / 3.0;
        if (f(m1) < f(m2)) lo = m1;
        else hi = m2;
    }
    return (lo + hi) * 0.5;
}

int main() {
    double lo, hi;
    cin >> lo >> hi;
    auto f = [](double x) { return (x - 3.0) * (x - 3.0) + 5.0; };
    double bestX = ternaryMin(lo, hi, f);
    cout << fixed << setprecision(10) << bestX << ' ' << f(bestX) << '\n';
}
```

### 2. Golden-Section Search (1 Evaluation per Iteration)

```cpp
#include <bits/stdc++.h>
using namespace std;

double goldenMin(double a, double b, const function<double(double)>& f, int iters = 120) {
    const double invPhi = (sqrt(5.0) - 1.0) * 0.5;        // ~0.6180339887
    const double invPhi2 = (3.0 - sqrt(5.0)) * 0.5;       // ~0.3819660113

    double c = a + invPhi2 * (b - a);
    double d = a + invPhi * (b - a);
    double fc = f(c), fd = f(d);

    for (int step = 0; step < iters; step++) {
        if (fc < fd) {
            b = d;
            d = c;
            fd = fc;
            c = a + invPhi2 * (b - a);
            fc = f(c);
        } else {
            a = c;
            c = d;
            fc = fd;
            d = a + invPhi * (b - a);
            fd = f(d);
        }
    }
    return (a + b) * 0.5;
}

int main() {
    double lo, hi;
    cin >> lo >> hi;
    auto f = [](double x) { return (x - 3.0) * (x - 3.0) + 5.0; };
    double x = goldenMin(lo, hi, f);
    cout << fixed << setprecision(10) << x << ' ' << f(x) << '\n';
}
```

### 3. Discrete Integer Ternary Search & Derivative Binary Search

```cpp
#include <bits/stdc++.h>
using namespace std;

long long ternaryMinInt(long long lo, long long hi, const function<long long(long long)>& f) {
    while (hi - lo > 2) {
        long long third = (hi - lo) / 3;
        long long m1 = lo + third;
        long long m2 = hi - third;
        if (f(m1) < f(m2)) hi = m2;
        else lo = m1;
    }
    long long bestX = lo, bestVal = f(lo);
    for (long long x = lo + 1; x <= hi; x++) {
        long long val = f(x);
        if (val < bestVal) {
            bestVal = val;
            bestX = x;
        }
    }
    return bestX;
}

long long derivativeBinaryMinInt(long long lo, long long hi, const function<long long(long long)>& f) {
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (f(mid) <= f(mid + 1)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int main() {
    long long lo, hi;
    cin >> lo >> hi;
    auto f = [](long long x) { return (x - 3) * (x - 3) + 5; };
    cout << ternaryMinInt(lo, hi, f) << ' ' << derivativeBinaryMinInt(lo, hi, f) << '\n';
}
```

## Key Patterns and Contest Variations

### 1. Nested 2D Ternary / Golden-Section Search (Geometric Median)

If $g(x, y)$ is jointly convex (for example, $g(x, y) = \sum_{i=1}^n \sqrt{(x - x_i)^2 + (y - y_i)^2}$), then $h(x) = \min_y g(x, y)$ is convex in $x$. Run an outer search on $x$ and an inner search on $y$:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<double> px(n), py(n);
    double xLo = 1e18, xHi = -1e18, yLo = 1e18, yHi = -1e18;
    for (int i = 0; i < n; i++) {
        cin >> px[i] >> py[i];
        xLo = min(xLo, px[i]); xHi = max(xHi, px[i]);
        yLo = min(yLo, py[i]); yHi = max(yHi, py[i]);
    }

    auto distSum = [&](double x, double y) {
        double total = 0.0;
        for (int i = 0; i < n; i++) total += hypot(x - px[i], y - py[i]);
        return total;
    };

    auto bestForX = [&](double x) {
        double lo = yLo, hi = yHi;
        for (int step = 0; step < 80; step++) {
            double m1 = lo + (hi - lo) / 3.0;
            double m2 = hi - (hi - lo) / 3.0;
            if (distSum(x, m1) < distSum(x, m2)) hi = m2;
            else lo = m1;
        }
        return pair{(lo + hi) * 0.5, distSum(x, (lo + hi) * 0.5)};
    };

    double lo = xLo, hi = xHi;
    for (int step = 0; step < 80; step++) {
        double m1 = lo + (hi - lo) / 3.0;
        double m2 = hi - (hi - lo) / 3.0;
        if (bestForX(m1).second < bestForX(m2).second) hi = m2;
        else lo = m1;
    }
    double bestX = (lo + hi) * 0.5;
    auto [bestY, bestDist] = bestForX(bestX);
    cout << fixed << setprecision(8) << bestX << ' ' << bestY << ' ' << bestDist << '\n';
}
```

### 2. Algebraic Convexity Closure Rules

- Any non-negative weighted sum $\sum w_i f_i(x)$ of convex functions is convex.
- The pointwise maximum $\max_i f_i(x)$ of convex (or linear) functions is convex (e.g., minimizing the maximum travel time or diameter of linearly moving objects).
- For convex DP transitions with a count constraint, ternary search is often replaced by Aliens / WQS binary search (Chapter 06).

## Common Pitfalls and Edge-Case Traps

- **Integer loop `while (lo < hi)` causing an infinite loop.** When `hi - lo <= 2`, `(hi - lo) / 3 == 0`, so `m1 == lo` and `m2 == hi` and the interval never shrinks! Always stop at `while (hi - lo > 2)` and scan `[lo, hi]` linearly.
- **Integer truncation producing `m1 == m2`.** Only happens when `hi - lo <= 2`; guarding with `while (hi - lo > 2)` guarantees `m1 < m2` strictly.
- **Applying ternary search to flat plateaus or multi-modal functions.** Any non-optimal flat region breaks the elimination proof and silently returns a suboptimal point (WA). Stress-test unimodality on small random inputs first!
- **Floating-point `while (hi - lo > 1e-9)` infinite loop.** Precision loss at large coordinates stalls the loop forever. Always use fixed iterations (150–200 for ternary, 100–120 for golden-section).
- **Swapping `<` and `>` between minimization and maximization.** For **min**, `f(m1) < f(m2)` sets `hi = m2`. For **max**, `f(m1) < f(m2)` sets `lo = m1`. Double-check on a 3-point curve before submitting.

## Exact Time and Space Complexity Table

Let $W = R - L + 1$ be the integer domain width, $K$ be the real iteration count, and $T_f$ be the cost of evaluating $f(x)$.

| Variant | Evaluations of $f$ | Total Time | Space Complexity |
|---|---|---|---|
| Continuous Ternary Search | $2K$ ($K \approx 150$) | $O(K \cdot T_f)$ | $O(S_f)$ |
| Golden-Section Search | $K + 2$ ($K \approx 120$) | $O(K \cdot T_f)$ | $O(S_f)$ |
| Discrete Integer Ternary Search | $\approx 2 \log_{3/2} W + 3$ | $O(T_f \log W)$ | $O(S_f)$ |
| Discrete Derivative Binary Search | $\approx 2 \log_2 W$ | $O(T_f \log W)$ | $O(S_f)$ |
| Nested 2D Ternary Search | $4 K_x K_y$ | $O(K_x K_y \cdot T_f)$ | $O(S_f)$ |
