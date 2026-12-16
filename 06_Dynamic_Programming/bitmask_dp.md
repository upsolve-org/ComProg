# Bitmask DP, Submask Enumeration, and SOS DP

When $N \le 20$, every subset $S \subseteq \{0, 1, \dots, N - 1\}$ fits inside a single integer `mask` $\in [0, 2^N - 1]$ where bit $i$ is $1$ iff element $i \in S$. Bitmask DP replaces factorial $O(N!)$ permutation search with exponential $O(N^2 2^N)$ or $O(3^N)$ DP, and **Sum Over Subsets (SOS) DP** collapses $O(3^B)$ subset aggregation down to $O(B \cdot 2^B)$ for $B \le 22$.

---

## 1. State Design Framework: Held-Karp TSP, Submask Partition, and SOS DP

| Component | Held-Karp TSP ($O(N^2 2^N)$) | Submask Partition DP ($O(3^N)$) | SOS DP ($O(B \cdot 2^B)$) |
|---|---|---|---|
| **State** | $dp[\text{mask}][u]$: min cost to visit set `mask` starting at $0$ and ending at $u$ | $dp[\text{mask}]$: min cost / ways to partition `mask` into valid groups | $dp[b][\text{mask}]$: sum of $A[\text{sub}]$ over $\text{sub} \subseteq \text{mask}$ agreeing with `mask` on bits $\ge b$ |
| **Base Case** | $dp[1][0] = 0$, others $+\infty$ | $dp[0] = 0$, others $+\infty$ | $dp[0][\text{mask}] = A[\text{mask}]$ |
| **Transition** | Push to $v \notin \text{mask}$: $dp[\text{mask} \mid 2^v][v] \xleftarrow{\min} dp[\text{mask}][u] + w(u, v)$ | Pull over non-empty $\text{sub} \subseteq \text{mask}$: $dp[\text{mask}] = \min(dp[\text{mask} \oplus \text{sub}] + \text{cost}[\text{sub}])$ | If bit $b$ of `mask` is $1$: $dp[\text{mask}] \mathrel{+}= dp[\text{mask} \oplus 2^b]$ |
| **Evaluation Order** | Increasing `mask` from $1$ to $2^N - 1$ (since $\text{mask} \mid 2^v > \text{mask}$) | Increasing `mask` from $1$ to $2^N - 1$ | Outer $b = 0 \dots B - 1$, inner `mask` $= 0 \dots 2^B - 1$ |
| **Answer** | $\min_{u} (dp[2^N - 1][u] + w(u, 0))$ | $dp[2^N - 1]$ | $dp[\text{mask}] = \sum_{\text{sub} \subseteq \text{mask}} A[\text{sub}]$ |
| **Reconstruction** | Store `parent[mask][u] = prev_u`; walk back from winning last city | Store `best_sub[mask]`; peel `mask ^= best_sub[mask]` | Transform table (no path to reconstruct) |

---

## 2. Held-Karp Traveling Salesperson Problem ($O(N^2 2^N)$)

For a closed Hamiltonian cycle on $N$ cities, any tour visits city $0$, so **fix the start city at $0$** to avoid an $N\times$ redundancy. Every mask with bit $0$ set is a valid partial tour.

- **Key Optimization:** Always guard `if dp[mask][u] == INF: continue` in Push DP, and loop `mask` starting at `1` stepping by `2` (so bit $0$ is always $1$).
- **Memory Layout in Python:** Flattening `dp` or keeping `dp[mask]` as a list of length $N$ keeps cache locality clean. For $N \le 18$, $N \cdot 2^N \approx 4.7 \times 10^6$ states.

---

## 3. Submask Enumeration: Exact Proof of $O(3^N)$

Many grouping/partition problems need to iterate over every non-empty submask `sub` of every `mask` $\in [0, 2^N - 1]$:

```python
sub = mask
while sub > 0:
    # process sub and complement (mask ^ sub)
    sub = (sub - 1) & mask
```

**Why does `sub = (sub - 1) & mask` visit all submasks strictly in descending order?**
Subtracting `1` clears the lowest set bit of `sub` and turns all lower bits into `1`. Masking with `& mask` clears every bit not present in `mask`, leaving the largest valid submask strictly smaller than `sub`.

**Proof That Total Iterations Equal $3^N$:**
Consider all ordered pairs $(\text{mask}, \text{sub})$ with $\text{sub} \subseteq \text{mask} \subseteq \{0, \dots, N - 1\}$. Each bit position $i \in \{0, \dots, N - 1\}$ independently falls into exactly **one of 3 states**:
1. $i \notin \text{mask}$ (bit is `0` in both)
2. $i \in \text{mask},\; i \notin \text{sub}$ (bit is `1` in `mask`, `0` in `sub`)
3. $i \in \text{sub}$ (bit is `1` in both)

