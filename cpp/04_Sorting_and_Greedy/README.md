# C++ Module 04: Sorting and Greedy Algorithms

In C++20, `std::sort` is one of the fastest general-purpose routines in the standard library: it sorts $10^6$ `long long` values in a few tens of milliseconds with guaranteed worst-case $O(N \log N)$ time. Sorting turns unordered inputs into sweep lines, compressed ranks, and monotonic sequences on which greedy algorithms operate.

The coding barrier is low; the real discipline lies in writing **Strict Weak Ordering** comparators that never trigger undefined behavior, and proving each greedy rule with an exchange or stays-ahead argument before trusting it.

## How `std::sort` and `std::stable_sort` Work

- **`std::sort` (Introsort):** Begins with quicksort using median-of-three pivot selection, switches to heapsort if recursion depth exceeds $2\lfloor \log_2 N \rfloor$ (eliminating $O(N^2)$ adversarial pivots), and finishes small partitions ($\le 16$ elements) with insertion sort. Worst-case time is $O(N \log N)$, extra space is $O(\log N)$, and it is **not stable**.
- **`std::stable_sort` (Adaptive Merge Sort):** Preserves the relative input order of elements with equal keys. Worst-case time is $O(N \log N)$ with $O(N)$ temporary buffer (or $O(N \log^2 N)$ if memory allocation fails).
- **`std::nth_element` (Introselect):** Places the $k$-th smallest element at `a[k]` with all smaller elements before it and all larger after it in $O(N)$ average time — ideal when you only need the median.

For `vector<pair<int, int>>`, `std::sort` uses `pair`'s built-in lexicographic `<`: ascending by `.first`, then ascending by `.second`. No custom comparator is needed unless you reverse a field or combine fields.

## Strict Weak Ordering: Why `<=` Crashes `std::sort`

A C++ comparator `cmp(a, b)` must return `true` if and only if `a` comes **strictly before** `b`. It must satisfy the four Strict Weak Ordering axioms:

1. **Irreflexivity:** `cmp(a, a)` is always `false`.
2. **Asymmetry:** If `cmp(a, b)` is `true`, then `cmp(b, a)` is `false`.
3. **Transitivity:** `cmp(a, b) && cmp(b, c)` implies `cmp(a, c)`.
4. **Transitivity of equivalence:** Equivalent elements (neither precedes the other) form clean equivalence classes.

Returning `a.x <= b.x` violates irreflexivity (`cmp(a, a) == true`). Inside libstdc++'s `__unguarded_partition`, the scan `while (cmp(*first, pivot)) ++first;` relies on the pivot itself acting as a sentinel where `cmp(pivot, pivot)` returns `false`. When `<=` returns `true` for equal elements, the pointer walks straight past the end of the `vector`, reading unallocated memory and causing a segmentation fault or silent corruption.

## Recognizing Greedy vs Dynamic Programming

Both greedy algorithms and DP require optimal substructure. Greedy works only when the **greedy-choice property** also holds:

- **Greedy applies** when a local rule (earliest finish time, highest $w_i / t_i$ ratio, smallest pair merge) can be swapped into any optimal solution without losing feasibility or score.
- **Regret Greedy applies** when you scan in sorted order, accept items optimistically, and undo the single worst past item from a `priority_queue` whenever a constraint breaks.
- **DP is required** when discrete capacities, non-canonical coins, or parity couplings allow a locally inferior item to unlock a globally superior combination.

Before submitting an unproven greedy, spend 60 seconds trying to construct a 3-to-5-element counterexample (or stress-test against a small brute force).

## Coordinate Compression and Sweep-Line Events

1. **Coordinate Compression:** Copy the values, call `sort`, call `values.erase(unique(values.begin(), values.end()), values.end())`, and map every element `x` to `int(lower_bound(values.begin(), values.end(), x) - values.begin())`. Sparse values up to $10^{18}$ compress into `[0, U - 1]` in $O(N \log N)$.
2. **Sweep-Line Tie-Breaking:** Turn intervals into `(coord, delta)` pairs (`+1` at start, `-1` at end):
   - **Half-open `[l, r)`** (touching intervals do not overlap): sorting ascending by `pair<long long, int>` processes `-1` (end) *before* `+1` (start) automatically.
   - **Closed `[l, r]`** (touching intervals *do* overlap): process `+1` *before* `-1` by storing `(l, 0)` for start and `(r, 1)` for end (or sorting by `(coord, -delta)`).

## Worked Dry Run: Earliest Finish First

