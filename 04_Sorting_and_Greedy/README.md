# Module 04: Sorting and Greedy Algorithms

Sorting is the single most common preprocessing step in competitive programming: once elements lie in a canonical order, distances become adjacent differences, intervals become sweep-line events, and local choices become provable. A greedy algorithm builds a globally optimal answer step by step by committing to a locally best choice at each stage, never revisiting past subproblems unless aided by a structured regret heap.

Writing a greedy algorithm takes minutes. Knowing *whether* a greedy rule is actually optimal — and not a trap that fails on test 17 — requires a proof.

## Recognizing Greedy vs Dynamic Programming

Both greedy algorithms and dynamic programming (DP) solve optimization problems with **optimal substructure** (an optimal solution to the whole contains optimal solutions to subproblems). The dividing line is the **greedy-choice property**:

- **Use Greedy** when a single local criterion (earliest end time, highest value-to-time ratio, smallest weight pair) can be proven safe without knowing the solutions to remaining subproblems. Typically, any optimal solution that makes a different first choice can be locally modified (exchanged) into one that agrees with the greedy choice without worsening the objective.
- **Use DP** when choosing a locally attractive item can block a globally better combination whose value depends on exact remaining capacity or parity. Classic red flags for DP over greedy: discrete knapsack capacities, arbitrary coin denominations, or constraints coupling non-adjacent choices.

A reliable contest heuristic: if you propose a greedy rule, spend 60 seconds actively trying to **break** it with a 3-to-5-element counterexample. If you cannot break it, write down a two-line exchange proof. If you find a counterexample, switch to DP or regret greedy immediately.

## Python Sorting Architecture: Timsort, Keys, and Comparators

Python's `list.sort()` and `sorted()` use **Timsort**, a hybrid of merge sort and binary insertion sort:

- **Worst-case time:** $O(N \log N)$.
- **Nearly sorted time:** $O(N)$ by detecting existing ascending and descending runs.
- **Stability:** Strictly guaranteed. Elements with equal sort keys always preserve their original relative order.

Prefer **key functions** (`key=lambda x: ...`) over pairwise comparators whenever possible. Python evaluates the key function only $N$ times (the Schwartzian transform) and compares the resulting tuples in C, whereas `functools.cmp_to_key` invokes a Python callback $O(N \log N)$ times — often 5x to 10x slower for $N = 2 \times 10^5$.

```python
# Sort intervals by ascending start, breaking ties by descending end
intervals.sort(key=lambda item: (item[0], -item[1]))
```

Reach for `cmp_to_key` only when the ordering between `a` and `b` cannot be expressed as an independent scalar or tuple key — for example, arranging numbers to form the largest concatenated string (`a + b > b + a`), or ordering jobs by Smith's rule (`w1 * t2 > w2 * t1`) without floating-point rounding error. Any comparator must define a **Strict Weak Ordering**: irreflexive (`cmp(a, a) == 0`), antisymmetric (`cmp(a, b) == -cmp(b, a)`), and transitive.

## Coordinate Compression and Sweep-Line Events

Two sorting-driven patterns appear across Silver through Gold olympiad problems:

1. **Coordinate Compression:** When values lie in $[-10^9, 10^9]$ but $N \le 2 \times 10^5$, only at most $N$ distinct values actually occur. Sorting the unique values maps every coordinate to a dense rank in $[0, U - 1]$ while preserving all `<`, `=`, and `>` relationships, unlocking direct indexing into frequency arrays, Fenwick trees, and segment trees.
2. **Sweep-Line Event Sorting:** Convert each interval $[l, r]$ into two events (`+1` at $l$, `-1` at $r$) and sort by coordinate. Always check the **tie-breaking rule** at equal coordinates:
   - **Half-open intervals `[l, r)`** (touching at an endpoint does *not* overlap, e.g., meeting rooms where a meeting ending at 3 frees the room for one starting at 3): process end `-1` *before* start `+1`, sorting by `(coord, delta)`.
   - **Closed intervals `[l, r]`** (touching at an endpoint *does* overlap): process start `+1` *before* end `-1`, sorting by `(coord, -delta)`.

## The Three Pillars of Greedy Proofs

Every standard contest greedy proof uses one of three templates:

1. **Exchange Argument:** Assume an optimal solution $O$ differs from the greedy solution $G$. Locate either the first point of disagreement or an adjacent pair $(a, b)$ inverted relative to the greedy order. Show that swapping them keeps the solution feasible and changes the objective by $\Delta \le 0$ (for minimization) or $\Delta \ge 0$ (for maximization). Repeating finitely many swaps transforms $O$ into $G$ with no loss in quality.
2. **Greedy Stays Ahead:** Order the choices $g_1, g_2, \dots, g_k$ made by greedy and $o_1, o_2, \dots, o_m$ made by any optimal solution. Prove by induction on $i$ that after $i$ steps, the greedy partial state is at least as favorable as $O$'s state (for example, $f(g_i) \le f(o_i)$ in interval scheduling). Conclude $k \ge m$.
3. **Regret Greedy (Heap Exchange):** Scan choices in sorted order and optimistically accept each item. Whenever a feasibility constraint is violated (e.g., total duration exceeds deadline, or health drops below $0$), undo the single *worst* previously accepted item stored in a priority queue. The exchange proof shows that at every prefix, the kept multiset has maximum possible size and optimal tie-breaking resource usage among all feasible subsets of that size.

## Worked Dry Run: Earliest Finish First

Consider five events `A = [1, 6)`, `B = [2, 3)`, `C = [3, 5)`, `D = [5, 6)`, `E = [7, 9)`. We want the maximum number of non-overlapping events one person can attend (an event may start when the previous one ends).