Equivalently, grouping by popcount $k = |\text{mask}|$ and applying the Binomial Theorem:
$$\sum_{\text{mask}=0}^{2^N - 1} 2^{\text{popcount}(\text{mask})} = \sum_{k=0}^{N} \binom{N}{k} 2^k = (1 + 2)^N = 3^N$$

For $N = 15$, $3^{15} \approx 1.43 \times 10^7$ (fast). For $N = 20$, $3^{20} \approx 3.49 \times 10^9$ (too slow — use SOS DP instead!).

---

## 4. Sum Over Subsets (SOS) DP ($O(B \cdot 2^B)$)

**Problem:** Given an array $A[0 \dots 2^B - 1]$, compute for every `mask` $\in [0, 2^B - 1]$:
$$F[\text{mask}] = \sum_{\text{sub} \subseteq \text{mask}} A[\text{sub}]$$

**Dimension-by-Dimension DP:** Treat `mask` as a point in the $B$-dimensional Boolean hypercube $\{0, 1\}^B$. Build the prefix sum **one dimension (bit $b$) at a time**:
- Define $dp[b][\text{mask}]$ as the sum of $A[\text{sub}]$ over all `sub` $\subseteq$ `mask` that can differ from `mask` **only on bits $0, 1, \dots, b - 1$**.
- Base case ($b = 0$): no bits may differ, so $dp[0][\text{mask}] = A[\text{mask}]$.
- Adding dimension $b$:
  - If bit $b$ of `mask` is `0`, `sub` must also have bit $b = 0$: $dp[b+1][\text{mask}] = dp[b][\text{mask}]$.
  - If bit $b$ of `mask` is `1`, `sub` can have bit $b = 1$ (already summed in $dp[b][\text{mask}]$) OR bit $b = 0$ (summed in $dp[b][\text{mask} \oplus 2^b]$):
    $$dp[b+1][\text{mask}] = dp[b][\text{mask}] + dp[b][\text{mask} \oplus 2^b]$$
- **Why In-Place 1D Update Is Safe:** In iteration $b$, `dp[mask]` with bit $b = 1$ reads `dp[mask ^ (1 << b)]`, which has bit $b = 0$ and is **never modified** during iteration $b$! Thus the inner `mask` loop can run in any order in $O(2^B)$ space!

**Dual Variants (One-Line Changes):**
- **Sum Over Supersets** ($\sum_{\text{sup} \supseteq \text{mask}} A[\text{sup}]$): when bit $b$ is `1`, add `dp[mask]` into `dp[mask ^ (1 << b)]`.
- **Inverse SOS (Möbius Inversion on Subsets):** Given $F$, recover $A$ by replacing `+=` with `-=`.

---

## 5. Worked Dry Runs

### Dry Run A: Held-Karp TSP on 3 Cities
Cost matrix: $w(0,1)=2, w(1,0)=2, w(0,2)=9, w(2,0)=9, w(1,2)=3, w(2,1)=3$.

| `mask` (binary) | Visited Set | $dp[\text{mask}][0]$ | $dp[\text{mask}][1]$ | $dp[\text{mask}][2]$ |
|---|---|---|---|---|
| `001` ($1$) | $\{0\}$ | $0$ | $\infty$ | $\infty$ |
| `011` ($3$) | $\{0, 1\}$ | $\infty$ | $0 + w(0,1) = 2$ | $\infty$ |
| `101` ($5$) | $\{0, 2\}$ | $\infty$ | $\infty$ | $0 + w(0,2) = 9$ |
| `111` ($7$) | $\{0, 1, 2\}$ | $\infty$ | $9 + w(2,1) = 12$ | $2 + w(1,2) = 5$ |

Closing the cycle back to $0$: $\min(12 + w(1,0),\; 5 + w(2,0)) = \min(14, 14) = 14$ via tour $0 \to 1 \to 2 \to 0$.

### Dry Run B: SOS DP on $B = 3$ (`A = [1, 2, 3, 4, 5, 6, 7, 8]`)

| Bit Dimension | `000` | `001` | `010` | `011` | `100` | `101` | `110` | `111` |
|---|---|---|---|---|---|---|---|---|
| Initial ($b=0$) | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ | $8$ |
| After bit $0$ | $1$ | $3$ | $3$ | $7$ | $5$ | $11$ | $7$ | $15$ |
| After bit $1$ | $1$ | $3$ | $4$ | $10$ | $5$ | $11$ | $12$ | $26$ |
| After bit $2$ | $1$ | $3$ | $4$ | $10$ | $6$ | $14$ | $16$ | $36$ |

