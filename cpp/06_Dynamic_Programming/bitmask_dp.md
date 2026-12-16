# Bitmask DP, Submask Enumeration, and SOS DP

When $N \le 20$, subsets of $\{0, 1, \dots, N - 1\}$ are represented by integers `mask` $\in [0, 2^N - 1]$ where bit $i$ indicates membership of element $i$. Bitmask DP replaces $O(N!)$ brute force with $O(N^2 2^N)$ Held-Karp TSP or $O(3^N)$ submask partitioning, while **Sum Over Subsets (SOS) DP** reduces subset aggregation from $O(3^B)$ to $O(B \cdot 2^B)$.

---

## 1. State Design Framework: Held-Karp TSP, Submask DP, and SOS DP

| Component | Held-Karp TSP ($O(N^2 2^N)$) | Submask Partition DP ($O(3^N)$) | SOS DP ($O(B \cdot 2^B)$) |
|---|---|---|---|
| **State** | `dp[mask][u]`: min cost visiting `mask` starting at $0$, ending at $u$ | `dp[mask]`: min cost to partition `mask` into valid blocks | `dp[b][mask]`: sum of $A[\text{sub}]$ for $\text{sub} \subseteq \text{mask}$ matching on bits $\ge b$ |
| **Base Case** | `dp[1][0] = 0`, all others `INF` | `dp[0] = 0`, all others `INF` | `dp[0][mask] = A[mask]` |
| **Transition** | Push to $v \notin \text{mask}$: `dp[mask \| (1 << v)][v] = min(..., dp[mask][u] + w[u][v])` | Pull over non-empty `sub` $\subseteq$ `mask`: `dp[mask] = min(dp[mask ^ sub] + cost[sub])` | If `(mask >> b) & 1`: `dp[mask] += dp[mask ^ (1 << b)]` |
| **Evaluation Order** | Increasing `mask` ($1, 3, 5, \dots, 2^N - 1$) | Increasing `mask` ($1 \dots 2^N - 1$) | **Outer** $b = 0 \dots B - 1$, **inner** `mask` $= 0 \dots 2^B - 1$ |
| **Answer** | $\min_{u} (\text{dp}[2^N - 1][u] + w[u][0])$ | `dp[2^N - 1]` | `dp[mask]` $= \sum_{\text{sub} \subseteq \text{mask}} A[\text{sub}]$ |
| **Reconstruction** | Store `parent[mask][u]` and backtrack from best last city | Store `best_sub[mask]` and peel `mask ^= best_sub[mask]` | Transform table |

---

## 2. Held-Karp TSP & Low-Bit Iteration in C++20

Fixing the starting city at $0$ halves the number of masks (only odd masks with bit $0$ set are reachable). To iterate only over unvisited vertices $v \notin \text{mask}$ without branchy checks, use C++20 `<bit>` (`std::countr_zero` / `__builtin_ctz`):

```cpp
for (int rem = ((1 << n) - 1) ^ mask; rem; rem &= rem - 1) {
    int v = countr_zero(unsigned(rem));
    // transition to v
}
```

Storing `dp` as a flat array `dp[mask * n + u]` improves cache locality dramatically for $N = 20$.

---

## 3. Submask Enumeration: Proof of $O(3^N)$

Iterating over all non-empty submasks of `mask`:

```cpp
for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
    // sub is a non-empty subset of mask
}
```

**Why does `sub = (sub - 1) & mask` work?** Subtracting `1` flips the lowest set bit of `sub` to `0` and all lower bits to `1`; AND-ing with `mask` strips bits outside `mask`, yielding the exact next smaller submask in descending lexicographical order.

**Proof of $O(3^N)$ Total Steps:**
For every pair $(\text{mask}, \text{sub})$ with $\text{sub} \subseteq \text{mask}$, each bit $i \in \{0, \dots, N - 1\}$ independently chooses one of **3 states**: `(0, 0)`, `(1, 0)`, or `(1, 1)`. Equivalently, by the Binomial Theorem:
$$\sum_{\text{mask}=0}^{2^N - 1} 2^{\text{popcount}(\text{mask})} = \sum_{k=0}^{N} \binom{N}{k} 2^k = (1 + 2)^N = 3^N$$

