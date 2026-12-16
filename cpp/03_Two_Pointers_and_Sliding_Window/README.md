# C++ Module 03: Two Pointers and Sliding Windows

Two pointers and sliding windows reduce naive $O(N^2)$ pair and subarray scans to linear $O(N)$ time by keeping two array indices that move monotonically. In C++20, raw integer indices into a `vector` give tight cache-friendly loops that easily process $N = 10^6$ in a few milliseconds — provided the underlying monotonicity proof actually holds and integer types do not overflow.

## Intuition and Recognition

Four patterns cover almost every two-pointer and sliding-window problem in contests:

1. **Opposite-end converging pointers (`lo = 0`, `hi = n - 1`):** Applied to a sorted `vector`. Comparing `a[lo] + a[hi]` against a target strictly eliminates either `lo` or `hi` from all remaining pairs.
2. **Same-direction chase (`l = 0`, `r = 0`):** Both indices sweep left-to-right. Used for bounded-difference pair counting ($a[r] - a[l] \le D$) and contiguous valid segments.
3. **Two-stream merge (`i` in `a`, `j` in `b`):** Combines or pairs two sorted arrays in $O(N + M)$.
4. **Sliding windows (fixed and variable):** Maintains an incremental aggregate over `[l, r]` — sum, frequency counts, distinct count, or window extremum with `deque<int>`.

Every variable sliding window depends on the **Good Segment property** of its validity predicate $P(l, r)$:

- **Downward-closed (longest valid window / counting at-most subarrays):** If `[l, r]` is valid, every subsegment `[l', r']` inside `[l, r]` is also valid. Advancing `l` can only restore validity, never destroy it. Examples: subarray sum $\le S$ with $a[i] \ge 0$, at most $K$ distinct values.
- **Upward-closed (shortest covering window):** If `[l, r]` is valid, every supersegment containing `[l, r]` is also valid. Once `[l, r]` becomes valid, shrink `l` while recording the minimum length. Examples: sum $\ge S$ with $a[i] \ge 0$, covering every required character type.

## Why Non-Negativity Is Mandatory for Variable Sum Windows

When $a[i] \ge 0$ for every $i$, removing `a[l]` never raises the window sum and adding `a[r]` never lowers it:

$$\sum_{i=l+1}^{r} a[i] = \sum_{i=l}^{r} a[i] - a[l] \le \sum_{i=l}^{r} a[i]$$

If `[l, r]` already exceeds `limit`, no extension `[l, r']` with `r' > r` can fit within `limit`, so advancing `l` permanently never discards an optimal answer.

If **negative numbers exist**, monotonicity breaks:
- Consider `a = [4, 2, -5, 1, 1]` and `limit = 3`.
- At `r = 1`, `[4, 2]` has sum `6 > 3`, so the variable window evicts `a[0] = 4`.
- Yet `[0..4] = [4, 2, -5, 1, 1]` has sum `3 <= 3` and length `5`. Evicting `l = 0` early makes it impossible to discover `[0..4]`.

When negatives are allowed in sum-bounded subarray problems, replace two pointers with prefix sums $P[i] = \sum_{k < i} a[k]$ plus:
- a monotonic `deque<int>` for shortest subarray with sum $\ge S$ in $O(N)$,
- coordinate compression + Fenwick tree (or prefix-minima + `lower_bound`) for longest subarray with sum $\le S$ in $O(N \log N)$,
- `map<long long, long long>` (or sorted prefix values) for counting subarrays with exact sum $= S$.

## Formal Amortized Complexity Proof

Track the potential $\Phi(l, r) = l + r$:
- Initially $l = 0, r = 0 \implies \Phi = 0$.
- The outer `for` loop increments `r` exactly $N$ times.
- The inner `while` loop increments `l` only forward (never resetting `l`), reaching at most $N$.
- Therefore $\Phi$ rises by at most $2N$ across the **entire** execution.

Even though a single iteration of `r` might advance `l` many times, every index enters the window once and leaves at most once, bounding the total inner-loop work by $N$. With $O(1)$ update work per step, total time is $\Theta(N)$.

For opposite-end pointers, the gap `hi - lo` starts at $N - 1$ and drops by at least $1$ on every step, terminating in at most $N - 1$ iterations.

## Worked Dry Run: Bounded-Sum Window in C++20