First observe why naive heuristics fail on this exact input:
- **Earliest start first** picks `A = [1, 6)`, blocking `B`, `C`, and `D`, leaving only `E` (total `2`).
- **Shortest duration first** on `[1, 5)`, `[4, 6)`, `[5, 9)` picks `[4, 6)` of length 2 and blocks both `[1, 5)` and `[5, 9)` (total `1` instead of `2`).
- **Earliest finish first** sorts by ascending end time: `B(2,3)`, `C(3,5)`, `A(1,6)`, `D(5,6)`, `E(7,9)`.

| Step | Candidate `(name, start, end)` | Current `last_end` | Condition `start >= last_end` | Decision | New `last_end` | `picked` |
| :---: | :--- | :---: | :---: | :--- | :---: | :--- |
| 1 | `("B", 2, 3)` | $-\infty$ | `2 >= -inf` (True) | Take `B` | 3 | `["B"]` |
| 2 | `("C", 3, 5)` | 3 | `3 >= 3` (True) | Take `C` | 5 | `["B", "C"]` |
| 3 | `("A", 1, 6)` | 5 | `1 >= 5` (False) | Skip `A` | 5 | `["B", "C"]` |
| 4 | `("D", 5, 6)` | 5 | `5 >= 5` (True) | Take `D` | 6 | `["B", "C", "D"]` |
| 5 | `("E", 7, 9)` | 6 | `7 >= 6` (True) | Take `E` | 9 | `["B", "C", "D", "E"]` |

```python
def most_events(events):
    """Returns names of a maximum-size set of non-overlapping [start, end) events."""
    picked = []
    last_end = -10**18
    for name, start, end in sorted(events, key=lambda e: e[2]):
        if start >= last_end:
            picked.append(name)
            last_end = end
    return picked


events = [("A", 1, 6), ("B", 2, 3), ("C", 3, 5), ("D", 5, 6), ("E", 7, 9)]
print(most_events(events))  # ['B', 'C', 'D', 'E']
```

**Why it is optimal:** Any optimal first event $o_1$ has $\text{end}(o_1) \ge \text{end}(g_1)$ by choice of $g_1$. Replacing $o_1$ with $g_1$ never overlaps $o_2$ because $\text{end}(g_1) \le \text{end}(o_1) \le \text{start}(o_2)$. Induction repeats this swap on the suffix $[\text{end}(g_1), \infty)$.

## Regret Greedy Preview: Undoing the Worst Past Choice

Sometimes a purely irreversible greedy fails because a tempting early choice consumes too much time or health, yet a full DP table is unnecessary. **Regret Greedy** scans items in sorted order, accepts every item optimistically, and maintains a priority queue (`heapq`) of accepted choices. Whenever a constraint breaks (such as running health dropping below `0` or total job duration exceeding the current deadline), pop and undo the single *worst* past choice:

```python
import heapq

def max_potions_prefix(potions):
    hp = 0
    drunk = 0
    neg = []
    for x in potions:
        hp += x
        drunk += 1
        if x < 0:
            heapq.heappush(neg, x)
        if hp < 0:
            hp -= heapq.heappop(neg)  # undo the most negative potion taken so far
            drunk -= 1
    return drunk
```

At every prefix, the kept subset simultaneously maximizes the number of accepted items and maximizes remaining slack among all valid subsets of that size.

## Classic Greedy Counterexamples

Never trust an unproven greedy heuristic. Memorize these two canonical failure cases:

- **0/1 Knapsack by value density (`v / w`):** Capacity $W = 10$, items `(w=6, v=60, ratio=10)`, `(w=5, v=45, ratio=9)`, `(w=5, v=45, ratio=9)`. Density greedy takes item 1 for value `60` and cannot fit another item; optimal takes items 2 and 3 for value `90`. (Greedy works only for *fractional* knapsack.)
- **Coin Change on non-canonical coins:** Denominations `{1, 3, 4}`, target `6`. Largest-coin-first takes `4 + 1 + 1` (3 coins), whereas optimal takes `3 + 3` (2 coins).

When unsure during a contest, write a 15-line brute-force solver for $N \le 8$ and stress-test your greedy against it on 5,000 random small cases. A wrong greedy almost always breaks on $N \le 6$ within milliseconds.

## Complexity Summary

| Pattern | Time Complexity | Extra Space | Key Proof / Mechanism |
| :--- | :---: | :---: | :--- |
| Tuple-key Timsort | $O(N \log N)$ | $O(N)$ | Stable, $O(N)$ key evaluations |
| `cmp_to_key` custom comparator | $O(N \log N)$ | $O(N)$ | Must satisfy Strict Weak Ordering |
| Coordinate compression | $O(N \log N)$ | $O(N)$ | `sorted(set(arr))` + rank dictionary |
| Interval scheduling (earliest finish) | $O(N \log N)$ | $O(N)$ | Greedy Stays Ahead / Exchange |
| Sweep-line maximum overlap | $O(N \log N)$ | $O(N)$ | Sort `(coord, delta)` with exact tie-break |
| Weighted completion (Smith's rule) | $O(N \log N)$ | $O(N)$ | Adjacent swap $w_i t_{i+1} > w_{i+1} t_i$ |
| Huffman / Regret greedy (`heapq`) | $O(N \log N)$ | $O(N)$ | Heap-maintained prefix exchange invariant |

## Included Source Files

- `sorting_and_custom_keys.md` — Strict weak ordering, Timsort stability, `cmp_to_key`, coordinate compression, and sweep-line tie-breaking.
- `greedy_templates.md` — Formal proofs (exchange argument, greedy stays ahead, Smith's rule, regret greedy), heap traces, and counterexamples.
