# Longest Increasing Subsequence (LIS), LCS, and Edit Distance

Sequence DP asks for optimal order-preserving alignments inside one array (LIS) or between two sequences (LCS and Levenshtein edit distance). While quadratic DP handles $N \le 5000$, competitive programming routinely pushes $N$ to $2 \times 10^5$, requiring **Patience Sorting** with full reconstruction and the **LCS-to-LIS reduction**.

---

## 1. State Design Framework: LIS, LCS, and Edit Distance

| Component | LIS ($O(N \log N)$ Patience Sorting) | LCS of $A[0 \dots N-1], B[0 \dots M-1]$ | Levenshtein Edit Distance |
|---|---|---|---|
| **State** | `tails[k]`: minimum possible ending value of an increasing subsequence of length $k + 1$ | $dp[i][j]$: length of LCS of $A[0 \dots i-1]$ and $B[0 \dots j-1]$ | $dp[i][j]$: min edits to turn $A[0 \dots i-1]$ into $B[0 \dots j-1]$ |
| **Base Case** | `tails = []` (empty) | $dp[i][0] = dp[0][j] = 0$ | $dp[i][0] = i$, $dp[0][j] = j$ |
| **Transition** | Find first index `p` where `tails[p] >= x` (strict) or `> x` (non-decreasing); set `tails[p] = x` | If $A[i-1] = B[j-1]$: $dp[i-1][j-1] + 1$; else $\max(dp[i-1][j], dp[i][j-1])$ | If $A[i-1] = B[j-1]$: $dp[i-1][j-1]$; else $1 + \min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])$ |
| **Order** | Left-to-right over $i = 0 \dots N-1$ | Increasing $i$, increasing $j$ | Increasing $i$, increasing $j$ |
| **Answer** | `len(tails)` | $dp[N][M]$ | $dp[N][M]$ |
| **Reconstruction** | Store `tail_idx[p] = i` and `parent[i] = tail_idx[p - 1]`; walk back from `tail_idx[-1]` | Backtrack from $(N, M)$: diagonal on match, else step toward larger neighbor | Backtrack from $(N, M)$ matching cost equality (match/replace/delete/insert) |

---

## 2. Patience Sorting Invariant & Full LIS Reconstruction

### Why `tails` Is Always Sorted (and Why `tails` Is NOT the LIS!)

Suppose `tails[k]` is the minimum ending value among all increasing subsequences of length $k + 1$ seen so far. Every increasing subsequence of length $k + 2$ has a prefix of length $k + 1$ ending strictly before its last element, so `tails[k] < tails[k + 1]` (or `<=` for non-decreasing). Because `tails` stays sorted, binary search locates the replacement position `p` in $O(\log N)$.

**Crucial Trap:** Overwriting `tails[p]` with a smaller later element breaks chronological order inside `tails`! For example, on `[10, 20, 5]`, `tails` ends up as `[5, 20]`, which is **not** a subsequence of the input (5 appeared after 20).

### Exact Reconstruction via `tail_idx[]` and `parent[]`

Maintain two parallel arrays:
- `tail_idx[p]`: the **array index** $i$ currently occupying `tails[p]`.
- `parent[i]`: the array index of the element immediately preceding $A[i]$ in an optimal increasing subsequence ending at $i$.

When $A[i]$ lands at position `p`:
1. Set `parent[i] = tail_idx[p - 1]` if `p > 0`, else `-1`.
2. Set `tail_idx[p] = i` (and `tails[p] = A[i]`).

Because `tail_idx[p - 1]` was written **strictly before** index $i$ and satisfies $A[\text{tail\_idx}[p - 1]] < A[i]$ (strict) or $\le A[i]$ (non-decreasing), following `cur = parent[cur]` starting from `tail_idx[-1]` and reversing yields a guaranteed valid optimal LIS!

### Strictly Increasing vs. Non-Decreasing

