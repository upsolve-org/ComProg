# Segment Tree

A **Segment Tree** maintains an array $a[0 \dots N-1]$ under point updates and range aggregate queries in $O(\log N)$ time per operation and $O(N)$ build time. Unlike a Fenwick Tree, it does **not** require invertibility (`min`, `max`, `gcd`, and custom structs all work seamlessly), and it supports **$O(\log N)$ tree walking** to answer binary-search queries without an extra $\log N$ factor.

---

## 1. Monoid Requirements and Tree Geometry

A Segment Tree works for any **monoid** $(S, \oplus, e)$:

1. **Associativity:** $(x \oplus y) \oplus z = x \oplus (y \oplus z)$ for all $x, y, z \in S$.
2. **Identity element $e$:** $x \oplus e = e \oplus x = x$ for all $x \in S$.

**Commutativity is NOT required.** Matrix multiplication, polynomial hashing, and maximum subarray sum (`(total, pref, suff, best)`) are non-commutative yet work identically as long as left-child results always stay on the left of right-child results.

| Query | Combine $\oplus$ | Identity $e$ | Commutative? |
|---|---|---|---|
| Range sum | $x + y$ | $0$ | Yes |
| Range minimum | $\min(x, y)$ | $+\infty$ | Yes |
| Range maximum | $\max(x, y)$ | $-\infty$ | Yes |
| Range GCD | $\gcd(x, y)$ | $0$ | Yes |
| Range matrix product | $A \times B$ | $I$ (identity matrix) | No |
| Max subarray sum | merge `(sum, pref, suff, best)` | `(0, 0, 0, 0)` (or $-\infty$ for non-empty) | No |

### Why Every Query Visits $O(\log N)$ Nodes

At any single depth of the tree, consider the nodes whose intervals intersect the query $[l, r)$. At most **two** nodes can be partially covered — the one straddling $l$ and the one straddling $r$. Every node strictly between them is completely contained inside $[l, r)$ and returns immediately without recursing. Thus each level expands at most $2$ internal nodes into at most $4$ children. Across $\lceil \log_2 N \rceil + 1$ levels, a query visits at most $4 \lceil \log_2 N \rceil = O(\log N)$ nodes.

### Why Recursive Trees Need `4 * N` Memory (vs `2 * N` Iterative)

- **Iterative Segment Tree (`2 * N`):** Places leaves at indices `N .. 2N - 1` and internal nodes at `1 .. N - 1`, using strictly $2N$ array slots and zero recursion.
- **Recursive Segment Tree (`4 * N`):** Splits $[l, r)$ at `mid = (l + r) // 2` with children `2 * node` and `2 * node + 1`. When $N$ is not a power of $2$, some leaves sit one level deeper than $\lceil \log_2 N \rceil$. Letting $P = 2^{\lceil \log_2 N \rceil} < 2N$, the largest possible node index is strictly less than $2 \cdot 2P / 2 = 2P < 4N$. Allocating `4 * N` slots is guaranteed safe for all $N \ge 1$.

---

## 2. Iterative vs Recursive Segment Tree

| Feature | Iterative (`2 * N`) | Recursive (`4 * N`) |
|---|---|---|
| Speed in Python / PyPy3 | 2x–4x faster (tight `while` loop) | Slower due to function call overhead |
| Memory | $2N$ slots | $4N$ slots |
| Non-commutative combine | Requires separate `res_left`, `res_right` | Natural (`merge(left, right)`) |
| $O(\log N)$ tree walking | Possible (power-of-two `base`), trickier | Clean and idiomatic |
| Lazy propagation | Tricky for non-commutative tags | Standard and clean |

---

## 3. Worked Step-by-Step Dry Run

Let $a = [5, 2, 8, 1, 9, 3]$ ($N = 6$) with range **maximum** in an iterative `2 * N` tree (`tree[6..11] = a`):

```text
Index:     1    2    3    4    5    6    7    8    9   10   11
Value:     9    9    8    9    3    5    2    8    1    9    3
Leaves:                             a[0] a[1] a[2] a[3] a[4] a[5]
```

