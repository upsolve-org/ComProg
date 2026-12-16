# Interval and Range Dynamic Programming

Interval DP solves problems on contiguous subarrays or substrings `[l, r]` by either **splitting** `[l, r]` into `[l, k]` and `[k + 1, r]` or **shrinking endpoints** to `[l + 1, r - 1]`, `[l + 1, r]`, or `[l, r - 1]`. Whenever constraints sit around $N \le 500$ and operations merge adjacent blocks, parenthesize expressions, remove elements, or test palindromes, Interval DP is the natural model.

---

## 1. State Design Framework: Interval Splitting & Endpoint Peeling

| Component | Split-Merge Interval DP (Matrix Chain / Stone Merging) | Endpoint-Shrinking Interval DP (Palindromes) |
|---|---|---|
| **State** | `dp[l][r]`: optimal cost over contiguous range $[l, r]$ | `dp[l][r]`: optimal value (or `is_pal[l][r]`) for substring $S[l \dots r]$ |
| **Base Case** | `dp[i][i] = 0` | `dp[i][i] = 1` (length 1), empty range $= 0$ |
| **Transition** | $dp[l][r] = \min_{l \le k < r}(dp[l][k] + dp[k+1][r] + \text{cost}(l, k, r))$ | Match $S[l] = S[r]$ via $dp[l+1][r-1]$; otherwise combine $dp[l+1][r], dp[l][r-1]$ |
| **Evaluation Order** | **Length-first**: `len = 2..N`, `l = 0..N-len`, `r = l + len - 1` | **Length-first** (or `l` descending, `r` ascending) |
| **Answer** | `dp[0][N - 1]` (or $\min_{0 \le l < N} dp[l][l + N - 1]$ on a ring) | `dp[0][N - 1]` |
| **Reconstruction** | Store `opt[l][r] = k` and recurse on `(l, k)` and `(k + 1, r)` | Trace `(l, r)` inward following the winning branch |

### Why Length-First Order Is Required

Because `dp[l][r]` reads `dp[k + 1][r]` with $k + 1 > l$, iterating `l` ascending and `r` ascending reads uncomputed states. Every subinterval has strictly smaller length $L' < L = r - l + 1$, so either:
1. **Length-first:** `for (int len = 2; len <= n; len++) for (int l = 0; l + len - 1 < n; l++)`
2. **Reverse-left:** `for (int l = n - 1; l >= 0; l--) for (int r = l + 1; r < n; r++)`

In C++20, keeping the matrix contiguous (or keeping `dp[l][k]` sequential in the inner loop) gives a large cache speedup. Notice `dp[k + 1][r]` strides across rows, so transposing the second lookup or storing `dpT[r][k + 1]` can speed up $N = 500$ by 2--3x if time limits are tight.

---

## 2. Three Core Interval DP Patterns

### A. Matrix Chain Multiplication
Given $N$ matrices with dimensions $d_0 \times d_1, d_1 \times d_2, \dots, d_{N-1} \times d_N$:
$$dp[l][r] = \min_{l \le k < r} \left(dp[l][k] + dp[k+1][r] + d_l \cdot d_{k+1} \cdot d_{r+1}\right)$$
Saving `opt[l][r] = k` reconstructs the exact optimal parenthesization in $O(N)$ time.

### B. Stone Merging & Circular Ring Doubling (`A + A`)
Merging adjacent piles on a line adds the subarray sum $S(l, r) = \text{pref}[r + 1] - \text{pref}[l]$:
$$dp[l][r] = S(l, r) + \min_{l \le k < r} \left(dp[l][k] + dp[k+1][r]\right)$$

**Circular Ring Doubling:** When the $N$ piles form a circle, any complete merge tree leaves one gap between adjacent piles on the ring never crossed. Duplicating $A$ into $B = A + A$ (length $2N$) exposes all $N$ circular cuts as length-$N$ windows $[l, l + N - 1]$:
$$\text{Answer} = \min_{0 \le l < N} dp[l][l + N - 1]$$
Capping the outer length loop at `len <= N` runs in $O(N^3)$ time rather than $O(N^4)$.

### C. Minimum Palindrome Partitioning ($O(N^2)$)
1. Precompute `is_pal[l][r]` in $O(N^2)$ with `l` descending, `r` ascending:
   `is_pal[l][r] = (s[l] == s[r]) && (r - l <= 2 || is_pal[l + 1][r - 1]);`
2. Run 1D prefix DP `cut[r]`: minimum cuts for prefix $S[0 \dots r]$:
   $$cut[r] = \begin{cases} 0 & \text{if } \text{is\_pal}[0][r] \\ \min_{1 \le l \le r,\; \text{is\_pal}[l][r]} (cut[l - 1] + 1) & \text{otherwise} \end{cases}$$

---

## 3. Worked Dry Runs

### Dry Run A: Matrix Chain (`dims = {10, 30, 5, 60}`, $N = 3$)

| Length | $[l, r]$ | Splits Evaluated | `dp[l][r]` | `opt[l][r]` |
|---|---|---|---|---|
| $1$ | $[0,0],[1,1],[2,2]$ | base cases | $0, 0, 0$ | `-` |
| $2$ | $[0, 1]$ | $k=0$: $10 \cdot 30 \cdot 5 = 1500$ | $1500$ | $0$ |
| $2$ | $[1, 2]$ | $k=1$: $30 \cdot 5 \cdot 60 = 9000$ | $9000$ | $1$ |
| $3$ | $[0, 2]$ | $k=0 \to 27000$, $k=1 \to 1500 + 10 \cdot 5 \cdot 60 = 4500$ | $4500$ | $1$ |

