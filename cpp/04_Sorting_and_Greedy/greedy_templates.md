# Greedy Algorithms

A greedy algorithm commits to the best local choice at every step without maintaining a multi-dimensional DP table. Because a flawed greedy rule compiles cleanly and even passes sample tests, the real skill in competitive programming is recognizing *when* a problem admits a greedy proof — and writing down that proof (Greedy Stays Ahead, Exchange Argument, or Regret-Heap Invariant) before coding.

## Intuition and Recognition: Greedy vs DP

| Problem Structure | Greedy or DP? | Core Reason |
| :--- | :--- | :--- |
| Max non-overlapping intervals / min rooms | **Greedy** | Earliest finish dominates all later finishers |
| Sequence ordering minimizing additive weighted cost | **Greedy** | Adjacent swap yields exact ratio comparator |
| Repeated pairwise merging minimizing total cost | **Greedy (Min-Heap)** | Two smallest items belong at maximum depth |
| Sequential feasibility where worst past pick can be undone | **Regret Greedy (Heap)** | Prefix invariant maintains max count + optimal slack |
| Indivisible items with discrete weight capacity (0/1 Knapsack) | **DP** | Density greedy misses tighter packings |
| Minimum coins with arbitrary denominations | **DP** | Largest-coin greedy fails on `{1, 3, 4}` for `6` |

## Formal Proofs of Four Core Greedy Archetypes

### 1. Interval Scheduling (Earliest Finish First) — Greedy Stays Ahead & Exchange

**Problem:** Given $N$ half-open intervals $[s_i, f_i)$, choose the maximum number of mutually non-overlapping intervals.

**Greedy rule:** Sort by ascending end time $f_i$ and accept interval $i$ whenever $s_i \ge \text{last\_end}$.

**Greedy Stays Ahead Proof:** Let greedy pick $g_1, g_2, \dots, g_k$ and let an optimal solution (in chronological order) pick $o_1, o_2, \dots, o_m$. We prove $f(g_r) \le f(o_r)$ for every $1 \le r \le k$ by induction on $r$:
- **Base case ($r = 1$):** $g_1$ has the minimum finish time among all intervals, so $f(g_1) \le f(o_1)$.
- **Inductive step:** Assume $f(g_{r-1}) \le f(o_{r-1})$. Because $o_r$ does not overlap $o_{r-1}$, $s(o_r) \ge f(o_{r-1}) \ge f(g_{r-1})$. Hence $o_r$ was eligible when greedy chose $g_r$, so $f(g_r) \le f(o_r)$.
- **Optimality:** If $m > k$, then $s(o_{k+1}) \ge f(o_k) \ge f(g_k)$, so $o_{k+1}$ would be compatible with $g_k$, contradicting that greedy stopped at $k$. Thus $k = m$.

**Failing heuristics:**
- *Earliest start:* `[1, 10), [2, 3), [4, 5), [6, 7)` picks 1 instead of 3.
- *Shortest duration:* `[1, 5), [4, 6), [5, 9)` picks 1 (`[4, 6)`) instead of 2 (`[1, 5), [5, 9)`).

### 2. Minimize Weighted Completion Time (Smith's Rule) — Exchange Argument

**Problem:** Given $N$ jobs with weight $w_i \ge 0$ and duration $t_i > 0$, schedule all jobs without idle gaps to minimize $\sum_{i=1}^N w_{\pi(i)} C_{\pi(i)}$, where $C_{\pi(i)} = \sum_{j=1}^i t_{\pi(j)}$.

**Greedy rule:** Order jobs by descending ratio $w_i / t_i$, implemented with exact `__int128` cross-multiplication `(__int128)a.w * b.t > (__int128)b.w * a.t`.

**Adjacent Exchange Proof:** Suppose an optimal schedule $\pi$ is not sorted by descending $w_i / t_i$. Then some adjacent pair $(A, B)$ satisfies $w_A / t_A < w_B / t_B$. Let $T$ be the total time of all jobs preceding $A$. Swapping $A$ and $B$ leaves the completion times of all other jobs untouched! Comparing only $A$ and $B$:

- Before swap ($A$ then $B$): $\text{Cost}_{AB} = w_A(T + t_A) + w_B(T + t_A + t_B)$.
- After swap ($B$ then $A$): $\text{Cost}_{BA} = w_B(T + t_B) + w_A(T + t_B + t_A)$.

$$\text{Cost}_{BA} - \text{Cost}_{AB} = w_A t_B - w_B t_A < 0$$

