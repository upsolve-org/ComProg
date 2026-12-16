# 0/1 Knapsack, Bounded Knapsack, and Subset Sum

Knapsack DP models selecting items under a budget constraint. Mastering this family means recognizing five distinct regimes from the constraints: 0/1 knapsack, unbounded knapsack, bounded knapsack via binary splitting, value-indexed knapsack for giant capacities ($W \le 10^9$), and word-parallel `std::bitset` subset sum.

---

## 1. State Design Framework: 0/1 vs. Unbounded Knapsack

Given $N$ items with weights $w_i \ge 0$ and values $v_i$, and capacity $W$:

| Component | 0/1 Knapsack (At Most 1 Copy Each) | Unbounded Knapsack (Unlimited Copies) |
|---|---|---|
| **State** | $dp[i][c]$: max value from items $1 \dots i$ with exact weight $c$ (or $\le c$) | $dp[i][c]$: max value from items $1 \dots i$ with reuse and weight $\le c$ |
| **Base Case** | `dp[0] = 0`, others `-INF` (exact) or `0` (at-most) | `dp[0] = 0`, others `0` |
| **Transition** | $dp[i][c] = \max(dp[i-1][c],\; dp[i-1][c - w_i] + v_i)$ | $dp[i][c] = \max(dp[i-1][c],\; dp[i][c - w_i] + v_i)$ |
| **1D Order** | Outer $i = 1 \dots N$, inner **descending** $c = W \dots w_i$ | Outer $i = 1 \dots N$, inner **ascending** $c = w_i \dots W$ |
| **Answer** | `*max_element(dp.begin(), dp.end())` | `dp[W]` |
| **Reconstruction** | Keep `take[i][c]` byte table and trace $i = N \dots 1$ | Keep `last_item[c]` and subtract `w[last_item[c]]` |

### Proof of the 1D Sweep Direction

When compressing the 2D table into a single 1D vector `dp[0..W]` updated in place during item $i$:

- **Descending Sweep $\implies$ 0/1:** While visiting $c$ from $W$ down to $w_i$, index $c - w_i < c$ has **not yet been written** during iteration $i$. Hence `dp[c - w_i]` still equals $dp[i - 1][c - w_i]$. Each item can enter any optimal sum at most once.
- **Ascending Sweep $\implies$ Unbounded:** While visiting $c$ from $w_i$ up to $W$, index $c - w_i$ was **already updated** during iteration $i$. Hence `dp[c - w_i]` holds $dp[i][c - w_i]$, already allowing $0, 1, 2, \dots$ copies of item $i$:
$$dp[i][c] = \max\left(dp[i-1][c],\; dp[i][c - w_i] + v_i\right) = \max_{k \ge 0,\; k w_i \le c} \left(dp[i-1][c - k w_i] + k v_i\right)$$

---

## 2. Bounded Knapsack via Binary Splitting ($O(NW \log C)$)

When item $i$ is available at most $c_i$ times ($1 \le c_i \le C$), splitting it into $c_i$ identical 0/1 items takes $O(W \sum c_i)$. Instead, decompose $c_i$ into $O(\log c_i)$ bundles:
$$1,\; 2,\; 4,\; \dots,\; 2^{k-1},\; r \quad \text{where } 2^k - 1 \le c_i < 2^{k+1} - 1,\quad r = c_i - (2^k - 1)$$

**Proof of Equivalence:**
1. Total copies across all bundles equal $(2^k - 1) + r = c_i$, so we never exceed $c_i$.
2. Any $m \in [0, 2^k - 1]$ is formed by the binary representation of $m$ using $\{1, 2, \dots, 2^{k-1}\}$.
3. Any $m \in [2^k, c_i]$ satisfies $0 \le m - r \le 2^k - 1$, so picking bundle $r$ plus the binary representation of $m - r$ achieves $m$ exactly.

Each bundle of multiplicity $b$ becomes a single 0/1 item $(b w_i, b v_i)$. Total runtime drops to $O(NW \log C)$ with $O(W)$ memory.

---

## 3. Value-Indexed Knapsack ($W \le 10^9$, $\sum v_i \le 10^5$)