Verify `F[101]` ($5$): submasks of `101` are `{000, 001, 100, 101}` with $A$-values $1 + 2 + 5 + 6 = 14$. Exact match!

---

## 6. Clean Python 3 / PyPy3 Implementation

```python
import sys


def tsp_held_karp_reconstruct(dist):
    n = len(dist)
    if n <= 1:
        return 0, [0]
    INF = 10**18
    full = 1 << n
    dp = [[INF] * n for _ in range(full)]
    parent = [[-1] * n for _ in range(full)]
    dp[1][0] = 0

    for mask in range(1, full, 2):
        row = dp[mask]
        for u in range(n):
            cur = row[u]
            if cur == INF:
                continue
            du = dist[u]
            # Iterate only over unset bits of mask
            rem = (full - 1) ^ mask
            while rem:
                low = rem & -rem
                v = low.bit_length() - 1
                nmask = mask | low
                cand = cur + du[v]
                if cand < dp[nmask][v]:
                    dp[nmask][v] = cand
                    parent[nmask][v] = u
                rem ^= low

    best_cost = INF
    last = -1
    last_row = dp[full - 1]
    for u in range(1, n):
        cand = last_row[u] + dist[u][0]
        if cand < best_cost:
            best_cost = cand
            last = u

    tour = [0]
    mask = full - 1
    cur = last
    while cur != -1:
        tour.append(cur)
        prev = parent[mask][cur]
        mask ^= 1 << cur
        cur = prev
    tour.reverse()
    return best_cost, tour


def min_partition_submask_dp(n, valid_cost):
    """valid_cost[mask] = cost of grouping 'mask' into one block (INF if invalid). O(3^N)."""
    INF = 10**18
    full = 1 << n
    dp = [INF] * full
    dp[0] = 0
    for mask in range(1, full):
        best = valid_cost[mask]
        sub = (mask - 1) & mask
        while sub > 0:
            cand = dp[mask ^ sub] + valid_cost[sub]
            if cand < best:
                best = cand
            sub = (sub - 1) & mask
        dp[mask] = best
    return dp[full - 1]


def sos_subset_sum(a, bits):
    """Returns F[mask] = sum_{sub subseteq mask} a[sub] in O(bits * 2^bits)."""
    dp = list(a)
    size = 1 << bits
    for b in range(bits):
        step = 1 << b
        for mask in range(size):
            if mask & step:
                dp[mask] += dp[mask ^ step]
    return dp


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    dist = [data[1 + i * n:1 + (i + 1) * n] for i in range(n)]
    cost, tour = tsp_held_karp_reconstruct(dist)
    sys.stdout.write(f"{cost}\n")
    sys.stdout.write(" ".join(map(str, tour)) + "\n")


if __name__ == "__main__":
    main()
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Putting `for mask` outside `for b` in SOS DP | Overcounts submasks with multiple differing bits (e.g., `000` counted twice in `011`) | **Bit dimension $b$ MUST be the outer loop**, `mask` inner |
| Starting submask loop with `sub = 0` or omitting termination | Infinite loop because `(0 - 1) & mask == mask` | Loop `while sub > 0:` and handle `sub = 0` outside if needed |
| Operator precedence with bitwise `&` and `==` | `mask & (1 << i) == 0` parses as `mask & ((1 << i) == 0)` in Python/C++! | Always parenthesize `(mask & (1 << i)) == 0` |
| Not skipping unreachable `INF` states in TSP | Wastes time on invalid `(mask, u)` pairs and risks `INF + w` bugs | Guard `if dp[mask][u] == INF: continue` |
| Forgetting bit 0 fixed in TSP | Loops over $2^N$ masks instead of $2^{N-1}$, doubling runtime | Step `mask` by 2 starting from `1` |

| Technique | Time Complexity | Space Complexity | Practical Limit |
|---|---|---|---|
| Subset Enumeration (1D Bitmask DP) | $O(N \cdot 2^N)$ | $O(2^N)$ | $N \le 22$ |
| Held-Karp TSP | $O(N^2 \cdot 2^N)$ | $O(N \cdot 2^N)$ | $N \le 18$--$20$ |
| Submask Partition DP | $O(3^N)$ | $O(2^N)$ | $N \le 15$--$16$ |
| SOS DP / Möbius Inversion | $O(B \cdot 2^B)$ | $O(2^B)$ | $B \le 22$ |
