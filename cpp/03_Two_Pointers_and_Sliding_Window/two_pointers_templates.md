# Two Pointers

Two pointers eliminate a nested $O(N^2)$ loop over pairs $(i, j)$ by exploiting sorted order or a monotone predicate so that every index moves in only one direction. In C++20, keeping signed indices into a contiguous `vector` delivers clean, bug-resistant $O(N)$ scans.

## Intuition and Recognition

Identify which of the three structural pointer motions matches the problem:

- **Opposite-end convergence (`lo = 0`, `hi = n - 1`):** The sequence is sorted (or can be sorted because original order does not restrict validity). Raising `lo` increases `a[lo] + a[hi]`; lowering `hi` decreases it. Used for 2-Sum, 3-Sum, pair counting with sum $\le S$, and two-end greedy games.
- **Same-direction chase (`l = 0`, `r = 0`):** Both indices sweep left-to-right. As `r` advances, the earliest valid partner `l` never moves backward. Used for counting pairs with $a[r] - a[l] \le D$ and partitioning sorted groups.
- **Two-stream merge (`i` in `a`, `j` in `b`):** Two sorted arrays are merged, intersected, or counted against each other in $O(N + M)$.

Two pointers **fail** when moving a pointer does not control the predicate direction — for instance, 2-Sum on an unsorted array without sorting first, or variable-length sum bounds when negative values are present.

## Formal Proofs and Amortized Analysis

### Invariant and Elimination Proof: Opposite-End 2-Sum

Assume $a[0] \le a[1] \le \dots \le a[n-1]$ and target $T$. Maintain the invariant:

> **Invariant:** If any valid pair $(i^*, j^*)$ with $i^* < j^*$ and $a[i^*] + a[j^*] = T$ exists, then at the start of every iteration, $\text{lo} \le i^* < j^* \le \text{hi}$.

- **Base case:** Initially $\text{lo} = 0$ and $\text{hi} = n - 1$, covering all pairs.
- **Inductive step:** Let $s = a[\text{lo}] + a[\text{hi}]$.
  - If $s = T$, we have found a valid pair.
  - If $s < T$, then for every $k \in [\text{lo} + 1, \text{hi}]$, sortedness implies $a[\text{lo}] + a[k] \le a[\text{lo}] + a[\text{hi}] < T$. Thus $\text{lo}$ cannot pair with any remaining element, so `lo++` preserves the invariant.
  - If $s > T$, for every $k \in [\text{lo}, \text{hi} - 1]$, $a[k] + a[\text{hi}] \ge a[\text{lo}] + a[\text{hi}] > T$. Thus $\text{hi}$ cannot pair with any remaining element, so `hi--` preserves the invariant.
- **Termination and complexity:** The gap $\Delta = \text{hi} - \text{lo}$ starts at $n - 1$ and strictly decreases by $1$ on every non-matching comparison. Notice why **exactly one** pointer must move on a mismatch: if neither moved, $\Delta$ would stall and the loop would never terminate; if both moved simultaneously, we could skip a valid pair using one of them. Total iterations $\le n - 1$, giving $O(N)$ time.

### Amortized Bound: Same-Direction Chase and Two-Stream Merge

- **Same-direction chase:** `r` advances $N$ times; `l` starts at $0$, never decrements, and never passes `r`. Total pointer increments $\le 2N$, so total time is $\Theta(N)$.
- **Two-stream merge:** Each main-loop step advances either `i` or `j` by $1$, and the tail copy drains the remaining suffix. Total moves equal $N + M$, giving $\Theta(N + M)$.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Opposite-End 2-Sum

Sorted input `a = [1, 2, 4, 6, 10]`, `target = 8`:

| Step | `lo` | `hi` | `a[lo]` | `a[hi]` | `sum` | Decision |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 0 | 4 | 1 | 10 | 11 | `11 > 8` -> `hi--` (eliminates `10`) |
| 2 | 0 | 3 | 1 | 6 | 7 | `7 < 8` -> `lo++` (eliminates `1`) |
| 3 | 1 | 3 | 2 | 6 | 8 | `8 == 8` -> found pair `(1, 3)` (0-based) |

### Dry Run 2: 3-Sum with Duplicate Skipping

Sorted input `a = [-2, -1, -1, 0, 1, 2]`, `target = 0`:

