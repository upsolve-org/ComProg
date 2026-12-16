# Lazy Segment Tree

A plain Segment Tree modifies one leaf at a time. When an update modifies an entire range $[L, R)$ — adding $+v$, assigning $= c$, multiplying by $a$, or flipping bits — touching every leaf would cost $O(N)$. A **Lazy Segment Tree** stores a deferred update **tag** at each internal node and pushes it to children only when an operation must descend below that node, restoring $O(\log N)$ per update and query.

---

## 1. Tag Composition Algebra and Invariants

Formally, a Lazy Segment Tree pairs a data monoid $(S, \oplus, e)$ with a **tag monoid** $(F, \circ, \text{id})$ acting on $S$. Every lazy design must specify four rules:

1. **Identity tag $\text{id}$:** applying $\text{id}$ changes nothing.
2. **Apply tag to node summary:** how tag $f \in F$ transforms `tree[v]` (which summarizes `len` leaves) in $O(1)$ without touching children.
3. **Tag composition $f_{\text{new}} \circ f_{\text{old}}$:** applying $f_{\text{old}}$ first and then $f_{\text{new}}$ must equal applying a single composite tag $f_{\text{new}} \circ f_{\text{old}}$.
4. **Distributivity:** applying $f$ to a parent and then splitting equals applying $f$ to both children and merging.

| Update Operation | Query | Effect on Node (`len`) | Tag Composition ($f_{\text{new}} \circ f_{\text{old}}$) | Identity Tag |
|---|---|---|---|---|
| Add $+b$ | Sum | `sum += b * len` | $b_{\text{old}} + b_{\text{new}}$ | $0$ |
| Add $+b$ | Min / Max | `val += b` | $b_{\text{old}} + b_{\text{new}}$ | $0$ |
| Assign $= c$ | Sum | `sum = c * len` | `c_new` (overwrites old!) | `has_set = False` |
| Flip bits (`XOR 1`) | Count of 1s | `ones = len - ones` | `old ^ new` | `False` |
| Affine $x \mapsto ax + b$ | Sum | `sum = a * sum + b * len` | $(a_2 a_1,\; a_2 b_1 + b_2)$ | $(1, 0)$ |

### Unifying Range Assign + Range Add + Range Multiply: Affine Tags $(a, b)$

Combining **range assign** and **range add** manually requires careful priority rules:
- A new `assign(c)` wipes any pending `add` and replaces `assign`.
- A new `add(d)` adds `d` to `assign` if `has_assign` is true, else adds `d` to `lazy_add`.

There is an even cleaner algebraic unification: represent **every** update as an affine map $x \mapsto a x + b$:
- **Range assign** ($x \leftarrow c$): $(a, b) = (0, c)$.
- **Range add** ($x \leftarrow x + d$): $(a, b) = (1, d)$.
- **Range multiply** ($x \leftarrow m \cdot x$): $(a, b) = (m, 0)$.
- **No pending update (identity):** $(a, b) = (1, 0)$.

Applying a new tag $(a_2, b_2)$ on top of an existing pending tag $(a_1, b_1)$ produces:
$$a_2(a_1 x + b_1) + b_2 = (a_2 a_1)\,x + (a_2 b_1 + b_2).$$
Verify both assign+add cases automatically:
- Assign $(0, c)$ after Add $(1, d)$: $(0 \cdot 1,\; 0 \cdot d + c) = (0, c)$ — the old add is erased!
- Add $(1, d)$ after Assign $(0, c)$: $(1 \cdot 0,\; 1 \cdot c + d) = (0, c + d)$ — the assigned value shifts by $d$!
- No boolean sentinel flag is needed because $(1, 0)$ never collides with assigning `0` (which is $(0, 0)$).

### The Push-Down Invariant (Why `push()` Must Run Before Recursing)

Every node maintains this exact invariant at all times:

> **`tree[node]` is always up-to-date** (it already includes `lazy[node]`). **`lazy[node]` represents updates that have been applied to `node` itself, but NOT YET to its children.**

Therefore, **`push(node)` MUST run strictly before recursing into `2 * node` or `2 * node + 1` in BOTH `update` and `query`**:
1. In `query`: if you recurse into a child without pushing `lazy[node]`, the child returns stale data missing the ancestor's deferred update.
2. In `update`: if you apply a newer update to a child before pushing `lazy[node]`, the older tag at `node` will later be pushed *on top of* the newer tag at the child — reversing their chronological order (fatal for non-commutative tags like assign + add)!

