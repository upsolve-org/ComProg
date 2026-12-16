# DP Optimizations: Monotone Queue, CHT, Li Chao, D&C, and Knuth

Sometimes your DP state space is already optimal ($O(N)$ or $O(KN)$ or $O(N^2)$), yet computing each transition scans $O(N)$ candidates, producing an $O(N^2)$ or $O(N^3)$ TLE. The four workhorse optimizations of NOI / IOI competitive programming exploit structural properties of the transition cost to remove an entire factor of $N$.

---

## 1. Master Selection Framework

| Optimization | Recurrence Shape | Required Structural Condition | Naive $\to$ Optimized |
|---|---|---|---|
| **Monotone Queue** | $dp[i] = \min_{L(i) \le j \le R(i)} f(j) + g(i)$ | $L(i), R(i)$ non-decreasing; cost separates into $f(j) + g(i)$ | $O(N^2) \to O(N)$ |
| **Convex Hull Trick (CHT)** | $dp[i] = \min_{j < i} (m_j x_i + c_j) + g(i)$ | Slopes $m_j$ monotone (deque if $x_i$ also monotone; binary search otherwise) | $O(N^2) \to O(N)$ or $O(N \log N)$ |
| **Li Chao Tree** | $dp[i] = \min_{j < i} (m_j x_i + c_j) + g(i)$ | **None!** Arbitrary slopes $m_j$ and arbitrary query order $x_i \in [X_{\min}, X_{\max}]$ | $O(N^2) \to O(N \log X)$ |
| **Divide & Conquer DP** | $dp[g][i] = \min_{j < i} (dp[g-1][j] + C(j, i))$ | Monotonicity $\text{opt}(g, i) \le \text{opt}(g, i+1)$ (from Quadrangle Inequality) | $O(K N^2) \to O(K N \log N)$ |
| **Knuth's Optimization** | $dp[l][r] = C(l, r) + \min_{l \le k < r} (dp[l][k] + dp[k+1][r])$ | Quadrangle Inequality + Monotonicity $\implies \text{opt}(l, r-1) \le \text{opt}(l, r) \le \text{opt}(l+1, r)$ | $O(N^3) \to O(N^2)$ |

---

## 2. Monotone Queue / Sliding-Window DP ($O(N)$)

When $dp[i]$ pulls the minimum of $f(j)$ over a sliding index window $j \in [L(i), R(i)]$ (for example, jumping at most $D$ steps or **Bounded Knapsack in $O(NW)$** grouped by capacity residue $c \bmod w_i$):

- **State & Invariant:** Maintain a `deque` of indices $j$ with strictly increasing index AND strictly increasing $f(j)$ (for minimum queries).
- **Update:**
  1. Pop from the front while `dq[0] < L(i)` (expired window).
  2. Read `dq[0]` as the minimum in $O(1)$.
  3. Before pushing new candidate $i$, pop from the back while `f(dq[-1]) >= f(i)` (dominated forever).
- Every index enters and leaves the deque at most once $\implies O(N)$ total!

---

## 3. Convex Hull Trick (CHT) & Li Chao Tree

### A. Deque CHT ($O(N)$ for Monotone Slopes & Monotone Queries)
Suppose we partition sizes $s_1, \dots, s_N$ ($s_i > 0$) into groups where group $[j + 1 \dots i]$ costs $(p_i - p_j)^2 + C$ ($p_i = \sum_{t=1}^i s_t$):
$$dp[i] = \min_{0 \le j < i} \big(dp[j] + (p_i - p_j)^2 + C\big) = (p_i^2 + C) + \min_{0 \le j < i} \big(\underbrace{(-2 p_j)}_{m_j} \cdot \underbrace{p_i}_{x_i} + \underbrace{dp[j] + p_j^2}_{c_j}\big)$$
Each $j$ defines a line $y = m_j x + c_j$. Since $p_i$ increases, slopes $m_j = -2 p_j$ strictly **decrease** and queries $x_i = p_i$ strictly **increase**.

For three lines $a, b, c$ with $m_a > m_b > m_c$, line $b$ is redundant (never strictly lowest anywhere) iff the intersection $x(a, c) \le x(a, b)$:
$$\frac{c_c - c_a}{m_a - m_c} \le \frac{c_b - c_a}{m_a - m_b} \iff (c_c - c_a)(m_a - m_b) \le (c_b - c_a)(m_a - m_c)$$
Because both denominators $m_a - m_c > 0$ and $m_a - m_b > 0$ are strictly positive, cross-multiplying is **exact integer arithmetic** with zero floating-point error! (Python arbitrary-precision integers never overflow!)