because $w_A / t_A < w_B / t_B$ and $t_A, t_B > 0$. Swapping strictly lowers the total cost, contradicting optimality of $\pi$. Thus every optimal schedule obeys Smith's rule.

### 3. Optimal Merging / Huffman Cost — Deepest-Sibling Exchange

**Problem:** Merge $N$ piles pairwise (merging sizes $x, y$ costs $x + y$) until one pile remains, minimizing total cost.

**Proof:** The merge history is a full binary tree with total cost $\sum_i a_i \cdot \text{depth}(i)$. Take any optimal tree and let $u, v$ be two sibling leaves at maximum depth $d_{\max}$. If the two smallest weights $x, y$ sit at depths $d_x, d_y \le d_{\max}$, exchanging $x \leftrightarrow u$ and $y \leftrightarrow v$ changes total cost by $(a_x - a_u)(d_{\max} - d_x) + (a_y - a_v)(d_{\max} - d_y) \le 0$. Merging $(x, y)$ first into weight $x + y$ reduces to $N - 1$ piles by induction.

### 4. Regret Greedy (Heap Swap) — Prefix Exchange Invariant

**Problem A (Potions — CF 1526C2):** Process $N$ potions left to right (health delta $a_i$ can be positive or negative), starting at health `0`, keeping running health $\ge 0$ at every step. Maximize potions drunk.

**Greedy rule:** Always drink `a[i]`, pushing negative potions into a **min-heap**. Whenever `hp < 0`, pop the most negative potion `worst` and undo it (`hp -= worst`, `drunk--`).

**Prefix Invariant Proof:** After processing prefix $1..i$, our kept subset achieves:
1. The **maximum feasible count** $k$ possible from $1..i$, and
2. Among all valid $k$-subsets of $1..i$, the **maximum possible remaining health** `hp`.

When `a[i]` arrives:
- If `hp + a[i] >= 0`, we attain count $k + 1$ with maximal health among all $(k+1)$-subsets using $i$.
- If `hp + a[i] < 0`, no valid $(k+1)$-subset exists in $1..i$. Evicting the minimum (most negative) element `worst` among the $k + 1$ chosen items satisfies `worst <= a[i]`, so `hp_old + a[i] - worst >= hp_old >= 0`. Count returns to $k$, feasibility is restored, and the sum is maximized among all $k$-subsets of $1..i$.

**Problem B (Deadline Scheduling):** Sort jobs `(duration, deadline)` by ascending `deadline`, accept each job while pushing `duration` onto a **max-heap**, and whenever `total_time > deadline`, pop the largest duration. The dual invariant (max jobs + minimum total duration on every prefix) proves global optimality.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Regret Greedy Min-Heap Trace (Potions)

Input: `a = [4, -4, 1, -3, 1, -3]`.

| Step | `x` | `hp` after drink | Min-heap (`greater<>`) | Action | Post-step `hp` | `drunk` |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: |
| 1 | `4` | 4 | `[]` | Keep | 4 | 1 |
| 2 | `-4` | 0 | `[-4]` | Keep | 0 | 2 |
| 3 | `1` | 1 | `[-4]` | Keep | 1 | 3 |
| 4 | `-3` | -2 | `[-4, -3]` | `hp < 0`: pop `-4`, `hp += 4` | 2 | 3 |
| 5 | `1` | 3 | `[-3]` | Keep | 3 | 4 |
| 6 | `-3` | 0 | `[-3, -3]` | Keep | 0 | 5 |

Swapping out `-4` at step 4 recovers `+1` net health over skipping `-3`, allowing step 6 to succeed for total `5`.

### Dry Run 2: Sweep-Line Minimum Meeting Rooms

Intervals: `[(1, 4), (2, 5), (4, 6), (5, 7)]` (half-open `[start, end)`).
Sorted events: `(1,+1), (2,+1), (4,-1), (4,+1), (5,-1), (5,+1), (6,-1), (7,-1)`.

| Event | `(1,+1)` | `(2,+1)` | `(4,-1)` | `(4,+1)` | `(5,-1)` | `(5,+1)` | `(6,-1)` | `(7,-1)` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `active` | 1 | 2 | 1 | 2 | 1 | 2 | 1 | 0 |
| `max_rooms` | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |

## Clean C++20 Reference Implementations

### 1. Interval Scheduling (Earliest Finish First)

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

