# Practice Walkthrough: Sorting and Greedy Algorithms

This walkthrough applies the three dominant Chapter 04 paradigms—earliest-finish interval scheduling, sweep-line event sorting, and regret greedy with a max-heap—to classic contest problems. For formal exchange proofs and comparator rules, see [[sorting_and_custom_keys|Sorting and Custom Keys]] and [[greedy_templates|Greedy Templates]].

## Problem 1: Movie Festival (Maximum Non-Overlapping Intervals)

**Statement:** Given $N \le 2 \times 10^5$ movies with half-open screening intervals $[s_i, e_i)$, find the maximum number of movies one viewer can watch completely (a movie starting at $t$ may follow one ending at $t$).

### Intuition and Correctness Sketch

Sorting by earliest start time or shortest duration both fail on simple 3-interval counterexamples. Instead, sort all movies by ascending **end time** $e_i$ and greedily watch every movie whose start time satisfies $s_i \ge \text{last\_end}$.

**Invariant (Greedy Stays Ahead):** Let the greedy choices be $g_1, \dots, g_k$ and any optimal selection in chronological order be $o_1, \dots, o_m$. By induction on $r$, $e(g_r) \le e(o_r)$ for all $1 \le r \le k$: $g_1$ has the globally earliest end time, and if $e(g_{r-1}) \le e(o_{r-1}) \le s(o_r)$, then $o_r$ is eligible when greedy picks $g_r$, so $e(g_r) \le e(o_r)$. If $m > k$, then $o_{k+1}$ would be compatible with $g_k$, contradicting termination. Thus $k = m$.

### Worked Dry Run

Input: `[(3, 5), (4, 9), (5, 8), (1, 4), (8, 10)]`. Sorted by end time: `(1, 4), (3, 5), (5, 8), (4, 9), (8, 10)`.

| Step | Candidate `(s, e)` | `last_end` | `s >= last_end`? | Action | New `last_end` | `count` |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| 1 | `(1, 4)` | $-\infty$ | True | Watch | `4` | `1` |
| 2 | `(3, 5)` | `4` | False | Skip | `4` | `1` |
| 3 | `(5, 8)` | `4` | True | Watch | `8` | `2` |
| 4 | `(4, 9)` | `8` | False | Skip | `8` | `2` |
| 5 | `(8, 10)` | `8` | True | Watch | `10` | `3` |

Final answer: `3` movies (`(1, 4)`, `(5, 8)`, `(8, 10)`).

### Python 3 Implementation

```python
def max_movies(movies: list[tuple[int, int]]) -> int:
    """Return the maximum number of non-overlapping [start, end) movies."""
    ordered = sorted(movies, key=lambda interval: interval[1])
    count = 0
    last_end = -10**18
    for start, end in ordered:
        if start >= last_end:
            count += 1
            last_end = end
    return count


assert max_movies([(3, 5), (4, 9), (5, 8), (1, 4), (8, 10)]) == 3
assert max_movies([(3, 5), (4, 9), (5, 8)]) == 2
```

## Problem 2: Minimum Meeting Rooms (Sweep-Line Event Sorting)

**Statement:** Given $N \le 2 \times 10^5$ meetings $[s_i, e_i)$ (a meeting ending at $t$ frees its room for one starting at $t$), find the **minimum** number of conference rooms required to host all meetings without conflict.

### Intuition and Correctness Sketch

If $M$ meetings overlap at some instant $t$, clearly at least $M$ rooms are necessary. Conversely, coloring intervals in ascending start-time order always finds a free room among $M$ rooms whenever a meeting begins, because at most $M - 1$ other meetings are active at $s_i$. Therefore, the minimum room count equals the **maximum overlap depth** across all instants.

**Invariant:** Convert each $[s_i, e_i)$ into two events `(s_i, +1)` and `(e_i, -1)` and sort ascending by `(time, delta)`. Because `-1 < +1`, all departures at timestamp $t$ execute *before* arrivals at $t$, so `active` accurately equals the number of simultaneous half-open meetings after processing every timestamp boundary.

### Worked Dry Run

Input: `[(1, 4), (2, 5), (4, 6), (5, 7)]`.

| Event `(time, delta)` | Meaning | `active` After Event | `max_rooms` |
| :---: | :--- | :---: | :---: |
| `(1, +1)` | `[1, 4)` starts | `1` | `1` |
| `(2, +1)` | `[2, 5)` starts | `2` | `2` |
| `(4, -1)` | `[1, 4)` ends | `1` | `2` |
| `(4, +1)` | `[4, 6)` starts | `2` | `2` |
| `(5, -1)` | `[2, 5)` ends | `1` | `2` |
| `(5, +1)` | `[5, 7)` starts | `2` | `2` |
| `(6, -1)` | `[4, 6)` ends | `1` | `2` |
| `(7, -1)` | `[5, 7)` ends | `0` | `2` |

