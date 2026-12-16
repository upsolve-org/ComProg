# Complete Search and Backtracking (C++20)

## Intuition and Recognition

Complete search systematically explores every candidate configuration. When input constraints are small, complete search is not a crude fallback—it is the cleanest exact solution, the fastest way to bank olympiad subtasks, and the gold-standard oracle for stress-testing faster algorithms.

Recognize complete search immediately from the constraint ceiling:
- $N \le 10$: all permutations ($10! = 3{,}628{,}800$) via `std::next_permutation` or recursive search.
- $N \le 20$ (up to $22$ in C++): all subsets ($2^{20} = 1{,}048{,}576$) via bitmask loops.
- $N \le 40$: **Meet-in-the-Middle** splitting into two halves of size $20$ ($2 \cdot 2^{20} \approx 2.1 \times 10^6$).
- Constraint satisfaction (grids, $N$-Queens, coloring, exact covers) with strong local constraints: **Backtracking with early pruning**.

## Mathematical Foundation and Invariants

### 1. Integer-to-Subset Bijection (Bitmasks)

Every subset $S \subseteq \{0, 1, \dots, N - 1\}$ corresponds bijectively to an integer `mask` in $[0, 2^N - 1]$ where bit $i$ (`(mask >> i) & 1`) equals $1$ iff $i \in S$. One flat loop `for (int mask = 0; mask < (1 << n); mask++)` visits every subset with zero call-stack overhead.

### 2. Backtracking Restoration Invariant

Instead of passing copies of large vectors by value into every recursive call ($O(N)$ copy per node), backtracking mutates shared state and obeys one ironclad invariant:

> **Make–Recurse–Undo Invariant:** Every modification made to shared state before calling `dfs(depth + 1)` must be exactly reversed immediately after `dfs(depth + 1)` returns, so sibling branches always observe an identical clean state.

### 3. Diagonal Index Invariants in $N$-Queens

