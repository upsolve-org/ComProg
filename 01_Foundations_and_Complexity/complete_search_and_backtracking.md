# Complete Search and Backtracking

## Intuition and Recognition

Complete search (exhaustive search) explores every valid configuration of a problem space. Beginners often dismiss brute force as naive, yet in competitive programming recognizing **when** complete search fits inside the time limit saves huge implementation effort and frequently gives you either the full accepted solution or guaranteed olympiad subtasks and a stress-test oracle.

Recognize complete search immediately from small constraint cues:
- $N \le 10$: all permutations ($10! = 3{,}628{,}800$) or heavily constrained placements.
- $N \le 20$: all subsets ($2^{20} = 1{,}048{,}576$).
- $N \le 40$: split into two halves of size $20$ via **Meet-in-the-Middle** ($2 \cdot 2^{20} \approx 2.1 \times 10^6$).
- Small grid ($R \times C \le 16$ or $9 \times 9$ Sudoku) or constraint satisfaction with heavy pruning: **Backtracking**.

## Mathematical Foundation and Invariants

### 1. Bijection Between Integers and Subsets (Bitmasking)

Every subset $S \subseteq \{0, 1, \dots, N-1\}$ corresponds bijectively to a unique $N$-bit integer $m \in [0, 2^N - 1]$ via:
$$m = \sum_{i \in S} 2^i$$
Element $i$ belongs to $S$ if and only if `(m >> i) & 1 == 1` (equivalently `m & (1 << i) != 0`). Iterating `for mask in range(1 << n):` visits every subset once with zero recursion overhead.

### 2. Backtracking Invariant: Make, Recurse, Undo

Backtracking models a search tree where depth $d$ chooses the $d$-th decision. Instead of copying the entire partial state into every recursive call ($O(N)$ per node), we maintain **shared mutable state** satisfying a strict restoration invariant:

> **Invariant:** Immediately before calling `dfs(depth + 1)`, the shared state reflects the partial assignment of levels $0 \dots \text{depth}$. Immediately after `dfs(depth + 1)` returns, every mutation made at `depth` is reversed so the state is bit-for-bit identical to before the choice.

### 3. Diagonal Invariants in $N$-Queens

