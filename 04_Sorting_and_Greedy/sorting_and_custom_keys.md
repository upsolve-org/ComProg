# Sorting with Custom Keys

Sorting rarely solves a contest problem alone, yet it unlocks almost every downstream algorithm: two pointers, binary search, sweep lines, interval greedy, and coordinate-compressed data structures. Mastery means knowing how to express multi-key orderings cleanly, when a pairwise comparator is valid, how stability works, and how to compress sparse domains or tie-break sweep-line events without subtle bugs.

## Intuition and Recognition

Reach for custom sorting and coordinate transformations when you see:

- **Multi-criteria ordering:** "Sort players by score descending, penalties ascending, then name lexicographically." Use a tuple key.
- **Pairwise interaction order:** "Arrange strings/numbers/jobs so an adjacent pair $(a, b)$ is optimal before $(b, a)$." Use `functools.cmp_to_key` with an integer or string comparison — never floating-point division.
- **Huge coordinates, small $N$:** Values up to $10^9$ or $10^{18}$ with $N \le 2 \times 10^5$, where you want to index a frequency table, Fenwick tree, or segment tree. Use coordinate compression.
- **Overlapping intervals / active count:** "Maximum concurrent meetings", "total length covered by union of segments", or "point covered by the most intervals". Convert intervals to endpoint events and run a sorted sweep line.

## Strict Weak Ordering and Stability

### Strict Weak Ordering Rules

Every comparison-based sort assumes the strict comparison relation $a \prec b$ ("$a$ must come strictly before $b$") satisfies four axioms of a **Strict Weak Ordering**:

1. **Irreflexivity:** $a \prec a$ is always `False`.
2. **Asymmetry:** If $a \prec b$ is `True`, then $b \prec a$ must be `False`.
3. **Transitivity:** If $a \prec b$ and $b \prec c$, then $a \prec c$.
4. **Transitivity of incomparability:** Define $a \sim b$ when neither $a \prec b$ nor $b \prec a$. If $a \sim b$ and $b \sim c$, then $a \sim c$.

In Python's `functools.cmp_to_key(cmp)`, `cmp(a, b)` must return:
- a negative integer (e.g. `-1`) when $a \prec b$,
- `0` when $a \sim b$ (equivalent keys),
- a positive integer (e.g. `1`) when $b \prec a$.

**Why violating `0` on ties breaks sorting:** If you write `return -1 if s1 + s2 > s2 + s1 else 1` without returning `0` when `s1 + s2 == s2 + s1`, then `cmp(a, a)` returns `1` instead of `0`, violating irreflexivity and asymmetry. In Python this destroys stability and can produce arbitrary orderings; in C++'s `std::sort` the equivalent `<=` causes out-of-bounds memory reads and segmentation faults.

### Proof of Transitivity for Largest Concatenated Number

Why is the comparator $a \prec b \iff \text{str}(a) + \text{str}(b) > \text{str}(b) + \text{str}(a)$ valid? Let $d(x) = 10^{\text{len}(\text{str}(x))}$. Concatenating $a$ before $b$ gives $a \cdot d(b) + b$. Thus for positive integers $a, b$:

$$a \cdot d(b) + b > b \cdot d(a) + a \iff a(d(b) - 1) > b(d(a) - 1) \iff \frac{a}{d(a) - 1} > \frac{b}{d(b) - 1}$$

Because the pairwise test reduces to comparing a real-valued key $f(x) = \frac{x}{d(x) - 1}$ (the repeating decimal $0.\overline{x}$), irreflexivity, asymmetry, and transitivity hold automatically! (Zero maps to $f(0) = 0$, strictly less than every positive number, and ties among zeros satisfy `"0" + "0" == "0" + "0"`.)

### Timsort Stability and Multi-Pass Sorting

Python's Timsort is **guaranteed stable**: if `key(a) == key(b)`, `a` stays before `b` in the sorted output. This has two practical consequences:

1. **No need to include original index as a tie-breaker** when ascending original index is desired — Timsort already preserves it.
2. **Multi-pass stable sorting (least significant key first):** When one key is a string that must be sorted descending (you cannot negate a string `-name`!), sort by the secondary key first with `reverse=True`, then sort by the primary key:

```python
# Sort by score ascending, tie-break by name DESCENDING
records.sort(key=lambda r: r[1], reverse=True)  # secondary key first
records.sort(key=lambda r: r[0])                # primary key second (stable!)
```

## Coordinate Compression and Sweep-Line Tie-Breaking

### Coordinate Compression

