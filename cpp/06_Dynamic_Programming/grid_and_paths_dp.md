# Grid and Paths Dynamic Programming

When movement on an $H \times W$ grid is restricted to monotone steps (such as right and down), every edge strictly increases $r + c$. The grid is therefore a **Directed Acyclic Graph (DAG)** whose natural topological order is row-major. Beyond basic path counting and minimum-cost traversal, strong DP solutions leverage in-place $O(W)$ rolling rows, compact path reconstruction, and **diagonal-step synchronization** for multi-agent grid problems.

---

## 1. State Design Framework: Counting & Min-Cost Grid Paths

Given an $H \times W$ grid with open cells `.`, blocked cells `#`, and optional traversal weights $a_{r, c}$:

| Component | Path Counting (mod $M$) | Min-Cost Path with Reconstruction |
|---|---|---|
| **State** | `dp[r][c]`: number of valid paths from $(0, 0)$ to $(r, c)$ | `dp[r][c]`: min cost from $(0, 0)$ to $(r, c)$ |
| **Base Case** | `dp[0][0] = 1` if `(0, 0)` open, else `0` | `dp[0][0] = a[0][0]` (or `INF` if blocked) |
| **Transition** | `dp[r][c] = (dp[r-1][c] + dp[r][c-1]) % M` if open, else `0` | `dp[r][c] = a[r][c] + min(dp[r-1][c], dp[r][c-1])` |
| **Evaluation Order** | Row-major: $r = 0 \dots H-1$, inner $c = 0 \dots W-1$ | Row-major: $r = 0 \dots H-1$, inner $c = 0 \dots W-1$ |
| **Answer** | `dp[H-1][W-1]` | `dp[H-1][W-1]` |
| **Reconstruction** | Not needed | Store 1-byte parent `'D'`/`'R'` or compare `dp[r-1][c]` and `dp[r][c-1]` backward |

### Why Single-Row Rolling Optimization Works ($O(W)$ Space)

Maintaining a single `vector<int> row(W, 0)` during row $r$ as $c$ goes from $0$ to $W - 1$:
- Before modifying `row[c]`, it holds $dp[r - 1][c]$ (the cell directly above).
- Because $c - 1$ was already processed on row $r$, `row[c - 1]` holds $dp[r][c - 1]$ (the cell directly left).
- **Mandatory Obstacle Reset:** Whenever `grid[r][c] == '#'`, you **must** execute `row[c] = 0` (or `INF` for min-cost). Skipping with `continue` leaves $dp[r - 1][c]$ untouched, illegally passing paths vertically through the obstacle!

---

## 2. Multi-Agent / Diagonal-Step Grid DP (Cherry Pickup)

**Problem:** Given an $N \times M$ grid where `-1` is blocked and non-negative integers are rewards, choose two Right/Down paths from $(0, 0)$ to $(N-1, M-1)$ maximizing total collected reward. Each cell can be collected at most once.

### Collapsing 4D State to 3D via Step Invariant

Taking one path greedily and removing its rewards fails because the first path can sever two jointly superior routes. Instead, move both agents simultaneously. After $k$ moves, both lie on diagonal $r + c = k$:
$$c_1 = k - r_1, \qquad c_2 = k - r_2$$
Because both agents have the same Manhattan distance $k$ from $(0, 0)$, they can occupy the same cell **only on the same step $k$** when $r_1 = r_2$.

| Component | Multi-Agent Diagonal-Step DP |
|---|---|
| **State** | $dp[k][r_1][r_2]$: max reward after $k$ steps with agents at $(r_1, k - r_1)$ and $(r_2, k - r_2)$ |
| **Base Case** | $dp[0][0][0] = a_{0, 0}$; all other entries $-\infty$ |
| **Transition** | Combine 4 predecessor moves $(D,D),(D,R),(R,D),(R,R)$ and add $\text{gain} = a_{r_1, c_1} + [r_1 \neq r_2] \cdot a_{r_2, c_2}$ |
| **Evaluation Order** | Increasing $k = 1 \dots N + M - 2$; update rolling 2D `dp[r1][r2]` in **descending** $r_1, r_2$ |
| **Answer** | $\max(0,\; dp[N + M - 2][N - 1][N - 1])$ |
| **Reconstruction** | Save the winning move pair `choice[k][r1][r2] ∈ {0..3}` and backtrack $k \to 0$ |

