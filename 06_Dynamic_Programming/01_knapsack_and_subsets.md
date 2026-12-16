# 0/1 Knapsack, Bounded Knapsack, and Subset Sum

Knapsack DP models choosing items subject to a budget constraint. Although the basic recurrence takes five lines, competitive programming regularly demands five distinct variants: 0/1 knapsack, unbounded knapsack, bounded knapsack with binary splitting, value-indexed knapsack for giant capacities, and word-parallel bitset subset sum.

---

## 1. State Design Framework: 0/1 vs. Unbounded Knapsack

Given $N$ items where item $i$ has weight $w_i \ge 0$ and value $v_i$, and total capacity $W$:

| Component | 0/1 Knapsack (At Most 1 Copy Each) | Unbounded Knapsack (Unlimited Copies) |
|---|---|---|
| **State** | $dp[i][c]$: max value from items $1 \dots i$ with weight $\le c$ | $dp[i][c]$: max value from items $1 \dots i$ (with reuse) and weight $\le c$ |
| **Base Case** | $dp[0][c] = 0$ for all $0 \le c \le W$ | $dp[0][c] = 0$ for all $0 \le c \le W$ |
| **Transition** | $dp[i][c] = \max(dp[i-1][c],\; dp[i-1][c - w_i] + v_i)$ | $dp[i][c] = \max(dp[i-1][c],\; dp[i][c - w_i] + v_i)$ |
| **1D Order** | Outer $i = 1 \dots N$, inner **descending** $c = W \dots w_i$ | Outer $i = 1 \dots N$, inner **ascending** $c = w_i \dots W$ |
| **Answer** | $dp[W]$ | $dp[W]$ |
| **Reconstruction** | Keep `take[i][c]` bit (or 2D table) and walk $i = N \dots 1$ | Keep `choice[c] = i` (last item used to achieve $dp[c]$) |

### Proof of the 1D Sweep Direction

When compressing $dp[i][c]$ into a single array `dp[c]` updated in place during iteration $i$:

- **Why Backward Gives 0/1:** When updating `dp[c]` in descending order $c = W, W-1, \dots, w_i$, every smaller index $c - w_i < c$ has **not yet been modified** in iteration $i$. Therefore `dp[c - w_i]` still holds $dp[i - 1][c - w_i]$. The update `dp[c] = max(dp[c], dp[c - w_i] + v_i)` implements $dp[i][c] = \max(dp[i-1][c], dp[i-1][c - w_i] + v_i)$ exactly, ensuring item $i$ is used at most once.
- **Why Forward Gives Unbounded:** When updating `dp[c]` in ascending order $c = w_i, w_i + 1, \dots, W$, the smaller index $c - w_i$ was **already updated** in iteration $i$. Thus `dp[c - w_i]` holds $dp[i][c - w_i]$, which may already include $0, 1, 2, \dots$ copies of item $i$. Adding one more copy yields:
$$dp[i][c] = \max\left(dp[i-1][c],\; dp[i][c - w_i] + v_i\right) = \max_{k \ge 0,\; k w_i \le c} \left(dp[i-1][c - k w_i] + k v_i\right)$$
If $w_i = 0$ and $v_i > 0$, unbounded knapsack diverges to $+\infty$; handle $w_i = 0$ explicitly.

---

## 2. Bounded Knapsack via Binary Splitting ($O(NW \log C)$)

Suppose item $i$ has weight $w_i$, value $v_i$, and at most $c_i$ available copies ($1 \le c_i \le C$). Running $c_i$ copies of 0/1 knapsack takes $O(W \sum c_i)$, which is too slow when $c_i = 10^5$.

**Binary Splitting Trick:** Partition $c_i$ into $O(\log c_i)$ bundled 0/1 items with multipliers:
$$1,\; 2,\; 4,\; \dots,\; 2^{k-1},\; r \quad \text{where } 2^k - 1 \le c_i < 2^{k+1} - 1 \text{ and } r = c_i - (2^k - 1)$$

**Correctness Proof:**
1. The sum of all bundle sizes is $(1 + 2 + \dots + 2^{k-1}) + r = (2^k - 1) + r = c_i$, so no subset of bundles can ever exceed $c_i$ copies.
2. Every integer $m \in [0, 2^k - 1]$ is representable via standard binary bits using $\{1, 2, \dots, 2^{k-1}\}$.
3. Every integer $m \in [2^k, c_i]$ satisfies $0 \le m - r \le c_i - r = 2^k - 1$, so taking bundle $r$ plus the binary representation of $m - r$ produces $m$ exactly.

