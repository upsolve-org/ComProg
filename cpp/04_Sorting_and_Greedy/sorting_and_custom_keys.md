# Sorting with Custom Keys

Writing a custom comparator in C++20 looks effortless until a subtle violation of Strict Weak Ordering crashes `std::sort` with a segmentation fault on a single test case with equal keys. This lesson covers the exact mathematical requirements of `std::sort`, stability with `std::stable_sort`, linear-time selection via `std::nth_element`, coordinate compression, and sweep-line event tie-breaking.

## Intuition and Recognition

Use custom sorting, compression, or sweep lines when:

- **Multi-field records** must be ordered by several criteria (e.g., rating descending, penalty ascending, handle lexicographically).
- **Pairwise order rules** depend on combining two items (e.g., largest concatenated number `a + b > b + a`, or exact fraction order `a.w * b.t > b.w * a.t`).
- **Sparse coordinates** up to $\pm 10^9$ or $\pm 10^{18}$ must index an $O(N)$ array, Fenwick tree, or segment tree.
- **Intervals** must be queried for maximum overlap or union length via a sorted event sweep.

## Strict Weak Ordering: Exact Axioms and Why `<=` Causes UB

For `std::sort(first, last, cmp)`, `cmp(a, b)` defines a strict precedence relation $a \prec b$. The C++ standard requires four axioms:

1. **Irreflexivity:** `cmp(a, a) == false` for every `a`.
2. **Asymmetry:** If `cmp(a, b) == true`, then `cmp(b, a) == false`.
3. **Transitivity:** If `cmp(a, b)` and `cmp(b, c)`, then `cmp(a, c)`.
4. **Transitivity of incomparability:** Defining $a \sim b \iff \neg\text{cmp}(a, b) \land \neg\text{cmp}(b, a)$, if $a \sim b$ and $b \sim c$, then $a \sim c$.

**Exact crash mechanism when you write `<=`:**
In GNU libstdc++'s introsort, partitioning around `pivot` runs an unguarded inner loop:

```cpp
// Conceptual libstdc++ __unguarded_partition step:
// while (cmp(*first, pivot)) ++first;
// while (cmp(pivot, *last))  --last;
```

Notice there is **no bounds check** (`first < end`) inside that inner `while` loop! Libstdc++ relies on the mathematical guarantee that when `first` reaches the pivot element itself, `cmp(pivot, pivot)` returns `false` and stops the loop. If your comparator returns `a.x <= b.x`, then `cmp(pivot, pivot)` evaluates to `true`, so `first` increments past `end()` into unmapped heap memory until it crashes with SIGSEGV or corrupts adjacent variables.

**Other hidden Strict Weak Ordering violations:**
- **Floating-point `NaN`:** `NaN < x` and `x < NaN` are both `false`, making `NaN` incomparable with every number and breaking transitivity of incomparability (`1 ~ NaN` and `NaN ~ 2`, yet `1 < 2`).
- **Non-transitive pairwise rules:** Always prove transitivity before passing a pairwise lambda to `std::sort`. For largest concatenated number (`s1 + s2 > s2 + s1`), transitivity holds because `s1 + s2 > s2 + s1` is algebraically equivalent to comparing the repeating decimals $x / (10^{|x|} - 1)$ (for positive $x$, and $0$ for `"0"`).

## Stability: `std::sort` vs `std::stable_sort`

- `std::sort` (introsort) is **unstable**: equal elements may appear in arbitrary order after sorting.
- `std::stable_sort` (merge sort) is **stable**: if `!cmp(a, b) && !cmp(b, a)`, `a` stays before `b` if it appeared earlier in the input.

With `std::stable_sort`, you can sort by multiple keys across separate passes by applying keys from **least significant to most significant** (identical to radix sort). For a single pass, `std::tie` or `std::pair` provides the cleanest bug-free lexicographic comparator because it automatically enforces strict weak ordering across all fields.

