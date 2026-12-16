# C++ Module 06: Dynamic Programming

Dynamic Programming (DP) turns exponential search over decisions into a shortest-path or path-counting computation on a **Directed Acyclic Graph (DAG)** of states. In C++20, a DP state is an index into a contiguous `vector` or static array, a transition is a tight loop, and base cases are initial entries written before the main sweep. Because C++ compiles inner loops directly to vectorized machine instructions, clean state layout and cache-friendly iteration order routinely decide whether an $O(N^2)$ or $O(NW)$ solution runs in 20 ms or TLEs.

---

## 1. The 6-Part State Design Framework

Every DP algorithm in this chapter is specified using six explicit pieces. Define all six before writing code:

| Component | Question to Answer | Example (0/1 Knapsack) |
|---|---|---|
| **State** | What minimal tuple uniquely summarizes past choices needed by future steps? | `dp[i][w]`: max value using items $1 \dots i$ with total weight $\le w$ |
| **Base Case** | Which boundary states have known exact values? | `dp[0][0] = 0`, others `-INF` (exact weight) or `0` (at-most weight) |
| **Transition** | How does the current state combine strictly smaller states? | `dp[i][w] = max(dp[i-1][w], dp[i-1][w - w_i] + v_i)` |
| **Evaluation Order** | Which loop ordering respects the DAG topology? | Increasing $i$, then decreasing $w$ in the 1D space-compressed form |
| **Answer** | Which state (or reduction over states) gives the required output? | `*max_element(dp.begin(), dp.end())` |
| **Reconstruction** | How do we recover the optimal decisions rather than just the numeric value? | Store `parent` / `take` bits and walk backward from the winning state |

If any state depends on itself through a cycle of transitions, plain DP does not apply (reach for Dijkstra on a state graph, 0-1 BFS, or linear systems instead).

---

## 2. Pull DP vs. Push DP

Transitions along DAG edges $u \to v$ can be written in two dual ways:

- **Pull DP (Backward):** For each target state $v$, iterate over all predecessors $u$ and update `dp[v]`.
  - Clean for Knapsack, Grid DP, LIS, LCS, and Interval DP.
  - Minimizes memory writes: `dp[v]` stays in a CPU register while reading predecessors.
- **Push DP (Forward):** For each source state $u$, skip if `dp[u]` is unreachable, then relax every successor `dp[v]`.
  - Clean for Bitmask DP, Digit DP, Automaton DP, and expectation/probability transitions.
  - Naturally avoids invalid state arithmetic when many states are unreachable.

---

## 3. Top-Down Memoization vs. Bottom-Up Tabulation in C++20

| Criterion | Top-Down (Recursive Memoization) | Bottom-Up (Iterative Tabulation) |
|---|---|---|
| **Topological Order** | Automatic via recursion | Explicit loop nesting required |
| **Constant Factor** | Function-call overhead and branchy cache access | Sequential array sweeps; auto-vectorizable |
| **Stack Overflow Risk** | Deep chains ($N = 2 \times 10^5$) can overflow OS stack | Zero recursion stack risk |
| **Rolling Memory** | Cannot drop old layers | Trivial $O(W)$ rolling arrays and `swap(dp, ndp)` |
| **Best Use Cases** | Digit DP (depth $\le 20$), game theory, sparse DAGs | Knapsack, Grid, LIS/LCS, Interval, Bitmask, Optimizations |

**C++20 Memory Layout Tip:** A flat 1D vector `vector<long long> dp(rows * cols)` indexed as `dp[r * cols + c]` is significantly faster and uses less memory than `vector<vector<long long>>`, because every row sits contiguously in cache with zero per-row heap allocations.

---

## 4. Recognizing the DP Pattern from Constraints

| Constraint Signal | Target Complexity | DP Family & Lesson |
|---|---|---|
| $N \le 1000,\; W \le 10^5$ | $O(NW)$ or $O(NW / 64)$ | Knapsack, Binary Splitting, `bitset` Subset Sum |
| $N \le 100,\; W \le 10^9,\; \sum v_i \le 10^5$ | $O(N \sum v_i)$ | Value-Indexed Knapsack |
| $H \times W \le 10^6$ grid | $O(HW)$ time, $O(W)$ space | Grid and Paths DP |
| $N \le 2 \times 10^5$ sequence | $O(N \log N)$ | Patience Sorting LIS, LCS-to-LIS Reduction |
| $N \le 500$ subarray/merge | $O(N^3)$ | Interval and Range DP |
| $N \le 2 \times 10^5$ tree | $O(N)$ or $O(N^2)$ amortized | Tree DP and Rerooting DP |
| $N \le 20$ subset/permutation | $O(N^2 2^N)$, $O(3^N)$, $O(B 2^B)$ | Bitmask DP and SOS DP |
| $L, R \le 10^{18}$ digit property | $O(\log_{10} R \cdot S \cdot 10)$ | Digit DP |
| $K \le 10^{18}$ linear recurrence / walks | $O(M^3 \log K)$ | Matrix Exponentiation |
| $N \le 2 \times 10^5$ with $O(N^2)$ naive DP | $O(N)$ or $O(N \log N)$ | Monotone Queue, CHT, Li Chao, D&C, Knuth |

---

## 5. Worked Dry Run: 0/1 Knapsack with Reconstruction