| Variant | Binary Search Call | Behavior When `x` Equals `tails[p]` |
|---|---|---|
| **Strictly Increasing** ($<$) | `bisect_left(tails, x)` | Replaces `tails[p] = x` (cannot extend a chain ending in `x`) |
| **Non-Decreasing / LNDS** ($\le$) | `bisect_right(tails, x)` | Places `x` *after* all equal entries (extends chains ending in `x`) |
| **Strictly Decreasing** ($>$) | Negate all elements, run `bisect_left` | Equivalent to LIS on `[-a for a in A]` |
| **Non-Increasing** ($\ge$) | Negate all elements, run `bisect_right` | Equivalent to LNDS on `[-a for a in A]` |

---

## 3. LCS $\to$ LIS Reduction ($O(N \log N)$)

Standard LCS runs in $O(NM)$, which TLEs when $N = M = 10^5$. Whenever **one sequence $A$ is a permutation (all elements distinct)**:

1. Record `pos[A[i]] = i` for every element of $A$.
2. Convert $B$ into the index sequence $C = [\text{pos}[b] \text{ for } b \in B \text{ if } b \in \text{pos}]$.
3. Any common subsequence of $A$ and $B$ corresponds 1-to-1 with a **strictly increasing subsequence of $C$**!
4. Run $O(N \log N)$ Patience Sorting LIS on $C$.

**Extension when $A$ has few duplicates:** Replace each element $b \in B$ with all indices where $b$ occurs in $A$ listed in **strictly descending order**. Listing them descending guarantees no single element of $B$ can be matched to two positions in $A$ within a strictly increasing subsequence. Complexity is $O(K \log K)$ where $K = \sum_{b \in B} \text{count}_A(b)$.

---

## 4. Worked Dry Runs

### Dry Run A: Patience Sorting + Reconstruction on `A = [3, 1, 5, 2, 6, 4, 9]`

| Step $i$ | $A[i]$ | `pos` (`bisect_left`) | `tails` After Step | `tail_idx` After Step | `parent[i]` |
|---|---|---|---|---|---|
| $0$ | $3$ | $0$ | `[3]` | `[0]` | `-1` |
| $1$ | $1$ | $0$ | `[1]` | `[1]` | `-1` |
| $2$ | $5$ | $1$ | `[1, 5]` | `[1, 2]` | `1` |
| $3$ | $2$ | $1$ | `[1, 2]` | `[1, 3]` | `1` |
| $4$ | $6$ | $2$ | `[1, 2, 6]` | `[1, 3, 4]` | `3` |
| $5$ | $4$ | $2$ | `[1, 2, 4]` | `[1, 3, 5]` | `3` |
| $6$ | $9$ | $3$ | `[1, 2, 4, 9]` | `[1, 3, 5, 6]` | `5` |

Backtracking from `tail_idx[3] = 6`: $6 \to 5 \to 3 \to 1 \to -1$. Reversed indices: `[1, 3, 5, 6]` $\implies$ LIS values `[1, 2, 4, 9]` (length 4).

### Dry Run B: Levenshtein Edit Distance (`A = "KITTEN"`, `B = "SITTING"`)

| $dp[i][j]$ | `""` | `S` | `I` | `T` | `T` | `I` | `N` | `G` |
|---|---|---|---|---|---|---|---|---|
| `""` | $0$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ |
| `K` | $1$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ |
| `I` | $2$ | $2$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ |
| `T` | $3$ | $3$ | $2$ | $1$ | $2$ | $3$ | $4$ | $5$ |
| `T` | $4$ | $4$ | $3$ | $2$ | $1$ | $2$ | $3$ | $4$ |
| `E` | $5$ | $5$ | $4$ | $3$ | $2$ | $2$ | $3$ | $4$ |
| `N` | $6$ | $6$ | $5$ | $4$ | $3$ | $3$ | $2$ | $3$ |

Answer is $3$: replace `K`$\to$`S`, replace `E`$\to$`I`, insert `G`.

---

## 5. Clean Python 3 / PyPy3 Implementation