### B. Li Chao Tree ($O(N \log X)$ for Arbitrary Slopes & Queries)
When neither slopes nor query points are sorted, a **Li Chao Tree** stores a single "dominant" line per segment tree node covering $[L, R]$ with midpoint $M = \lfloor (L + R) / 2 \rfloor$:
- **Insert line `new_line` into node $[L, R]$:**
  - Compare `new_line(M)` vs `cur_line(M)`. If `new_line` is better at $M$, swap them so `cur_line` always wins at $M$.
  - Because two distinct lines intersect at most once, the losing line can beat the winning line on **at most one** side of $M$!
  - If `new_line(L) < cur_line(L)`, recurse left `[L, M]`; else if `new_line(R) < cur_line(R)`, recurse right `[M + 1, R]`.
- **Query at `x`:** Take the minimum of `node_line(x)` along the $O(\log X)$ root-to-leaf path containing `x`!

---

## 4. Divide & Conquer DP ($O(K N \log N)$)

For layered partition DP $dp[g][i] = \min_{0 \le j < i} (dp[g-1][j] + C(j, i))$, define $\text{opt}(g, i)$ as the minimizing $j$.

**Quadrangle Inequality (QI):** For all $a \le b \le c \le d$:
$$C(a, c) + C(b, d) \le C(a, d) + C(b, c)$$
QI implies **decision monotonicity**: $\text{opt}(g, i) \le \text{opt}(g, i + 1)$.

**Algorithm (`compute(l, r, optL, optR)`):**
1. Set `mid = (l + r) // 2`.
2. Scan $j \in [\text{optL}, \min(\text{optR}, \text{mid} - 1)]$ to find exact $dp[g][\text{mid}]$ and its winner `best_j`.
3. Recurse on `(l, mid - 1, optL, best_j)` and `(mid + 1, r, best_j, optR)`.

**Complexity Proof:** The recursion tree has depth $O(\log N)$. At any single depth, the search intervals $[\text{optL}, \text{optR}]$ of sibling nodes are disjoint except at shared boundary points `best_j`, so total candidate evaluations per level is $O(N)$ $\implies O(N \log N)$ per layer, $O(KN \log N)$ total!

---

## 5. Knuth's Optimization ($O(N^2)$ Interval DP)

For interval DP $dp[l][r] = C(l, r) + \min_{l \le k < r} (dp[l][k] + dp[k + 1][r])$ (such as Optimal BST or Stone Merging):
If $C$ satisfies both the **Quadrangle Inequality** and **Monotonicity** ($C(b, c) \le C(a, d)$ for $a \le b \le c \le d$), then Knuth's Theorem guarantees:
$$\text{opt}[l][r - 1] \le \text{opt}[l][r] \le \text{opt}[l + 1][r]$$

**Proof of $O(N^2)$ Runtime:**
For a fixed interval length $L = r - l + 1$, the number of $k$ values tested across all $l = 0, 1, \dots, N - L$ is a **telescoping sum**:
$$\sum_{l=0}^{N - L} \big(\text{opt}[l + 1][l + L - 1] - \text{opt}[l][l + L - 2] + 1\big) \le (N - 1) - 0 + (N - L + 1) \le 2N$$
Summing over $L = 2 \dots N$ gives $O(N^2)$ total work!

**Contest Sanity Check:** Before proving QI under time pressure, implement the naive $O(N^2)$ / $O(N^3)$ DP on random small inputs and print `opt` — if `opt` never decreases across rows/columns, D&C or Knuth almost certainly holds.

---

## 6. Worked Dry Runs

### Dry Run A: Monotone Deque CHT on `s = [1, 2, 3, 4], C = 5`
Prefix sums $p = [0, 1, 3, 6, 10]$. Initial hull: `[(m=0, c=0)]`.