Given `a = [2, 1, 3, 2, 4, 1, 3]` and `limit = 5`, find the longest contiguous subarray with sum $\le 5$.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long limit;
    cin >> n >> limit;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    long long run = 0;
    int best = 0;
    int l = 0;
    for (int r = 0; r < n; r++) {
        run += a[r];
        while (run > limit) {
            run -= a[l];
            l++;
        }
        best = max(best, r - l + 1);
    }
    cout << best << '\n';
}
```

| Step (`r`) | `a[r]` | Pre-shrink `run` | Shrink actions (`l++`) | Valid `[l..r]` | Post-shrink `run` | `r - l + 1` | `best` |
| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | 2 | 2 | none | `[0..0]` | 2 | 1 | 1 |
| 1 | 1 | 3 | none | `[0..1]` | 3 | 2 | 2 |
| 2 | 3 | 6 | drop `a[0]=2` (`l`: 0 -> 1) | `[1..2]` | 4 | 2 | 2 |
| 3 | 2 | 6 | drop `a[1]=1` (`l`: 1 -> 2) | `[2..3]` | 5 | 2 | 2 |
| 4 | 4 | 9 | drop `a[2]=3`, `a[3]=2` (`l`: 2 -> 4) | `[4..4]` | 4 | 1 | 2 |
| 5 | 1 | 5 | none | `[4..5]` | 5 | 2 | 2 |
| 6 | 3 | 8 | drop `a[4]=4` (`l`: 4 -> 5) | `[5..6]` | 4 | 2 | 2 |

**Subtle empty-window edge case:** What if a single element has `a[r] > limit` (and `limit >= 0`)? The `while (run > limit)` loop subtracts `a[r]` too and advances `l` to `r + 1`. At that moment the window is empty, `run == 0 <= limit`, so the `while` loop stops safely without ever reading `a[n]`, and `r - l + 1` evaluates to `0`.

## Counting Valid Subarrays and Exact-K Reduction

When `[l..r]` is downward-closed and `l` is minimal for the current `r`, every starting index $s \in [l, r]$ gives a valid subarray `[s..r]` ending at `r`. That contributes `r - l + 1` subarrays.

**Critical C++ overflow rule:** For $N = 200{,}000$, the total number of subarrays is $\frac{N(N + 1)}{2} \approx 2 \times 10^{10}$, which overflows 32-bit `int` (max $\approx 2.1 \times 10^9$) and even `unsigned int` (max $\approx 4.2 \times 10^9$). Always declare the subarray count as `long long`.

For non-monotone **exact-$K$** counts (such as subarrays with *exact* $K$ distinct values), decompose into two downward-closed calls:

$$\text{exact}(K) = \text{atMost}(K) - \text{atMost}(K - 1)$$

Guard `atMost(k)` to return `0` whenever `k <= 0`.

## C++20 Performance and Data-Structure Trade-offs

- **Flat `vector<int> freq` vs `map` / `unordered_map`:** When values are bounded ($0 \le a[i] \le V \le 10^6$) or coordinate-compressed to `[0, n - 1]`, a `vector<int> freq(n)` keeps the sliding window strictly $\Theta(N)$ with tiny constant factor. Using `std::map` adds an $O(\log N)$ factor; using `std::unordered_map` risks $O(N^2)$ anti-hash test cases on Codeforces unless given a custom splitmix64 hash.
- **Fixed-length windows:** Update in $O(1)$ with `run += a[i] - a[i - k]`. Use `deque<int>` for $O(N)$ sliding-window minimum or maximum instead of `multiset` ($O(N \log K)$).
- **Signed indices (`int`):** Prefer signed `int` over `size_t` for `lo` and `hi` in opposite-end loops; decrementing `size_t hi = 0` wraps around to $2^{64} - 1$ and causes out-of-bounds reads.

## Common Pitfalls and Checklist

- Verify monotonicity ($a[i] \ge 0$ for variable sum windows) before coding.
- Use `long long` for running sums (`run`), pair sums (`a[lo] + a[hi]`), and subarray counts (`ans += r - l + 1`).
- In opposite-end 2-Sum, loop `while (lo < hi)` (never `<=`) and ensure every non-matching branch strictly moves one pointer.
- Guard `while (l <= r && run > limit)` whenever `limit < 0` is possible.
- Guard `k <= 0` in `at_most(k)` before calling `at_most(k) - at_most(k - 1)`.
- Update frequency state symmetrically on both enter (`a[r]`) and leave (`a[l]`).

## Complexity Summary

| Pattern | Time Complexity | Extra Space | Key C++ Detail |
| :--- | :---: | :---: | :--- |
| Opposite-end 2-Sum (sorted) | $O(N)$ | $O(1)$ | Signed `int lo, hi`; `long long` sum |
| 3-Sum (sort + inward scan) | $O(N^2)$ | $O(1)$ | Skip duplicates on anchor and inner pointers |
| Two-stream merge | $O(N + M)$ | $O(N + M)$ | `reserve(n + m)` avoids reallocations |
| Fixed-length window sum | $O(N)$ | $O(1)$ | `run += a[i] - a[i - k]`; handles negatives |
| Fixed-length window max (`deque`) | $O(N)$ | $O(K)$ | Store indices, not values |
| Variable longest / at-most-$K$ | $O(N)$ | $O(1)$ to $O(U)$ | `long long` count; compress values for `vector` freq |
| Variable shortest covering | $O(N)$ | $O(U)$ | Update `best` inside shrink `while` |
| Exact-$K$ distinct | $O(N)$ | $O(U)$ | `at_most(k) - at_most(k - 1)` with `k <= 0` guard |

## Included Source Files

- `two_pointers_templates.md` — Opposite-end 2-Sum and 3-Sum, same-direction chase, two-stream merge, formal proofs, and dry runs.
- `sliding_window_templates.md` — Fixed-length windows, monotonic deque maximum, variable longest/shortest covering windows, and exact-$K$ distinct counting.
