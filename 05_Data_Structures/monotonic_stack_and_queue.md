# Monotonic Stack and Monotonic Queue (Deque)

A **Monotonic Stack** maintains indices whose array values are strictly increasing or strictly decreasing, answering "nearest greater/smaller element" and "largest rectangle in histogram" in $\Theta(N)$ total time. A **Monotonic Deque** extends the same idea with $O(1)$ front removals to compute **sliding-window maximum and minimum** in $\Theta(N)$ total time instead of $O(N \log N)$.

---

## 1. Core Idea: Pruning Dominated Candidates

Both structures rely on one elimination invariant:

> If an earlier index $j < i$ is **dominated** by $i$ (for example, $a[j] \le a[i]$ when searching for a future maximum), then $j$ can **never** be the answer for any future position $t \ge i$ because $i$ is both better in value and newer (closer / expires later).

Therefore we pop dominated elements from the back immediately before pushing $i$. Because every remaining element is undominated, the stored values are automatically **monotone** from bottom/front to top/back.

### Formal Amortized $O(N)$ Proof (Accounting Method)

Even though a single iteration of the outer `for` loop can run a `while` loop that pops $O(N)$ elements, the **total** running time is strictly linear:

- **Pushes:** Each index $i \in \{0, 1, \dots, N-1\}$ is pushed onto the stack or deque **at most once** $\implies \le N$ pushes total.
- **Pops:** An index can only be popped if it is currently inside the structure, and once popped it is **never re-inserted** $\implies \le N$ pops total (counting both back pops and front pops).
- **Total work:** Each push and pop takes $O(1)$ time, so the entire scan executes at most $2N$ container operations = $\Theta(N)$ worst-case total time, or **$O(1)$ amortized per element**.

---

## 2. Three Classic Patterns

### Pattern A: Next Strictly Greater Element

Scan $i$ from $0$ to $N - 1$ (or $N - 1$ down to $0$). Maintain a stack of indices with **non-increasing** values:
- While `stack` is non-empty and `a[i] > a[stack[-1]]`, index `i` is the first strictly greater element to the right of `stack[-1]`; pop it and record `ans[prev] = i`.
- Push `i`.

Strict vs non-strict control:
- Next **strictly greater** (`>`): pop while `a[i] > a[stack[-1]]`.
- Next **greater or equal** (`>=`): pop while `a[i] >= a[stack[-1]]`.

### Pattern B: Largest Rectangle in a Histogram

Every maximal rectangle has height equal to some bar $h[k]$, extending left to the nearest strictly shorter bar $L[k]$ and right to the nearest strictly shorter bar $R[k]$, giving area:
$$\text{Area}(k) = h[k] \cdot (R[k] - L[k] - 1).$$

Maintain a stack of indices with **strictly increasing** heights and append a dummy sentinel `0` at index $N$ to flush all remaining bars:
- When bar $i$ has $h[i] \le h[\text{stack}[-1]]$, pop `mid = stack.pop()`.
- Its right boundary is $i$, and its left boundary is `stack[-1]` (or `-1` if the stack is now empty), so width is `i - left - 1`.
- *What about equal heights?* If $h[j] = h[k]$ ($j < k$) with no shorter bar between them, popping $j$ early underestimates $j$'s width, but $k$ remains on the stack and later inherits $j$'s true left boundary — so the global maximum is exact!

### Pattern C: Sliding-Window Maximum (Monotonic Deque)

For each window $[i - K + 1, i]$ of length $K$:
1. **Expire from front:** if `dq[0] <= i - K`, `dq.popleft()`.
2. **Prune dominated from back:** while `dq` and `a[dq[-1]] <= a[i]`, `dq.pop()`.
3. **Push current index:** `dq.append(i)`.
4. **Read extremum:** once `i >= K - 1`, `a[dq[0]]` is the exact maximum of the window.

For **Sliding-Window Minimum**, simply flip `<=` to `>=` in step 2 so the deque stays monotonically increasing from front to back.

---

## 3. Worked Step-by-Step Dry Runs

### Dry Run 1: Largest Rectangle in Histogram

Input: `h = [2, 1, 5, 6, 2, 3]`, with appended sentinel `h[6] = 0`:

| `i` | `h[i]` | Popped Bars & Areas Computed | Stack Indices (Heights) After Step | `best` |
|---|---|---|---|---|
| 0 | 2 | none | `[0]` (`[2]`) | 0 |
| 1 | 1 | pop `0` ($h=2$), `left=-1`, width $1 - (-1) - 1 = 1$, area $2 \times 1 = 2$ | `[1]` (`[1]`) | 2 |
| 2 | 5 | none | `[1, 2]` (`[1, 5]`) | 2 |
| 3 | 6 | none | `[1, 2, 3]` (`[1, 5, 6]`) | 2 |
| 4 | 2 | pop `3` ($h=6$), `left=2`, width $4-2-1=1$, area $6$; pop `2` ($h=5$), `left=1`, width $4-1-1=2$, area $10$ | `[1, 4]` (`[1, 2]`) | 10 |
| 5 | 3 | none | `[1, 4, 5]` (`[1, 2, 3]`) | 10 |
| 6 | 0 | pop `5` ($h=3$, area $3$); pop `4` ($h=2$, `left=1`, width $4$, area $8$); pop `1` ($h=1$, `left=-1`, width $6$, area $6$) | `[6]` (`[0]`) | **10** |

