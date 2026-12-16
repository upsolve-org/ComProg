# Treap (Randomized BST & Implicit Treap)

A **Treap** (Tree + Heap) is a randomized balanced binary search tree whose entire API reduces to two short primitives: **`split`** and **`merge`**.

In its **implicit** form — where keys are replaced by subtree sizes (positional indices) — a Treap acts as a dynamic sequence that can **insert/delete at any index, cut and paste whole subarrays, reverse arbitrary ranges `[l, r]`, and query range aggregates** in **$O(\log N)$ expected time**, operations that a Segment Tree cannot perform because segment tree leaf positions are fixed.

---

## 1. Core Invariants and Proof of $O(\log N)$ Expected Height

Every node $v$ stores a value `val[v]`, a subtree size `sz[v]`, and a uniformly random priority `prio[v]`. The tree maintains two invariants simultaneously:

1. **Sequence / BST Invariant:** An in-order traversal (left subtree $\to$ root $\to$ right subtree) yields the exact current sequence (or sorted keys in a keyed Treap).
2. **Max-Heap Invariant:** Every parent has strictly higher priority than both of its children (`prio[v] > prio[left[v]]` and `prio[v] > prio[right[v]]`).

### Proof Sketch: Why Expected Depth is $O(\log N)$ for Any Input

**Uniqueness Lemma:** Given $N$ elements in in-order positions $1, 2, \dots, N$ with distinct priorities $p_1, \dots, p_N$, there is a **unique** Treap! The element with maximum priority MUST be the root, recursively partitioning the elements to its left and right. Thus the Treap has the **exact same shape** as a binary search tree built by inserting keys in decreasing order of priority — which is a **uniformly random permutation**, completely independent of the input or query order!

**Expected Depth Calculation:** Fix any node $j \in \{1, \dots, N\}$. For any other node $i \ne j$, node $i$ is a proper ancestor of $j$ if and only if $p_i$ is the **strict maximum** among all priorities in the closed interval between $i$ and $j$ (which has $|i - j| + 1$ nodes). Why? Because the first node picked from that interval separates $i$ from $j$ unless it is $i$ itself. Since priorities are i.i.d. uniform, each of the $|i - j| + 1$ nodes is equally likely to win:
$$\Pr(i \text{ is an ancestor of } j) = \frac{1}{|i - j| + 1}.$$
By linearity of expectation, letting $H_n = \sum_{d=1}^{n} \frac{1}{d} \approx \ln n$:
$$\mathbb{E}[\text{depth}(j)] = \sum_{i \ne j} \frac{1}{|i - j| + 1} = \sum_{d=1}^{j-1} \frac{1}{d + 1} + \sum_{d=1}^{N - j} \frac{1}{d + 1} < 2 H_N - 2 = O(\log N).$$
Standard concentration bounds further guarantee the maximum height over all $N$ nodes is $O(\log N)$ with high probability — no adversarial input can force $O(N)$ degradation!

---

## 2. Split, Merge, and Lazy Reversal

### `split(v, k)` (Split by Implicit Position)

Cuts tree `v` into `(L, R)` where `L` holds the first `k` elements and `R` holds the rest:
- First call **`push(v)`** so `left[v]` and `right[v]` reflect any pending reversal!
- Let `left_sz = sz[left[v]]`.
- If `k <= left_sz`: the cut falls inside `left[v]`. Recursively split `left[v]` into `(a, b)`, set `left[v] = b`, recompute `pull(v)`, and return `(a, v)`.
- Else: `v` and its entire left subtree belong to `L`. Recursively split `right[v]` by `k - left_sz - 1` into `(a, b)`, set `right[v] = a`, recompute `pull(v)`, and return `(v, b)`.

### `merge(a, b)` (Concatenate Two Sequences)

Glues sequence `a` strictly to the left of sequence `b`:
- If `a == 0` or `b == 0`, return `a or b`.
- Compare `prio[a]` vs `prio[b]`:
  - If `prio[a] > prio[b]`: `a` stays root. Call `push(a)`, set `right[a] = merge(right[a], b)`, recompute `pull(a)`, return `a`.
  - Else: `b` stays root. Call `push(b)`, set `left[b] = merge(a, left[b])`, recompute `pull(b)`, return `b`.

