# DP Optimizations: Monotone Queue, CHT, Li Chao, D&C, and Knuth

When your DP state space is already minimal, yet computing each transition scans $O(N)$ previous states, your solution stalls at $O(N^2)$ or $O(N^3)$. Four classic optimizations exploit algebraic or convexity structure in the cost function to eliminate a full factor of $N$.

---

## 1. Master Selection Framework

| Optimization | Recurrence Shape | Required Condition | Naive $\to$ Optimized |
|---|---|---|---|
| **Monotone Queue** | $dp[i] = \min_{L(i) \le j \le R(i)} f(j) + g(i)$ | Monotone window $[L(i), R(i)]$; separable $f(j) + g(i)$ | $O(N^2) \to O(N)$ |
| **Convex Hull Trick (CHT)** | $dp[i] = \min_{j < i} (m_j x_i + c_j) + g(i)$ | Monotone slopes $m_j$ (deque if $x_i$ monotone; binary search otherwise) | $O(N^2) \to O(N)$ or $O(N \log N)$ |
| **Li Chao Tree** | $dp[i] = \min_{j < i} (m_j x_i + c_j) + g(i)$ | **Arbitrary** slopes and **arbitrary** query order on $[X_{\min}, X_{\max}]$ | $O(N^2) \to O(N \log X)$ |
| **Divide & Conquer DP** | $dp[g][i] = \min_{j < i} (dp[g-1][j] + C(j, i))$ | Monotonicity $\text{opt}(g, i) \le \text{opt}(g, i+1)$ (Quadrangle Inequality) | $O(K N^2) \to O(K N \log N)$ |
| **Knuth's Optimization** | $dp[l][r] = C(l, r) + \min_{l \le k < r} (dp[l][k] + dp[k+1][r])$ | Quadrangle Inequality + Monotonicity $\implies \text{opt}(l, r-1) \le \text{opt}(l, r) \le \text{opt}(l+1, r)$ | $O(N^3) \to O(N^2)$ |

---

## 2. Monotone Queue / Sliding-Window DP ($O(N)$)

When $dp[i]$ takes $\min_{j \in [L(i), R(i)]} f(j) + g(i)$ with both $L(i)$ and $R(i)$ non-decreasing:
- Keep a `deque<int>` of candidate indices $j$ sorted in increasing order of index AND increasing order of $f(j)$.
- Pop front while `dq.front() < L(i)`, query `dq.front()` in $O(1)$, and pop back while `f(dq.back()) >= f(i)` before pushing `i`.
- Each index enters and leaves once $\implies O(N)$ total (also upgrades Bounded Knapsack from $O(NW \log C)$ to $O(NW)$ by running a monotone queue on each residue class $c \bmod w_i$).

---

## 3. Convex Hull Trick (CHT) & Li Chao Tree

### A. Deque CHT ($O(N)$) with `__int128` Exact Cross-Product
For partitioning sizes $s_1 \dots s_N$ with group cost $(p_i - p_j)^2 + C$ ($p_i = \sum_{t=1}^i s_t$):
$$dp[i] = (p_i^2 + C) + \min_{0 \le j < i} \big(\underbrace{(-2 p_j)}_{m_j} \cdot \underbrace{p_i}_{x_i} + \underbrace{dp[j] + p_j^2}_{c_j}\big)$$
For decreasing slopes $m_a > m_b > m_c$, line $b$ is never strictly optimal iff $x(a, c) \le x(a, b)$:
$$(c_c - c_a)(m_a - m_b) \le (c_b - c_a)(m_a - m_c)$$
Casting the products to `__int128` avoids both floating-point precision loss and 64-bit overflow when slopes reach $10^9$ and intercepts reach $10^{18}$.

### B. Li Chao Tree ($O(N \log X)$)
When slopes and queries arrive in arbitrary order, store one line per segment tree node $[L, R]$ with midpoint $M = L + (R - L) / 2$:
- On `add_line(new_line)`: if `new_line(M) < node_line(M)`, swap them so `node_line` always wins at $M$.
- Two lines cross at most once, so the losing line can beat `node_line` on at most one half (`[L, M]` or `[M + 1, R]`). Recurse into whichever endpoint (`L` or `R`) the losing line wins!
- On `query(x)`: take the minimum of `node_line(x)` along the root-to-leaf path in $O(\log X)$.

---

## 4. Divide & Conquer DP ($O(KN \log N)$) & Knuth's Optimization ($O(N^2)$)