| Step $i$ | $p_i$ | Best Line at $p_i$ | $dp[i] = \text{line}(p_i) + p_i^2 + 5$ | Inserted Line $(-2 p_i, dp[i] + p_i^2)$ | Hull After Step |
|---|---|---|---|---|---|
| $1$ | $1$ | $(0, 0) \to 0$ | $0 + 1 + 5 = 6$ | $(-2, 7)$ | `[(0, 0), (-2, 7)]` |
| $2$ | $3$ | $(0, 0) \to 0$ (beats `(-2, 7) -> 1`) | $0 + 9 + 5 = 14$ | $(-6, 23)$ | `[(0, 0), (-2, 7), (-6, 23)]` |
| $3$ | $6$ | $(-6, 23) \to -13$ (pops front two) | $-13 + 36 + 5 = 28$ | $(-12, 64)$ | `[(-6, 23), (-12, 64)]` |
| $4$ | $10$ | $(-12, 64) \to -56$ (pops `(-6, 23)`) | $-56 + 100 + 5 = 49$ | $(-20, 149)$ | `[(-12, 64), (-20, 149)]` |

Optimal partition is `[1, 2]`, `[3]`, `[4]` with cost $(3^2 + 5) + (3^2 + 5) + (4^2 + 5) = 14 + 14 + 21 = 49$. Notice at $p_2 = 3$, `(0, 0)` still beats `(-2, 7)` ($0 < 1$), so `popleft` stops immediately.

### Dry Run B: Knuth's Optimization Split Ranges (`stones = [4, 2, 5, 1]`)

| Length | $[l, r]$ | Allowed $k \in [\text{opt}[l][r-1], \text{opt}[l+1][r]]$ | Best $k$ (`opt[l][r]`) | `dp[l][r]` |
|---|---|---|---|---|
| $2$ | $[0,1],[1,2],[2,3]$ | $[0,0], [1,1], [2,2]$ | $0, 1, 2$ | $6, 7, 6$ |
| $3$ | $[0, 2]$ | $k \in [0, 1]$ | $1$ | $17$ |
| $3$ | $[1, 3]$ | $k \in [1, 2]$ | $1$ | $14$ |
| $4$ | $[0, 3]$ | $k \in [\text{opt}[0][2], \text{opt}[1][3]] = [1, 1]$ (only 1 check!) | $1$ | $24$ |

---

## 7. Clean Python 3 / PyPy3 Implementation

