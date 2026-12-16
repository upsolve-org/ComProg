# Grid and Paths Dynamic Programming

A grid where movement only proceeds in monotone directions (such as right and down) is automatically a **Directed Acyclic Graph (DAG)**. Every cell $(r, c)$ has strictly larger Manhattan coordinate $r + c$ than its predecessors, so row-major iteration is a valid topological order. Beyond basic counting and minimum-cost paths, grids introduce two high-yield competitive programming tools: in-place rolling-row compression and **multi-agent diagonal-step synchronization** (Cherry Pickup).

---

## 1. State Design Framework: Grid Counting & Minimum-Cost Paths

Given an $H \times W$ grid where `.` is open, `#` is blocked, and cell $(r, c)$ has traversal cost $a_{r, c}$:

| Component | Path Counting (mod $M$) | Min-Cost Path with Reconstruction |
|---|---|---|
| **State** | $dp[r][c]$: number of valid paths from $(0, 0)$ to $(r, c)$ | $dp[r][c]$: minimum sum of cell costs from $(0, 0)$ to $(r, c)$ |
| **Base Case** | $dp[0][0] = 1$ if grid$[0][0] \neq$ `#`, else $0$ | $dp[0][0] = a_{0, 0}$ (or $+\infty$ if blocked) |
| **Transition** | $dp[r][c] = (dp[r-1][c] + dp[r][c-1]) \bmod M$ if open, else $0$ | $dp[r][c] = a_{r, c} + \min(dp[r-1][c],\; dp[r][c-1])$ |
| **Evaluation Order** | Row-major: $r = 0 \dots H-1$, inner $c = 0 \dots W-1$ | Row-major: $r = 0 \dots H-1$, inner $c = 0 \dots W-1$ |
| **Answer** | $dp[H-1][W-1]$ | $dp[H-1][W-1]$ |
| **Reconstruction** | Not needed for count | Record `from_up[r][c]` or compare $dp[r-1][c]$ vs. $dp[r][c-1]$ backward |

### Why Single-Row Rolling Optimization Works ($O(W)$ Space)

When computing row $r$ left-to-right ($c = 0 \dots W-1$) in a single 1D array `row[0..W-1]`:
- Before updating `row[c]`, `row[c]` still stores the value from **row $r - 1$** (the cell directly above).
- Because $c - 1$ was just updated, `row[c - 1]` already stores the value from **row $r$** (the cell directly left).
- Therefore, for an open cell at $(r, c)$ (other than $(0, 0)$):
  - Counting: `row[c] = (row[c] + (row[c - 1] if c > 0 else 0)) % MOD`
  - **Critical Obstacle Rule:** If cell $(r, c)$ is blocked (`#`), you **must** explicitly set `row[c] = 0` (or `INF` for min-cost). Merely doing `continue` leaves the previous row's value sitting in `row[c]`, leaking paths straight through the wall!

---

## 2. Multi-Agent / Diagonal-Step Grid DP (Cherry Pickup)

**Problem:** Given an $N \times M$ grid of non-negative rewards (and optional obstacles `-1`), find two paths from $(0, 0)$ to $(N-1, M-1)$ moving only Right or Down that maximize the total reward collected. Each cell's reward can be collected **at most once**, even if both paths visit it. (Equivalently: go from $(0,0)$ to $(N-1, M-1)$ and return to $(0,0)$.)

### Why Greedy Fails & How Diagonal Synchronization Collapses 4D to 3D

Running max-path DP once, zeroing the chosen path, and running DP a second time fails (classic counterexample: a greedy first path can block two disjoint high-value routes). We must route **both agents simultaneously**.

A naive state $(r_1, c_1, r_2, c_2)$ has $O(N^2 M^2)$ states. Notice that if both agents take one move at a time, after $k$ steps:
$$r_1 + c_1 = k \quad \text{and} \quad r_2 + c_2 = k \implies c_1 = k - r_1,\quad c_2 = k - r_2$$

Two agents can visit the **same** cell if and only if they reach it on the **same step $k$** with $r_1 = r_2$! This eliminates double-counting locally in $O(1)$ without remembering the full history.