Given $N = 3$ items with $(w_i, v_i) \in \{(2, 3), (3, 4), (4, 5)\}$ and capacity $W = 5$:

| After Item $i$ | $w = 0$ | $w = 1$ | $w = 2$ | $w = 3$ | $w = 4$ | $w = 5$ |
|---|---|---|---|---|---|---|
| $i = 0$ (none) | $0$ | $0$ | $0$ | $0$ | $0$ | $0$ |
| $i = 1$ $(2, 3)$ | $0$ | $0$ | $3$ | $3$ | $3$ | $3$ |
| $i = 2$ $(3, 4)$ | $0$ | $0$ | $3$ | $4$ | $4$ | $7$ |
| $i = 3$ $(4, 5)$ | $0$ | $0$ | $3$ | $4$ | $5$ | $7$ |

**Backtracking from $(i=3, w=5)$:**
1. `take[3][5]` is `0` $\implies$ skip item 3, stay at $w = 5$.
2. `take[2][5]` is `1` $\implies$ pick item 2 ($w_2 = 3$), move to $w = 2$.
3. `take[1][2]` is `1` $\implies$ pick item 1 ($w_1 = 2$), move to $w = 0$.
4. Total value is $7$, chosen 1-based items are $\{1, 2\}$.

---

## 6. Reference Template: 0/1 Knapsack with Reconstruction (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, cap;
    if (!(cin >> n >> cap)) return 0;
    vector<int> w(n + 1);
    vector<long long> v(n + 1);
    for (int i = 1; i <= n; i++) cin >> w[i] >> v[i];

    // Keep 1D rolling DP + compact 1-byte choice table for reconstruction
    vector<long long> dp(cap + 1, 0);
    vector<vector<uint8_t>> take(n + 1, vector<uint8_t>(cap + 1, 0));

    for (int i = 1; i <= n; i++) {
        for (int c = cap; c >= w[i]; c--) {
            long long cand = dp[c - w[i]] + v[i];
            if (cand > dp[c]) {
                dp[c] = cand;
                take[i][c] = 1;
            }
        }
    }

    vector<int> chosen;
    int c = cap;
    for (int i = n; i >= 1; i--) {
        if (take[i][c]) {
            chosen.push_back(i);
            c -= w[i];
        }
    }
    reverse(chosen.begin(), chosen.end());

    cout << dp[cap] << '\n';
    for (size_t i = 0; i < chosen.size(); i++) {
        if (i) cout << ' ';
        cout << chosen[i];
    }
    cout << '\n';
}
```

---

## 7. Common Pitfalls & Master Complexity Table

| Pitfall | Why It Breaks | Prevention |
|---|---|---|
| Using `INT_MAX` / `LLONG_MAX` directly in additions | `INF + cost` wraps to a huge negative number (UB in signed `long long`) | Use `constexpr long long INF = 4e18;` (safe up to addition of two `1e18` values) |
| `int` overflow in products or DP sums | `a * b % MOD` overflows 32-bit `int` when $a, b \approx 10^9$ | Cast to `1LL * a * b % MOD` or use `long long` throughout |
| Wrong 1D loop direction in Knapsack | Ascending loop reuses the current item | Descending (`c = cap; c >= w; c--`) for 0/1; ascending for unbounded |
| Stack overflow on recursive Tree DP | A path tree of $2 \times 10^5$ nodes exceeds default stack size on Windows/some judges | Use iterative BFS/DFS order array and sweep it in reverse |
| Uninitialized `-INF` vs `0` | Exact-capacity problems accept invalid transitions from `0` | Set unreachable entries to `-INF` and guard `if (dp[prev] == -INF) continue;` |

| Lesson | Primary Technique | Standard Time | Standard Space |
|---|---|---|---|
| Knapsack & Subsets | 0/1, Unbounded, Binary Splitting, Value-Indexed, `bitset` | $O(NW)$, $O(NW \log C)$, $O(NW/64)$ | $O(W)$ or $O(\sum v_i)$ |
| Grid & Paths DP | Topological sweep, rolling row, multi-agent | $O(HW)$ or $O(N^3)$ | $O(W)$ or $O(N^2)$ |
| LIS & LCS | Patience sorting, LCS-to-LIS, Levenshtein | $O(N \log N)$ / $O(NM)$ | $O(N)$ / $O(M)$ |
| Interval & Range DP | Length-first splits, circular doubling | $O(N^3)$ | $O(N^2)$ |
| Tree DP | Post-order subtree DP, tree knapsack, rerooting | $O(N)$ / $O(N^2)$ | $O(N)$ / $O(N^2)$ |
| Bitmask DP | Held-Karp TSP, $O(3^N)$ submasks, SOS DP | $O(N^2 2^N)$, $O(3^N)$, $O(B 2^B)$ | $O(N 2^N)$ / $O(2^B)$ |
| Digit DP | Tight/started automaton, cross-query memoization | $O(D \cdot S \cdot 10)$ | $O(D \cdot S)$ |
| Matrix Exponentiation | Binary matrix power, min-plus tropical power | $O(M^3 \log K)$ | $O(M^2)$ |
| DP Optimizations | Monotone Queue, CHT, Li Chao, D&C, Knuth | $O(N)$, $O(N \log N)$, $O(KN \log N)$, $O(N^2)$ | $O(N)$ / $O(N^2)$ |