```python
import sys
from bisect import bisect_left, bisect_right


def lis_reconstruct(arr, strict=True):
    n = len(arr)
    tails = []
    tail_idx = []
    parent = [-1] * n
    search = bisect_left if strict else bisect_right

    for i, x in enumerate(arr):
        pos = search(tails, x)
        if pos > 0:
            parent[i] = tail_idx[pos - 1]
        if pos == len(tails):
            tails.append(x)
            tail_idx.append(i)
        else:
            tails[pos] = x
            tail_idx[pos] = i

    if not tail_idx:
        return []
    seq = []
    cur = tail_idx[-1]
    while cur != -1:
        seq.append(arr[cur])
        cur = parent[cur]
    seq.reverse()
    return seq


def lcs_via_lis_permutation(a, b):
    pos = {val: i for i, val in enumerate(a)}
    mapped = [pos[val] for val in b if val in pos]
    idx_lis = lis_reconstruct(mapped, strict=True)
    return [a[i] for i in idx_lis]


def edit_distance_rolling(s, t):
    # Ensure t is the shorter string for O(min(N, M)) space
    if len(s) < len(t):
        s, t = t, s
    m = len(t)
    prev = list(range(m + 1))
    for i, cs in enumerate(s, 1):
        curr = [i] + [0] * m
        for j, ct in enumerate(t, 1):
            if cs == ct:
                curr[j] = prev[j - 1]
            else:
                curr[j] = 1 + min(prev[j], curr[j - 1], prev[j - 1])
        prev = curr
    return prev[m]


def lcs_reconstruct(s, t):
    n, m = len(s), len(t)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        si = s[i - 1]
        prev = dp[i - 1]
        curr = dp[i]
        for j in range(1, m + 1):
            if si == t[j - 1]:
                curr[j] = prev[j - 1] + 1
            else:
                curr[j] = prev[j] if prev[j] >= curr[j - 1] else curr[j - 1]

    out = []
    i, j = n, m
    while i > 0 and j > 0:
        if s[i - 1] == t[j - 1]:
            out.append(s[i - 1])
            i -= 1
            j -= 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1
    out.reverse()
    return "".join(out)


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    arr = data[1:1 + n]
    seq = lis_reconstruct(arr, strict=True)
    sys.stdout.write(f"{len(seq)}\n")
    sys.stdout.write(" ".join(map(str, seq)) + "\n")


if __name__ == "__main__":
    main()
```

---

## 6. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Returning `tails` as the LIS | Output contains elements out of original index order | Always reconstruct via `tail_idx[]` and `parent[]` |
| Mixing up `bisect_left` and `bisect_right` | Equal elements wrongly allowed or rejected | `bisect_left` for strictly increasing (`<`), `bisect_right` for non-decreasing (`<=`) |
| Wrong base cases in Edit Distance | Initializing `dp[i][0] = 0` instead of `i` undercounts deletions | Set `dp[i][0] = i` and `dp[0][j] = j` |
| Listing duplicate indices ascending in LCS-to-LIS | One element of $B$ matches multiple positions in $A$ | List indices of $b$ in $A$ in **descending** order |
| Counting the *number* of distinct LISs with Patience Sorting alone | `tails` overwrites lose counts | Use a Fenwick Tree / Segment Tree storing `(max_len, ways)` over coordinate-compressed values |

| Algorithm | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| LIS (Patience Sorting + Reconstruction) | $O(N \log N)$ | $O(N)$ | Handles $N \le 2 \times 10^5$ |
| LCS (2D Tabulation + Reconstruction) | $O(NM)$ | $O(NM)$ | Rolling length-only uses $O(\min(N, M))$ |
| LCS $\to$ LIS (Permutation) | $O((N + M) \log N)$ | $O(N + M)$ | Requires distinct elements in one array |
| Levenshtein Edit Distance | $O(NM)$ | $O(\min(N, M))$ | Full edit script needs $O(NM)$ (or Hirschberg $O(M)$) |