Optimal parenthesization: `((M0 * M1) * M2)` with cost $4500$.

### Dry Run B: Circular Stone Merging (`A = {4, 2, 5}`, `B = {4, 2, 5, 4, 2, 5}`)

| Length | Window $[l, r]$ | Segment | `dp[l][r]` |
|---|---|---|---|
| $2$ | $[0,1],[1,2],[2,3],[3,4],[4,5]$ | `{4,2},{2,5},{5,4},{4,2},{2,5}` | $6, 7, 9, 6, 7$ |
| $3$ | $[0, 2]$ | `{4, 2, 5}` | $11 + \min(6, 7) = 17$ |
| $3$ | $[1, 3]$ | `{2, 5, 4}` | $11 + \min(7, 9) = 18$ |
| $3$ | $[2, 4]$ | `{5, 4, 2}` | $11 + \min(9, 6) = 17$ |

Circular minimum: $\min(17, 18, 17) = 17$.

---

## 4. Clean C++20 Implementations

### A. Matrix Chain Multiplication with Reconstruction

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> d(n + 1);
    for (int i = 0; i <= n; i++) cin >> d[i];

    constexpr long long INF = 4'000'000'000'000'000'000LL;
    vector<vector<long long>> dp(n, vector<long long>(n, 0));
    vector<vector<int>> opt(n, vector<int>(n, -1));

    for (int len = 2; len <= n; len++) {
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            long long best = INF;
            int best_k = l;
            for (int k = l; k < r; k++) {
                long long cand = dp[l][k] + dp[k + 1][r] + d[l] * d[k + 1] * d[r + 1];
                if (cand < best) {
                    best = cand;
                    best_k = k;
                }
            }
            dp[l][r] = best;
            opt[l][r] = best_k;
        }
    }

    auto build = [&](auto&& self, int l, int r) -> string {
        if (l == r) return "M" + to_string(l);
        int k = opt[l][r];
        return "(" + self(self, l, k) + " * " + self(self, k + 1, r) + ")";
    };

    cout << dp[0][n - 1] << '\n';
    cout << build(build, 0, n - 1) << '\n';
}
```

### B. Circular Stone Merging (`A + A`) & $O(N^2)$ Palindrome Min-Cut

```cpp
#include <bits/stdc++.h>
using namespace std;

long long circular_stone_merge(const vector<long long>& stones) {
    int n = int(stones.size());
    if (n <= 1) return 0;
    int m = 2 * n;
    vector<long long> pref(m + 1, 0);
    for (int i = 0; i < m; i++) pref[i + 1] = pref[i] + stones[i % n];

    constexpr long long INF = 4'000'000'000'000'000'000LL;
    vector<vector<long long>> dp(m, vector<long long>(m, 0));

    for (int len = 2; len <= n; len++) {
        for (int l = 0; l + len - 1 < m; l++) {
            int r = l + len - 1;
            long long seg = pref[r + 1] - pref[l];
            long long best = INF;
            for (int k = l; k < r; k++) {
                best = min(best, dp[l][k] + dp[k + 1][r]);
            }
            dp[l][r] = best + seg;
        }
    }

    long long ans = INF;
    for (int l = 0; l < n; l++) ans = min(ans, dp[l][l + n - 1]);
    return ans;
}

int min_palindrome_cuts(const string& s) {
    int n = int(s.size());
    if (n <= 1) return 0;
    vector<vector<uint8_t>> is_pal(n, vector<uint8_t>(n, 0));
    for (int l = n - 1; l >= 0; l--) {
        for (int r = l; r < n; r++) {
            if (s[l] == s[r] && (r - l <= 2 || is_pal[l + 1][r - 1])) {
                is_pal[l][r] = 1;
            }
        }
    }
    vector<int> cut(n, 0);
    for (int r = 0; r < n; r++) {
        if (is_pal[0][r]) {
            cut[r] = 0;
        } else {
            int best = r;
            for (int l = 1; l <= r; l++) {
                if (is_pal[l][r]) best = min(best, cut[l - 1] + 1);
            }
            cut[r] = best;
        }
    }
    return cut[n - 1];
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> stones(n);
    for (int i = 0; i < n; i++) cin >> stones[i];
    cout << circular_stone_merge(stones) << '\n';
}
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Ascending `l`, ascending `r` loop order | Reads uncomputed `dp[k + 1][r]` | Always use length-first or `l` descending, `r` ascending |
| `int` overflow in `d[l] * d[k + 1] * d[r + 1]` | Dimensions up to $10^4$ overflow 32-bit `int` | Store dimensions and `dp` as `long long` |
| Extending `len` to $2N$ on circular array | Runs $8\times$ slower than needed | Stop outer loop at `len <= n` |
| Checking `k <= r` instead of `k < r` | Accesses `dp[r + 1][r]` (out of bounds at `r = n - 1`) | Keep split index strictly $l \le k < r$ |
| Missing `r - l <= 2` in palindrome check | Reads `is_pal[l + 1][r - 1]` for length 2 substrings | Guard with `r - l <= 2 \|\| is_pal[l + 1][r - 1]` |

| Problem | Time Complexity | Space Complexity | Typical $N$ |
|---|---|---|---|
| Matrix Chain Multiplication | $O(N^3)$ | $O(N^2)$ | $N \le 500$ |
| Linear / Circular Stone Merging | $O(N^3)$ ($O(N^2)$ w/ Knuth) | $O(N^2)$ | $N \le 500$ |
| Palindrome Min-Cut Partitioning | $O(N^2)$ | $O(N^2)$ | $N \le 5000$ |
| Burst Balloons / Optimal BST | $O(N^3)$ | $O(N^2)$ | $N \le 500$ |