| Anchor `i` (`a[i]`) | `lo` | `hi` | `a[lo] + a[hi]` vs `need = -a[i]` | Action / Recorded Triplet |
| :---: | :---: | :---: | :---: | :--- |
| `0` (`-2`) | 1 (`-1`) | 5 (`2`) | `1 < 2` | `lo++` |
| `0` (`-2`) | 2 (`-1`) | 5 (`2`) | `1 < 2` | `lo++` |
| `0` (`-2`) | 3 (`0`) | 5 (`2`) | `2 == 2` | Record `(-2, 0, 2)`; `lo` -> 4, `hi` -> 4 (stop) |
| `1` (`-1`) | 2 (`-1`) | 5 (`2`) | `1 == 1` | Record `(-1, -1, 2)`; `lo` -> 3, `hi` -> 4 |
| `1` (`-1`) | 3 (`0`) | 4 (`1`) | `1 == 1` | Record `(-1, 0, 1)`; `lo` -> 4, `hi` -> 3 (stop) |
| `2` (`-1`) | — | — | `a[2] == a[1]` | Skip duplicate anchor |
| `3` (`0`) | — | — | `0 + 1 + 2 > 0` | Early prune (`break`) |

### Dry Run 3: Two-Stream Merge

Input `a = [1, 4, 7]`, `b = [2, 4, 5, 9]`:

| Step | `i` (`a[i]`) | `j` (`b[j]`) | `a[i] <= b[j]` | Push | `merged` |
| :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 0 (`1`) | 0 (`2`) | true | `1` (`i` -> 1) | `[1]` |
| 2 | 1 (`4`) | 0 (`2`) | false | `2` (`j` -> 1) | `[1, 2]` |
| 3 | 1 (`4`) | 1 (`4`) | true (stable) | `4` (`i` -> 2) | `[1, 2, 4]` |
| 4 | 2 (`7`) | 1 (`4`) | false | `4` (`j` -> 2) | `[1, 2, 4, 4]` |
| 5 | 2 (`7`) | 2 (`5`) | false | `5` (`j` -> 3) | `[1, 2, 4, 4, 5]` |
| 6 | 2 (`7`) | 3 (`9`) | true | `7` (`i` -> 3) | `[1, 2, 4, 4, 5, 7]` |
| Tail | 3 (done) | 3 (`9`) | copy `b[3..]` | `9` | `[1, 2, 4, 4, 5, 7, 9]` |

## Clean C++20 Reference Implementations

### 1. Opposite-End 2-Sum Preserving Original 1-Based Indices

When input is unsorted and the problem asks for original 1-based positions, store `(value, index)` pairs before sorting:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<pair<long long, int>> a(n);
    for (int i = 0; i < n; i++) {
        cin >> a[i].first;
        a[i].second = i + 1;  // 1-based original index
    }
    sort(a.begin(), a.end());

    int lo = 0, hi = n - 1;
    while (lo < hi) {
        long long sum = a[lo].first + a[hi].first;
        if (sum == target) {
            int i = a[lo].second, j = a[hi].second;
            if (i > j) swap(i, j);
            cout << i << ' ' << j << '\n';
            return 0;
        }
        if (sum < target) lo++;
        else hi--;
    }
    cout << "IMPOSSIBLE\n";
}
```

### 1b. Counting All 2-Sum Pairs With Duplicates

When duplicates exist and you must count *all* index pairs $(i, j)$ ($i < j$) summing to `target`, stepping `lo++; hi--;` once misses equal-value combinations. Count each equal block explicitly:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    long long pairs = 0;
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        long long s = a[lo] + a[hi];
        if (s < target) {
            lo++;
        } else if (s > target) {
            hi--;
        } else if (a[lo] == a[hi]) {
            long long c = hi - lo + 1;
            pairs += c * (c - 1) / 2;  // all pairs inside this equal block
            break;
        } else {
            long long left_val = a[lo], right_val = a[hi];
            long long c_lo = 0, c_hi = 0;
            while (lo < hi && a[lo] == left_val) { c_lo++; lo++; }
            while (hi >= lo && a[hi] == right_val) { c_hi++; hi--; }
            pairs += c_lo * c_hi;
        }
    }
    cout << pairs << '\n';
}
```

### 2. 3-Sum (All Unique Triplets Summing to Target in $O(N^2)$)

