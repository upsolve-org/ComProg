# Two Pointers

Two pointers replace nested $O(N^2)$ loops over pairs $(i, j)$ with a single $O(N)$ pass whenever the search space has a monotonic order. Every pointer starts at an extreme and moves in only one direction, so the total work is bounded by the number of elements rather than the number of pairs.

## Intuition and Recognition

Reach for two pointers when a problem asks about pairs $(i, j)$ or matching positions across one or two sequences and at least one of these structures is present:

- **Opposite-end convergence (`left` starts at `0`, `right` starts at `N - 1`):** The array is sorted (or can be sorted because relative original order does not matter). Increasing `left` strictly raises `a[left] + a[right]`; decreasing `right` strictly lowers it. Classic triggers: 2-Sum, 3-Sum, counting pairs with sum $\le S$, container with most water, greedy two-end card picking.
- **Same-direction chase (`left = 0`, `right = 0`):** As `right` increases, the smallest valid `left` (or largest valid `left`) never moves backward. Classic triggers: counting pairs on a sorted array with $a[j] - a[i] \le D$, removing duplicates in place, partitioning arrays.
- **Two-stream merge (`i` in `A`, `j` in `B`):** Two sorted arrays must be merged, intersected, or paired (e.g., for every $b_j$, count how many $a_i < b_j$).

When does two pointers **fail**? Whenever moving a pointer does not guarantee which direction the predicate moves. For example, finding two indices with `a[i] + a[j] == target` on an **unsorted** array cannot use opposite-end pointers without sorting first (or using a hash table). Similarly, counting pairs where $a[j] - a[i] = D$ with arbitrary signs in an unsorted array needs a hash map or sorting.

## Formal Proofs and Amortized Analysis

### Proof of Correctness: Opposite-End 2-Sum

Suppose $a[0] \le a[1] \le \dots \le a[N-1]$ and we want indices $i < j$ with $a[i] + a[j] = T$. Maintain the loop invariant:

> **Invariant:** If any valid pair $(i^*, j^*)$ with $i^* < j^*$ exists in the array, then at the start of every iteration, $\text{left} \le i^* < j^* \le \text{right}$.

- **Base case:** Initially $\text{left} = 0$ and $\text{right} = N - 1$, so $0 \le i^* < j^* \le N - 1$ trivially holds.
- **Inductive step:** Let $s = a[\text{left}] + a[\text{right}]$.
  - If $s = T$, we found a valid pair and return it.
  - If $s < T$, then for **every** index $k \in [\text{left} + 1, \text{right}]$, because $a$ is sorted, $a[\text{left}] + a[k] \le a[\text{left}] + a[\text{right}] < T$. Therefore $\text{left}$ cannot be $i^*$ for any remaining partner $k \le \text{right}$. Incrementing $\text{left} \leftarrow \text{left} + 1$ preserves $\text{left} \le i^* < j^* \le \text{right}$.
  - If $s > T$, symmetrically, for every $k \in [\text{left}, \text{right} - 1]$, $a[k] + a[\text{right}] \ge a[\text{left}] + a[\text{right}] > T$. Thus $\text{right}$ cannot be $j^*$, and decrementing $\text{right} \leftarrow \text{right} - 1$ preserves the invariant.
- **Termination and complexity:** Define the gap $\Delta = \text{right} - \text{left}$. Initially $\Delta = N - 1$. Every mismatch moves exactly one pointer inward, strictly decreasing $\Delta$ by $1$. The loop ends as soon as $\Delta \le 0$ (`left >= right`), taking at most $N - 1$ iterations, i.e., $O(N)$ time.

Notice why moving **at least one** pointer on every branch is mandatory: if neither pointer moves, $\Delta$ stalls and the loop runs forever.

### Amortized Bound: Same-Direction Chase and Two-Stream Merge

- **Same-direction chase:** The outer pointer `right` advances from $0$ to $N - 1$ ($N$ steps). The inner pointer `left` starts at $0$, never decreases, and never exceeds `right + 1` (at most $N$ steps). Total pointer increments $\le 2N$, giving $\Theta(N)$ time.
- **Two-stream merge:** On every step of `while i < n and j < m:`, either `i` increases by $1$ or `j` increases by $1$. The remaining tail loop drains whichever index has not reached its end. Since `i` moves $N$ times and `j` moves $M$ times in total, the merge performs exactly $N + M$ element placements and at most $N + M - 1$ comparisons: $\Theta(N + M)$.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Opposite-End 2-Sum