| Component | Multi-Agent Diagonal-Step DP |
|---|---|
| **State** | $dp[k][r_1][r_2]$: max reward after $k$ steps with Agent 1 at $(r_1, k - r_1)$ and Agent 2 at $(r_2, k - r_2)$ |
| **Base Case** | $dp[0][0][0] = a_{0, 0}$ (all other entries $-\infty$) |
| **Transition** | Four predecessor move pairs $(D,D), (D,R), (R,D), (R,R)$: $dp[k][r_1][r_2] = \text{gain} + \max(dp[k-1][r_1-1][r_2-1],\; dp[k-1][r_1-1][r_2],\; dp[k-1][r_1][r_2-1],\; dp[k-1][r_1][r_2])$ where $\text{gain} = a_{r_1, c_1}$ if $r_1 = r_2$, else $a_{r_1, c_1} + a_{r_2, c_2}$ |
| **Evaluation Order** | Increasing step $k = 1 \dots N + M - 2$; rolling 2D layer $dp[r_1][r_2]$ updated in **descending** $r_1, r_2$ |
| **Answer** | $\max(0,\; dp[N + M - 2][N - 1][N - 1])$ |
| **Reconstruction** | Store which of the 4 move pairs won at $(k, r_1, r_2)$ and walk $k$ back to $0$ |

Total complexity drops from $O(N^2 M^2)$ to $O((N + M) N^2)$ time and $O(N^2)$ space!

---

## 3. Worked Dry Runs

### Dry Run A: Counting Paths on a $3 \times 4$ Grid with Obstacles

Grid (`#` blocked):
```text
. . # .
. . . .
# . . .
```

| Row $r$ | $c = 0$ | $c = 1$ | $c = 2$ | $c = 3$ | Rolling `row` After Row $r$ |
|---|---|---|---|---|---|
| $r = 0$ | $1$ | $1$ | $0$ (`#`) | $0$ | `[1, 1, 0, 0]` |
| $r = 1$ | $1$ | $2$ | $2$ | $2$ | `[1, 2, 2, 2]` |
| $r = 2$ | $0$ (`#`) | $2$ | $4$ | $6$ | `[0, 2, 4, 6]` |

Notice at $(0, 2)$ and $(2, 0)$ we explicitly overwrite `row[c] = 0`. Total valid paths to $(2, 3)$ is $6$.

### Dry Run B: Multi-Agent Cherry Pickup on a $3 \times 3$ Grid

Grid values:
```text
1 2 0
3 1 4
0 5 1
```

| Step $k$ | Valid $(r_1, r_2)$ Pairs ($r_1 \le r_2$) | Positions $(r_1, c_1),\; (r_2, c_2)$ | Best Reward |
|---|---|---|---|
| $k = 0$ | $(0, 0)$ | $(0,0),(0,0)$ | $1$ |
| $k = 1$ | $(0, 1)$ | $(0,1),(1,0)$ | $1 + 2 + 3 = 6$ |
| $k = 2$ | $(0, 2),\; (1, 2)$ | $(0,2),(2,0) \to 6$; $(1,1),(2,0) \to 7$ | $\max = 7$ at $(1, 1),(2, 0)$ |
| $k = 3$ | $(1, 2)$ | $(1,2),(2,1)$ | $7 + 4 + 5 = 16$ |
| $k = 4$ | $(2, 2)$ | $(2,2),(2,2)$ | $16 + 1 = 17$ |

Because both agents stay on different cells for $k \in \{1, 2, 3\}$, they collect every positive cell except $(0,2)$ and $(2,0)$, achieving $17$.

---

## 4. Clean Python 3 / PyPy3 Implementation