Internal build (`for i in range(5, 0, -1): tree[i] = max(tree[2*i], tree[2*i+1])`):
- `tree[5] = max(tree[10], tree[11]) = max(9, 3) = 9` (covers `a[4..5]`)
- `tree[4] = max(tree[8], tree[9]) = max(8, 1) = 8` (wait: `tree[8]=8, tree[9]=1`, so `tree[4] = 8`!)
- Let's verify every internal node carefully:
  - `tree[5] = max(tree[10]=9, tree[11]=3) = 9`
  - `tree[4] = max(tree[8]=8, tree[9]=1) = 8`
  - `tree[3] = max(tree[6]=5, tree[7]=2) = 5`
  - `tree[2] = max(tree[4]=8, tree[5]=9) = 9`
  - `tree[1] = max(tree[2]=9, tree[3]=5) = 9`

Notice how clean `2 * N` is even when $N = 6$ is not a power of 2! Trace **query `[1, 5)`** (i.e., `a[1..4] = [2, 8, 1, 9]`):

| Step | `l` | `r` | `l & 1`? | `r & 1`? | `res_left` | `res_right` |
|---|---|---|---|---|---|---|
| Init | $1 + 6 = 7$ | $5 + 6 = 11$ | — | — | $-\infty$ | $-\infty$ |
| 1 | 7 (odd) | 11 (odd) | Yes: take `tree[7]=2`, `l -> 8` | Yes: `r -> 10`, take `tree[10]=9` | $2$ | $9$ |
| Shift | $8 \gg 1 = 4$ | $10 \gg 1 = 5$ | — | — | $2$ | $9$ |
| 2 | 4 (even) | 5 (odd) | No | Yes: `r -> 4`, take `tree[4]=8` | $2$ | $\max(8, 9) = 9$ |
| Shift | $4 \gg 1 = 2$ | $4 \gg 1 = 2$ | `l == r`, stop | — | $2$ | $9$ |

Final merge: `max(res_left, res_right) = max(2, 9) = 9`. Notice the elements taken were `tree[7]` (`a[1]`), `tree[4]` (`a[2..3]`), and `tree[10]` (`a[4]`) — in exact left-to-right order! Keeping `res_left` and `res_right` separate guarantees exact left-to-right order even for non-commutative merges.

---

## 4. Iterative Segment Tree (Fastest in Python, Non-Commutative Safe)

```python
import sys


class IterativeSegTree:
    """0-based iterative segment tree over any associative monoid (S, merge, default)."""

    def __init__(self, data, default, merge):
        self.n = len(data)
        self.default = default
        self.merge = merge
        self.tree = [default] * (2 * self.n)
        self.tree[self.n:2 * self.n] = data
        for i in range(self.n - 1, 0, -1):
            self.tree[i] = merge(self.tree[2 * i], self.tree[2 * i + 1])

    def update(self, pos, value):
        """Set a[pos] = value (0-based)."""
        i = pos + self.n
        self.tree[i] = value
        merge = self.merge
        tree = self.tree
        i >>= 1
        while i > 0:
            tree[i] = merge(tree[2 * i], tree[2 * i + 1])
            i >>= 1

    def query(self, l, r):
        """Return merge(a[l], ..., a[r - 1]) over half-open [l, r)."""
        res_l = self.default
        res_r = self.default
        l += self.n
        r += self.n
        merge = self.merge
        tree = self.tree
        while l < r:
            if l & 1:
                res_l = merge(res_l, tree[l])
                l += 1
            if r & 1:
                r -= 1
                res_r = merge(tree[r], res_r)
            l >>= 1
            r >>= 1
        return merge(res_l, res_r)
```

---

## 5. Walking Down the Tree in $O(\log N)$

Suppose you need: *"Given $l$ and $x$, find the smallest index $i \ge l$ such that $a[i] \ge x$ (or $-1$ if none exists)."*

- Binary searching $r$ and calling `query_max(l, r)` takes $O(\log^2 N)$.
- **Walking down the recursive segment tree** takes **$O(\log N)$**:
  1. If the current node's range $[lo, hi)$ lies completely left of $l$ (`hi <= l`) or its maximum is $< x$ (`tree[node] < x`), prune immediately and return `-1`.
  2. If `lo + 1 == hi`, we found the exact leaf `lo`!
  3. Otherwise try the left child first; only descend into the right child if the left child returns `-1`.