Placing exactly one queen per row collapses $\binom{N^2}{N}$ board choices down to at most $N!$ permutations. Each conflict check runs in $O(1)$ using three invariants for cell `(row, col)`:
- **Column:** `col` $\in [0, N - 1]$.
- **Falling diagonal (`\`):** stepping down-right keeps `row - col` constant. Shifting by `+ N` maps `row - col` into $[1, 2N - 1]$ (non-negative index).
- **Rising diagonal (`/`):** stepping down-left keeps `row + col` constant in $[0, 2N - 2]$.

### 4. Meet-in-the-Middle Complexity Reduction

For $N \le 40$, enumerating $2^{40} \approx 1.1 \times 10^{12}$ subsets is impossible. Split the array into halves $L$ (size $\lfloor N/2 \rfloor \le 20$) and $R$ (size $\lceil N/2 \rceil \le 20$). Compute all $2^{|L|}$ subset sums of $L$ and all $2^{|R|}$ subset sums of $R$ in $O(2^{N/2})$ each, sort the right half in $O(N \cdot 2^{N/2})$, and match every `s` in `leftSums` against `target - s` using `equal_range` (or two pointers) in $O(N \cdot 2^{N/2})$ total!

## Step-by-Step Worked Dry Run: 4-Queens Search Tree with Pruning

Trace $N = 4$ placing one queen per row (`row = 0..3`):

| Step | State `(row, col)` | Active Queens | Decision & Invariant Check |
|---|---|---|---|
| 1 | `(0, 0)` | `[(0,0)]` | Mark col `0`, falling `4`, rising `0`; recurse `row = 1` |
| 2 | `(1, 0), (1, 1)` | `[(0,0)]` | Blocked (`col=0`; `falling=4`) |
| 3 | `(1, 2)` | `[(0,0), (1,2)]` | Valid -> mark and recurse `row = 2` |
| 4 | `(2, 0..3)` | `[(0,0), (1,2)]` | All 4 columns attacked (`col=0`, `rising=3`, `col=2`, `falling=3`) -> **prune & backtrack** |
| 5 | Undo `(1, 2)`, try `(1, 3)` | `[(0,0), (1,3)]` | Valid -> recurse `row = 2`, place `(2, 1)`, `row = 3` all blocked -> backtrack to `(0, 0)` |
| 6 | Undo `(0, 0)`, try `(0, 1)` | `[(0,1)]` | Valid -> `(1, 3)` -> `(2, 0)` -> `(3, 2)` -> **`row == 4`: Solution #1!** |
| 7 | Undo `(0, 1)`, try `(0, 2)` | `[(0,2)]` | Symmetric path `(0, 2) -> (1, 0) -> (2, 3) -> (3, 1)` -> **`row == 4`: Solution #2!** |

Pruning cuts the search from $4^4 = 256$ placements down to 16 explored partial boards.

## Clean Reference Implementations

### 1. $N$-Queens Backtracking (Array Invariants + Fast Bitmask Variant)

```cpp
#include <bits/stdc++.h>
using namespace std;

int n;
long long ways = 0;
vector<char> usedCol, falling, rising;

void place(int row) {
    if (row == n) {
        ways++;
        return;
    }
    for (int col = 0; col < n; col++) {
        int f = row - col + n;
        int r = row + col;
        if (usedCol[col] || falling[f] || rising[r]) continue;
        usedCol[col] = falling[f] = rising[r] = 1;
        place(row + 1);
        usedCol[col] = falling[f] = rising[r] = 0;  // undo before next column
    }
}

long long solveBitmask(int cols, int d1, int d2, int fullMask) {
    if (cols == fullMask) return 1;
    long long res = 0;
    int avail = fullMask & ~(cols | d1 | d2);
    while (avail) {
        int bit = avail & -avail;  // isolate lowest legal column bit
        avail -= bit;
        res += solveBitmask(cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1, fullMask);
    }
    return res;
}

int main() {
    cin >> n;
    usedCol.assign(n, 0);
    falling.assign(2 * n, 0);
    rising.assign(2 * n, 0);
    place(0);
    cout << ways << '\n';
}
```

### 2. Permutation Search with `std::next_permutation` ($N \le 10$)

Always **sort first** so `next_permutation` starts at the lexicographically smallest permutation and visits every distinct permutation exactly once (automatically handling duplicates!):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> p(n);
    for (auto& x : p) cin >> x;
    sort(p.begin(), p.end());

    long long count = 0;
    do {
        count++;
        // Evaluate current permutation p
    } while (next_permutation(p.begin(), p.end()));

    cout << count << '\n';
}
```

### 3. Bitmask Subset DP ($O(2^N)$, Eliminating the Inner $O(N)$ Loop)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    int totalMasks = 1 << n;
    vector<long long> sum(totalMasks, 0);
    long long matches = 0;
    for (int mask = 0; mask < totalMasks; mask++) {
        if (mask > 0) {
            int bit = countr_zero((unsigned)mask);  // C++20 lowest set bit index
            sum[mask] = sum[mask ^ (1 << bit)] + a[bit];
        }
        if (sum[mask] == target) matches++;
    }
    cout << matches << '\n';
}
```

### 4. Meet-in-the-Middle Subset Sum Count ($N \le 40$)

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<long long> buildSubsetSums(const vector<long long>& v) {
    vector<long long> sums = {0};
    sums.reserve(1ULL << v.size());
    for (long long x : v) {
        int cur = (int)sums.size();
        for (int i = 0; i < cur; i++) sums.push_back(sums[i] + x);
    }
    return sums;
}

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    int mid = n / 2;
    vector<long long> leftPart(a.begin(), a.begin() + mid);
    vector<long long> rightPart(a.begin() + mid, a.end());

    auto leftSums = buildSubsetSums(leftPart);
    auto rightSums = buildSubsetSums(rightPart);
    sort(rightSums.begin(), rightSums.end());

    long long ways = 0;
    for (long long s : leftSums) {
        long long need = target - s;
        auto [lo, hi] = equal_range(rightSums.begin(), rightSums.end(), need);
        ways += (hi - lo);
    }
    cout << ways << '\n';
}
```