Each bundle of size $b$ becomes one 0/1 item with weight $b \cdot w_i$ and value $b \cdot v_i$. Total items become $\sum (\lfloor \log_2 c_i \rfloor + 1) = O(N \log C)$, giving $O(NW \log C)$ time and $O(W)$ space.

---

## 3. Value-Indexed Knapsack ($W \le 10^9$, $\sum v_i \le 10^5$)

When the capacity $W$ is up to $10^9$ (so $O(NW)$ is impossible), check the sum of values $V = \sum_{i=1}^N v_i$. If $V \le 10^5$, invert the roles of weight and value:

- **State:** $dp[v]$ = minimum total weight required to achieve exact total value $v$.
- **Base Case:** $dp[0] = 0$, and $dp[v] = +\infty$ for $1 \le v \le V$.
- **Transition (0/1, descending $v$):** $dp[v] = \min(dp[v],\; dp[v - v_i] + w_i)$.
- **Evaluation Order:** For each item $i$, sweep $v = V, V-1, \dots, v_i$.
- **Answer:** The largest index $v \in [0, V]$ satisfying $dp[v] \le W$.
- **Complexity:** $O(N \cdot V)$ time and $O(V)$ space, completely independent of $W$!

---

## 4. Bitset Subset Sum ($O(NW / 64)$)

For pure reachability ("which subset sums in $[0, S]$ can be formed?"), boolean 0/1 transitions map directly to bitwise shifts and ORs. In Python, arbitrary-precision `int` acts as a native C-implemented bitset!

- **State:** Integer `mask` where bit $s$ (`(mask >> s) & 1`) is `1` iff sum $s$ is reachable.
- **Base Case:** `mask = 1` (only sum $0$ is reachable).
- **Transition:** For each item weight $x$, `mask |= mask << x`.
- **Why It Works:** Shifting `mask << x` moves every reachable sum $s$ to $s + x$ (taking item $x$), and bitwise OR with `mask` preserves all previous sums (skipping item $x$). Because the right-hand side evaluates the entire old `mask` before assigning back, every item is automatically used **at most once** (0/1 semantics).
- **Complexity:** $O(N \cdot S / w)$ where $w \in \{30, 64\}$ is the machine word size in CPython/PyPy `int` arithmetic. Mask off bits above $S$ with `& ((1 << (S + 1)) - 1)` when $S \ll \sum x_i$.

---

## 5. Worked Dry Runs

### Dry Run A: 0/1 Backward Sweep vs. Unbounded Forward Sweep
Single item $(w=2, v=3)$, capacity $W = 6$, starting from `dp = [0, 0, 0, 0, 0, 0, 0]`:

| Direction | Step Order | Resulting `dp[0..6]` | Meaning |
|---|---|---|---|
| **Backward (0/1)** | $c = 6, 5, 4, 3, 2$ | `[0, 0, 3, 3, 3, 3, 3]` | Each `dp[c]` reads old `dp[c-2] = 0`; item used once |
| **Forward (Unbounded)** | $c = 2, 3, 4, 5, 6$ | `[0, 0, 3, 3, 6, 6, 9]` | `dp[4]` reads new `dp[2] = 3`; `dp[6]` reads `dp[4] = 6` |

### Dry Run B: Binary Splitting for $c_i = 13$, $(w_i, v_i) = (2, 5)$

| Step | Remaining $c$ | Bundle Size $b$ | New 0/1 Item $(b w_i, b v_i)$ |
|---|---|---|---|
| 1 | $13$ | $1$ | $(2, 5)$ |
| 2 | $12$ | $2$ | $(4, 10)$ |
| 3 | $10$ | $4$ | $(8, 20)$ |
| 4 | $6$ | $6$ (remainder $< 8$) | $(12, 30)$ |

Check: $1 + 2 + 4 + 6 = 13$, and any count $m \in [0, 13]$ (for example, $m = 11 = 6 + 4 + 1$) is formed by a subset of these 4 bundles.

---

## 6. Clean Python 3 / PyPy3 Implementation