In C++, $N = 16$ ($3^{16} \approx 4.3 \times 10^7$) easily runs well under 0.5 s, whereas $N = 20$ ($3^{20} \approx 3.49 \times 10^9$) requires SOS DP.

---

## 4. Sum Over Subsets (SOS) DP ($O(B \cdot 2^B)$)

Given `A[0 .. (1 << B) - 1]`, compute $F[\text{mask}] = \sum_{\text{sub} \subseteq \text{mask}} A[\text{sub}]$ for all `mask`.

Treat `mask` as a $B$-dimensional binary coordinate and run prefix sums along **one bit dimension $b$ at a time**:
- $dp[b][\text{mask}]$ = sum of $A[\text{sub}]$ over $\text{sub} \subseteq \text{mask}$ differing from `mask` only on bits $0 \dots b - 1$.
- At step $b$, every `mask` with bit $b = 1$ pulls from `mask ^ (1 << b)` (which has bit $b = 0$ and is untouched during step $b$), so a single 1D array suffices:
```cpp
for (int b = 0; b < B; b++)
    for (int mask = 0; mask < (1 << B); mask++)
        if (mask & (1 << b)) dp[mask] += dp[mask ^ (1 << b)];
```

- **Sum Over Supersets:** `if (mask & (1 << b)) dp[mask ^ (1 << b)] += dp[mask];`
- **Inverse SOS (Subset Möbius Inversion):** Replace `+=` with `-=`.

---

## 5. Worked Dry Runs

### Dry Run A: Held-Karp TSP on 3 Cities
Weights: $w(0,1) = w(1,0) = 2$, $w(0,2) = w(2,0) = 9$, $w(1,2) = w(2,1) = 3$.

| `mask` (bin) | Visited | `dp[mask][0]` | `dp[mask][1]` | `dp[mask][2]` |
|---|---|---|---|---|
| `001` ($1$) | $\{0\}$ | $0$ | $\infty$ | $\infty$ |
| `011` ($3$) | $\{0,1\}$ | $\infty$ | $2$ | $\infty$ |
| `101` ($5$) | $\{0,2\}$ | $\infty$ | $\infty$ | $9$ |
| `111` ($7$) | $\{0,1,2\}$ | $\infty$ | $9 + 3 = 12$ | $2 + 3 = 5$ |

Closing back to $0$: $\min(12 + 2,\; 5 + 9) = 14$ along $0 \to 1 \to 2 \to 0$.

### Dry Run B: SOS DP on $B = 3$ (`A = {1, 2, 3, 4, 5, 6, 7, 8}`)

| Pass | `000` | `001` | `010` | `011` | `100` | `101` | `110` | `111` |
|---|---|---|---|---|---|---|---|---|
| Initial | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ | $8$ |
| After $b=0$ | $1$ | $3$ | $3$ | $7$ | $5$ | $11$ | $7$ | $15$ |
| After $b=1$ | $1$ | $3$ | $4$ | $10$ | $5$ | $11$ | $12$ | $26$ |
| After $b=2$ | $1$ | $3$ | $4$ | $10$ | $6$ | $14$ | $16$ | $36$ |

Check `F[110]` ($6$): subsets are `{000, 010, 100, 110}` $\implies 1 + 3 + 5 + 7 = 16$.

---

## 6. Clean C++20 Implementations