### Dry Run 2: Sliding-Window Maximum (`a = [1, 3, -1, -3, 5, 3, 6, 7]`, `K = 3`)

| `i` | `a[i]` | Expired Front | Popped Back | Deque Indices (Values) | Window Max |
|---|---|---|---|---|---|
| 0 | 1 | — | — | `[0]` (`[1]`) | — |
| 1 | 3 | — | `0` ($1 \le 3$) | `[1]` (`[3]`) | — |
| 2 | -1 | — | — | `[1, 2]` (`[3, -1]`) | `3` |
| 3 | -3 | — | — | `[1, 2, 3]` (`[3, -1, -3]`) | `3` |
| 4 | 5 | `1` ($1 \le 1$) | `3, 2` ($\le 5$) | `[4]` (`[5]`) | `5` |
| 5 | 3 | — | — | `[4, 5]` (`[5, 3]`) | `5` |
| 6 | 6 | — | `5, 4` ($\le 6$) | `[6]` (`[6]`) | `6` |
| 7 | 7 | — | `6` ($\le 7$) | `[7]` (`[7]`) | `7` |

---

## 4. Clean, Complete Python Implementation

```python
import collections
import sys


def next_greater_indices(arr):
    """For each i, first j > i with arr[j] > arr[i], or -1 if none. O(N)."""
    n = len(arr)
    ans = [-1] * n
    stack = []
    for i, val in enumerate(arr):
        while stack and val > arr[stack[-1]]:
            ans[stack.pop()] = i
        stack.append(i)
    return ans


def largest_rectangle_histogram(heights):
    """Largest rectangular area in a histogram of unit-width bars. O(N)."""
    h = heights + [0]  # sentinel flushes all remaining bars
    stack = []
    best = 0
    for i, cur in enumerate(h):
        while stack and h[stack[-1]] >= cur:
            mid_h = h[stack.pop()]
            left = stack[-1] if stack else -1
            area = mid_h * (i - left - 1)
            if area > best:
                best = area
        stack.append(i)
    return best


def sliding_window_max(arr, k):
    """Maximum of every contiguous window of length k. O(N)."""
    dq = collections.deque()
    out = []
    for i, val in enumerate(arr):
        if dq and dq[0] <= i - k:
            dq.popleft()
        while dq and arr[dq[-1]] <= val:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            out.append(arr[dq[0]])
    return out


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    data = list(map(int, tokens))
    n = data[0]
    heights = data[1:1 + n]
    sys.stdout.write(str(largest_rectangle_histogram(heights)) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
6
2 1 5 6 2 3
```

Example output:

```text
10
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Pushing values instead of indices | Cannot compute rectangle widths or check if front index expired | Always store **indices** in the stack/deque and look up `arr[idx]` |
| Forgetting the trailing `0` sentinel in Histogram | Bars left on the stack at `i = n` are never evaluated | Append `0` (or loop `i` up to `n` with `cur = 0`) |
| Using `list.pop(0)` instead of `collections.deque.popleft()` | `list.pop(0)` is $O(N)$, turning sliding window into $O(N^2)$ | Always use `collections.deque` for monotonic queues |
| Wrong inequality (`<` vs `<=`) on duplicate values | Double-counting subarrays in "sum of subarray minimums" problems | Use strict `<` on one side and `<=` on the other to break ties uniquely |
| Checking `dq[0] < i - k` instead of `<= i - k` | Keeps an element from index `i - k`, creating a window of size `k + 1` | Expire whenever `dq[0] <= i - k` (i.e., `dq[0] < i - k + 1`) |

| Problem | Structure | Time | Space |
|---|---|---|---|
| Next / Previous Greater or Smaller | Monotonic Stack (`list`) | $\Theta(N)$ | $O(N)$ |
| Largest Rectangle in Histogram | Monotonic Stack (`list`) | $\Theta(N)$ | $O(N)$ |
| Sum of Subarray Minimums / Maximums | Monotonic Stack (`list`) | $\Theta(N)$ | $O(N)$ |
| Sliding-Window Maximum / Minimum | Monotonic Deque (`collections.deque`) | $\Theta(N)$ | $O(K)$ |
| Bounded-Window DP Optimization | Monotonic Deque (`collections.deque`) | $\Theta(N)$ per layer | $O(N)$ |