```python
import sys


def knapsack_01_and_reconstruct(weights, values, cap):
    n = len(weights)
    dp = [0] * (cap + 1)
    # Compact choice bits: take[i] is an int bitmask of capacities where item i improved dp
    take = [0] * n
    for i, (w, v) in enumerate(zip(weights, values)):
        row_mask = 0
        for c in range(cap, w - 1, -1):
            cand = dp[c - w] + v
            if cand > dp[c]:
                dp[c] = cand
                row_mask |= 1 << c
        take[i] = row_mask

    chosen = []
    c = cap
    for i in range(n - 1, -1, -1):
        if (take[i] >> c) & 1:
            chosen.append(i)
            c -= weights[i]
    chosen.reverse()
    return dp[cap], chosen


def unbounded_knapsack(weights, values, cap):
    dp = [0] * (cap + 1)
    for w, v in zip(weights, values):
        if w == 0:
            continue
        for c in range(w, cap + 1):
            cand = dp[c - w] + v
            if cand > dp[c]:
                dp[c] = cand
    return dp[cap]


def bounded_knapsack(weights, values, counts, cap):
    dp = [0] * (cap + 1)
    for w, v, cnt in zip(weights, values, counts):
        k = 1
        while cnt > 0:
            take = k if k <= cnt else cnt
            bw, bv = take * w, take * v
            if bw <= cap:
                for c in range(cap, bw - 1, -1):
                    cand = dp[c - bw] + bv
                    if cand > dp[c]:
                        dp[c] = cand
            cnt -= take
            k <<= 1
    return dp[cap]


def value_indexed_knapsack(weights, values, cap):
    max_v = sum(values)
    INF = 10**18
    dp = [INF] * (max_v + 1)
    dp[0] = 0
    for w, v in zip(weights, values):
        for val in range(max_v, v - 1, -1):
            cand = dp[val - v] + w
            if cand < dp[val]:
                dp[val] = cand
    for val in range(max_v, -1, -1):
        if dp[val] <= cap:
            return val
    return 0


def subset_sum_bitset(nums, target):
    mask = 1
    limit = (1 << (target + 1)) - 1
    for x in nums:
        mask = (mask | (mask << x)) & limit
    return (mask >> target) & 1 == 1


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, cap = data[0], data[1]
    weights = data[2:2 + 2 * n:2]
    values = data[3:2 + 2 * n:2]
    best, chosen = knapsack_01_and_reconstruct(weights, values, cap)
    sys.stdout.write(f"{best}\n")
    sys.stdout.write(" ".join(str(i + 1) for i in chosen) + "\n")


if __name__ == "__main__":
    main()
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Sweeping forward in 0/1 Knapsack | Item gets counted multiple times; answer exceeds optimal | Always iterate `range(cap, w - 1, -1)` for 0/1 |
| Initializing `dp` to `0` for **exact** weight | Unreachable intermediate weights produce fake valid sums | Initialize `dp = [-INF] * (cap + 1); dp[0] = 0` and skip `dp[c - w] == -INF` |
| Unbounded Knapsack counting **combinations vs. permutations** | Outer loop over `c` counts ordered sequences; outer loop over `items` counts unordered multisets | Put `for item` outside for combinations (Coin Change II); `for c` outside for ordered ways |
| Missing `limit` mask in Python bitset | Integer grows to $\sum x_i$ bits even when `target` is small | Apply `& ((1 << (target + 1)) - 1)` inside the loop |
| Negative item weights | Backward sweep reads already-updated indices when $w_i < 0$ | Use a separate `ndp` array or sweep ascending for negative $w_i$ |

| Variant | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| 0/1 Knapsack | $O(NW)$ | $O(W)$ | $N \le 10^3,\; W \le 10^5$ |
| Unbounded Knapsack | $O(NW)$ | $O(W)$ | $N \le 10^3,\; W \le 10^5$ |
| Bounded Knapsack (Binary Splitting) | $O(NW \log C)$ | $O(W)$ | $N \le 200,\; W \le 10^4,\; C \le 10^5$ |
| Value-Indexed Knapsack | $O(N \sum v_i)$ | $O(\sum v_i)$ | $N \le 100,\; W \le 10^9,\; \sum v_i \le 10^5$ |
| Bitset Subset Sum | $O(NS / 64)$ | $O(S / 64)$ | $N \le 2000,\; S \le 2 \times 10^5$ |