Complexity: $O((N + M) N^2)$ time and $O(N^2)$ rolling space.

---

## 3. Worked Dry Runs

### Dry Run A: Rolling-Row Obstacle Path Counting ($3 \times 4$)

Grid:
```text
. . # .
. . . .
# . . .
```

| Row $r$ | $c = 0$ | $c = 1$ | $c = 2$ | $c = 3$ | `row` Vector After Row $r$ |
|---|---|---|---|---|---|
| $r = 0$ | $1$ | $1$ | $0$ (`#`) | $0$ | `{1, 1, 0, 0}` |
| $r = 1$ | $1$ | $2$ | $2$ | $2$ | `{1, 2, 2, 2}` |
| $r = 2$ | $0$ (`#`) | $2$ | $4$ | $6$ | `{0, 2, 4, 6}` |

Total paths to $(2, 3)$ is $6$.

### Dry Run B: Multi-Agent Cherry Pickup ($3 \times 3$)

Grid:
```text
1 2 0
3 1 4
0 5 1
```

| Step $k$ | Optimal State $(r_1, r_2)$ | Coordinates $(r_1, c_1),\; (r_2, c_2)$ | Value |
|---|---|---|---|
| $k = 0$ | $(0, 0)$ | $(0,0),(0,0)$ | $1$ |
| $k = 1$ | $(0, 1)$ | $(0,1),(1,0)$ | $1 + 2 + 3 = 6$ |
| $k = 2$ | $(1, 2)$ | $(1,1),(2,0)$ | $6 + 1 + 0 = 7$ |
| $k = 3$ | $(1, 2)$ | $(1,2),(2,1)$ | $7 + 4 + 5 = 16$ |
| $k = 4$ | $(2, 2)$ | $(2,2),(2,2)$ | $16 + 1 = 17$ |

---

## 4. Clean C++20 Implementations

### A. Rolling-Row Path Counting + Min-Cost Path Reconstruction

```cpp
#include <bits/stdc++.h>
using namespace std;

int count_paths_rolling(const vector<string>& grid) {
    int h = int(grid.size()), w = int(grid[0].size());
    if (grid[0][0] == '#' || grid[h - 1][w - 1] == '#') return 0;
    constexpr int MOD = 1'000'000'007;
    vector<int> row(w, 0);
    row[0] = 1;
    for (int r = 0; r < h; r++) {
        for (int c = 0; c < w; c++) {
            if (grid[r][c] == '#') {
                row[c] = 0;
            } else if (c > 0) {
                row[c] += row[c - 1];
                if (row[c] >= MOD) row[c] -= MOD;
            }
        }
    }
    return row[w - 1];
}

pair<long long, string> min_cost_path(const vector<vector<long long>>& cost) {
    int h = int(cost.size()), w = int(cost[0].size());
    constexpr long long INF = 4'000'000'000'000'000'000LL;
    vector<vector<long long>> dp(h, vector<long long>(w, INF));
    dp[0][0] = cost[0][0];
    for (int r = 0; r < h; r++) {
        for (int c = 0; c < w; c++) {
            if (r == 0 && c == 0) continue;
            long long best = INF;
            if (r > 0) best = min(best, dp[r - 1][c]);
            if (c > 0) best = min(best, dp[r][c - 1]);
            dp[r][c] = best + cost[r][c];
        }
    }
    string path;
    int r = h - 1, c = w - 1;
    while (r > 0 || c > 0) {
        if (r > 0 && (c == 0 || dp[r - 1][c] <= dp[r][c - 1])) {
            path.push_back('D');
            r--;
        } else {
            path.push_back('R');
            c--;
        }
    }
    reverse(path.begin(), path.end());
    return {dp[h - 1][w - 1], path};
}

int main() {
    int h, w;
    if (!(cin >> h >> w)) return 0;
    vector<string> grid(h);
    for (int r = 0; r < h; r++) cin >> grid[r];
    cout << count_paths_rolling(grid) << '\n';
}
```

