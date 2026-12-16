# Module 06: Dynamic Programming

Dynamic Programming (DP) solves optimization and counting problems by turning exponential decision trees into shortest-path or path-counting problems on a **Directed Acyclic Graph (DAG)** of states. Whenever a problem satisfies **Optimal Substructure** (an optimal answer is built from optimal answers to smaller subproblems) and **Overlapping Subproblems** (the same subproblem is reached via many decision paths), storing each state's result once collapses exponential branching into polynomial time.

---

## 1. The 6-Part State Design Framework

Every DP lesson in this chapter specifies algorithms using six invariant components. Before writing a single loop, write all six on paper:

| Component | Question to Answer | Example (0/1 Knapsack) |
|---|---|---|
| **State** | What minimal tuple uniquely summarizes all past decisions needed for future choices? | $dp[i][w]$: max value using items $1 \dots i$ with total weight $\le w$ |
| **Base Case** | What are the boundary states with known exact values? | $dp[0][w] = 0$ for $0 \le w \le W$ (or $dp[0][0] = 0$, others $-\infty$ for exact weight) |
| **Transition** | How does a state combine smaller states? | $dp[i][w] = \max(dp[i-1][w],\; dp[i-1][w - w_i] + v_i)$ |
| **Evaluation Order** | In what topological order of the state DAG are dependencies already computed? | Increasing $i$, then decreasing $w$ when compressed to 1D |
| **Answer** | Which state (or aggregate of states) yields the final output? | $dp[N][W]$ (or $\max_{0 \le w \le W} dp[N][w]$ for exact-weight states) |
| **Reconstruction** | How do we recover the optimal choices rather than just the scalar value? | Store `take[i][w]` or backtrack by checking $dp[i][w] = dp[i-1][w - w_i] + v_i$ |

If your transitions contain a cycle, your state graph is not a DAG and plain DP fails (you need Dijkstra, Gaussian elimination, or SCC condensation instead).

---

## 2. Pull DP vs. Push DP

Every transition $u \to v$ in the state DAG can be implemented in two dual styles:

- **Pull DP (Backward Transition):** While visiting state $v$, aggregate from all predecessors $u$ that feed into $v$.
  - Best when predecessors are easy to enumerate (Grid DP, LIS, LCS, Interval DP, Knapsack).
  - Plays nicely with space-saving single-expression `min`/`max` updates.
- **Push DP (Forward Transition):** While visiting state $u$, propagate $dp[u]$ forward to all successors $v$.
  - Best when transitions depend on properties of $u$ itself (Bitmask DP transitions adding an unused bit, Digit DP advancing by next digit, expectation/probability DP, Automaton DP).
  - Easily skips unreachable states (`if dp[u] == INF: continue`).

---

## 3. Top-Down Memoization vs. Bottom-Up Tabulation in Python

| Criterion | Top-Down (`@lru_cache` / memo array) | Bottom-Up (Iterative Tabulation) |
|---|---|---|
| **Implementation Speed** | Fast to write; topological order is handled by recursion | Requires explicit loop ordering |
| **PyPy3 Performance** | Slower; recursion frames hurt JIT inlining | Fast; tight loops JIT-compile near C speed |
| **Recursion Depth Risk** | Fails on deep chains ($N = 2 \times 10^5$) even with `sys.setrecursionlimit` | Zero recursion stack usage |
| **Space Optimization** | Hard to compress dimensions | Easy rolling-row ($O(W)$) and in-place updates |
| **Best Use Cases** | Digit DP, sparse state spaces, game states | Knapsack, Grid, LIS/LCS, Interval, Bitmask, Optimizations |

**Rule of Thumb for Python / PyPy3:** Use bottom-up loops with flat 1D lists (`dp = [0] * (n + 1)`) whenever you need speed. When using top-down recursion for small-depth tasks (like Digit DP with depth $\le 20$), an explicit list-based memo table indexed by integers is 3--5x faster than `@lru_cache` with tuples.

---

## 4. Recognizing the DP Pattern from Constraints

In competitive programming, the input constraints immediately narrow down which DP family applies:

| Constraint Signal | Target Complexity | DP Family & Lesson |
|---|---|---|
| $N \le 1000,\; W \le 10^5$ | $O(NW)$ or $O(NW / 64)$ | Knapsack, Binary Splitting, Bitset Subset Sum |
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

Consider $N = 3$ items with $(w_i, v_i) \in \{(2, 3), (3, 4), (4, 5)\}$ and capacity $W = 5$.

