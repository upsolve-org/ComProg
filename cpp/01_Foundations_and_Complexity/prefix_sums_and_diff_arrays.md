# Prefix Sums and Difference Arrays (C++20)

## Intuition and Recognition

Prefix sums and difference arrays are dual linear-time primitives that eliminate the most common $O(NQ)$ quadratic bottlenecks in array and grid problems:

- **Prefix Sums (Static Range Queries):** Given a fixed array $a[1 \dots n]$ (or $R \times C$ grid) and $q \le 2 \times 10^5$ queries for the sum (or XOR) of $[l, r]$ or $[r_1, r_2] \times [c_1, c_2]$, naive summation costs $O(nq)$ (TLE). One $O(n)$ prefix pass answers every query in $O(1)$.
- **Difference Arrays (Offline Range Updates):** Given $m \le 2 \times 10^5$ range-addition updates (`add v to a[l..r]`), followed by reading the final array (or running static queries afterward), naive updates cost $O(mn)$ (TLE). Storing only two endpoint deltas makes each update $O(1)$, followed by one $O(n)$ prefix reconstruction.

If point/range updates and range queries are **interleaved** (queries must reflect updates applied so far), switch to a Fenwick Tree or Segment Tree (Chapter 05).

## Mathematical Foundation and Invariants

### 1. 1-Based Prefix Sum Invariant

For a 1-indexed array $a[1 \dots n]$, define `pre[0..n]` by:
$$\text{pre}[0] = 0, \qquad \text{pre}[i] = \sum_{k=1}^{i} a[k] \quad (1 \le i \le n)$$
By telescoping cancellation, for every $1 \le l \le r \le n$:
$$\sum_{k=l}^{r} a[k] = \text{pre}[r] - \text{pre}[l - 1]$$
Using 1-based indexing keeps `pre[l - 1]` valid even when $l = 1$ (`pre[0] = 0`), removing all conditional branches.

**Invertibility rule:** Subtracting two prefixes requires an associative binary operator with **inverses** (an abelian group), such as `+` (inverse `-`), modular addition, or bitwise XOR (`^`, self-inverse: `x ^ x = 0`). Non-invertible operators like `min`, `max`, and `gcd` can answer *prefix* queries $[1, r]$ (and *suffix* queries $[l, n]$), but **cannot** answer arbitrary $[l, r]$ queries via subtraction.

### 2. Linearity of Difference Arrays

Define the forward difference array $d[1 \dots n + 1]$ (with $a[0] = 0$) by $d[i] = a[i] - a[i - 1]$. Then $\sum_{k=1}^{i} d[k] = a[i]$.

Adding $+v$ to every $a[k]$ for $l \le k \le r$ leaves $a[i] - a[i - 1]$ unchanged everywhere except at the two boundaries:
- At $i = l$: $a[l]$ increases by $+v$ while $a[l - 1]$ does not, so `diff[l] += v`.
- At $i = r + 1$: $a[r]$ increases by $+v$ while $a[r + 1]$ does not, so `diff[r + 1] -= v`.

Notice why `diff` must be sized **`n + 2`** for 1-based indexing: when $r = n$, `diff[r + 1]` writes to index `n + 1`, which requires valid indices `0 .. n + 1` (size `n + 2`).

### 3. 2D Prefix Sum Inclusion-Exclusion Derivation

For a 1-indexed $h \times w$ grid $g[1 \dots h][1 \dots w]$, define $P[r][c]$ as the sum of $[1, r] \times [1, c]$ with row 0 and column 0 initialized to 0:
- **Build:** $P[r][c] = g[r][c] + P[r - 1][c] + P[r][c - 1] - P[r - 1][c - 1]$. Adding the top and left prefix rectangles double-counts $P[r - 1][c - 1]$, so subtract it once.
- **Query $[r_1, r_2] \times [c_1, c_2]$:**
$$\text{Sum} = P[r_2][c_2] - P[r_1 - 1][c_2] - P[r_2][c_1 - 1] + P[r_1 - 1][c_1 - 1]$$
Subtracting the strip above and the strip to the left removes the upper-left corner $[1, r_1 - 1] \times [1, c_1 - 1]$ twice, so add $P[r_1 - 1][c_1 - 1]$ back once.

## Step-by-Step Worked Dry Runs

### Trace A: 1-Based Difference Array ($n = 5$, `diff` size `n + 2 = 7`)

Start with `diff = [0, 0, 0, 0, 0, 0, 0]` (indices `0..6`) and apply three 1-indexed updates `(l, r, v)`:

| Update | Writes | `diff[1..6]` |
|---|---|---|
| Initial | — | `[0, 0, 0, 0, 0, 0]` |
| `(2, 4, +2)` | `diff[2] += 2; diff[5] -= 2;` | `[0, 2, 0, 0, -2, 0]` |
| `(1, 2, +5)` | `diff[1] += 5; diff[3] -= 5;` | `[5, 2, -5, 0, -2, 0]` |
| `(3, 5, +1)` | `diff[3] += 1; diff[6] -= 1;` | `[5, 2, -4, 0, -2, -1]` |

Prefix sweep `i = 1..5`:
- `i = 1`: `0 + 5 = 5`
- `i = 2`: `5 + 2 = 7`
- `i = 3`: `7 + (-4) = 3`
- `i = 4`: `3 + 0 = 3`
- `i = 5`: `3 + (-2) = 1`
Final array: `[5, 7, 3, 3, 1]`. Index `6` (`diff[n + 1] = -1`) absorbs the closing boundary cleanly without out-of-bounds UB.

### Trace B: 2D Prefix Sum ($3 \times 3$ Grid)

Given 1-indexed grid `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]`, table `P[0..3][0..3]` is:
```text
      c=0  c=1  c=2  c=3
r=0:    0    0    0    0
r=1:    0    1    3    6
r=2:    0    5   12   21
r=3:    0   12   27   45
```
Query `[2, 3] x [2, 3]` (elements `5, 6, 8, 9`, true sum `28`):
`P[3][3] - P[1][3] - P[3][1] + P[1][1] = 45 - 6 - 12 + 1 = 28`.

## Clean Reference Implementations

### 1. 1D Prefix Sum and Prefix XOR

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> preSum(n + 1, 0), preXor(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        preSum[i] = preSum[i - 1] + x;
        preXor[i] = preXor[i - 1] ^ x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;  // 1-indexed inclusive
        long long rangeSum = preSum[r] - preSum[l - 1];
        long long rangeXor = preXor[r] ^ preXor[l - 1];
        cout << rangeSum << ' ' << rangeXor << '\n';
    }
}
```

### 2. 1D Difference Array (Initializing from Non-Zero Base + Offline Range Queries)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<long long> base(n + 1, 0);
    for (int i = 1; i <= n; i++) cin >> base[i];

    vector<long long> diff(n + 2, 0);
    for (int i = 0; i < m; i++) {
        int l, r;
        long long v;
        cin >> l >> r >> v;
        diff[l] += v;
        diff[r + 1] -= v;
    }

    // Reconstruct updated array and immediately build prefix sums over it
    vector<long long> pre(n + 1, 0);
    long long delta = 0;
    for (int i = 1; i <= n; i++) {
        delta += diff[i];
        long long finalVal = base[i] + delta;
        pre[i] = pre[i - 1] + finalVal;
    }

    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pre[r] - pre[l - 1] << '\n';
    }
}
```

### 3. 2D Prefix Sum and 2D Difference Array

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int h, w, m, q;
    cin >> h >> w >> m >> q;

    // 2D difference array (1-indexed, sized (h + 2) x (w + 2) for r2 + 1 and c2 + 1)
    vector<vector<long long>> diff(h + 2, vector<long long>(w + 2, 0));
    for (int i = 0; i < m; i++) {
        int r1, c1, r2, c2;
        long long v;
        cin >> r1 >> c1 >> r2 >> c2 >> v;
        if (r1 > r2) swap(r1, r2);
        if (c1 > c2) swap(c1, c2);
        diff[r1][c1] += v;
        diff[r1][c2 + 1] -= v;
        diff[r2 + 1][c1] -= v;
        diff[r2 + 1][c2 + 1] += v;
    }

    // Pass 1: 2D prefix sum over diff -> materialized grid values
    vector<vector<long long>> grid(h + 1, vector<long long>(w + 1, 0));
    for (int r = 1; r <= h; r++)
        for (int c = 1; c <= w; c++)
            grid[r][c] = diff[r][c] + grid[r - 1][c] + grid[r][c - 1] - grid[r - 1][c - 1];

    // Pass 2: 2D prefix sum over grid -> O(1) rectangle sum queries
    vector<vector<long long>> pre(h + 1, vector<long long>(w + 1, 0));
    for (int r = 1; r <= h; r++)
        for (int c = 1; c <= w; c++)
            pre[r][c] = grid[r][c] + pre[r - 1][c] + pre[r][c - 1] - pre[r - 1][c - 1];

    while (q--) {
        int r1, c1, r2, c2;
        cin >> r1 >> c1 >> r2 >> c2;
        if (r1 > r2) swap(r1, r2);
        if (c1 > c2) swap(c1, c2);
        long long ans = pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1];
        cout << ans << '\n';
    }
}
```

## Key Patterns and Contest Variations

### 1. Subarray Count with Target Sum $K$ (Prefix Sum + Hardened Hash Map)

Counting subarrays $[l, r]$ with sum $K$ equals counting earlier prefixes with value `pre[r] - K`, handling negative values cleanly in $O(n)$:

```cpp
#include <bits/stdc++.h>
using namespace std;

