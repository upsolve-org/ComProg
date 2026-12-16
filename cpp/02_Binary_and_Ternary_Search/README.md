# C++ Module 02: Binary and Ternary Search

Binary search locates the exact boundary where a monotonic predicate flips truth value in $O(\log W)$ steps, while ternary search locates the unique extremum of a strictly unimodal function in $O(\log W)$ evaluations. C++20 provides fast built-ins (`lower_bound`, `upper_bound`, `partition_point`) for sorted ranges, letting you focus on formulating a provably monotonic predicate, maintaining an airtight loop invariant, and preventing integer overflow in midpoint arithmetic.

## Built-In Partition Search on Sorted Ranges

On any sorted random-access container (`vector`, `array`, `deque`), three `<algorithm>` functions answer boundary queries in $O(\log n)$:
- `lower_bound(a.begin(), a.end(), x)`: iterator to the first element $\ge x$.
- `upper_bound(a.begin(), a.end(), x)`: iterator to the first element $> x$.
- `partition_point(a.begin(), a.end(), pred)`: iterator to the first element where monotonic `pred(elem)` becomes `false`.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    long long lo, hi;
    cin >> lo >> hi;
    // Count values in [lo, hi] inclusive using two O(log n) probes
    auto left = lower_bound(a.begin(), a.end(), lo);
    auto right = upper_bound(a.begin(), a.end(), hi);
    cout << (right - left) << '\n';
}
```

**Important STL rule:** On `std::set` or `std::map`, always call the **member** `s.lower_bound(x)` ($O(\log n)$), never `std::lower_bound(s.begin(), s.end(), x)` (which degrades to $O(n)$ on bidirectional iterators).

## Binary Search on the Answer

Whenever a problem asks to **minimize the maximum** or **maximize the minimum** over an integer range up to $10^{18}$, check whether the feasibility predicate `feasible(mid)` is monotonic. Using a sentinel invariant where `lo` is known infeasible and `hi` is known feasible (`while (hi - lo > 1)`), every probe halves the interval in $\le 60$ calls:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long machines, n;
    cin >> machines >> n;
    vector<long long> load(n);
    for (auto& x : load) cin >> x;

    auto feasible = [&](long long limit) {
        long long used = 0, need = 1;
        for (long long x : load) {
            if (x > limit) return false;
            if (used + x > limit) {
                need++;
                used = 0;
            }
            used += x;
        }
        return need <= machines;
    };

    // Invariant: feasible(lo) == false, feasible(hi) == true
    long long lo = 0;
    long long hi = accumulate(load.begin(), load.end(), 0LL);
    while (hi - lo > 1) {
        long long mid = lo + (hi - lo) / 2;  // overflow-safe midpoint
        if (feasible(mid)) hi = mid;
        else lo = mid;
    }
    cout << hi << '\n';
}
```

## Floating-Point Bisection

Never terminate continuous binary search with `while (hi - lo > 1e-9)`: at magnitudes around $10^9$, IEEE 754 `double` spacing exceeds $10^{-9}$, causing an infinite loop. Run a fixed 80 to 100 iterations instead, shrinking the interval by $2^{-100} < 10^{-30}$:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    double c;
    cin >> c;
    double lo = 0.0, hi = max(1.0, c);
    for (int step = 0; step < 100; step++) {
        double mid = (lo + hi) * 0.5;
        if (mid * mid >= c) hi = mid;
        else lo = mid;
    }
    cout << fixed << setprecision(9) << hi << '\n';
}
```

## Ternary Search on Strictly Unimodal Functions

When an objective $f(x)$ decreases strictly to a single valley and increases strictly afterward (or rises to a single peak and falls), probing $m_1 = lo + (hi - lo) / 3$ and $m_2 = hi - (hi - lo) / 3$ discards one-third of the interval per step. On integer domains, stop at `while (hi - lo > 2)` and scan the remaining $\le 3$ integers linearly—or use binary search on the forward difference `f(mid) <= f(mid + 1)` for a tighter constant factor.

## Pre-Submission Checklist for Module 02

- Compute midpoints with `lo + (hi - lo) / 2` (never `(lo + hi) / 2`, which overflows near `INT_MAX` / `LLONG_MAX`).
- State your exact invariant (`[lo, hi)`, `[lo, hi]` with `ans`, or `(lo, hi]` sentinels) before writing the loop.
- Verify monotonicity (for binary search) or strict unimodality without plateaus (for ternary search) before coding.
- Use `s.lower_bound(x)` on `std::set` and `std::map`.

## Included Source Files

- `binary_search_templates.md` — Formal invariants, STL bounds, binary search on answer, fractional maximization, and negative-domain traps.
- `ternary_search.md` — Unimodality proofs, 2/3 shrink rate, continuous/integer ternary search, golden-section search, and 2D convex search.