```python
import sys
from collections import deque

INF = 4 * 10**18


def cht_partition_squares(sizes, fixed_cost):
    """O(N) Monotone Deque CHT: min sum of (group_sum^2 + fixed_cost)."""
    def useless(a, b, c):
        # Slopes strictly decreasing: a[0] > b[0] > c[0]
        return (c[1] - a[1]) * (a[0] - b[0]) <= (b[1] - a[1]) * (a[0] - c[0])

    hull = deque([(0, 0)])
    p = dp = 0
    for s in sizes:
        p += s
        while len(hull) >= 2 and hull[1][0] * p + hull[1][1] <= hull[0][0] * p + hull[0][1]:
            hull.popleft()
        dp = hull[0][0] * p + hull[0][1] + p * p + fixed_cost
        line = (-2 * p, dp + p * p)
        if hull[-1][0] == line[0]:
            if hull[-1][1] <= line[1]:
                continue
            hull.pop()
        while len(hull) >= 2 and useless(hull[-2], hull[-1], line):
            hull.pop()
        hull.append(line)
    return dp


class LiChaoTree:
    """Supports arbitrary-order line insertion and min queries on integer [lo, hi]."""

    def __init__(self, lo, hi):
        self.lo = lo
        self.hi = hi
        self.m = [0]
        self.c = [INF]
        self.left = [-1]
        self.right = [-1]

    def _new_node(self):
        self.m.append(0)
        self.c.append(INF)
        self.left.append(-1)
        self.right.append(-1)
        return len(self.m) - 1

    def add_line(self, nm, nc):
        node, l, r = 0, self.lo, self.hi
        while True:
            mid = (l + r) // 2
            cm, cc = self.m[node], self.c[node]
            if nm * mid + nc < cm * mid + cc:
                self.m[node], self.c[node], nm, nc = nm, nc, cm, cc
                cm, cc = self.m[node], self.c[node]
            if l == r:
                break
            if nm * l + nc < cm * l + cc:
                if self.left[node] == -1:
                    self.left[node] = self._new_node()
                node, r = self.left[node], mid
            elif nm * r + nc < cm * r + cc:
                if self.right[node] == -1:
                    self.right[node] = self._new_node()
                node, l = self.right[node], mid + 1
            else:
                break

    def query(self, x):
        node, l, r = 0, self.lo, self.hi
        ans = INF
        while node != -1:
            val = self.m[node] * x + self.c[node]
            if val < ans:
                ans = val
            if l == r:
                break
            mid = (l + r) // 2
            if x <= mid:
                node, r = self.left[node], mid
            else:
                node, l = self.right[node], mid + 1
        return ans


def divide_and_conquer_dp(n, k_groups, cost_fn):
    """O(K * N log N) D&C DP for dp[g][i] = min_{j < i} (dp[g-1][j] + cost_fn(j, i))."""
    prev = [INF] * (n + 1)
    prev[0] = 0
    for _ in range(k_groups):
        curr = [INF] * (n + 1)
        stack = [(1, n, 0, n - 1)]
        while stack:
            l, r, opt_l, opt_r = stack.pop()
            if l > r:
                continue
            mid = (l + r) // 2
            best_val = INF
            best_j = opt_l
            hi = min(opt_r, mid - 1)
            for j in range(opt_l, hi + 1):
                if prev[j] == INF:
                    continue
                cand = prev[j] + cost_fn(j, mid)
                if cand < best_val:
                    best_val = cand
                    best_j = j
            curr[mid] = best_val
            if l <= mid - 1:
                stack.append((l, mid - 1, opt_l, best_j))
            if mid + 1 <= r:
                stack.append((mid + 1, r, best_j, opt_r))
        prev = curr
    return prev[n]


def knuth_stone_merge(stones):
    """O(N^2) Stone Merging via Knuth's Optimization."""
    n = len(stones)
    pref = [0] * (n + 1)
    for i, x in enumerate(stones):
        pref[i + 1] = pref[i] + x
    dp = [[0] * n for _ in range(n)]
    opt = [[i for i in range(n)] for _ in range(n)]

    for length in range(2, n + 1):
        for l in range(n - length + 1):
            r = l + length - 1
            seg = pref[r + 1] - pref[l]
            lo_k = opt[l][r - 1]
            hi_k = min(r - 1, opt[l + 1][r])
            best = INF
            best_k = lo_k
            for k in range(lo_k, hi_k + 1):
                cand = dp[l][k] + dp[k + 1][r]
                if cand < best:
                    best = cand
                    best_k = k
            dp[l][r] = best + seg
            opt[l][r] = best_k
    return dp[0][n - 1]


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, fixed_cost = data[0], data[1]
    sizes = data[2:2 + n]
    sys.stdout.write(str(cht_partition_squares(sizes, fixed_cost)) + "\n")


if __name__ == "__main__":
    main()
```

---

## 8. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Equal slopes in Deque CHT (e.g., zero-weight items $s_i = 0$) | Division-by-zero equivalent in `useless(a, b, c)` | Handle `hull[-1][0] == line[0]` explicitly before checking `useless`: keep only the lower intercept |
| Applying D&C or Knuth without checking monotonicity | Silent WA on specific test cases | Stress-test against naive $O(N^2)$ / $O(N^3)$ on random small inputs and verify `opt` monotonicity |
| Using integer division toward zero instead of floor in Li Chao Tree | Infinite loop when `lo < 0` and `l = -1, r = 0` (`int((-1+0)/2) == 0 == r`) | Python `//` floors cleanly; in C++ compute `mid = l + (r - l) / 2` or `(l + r) >> 1` |
| Forgetting base case `opt[i][i] = i` in Knuth's Optimization | First length-2 layer searches `[0, 0]` instead of `[l, l]` | Initialize `opt[i][i] = i` for all $0 \le i < N$ |
| Calling `cost_fn(j, i)` in D&C DP when $O(1)$ range cost is unavailable | Loses $O(N \log N)$ bound | Maintain a Mo-like sliding two-pointer `[curL, curR]` inside D&C recursion (still $O(N \log N)$ total moves!) |

| Optimization | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| Monotone Queue DP | $O(N)$ | $O(N)$ | $N \le 10^6$ |
| Deque CHT | $O(N)$ | $O(N)$ | $N \le 5 \times 10^5$ |
| Li Chao Tree (Dynamic / Compressed) | $O(N \log X)$ / $O(N \log N)$ | $O(N \log X)$ / $O(N)$ | $N \le 2 \times 10^5,\; |X| \le 10^9$ |
| Divide & Conquer DP | $O(K N \log N)$ | $O(N)$ | $K \le 500,\; N \le 10^4$ |
| Knuth's Optimization | $O(N^2)$ | $O(N^2)$ | $N \le 3000$ |
