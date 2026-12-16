# Digit Dynamic Programming

Digit DP counts or sums integers in a huge interval $[L, R]$ (up to $10^{18}$ or string inputs of length $10^5$) satisfying a digit-level property. Rather than looping over $R - L + 1$ values, we build numbers **digit by digit** from most-significant to least-significant, merging prefixes that share the same future constraints.

---

## 1. State Design Framework: Digit Automaton

Given an upper bound $X$ with base-10 digits $d_0 d_1 \dots d_{D-1}$:

| Component | Specification |
|---|---|
| **Range Reduction** | Answer $[L, R]$ as $F(R) - F(L - 1)$, or $F(R) - F(L) + \text{valid}(L)$ when $L$ is a huge decimal string |
| **State** | `(rem, prop, tight, started)`: `rem` = digits left to place, `prop` = property summary (digit sum mod $K$, last digit, used-digit mask), `tight` $\in \{0, 1\}$, `started` $\in \{0, 1\}$ |
| **Base Case** | `rem == 0`: return `1` if `prop` satisfies the rule (verify whether the integer `0` with `started == 0` counts!) |
| **Transition** | Let `hi = tight ? digits[pos] : 9`. For $c = 0 \dots \text{hi}$: `ntight = tight && (c == hi)`, `nstarted = started \|\| (c != 0)`; update `prop` only if `nstarted` |
| **Evaluation Order** | Top-down memoized recursion from `pos = 0` (`rem = D`) to `D`, or iterative layer-by-layer DP |
| **Answer** | `solve(R) - solve(L - 1)` (add `MOD` before `% MOD` for modular differences) |
| **Reconstruction** | To find the $K$-th valid number, pick the smallest digit $c$ whose count $\ge K$, subtracting earlier digit counts from $K$ |

---

## 2. Understanding `tight` and `started` (Leading Zeros)

- **`tight` (Prefix-Bound Flag):** While `tight == true`, every digit written so far matches $X$, restricting the next digit to $[0, d_{\text{pos}}]$. Once any digit strictly less than $d_{\text{pos}}$ is placed, `tight` becomes `false` permanently and all remaining digits range freely over $[0, 9]$.
- **`started` (Leading-Zero Flag):** Padding shorter numbers with leading zeros (e.g., `7` as `007` under $X = 325$) creates fake zeros if unchecked:
  - *Required* for "no two equal adjacent digits" (`007` is valid!), "at least one digit `0`", "bitmask of used digits", or "product of digits".
  - *Optional* for purely additive rules like "digit sum divisible by $K$" or "value mod $K$", where leading zeros have zero effect.

---

## 3. Cross-Query Memoization: Cache ONLY `!tight && started`

When answering $Q = 10^5$ queries `[L_i, R_i]`, resetting `memo` with `memset` on every query costs $O(Q \cdot D \cdot S)$ and can TLE.

