# Binary Search Templates and Binary Search on Answer (C++20)

## Intuition and Recognition

Binary search finds the exact transition point of any monotonic predicate in $O(\log W)$ evaluations. Beyond querying sorted arrays, its decisive role in competitive programming is **Binary Search on the Answer**, which transforms a difficult optimization problem ("find the minimum capacity..." or "find the maximum spacing...") into a simple greedy or linear-time feasibility check ("can we achieve value $X$?").

Reach for binary search immediately when you recognize:
- Sorted (or sortable) data with $Q \le 2 \times 10^5$ threshold or range-count queries.
- Optimization cues: **"minimize the maximum ..."**, **"maximize the minimum ..."**, **"find the $k$-th smallest ..."**, or **"earliest time $t$ such that ..."**.
- Answer bounds up to $10^9$ or $10^{18}$ coupled with an $O(N)$ or $O(N \log N)$ feasibility test, yielding $O(N \log W)$ total time.

## Mathematical Foundation and Loop Invariants

Every off-by-one bug and infinite loop in binary search stems from updating `lo` or `hi` without a stated loop invariant.

### 1. Monotonicity Requirement

A predicate $P: [L, R] \cap \mathbb{Z} \to \{\text{false}, \text{true}\}$ is **monotone non-decreasing** if $x < y \implies P(x) \le P(y)$, forming a prefix of `false` followed by a suffix of `true`:
$$\underbrace{\text{false}, \dots, \text{false}}_{[L,\; x^* - 1]},\; \underbrace{\text{true}, \dots, \text{true}}_{[x^*,\; R]}$$

### 2. Three Airtight Invariant Templates

**Template A — Sentinel Open-Closed `(lo, hi]` (for first `true`):**
- Choose `lo` strictly below the answer so $P(lo) = \text{false}$ is guaranteed, and `hi` so $P(hi) = \text{true}$ is guaranteed.
- **Invariant:** Throughout every iteration, $P(lo) = \text{false}$, $P(hi) = \text{true}$, and $lo < hi$.
- Loop condition: `while (hi - lo > 1)`.
- Midpoint: `long long mid = lo + (hi - lo) / 2;`. Because `hi - lo >= 2`, `lo < mid < hi` strictly holds!
- Update: `if (P(mid)) hi = mid; else lo = mid;`.
- Termination: `hi - lo` strictly decreases every iteration; on exit `hi == lo + 1`, so `lo` is the **last `false`** and `hi` is the **first `true`**.

**Template B — Half-Open `[lo, hi)` (mirrors `std::lower_bound`):**
- Initialize `lo = L`, `hi = R + 1`.
- **Invariant:** Every $i < lo$ satisfies $P(i) = \text{false}$; every $i \ge hi$ satisfies $P(i) = \text{true}$.
- Loop condition: `while (lo < hi)`, `mid = lo + (hi - lo) / 2`.
- Update: `if (P(mid)) hi = mid; else lo = mid + 1;`.
- On exit, `lo == hi` equals the first `true` (or `R + 1` if none exists).

**Template C — Closed `[lo, hi]` with Explicit `ans`:**
- Loop condition: `while (lo <= hi)`. Both branches step strictly past `mid` (`hi = mid - 1` or `lo = mid + 1`), making infinite loops impossible even when searching for **last `true`**.

### 3. Overflow Safety and Negative-Domain Rounding in C++

