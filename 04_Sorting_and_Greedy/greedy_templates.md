# Greedy Algorithms

A greedy algorithm makes a sequence of locally optimal decisions that never need to be revisited — or, in regret greedy, revisits only the single worst prior choice via a priority queue. Because greedy solutions do not explore a full state table like DP, they are fast ($O(N \log N)$ or $O(N)$) and short, but they are **only** valid when backed by a rigorous proof.

## Intuition and Recognition: Greedy vs DP

Before committing to a greedy rule, classify the problem structure:

| Signal | Likely Greedy | Likely DP |
| :--- | :--- | :--- |
| Objective is additive or count-based with a clear dominance order | Yes (e.g., earliest finish, Smith's rule) | Rarely needed |
| Every valid choice leaves a strictly smaller independent subproblem | Yes (exchange / stays-ahead) | Possible, check if greedy holds |
| Fixed discrete capacity with indivisible items of arbitrary weights | No (0/1 Knapsack fails density greedy) | Yes |
| Non-canonical coin denominations or parity/modulo coupling | No (Coin Change on `{1,3,4}` fails) | Yes |
| Sequential feasibility constraint where you can undo the worst past pick | Regret Greedy (min/max heap) | Sometimes DP if $N$ is small |

Whenever a greedy candidate looks plausible, test it against two questions:
1. **Can I swap two adjacent or conflicting items in an arbitrary optimal solution to match my greedy order without hurting the score?**
2. **Can I construct a 3-item or 4-item counterexample where my local rule gets trapped?**

## Formal Proofs of Four Core Greedy Archetypes

### 1. Interval Scheduling (Earliest Finish First) — Greedy Stays Ahead & Exchange

**Problem:** Given $N$ intervals $[s_i, f_i)$, select the largest mutually non-overlapping subset.

**Greedy rule:** Sort by ascending finish time $f_i$. Scan left to right; take interval $i$ iff $s_i \ge \text{last\_end}$.

**Proof by Greedy Stays Ahead:** Let the greedy selection be $g_1, g_2, \dots, g_k$ and let any optimal selection (sorted by time) be $o_1, o_2, \dots, o_m$, with $k \le m$. We prove by induction on $r$ that $f(g_r) \le f(o_r)$ for every $1 \le r \le k$:
- **Base case ($r = 1$):** Greedy picks $g_1$ with the minimum finish time among all intervals, so $f(g_1) \le f(o_1)$.
- **Inductive step:** Assume $f(g_{r-1}) \le f(o_{r-1})$. Since $o_r$ is compatible with $o_{r-1}$, we have $s(o_r) \ge f(o_{r-1}) \ge f(g_{r-1})$. Thus $o_r$ was an eligible candidate when greedy chose $g_r$. Because greedy picks the eligible interval with minimum finish time, $f(g_r) \le f(o_r)$.
- **Conclusion:** Suppose for contradiction that $m > k$. Then $o_{k+1}$ satisfies $s(o_{k+1}) \ge f(o_k) \ge f(g_k)$, so $o_{k+1}$ would be compatible with $g_k$, contradicting the fact that greedy terminated after $g_k$. Hence $k = m$.

**Why other orderings fail:**
- *Earliest start:* `[1, 10), [2, 3), [4, 5), [6, 7)` picks 1 instead of 3.
- *Shortest duration:* `[1, 5), [4, 6), [5, 9)` picks `[4, 6)` (1) instead of `[1, 5), [5, 9)` (2).
- *Fewest overlaps:* Four copies of `[1, 3)` and four copies of `[7, 9)`, bridged by `[2, 5)`, `[4, 6)`, `[5, 8)` — `[4, 6)` has the fewest overlaps (only 2), yet taking it yields 3 instead of 4.

### 2. Minimize Weighted Completion Time (Smith's Rule) — Exchange Argument

**Problem:** Given $N$ jobs, each with duration $t_i > 0$ and weight (priority) $w_i \ge 0$, schedule all jobs sequentially without idle time to minimize $\sum_{i=1}^N w_{\pi(i)} C_{\pi(i)}$, where $C_{\pi(i)} = \sum_{j=1}^i t_{\pi(j)}$ is the completion time of the $i$-th job.

**Greedy rule:** Sort jobs by descending ratio $w_i / t_i$ (equivalently, $a$ before $b$ iff $w_a t_b > w_b t_a$).

**Exchange Argument Proof:** Take any schedule $\pi$ not sorted by $w_i / t_i$. Then there must exist an **adjacent inversion**: job $A$ immediately followed by job $B$ with $w_A / t_A < w_B / t_B$. Let $T$ be the total time of all jobs before $A$. Swapping $A$ and $B$ leaves the completion times of all other jobs completely unchanged! Compare the combined cost of $A$ and $B$:

- Before swap ($A$ then $B$): $\text{Cost}_{AB} = w_A(T + t_A) + w_B(T + t_A + t_B)$.
- After swap ($B$ then $A$): $\text{Cost}_{BA} = w_B(T + t_B) + w_A(T + t_B + t_A)$.

Subtracting gives:

$$\text{Cost}_{BA} - \text{Cost}_{AB} = w_A t_B - w_B t_A$$

Since $w_A / t_A < w_B / t_B$ and $t_A, t_B > 0$, we have $w_A t_B < w_B t_A$, so $\text{Cost}_{BA} - \text{Cost}_{AB} < 0$. Swapping **strictly improves** the schedule! Therefore no optimal schedule can contain an adjacent inversion, so sorting by descending $w_i / t_i$ is globally optimal.

### 3. Optimal Merging / Huffman Coding — Exchange Argument

**Problem:** Given $N$ piles of sizes $a_1, \dots, a_N$, repeatedly merge any two piles of sizes $x, y$ at cost $x + y$ until one pile remains. Minimize total merge cost.

**Greedy rule:** Repeatedly merge the two smallest current piles using a min-heap.

**Proof sketch:** Every merge plan corresponds to a full binary tree whose cost is $\sum_i a_i \cdot \text{depth}(i)$. In any optimal tree, take two sibling leaves $u, v$ at maximum depth $d_{\max}$. If the two smallest weights $x, y$ are at shallower depths $d_x, d_y \le d_{\max}$, swapping $x$ with $u$ and $y$ with $v$ changes the total cost by $(a_x - a_u)(d_{\max} - d_x) + (a_y - a_v)(d_{\max} - d_y) \le 0$. Thus an optimal tree exists where $x$ and $y$ are deepest siblings; collapsing them into a single leaf of weight $x + y$ reduces to $N - 1$ piles by induction.

### 4. Regret Greedy (Heap Swap) — Prefix Invariant Proof

**Problem A (Potions Survival — CF 1526C2):** Walk left to right through $N$ potions with health deltas $a_1, \dots, a_N$ (positive or negative). Starting from health $0$, drink a subset of potions in order so running health never drops below $0$. Maximize the number of potions drunk.

**Greedy rule:** Always drink $a_i$ (`hp += a[i]`) and if $a_i < 0$, push $a_i$ into a min-heap. Whenever `hp < 0`, pop the most negative potion `worst = heapq.heappop(pq)` and undo it (`hp -= worst`).

**Proof by Exchange on Prefixes:** Maintain the invariant after processing prefix $1..i$:
1. The current count $k$ is the maximum number of potions drinkable from prefix $1..i$ without ever going negative.
2. Among all valid $k$-potion subsets of $1..i$, our kept subset achieves the **maximum possible remaining health** `hp`.

When potion $i$ arrives:
- If `hp + a[i] >= 0`, we increase the count to $k + 1$ with the largest possible sum (since no previous valid $k$-subset had higher health than `hp`, adding `a[i]` is maximal among all $(k+1)$-subsets including $i$).
- If `hp + a[i] < 0`, no valid $(k+1)$-subset exists in $1..i$ (otherwise dropping its last item or comparing prefixes would contradict our invariant). By popping the single most negative potion in our $k + 1$ items (possibly $a_i$ itself), we drop back to count $k$, restore `hp >= 0` (since before $a_i$ we had `hp_old >= 0` and `-worst >= -a[i]`, so `hp_old + a[i] - worst >= hp_old >= 0`), and maximize the remaining health among all valid $k$-subsets!

**Problem B (Deadline Scheduling):** Given jobs `(duration, deadline)`, sort by ascending deadline, take each job, push `duration` into a max-heap, and whenever `total_time > deadline`, pop the longest duration. The exact same invariant proves maximum job count with minimum total time at every prefix.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Regret Greedy (Potions)

Input: `potions = [4, -4, 1, -3, 1, -3]`.

| Step | Potion `x` | `hp` after drink | Min-heap of taken negatives | Action | Post-step `hp` | Count `drunk` |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: |
| 1 | `4` | 4 | `[]` | Keep | 4 | 1 |
| 2 | `-4` | 0 | `[-4]` | Keep (`hp >= 0`) | 0 | 2 |
| 3 | `1` | 1 | `[-4]` | Keep | 1 | 3 |
| 4 | `-3` | -2 | `[-4, -3]` | `hp < 0`: pop `-4`, undo (`hp += 4`) | 2 | 3 |
| 5 | `1` | 3 | `[-3]` | Keep | 3 | 4 |
| 6 | `-3` | 0 | `[-3, -3]` | Keep (`hp >= 0`) | 0 | 5 |

Answer: `5` (drank `[4, 1, -3, 1, -3]`). Notice step 4: taking `-4` at step 2 was locally safe, and the min-heap let us seamlessly exchange `-4` for `-3` later, freeing `+1` health that made step 6 possible!

### Dry Run 2: Sweep-Line Minimum Meeting Rooms

Input: `[(1, 4), (2, 5), (4, 6), (5, 7)]` (half-open `[start, end)`).
Sorted events `(time, delta)`: `(1,+1), (2,+1), (4,-1), (4,+1), (5,-1), (5,+1), (6,-1), (7,-1)`.

| Event | `(1,+1)` | `(2,+1)` | `(4,-1)` | `(4,+1)` | `(5,-1)` | `(5,+1)` | `(6,-1)` | `(7,-1)` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `rooms` | 1 | 2 | 1 | 2 | 1 | 2 | 1 | 0 |
| `max_rooms` | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |

Answer: `2` rooms suffice.

## Clean Python Reference Implementations

### 1. Interval Scheduling & Minimum Meeting Rooms

```python
def max_non_overlapping_intervals(intervals):
    """Maximum mutually non-overlapping half-open intervals [start, end). O(N log N)."""
    count = 0
    last_end = -10**18
    for start, end in sorted(intervals, key=lambda x: x[1]):
        if start >= last_end:
            count += 1
            last_end = end
    return count


def min_meeting_rooms(intervals):
    """Minimum rooms needed so no two half-open meetings [start, end) overlap. O(N log N)."""
    events = []
    for start, end in intervals:
        events.append((start, 1))
        events.append((end, -1))
    events.sort(key=lambda e: (e[0], e[1]))  # end (-1) before start (+1) on ties

    cur = best = 0
    for _, delta in events:
        cur += delta
        if cur > best:
            best = cur
    return best
```

### 2. Minimize Weighted Completion Time (Smith's Rule)

```python
from functools import cmp_to_key


def min_weighted_completion_time(jobs):
    """
    jobs: list of (weight, duration) with duration > 0.
    Returns minimum sum(weight_i * completion_time_i). Time: O(N log N).
    """
    def cmp(a, b):
        lhs = a[0] * b[1]
        rhs = b[0] * a[1]
        if lhs > rhs:
            return -1
        if lhs < rhs:
            return 1
        return 0

    ordered = sorted(jobs, key=cmp_to_key(cmp))
    elapsed = 0
    total_cost = 0
    for weight, duration in ordered:
        elapsed += duration
        total_cost += weight * elapsed
    return total_cost
```

### 3. Optimal Merging / Huffman Cost

```python
import heapq


def min_merge_cost(piles):
    """Minimum total cost to merge all piles pairwise into one. Time: O(N log N)."""
    if len(piles) <= 1:
        return 0
    pq = list(piles)
    heapq.heapify(pq)
    total = 0
    while len(pq) > 1:
        a = heapq.heappop(pq)
        b = heapq.heappop(pq)
        merged = a + b
        total += merged
        heapq.heappush(pq, merged)
    return total
```

### 4. Regret Greedy: Potions (Min-Heap) & Deadline Scheduling (Max-Heap)

```python
import heapq


def max_potions(potions):
    """
    Maximum potions drunk left-to-right keeping running health >= 0.
    Time: O(N log N), Space: O(N).
    """
    hp = 0
    drunk = 0
    neg_heap = []  # min-heap of negative potions currently drunk
    for x in potions:
        hp += x
        drunk += 1
        if x < 0:
            heapq.heappush(neg_heap, x)
        if hp < 0:
            hp -= heapq.heappop(neg_heap)  # undo most negative potion
            drunk -= 1
    return drunk


def max_jobs_before_deadlines(jobs):
    """
    jobs: list of (duration, deadline). Maximize jobs finished by their deadlines.
    Uses negated durations in heapq to emulate a max-heap. Time: O(N log N).
    """
    total_time = 0
    max_heap = []  # stores -duration
    for duration, deadline in sorted(jobs, key=lambda j: j[1]):
        total_time += duration
        heapq.heappush(max_heap, -duration)
        if total_time > deadline:
            total_time += heapq.heappop(max_heap)  # subtracts largest duration
    return len(max_heap)
```

## Common Pitfalls and Edge Cases

1. **Unproven greedy on DP problems:**
   - *0/1 Knapsack:* Capacity `10`, items `(w=6, v=60), (w=5, v=45), (w=5, v=45)` breaks density greedy (`60` vs `90`).
   - *Coin Change:* Coins `{1, 3, 4}`, target `6` breaks largest-coin greedy (`4+1+1` vs `3+3`).
2. **Touching interval boundary:** Verify whether `[1, 3]` and `[3, 5]` are allowed together (`start >= last_end`) or forbidden (`start > last_end`).
3. **Initializing `last_end = 0` when coordinates can be negative:** Always initialize `last_end = -10**18` (or `float("-inf")`).
4. **Forgetting Python `heapq` is a min-heap:** For deadline scheduling you want to evict the *longest* duration — negate values (`-duration`) when pushing and remember `total_time += heapq.heappop(max_heap)` subtracts the positive duration.
5. **Sorting by `duration` instead of `deadline` in deadline scheduling:** The regret invariant only holds when jobs are processed in ascending `deadline` order.

## Exact Time and Space Complexity

| Algorithm | Time Complexity | Extra Space | Proof Technique |
| :--- | :---: | :---: | :--- |
| `max_non_overlapping_intervals` | $O(N \log N)$ | $O(N)$ | Greedy Stays Ahead / Exchange |
| `min_meeting_rooms` | $O(N \log N)$ | $O(N)$ | Sweep-line max depth = chromatic number of interval graph |
| `min_weighted_completion_time` | $O(N \log N)$ | $O(N)$ | Adjacent swap exchange ($w_i t_{i+1} > w_{i+1} t_i$) |
| `min_merge_cost` (Huffman) | $O(N \log N)$ | $O(N)$ | Deepest-sibling leaf exchange |
| `max_potions` (Regret Greedy) | $O(N \log N)$ | $O(N)$ | Prefix count + max remaining health invariant |
| `max_jobs_before_deadlines` | $O(N \log N)$ | $O(N)$ | Prefix count + min total duration invariant |