Peak simultaneous meetings: `2`. Notice that processing `(4, +1)` before `(4, -1)` would wrongly spike `active` to `3`.

### Python 3 Implementation

```python
def min_meeting_rooms(meetings: list[tuple[int, int]]) -> int:
    """Return the minimum rooms needed for half-open [start, end) meetings."""
    events: list[tuple[int, int]] = []
    for start, end in meetings:
        events.append((start, 1))
        events.append((end, -1))
    events.sort()  # (-1) comes before (+1) at equal timestamps

    active = 0
    best = 0
    for _, delta in events:
        active += delta
        if active > best:
            best = active
    return best


assert min_meeting_rooms([(1, 4), (2, 5), (4, 6), (5, 7)]) == 2
assert min_meeting_rooms([(0, 10), (1, 5), (2, 6)]) == 3
```

## Problem 3: Deadline Course Scheduling (Regret Greedy with Max-Heap)

**Statement:** Given $N \le 2 \times 10^5$ courses where course $i$ takes duration $d_i > 0$ and must finish on or before deadline $t_i$, take courses sequentially starting at time $0$ to **maximize** the number of completed courses.

### Intuition and Correctness Sketch

Purely greedy rules fail: taking the shortest course first can miss an urgent deadline, while taking the earliest-deadline course first can waste time on one giant course that blocks two shorter ones. **Regret greedy** combines deadline sorting with a max-heap of accepted durations:
1. Sort courses by ascending deadline $t_i$.
2. Tentatively take each course: `total_time += d_i`, push `-d_i` to `max_heap`.
3. If `total_time > t_i`, pop and discard the single longest course taken so far (`total_time -= -heapq.heappop(max_heap)`).

**Invariant (Exchange Argument):** After processing the first $i$ courses, `max_heap` holds a feasible subset of maximum possible cardinality $k$, and among all feasible subsets of size $k$ from the first $i$ courses, it has the **minimum possible total duration**. Dropping the largest duration whenever an overflow occurs preserves size $k$ while strictly minimizing `total_time`, maximizing slack for all future deadlines.

### Worked Dry Run

Input (already sorted by deadline): `[(4, 5), (3, 6), (2, 7), (3, 8)]` as `(duration, deadline)`.

| Step | Course `(d, t)` | Tentative `total_time` | Overflow (`> t`)? | Action | Kept Durations | Final `total_time` |
| :---: | :---: | :---: | :---: | :--- | :--- | :---: |
| 1 | `(4, 5)` | `4` | No (`4 <= 5`) | Keep `4` | `[4]` | `4` |
| 2 | `(3, 6)` | `7` | Yes (`7 > 6`) | Pop longest (`4`) | `[3]` | `3` |
| 3 | `(2, 7)` | `5` | No (`5 <= 7`) | Keep `2` | `[3, 2]` | `5` |
| 4 | `(3, 8)` | `8` | No (`8 <= 8`) | Keep `3` | `[3, 2, 3]` | `8` |

Maximum completed courses: `3` (durations `3, 2, 3`, finishing at time `8 <= 8`).

### Python 3 Implementation

```python
import heapq


def max_courses_by_deadline(courses: list[tuple[int, int]]) -> int:
    """Return max count of (duration, deadline) courses completable sequentially."""
    ordered = sorted(courses, key=lambda item: item[1])
    total_time = 0
    max_heap: list[int] = []  # store negated durations for a max-heap

    for duration, deadline in ordered:
        total_time += duration
        heapq.heappush(max_heap, -duration)
        if total_time > deadline:
            longest = -heapq.heappop(max_heap)
            total_time -= longest
    return len(max_heap)


assert max_courses_by_deadline([(4, 5), (3, 6), (2, 7), (3, 8)]) == 3
assert max_courses_by_deadline([(5, 4), (2, 2)]) == 1
```

## Common Pitfalls

- **Wrong event tie-breaking in sweep-line:** Half-open intervals `[s, e)` require `-1` before `+1` at equal coordinates; closed intervals `[s, e]` where touching counts as overlap require `+1` before `-1` (`key=lambda e: (e[0], -e[1])`).
- **Initializing `last_end = 0` when coordinates can be negative:** If start times can be negative, `last_end = 0` silently skips valid early intervals; use `-10**18` (or `-math.inf`).
- **Using `if duration > deadline: continue` carelessly without understanding heap push/pop:** Pushing `duration` and immediately popping it when `total_time > deadline` naturally discards impossible single courses where `duration > deadline`, keeping the loop branch-free.

## Complexity Summary

| Problem | Greedy / Sorting Pattern | Time Complexity | Extra Space |
| :--- | :--- | :---: | :---: |
| Movie Festival | Sort by end time + linear scan | $O(N \log N)$ | $O(N)$ |
| Minimum Meeting Rooms | Sweep-line event sorting | $O(N \log N)$ | $O(N)$ |
| Deadline Course Scheduling | Sort by deadline + max-heap regret | $O(N \log N)$ | $O(N)$ |