Consider five half-open events `A = [1, 6)`, `B = [2, 3)`, `C = [3, 5)`, `D = [5, 6)`, `E = [7, 9)`. Storing each interval as `(end, start)` lets `std::sort` order by earliest finish time with zero custom comparator:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> events(n);  // (end, start)
    for (auto& [end, start] : events) cin >> start >> end;
    sort(events.begin(), events.end());

    long long last_end = LLONG_MIN;
    int taken = 0;
    for (const auto& [end, start] : events) {
        if (start >= last_end) {
            last_end = end;
            taken++;
        }
    }
    cout << taken << '\n';
}
```

Sorted order of `(end, start)`: `(3, 2)[B]`, `(5, 3)[C]`, `(6, 1)[A]`, `(6, 5)[D]`, `(9, 7)[E]`.

| Step | Event `(end, start)` | Current `last_end` | `start >= last_end` | Action | New `last_end` | `taken` |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| 1 | `(3, 2)` (`B`) | `LLONG_MIN` | true | Take `B` | 3 | 1 |
| 2 | `(5, 3)` (`C`) | 3 | true | Take `C` | 5 | 2 |
| 3 | `(6, 1)` (`A`) | 5 | false | Skip `A` | 5 | 2 |
| 4 | `(6, 5)` (`D`) | 5 | true | Take `D` | 6 | 3 |
| 5 | `(9, 7)` (`E`) | 6 | true | Take `E` | 9 | 4 |

**Exchange proof:** Let $o_1$ be the first interval of any optimal solution and $g_1$ be the earliest-finishing interval overall. Since $\text{end}(g_1) \le \text{end}(o_1) \le \text{start}(o_2)$, swapping $o_1 \to g_1$ preserves feasibility and cardinality. By induction on the remaining timeline, earliest-finish greedy is optimal.

## Regret Greedy Preview: Undoing the Worst Past Choice

When an irreversible greedy rule gets trapped by an early expensive pick, **Regret Greedy** combines a sorted scan with a `priority_queue`. Accept each item optimistically; whenever the feasibility invariant breaks (such as `total_time > deadline` or `hp < 0`), pop the single worst prior choice from the heap and refund its cost:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> neg;
    long long hp = 0;
    int drunk = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        hp += x;
        drunk++;
        if (x < 0) neg.push(x);
        if (hp < 0) {
            hp -= neg.top();
            neg.pop();
            drunk--;
        }
    }
    cout << drunk << '\n';
}
```

At every prefix, the kept subset achieves the maximum feasible count and optimal remaining slack among all subsets of that count.

## Classic Greedy Counterexamples

- **0/1 Knapsack by value density (`v / w`):** Capacity `10`, items `(w=6, v=60)`, `(w=5, v=45)`, `(w=5, v=45)`. Density greedy picks `(6, 60)` for `60`; optimal picks both `(5, 45)` items for `90`.
- **Coin Change with non-canonical coins:** Denominations `{1, 3, 4}`, target `6`. Largest-coin greedy takes `4 + 1 + 1` (3 coins); optimal takes `3 + 3` (2 coins).
- **Interval scheduling by longest or earliest-start event:** One long interval `[1, 10)` blocks three unit intervals `[2, 3), [4, 5), [6, 7)`.

## Common Pitfalls and Checklist

- Comparator is a strict `<` / `>` relation, **never** `<=` or `>=`.
- Capture external vectors in lambda comparators by reference `[&]`, never by value `[a]` (which copies the vector on every comparison!).
- Use `(__int128)a.w * b.t > (__int128)b.w * a.t` for ratio sorting to avoid both floating-point precision loss and 64-bit overflow.
- Initialize `last_end = LLONG_MIN` when interval coordinates can be negative.
- Remember `priority_queue<long long>` is a **max-heap**; use `priority_queue<long long, vector<long long>, greater<long long>>` when you need a **min-heap**.
- Always pair `std::unique` or `std::remove_if` with `v.erase(..., v.end())`.

## Complexity Summary

| Operation / Pattern | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| `std::sort` (introsort) | $O(N \log N)$ | $O(\log N)$ | Unstable; strict weak ordering required |
| `std::stable_sort` | $O(N \log N)$ | $O(N)$ | Preserves tie order |
| `std::nth_element` | $O(N)$ avg | $O(1)$ | Single order statistic / median |
| Coordinate compression | $O(N \log N)$ | $O(N)$ | `sort` + `unique` + `erase` + `lower_bound` |
| Interval scheduling / Sweep line | $O(N \log N)$ | $O(N)$ | Check `[l, r)` vs `[l, r]` tie-break |
| Smith's rule weighted completion | $O(N \log N)$ | $O(1)$ | `__int128` cross-multiplication |
| Huffman / Regret greedy (`priority_queue`) | $O(N \log N)$ | $O(N)$ | Max-heap vs min-heap template args |

## Included Source Files

- `sorting_and_custom_keys.md` — Strict weak ordering mechanics, `stable_sort`, `nth_element`, coordinate compression, and sweep-line tie-breaking.
- `greedy_templates.md` — Formal proofs (exchange argument, greedy stays ahead, Smith's rule, regret greedy), heap traces, and complete C++20 templates.