struct SplitMix64 {
    static uint64_t mix(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t seed =
            chrono::steady_clock::now().time_since_epoch().count();
        return (size_t)mix(x + seed);
    }
};

int main() {
    int n;
    long long target;
    cin >> n >> target;
    unordered_map<long long, long long, SplitMix64> freq;
    freq.reserve(n + 1);
    freq[0] = 1;  // empty prefix P[0] = 0

    long long pref = 0, ans = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pref += x;
        auto it = freq.find(pref - target);
        if (it != freq.end()) ans += it->second;
        freq[pref]++;
    }
    cout << ans << '\n';
}
```

### 2. Subarrays Divisible by $M$ (C++ Negative Modulo Normalization)

In C++, `-7 % 5 == -2` (unlike Python's `3`). Always normalize remainders to $[0, M - 1]$ with `int rem = (int)((pref % m + m) % m);`, seed `cnt[0] = 1`, and add `cnt[rem]++` for each element.

### 3. Prefix + Suffix Precomputation for Non-Invertible Operators

When asked for the `gcd` (or `min` / `max`) of the entire array *excluding* index `i`, you cannot subtract `a[i]`. Instead precompute `pref[i] = gcd(a[1..i])` and `suff[i] = gcd(a[i..n])`; the answer without `a[i]` is simply `gcd(pref[i - 1], suff[i + 1])` in $O(1)$!

### 4. Coordinate-Compressed Sparse Difference Events ($L, R \le 10^9$)

When interval coordinates reach $10^9$, push `(l, +v)` and `(r + 1, -v)` into `vector<pair<long long, long long>> events`, `sort` in $O(m \log m)$, and sweep from left to right.

## Common Pitfalls and Edge-Case Traps

- **Using `vector<int>` for prefix sums.** With $n = 2 \times 10^5$ and $a_i = 10^9$, `pre[n]` reaches $2 \times 10^{14}$, silently overflowing 32-bit `int` (UB / WA). Always use `vector<long long>`.
- **Sizing 1-indexed `diff` to `n + 1` instead of `n + 2`.** When a query has `r == n`, `diff[r + 1]` writes to `diff[n + 1]`, which is out-of-bounds on a vector of size `n + 1` (RE / memory corruption).
- **Forgetting `freq[0] = 1` in subarray-sum hashing.** Misses every valid subarray starting at index `1`.
- **Negative modulo in C++.** Writing `pref % m` directly when `pref < 0` produces a negative array index and segfaults! Always write `((pref % m) + m) % m`.
- **Calling `freq[pref - target]` instead of `freq.find(pref - target)`.** Reading a missing key with `operator[]` inserts a new zero entry into `unordered_map`, doubling memory and triggering unnecessary rehashes.

## Exact Time and Space Complexity Table

| Structure / Technique | Build / Reconstruct | Query / Update | Space Complexity |
|---|---|---|---|
| 1D Prefix Sum / Prefix XOR | $\Theta(n)$ | $\Theta(1)$ query | $\Theta(n)$ |
| 1D Difference Array | $\Theta(n)$ reconstruct | $\Theta(1)$ range add | $\Theta(n)$ |
| 2D Prefix Sum ($h \times w$) | $\Theta(hw)$ | $\Theta(1)$ rectangle sum | $\Theta(hw)$ |
| 2D Difference Array ($h \times w$) | $\Theta(hw)$ reconstruct | $\Theta(1)$ rectangle add | $\Theta(hw)$ |
| Prefix + Suffix (`gcd`/`min`/`max`) | $\Theta(n)$ | $\Theta(1)$ leave-one-out | $\Theta(n)$ |
| Subarray Sum $= K$ (Prefix + `SplitMix64`) | $O(n)$ expected | — | $O(n)$ |
| Sparse Difference Events ($m$ ranges) | $O(m \log m)$ | $\Theta(1)$ push event | $\Theta(m)$ |