## Key Patterns and Contest Variations

1. **Iterating all submasks of every bitmask in $O(3^N)$ total:**
   ```cpp
   for (int mask = 0; mask < (1 << n); mask++) {
       for (int sub = mask; ; sub = (sub - 1) & mask) {
           // process sub
           if (sub == 0) break;
       }
   }
   ```
   Across all $2^N$ masks, each of the $N$ bits has 3 possible states (absent from `mask`, in `mask \ sub`, or in `sub`), giving $\sum_{k=0}^N \binom{N}{k} 2^k = 3^N$ total inner iterations—feasible up to $N = 15$ ($3^{15} \approx 1.43 \times 10^7$).
2. **Branch-and-bound pruning with suffix upper bounds.** Sort items descending and precompute `suffixSum[idx]`. Inside `dfs(idx, cur)`, immediately `return` whenever `cur + suffixSum[idx] <= best` (cannot beat current best) or `cur > limit`.
3. **Most Restricted Variable (MRV) ordering.** In grid puzzles (Sudoku, Latin squares, Hamiltonian paths), always branch next on the undecided cell with the fewest legal choices; forced cells (1 choice) do not branch at all.
4. **Canonical symmetry breaking.** When partitioning items into $K$ identical bins or coloring with interchangeable colors, allow assigning the first unused color only once (skipping symmetrical re-labelings cuts the search tree by up to $K!$).

## Common Pitfalls and Edge-Case Traps

- **Omitting the undo line after recursion.** Leaving `usedCol[col] = 1` permanently blocks that column for every later branch and silently undercounts valid solutions (WA).
- **Shift overflow `1 << n` when $n \ge 31$.** `1` is a 32-bit signed `int`, so `1 << 31` is undefined behavior! Always write `1LL << n` or `1ULL << n` whenever $n \ge 31$.
- **Forgetting `sort()` before `next_permutation`.** `next_permutation` stops at the descending permutation; starting from an unsorted array skips every permutation lexicographically smaller than the initial order!
- **Infinite loop in submask iteration (`for (int sub = mask; sub >= 0; sub = (sub - 1) & mask)`).** When `sub == 0`, `(0 - 1) & mask == mask`, wrapping back to `mask` forever! Always break explicitly when `sub == 0` (or process `sub = 0` separately after `for (int sub = mask; sub > 0; sub = (sub - 1) & mask)`).
- **Using `int` for subset-count answers.** For $N = 40$, the number of subsets summing to `0` (e.g., all zeros) is $2^{40} \approx 1.1 \times 10^{12}$, overflowing 32-bit `int`. Always accumulate counts in `long long`.

## Exact Time and Space Complexity Table

| Technique | Time Complexity | Space Complexity | Practical C++20 Limit |
|---|---|---|---|
| Pair / Triple loops | $O(N^2)$ / $O(N^3)$ | $O(1)$ extra | $N \le 5000$ / $N \le 500$ |
| Bitmask subset loop | $O(N \cdot 2^N)$ | $O(1)$ extra | $N \le 22$ |
| Bitmask subset DP (`countr_zero`) | $O(2^N)$ | $O(2^N)$ | $N \le 24$ |
| All submasks of all masks | $O(3^N)$ | $O(2^N)$ | $N \le 15$ |
| `next_permutation` | $O(N \cdot N!)$ | $O(N)$ | $N \le 11$ |
| $N$-Queens (array / bitmask) | $O(N!)$ worst, heavily pruned | $O(N)$ | $N \le 15$ / $N \le 17$ |
| Meet-in-the-Middle (`sort` + `equal_range`) | $O(N \cdot 2^{N/2})$ | $O(2^{N/2})$ | $N \le 42$ |