---

## 2. Worked Step-by-Step Dry Run (Affine Lazy Tree)

Start with $N = 4$, $a = [1, 2, 3, 4]$. Each node displays `(sum, mul, add)`:

```text
Initial tree:
Node 1 [0..4): (10, 1, 0)
  Node 2 [0..2): (3, 1, 0)   -> Node 4 [0..1): (1, 1, 0), Node 5 [1..2): (2, 1, 0)
  Node 3 [2..4): (7, 1, 0)   -> Node 6 [2..3): (3, 1, 0), Node 7 [3..4): (4, 1, 0)
```

| Step | Operation | Nodes Touched & Actions | Resulting Key States |
|---|---|---|---|
| 1 | Assign `[0, 3) = 5` (tag `(0, 5)`) | Node 1 partial $\to$ `push(1)` (no-op). Node 2 `[0..2)` **fully inside**: `sum = 0*3 + 5*2 = 10`, tag `(0, 5)`, **stop** (Nodes 4, 5 stay stale!). Node 3 partial $\to$ `push(3)`, Node 6 `[2..3)` **fully inside**: `sum = 5`, tag `(0, 5)`. Pull up: Node 3 `sum = 5 + 4 = 9`, Node 1 `sum = 10 + 9 = 19`. | Node 1 `(19, 1, 0)`, Node 2 `(10, 0, 5)`, Node 4 `(1, 1, 0)` (stale!), Node 6 `(5, 0, 5)` |
| 2 | Add `[1, 4) += 2` (tag `(1, 2)`) | Node 1 partial $\to$ `push(1)`. Node 2 partial $\to$ **`push(2)` pushes `(0, 5)` to Nodes 4 & 5 FIRST** (Node 4 becomes `(5, 0, 5)`, Node 5 becomes `(5, 0, 5)`, Node 2 tag resets to `(1, 0)`). Now Node 5 `[1..2)` receives `(1, 2)`: `sum = 5 + 2 = 7`, composed tag `(0, 7)`. Node 3 `[2..4)` **fully inside**: `sum = 9 + 2*2 = 13`, tag `(1, 2)`. Pull up: Node 2 `sum = 5 + 7 = 12`, Node 1 `sum = 12 + 13 = 25`. | Node 4 `(5, 0, 5)`, Node 5 `(7, 0, 7)`, Node 3 `(13, 1, 2)` |
| 3 | Query sum `[0, 3)` | Node 2 `[0..2)` fully inside $\to$ returns `12`. Node 3 partial $\to$ **`push(3)` pushes `(1, 2)` to Nodes 6 & 7** (Node 6 becomes `5 + 2 = 7`, Node 7 becomes `4 + 2 = 6`). Node 6 `[2..3)` returns `7`. | Total = `12 + 7 = 19`. Check actual array `[5, 7, 7, 6]`: `5 + 7 + 7 = 19`. Exact! |

---

## 3. Clean Implementation in Python (Affine: Assign, Add, Multiply, Sum)

> [!NOTE]
> **Python Constant-Factor Warning:** Recursive lazy segment trees in CPython/PyPy3 can exceed a 1-second limit at $N, Q = 2 \times 10^5$. When you only need **range-add + range-sum**, use the **Two Fenwick Trees** template from `fenwick_tree.md` (3x faster in Python). For general affine/assign lazy updates at $2 \times 10^5$ with a 1-second limit, switch to C++20.