Given values $a[0..N-1]$ in $[-10^9, 10^9]$:
1. Extract and sort unique values: `vals = sorted(set(a))` of length $U \le N$.
2. Map each value `x` to its rank `0 <= rank < U` via a dictionary `{v: i for i, v in enumerate(vals)}` (or `bisect_left(vals, x)`).
3. To decompress rank `r` back to the original value, read `vals[r]`.

Every order relation ($a[i] < a[j]$, $a[i] = a[j]$) is preserved identically on compressed ranks.

### Sweep-Line Event Tie-Breaking

When turning intervals into `(coord, delta)` events, equal coordinates require deliberate tie-breaking:

- **Half-open intervals `[l, r)`** (e.g., meeting from `1` to `4` and next from `4` to `6` share a room): at coordinate `4`, the ending event `(4, -1)` must be processed **before** the starting event `(4, +1)`. Standard ascending tuple sort `(coord, delta)` already places `-1 < +1`!
- **Closed intervals `[l, r]`** (e.g., segments `[1, 4]` and `[4, 6]` overlap at integer point `4`): at coordinate `4`, the starting event `(4, +1)` must be processed **before** the ending event `(4, -1)`. Sort by `(coord, -delta)` (or emit `(l, 0)` for start and `(r, 1)` for end).

## Step-by-Step Worked Dry Runs

### Dry Run 1: Largest Concatenated Number

Input: `[3, 30, 34, 5, 9]`. Compare repeating-decimal ranks $f(x) = x / (10^{|x|} - 1)$:

| String `x` | Pairwise check against neighbor | Repeating decimal $0.\overline{x}$ | Final position |
| :---: | :--- | :---: | :---: |
| `"9"` | `"95" > "59"` | `0.9999...` | 1 |
| `"5"` | `"534" > "345"` | `0.5555...` | 2 |
| `"34"` | `"343" > "334"` | `0.3434...` | 3 |
| `"3"` | `"330" > "303"` | `0.3333...` | 4 |
| `"30"` | smallest | `0.3030...` | 5 |

Joined result: `"9534330"`. Notice why lexicographic string sort fails: `"30" > "3"`, which would wrongly yield `"9534303"`.

### Dry Run 2: Coordinate Compression

Input: `a = [1000000000, -5, 42, -5, 1000000000]`.
- `unique_sorted = [-5, 42, 1000000000]` ($U = 3$).
- `rank = {-5: 0, 42: 1, 1000000000: 2}`.
- Compressed array: `[2, 0, 1, 0, 2]`.

### Dry Run 3: Sweep-Line Tie-Breaking (`[l, r)` vs `[l, r]`)

Intervals: `(1, 4)`, `(2, 5)`, `(4, 6)`. Events: `(1,+1), (2,+1), (4,-1), (4,+1), (5,-1), (6,-1)`.

| Step | Half-open `[l, r)` order `(coord, delta)` | Active | Closed `[l, r]` order `(coord, -delta)` | Active |
| :---: | :--- | :---: | :--- | :---: |
| 1 | `(1, +1)` | 1 | `(1, +1)` | 1 |
| 2 | `(2, +1)` | 2 | `(2, +1)` | 2 |
| 3 | `(4, -1)` (end first) | 1 | `(4, +1)` (start first) | **3** |
| 4 | `(4, +1)` | 2 | `(4, -1)` | 2 |
| 5 | `(5, -1)` | 1 | `(5, -1)` | 1 |
| 6 | `(6, -1)` | 0 | `(6, -1)` | 0 |

Half-open maximum overlap is `2`; closed maximum overlap is `3` (all three contain point `4`). Flipping a single tie-break sign changes the answer!

## Clean Python Reference Implementations

### 1. Tuple Keys and Multi-Pass Stable Sort

```python
def sort_players(players):
    """
    players: list of (rating, penalty, name).
    Order: rating DESC, penalty ASC, name ASC.
    Time: O(N log N), Space: O(N).
    """
    return sorted(players, key=lambda p: (-p[0], p[1], p[2]))


def sort_by_group_asc_name_desc(records):
    """
    records: list of (group_id, name).
    Uses Timsort stability when descending non-numeric keys are needed.
    """
    res = list(records)
    res.sort(key=lambda r: r[1], reverse=True)  # secondary: name DESC
    res.sort(key=lambda r: r[0])                # primary: group_id ASC
    return res
```

### 2. Custom Comparator via `cmp_to_key` (Largest Number and Exact Ratio)

