# Module 03: Two Pointers and Sliding Window

Two pointers and sliding windows turn naive $O(N^2)$ searches over pairs or contiguous subarrays into linear $O(N)$ scans. Instead of restarting an inner loop from scratch for every outer index, you maintain two indices whose movement is strictly monotone across the input.

The code for a two-pointer or sliding-window solution is usually 10 to 20 lines long. The real work is proving that monotonicity holds so that advancing a pointer never skips an optimal answer.

## Intuition and Recognition

Most linear-time two-pointer problems fall into four structural patterns:

1. **Opposite-end converging pointers (`left = 0`, `right = N - 1`):** Used on a sorted array (or a symmetric structure such as a palindrome or container heights). At each step, comparing `arr[left]` and `arr[right]` against the objective strictly eliminates either `left` or `right` from all future pairs.
2. **Same-direction chase (`left = 0`, `right = 0`):** Both indices start at the left end and move right. Used when pairing elements within a bounded distance on a sorted array, or when partitioning into valid contiguous segments.
3. **Two-stream merge (`i = 0` in `A`, `j = 0` in `B`):** Used when combining two already-sorted sequences or counting cross-array pairs $(i, j)$ in $O(N + M)$.
4. **Sliding windows (fixed-size and variable-size):** A contiguous range `[L, R]` moves across an array while maintaining an incremental aggregate (sum, distinct count, frequency table, or window extremum via a monotonic deque).

Before writing a single line of code, check the **Good Segment property** of your validity predicate $P(L, R)$:

- **Downward-closed (for longest valid window and counting at-most subarrays):** If segment $[L, R]$ is valid, then every subsegment $[L', R'] \subseteq [L, R]$ is also valid. Equivalently, shrinking $L$ forward can only fix a violated window, never break a valid one. Examples: sum $\le S$ with non-negative elements, at most $K$ distinct values, at most $K$ mismatched characters.
- **Upward-closed (for shortest covering window):** If segment $[L, R]$ is valid, then every supersegment $[L', R'] \supseteq [L, R]$ is also valid. Equivalently, expanding $R$ forward can only fix an invalid window, and once valid, you shrink $L$ as far as possible while validity holds. Examples: sum $\ge S$ with non-negative elements, containing all required characters of a pattern $T$.

## Why Non-Negativity Is Required for Variable Sum Windows

Consider the problem: find the longest contiguous subarray with sum at most $S$.

When every element satisfies $a[i] \ge 0$, adding $a[R]$ never decreases the window sum and removing $a[L]$ never increases it:

$$\sum_{i=L+1}^{R} a[i] = \sum_{i=L}^{R} a[i] - a[L] \le \sum_{i=L}^{R} a[i]$$