## Coordinate Compression and Sweep-Line Tie-Breaking

### Coordinate Compression

Given $N$ values in $[-10^{18}, 10^{18}]$:
1. Copy into `vector<long long> vals = a;`.
2. `sort(vals.begin(), vals.end());`
3. `vals.erase(unique(vals.begin(), vals.end()), vals.end());` (remember `std::unique` only shifts duplicates to the tail and returns the new logical end — it does **not** shrink the `vector` without `erase`!).
4. Map each `x` to rank `int(lower_bound(vals.begin(), vals.end(), x) - vals.begin())`.

### Sweep-Line Event Tie-Breaking (`[l, r)` vs `[l, r]`)

Convert each interval into a start event and an end event, then sort all $2N$ events:

- **Half-open `[l, r)`** (touching at an endpoint does *not* overlap): at equal coordinates, end (`-1`) must run **before** start (`+1`). Sorting `pair<long long, int>` ascending puts `(t, -1)` before `(t, +1)` naturally.
- **Closed `[l, r]`** (touching at an endpoint *does* overlap): at equal coordinates, start (`+1`) must run **before** end (`-1`). Either sort by `(coord, -delta)` or encode start as `0` and end as `1` (adding `+1` for type `0` and `-1` for type `1`).

## Step-by-Step Worked Dry Runs

### Dry Run 1: Coordinate Compression

Input: `a = [1000000000, -5, 42, -5, 1000000000]`.
1. Copy & sort `vals`: `[-5, -5, 42, 1000000000, 1000000000]`.
2. `unique` + `erase`: `vals = [-5, 42, 1000000000]` (size $U = 3$).
3. `lower_bound` ranks: `[2, 0, 1, 0, 2]`.

### Dry Run 2: Sweep-Line Tie-Breaking on `[(1, 4), (2, 5), (4, 6)]`

| Step | Half-open `[l, r)` event `(t, delta)` | Active | Closed `[l, r]` event `(t, delta)` | Active |
| :---: | :---: | :---: | :---: | :---: |
| 1 | `(1, +1)` | 1 | `(1, +1)` | 1 |
| 2 | `(2, +1)` | 2 | `(2, +1)` | 2 |
| 3 | `(4, -1)` (end first) | 1 | `(4, +1)` (start first) | **3** |
| 4 | `(4, +1)` | 2 | `(4, -1)` | 2 |
| 5 | `(5, -1)` | 1 | `(5, -1)` | 1 |
| 6 | `(6, -1)` | 0 | `(6, -1)` | 0 |

Half-open peak overlap is `2`; closed peak overlap is `3`.

## Clean C++20 Reference Implementations

### 1. Multi-Key Struct Sort and Largest Concatenated Number

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Player {
    int rating;
    int penalty;
    string name;
};

int main() {
    int n;
    cin >> n;
    vector<Player> players(n);
    for (auto& p : players) cin >> p.rating >> p.penalty >> p.name;

    // Sort by rating DESC, penalty ASC, name ASC using strict weak ordering
    sort(players.begin(), players.end(), [](const Player& a, const Player& b) {
        if (a.rating != b.rating) return a.rating > b.rating;
        if (a.penalty != b.penalty) return a.penalty < b.penalty;
        return a.name < b.name;
    });

    for (const auto& p : players) {
        cout << p.rating << ' ' << p.penalty << ' ' << p.name << '\n';
    }
}
```

Largest concatenated number (note strict `>` and all-zeros guard):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<string> s(n);
    for (auto& x : s) cin >> x;

    sort(s.begin(), s.end(), [](const string& a, const string& b) {
        return a + b > b + a;  // strict >: equal concatenations return false
    });

    if (!s.empty() && s[0] == "0") {
        cout << "0\n";
    } else {
        for (const auto& x : s) cout << x;
        cout << '\n';
    }
}
```

### 2. Multi-Pass `std::stable_sort` on Index Permutation