**Three-Part Rule for Zero-Reset Cross-Query Caching:**
1. Never store or read `memo` when `tight == true` (that state depends on $X$'s remaining suffix).
2. Never mix `started == false` into the `started == true` cache (unless `started` is a dimension).
3. Key the cache by **`rem = len - pos`** (digits remaining to the right), **NOT** `pos` (from the left)! Because `tight == false` and `started == true` depend purely on `(rem, prop)`, a single `memo[21][MAX_PROP]` array initialized once to `-1` serves all $Q$ queries in $O(D \cdot S \cdot 10 + Q \cdot D \cdot 10)$ total time!

---

## 4. Worked Dry Run: No Equal Adjacent Digits on `[0, 32]`

`digits = {3, 2}`, $D = 2$:

| Prefix | `rem` | `tight` | `started` | `prev` | Valid Next Digits | Count |
|---|---|---|---|---|---|---|
| `""` | $2$ | `true` | `false` | `-` | $0 \to$ unstarted; $1, 2 \to$ free; $3 \to$ tight | $10 + 9 + 9 + 3 = 31$ |
| `"0"` | $1$ | `false` | `false` | `-` | $0 \dots 9$ (`started == false` allows $c = 0$) | $10$ (`0..9`) |
| `"1"` | $1$ | `false` | `true` | $1$ | $\{0 \dots 9\} \setminus \{1\}$ | $9$ |
| `"2"` | $1$ | `false` | `true` | $2$ | $\{0 \dots 9\} \setminus \{2\}$ | $9$ |
| `"3"` | $1$ | `true` | `true` | $3$ | $\{0, 1, 2\}$ | $3$ (`30, 31, 32`) |

Total = $31$ (out of $33$ integers `0..32`, only `11` and `22` fail).

### Choosing the Property State (`prop`)

| Problem Requirement | State Component `prop` | State Size $S$ |
|---|---|---|
| Digit sum divisible by $K$ | `sum_mod_k` $\in [0, K - 1]$ | $K$ |
| Integer value divisible by $K$ | `val_mod_k` $\in [0, K - 1]$ (`(val * 10 + d) % K`) | $K$ |
| No two adjacent equal digits | `last_digit` $\in [0, 9]$ | $10$ |
| At most $M$ non-zero digits | `nonzero_cnt` $\in [0, M]$ | $M + 1$ |
| Distinct digits only | `used_mask` $\in [0, 2^{10} - 1]$ | $1024$ |
| Avoids forbidden pattern | KMP / Aho-Corasick automaton state | $|\text{states}|$ |

---

## 5. Clean C++20 Implementations

### A. Multi-Query Digit DP with Persistent `!tight && started` Memo (No Adjacent Equal Digits)

```cpp
#include <bits/stdc++.h>
using namespace std;

// Global persistent memo indexed by (rem, prev) ONLY for (!tight && started)
long long memo[21][10];

long long count_no_adjacent(long long x) {
    if (x < 0) return 0;
    string s = to_string(x);
    int n = int(s.size());

    auto dfs = [&](auto&& self, int pos, int prev, bool tight, bool started) -> long long {
        int rem = n - pos;
        if (rem == 0) return 1;
        if (!tight && started && memo[rem][prev] != -1) return memo[rem][prev];

        int hi = tight ? (s[pos] - '0') : 9;
        long long total = 0;
        for (int d = 0; d <= hi; d++) {
            bool ntight = tight && (d == hi);
            if (!started && d == 0) {
                total += self(self, pos + 1, 0, ntight, false);
            } else {
                if (started && d == prev) continue;
                total += self(self, pos + 1, d, ntight, true);
            }
        }
        if (!tight && started) memo[rem][prev] = total;
        return total;
    };

    return dfs(dfs, 0, 0, true, false);
}

int main() {
    memset(memo, -1, sizeof(memo));
    int q;
    if (!(cin >> q)) return 0;
    while (q--) {
        long long l, r;
        cin >> l >> r;
        cout << (count_no_adjacent(r) - count_no_adjacent(l - 1)) << '\n';
    }
}
```

### B. Iterative Digit DP on Huge String Bounds (Digit Sum Divisible by $K$)

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr int MOD = 1'000'000'007;

int count_sum_div_k(const string& num, int k) {
    vector<int> free_dp(k, 0), next_dp(k, 0);
    int tight_rem = 0;
    for (char ch : num) {
        int lim = ch - '0';
        fill(next_dp.begin(), next_dp.end(), 0);
        for (int r = 0; r < k; r++) {
            int ways = free_dp[r];
            if (!ways) continue;
            for (int d = 0; d < 10; d++) {
                int nr = (r + d) % k;
                next_dp[nr] += ways;
                if (next_dp[nr] >= MOD) next_dp[nr] -= MOD;
            }
        }
        for (int d = 0; d < lim; d++) {
            int nr = (tight_rem + d) % k;
            next_dp[nr] += 1;
            if (next_dp[nr] >= MOD) next_dp[nr] -= MOD;
        }
        tight_rem = (tight_rem + lim) % k;
        free_dp.swap(next_dp);
    }
    int ans = free_dp[0] + (tight_rem == 0 ? 1 : 0);
    return ans % MOD;
}

bool valid_sum_div_k(const string& num, int k) {
    int rem = 0;
    for (char ch : num) rem = (rem + (ch - '0')) % k;
    return rem == 0;
}

int main() {
    string l, r;
    int k;
    if (!(cin >> l >> r >> k)) return 0;
    long long ans = count_sum_div_k(r, k) - count_sum_div_k(l, k) + valid_sum_div_k(l, k);
    ans = (ans % MOD + MOD) % MOD;
    cout << ans << '\n';
}
```

---

## 6. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Forgetting `started` leading-zero flag | Rejects valid numbers like `007` or counts leading `0` in digit frequency | Keep `started = false` while placing leading `0`s |
| Memoizing `tight == true` across queries | Corrupts answers on subsequent queries | Cache strictly under `if (!tight && started)` |
| Indexing persistent memo by `pos` instead of `rem = n - pos` | Mismatched suffix lengths when $L$ and $R$ have different digit counts | Always index persistent cache by remaining length `rem` |
| Negative modular result `(solve(R) - solve(L - 1)) % MOD` | C++ `%` preserves negative sign | Normalize with `((a - b) % MOD + MOD) % MOD` |
| Subtracting `1` from `L = 0` or huge string `L` | `to_string(-1)` parses `'-'` as a digit | Guard `if (x < 0) return 0;` or use `F(R) - F(L) + valid(L)` |

| Pattern | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Single-Query Digit DP | $O(D \cdot S \cdot B)$ | $O(D \cdot S)$ | $D \le 19$ for `long long`, $B = 10$ |
| $Q$ Queries with Persistent Memo | $O(D \cdot S \cdot B + Q \cdot D \cdot B)$ | $O(D \cdot S)$ | Zero `memset` between queries |
| $K$-th Valid Number Reconstruction | $O(D \cdot S \cdot B)$ | $O(D \cdot S)$ | Binary/digit walk over precomputed counts |