```python
import sys

MOD = 1_000_000_007


def count_grid_paths_rolling(grid):
    h, w = len(grid), len(grid[0])
    if grid[0][0] == "#" or grid[h - 1][w - 1] == "#":
        return 0
    row = [0] * w
    row[0] = 1
    for r in range(h):
        line = grid[r]
        for c in range(w):
            if line[c] == "#":
                row[c] = 0
            elif c > 0:
                val = row[c] + row[c - 1]
                row[c] = val - MOD if val >= MOD else val
    return row[w - 1]


def min_cost_path_with_reconstruction(cost):
    h, w = len(cost), len(cost[0])
    INF = 10**18
    dp = [[INF] * w for _ in range(h)]
    dp[0][0] = cost[0][0]
    for r in range(h):
        for c in range(w):
            if r == 0 and c == 0:
                continue
            best = INF
            if r > 0 and dp[r - 1][c] < best:
                best = dp[r - 1][c]
            if c > 0 and dp[r][c - 1] < best:
                best = dp[r][c - 1]
            dp[r][c] = best + cost[r][c]

    path = []
    r, c = h - 1, w - 1
    while r > 0 or c > 0:
        if r > 0 and (c == 0 or dp[r - 1][c] <= dp[r][c - 1]):
            path.append("D")
            r -= 1
        else:
            path.append("R")
            c -= 1
    path.reverse()
    return dp[h - 1][w - 1], "".join(path)


def cherry_pickup(grid):
    n, m = len(grid), len(grid[0])
    if grid[0][0] == -1 or grid[n - 1][m - 1] == -1:
        return 0
    NEG_INF = -10**18
    # dp[r1][r2] for current diagonal step k = r1 + c1 = r2 + c2
    dp = [[NEG_INF] * n for _ in range(n)]
    dp[0][0] = grid[0][0]

    for k in range(1, n + m - 1):
        lo = max(0, k - (m - 1))
        hi = min(n - 1, k)
        # Update descending in r1, r2 so dp reads strictly from step k - 1
        for r1 in range(hi, lo - 1, -1):
            c1 = k - r1
            for r2 in range(hi, lo - 1, -1):
                c2 = k - r2
                if grid[r1][c1] == -1 or grid[r2][c2] == -1:
                    dp[r1][r2] = NEG_INF
                    continue
                best = dp[r1][r2]  # (R, R)
                if r1 > 0 and dp[r1 - 1][r2] > best:
                    best = dp[r1 - 1][r2]  # (D, R)
                if r2 > 0 and dp[r1][r2 - 1] > best:
                    best = dp[r1][r2 - 1]  # (R, D)
                if r1 > 0 and r2 > 0 and dp[r1 - 1][r2 - 1] > best:
                    best = dp[r1 - 1][r2 - 1]  # (D, D)
                if best == NEG_INF:
                    dp[r1][r2] = NEG_INF
                else:
                    gain = grid[r1][c1] if r1 == r2 else grid[r1][c1] + grid[r2][c2]
                    dp[r1][r2] = best + gain

    return max(0, dp[n - 1][n - 1])


def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    h, w = int(tokens[0]), int(tokens[1])
    grid = tokens[2:2 + h]
    sys.stdout.write(str(count_grid_paths_rolling(grid)) + "\n")


if __name__ == "__main__":
    main()
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Using `continue` on `#` in rolling 1D DP | Paths teleport vertically through obstacles using previous row's `row[c]` | Explicitly assign `row[c] = 0` (or `INF`) on obstacle cells |
| Forgetting to check if $(0, 0)$ or $(H-1, W-1)$ is blocked | Returns `1` on a $1 \times 1$ blocked grid | Guard `grid[0][0] == '#'` before setting `row[0] = 1` |
| Updating `dp[r1][r2]` ascending in Cherry Pickup | Reads step-$k$ values instead of step-$(k-1)$ values | Sweep `r1` and `r2` **descending** (or use a fresh `ndp` table) |
| Double-counting shared cells in multi-agent DP | Adds `2 * grid[r][c]` when both agents stand on $(r, c)$ | Check `if r1 == r2: gain = grid[r1][c1]` |
| Allowing Left/Up moves in plain Grid DP | State graph contains cycles; row-major order is invalid | Use Dijkstra (for min-cost) or BFS/0-1 BFS instead of DP |

| Problem Variant | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Obstacle Path Counting (2D) | $O(HW)$ | $O(HW)$ | Straightforward baseline |
| Obstacle Path Counting (Rolling) | $O(HW)$ | $O(W)$ | Ideal for $H, W \le 2000$ |
| Min-Cost Path + Reconstruction | $O(HW)$ | $O(HW)$ | Needs full table or 1-bit direction table |
| Multi-Agent Cherry Pickup | $O((N + M) N^2)$ | $O(N^2)$ | Synchronize via $k = r_1 + c_1 = r_2 + c_2$ |