### B. Multi-Agent Diagonal-Step DP (Cherry Pickup)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<long long>> grid(n, vector<long long>(m));
    for (int r = 0; r < n; r++)
        for (int c = 0; c < m; c++)
            cin >> grid[r][c];

    if (grid[0][0] == -1 || grid[n - 1][m - 1] == -1) {
        cout << 0 << '\n';
        return 0;
    }

    constexpr long long NEG_INF = -4'000'000'000'000'000'000LL;
    vector<vector<long long>> dp(n, vector<long long>(n, NEG_INF));
    dp[0][0] = grid[0][0];

    for (int k = 1; k <= n + m - 2; k++) {
        int lo = max(0, k - (m - 1));
        int hi = min(n - 1, k);
        // Descending r1, r2 ensures all 4 predecessors still belong to step k - 1
        for (int r1 = hi; r1 >= lo; r1--) {
            int c1 = k - r1;
            for (int r2 = hi; r2 >= lo; r2--) {
                int c2 = k - r2;
                if (grid[r1][c1] == -1 || grid[r2][c2] == -1) {
                    dp[r1][r2] = NEG_INF;
                    continue;
                }
                long long best = dp[r1][r2];
                if (r1 > 0) best = max(best, dp[r1 - 1][r2]);
                if (r2 > 0) best = max(best, dp[r1][r2 - 1]);
                if (r1 > 0 && r2 > 0) best = max(best, dp[r1 - 1][r2 - 1]);
                if (best == NEG_INF) {
                    dp[r1][r2] = NEG_INF;
                } else {
                    long long gain = (r1 == r2) ? grid[r1][c1] : (grid[r1][c1] + grid[r2][c2]);
                    dp[r1][r2] = best + gain;
                }
            }
        }
    }
    cout << max(0LL, dp[n - 1][n - 1]) << '\n';
}
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Skipping `#` with `continue` in rolling 1D DP | Previous row's count leaks vertically through blocked cells | Explicitly assign `row[c] = 0` (or `INF`) on `#` |
| Forgetting to check `(0, 0)` blocked | `row[0] = 1` survives on $1 \times 1$ blocked grid | Early-return `0` if `grid[0][0] == '#'` |
| Ascending `r1, r2` in in-place Cherry Pickup | Reads step-$k$ states instead of step-$(k-1)$ states | Iterate `r1` and `r2` descending, or write into `ndp` |
| Adding `grid[r1][c1]` twice when `r1 == r2` | Overcounts shared cells | Branch on `(r1 == r2)` before adding `grid[r2][c2]` |
| 4-directional movement attempted with DP | Cyclic dependencies break topological order | Use Dijkstra (weighted) or BFS (unweighted) |

| Problem Variant | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Obstacle Path Counting (2D) | $O(HW)$ | $O(HW)$ | Simple baseline |
| Obstacle Path Counting (Rolling) | $O(HW)$ | $O(W)$ | Preferred when reconstruction not needed |
| Min-Cost Path + Reconstruction | $O(HW)$ | $O(HW)$ | Backtrack `dp[r-1][c]` vs `dp[r][c-1]` |
| Multi-Agent Cherry Pickup | $O((N + M) N^2)$ | $O(N^2)$ | Step invariant $k = r_1 + c_1 = r_2 + c_2$ |