Therefore, if $[L, R]$ exceeds $S$, no extension $[L, R']$ with $R' > R$ can ever have sum $\le S$ either. Discarding $L$ permanently is mathematically safe.

If **negative numbers are allowed**, both directions break:

- Suppose $a = [4, 2, -5, 1, 1]$ and $S = 3$.
- At $R = 1$, window $[0, 1] = [4, 2]$ has sum $6 > 3$. A variable sliding window shrinks $L$ to $1$ (sum $2$) or further.
- By discarding $L = 0$, the algorithm completely misses $[0, 4] = [4, 2, -5, 1, 1]$, which has total sum $3 \le 3$ and length $5$.

Because a future negative number can pull an oversized sum back below $S$, the predicate is no longer downward-closed. When negative values appear in subarray sum problems, switch tools:

- **Longest/shortest subarray with sum $\le S$ or $\ge S$ (with negatives):** Prefix sums $P[i] = \sum_{k < i} a[k]$ combined with a monotonic deque (for shortest with sum $\ge S$), or coordinate compression + Fenwick tree / sorted prefix-minimum array with binary search (for longest with sum $\le S$).
- **Count subarrays with exact sum $= S$ (with negatives):** Prefix sums + hash map counting occurrences of $P[R + 1] - S$.

## Formal Amortized Complexity Proof

A variable sliding window has a `while` loop nested inside a `for` loop, which superficially looks like $O(N^2)$. To prove it is strictly $O(N)$, track the total number of pointer increments across the entire execution.

Define the potential function:

$$\Phi(L, R) = L + R$$

- Initially $L = 0$ and $R = 0$, so $\Phi = 0$.
- The outer `for` loop increments $R$ exactly $N$ times (from $0$ to $N$).
- The inner `while` loop increments $L$ only when $L \le R$ (or at most up to $R + 1$, where the window becomes empty with sum $0$). Crucially, $L$ **never decreases**.
- At termination, $R \le N$ and $L \le N$, so $\Phi_{\text{final}} \le 2N$.

Since every iteration of the inner `while` loop strictly increases $L$ by $1$, the inner loop body executes **at most $N$ times across the entire run**, not $N$ times per outer iteration. Combined with the $N$ steps of $R$, the total number of pointer movements is at most $2N$. If each window insert and remove takes $O(1)$ time, the overall time complexity is $\Theta(N)$.

For opposite-end pointers starting at `left = 0` and `right = N - 1`, the gap `right - left` begins at $N - 1$ and strictly decreases by at least $1$ on every iteration while `left < right`. Thus the loop terminates in at most $N - 1$ steps.

## Worked Dry Run: Longest Subarray Within a Budget

Given `a = [2, 1, 3, 2, 4, 1, 3]` (all non-negative) and `budget = 5`, find the length of the longest contiguous subarray with sum at most `5`.

```python
def longest_at_most(a, budget):
    left = 0
    total = 0
    best = 0
    for right, x in enumerate(a):
        total += x                    # expand window to include a[right]
        while total > budget:         # shrink until invariant total <= budget holds
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best


print(longest_at_most([2, 1, 3, 2, 4, 1, 3], 5))  # Output: 2
```

Trace every step of `right`, the shrinking moves of `left`, the live window `[left..right]`, `total`, and `best`:

| Step (`right`) | Entering `a[right]` | Pre-shrink `total` | Shrink moves (`left` advances) | Post-shrink `[L..R]` | Post-shrink `total` | Window len | `best` |
| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | `2` | 2 | none | `[0..0]` = `[2]` | 2 | 1 | 1 |
| 1 | `1` | 3 | none | `[0..1]` = `[2, 1]` | 3 | 2 | 2 |
| 2 | `3` | 6 | pop `a[0]=2` (`L`: 0 -> 1) | `[1..2]` = `[1, 3]` | 4 | 2 | 2 |
| 3 | `2` | 6 | pop `a[1]=1` (`L`: 1 -> 2) | `[2..3]` = `[3, 2]` | 5 | 2 | 2 |
| 4 | `4` | 9 | pop `a[2]=3`, `a[3]=2` (`L`: 2 -> 4) | `[4..4]` = `[4]` | 4 | 1 | 2 |
| 5 | `1` | 5 | none | `[4..5]` = `[4, 1]` | 5 | 2 | 2 |
| 6 | `3` | 8 | pop `a[4]=4` (`L`: 4 -> 5) | `[5..6]` = `[1, 3]` | 4 | 2 | 2 |

Observe the pointer totals: `right` stepped $7$ times and `left` stepped $5$ times ($12 \le 2 \times 7$ total moves). Even though step 4 ran the inner `while` loop twice, steps 0, 1, and 5 ran it zero times.

## Counting Valid Subarrays and the Exact-K Reduction

When a validity predicate is downward-closed (every subsegment of a valid window is valid), once `left` is the smallest index such that `[left..right]` is valid, **every** starting index $s \in [\text{left}, \text{right}]$ produces a valid subarray $[s..\text{right}]$ ending at `right`.

How many such starting indices exist?

$$\text{right} - \text{left} + 1$$

Because every subarray has a unique right endpoint `right`, summing `right - left + 1` over all `right` from `0` to `N - 1` counts every valid subarray in the entire array **exactly once**. Note that when `left == right + 1` (an empty window, e.g., when a single element violates the constraint), `right - left + 1 = 0`, contributing zero subarrays automatically.

What if a problem asks for subarrays with **exact** count $K$ (for instance, *exactly $K$ distinct elements*, or *exactly $K$ odd numbers*)? The predicate "distinct count equals $K$" is **not** monotone: shrinking a window with $K$ distinct elements might drop it to $K - 1$, while expanding might raise it to $K + 1$.

The standard Gold-level trick is set subtraction via two downward-closed calls:

$$\text{exact}(K) = \text{atMost}(K) - \text{atMost}(K - 1)$$

Since every subarray with $\le K$ distinct elements has either exactly $K$ or at most $K - 1$ distinct elements, subtracting the two monotone counts isolates the exact-$K$ subarrays in $O(N)$ time. Always guard $\text{atMost}(k)$ to return `0` immediately when $k \le 0$.

## Python Implementation and Performance Notes

1. **Frequency tables in sliding windows:** Use `collections.defaultdict(int)` (or a plain `list` of size $V + 1$ when values are small non-negative integers $0 \le a[i] \le V \le 10^6$). Avoid calling `del freq[x]` repeatedly on a `dict` unless you specifically need `len(freq)` to equal the distinct count; tracking an integer `distinct` counter alongside `freq[x]` avoids hash-table resize/tombstone overhead and is noticeably faster in CPython.
2. **Fixed-size window updates:** Never slice and re-sum `sum(a[i - k + 1 : i + 1])` inside the loop — slicing costs $O(K)$ per step, degrading $O(N)$ to $O(NK)$. Always maintain a running sum `window_sum += a[i] - a[i - k]`.
3. **Sliding-window extremum (min/max over length $K$):** A running sum cannot compute a window maximum when elements leave. Use a `collections.deque` storing candidate indices in monotone order to achieve $O(N)$ instead of $O(N \log K)$ with a heap.

## Common Pitfalls and Edge Cases

- **Negative values in variable sum windows:** Breaks monotonicity; verify $a[i] \ge 0$ in the constraints before applying two pointers.
- **Single element larger than budget:** If $a[R] > S$ and $S \ge 0$, the inner loop shrinks `L` all the way to `R + 1`, leaving `total = 0` and an empty window of length `0`. Writing `while total > budget:` without extra bounds works safely *only* if `budget >= 0` (since empty sum `0 <= budget` terminates the loop). If `budget < 0` is possible, guard with `while left <= right and total > budget:`.
- **Self-pairing in opposite-end pointers:** Always loop `while left < right:`, never `while left <= right:`, when pairs must use two distinct indices.
- **Off-by-one in `atMost(0)`:** When calling `at_most(k) - at_most(k - 1)` with `k = 0`, `k - 1 = -1`. Without `if k <= 0: return 0`, the inner `while distinct > -1:` loops past the end of the array and raises `IndexError`.
- **Forgetting to sort (or losing original indices):** Opposite-end 2-Sum requires sorted order. If the problem asks for original 1-based indices, sort `(value, original_index)` pairs rather than bare values.

## Complexity Summary

| Pattern | Time Complexity | Extra Space | Key Requirement |
| :--- | :---: | :---: | :--- |
| Opposite-end 2-Sum (sorted) | $O(N)$ | $O(1)$ | Input sorted (add $O(N \log N)$ if unsorted) |
| 3-Sum (sort + inward scan) | $O(N^2)$ | $O(1)$ to $O(N)$ | Sort first; skip duplicate anchors |
| Two-stream merge | $O(N + M)$ | $O(N + M)$ | Both streams individually sorted |
| Fixed-length window sum | $O(N)$ | $O(1)$ | Invertible aggregate (sum, XOR, counts) |
| Fixed-length window max/min (deque) | $O(N)$ | $O(K)$ | Monotonic candidate deque |
| Variable longest / at-most-$K$ window | $O(N)$ | $O(1)$ to $O(U)$ | Downward-closed predicate ($a[i] \ge 0$ for sum) |
| Variable shortest covering window | $O(N)$ | $O(U)$ | Upward-closed predicate |
| Exact-$K$ via `atMost(K) - atMost(K-1)` | $O(N)$ | $O(U)$ | Guard $K \le 0 \implies 0$ |

## Included Source Files

- `two_pointers_templates.md` — Opposite-end 2-Sum and 3-Sum, same-direction chase, two-stream merge, formal proofs, and dry runs.
- `sliding_window_templates.md` — Fixed-length windows, monotonic deque maximum, variable longest/shortest covering windows, and exact-$K$ distinct reduction.