```python
import sys

sys.setrecursionlimit(300000)


class AffineLazySegTree:
    """
    Lazy Segment Tree supporting modulo-M (or exact if mod=0) operations on [l, r):
      - range_assign(l, r, c):  a[i] = c            -> apply_affine(l, r, 0, c)
      - range_add(l, r, d):     a[i] += d           -> apply_affine(l, r, 1, d)
      - range_mul(l, r, m):     a[i] *= m           -> apply_affine(l, r, m, 0)
      - range_sum(l, r):        sum(a[l..r-1])
    """

    def __init__(self, data, mod=0):
        self.n = len(data)
        self.mod = mod
        size = 4 * max(1, self.n)
        self.total = [0] * size
        self.mul = [1] * size
        self.add = [0] * size
        if self.n > 0:
            self._build(data, 1, 0, self.n)

    def _build(self, data, node, lo, hi):
        if lo + 1 == hi:
            self.total[node] = data[lo] % self.mod if self.mod else data[lo]
            return
        mid = (lo + hi) // 2
        self._build(data, 2 * node, lo, mid)
        self._build(data, 2 * node + 1, mid, hi)
        s = self.total[2 * node] + self.total[2 * node + 1]
        self.total[node] = s % self.mod if self.mod else s

    def _apply(self, node, length, a, b):
        if self.mod:
            m = self.mod
            self.total[node] = (self.total[node] * a + b * length) % m
            self.mul[node] = (self.mul[node] * a) % m
            self.add[node] = (self.add[node] * a + b) % m
        else:
            self.total[node] = self.total[node] * a + b * length
            self.mul[node] *= a
            self.add[node] = self.add[node] * a + b

    def _push(self, node, lo, mid, hi):
        a = self.mul[node]
        b = self.add[node]
        if a != 1 or b != 0:
            self._apply(2 * node, mid - lo, a, b)
            self._apply(2 * node + 1, hi - mid, a, b)
            self.mul[node] = 1
            self.add[node] = 0

    def update(self, ql, qr, a, b, node=1, lo=0, hi=None):
        """Apply x -> a*x + b to every element in [ql, qr)."""
        if hi is None:
            hi = self.n
        if qr <= lo or hi <= ql:
            return
        if ql <= lo and hi <= qr:
            self._apply(node, hi - lo, a, b)
            return
        mid = (lo + hi) // 2
        self._push(node, lo, mid, hi)
        self.update(ql, qr, a, b, 2 * node, lo, mid)
        self.update(ql, qr, a, b, 2 * node + 1, mid, hi)
        s = self.total[2 * node] + self.total[2 * node + 1]
        self.total[node] = s % self.mod if self.mod else s

    def query(self, ql, qr, node=1, lo=0, hi=None):
        """Return sum of [ql, qr)."""
        if hi is None:
            hi = self.n
        if qr <= lo or hi <= ql:
            return 0
        if ql <= lo and hi <= qr:
            return self.total[node]
        mid = (lo + hi) // 2
        self._push(node, lo, mid, hi)
        s = self.query(ql, qr, 2 * node, lo, mid) + self.query(ql, qr, 2 * node + 1, mid, hi)
        return s % self.mod if self.mod else s


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    n, q = int(next(it)), int(next(it))
    arr = [int(next(it)) for _ in range(n)]
    st = AffineLazySegTree(arr)
    out = []
    for _ in range(q):
        op = int(next(it))
        l = int(next(it)) - 1
        r = int(next(it))
        if op == 1:      # range add: a[l..r-1] += x
            x = int(next(it))
            st.update(l, r, 1, x)
        elif op == 2:    # range assign: a[l..r-1] = x
            x = int(next(it))
            st.update(l, r, 0, x)
        else:            # range sum
            out.append(str(st.query(l, r)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input (`1 l r x` adds `x`, `2 l r x` assigns `x`, `3 l r` queries sum, 1-based inclusive):

```text
4 4
1 2 3 4
2 1 3 5
1 2 4 2
3 1 3
3 1 4
```

Example output:

```text
19
25
```

---

## 4. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Forgetting `_push()` inside `query()` | Descending into children reads stale sums | Always call `_push()` right before recursing in BOTH `update` and `query` |
| Using `0` as the "no assign" sentinel | Assigning `0` to a range gets treated as "no update" | Use a boolean `has_assign` flag, or use affine `(mul, add)` with identity `(1, 0)` |
| Forgetting `* length` when updating range sum | Adds `b` once instead of `b * (hi - lo)` | Pass `length = hi - lo` into `_apply` |
| Wrong composition order for assign + add | Applying old tag after new tag corrupts values | Always compute `new_tag o old_tag`: `(a2*a1, a2*b1 + b2)` |
| Allocating `2 * n` instead of `4 * n` | `IndexError` on non-power-of-two $N$ | Always allocate `4 * n` |

| Operation | Time | Space |
|---|---|---|
| Build | $O(N)$ | $O(4N)$ |
| Range Update (Add / Assign / Affine) | $O(\log N)$ | $O(4N)$ |
| Range Query | $O(\log N)$ | $O(4N)$ |