Sorting an index array avoids copying heavy structs and lets `stable_sort` preserve secondary order cleanly:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> group(n), score(n);
    for (auto& x : group) cin >> x;
    for (auto& x : score) cin >> x;

    vector<int> order(n);
    iota(order.begin(), order.end(), 0);

    // Least significant key first (score DESC), most significant last (group ASC)
    stable_sort(order.begin(), order.end(), [&](int a, int b) {
        return score[a] > score[b];
    });
    stable_sort(order.begin(), order.end(), [&](int a, int b) {
        return group[a] < group[b];
    });

    for (int idx : order) {
        cout << group[idx] << ' ' << score[idx] << '\n';
    }
}
```

### 3. Linear-Time Selection with `std::nth_element`

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;  // 0-based rank k (0 <= k < n)
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    nth_element(a.begin(), a.begin() + k, a.end());
    cout << a[k] << '\n';
}
```

### 4. Coordinate Compression

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    vector<long long> vals = a;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());

    for (int i = 0; i < n; i++) {
        int rank = (int)(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin());
        cout << rank << (i + 1 == n ? '\n' : ' ');
    }
}
```

### 5. Sweep-Line Maximum Overlap (Half-Open and Closed Variants)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, int>> half_open, closed;
    half_open.reserve(2 * n);
    closed.reserve(2 * n);

    for (int i = 0; i < n; i++) {
        long long l, r;
        cin >> l >> r;
        half_open.push_back({l, 1});
        half_open.push_back({r, -1});
        // For closed [l, r], process start before end on ties:
        closed.push_back({l, 0});  // 0 = start (+1)
        closed.push_back({r, 1});  // 1 = end   (-1)
    }

    sort(half_open.begin(), half_open.end());  // -1 < +1 on equal coord
    int cur = 0, best_half = 0;
    for (const auto& [coord, delta] : half_open) {
        cur += delta;
        best_half = max(best_half, cur);
    }

    sort(closed.begin(), closed.end());        // 0 (start) < 1 (end) on equal coord
    cur = 0;
    int best_closed = 0;
    for (const auto& [coord, type] : closed) {
        cur += (type == 0 ? 1 : -1);
        best_closed = max(best_closed, cur);
    }

    cout << best_half << ' ' << best_closed << '\n';
}
```

## Common Pitfalls and Edge Cases

1. **`<=` or `>=` in a comparator:** Breaks irreflexivity and causes out-of-bounds memory access / crashes in `std::sort`. Always use strict `<` or `>`.
2. **Capturing a vector by value in a lambda (`[group]` instead of `[&]`):** Copies the entire `vector` when constructing the comparator (and if copied internally, destroys performance). Always capture by reference `[&]`.
3. **Forgetting `vals.erase(...)` after `std::unique`:** `unique` leaves unspecified garbage elements at the end of `vals` and does not change `vals.size()`.
4. **Heavy allocations inside a comparator:** Computing `a + b > b + a` allocates temporary strings $O(N \log N)$ times — fine for short strings, but avoid building huge vectors or doing `unordered_map` lookups inside a comparator.
5. **Passing `const T&` vs `T` by value:** Take `const Player& a, const Player& b` by const reference to avoid copying `std::string` members on every comparison.

## Exact Time and Space Complexity

| Algorithm / Operation | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| `std::sort` (introsort) | $O(N \log N)$ | $O(\log N)$ | Worst-case guaranteed; unstable |
| `std::stable_sort` | $O(N \log N)$ | $O(N)$ | Preserves original tie order |
| `std::nth_element` | $O(N)$ avg | $O(1)$ | Remaining order unspecified |
| Coordinate compression | $O(N \log N)$ | $O(N)$ | $O(\log U)$ lookup via `lower_bound` |
| Sweep-line maximum overlap | $O(N \log N)$ | $O(N)$ | $2N$ events sorted once |