Input: `arr = [1, 2, 4, 6, 10]` (sorted), `target = 8`.

| Iteration | `left` | `right` | `arr[left]` | `arr[right]` | Sum `s` | Comparison vs `8` | Action |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 0 | 4 | 1 | 10 | 11 | `11 > 8` | `right` 4 -> 3 (eliminates `10`) |
| 2 | 0 | 3 | 1 | 6 | 7 | `7 < 8` | `left` 0 -> 1 (eliminates `1`) |
| 3 | 1 | 3 | 2 | 6 | 8 | `8 == 8` | Found 1-based pair `(2, 4)` |

Every single comparison discarded an entire row or column of the conceptual $N \times N$ pair-sum matrix in $O(1)$.

### Dry Run 2: Two-Stream Merge

Input: `a = [1, 4, 7]`, `b = [2, 4, 5, 9]`.

| Step | `i` (`a[i]`) | `j` (`b[j]`) | Compare `a[i] <= b[j]` | Appended | `res` |
| :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 0 (`1`) | 0 (`2`) | `1 <= 2` (True) | `1` (`i` -> 1) | `[1]` |
| 2 | 1 (`4`) | 0 (`2`) | `4 <= 2` (False) | `2` (`j` -> 1) | `[1, 2]` |
| 3 | 1 (`4`) | 1 (`4`) | `4 <= 4` (True, stable) | `4` (`i` -> 2) | `[1, 2, 4]` |
| 4 | 2 (`7`) | 1 (`4`) | `7 <= 4` (False) | `4` (`j` -> 2) | `[1, 2, 4, 4]` |
| 5 | 2 (`7`) | 2 (`5`) | `7 <= 5` (False) | `5` (`j` -> 3) | `[1, 2, 4, 4, 5]` |
| 6 | 2 (`7`) | 3 (`9`) | `7 <= 9` (True) | `7` (`i` -> 3) | `[1, 2, 4, 4, 5, 7]` |
| Tail | `i == 3` | 3 (`9`) | Drain `b[3:]` | `9` (`j` -> 4) | `[1, 2, 4, 4, 5, 7, 9]` |

Using `a[i] <= b[j]` (not `<`) guarantees stability: equal elements from `a` stay before equal elements from `b`.

## Clean Python Reference Implementations

### 1. Opposite-End 2-Sum (Sorted Values and Original Indices)

If the input is unsorted and original 1-based indices are required, pair each element with its original position before sorting:

```python
def two_sum_sorted(arr, target):
    """
    Finds 1-based indices (i, j) in a SORTED list such that arr[i-1] + arr[j-1] == target.
    Returns (-1, -1) if no valid pair exists.
    Time: O(N), Extra Space: O(1).
    """
    left = 0
    right = len(arr) - 1
    while left < right:
        s = arr[left] + arr[right]
        if s == target:
            return left + 1, right + 1
        if s < target:
            left += 1
        else:
            right -= 1
    return -1, -1


def two_sum_unsorted_indices(arr, target):
    """
    Finds original 1-based indices (i, j) with arr[i-1] + arr[j-1] == target.
    Time: O(N log N), Extra Space: O(N).
    """
    indexed = sorted((val, idx + 1) for idx, val in enumerate(arr))
    left = 0
    right = len(indexed) - 1
    while left < right:
        s = indexed[left][0] + indexed[right][0]
        if s == target:
            i, j = indexed[left][1], indexed[right][1]
            return (i, j) if i < j else (j, i)
        if s < target:
            left += 1
        else:
            right -= 1
    return -1, -1
```

### 2. 3-Sum (Unique Triplets in $O(N^2)$)

Fix the smallest element `a[i]` of the triplet, then run opposite-end 2-Sum on `a[i+1 .. N-1]` for target `target - a[i]`. Skip duplicate values at both the outer anchor and the inner pointers to emit each unique triplet once:

```python
def three_sum_unique(arr, target=0):
    """
    Returns all unique sorted triplets (x, y, z) from arr summing to target.
    Time: O(N^2), Extra Space: O(N) for sorted copy (excluding output).
    """
    a = sorted(arr)
    n = len(a)
    triplets = []

    for i in range(n - 2):
        # Skip duplicate outer anchors
        if i > 0 and a[i] == a[i - 1]:
            continue
        # Early pruning: smallest possible sum already exceeds target
        if a[i] + a[i + 1] + a[i + 2] > target:
            break
        # Largest possible sum with anchor a[i] is still too small
        if a[i] + a[n - 2] + a[n - 1] < target:
            continue

        left = i + 1
        right = n - 1
        need = target - a[i]
        while left < right:
            s = a[left] + a[right]
            if s == need:
                triplets.append((a[i], a[left], a[right]))
                left += 1
                right -= 1
                while left < right and a[left] == a[left - 1]:
                    left += 1
                while left < right and a[right] == a[right + 1]:
                    right -= 1
            elif s < need:
                left += 1
            else:
                right -= 1

    return triplets
```

### 3. Same-Direction Chase: Counting Pairs Within Distance $D$

Given a sorted array $a$ and threshold $D \ge 0$, count pairs $(i, j)$ with $i < j$ and $a[j] - a[i] \le D$. For each `right`, advance `left` until `a[right] - a[left] <= D`; then every $i \in [\text{left}, \text{right} - 1]$ pairs validly with `right`:

```python
def count_pairs_within_diff(arr, max_diff):
    """
    Counts pairs (i, j) with i < j and |arr[j] - arr[i]| <= max_diff.
    Time: O(N log N) for sorting + O(N) chase.
    """
    a = sorted(arr)
    left = 0
    pairs = 0
    for right in range(len(a)):
        while a[right] - a[left] > max_diff:
            left += 1
        pairs += right - left  # valid partners i in [left, right - 1]
    return pairs
```

### 4. Two-Stream Merge and Cross-Array Counting

```python
def merge_sorted_arrays(a, b):
    """Stably merges two sorted lists in O(len(a) + len(b)) time."""
    i = j = 0
    n, m = len(a), len(b)
    res = []
    while i < n and j < m:
        if a[i] <= b[j]:
            res.append(a[i])
            i += 1
        else:
            res.append(b[j])
            j += 1
    if i < n:
        res.extend(a[i:])
    if j < m:
        res.extend(b[j:])
    return res


def count_strictly_smaller_per_b(a, b):
    """
    Given sorted arrays a and b, returns for each b[j] the count of elements in a
    strictly less than b[j].
    Time: O(len(a) + len(b)), Extra Space: O(len(b)).
    """
    i = 0
    n = len(a)
    ans = []
    for x in b:
        while i < n and a[i] < x:
            i += 1
        ans.append(i)
    return ans
```

## Common Pitfalls and Edge Cases

1. **Duplicate counting in 2-Sum:** If you need the *number* of pairs summing to `target` (not just one pair), advancing `left += 1; right -= 1` on a match misses duplicate combinations! When `a[left] == a[right]`, all $c = \text{right} - \text{left} + 1$ elements are equal and contribute $\binom{c}{2} = c(c - 1) / 2$ pairs, then break. Otherwise count duplicates $c_L$ on the left and $c_R$ on the right, add $c_L \cdot c_R$, and jump past both blocks.
2. **Self-pairing (`left <= right`):** Using `<=` lets an element pair with itself when $2 \cdot a[i] = \text{target}$. Keep `while left < right:`.
3. **Forgetting to sort before opposite-end or chase pointers:** Never assume input is sorted unless the problem statement explicitly promises non-decreasing order.
4. **Empty or 1-element inputs:** `two_sum_sorted([], t)` sets `right = -1`, so `left < right` is immediately `False` and returns `(-1, -1)` safely. In `three_sum_unique`, `range(n - 2)` is safely empty for $N < 3$.
5. **Pair count vs subarray count:** In `count_pairs_within_diff`, `right - left` excludes `(right, right)` because we require $i < j$. In subarray counting, `right - left + 1` includes the single-element subarray `[right..right]`. Do not confuse the two formulas.

## Exact Time and Space Complexity

| Algorithm | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| `two_sum_sorted` | $O(N)$ | $O(1)$ | Requires pre-sorted input |
| `two_sum_unsorted_indices` | $O(N \log N)$ | $O(N)$ | Stores `(value, index)` pairs |
| `three_sum_unique` | $O(N^2)$ | $O(N)$ | Dominated by nested inward scans |
| `count_pairs_within_diff` | $O(N \log N)$ | $O(N)$ | $O(N)$ if input is already sorted |
| `merge_sorted_arrays` | $O(N + M)$ | $O(N + M)$ | Stable when using `<=` |
| `count_strictly_smaller_per_b` | $O(N + M)$ | $O(M)$ | Both `a` and `b` must be sorted |