- **Quadrangle Inequality (QI):** $C(a, c) + C(b, d) \le C(a, d) + C(b, c)$ for all $a \le b \le c \le d$.
- **Divide & Conquer DP:** QI implies $\text{opt}(g, i) \le \text{opt}(g, i + 1)$. Compute `mid = (l + r) / 2` over $j \in [\text{optL}, \min(\text{optR}, \text{mid} - 1)]$ to find `best_j`, then recurse on `(l, mid - 1, optL, best_j)` and `(mid + 1, r, best_j, optR)`. Across each of the $O(\log N)$ levels, sibling search ranges partition $[0, N]$, so each layer takes $O(N \log N)$.
- **Knuth's Optimization:** In interval DP $dp[l][r] = C(l, r) + \min_{l \le k < r} (dp[l][k] + dp[k+1][r])$, QI plus Monotonicity ($C(b, c) \le C(a, d)$) implies $\text{opt}[l][r - 1] \le \text{opt}[l][r] \le \text{opt}[l + 1][r]$. For each fixed length $L$, the search widths telescope to $\le 2N$, cutting $O(N^3)$ down to $O(N^2)$!

---

## 5. Worked Dry Runs

### Dry Run A: Monotone Deque CHT on `s = {1, 2, 3, 4}, C = 5`

| Step $i$ | $p_i$ | Winning Line at $p_i$ | $dp[i]$ | Inserted Line $(-2 p_i, dp[i] + p_i^2)$ | Deque Hull |
|---|---|---|---|---|---|
| $1$ | $1$ | $(0, 0) \to 0$ | $0 + 1 + 5 = 6$ | $(-2, 7)$ | `{(0,0), (-2,7)}` |
| $2$ | $3$ | $(0, 0) \to 0$ (beats `(-2,7) -> 1`) | $0 + 9 + 5 = 14$ | $(-6, 23)$ | `{(0,0), (-2,7), (-6,23)}` |
| $3$ | $6$ | $(-6, 23) \to -13$ (pops front two) | $-13 + 36 + 5 = 28$ | $(-12, 64)$ | `{(-6,23), (-12,64)}` |
| $4$ | $10$ | $(-12, 64) \to -56$ (pops `(-6,23)`) | $-56 + 100 + 5 = 49$ | $(-20, 149)$ | `{(-12,64), (-20,149)}` |

Optimal partition is `{1, 2}` + `{3}` + `{4}` with cost $(3^2 + 5) + (3^2 + 5) + (4^2 + 5) = 14 + 14 + 21 = 49$.

### Dry Run B: Knuth Split Narrowing on `stones = {4, 2, 5, 1}`

| Length | $[l, r]$ | Search Window $[\text{opt}[l][r-1],\; \text{opt}[l+1][r]]$ | `opt[l][r]` | `dp[l][r]` |
|---|---|---|---|---|
| $2$ | $[0,1],[1,2],[2,3]$ | $[0,0],[1,1],[2,2]$ | $0, 1, 2$ | $6, 7, 6$ |
| $3$ | $[0, 2]$ | $[0, 1]$ | $1$ | $17$ |
| $3$ | $[1, 3]$ | $[1, 2]$ | $1$ | $14$ |
| $4$ | $[0, 3]$ | $[1, 1]$ (1 check!) | $1$ | $24$ |

---

## 6. Clean C++20 Implementations

### A. Monotone Deque CHT & Dynamic Li Chao Tree

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr long long INF = 4'000'000'000'000'000'000LL;

struct Line {
    long long m, c;
    long long eval(long long x) const { return m * x + c; }
};

bool useless(const Line& a, const Line& b, const Line& c) {
    // Strictly decreasing slopes: a.m > b.m > c.m
    return (__int128)(c.c - a.c) * (a.m - b.m)
        <= (__int128)(b.c - a.c) * (a.m - c.m);
}

struct LiChaoTree {
    struct Node {
        Line line{0, INF};
        int l = -1, r = -1;
    };
    long long lo, hi;
    vector<Node> tr;

    LiChaoTree(long long lo, long long hi) : lo(lo), hi(hi) { tr.push_back(Node{}); }

    void add_line(Line nl) {
        int node = 0;
        long long l = lo, r = hi;
        while (true) {
            long long mid = l + (r - l) / 2;
            if (nl.eval(mid) < tr[node].line.eval(mid)) swap(tr[node].line, nl);
            if (l == r) break;
            if (nl.eval(l) < tr[node].line.eval(l)) {
                if (tr[node].l == -1) { tr[node].l = int(tr.size()); tr.push_back(Node{}); }
                node = tr[node].l;
                r = mid;
            } else if (nl.eval(r) < tr[node].line.eval(r)) {
                if (tr[node].r == -1) { tr[node].r = int(tr.size()); tr.push_back(Node{}); }
                node = tr[node].r;
                l = mid + 1;
            } else {
                break;
            }
        }
    }

    long long query(long long x) const {
        int node = 0;
        long long l = lo, r = hi, ans = INF;
        while (node != -1) {
            ans = min(ans, tr[node].line.eval(x));
            if (l == r) break;
            long long mid = l + (r - l) / 2;
            if (x <= mid) { node = tr[node].l; r = mid; }
            else { node = tr[node].r; l = mid + 1; }
        }
        return ans;
    }
};