### A. Held-Karp TSP with Full Tour Reconstruction

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<long long>> dist(n, vector<long long>(n));
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            cin >> dist[i][j];

    if (n == 1) {
        cout << 0 << "\n0\n";
        return 0;
    }

    constexpr long long INF = 4'000'000'000'000'000'000LL;
    int full = 1 << n;
    vector<long long> dp(full * n, INF);
    vector<int> parent(full * n, -1);
    dp[1 * n + 0] = 0;

    for (int mask = 1; mask < full; mask += 2) {
        int unvisited = (full - 1) ^ mask;
        for (int u = 0; u < n; u++) {
            long long cur = dp[mask * n + u];
            if (cur == INF) continue;
            for (int rem = unvisited; rem; rem &= rem - 1) {
                int v = countr_zero(unsigned(rem));
                int nmask = mask | (1 << v);
                long long cand = cur + dist[u][v];
                if (cand < dp[nmask * n + v]) {
                    dp[nmask * n + v] = cand;
                    parent[nmask * n + v] = u;
                }
            }
        }
    }

    long long best = INF;
    int last = -1;
    for (int u = 1; u < n; u++) {
        long long cand = dp[(full - 1) * n + u] + dist[u][0];
        if (cand < best) {
            best = cand;
            last = u;
        }
    }

    vector<int> tour = {0};
    int mask = full - 1, cur = last;
    while (cur != -1) {
        tour.push_back(cur);
        int prev = parent[mask * n + cur];
        mask ^= (1 << cur);
        cur = prev;
    }
    reverse(tour.begin(), tour.end());

    cout << best << '\n';
    for (size_t i = 0; i < tour.size(); i++) {
        if (i) cout << ' ';
        cout << tour[i];
    }
    cout << '\n';
}
```

### B. $O(3^N)$ Submask Partition DP & $O(B \cdot 2^B)$ SOS DP

```cpp
#include <bits/stdc++.h>
using namespace std;

long long min_partition_submask(int n, const vector<long long>& block_cost) {
    constexpr long long INF = 4'000'000'000'000'000'000LL;
    int full = 1 << n;
    vector<long long> dp(full, INF);
    dp[0] = 0;
    for (int mask = 1; mask < full; mask++) {
        long long best = block_cost[mask];
        for (int sub = (mask - 1) & mask; sub > 0; sub = (sub - 1) & mask) {
            best = min(best, dp[mask ^ sub] + block_cost[sub]);
        }
        dp[mask] = best;
    }
    return dp[full - 1];
}

vector<long long> sos_subset_sums(vector<long long> dp, int bits) {
    int size = 1 << bits;
    for (int b = 0; b < bits; b++) {
        for (int mask = 0; mask < size; mask++) {
            if (mask & (1 << b)) dp[mask] += dp[mask ^ (1 << b)];
        }
    }
    return dp;
}

vector<long long> sos_superset_sums(vector<long long> dp, int bits) {
    int size = 1 << bits;
    for (int b = 0; b < bits; b++) {
        for (int mask = 0; mask < size; mask++) {
            if (mask & (1 << b)) dp[mask ^ (1 << b)] += dp[mask];
        }
    }
    return dp;
}

int main() {
    int bits;
    if (!(cin >> bits)) return 0;
    int size = 1 << bits;
    vector<long long> a(size);
    for (int i = 0; i < size; i++) cin >> a[i];
    vector<long long> sub_sum = sos_subset_sums(a, bits);
    vector<long long> sup_sum = sos_superset_sums(a, bits);
    for (int i = 0; i < size; i++) {
        cout << sub_sum[i] << ' ' << sup_sum[i] << '\n';
    }
}
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Swapping SOS loop order (`mask` outer, `b` inner) | Double-counts subsets along multiple bit paths | Keep bit `b` strictly as the **outer** loop |
| `1 << n` overflow when $n \ge 31$ | Undefined behavior on signed 32-bit `int` | Use `1LL << n` if $n \ge 31$; bitmask DP rarely exceeds $n = 22$ |
| Bitwise precedence `mask & 1 << i == 0` | Parses as `mask & ((1 << i) == 0)` | Always write `!(mask & (1 << i))` or `(mask & (1 << i)) == 0` |
| Infinite loop on `sub = 0` in submask enumeration | `(0 - 1) & mask` wraps back to `mask` | Terminate with `sub > 0` and handle `0` outside the loop |
| Forgetting to check `dp[mask][u] == INF` | Adds to `INF` or wastes cycles on unreachable states | Always skip unreachable entries in Push DP |

| Technique | Time Complexity | Space Complexity | Practical Limit |
|---|---|---|---|
| 1D Bitmask DP | $O(N \cdot 2^N)$ | $O(2^N)$ | $N \le 22$ |
| Held-Karp TSP | $O(N^2 \cdot 2^N)$ | $O(N \cdot 2^N)$ | $N \le 20$ |
| Submask Partition DP | $O(3^N)$ | $O(2^N)$ | $N \le 16$ |
| SOS DP / Möbius Inversion | $O(B \cdot 2^B)$ | $O(2^B)$ | $B \le 22$ |