### Operating on Any Subarray `[l, r]` (1-Based Inclusive)

Split twice, apply the operation to the isolated middle tree, and merge back:
```python
rest, after = split(root, r)
before, mid = split(rest, l - 1)
# Operate on mid in O(1):
#   - Reverse [l, r]:     rev[mid] ^= 1
#   - Query sum [l, r]:   ans = total[mid]
#   - Move [l, r] to end: root = merge(merge(before, after), mid)
root = merge(merge(before, mid), after)
```

### Why `push(v)` Must Run BEFORE Reading `sz[left[v]]`

If `rev[v]` is `True`, the logical left subtree is currently stored in `right[v]` and the logical right subtree is stored in `left[v]`. Reading `sz[left[v]]` before calling `push(v)` splits at the **wrong side** of the sequence! Likewise, `push(v)` must run before recursing in `merge` and during in-order traversal.

---

## 3. Worked Step-by-Step Dry Run

Start with sequence `[1, 2, 3, 4, 5, 6]`.

1. **Query 1: Reverse `[2, 5]` (1-based)**
   - `rest, after = split(root, 5)` $\implies$ `rest = [1, 2, 3, 4, 5]`, `after = [6]`.
   - `before, mid = split(rest, 1)` $\implies$ `before = [1]`, `mid = [2, 3, 4, 5]`.
   - Toggle lazy flag `rev[mid] ^= 1` (takes $O(1)$; logical sequence of `mid` is now `[5, 4, 3, 2]`, children NOT yet swapped!).
   - `root = merge(merge(before, mid), after)` $\implies$ logical sequence `[1, 5, 4, 3, 2, 6]`.
2. **Query 2: Reverse `[1, 3]` (1-based)**
   - `rest, after = split(root, 3)`: as `split` descends into `mid`, `push(mid)` fires **before** checking `sz[left[mid]]`, swapping `left[mid]` and `right[mid]` and propagating `rev` to `mid`'s children. Thus `split` cuts cleanly between `4` and `3`:
     - `rest = [1, 5, 4]`, `after = [3, 2, 6]`.
   - `before, mid = split(rest, 0)` $\implies$ `before = 0` (empty), `mid = [1, 5, 4]`.
   - Toggle `rev[mid] ^= 1` $\implies$ logical `mid = [4, 5, 1]`.
   - `root = merge(merge(before, mid), after)` $\implies$ logical sequence **`[4, 5, 1, 3, 2, 6]`**.
3. **Final In-Order Traversal:** calls `push(v)` on every node before visiting `left[v]`, printing `4 5 1 3 2 6`.

---

## 4. Complete Python Implementation (Implicit Treap: Lazy Reversal + Range Sum)

> [!NOTE]
> **Python Constant-Factor Warning:** Even using parallel flat arrays (node `0` as empty sentinel) instead of Python objects, a Treap in Python is too slow for $N, Q = 10^5$–$2 \times 10^5$ under a 1-second limit. Use this clean implementation for $Q \le 3 \times 10^4$ or generous time limits, and switch to C++20 for $10^5+$ operations.