Why write `mid = lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?
1. **Overflow prevention:** If `lo = 1.5e18` and `hi = 8e18`, `lo + hi` overflows `LLONG_MAX` ($\approx 9.22 \times 10^{18}$), triggering signed overflow UB! Subtracting first keeps `hi - lo` bounded by the width (or use C++20 `std::midpoint(lo, hi)`, which never overflows even when `lo < 0 < hi` and `hi - lo > LLONG_MAX`!).
2. **Negative integer division:** In C++, `/` truncates toward **zero**, NOT toward $-\infty$! For example, `(-3 + -2) / 2 == -5 / 2 == -2` (rounding UP!), whereas `lo + (hi - lo) / 2 == -3 + 1 / 2 == -3` (always rounding DOWN toward `lo` whenever `hi >= lo`!). That means `lo + (hi - lo) / 2` maintains the exact same floor property on negative coordinates as on positive ones!

## Step-by-Step Worked Dry Runs

### Trace A: `lower_bound` and `upper_bound` on Duplicates

Sorted vector `a = {1, 4, 4, 4, 7}` (`n = 5`), query `x = 4`.

**`lower_bound` (`a[mid] >= 4`, half-open `[lo, hi)`):**

| Step | `lo` | `hi` | `mid` | `a[mid]` | `a[mid] >= 4`? | Update |
|---|---|---|---|---|---|---|
| 1 | 0 | 5 | 2 | 4 | true | `hi = 2` |
| 2 | 0 | 2 | 1 | 4 | true | `hi = 1` |
| 3 | 0 | 1 | 0 | 1 | false | `lo = 1` |
| End | 1 | 1 | — | — | Stops | Returns index `1` |

**`upper_bound` (`a[mid] > 4`, half-open `[lo, hi)`):**

| Step | `lo` | `hi` | `mid` | `a[mid]` | `a[mid] > 4`? | Update |
|---|---|---|---|---|---|---|
| 1 | 0 | 5 | 2 | 4 | false | `lo = 3` |
| 2 | 3 | 5 | 4 | 7 | true | `hi = 4` |
| 3 | 3 | 4 | 3 | 4 | false | `lo = 4` |
| End | 4 | 4 | — | — | Stops | Returns index `4` |

Occurrences of `4` = `upper_bound - lower_bound = 4 - 1 = 3`.

### Trace B: Sentinel Binary Search on Answer (Integer Floor Square Root)

Find largest integer $b \ge 0$ with $b^2 \le 10$. Set `lo = 0` (known `true`: $0^2 \le 10$) and `hi = 11` (known `false`: $11^2 > 10$):

| Step | `lo` (true) | `hi` (false) | `mid` | `mid * mid <= 10`? | Update |
|---|---|---|---|---|---|
| 1 | 0 | 11 | 5 | `25 <= 10` (false) | `hi = 5` |
| 2 | 0 | 5 | 2 | `4 <= 10` (true) | `lo = 2` |
| 3 | 2 | 5 | 3 | `9 <= 10` (true) | `lo = 3` |
| 4 | 3 | 5 | 4 | `16 <= 10` (false) | `hi = 4` |
| End | 3 | 4 | `hi - lo == 1` | Stops | Answer `lo = 3` |

## Clean Reference Implementations

### 1. STL `lower_bound`, `upper_bound`, and `partition_point`

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    while (q--) {
        long long x;
        cin >> x;
        int lb = (int)(lower_bound(a.begin(), a.end(), x) - a.begin());
        int ub = (int)(upper_bound(a.begin(), a.end(), x) - a.begin());
        cout << lb << ' ' << ub << ' ' << (ub - lb) << '\n';
    }
}
```

### 2. Generic Integer Predicate Templates (First `true` & Last `true`)

```cpp
#include <bits/stdc++.h>
using namespace std;

// Minimum x in [lo, hi] with check(x) == true (returns hi + 1 if none)
long long firstTrue(long long lo, long long hi, const function<bool(long long)>& check) {
    long long ans = hi + 1;
    while (lo <= hi) {
        long long mid = lo + (hi - lo) / 2;
        if (check(mid)) {
            ans = mid;
            hi = mid - 1;
        } else {
            lo = mid + 1;
        }
    }
    return ans;
}

// Maximum x in [lo, hi] with check(x) == true (returns lo - 1 if none)
long long lastTrue(long long lo, long long hi, const function<bool(long long)>& check) {
    long long ans = lo - 1;
    while (lo <= hi) {
        long long mid = lo + (hi - lo) / 2;
        if (check(mid)) {
            ans = mid;
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    return ans;
}

int main() {
    long long n;
    cin >> n;
    // Exact floor(sqrt(n)) for 0 <= n <= 10^18 without overflow
    long long root = lastTrue(0, min(n, 1'000'000'000LL), [&](long long x) {
        return (__int128)x * x <= n;
    });
    cout << root << '\n';
}
```

### 3. Binary Search on Answer: Aggressive Cows (Maximize Minimum Distance)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, cows;
    cin >> n >> cows;
    vector<long long> pos(n);
    for (auto& x : pos) cin >> x;
    sort(pos.begin(), pos.end());

    auto canPlace = [&](long long dist) {
        int placed = 1;
        long long last = pos[0];
        for (int i = 1; i < n; i++) {
            if (pos[i] - last >= dist) {
                placed++;
                last = pos[i];
                if (placed == cows) return true;
            }
        }
        return placed >= cows;
    };

    // Invariant: canPlace(lo) == true, canPlace(hi) == false
    long long lo = 0, hi = pos.back() - pos.front() + 1;
    while (hi - lo > 1) {
        long long mid = lo + (hi - lo) / 2;
        if (canPlace(mid)) lo = mid;
        else hi = mid;
    }
    cout << lo << '\n';
}
```

### 4. Continuous Floating-Point Binary Search (Fixed 100 Iterations)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<double> rope(n);
    double maxLen = 0.0;
    for (auto& x : rope) {
        cin >> x;
        maxLen = max(maxLen, x);
    }

    // Maximum length L so we can cut at least k pieces from the n ropes
    auto canCut = [&](double len) {
        long long pieces = 0;
        for (double r : rope) {
            pieces += (long long)(r / len);
            if (pieces >= k) return true;
        }
        return pieces >= k;
    };

    double lo = 0.0, hi = maxLen + 1.0;
    for (int step = 0; step < 100; step++) {
        double mid = (lo + hi) * 0.5;
        if (canCut(mid)) lo = mid;
        else hi = mid;
    }
    cout << fixed << setprecision(8) << lo << '\n';
}
```