```python
from functools import cmp_to_key


def largest_concatenated_number(numbers):
    """
    Arranges non-negative integers to form the largest possible decimal string.
    Time: O(N log N * L) where L is max digit length.
    """
    if not numbers:
        return "0"

    def compare(s1, s2):
        ab = s1 + s2
        ba = s2 + s1
        if ab > ba:
            return -1
        if ab < ba:
            return 1
        return 0

    strs = [str(x) for x in numbers]
    strs.sort(key=cmp_to_key(compare))
    if strs[0] == "0":  # all-zeros edge case: [0, 0, 0] -> "0"
        return "0"
    return "".join(strs)


def sort_by_ratio_desc(items):
    """
    Sorts (weight, time) pairs with time > 0 by weight / time descending
    using exact integer cross-multiplication (zero floating-point error).
    """
    def compare(a, b):
        lhs = a[0] * b[1]
        rhs = b[0] * a[1]
        if lhs > rhs:
            return -1
        if lhs < rhs:
            return 1
        return 0

    return sorted(items, key=cmp_to_key(compare))
```

### 3. Coordinate Compression

```python
def coordinate_compression(arr):
    """
    Maps arbitrary comparable values in arr to dense 0-based ranks [0 .. U-1].
    Returns (compressed, unique_sorted).
    Time: O(N log N), Space: O(N).
    """
    unique_sorted = sorted(set(arr))
    val_to_rank = {val: idx for idx, val in enumerate(unique_sorted)}
    compressed = [val_to_rank[x] for x in arr]
    return compressed, unique_sorted
```

### 4. Sweep-Line Maximum Overlap and Union Length

```python
def max_overlap(intervals, closed=False):
    """
    Maximum number of intervals overlapping at any point.
    closed=False: half-open [l, r) (touching endpoints do not overlap).
    closed=True:  closed [l, r]    (touching endpoints do overlap).
    Time: O(N log N), Space: O(N).
    """
    events = []
    for l, r in intervals:
        events.append((l, 1))
        events.append((r, -1))

    if closed:
        events.sort(key=lambda e: (e[0], -e[1]))  # +1 before -1 on ties
    else:
        events.sort(key=lambda e: (e[0], e[1]))   # -1 before +1 on ties

    active = 0
    best = 0
    for _, delta in events:
        active += delta
        if active > best:
            best = active
    return best


def union_length(intervals):
    """Total length covered by the union of [l, r] intervals in O(N log N)."""
    if not intervals:
        return 0
    segs = sorted(intervals)
    total = 0
    cur_l, cur_r = segs[0]
    for l, r in segs[1:]:
        if l <= cur_r:
            if r > cur_r:
                cur_r = r
        else:
            total += cur_r - cur_l
            cur_l, cur_r = l, r
    total += cur_r - cur_l
    return total
```

## Common Pitfalls and Edge Cases

1. **Omitting `return 0` in `cmp_to_key`:** Always handle all three outcomes (`-1`, `0`, `+1`) so equal items satisfy irreflexivity and stability.
2. **Floating-point precision loss in ratio keys:** Python `float` has only 53 bits of significand (~15–17 decimal digits). Two distinct fractions around $10^9 / (10^9 - 1)$ and $(10^9 + 1) / 10^9$ can round to the exact same `float`! Use integer cross-multiplication `w1 * t2` vs `w2 * t1` inside `cmp_to_key` (Python integers have arbitrary precision, so there is never overflow).
3. **All-zeros edge case in Largest Concatenated Number:** `[0, 0]` sorts to `["0", "0"]` and joins to `"00"` unless you explicitly return `"0"` when `strs[0] == "0"`.
4. **Slow `cmp_to_key` on large inputs:** If $N = 3 \times 10^5$ and a simple tuple key exists, use `key=...` instead of `cmp_to_key` to avoid TLE in CPython.
5. **Forgetting to handle empty intervals or inverted sweep tie-breaks:** Check whether the statement allows `l == r` (zero-length intervals) and whether touching endpoints count as overlapping before choosing `(coord, delta)` vs `(coord, -delta)`.

## Exact Time and Space Complexity

| Operation | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| `sorted` / `list.sort` (tuple key) | $O(N \log N)$ | $O(N)$ | Stable Timsort; $O(N)$ if already sorted |
| `cmp_to_key` custom comparator | $O(N \log N \cdot C)$ | $O(N)$ | $C$ = cost of one comparison |
| Multi-pass stable sort ($k$ keys) | $O(k N \log N)$ | $O(N)$ | Sort least significant key first |
| `coordinate_compression` | $O(N \log N)$ | $O(N)$ | $O(1)$ lookup per value via dict |
| `max_overlap` (sweep line) | $O(N \log N)$ | $O(N)$ | $2N$ events sorted once |
| `union_length` (interval merge) | $O(N \log N)$ | $O(N)$ | Single linear merge after sort |