Placing one queen per row reduces the naive $\binom{N^2}{N}$ search space to at most $N!$ placements. To check whether `(row, col)` attacks any previously placed queen in $O(1)$ time instead of scanning $O(N)$ previous queens:
- **Column conflict:** two cells share a column iff `col` is equal.
- **Falling (main) diagonal (`\`):** stepping down-right increments both `row` and `col` by $1$, so `row - col` is invariant! Since `row - col` ranges over $[-(N-1), N-1]$, shifting by `+(N - 1)` (or `+N`) maps it into $[0, 2N - 1]$.
- **Rising (anti) diagonal (`/`):** stepping down-left increments `row` by $1$ and decrements `col` by $1$, so `row + col` is invariant and lies directly in $[0, 2N - 2]$.

### 4. Meet-in-the-Middle Complexity Reduction

Suppose $N \le 40$ and we want to check whether any subset of $A$ sums to $S$. Direct enumeration tests $2^{40} \approx 1.1 \times 10^{12}$ subsets (impossible). Partition $A$ into $L = A[0 \dots \lfloor N/2 \rfloor - 1]$ and $R = A[\lfloor N/2 \rfloor \dots N - 1]$. Enumerate all $2^{|L|}$ subset sums of $L$ and all $2^{|R|}$ subset sums of $R$. Now the problem reduces to checking whether there exist $x \in \text{Sums}(L)$ and $y \in \text{Sums}(R)$ with $x + y = S$, solvable via sorting + binary search / two pointers in $O(N \cdot 2^{N/2})$ (or $O(2^{N/2})$ using merge-style subset generation!).

## Step-by-Step Worked Dry Run: 4-Queens Search Tree with Pruning

Let $N = 4$. We place one queen per row (`row = 0, 1, 2, 3`), tracking `used_col`, `falling` (`row - col + 4`), and `rising` (`row + col`).

| Step | Action | Partial Board (cols by row) | Result / Pruning |
|---|---|---|---|
| 1 | `row=0, col=0` | `[0]` | Place queen at `(0, 0)` |
| 2 | `row=1, col=0,1` | `[0]` | Pruned (col 0 and falling diag `1-1=0`) |
| 3 | `row=1, col=2` | `[0, 2]` | Place queen at `(1, 2)` |
| 4 | `row=2, col=0..3` | `[0, 2]` | `col=0` (col), `col=1` (rising `2+1=3 = 1+2`), `col=2` (col), `col=3` (falling `2-3 = 1-2`). **All pruned -> backtrack!** |
| 5 | Undo `(1, 2)`, try `row=1, col=3` | `[0, 3]` | Place queen at `(1, 3)` |
| 6 | `row=2, col=1` | `[0, 3, 1]` | Valid! Place queen at `(2, 1)` |
| 7 | `row=3, col=0..3` | `[0, 3, 1]` | All 4 cols attacked -> backtrack to `(2, 1)`, then `(1, 3)`, then `(0, 0)` |
| 8 | `row=0, col=1` | `[1]` | Place queen at `(0, 1)` |
| 9 | `row=1, col=3` -> `row=2, col=0` -> `row=3, col=2` | `[1, 3, 0, 2]` | **`row == 4`: Solution #1 found!** |
| 10 | By symmetry (`row=0, col=2`) | `[2, 0, 3, 1]` | **`row == 4`: Solution #2 found!** |

Out of $4^4 = 256$ row-by-row placements (or $4! = 24$ permutations), pruning visits only 16 valid partial states to find both solutions.

## Clean Reference Implementations

### 1. $N$-Queens Backtracking (Array Invariants + Fast Bitmask Variant)

```python
def count_n_queens(n: int) -> int:
    used_col = [False] * n
    falling = [False] * (2 * n)
    rising = [False] * (2 * n)

    def place(row: int) -> int:
        if row == n:
            return 1
        ways = 0
        for col in range(n):
            f = row - col + n
            r = row + col
            if used_col[col] or falling[f] or rising[r]:
                continue
            used_col[col] = falling[f] = rising[r] = True
            ways += place(row + 1)
            used_col[col] = falling[f] = rising[r] = False
        return ways

    return place(0)


def count_n_queens_bitmask(n: int) -> int:
    """Bitmask N-Queens: isolates every legal column bit in O(1) via lowbit."""
    full_mask = (1 << n) - 1

    def dfs(cols: int, diag1: int, diag2: int) -> int:
        if cols == full_mask:
            return 1
        ways = 0
        available = full_mask & ~(cols | diag1 | diag2)
        while available:
            bit = available & -available  # lowest set bit
            available -= bit
            ways += dfs(cols | bit, (diag1 | bit) << 1, (diag2 | bit) >> 1)
        return ways

    return dfs(0, 0, 0)
```

### 2. Iterative Bitmask Subset Enumeration ($N \le 20$)

```python
def subset_sum_exists_bitmask(arr: list[int], target: int) -> bool:
    n = len(arr)
    for mask in range(1 << n):
        total = 0
        for i in range(n):
            if (mask >> i) & 1:
                total += arr[i]
        if total == target:
            return True
    return False
```

**Optimization tip:** Instead of an $O(N \cdot 2^N)$ inner loop over $i$, compute `dp_sum[mask] = dp_sum[mask ^ lowbit] + arr[idx]` in $O(2^N)$ total time—dropping a factor of $N = 20$!

### 3. Backtracking with Branch-and-Bound Pruning (Subset Sum / Knapsack)

```python
def max_subset_sum_at_most(arr: list[int], limit: int) -> int:
    # Sort descending so large choices prune infeasible branches near the root
    items = sorted(arr, reverse=True)
    n = len(items)
    suffix_sum = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        suffix_sum[i] = suffix_sum[i + 1] + items[i]

    best = 0

    def dfs(idx: int, current: int) -> None:
        nonlocal best
        if current > best:
            best = current
        if idx == n or best == limit:
            return
        # Upper-bound prune: even taking every remaining item cannot beat `best`
        if current + suffix_sum[idx] <= best:
            return
        # Branch 1: take items[idx] if feasible
        if current + items[idx] <= limit:
            dfs(idx + 1, current + items[idx])
        # Branch 2: skip items[idx]
        dfs(idx + 1, current)

    dfs(0, 0)
    return best
```

### 4. Meet-in-the-Middle ($N \le 40$)

Count how many subsets of `arr` ($N \le 40$) have sum equal to `target`:

```python
from bisect import bisect_left, bisect_right


def all_subset_sums(nums: list[int]) -> list[int]:
    """Generates all 2^k subset sums in O(2^k) time."""
    sums = [0]
    for x in nums:
        sums.extend(s + x for s in sums)
    return sums


def count_subset_sums_mitm(arr: list[int], target: int) -> int:
    mid = len(arr) // 2
    left_sums = all_subset_sums(arr[:mid])
    right_sums = all_subset_sums(arr[mid:])
    right_sums.sort()

    total = 0
    for s in left_sums:
        need = target - s
        total += bisect_right(right_sums, need) - bisect_left(right_sums, need)
    return total
```

## Key Patterns and Contest Variations

1. **Iterating all submasks of every bitmask in $O(3^N)$ (not $O(4^N)$).**
   To visit every subset `sub` of `mask`, run:
   ```python
   sub = mask
   while True:
       # process sub
       if sub == 0:
           break
       sub = (sub - 1) & mask
   ```
   Across all $2^N$ masks, each element is in one of 3 states (not in `mask`, in `mask` but not `sub`, or in `sub`), so total iterations across all masks is exactly $\sum_{k=0}^N \binom{N}{k} 2^k = 3^N$.
2. **Pruning with Most Restricted Variable (MRV) first.** In Sudoku or graph coloring, always branch on the cell with the fewest remaining legal values. Choosing a forced cell (1 option) collapses the branching factor to 1 instead of multiplying subtrees by 9.
3. **Symmetry breaking.** In $N$-Queens, placing the row-0 queen only in columns $0 \dots \lfloor N/2 \rfloor - 1$ doubles speed (handle the middle column separately when $N$ is odd). In unordered partition problems, force groups to be filled in canonical order so identical partitions are not recounted $k!$ times.
4. **Deduplicating combinations with repeated elements.** Sort the input first; inside the loop at `depth`, skip index `i > start` whenever `arr[i] == arr[i - 1]` so duplicate subsets are never explored twice.

## Common Pitfalls and Edge-Case Traps

- **Forgetting to undo shared state on backtrack.** Every mutation before the recursive call (`used[x] = True`, `path.append(x)`) MUST have a symmetric rollback (`used[x] = False`, `path.pop()`) afterward—even if you return early!
- **Appending a live list reference (`results.append(path)`).** Because `path` is mutated during backtracking, `results` ends up filled with empty lists `[]`. Always append a shallow copy: `results.append(path.copy())`.
- **Missing early feasibility or optimality pruning.** Checking validity only at the leaves turns $N = 12$ Queens from $10^5$ nodes into $12! \approx 4.7 \times 10^8$ nodes (TLE). Always prune as high in the search tree as possible.
- **Unmasked hash table in Meet-in-the-Middle.** On Codeforces, sorting `right_sums` and using `bisect_left`/`bisect_right` (or two pointers) avoids both hash-table memory bloat and anti-hash TLE hacks.
- **Overestimating Python speed on $N = 20$ inner loops.** An $O(N \cdot 2^N)$ bitmask loop in CPython does $2 \times 10^7$ iterations (borderline TLE). Either eliminate the factor of $N$ via DP/SOS or submit under PyPy 3.

## Exact Time and Space Complexity Table

| Technique | Time Complexity | Space Complexity | Practical Python Limit |
|---|---|---|---|
| Pair / Triple enumeration | $O(N^2)$ / $O(N^3)$ | $O(1)$ extra | $N \le 3000$ / $N \le 350$ |
| Bitmask subset scan (inner loop) | $O(N \cdot 2^N)$ | $O(1)$ extra | $N \le 18$ (CPython), $N \le 21$ (PyPy) |
| Bitmask subset DP (`all_subset_sums`) | $O(2^N)$ | $O(2^N)$ | $N \le 22$ |
| All submasks of all masks | $O(3^N)$ | $O(2^N)$ | $N \le 14$ |
| Permutation enumeration (`itertools.permutations`) | $O(N \cdot N!)$ | $O(N)$ | $N \le 10$ |
| $N$-Queens with diagonal pruning | $O(N!)$ worst, far less pruned | $O(N)$ | $N \le 14$ (array), $N \le 15$ (bitmask) |
| Meet-in-the-Middle (sort + bisect) | $O(N \cdot 2^{N/2})$ | $O(2^{N/2})$ | $N \le 40$ |