## Key Patterns and Contest Variations

1. **Maximize Average / Ratio (Fractional Binary Search).**
   To check whether some valid subset/subarray $S$ satisfies $\frac{\sum_{i \in S} a_i}{\sum_{i \in S} b_i} \ge x$ ($b_i > 0$), cross-multiply into $\sum_{i \in S} (a_i - x \cdot b_i) \ge 0$, which is a monotone continuous predicate in $x$!
2. **$K$-th Smallest Element in Implicit Structures.**
   To find the $K$-th smallest entry in an $N \times M$ multiplication table or sorted matrix, binary search on value `mid` with predicate `countLessOrEqual(mid) >= K`. The first `true` is guaranteed to be an actual value present in the table.
3. **`std::partition_point` for Custom Monotone Predicates on Vectors.**
   Returns the first iterator where `pred(*it)` is `false` in $O(\log n)$ without writing a manual loop:
   `auto it = partition_point(a.begin(), a.end(), [&](long long x) { return (__int128)x * x <= limit; });`
4. **Exponential Search for Unbounded Domains.**
   When no clean upper bound `hi` is obvious, start at `hi = 1` and double `hi *= 2` while `!check(hi)`, then binary search `(hi / 2, hi]` in $O(\log x^*)$ total probes.

## Common Pitfalls and Edge-Case Traps

- **`(lo + hi) / 2` signed overflow.** Near `INT_MAX` or `LLONG_MAX`, `lo + hi` overflows before dividing (UB). Always use `lo + (hi - lo) / 2` (or `std::midpoint(lo, hi)` when `lo` can be negative and `hi` positive near `LLONG_MAX`).
- **`std::lower_bound(s.begin(), s.end(), x)` on `std::set` or `std::map`.** Compiles cleanly, walks $O(N)$ nodes, and TLEs! Always call member `s.lower_bound(x)` ($O(\log N)$).
- **Infinite loop when updating `lo = mid` with floor `mid`.** If `lo = 3, hi = 4`, `mid = lo + (hi - lo) / 2 = 3`, so `lo = mid` repeats forever. Either use `while (hi - lo > 1)` (sentinels), `while (lo <= hi)` with `ans`, or round up `mid = lo + (hi - lo + 1) / 2`.
- **Overflow inside the predicate `check(mid)`.** Writing `mid * mid <= n` when `hi = 1e10` overflows `long long` (`1e20 > 9.22e18`)! Cap `hi` tightly, check `mid <= n / mid`, or cast to `__int128`.
- **Floating-point `while (hi - lo > 1e-9)`.** Loops forever when `hi` is around $10^9$ because double precision ULP exceeds $10^{-9}$. Always use a fixed iteration count (80–100).

## Exact Time and Space Complexity Table

Let $N$ be array size, $W = R - L + 1$ be integer search width, $T_{\text{check}}$ be predicate cost, and $K$ be fixed real iterations.

| Operation / Variant | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| `lower_bound` / `upper_bound` on `vector` | $O(\log N)$ | $O(1)$ | Requires sorted vector ($O(N \log N)$ once) |
| `s.lower_bound(x)` on `std::set` / `std::map` | $O(\log N)$ | $O(1)$ | Never use free `std::lower_bound` on `set` |
| Binary Search on Answer (integer) | $O(T_{\text{check}} \cdot \log W)$ | $O(S_{\text{check}})$ | $\le 60$ calls for $W \le 10^{18}$ |
| Binary Search on Answer (real) | $O(T_{\text{check}} \cdot K)$ | $O(S_{\text{check}})$ | $K = 80..100$ saturates IEEE `double` |
| Exponential + Binary Search | $O(T_{\text{check}} \cdot \log x^*)$ | $O(S_{\text{check}})$ | Works with unknown upper bound |