If capacity $W$ is huge ($10^9$) while the sum of all item values $V = \sum_{i=1}^N v_i$ is small ($\le 10^5$), swap the state index and stored value:

- **State:** $dp[v]$ = minimum total weight needed to obtain exact value $v$.
- **Base Case:** $dp[0] = 0$, $dp[v] = \text{INF}$ for $1 \le v \le V$ (`constexpr long long INF = 4e18;`).
- **Transition (0/1, descending $v$):** $dp[v] = \min(dp[v],\; dp[v - v_i] + w_i)$.
- **Answer:** Largest $v \in [0, V]$ with $dp[v] \le W$.
- **Complexity:** $O(NV)$ time, $O(V)$ space.

---

## 4. Word-Parallel Subset Sum with `std::bitset` ($O(NW / 64)$)

For boolean reachability up to sum $S \le 2 \times 10^5$, `std::bitset<MAXS>` packs 64 boolean states into each 64-bit CPU word:

- **State:** `bitset<MAXS> reach` where `reach[s] == 1` iff sum $s$ is achievable.
- **Base Case:** `reach[0] = 1`.
- **Transition:** `reach |= (reach << x);` for each weight $x$.
- **Why It Works:** `reach << x` shifts every reachable sum $s$ to $s + x$ in parallel across 64-bit words, and `|=` unions the take branch with the skip branch. Because `reach << x` computes a temporary copy before OR-ing, every item is applied in strict 0/1 order.
- **Complexity:** $O(NS / 64)$ — handles $N = 10^4, S = 2 \times 10^5$ in ~30 ms!

---

## 5. Worked Dry Runs

### Dry Run A: 0/1 Backward Sweep vs. Unbounded Forward Sweep
Single item $(w=2, v=3)$, capacity $W = 6$, starting from `dp = {0, 0, 0, 0, 0, 0, 0}`:

| Direction | Loop Order | Resulting `dp[0..6]` | Meaning |
|---|---|---|---|
| **Backward (0/1)** | $c = 6, 5, 4, 3, 2$ | `{0, 0, 3, 3, 3, 3, 3}` | Every read hits old row $i-1$; item used once |
| **Forward (Unbounded)** | $c = 2, 3, 4, 5, 6$ | `{0, 0, 3, 3, 6, 6, 9}` | `dp[4]` reads new `dp[2] = 3`; item reused |

### Dry Run B: Binary Splitting for $c_i = 13$, $(w_i, v_i) = (2, 5)$

| Step | Remaining $c$ | Bundle $b$ | Equivalent 0/1 Item $(b w_i, b v_i)$ |
|---|---|---|---|
| 1 | $13$ | $1$ | $(2, 5)$ |
| 2 | $12$ | $2$ | $(4, 10)$ |
| 3 | $10$ | $4$ | $(8, 20)$ |
| 4 | $6$ | $6$ | $(12, 30)$ |

Any count $m \in [0, 13]$ is a subset sum of $\{1, 2, 4, 6\}$ (e.g., $11 = 6 + 4 + 1$).

---

## 6. Clean C++20 Implementations

### A. 0/1 Knapsack with Exact-Weight Guard & Reconstruction

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, cap;
    if (!(cin >> n >> cap)) return 0;
    vector<int> w(n);
    vector<long long> v(n);
    for (int i = 0; i < n; i++) cin >> w[i] >> v[i];

    constexpr long long NEG_INF = -4'000'000'000'000'000'000LL;
    vector<long long> dp(cap + 1, NEG_INF);
    dp[0] = 0;
    vector<vector<uint8_t>> take(n, vector<uint8_t>(cap + 1, 0));

    for (int i = 0; i < n; i++) {
        for (int c = cap; c >= w[i]; c--) {
            if (dp[c - w[i]] == NEG_INF) continue;
            long long cand = dp[c - w[i]] + v[i];
            if (cand > dp[c]) {
                dp[c] = cand;
                take[i][c] = 1;
            }
        }
    }

    int best_c = int(max_element(dp.begin(), dp.end()) - dp.begin());
    vector<int> chosen;
    int cur = best_c;
    for (int i = n - 1; i >= 0; i--) {
        if (take[i][cur]) {
            chosen.push_back(i + 1);
            cur -= w[i];
        }
    }
    reverse(chosen.begin(), chosen.end());

    cout << dp[best_c] << '\n';
    for (size_t i = 0; i < chosen.size(); i++) {
        if (i) cout << ' ';
        cout << chosen[i];
    }
    cout << '\n';
}
```

### B. Bounded Knapsack (Binary Splitting) + Value-Indexed + Bitset Subset Sum

```cpp
#include <bits/stdc++.h>
using namespace std;

