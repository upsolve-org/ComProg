# Session Card: Algorithms

**Core rule:** Prefer standard `<algorithm>`, `<numeric>`, and `<bit>` calls over hand-rolled loops; they are bug-free, compile to optimal instructions, and require only a **strict weak ordering** (`<`, never `<=`) plus an explicit 64-bit accumulator type when folding.

## Quick Lookup Table

| Task | C++20 Call | Complexity | Critical Trap |
|---|---|---|---|
| Sort in place | `ranges::sort(v)` / `sort(v.begin(), v.end(), cmp)` | $O(N \log N)$ | Comparator must satisfy `cmp(x, x) == false` |
| Preserve ties | `ranges::stable_sort(v)` | $O(N \log N)$ | Allocates temporary buffer; slightly slower |
| $k$-th smallest | `nth_element(v.begin(), v.begin() + k, v.end())` | $O(N)$ avg | Only index `k` is exact; left $\le v[k] \le$ right |
| Lower / upper bound | `ranges::lower_bound(v, x)` / `ranges::upper_bound(v, x)` | $O(\log N)$ | Requires sorted random-access range |
| Predicate split | `ranges::partition_point(v, pred)` | $O(\log N)$ | Returns first element where `pred` is `false` |
| Deduplicate | `ranges::sort(v); v.erase(unique(v.begin(), v.end()), v.end());` | $O(N \log N)$ | `unique` only collapses *adjacent* duplicates |
| Permutations | `next_permutation(v.begin(), v.end())` | $O(N)$ per step | Start from sorted `v` to visit all $N!$ orders |
| Sum / prefix sum | `accumulate(v.begin(), v.end(), 0LL)` / `partial_sum(...)` | $O(N)$ | `0` sums in `int` and silently overflows |
| GCD / LCM | `std::gcd(a, b)` / `std::lcm(a, b)` | $O(\log \min)$ | `lcm` can overflow; compute `a / gcd(a, b) * b` |
| Bit metrics | `popcount(u)`, `countr_zero(u)`, `bit_width(u)` | $O(1)$ | Requires **unsigned** integer (`unsigned`, `uint64_t`) |

## Copy-Ready Plain C++20 Patterns

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> a{5, 1, 4, 1, 3, 9, 4};

    // Coordinate compression: sort + erase-unique + lower_bound
    vector<int> vals = a;
    ranges::sort(vals);
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (int x : a) {
        int id = (int)(ranges::lower_bound(vals, x) - vals.begin());
        cout << id << ' ';
    }
    cout << '\n';

    // Custom strict comparator: descending by value, ascending by index
    vector<pair<int, int>> items{{4, 2}, {4, 0}, {7, 1}};
    ranges::sort(items, [](const auto& p, const auto& q) {
        if (p.first != q.first) return p.first > q.first;
        return p.second < q.second;
    });

    // Safe 64-bit fold, median via nth_element, and <bit> intrinsics
    long long total = accumulate(a.begin(), a.end(), 0LL);
    nth_element(a.begin(), a.begin() + a.size() / 2, a.end());
    uint64_t mask = 0b101100ULL;
    cout << total << ' ' << a[a.size() / 2] << ' '
         << popcount(mask) << ' ' << countr_zero(mask) << ' ' << bit_width(mask) << '\n';
}
```

## Bug vs. Fix

**1. Non-strict comparator (`<=`) crashes `std::sort` with out-of-bounds memory reads (RE / UB):**

```cpp
// BUG: violates strict weak ordering when a == b
ranges::sort(v, [](int a, int b) { return a <= b; });

// FIX: strictly less (or strictly greater)
ranges::sort(v, [](int a, int b) { return a < b; });
```

**2. Silent 32-bit overflow in `accumulate` and signed argument to `<bit>`:**

```cpp
// BUG: third argument 0 has type int -> overflows past 2e9; popcount(int) does not compile
long long s = accumulate(v.begin(), v.end(), 0);
int bits = popcount(x);  // error if x is signed int

// FIX: pass 0LL and cast bit-query operands to unsigned
long long s = accumulate(v.begin(), v.end(), 0LL);
int bits = popcount((uint64_t)x);
```

**3. Calling `unique` without `erase` leaves garbage at the tail:**

```cpp
// BUG: unique returns new end iterator but does NOT shrink v.size()
ranges::sort(v);
unique(v.begin(), v.end());

// FIX: erase the moved-from suffix
ranges::sort(v);
v.erase(unique(v.begin(), v.end()), v.end());
```

## Pre-Submission Reminders

- Check `it != v.end()` before dereferencing `lower_bound`, `upper_bound`, `find`, or `partition_point`.
- `max_element` and `min_element` return `v.end()` on an empty vector; guard `!v.empty()`.
- `ranges::` algorithms accept containers directly, while classic `<numeric>` (`accumulate`, `iota`, `partial_sum`) still take `.begin(), .end()`.