int main() {
    int n;
    long long fixed_cost;
    if (!(cin >> n >> fixed_cost)) return 0;
    deque<Line> hull = {{0, 0}};
    long long p = 0, dp = 0;
    for (int i = 0; i < n; i++) {
        long long s;
        cin >> s;
        p += s;
        while (hull.size() >= 2 && hull[1].eval(p) <= hull[0].eval(p)) hull.pop_front();
        dp = hull[0].eval(p) + p * p + fixed_cost;
        Line line{-2 * p, dp + p * p};
        if (hull.back().m == line.m) {
            if (hull.back().c <= line.c) continue;
            hull.pop_back();
        }
        while (hull.size() >= 2 && useless(hull[hull.size() - 2], hull.back(), line)) {
            hull.pop_back();
        }
        hull.push_back(line);
    }
    cout << dp << '\n';
}
```

### B. Divide & Conquer DP + Knuth's Optimization

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr long long INF = 4'000'000'000'000'000'000LL;

template <class CostFn>
long long divide_and_conquer_dp(int n, int k_groups, CostFn cost) {
    vector<long long> prev(n + 1, INF), curr(n + 1, INF);
    prev[0] = 0;
    auto solve = [&](auto&& self, int l, int r, int opt_l, int opt_r) -> void {
        if (l > r) return;
        int mid = (l + r) / 2;
        long long best = INF;
        int best_j = opt_l;
        int hi = min(opt_r, mid - 1);
        for (int j = opt_l; j <= hi; j++) {
            if (prev[j] == INF) continue;
            long long cand = prev[j] + cost(j, mid);
            if (cand < best) { best = cand; best_j = j; }
        }
        curr[mid] = best;
        self(self, l, mid - 1, opt_l, best_j);
        self(self, mid + 1, r, best_j, opt_r);
    };
    for (int g = 1; g <= k_groups; g++) {
        fill(curr.begin(), curr.end(), INF);
        solve(solve, 1, n, 0, n - 1);
        prev.swap(curr);
    }
    return prev[n];
}

long long knuth_stone_merge(const vector<long long>& stones) {
    int n = int(stones.size());
    vector<long long> pref(n + 1, 0);
    for (int i = 0; i < n; i++) pref[i + 1] = pref[i] + stones[i];
    vector<vector<long long>> dp(n, vector<long long>(n, 0));
    vector<vector<int>> opt(n, vector<int>(n, 0));
    for (int i = 0; i < n; i++) opt[i][i] = i;

    for (int len = 2; len <= n; len++) {
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            long long seg = pref[r + 1] - pref[l];
            int lo_k = opt[l][r - 1];
            int hi_k = min(r - 1, opt[l + 1][r]);
            long long best = INF;
            int best_k = lo_k;
            for (int k = lo_k; k <= hi_k; k++) {
                long long cand = dp[l][k] + dp[k + 1][r];
                if (cand < best) { best = cand; best_k = k; }
            }
            dp[l][r] = best + seg;
            opt[l][r] = best_k;
        }
    }
    return dp[0][n - 1];
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> stones(n);
    for (int i = 0; i < n; i++) cin >> stones[i];
    cout << knuth_stone_merge(stones) << '\n';
}
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| 64-bit overflow in CHT cross-product | `(c.c - a.c) * (a.m - b.m)` wraps past $9 \times 10^{18}$ | Cast to `(__int128)` (or `long double` carefully when values exceed $10^{18}$) |
| Duplicate slopes in Deque CHT | `a.m - b.m == 0` breaks `useless` inequality | Compare intercepts when `hull.back().m == line.m` before popping |
| Truncating negative midpoint `(l + r) / 2` in Li Chao Tree | Infinite loop on `l = -1, r = 0` because `(-1 + 0) / 2 == 0 == r` | Always write `long long mid = l + (r - l) / 2;` (rounds toward $-\infty$ when `r >= l`) |
| Missing `opt[i][i] = i` initialization in Knuth | Length-2 intervals search wrong `k` range | Initialize `opt[i][i] = i` for all $i$ |
| Pushing into `tr` while holding a reference `Node& cur = tr[node]` | Vector reallocation invalidates reference `cur` (UB/crash!) | Index `tr[node]` directly after `tr.push_back`, or reserve `tr` upfront |

| Optimization | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| Monotone Queue DP | $O(N)$ | $O(N)$ | $N \le 10^6$ |
| Deque CHT | $O(N)$ | $O(N)$ | $N \le 5 \times 10^5$ |
| Li Chao Tree | $O(N \log X)$ | $O(N \log X)$ | $N \le 2 \times 10^5,\; |X| \le 10^9$ |
| Divide & Conquer DP | $O(K N \log N)$ | $O(N)$ | $K \le 500,\; N \le 10^4$ |
| Knuth's Optimization | $O(N^2)$ | $O(N^2)$ | $N \le 3000$ |