long long bounded_knapsack(const vector<int>& w, const vector<long long>& v,
                           const vector<int>& cnt, int cap) {
    vector<long long> dp(cap + 1, 0);
    for (size_t i = 0; i < w.size(); i++) {
        int rem = cnt[i];
        for (int k = 1; rem > 0; k <<= 1) {
            int take = min(k, rem);
            long long bw = 1LL * take * w[i];
            long long bv = 1LL * take * v[i];
            if (bw <= cap) {
                for (int c = cap; c >= bw; c--) {
                    dp[c] = max(dp[c], dp[c - bw] + bv);
                }
            }
            rem -= take;
        }
    }
    return dp[cap];
}

int value_indexed_knapsack(const vector<long long>& w, const vector<int>& v, long long cap) {
    int max_v = accumulate(v.begin(), v.end(), 0);
    constexpr long long INF = 4'000'000'000'000'000'000LL;
    vector<long long> dp(max_v + 1, INF);
    dp[0] = 0;
    for (size_t i = 0; i < w.size(); i++) {
        for (int val = max_v; val >= v[i]; val--) {
            dp[val] = min(dp[val], dp[val - v[i]] + w[i]);
        }
    }
    for (int val = max_v; val >= 0; val--) {
        if (dp[val] <= cap) return val;
    }
    return 0;
}

bool subset_sum_bitset(const vector<int>& nums, int target) {
    constexpr int MAXS = 200'005;
    bitset<MAXS> reach;
    reach[0] = 1;
    for (int x : nums) {
        if (x >= 0 && x < MAXS) reach |= (reach << x);
    }
    return target >= 0 && target < MAXS && reach[target];
}

int main() {
    int n, cap;
    if (!(cin >> n >> cap)) return 0;
    vector<int> w(n), cnt(n);
    vector<long long> v(n);
    for (int i = 0; i < n; i++) cin >> w[i] >> v[i] >> cnt[i];
    cout << bounded_knapsack(w, v, cnt, cap) << '\n';
}
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Ascending capacity loop in 0/1 Knapsack | Item reused arbitrarily many times | Use `for (int c = cap; c >= w[i]; c--)` for 0/1 |
| Using `LLONG_MIN` without checking reachability | `LLONG_MIN + v` or `LLONG_MAX + w` causes signed overflow UB | Use `±4e18` sentinels and skip unreachable states explicitly |
| Overflow in `take * w[i]` during binary splitting | `int` multiplication overflows when `take` and `w[i]` are large | Compute `1LL * take * w[i]` and skip if `bw > cap` |
| Counting combinations vs. permutations in coin change | Swapping loop order switches unordered subsets to ordered sequences | Outer loop = items for combinations; outer loop = sum for permutations |
| `bitset` size fixed at compile time | Runtime `target` cannot parameterize `bitset<S>` directly | Pick a safe constant `MAXS` or template-dispatch over powers of 2 |

| Variant | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| 0/1 Knapsack | $O(NW)$ | $O(W)$ | $N \le 10^3,\; W \le 10^5$ |
| Unbounded Knapsack | $O(NW)$ | $O(W)$ | $N \le 10^3,\; W \le 10^5$ |
| Bounded Knapsack (Binary Splitting) | $O(NW \log C)$ | $O(W)$ | $N \le 200,\; W \le 10^4,\; C \le 10^5$ |
| Value-Indexed Knapsack | $O(N \sum v_i)$ | $O(\sum v_i)$ | $N \le 100,\; W \le 10^9,\; \sum v_i \le 10^5$ |
| `std::bitset` Subset Sum | $O(NS / 64)$ | $O(S / 64)$ | $N \le 10^4,\; S \le 2 \times 10^5$ |