### 2. Minimum Meeting Rooms (Sweep-Line Event Sorting)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, int>> events;
    events.reserve(2 * n);
    for (int i = 0; i < n; i++) {
        long long l, r;
        cin >> l >> r;
        events.push_back({l, 1});
        events.push_back({r, -1});
    }
    sort(events.begin(), events.end());  // end (-1) before start (+1) on ties

    int cur = 0, best = 0;
    for (const auto& [coord, delta] : events) {
        cur += delta;
        best = max(best, cur);
    }
    cout << best << '\n';
}
```

### 3. Minimize Weighted Completion Time (Smith's Rule with `__int128`)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Job {
    long long w;
    long long t;
};

int main() {
    int n;
    cin >> n;
    vector<Job> jobs(n);
    for (auto& j : jobs) cin >> j.w >> j.t;

    // Descending w / t without floating-point rounding or 64-bit overflow
    sort(jobs.begin(), jobs.end(), [](const Job& a, const Job& b) {
        return (__int128)a.w * b.t > (__int128)b.w * a.t;
    });

    long long elapsed = 0;
    long long total_cost = 0;
    for (const auto& j : jobs) {
        elapsed += j.t;
        total_cost += j.w * elapsed;
    }
    cout << total_cost << '\n';
}
```

### 4. Optimal Merging / Huffman Cost (Min-Heap)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pq.push(x);
    }

    long long total = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        total += a + b;
        pq.push(a + b);
    }
    cout << total << '\n';
}
```

### 5. Regret Greedy: Potions (Min-Heap) and Deadline Scheduling (Max-Heap)

Potions survival (`priority_queue` configured as a **min-heap**):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> neg_pq;
    long long hp = 0;
    int drunk = 0;

    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        hp += x;
        drunk++;
        if (x < 0) neg_pq.push(x);
        if (hp < 0) {
            hp -= neg_pq.top();  // undo most negative potion
            neg_pq.pop();
            drunk--;
        }
    }
    cout << drunk << '\n';
}
```

Maximum jobs finished before their deadlines (`priority_queue<long long>` is already a **max-heap**):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> jobs(n);  // (deadline, duration)
    for (auto& [deadline, duration] : jobs) cin >> duration >> deadline;
    sort(jobs.begin(), jobs.end());

    priority_queue<long long> chosen;  // max-heap of durations
    long long total_time = 0;
    for (const auto& [deadline, duration] : jobs) {
        total_time += duration;
        chosen.push(duration);
        if (total_time > deadline) {
            total_time -= chosen.top();
            chosen.pop();
        }
    }
    cout << chosen.size() << '\n';
}
```

## Common Pitfalls and Greedy Counterexamples

1. **0/1 Knapsack by value density (`v / w`):** Capacity `10`, items `(w=6, v=60), (w=5, v=45), (w=5, v=45)`. Density greedy outputs `60`; optimal DP outputs `90`.
2. **Coin Change on non-canonical coins:** Denominations `{1, 3, 4}`, target `6`. Greedy outputs `3` (`4+1+1`); optimal DP outputs `2` (`3+3`).
3. **64-bit overflow in ratio cross-products:** When `w` and `t` reach $10^{10}$, `a.w * b.t` overflows `long long` ($9.2 \times 10^{18}$). Cast to `__int128` on 64-bit GCC/Clang.
4. **Wrong heap direction:** `priority_queue<long long>` pops the **largest** element (max-heap). For Huffman and Potions you need the **smallest** element (`greater<long long>`).
5. **Initializing `last_end = 0` on negative intervals:** Always use `LLONG_MIN` so negative start times are never wrongly skipped.

## Exact Time and Space Complexity

| Algorithm | Time Complexity | Extra Space | Proof Technique |
| :--- | :---: | :---: | :--- |
| Interval scheduling (earliest finish) | $O(N \log N)$ | $O(N)$ | Greedy Stays Ahead / Exchange |
| Minimum meeting rooms (sweep line) | $O(N \log N)$ | $O(N)$ | Max depth of interval sweep |
| Weighted completion (Smith's rule) | $O(N \log N)$ | $O(N)$ | Adjacent swap $w_i t_{i+1} > w_{i+1} t_i$ |
| Huffman / Optimal merging | $O(N \log N)$ | $O(N)$ | Deepest-sibling leaf exchange |
| Potions survival (min-heap regret) | $O(N \log N)$ | $O(N)$ | Prefix max count + max health invariant |
| Deadline scheduling (max-heap regret) | $O(N \log N)$ | $O(N)$ | Prefix max count + min time invariant |