```python
import random
import sys

sys.setrecursionlimit(300000)


class ImplicitTreap:
    """Implicit Treap supporting O(log N) expected range reversal and range sum."""

    def __init__(self, values):
        n = len(values)
        # Node 0 is the empty sentinel: sz[0] = 0, total[0] = 0.
        self.left = [0] * (n + 1)
        self.right = [0] * (n + 1)
        self.sz = [0] + [1] * n
        self.val = [0] + list(values)
        self.total = [0] + list(values)
        self.rev = [False] * (n + 1)
        self.prio = [0.0] + [random.random() for _ in range(n)]
        self.root = 0
        for v in range(1, n + 1):
            self.root = self._merge(self.root, v)

    def _pull(self, v):
        l, r = self.left[v], self.right[v]
        self.sz[v] = self.sz[l] + 1 + self.sz[r]
        self.total[v] = self.total[l] + self.val[v] + self.total[r]

    def _push(self, v):
        if v and self.rev[v]:
            l, r = self.right[v], self.left[v]
            self.left[v], self.right[v] = l, r
            if l:
                self.rev[l] = not self.rev[l]
            if r:
                self.rev[r] = not self.rev[r]
            self.rev[v] = False

    def _split(self, v, k):
        if not v:
            return 0, 0
        self._push(v)
        left_sz = self.sz[self.left[v]]
        if k <= left_sz:
            a, self.left[v] = self._split(self.left[v], k)
            self._pull(v)
            return a, v
        self.right[v], b = self._split(self.right[v], k - left_sz - 1)
        self._pull(v)
        return v, b

    def _merge(self, a, b):
        if not a or not b:
            return a or b
        if self.prio[a] > self.prio[b]:
            self._push(a)
            self.right[a] = self._merge(self.right[a], b)
            self._pull(a)
            return a
        self._push(b)
        self.left[b] = self._merge(a, self.left[b])
        self._pull(b)
        return b

    def reverse_range(self, l, r):
        """Reverse 1-based inclusive range [l, r]."""
        rest, after = self._split(self.root, r)
        before, mid = self._split(rest, l - 1)
        if mid:
            self.rev[mid] = not self.rev[mid]
        self.root = self._merge(self._merge(before, mid), after)

    def range_sum(self, l, r):
        """Return sum of 1-based inclusive range [l, r]."""
        rest, after = self._split(self.root, r)
        before, mid = self._split(rest, l - 1)
        ans = self.total[mid]
        self.root = self._merge(self._merge(before, mid), after)
        return ans

    def to_list(self):
        """Iterative in-order traversal pushing all pending reversals."""
        out = []
        stack = []
        v = self.root
        while stack or v:
            while v:
                self._push(v)
                stack.append(v)
                v = self.left[v]
            v = stack.pop()
            out.append(self.val[v])
            v = self.right[v]
        return out


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    data = list(map(int, tokens))
    n, q = data[0], data[1]
    treap = ImplicitTreap(range(1, n + 1))
    pos = 2
    for _ in range(q):
        l, r = data[pos], data[pos + 1]
        pos += 2
        treap.reverse_range(l, r)
    sys.stdout.write(" ".join(map(str, treap.to_list())) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
6 2
2 5
1 3
```

Example output:

```text
4 5 1 3 2 6
```

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Reading `sz[left[v]]` before `_push(v)` in `_split` | Swapped children cause split at the wrong index | Always call `_push(v)` at the very top of `_split` and before recursing in `_merge` |
| Letting sentinel node `0` accumulate `rev[0] = True` or `sz[0] != 0` | Corrupts every empty child check | Guard `if l:` / `if r:` before flipping `rev`, and keep `sz[0] = 0`, `total[0] = 0` |
| Forgetting `_pull(v)` after changing `left[v]` or `right[v]` | Stale subtree sizes break all future positional splits | Call `_pull(v)` immediately before returning in `_split` and `_merge` |
| Using `class Node` objects in Python | Heavy memory and attribute-lookup overhead | Use parallel flat lists (`left`, `right`, `sz`, `val`, `rev`, `prio`) |
| Wrong split order (`split(l - 1)` then `split(r)`) | After removing `l - 1` elements, the remaining right part has shifted indices! | Either split at `r` FIRST then `l - 1`, or split at `l - 1` then `r - l + 1` |

| Operation | Expected Time | Space |
|---|---|---|
| Build ($N$ merges, or $O(N)$ Cartesian stack) | $O(N \log N)$ / $O(N)$ | $O(N)$ |
| `split` / `merge` | $O(\log N)$ expected | $O(1)$ extra |
| Insert / Delete / Cut-and-Paste at index | $O(\log N)$ expected | $O(1)$ per node |
| Range Reverse / Range Sum | $O(\log N)$ expected | $O(1)$ |