**Why is this $O(\log N)$?** Any node completely inside $[l, N)$ with `tree[node] >= x` is guaranteed to find an answer along a single root-to-leaf path (never backtracking into its sibling's subtree). Only the $O(\log N)$ nodes straddling $l$ can trigger a failed left branch.

```python
import sys

sys.setrecursionlimit(300000)


class MaxSegTreeWalk:
    """Recursive max segment tree supporting O(log N) first-index >= x queries."""

    def __init__(self, data):
        self.n = len(data)
        self.tree = [-10**18] * (4 * self.n)
        if self.n > 0:
            self._build(data, 1, 0, self.n)

    def _build(self, data, node, lo, hi):
        if lo + 1 == hi:
            self.tree[node] = data[lo]
            return
        mid = (lo + hi) // 2
        self._build(data, 2 * node, lo, mid)
        self._build(data, 2 * node + 1, mid, hi)
        self.tree[node] = max(self.tree[2 * node], self.tree[2 * node + 1])

    def update(self, pos, val, node=1, lo=0, hi=None):
        if hi is None:
            hi = self.n
        if lo + 1 == hi:
            self.tree[node] = val
            return
        mid = (lo + hi) // 2
        if pos < mid:
            self.update(pos, val, 2 * node, lo, mid)
        else:
            self.update(pos, val, 2 * node + 1, mid, hi)
        self.tree[node] = max(self.tree[2 * node], self.tree[2 * node + 1])

    def first_at_least(self, ql, x, node=1, lo=0, hi=None):
        """Smallest index i >= ql with a[i] >= x, or -1 if none exists."""
        if hi is None:
            hi = self.n
        if hi <= ql or self.tree[node] < x:
            return -1
        if lo + 1 == hi:
            return lo
        mid = (lo + hi) // 2
        res = self.first_at_least(ql, x, 2 * node, lo, mid)
        if res != -1:
            return res
        return self.first_at_least(ql, x, 2 * node + 1, mid, hi)


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    n, q = int(next(it)), int(next(it))
    arr = [int(next(it)) for _ in range(n)]
    st = MaxSegTreeWalk(arr)
    out = []
    for _ in range(q):
        op = next(it)
        if op == b"1":
            pos, val = int(next(it)), int(next(it))
            st.update(pos, val)
        else:
            ql, x = int(next(it)), int(next(it))
            out.append(str(st.first_at_least(ql, x)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input (`1 pos val` sets `a[pos] = val`, `2 l x` finds first `i >= l` with `a[i] >= x`):

```text
6 4
5 2 8 1 9 3
2 1 7
2 3 9
1 4 4
2 3 9
```

Example output:

```text
2
4
-1
```

---

## 6. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Allocating `2 * n` for a recursive tree | Non-power-of-two $N$ reaches indices near $4N$ | Always allocate `4 * n` for recursive trees |
| Using `0` as identity for `min` or `max` | Corrupts results when array has negative or positive values | Use `+10**18` for `min`, `-10**18` for `max` |
| Single accumulator in iterative non-commutative query | Right-side nodes get merged in reversed order | Keep separate `res_l` and `res_r`, return `merge(res_l, res_r)` |
| Python `RecursionError` or slowness on recursive tree | Recursive overhead at $N, Q = 2 \times 10^5$ | Prefer `IterativeSegTree` unless tree walking or lazy propagation is required |
| Mixing half-open `[l, r)` with inclusive `[l, r]` | Off-by-one on right endpoint | Pick one convention (prefer `[l, r)`) and stick to it everywhere |

| Operation | Iterative (`2 * N`) | Recursive (`4 * N`) |
|---|---|---|
| Build | $O(N)$ | $O(N)$ |
| Point Update | $O(\log N)$ | $O(\log N)$ |
| Range Query | $O(\log N)$ | $O(\log N)$ |
| Tree Walk (`first_at_least`) | $O(\log N)$ (power-of-2 base) | $O(\log N)$ |
| Space | $O(2N)$ | $O(4N)$ |