| After Item $i$ | $w = 0$ | $w = 1$ | $w = 2$ | $w = 3$ | $w = 4$ | $w = 5$ |
|---|---|---|---|---|---|---|
| $i = 0$ (none) | $0$ | $0$ | $0$ | $0$ | $0$ | $0$ |
| $i = 1$ $(2, 3)$ | $0$ | $0$ | $3$ | $3$ | $3$ | $3$ |
| $i = 2$ $(3, 4)$ | $0$ | $0$ | $3$ | $4$ | $4$ | $7$ |
| $i = 3$ $(4, 5)$ | $0$ | $0$ | $3$ | $4$ | $5$ | $7$ |

**Backtracking from $(i=3, w=5)$:**
1. $dp[3][5] = 7 = dp[2][5]$ $\implies$ skip item 3, move to $(2, 5)$.
2. $dp[2][5] = 7 \neq dp[1][5] = 3$ $\implies$ take item 2 (weight 3), move to $(1, 2)$.
3. $dp[1][2] = 3 \neq dp[0][2] = 0$ $\implies$ take item 1 (weight 2), move to $(0, 0)$.
4. Optimal value is $7$, chosen items are $\{1, 2\}$.

---

## 6. Reference Template: 0/1 Knapsack with Full Reconstruction (Python)

```python
import sys


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, cap = data[0], data[1]
    weights = data[2:2 + 2 * n:2]
    values = data[3:2 + 2 * n:2]

    # 2D table kept only because we reconstruct the chosen subset
    dp = [[0] * (cap + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = weights[i - 1], values[i - 1]
        prev = dp[i - 1]
        curr = dp[i]
        for c in range(cap + 1):
            best = prev[c]
            if c >= w and prev[c - w] + v > best:
                best = prev[c - w] + v
            curr[c] = best

    chosen = []
    c = cap
    for i in range(n, 0, -1):
        if dp[i][c] != dp[i - 1][c]:
            chosen.append(i)
            c -= weights[i - 1]
    chosen.reverse()

    out = [str(dp[n][cap]), " ".join(map(str, chosen))]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

---

## 7. Common Pitfalls & Master Complexity Table

| Pitfall | Why It Breaks | Prevention |
|---|---|---|
| Initializing impossible states to `0` | Unreachable states combine with positive transitions and look valid | Use `-INF` (for max) or `INF` (for min), and check reachability before transitioning |
| Wrong 1D loop direction | Forward loop reuses the current item in 0/1 knapsack | Verify whether the transition should read row $i-1$ (backward) or row $i$ (forward) |
| Modulo on negative differences | In Python `% MOD` is always non-negative, but subtraction before `%` in `solve(R) - solve(L-1)` can still be mis-indexed | Guard $L = 0$ separately and normalize with `(a - b) % MOD` |
| Recursion limit & stack overflow | Path trees or $O(N)$ memoized chains crash default recursion limit | Prefer iterative DP or explicit stack topological/post-order |
| 2D Python list overhead | `[[0] * m for _ in range(n)]` with $nm = 10^7$ uses ~300 MB | Flatten to 1D `[0] * (n * m)` or use a rolling row of length $m$ |

| Lesson | Primary Technique | Standard Time | Standard Space |
|---|---|---|---|
| Knapsack & Subsets | 0/1, Unbounded, Binary Splitting, Value-Indexed, Bitset | $O(NW)$, $O(NW \log C)$, $O(NW/64)$ | $O(W)$ or $O(\sum v_i)$ |
| Grid & Paths DP | Topological sweep, rolling row, multi-agent | $O(HW)$ or $O(N^3)$ | $O(W)$ or $O(N^2)$ |
| LIS & LCS | Patience sorting, LCS-to-LIS, Levenshtein | $O(N \log N)$ / $O(NM)$ | $O(N)$ / $O(M)$ |
| Interval & Range DP | Length-first splits, circular doubling | $O(N^3)$ | $O(N^2)$ |
| Tree DP | Post-order subtree DP, tree knapsack, rerooting | $O(N)$ / $O(N^2)$ | $O(N)$ / $O(N^2)$ |
| Bitmask DP | Held-Karp TSP, $O(3^N)$ submasks, SOS DP | $O(N^2 2^N)$, $O(3^N)$, $O(B 2^B)$ | $O(N 2^N)$ / $O(2^B)$ |
| Digit DP | Tight/started automaton, cross-query memoization | $O(D \cdot S \cdot 10)$ | $O(D \cdot S)$ |
| Matrix Exponentiation | Binary matrix power, min-plus tropical power | $O(M^3 \log K)$ | $O(M^2)$ |
| DP Optimizations | Monotone Queue, CHT, Li Chao, D&C, Knuth | $O(N)$, $O(N \log N)$, $O(KN \log N)$, $O(N^2)$ | $O(N)$ / $O(N^2)$ |