Fix the anchor `a[i]`, then run inward two pointers on `[i + 1, n - 1]` with duplicate skipping and early pruning:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    vector<array<long long, 3>> ans;
    for (int i = 0; i + 2 < n; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;
        if (a[i] + a[i + 1] + a[i + 2] > target) break;
        if (a[i] + a[n - 2] + a[n - 1] < target) continue;

        int lo = i + 1, hi = n - 1;
        long long need = target - a[i];
        while (lo < hi) {
            long long s = a[lo] + a[hi];
            if (s == need) {
                ans.push_back({a[i], a[lo], a[hi]});
                lo++;
                hi--;
                while (lo < hi && a[lo] == a[lo - 1]) lo++;
                while (lo < hi && a[hi] == a[hi + 1]) hi--;
            } else if (s < need) {
                lo++;
            } else {
                hi--;
            }
        }
    }

    cout << ans.size() << '\n';
    for (const auto& t : ans) {
        cout << t[0] << ' ' << t[1] << ' ' << t[2] << '\n';
    }
}
```

### 3. Same-Direction Chase: Counting Pairs Within Distance $D$

Count all pairs $(i, j)$ with $i < j$ and $|a[j] - a[i]| \le D$ in $O(N \log N)$ (or $O(N)$ if already sorted):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long max_diff;
    cin >> n >> max_diff;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    long long pairs = 0;
    int l = 0;
    for (int r = 0; r < n; r++) {
        while (a[r] - a[l] > max_diff) l++;
        pairs += r - l;  // valid partners in [l, r - 1]
    }
    cout << pairs << '\n';
}
```

### 4. Two-Stream Merge in $O(N + M)$

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m), merged;
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;

    merged.reserve(n + m);
    int i = 0, j = 0;
    while (i < n && j < m) {
        if (a[i] <= b[j]) merged.push_back(a[i++]);
        else merged.push_back(b[j++]);
    }
    while (i < n) merged.push_back(a[i++]);
    while (j < m) merged.push_back(b[j++]);

    for (int k = 0; k < n + m; k++) {
        cout << merged[k] << (k + 1 == n + m ? '\n' : ' ');
    }
}
```

## Common Pitfalls and Edge Cases

1. **Unsigned `size_t` underflow on `hi--`:** Never declare `size_t hi = n - 1`! If `n == 0`, `n - 1` wraps around to $2^{64} - 1$; if `hi` reaches `0` and decrements, it also wraps. Always use signed `int` for two-pointer indices.
2. **Signed `int` overflow on sums and pair counts:** Two `10^9` elements sum to `2 * 10^9`, and three sum to `3 * 10^9` (overflows 32-bit `int`!). Likewise, `pairs` can reach $N(N - 1)/2 \approx 2 \times 10^{10}$. Use `long long` for all sums and pair counts.
3. **Counting all 2-Sum pairs with duplicates:** If asked to *count* all index pairs $(i, j)$ with $a[i] + a[j] = T$ (not just find one), stepping `lo++; hi--;` skips duplicate combinations! When `a[lo] == a[hi]`, add `1LL * c * (c - 1) / 2` where `c = hi - lo + 1` and break; otherwise count equal runs `cL` and `cR`, add `1LL * cL * cR`, and advance past both runs.
4. **Loop condition `lo <= hi`:** Allows pairing an element with itself (`lo == hi`). Keep `while (lo < hi)`.
5. **Forgetting `i + 2 < n` in 3-Sum:** Writing `i < n - 2` when `n` is unsigned (or `n < 2` with `size_t`) underflows; writing `i + 2 < n` with signed `int` is always safe even for `n = 0` or `n = 1`.

## Exact Time and Space Complexity

| Algorithm | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| Opposite-end 2-Sum (sorted) | $O(N)$ | $O(1)$ | Add $O(N \log N)$ if unsorted |
| 2-Sum preserving original indices | $O(N \log N)$ | $O(N)$ | Sorts `pair<long long, int>` |
| 3-Sum (unique triplets) | $O(N^2)$ | $O(1)$ | Excluding output vector |
| Same-direction pair diff count | $O(N \log N)$ | $O(1)$ | $O(N)$ if pre-sorted; `long long` count |
| Two-stream merge | $O(N + M)$ | $O(N + M)$ | Stable when comparing `a[i] <= b[j]` |
