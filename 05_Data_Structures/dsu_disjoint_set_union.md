# Disjoint Set Union (DSU / Union-Find)

A **Disjoint Set Union** (DSU) maintains a partition of $\{0, 1, \dots, N-1\}$ into disjoint sets under two operations:

1. `find(x)` — return the canonical representative (root) of the set containing $x$.
2. `union(a, b)` — merge the sets containing $a$ and $b$.

DSU is the engine behind Kruskal's Minimum Spanning Tree, dynamic undirected connectivity, cycle detection, offline interval skipping ("next unused cell"), bipartite constraint checking, and divide-and-conquer dynamic connectivity (via Rollback DSU).

---

## 1. Intuition and Core Representation

Each set is represented as a rooted tree stored in a single integer array `parent[0..N-1]`. Initially every vertex is its own root (`parent[i] = i`). To test whether $a$ and $b$ belong to the same component, check `find(a) == find(b)`. To merge two components, attach one root as a child of the other.

Without balancing heuristics, merging a chain `0 <- 1 <- 2 <- ... <- N-1` creates a tree of height $N - 1$, making `find` take $O(N)$. Two simple heuristics eliminate this worst case completely.

### Heuristic 1: Union by Size (or Rank)

Maintain `size[r]` for each root $r$ (the number of elements in $r$'s tree). When merging roots $r_a$ and $r_b$, always attach the **smaller** tree beneath the **larger** tree.

**Theorem (Height Bound).** *With union by size alone (no path compression), every tree of height $h$ contains at least $2^h$ vertices. Hence the maximum depth of any node is at most $\lfloor \log_2 N \rfloor$.*

**Proof (Induction on merges).** Base case: a single node has height $0$ and size $1 = 2^0$. When merging roots $A$ and $B$ with $\text{size}(A) \ge \text{size}(B)$, the height increases only if $h(B) + 1 > h(A)$, which requires $h(B) \ge h(A)$. Then the new tree has height $h' = h(B) + 1$ and size:
$$\text{size}(A) + \text{size}(B) \ge 2 \cdot \text{size}(B) \ge 2 \cdot 2^{h(B)} = 2^{h(B) + 1} = 2^{h'}.$$
Therefore $2^h \le N \implies h \le \lfloor \log_2 N \rfloor$. $\square$

### Heuristic 2: Path Compression (and Path Halving)

During `find(x)`, every node visited on the path to the root belongs to the same component.
- **Full path compression** redirects every visited node directly to `root` in a second pass (iterative, avoiding Python recursion overhead).
- **Path halving** performs a single pass: `parent[x] = parent[parent[x]]; x = parent[x]`, cutting the path length in half on every traversal.

### Amortized $O(\alpha(N))$ Complexity

Tarjan (1975) proved that combining union by size/rank with path compression (or path halving) executes any sequence of $M$ `find` and `union` operations on $N$ elements in:
$$O\bigl((M + N)\,\alpha(N)\bigr)$$
total time, where $\alpha(N)$ is the **inverse Ackermann function**.

**Intuition for the proof:**
- Union by rank/size assigns each non-root node a strictly increasing rank along any rootward path.
- Partition ranks into super-exponentially growing blocks via the iterated logarithm $\log^* N$ (first $O(\log^* N)$ via Hopcroft-Ullman, then refined by Tarjan into Ackermann levels $A(k, j)$).
- Whenever a `find` traverses an edge crossing into a higher rank block, the node's parent jumps to a strictly higher rank. Because each node can only cross within a block a bounded number of times before entering the next block, the amortized potential pays for nearly every pointer hop.
- Concretely, $\alpha(N) \le 4$ for every $N \le 2^{2^{2^{65536}}}$, far larger than the number of atoms in the observable universe. In practice, DSU runs in $O(1)$ amortized time.

---

## 2. Worked Step-by-Step Dry Run

Trace a DSU on $N = 6$ elements `{0, 1, 2, 3, 4, 5}` using union by size and full path compression:

| Step | Operation | Action | `parent` | `size` (roots) | `components` |
|---|---|---|---|---|---|
| 0 | Init | Every node is its own root | `[0, 1, 2, 3, 4, 5]` | `0:1, 1:1, 2:1, 3:1, 4:1, 5:1` | 6 |
| 1 | `union(0, 1)` | Tie in size; attach `1 -> 0` | `[0, 0, 2, 3, 4, 5]` | `0:2, 2:1, 3:1, 4:1, 5:1` | 5 |
| 2 | `union(2, 3)` | Tie in size; attach `3 -> 2` | `[0, 0, 2, 2, 4, 5]` | `0:2, 2:2, 4:1, 5:1` | 4 |
| 3 | `union(4, 5)` | Tie in size; attach `5 -> 4` | `[0, 0, 2, 2, 4, 4]` | `0:2, 2:2, 4:2` | 3 |
| 4 | `union(1, 3)` | `find(1)=0` (sz 2), `find(3)=2` (sz 2); attach `2 -> 0` | `[0, 0, 0, 2, 4, 4]` | `0:4, 4:2` | 2 |
| 5 | `union(3, 5)` | `find(3)` visits `3->2->0`, compresses `3->0`; `find(5)=4` (sz 2 < 4); attach `4 -> 0` | `[0, 0, 0, 0, 0, 4]` | `0:6` | 1 |
| 6 | `find(5)` | Visits `5->4->0`, compresses `5->0` | `[0, 0, 0, 0, 0, 0]` | `0:6` | 1 |

Notice step 5: `find(3)` flattened `3 -> 2 -> 0` into `3 -> 0`, and union by size attached root `4` (size 2) under root `0` (size 4) instead of the reverse.

---

## 3. Standard Iterative DSU in Python

Iterative path compression avoids `RecursionError` and is significantly faster than recursive `find` in Python and PyPy3.

```python
import sys


class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True

    def same(self, a, b):
        return self.find(a) == self.find(b)

    def component_size(self, x):
        return self.size[self.find(x)]


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    n, q = int(next(it)), int(next(it))
    dsu = DSU(n)
    out = []
    for _ in range(q):
        op = next(it)
        u = int(next(it)) - 1
        v = int(next(it)) - 1
        if op == b"1":
            dsu.union(u, v)
        else:
            out.append("YES" if dsu.same(u, v) else "NO")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input (`1 u v` unites, `2 u v` checks connectivity):

```text
5 5
1 1 2
1 2 3
2 1 3
2 1 4
1 3 4
```

Example output:

```text
YES
NO
```

---

## 4. Rollback DSU (Undo in LIFO Order)

Offline dynamic connectivity (segment tree over time) requires adding edges as you descend a recursion tree and **undoing** them when backtracking.

**Critical rule:** **Disable path compression completely.** If `find` rewrites arbitrary `parent[x]` pointers, rolling back a single `union` would require undoing unbounded path modifications and would lose amortized guarantees. With **union by size only**, every `find` runs in $O(\log N)$ **worst-case** time, and each `union` modifies only two entries (`parent[rb]` and `size[ra]`), so rollback is $O(1)$ per undone union.

```python
class RollbackDSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n
        self.history = []  # stack of (child, parent)

    def find(self, x):
        while self.parent[x] != x:
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            self.history.append((-1, -1))
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.history.append((rb, ra))
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True

    def snapshot(self):
        return len(self.history)

    def rollback_to(self, snap):
        while len(self.history) > snap:
            child, par = self.history.pop()
            if child != -1:
                self.parent[child] = child
                self.size[par] -= self.size[child]
                self.components += 1
```

---

## 5. Bipartite and Weighted (Potential) DSU

Suppose edges carry a group relation: either a **parity constraint** ($c(u) \oplus c(v) = w \in \{0, 1\}$, testing online bipartiteness / friend-or-enemy constraints) or a **difference constraint** ($x_v - x_u = w$).

Store `diff[x]` as the relation between $x$ and `parent[x]`. During path compression, accumulate `diff` along the path to the root so `diff[x]` becomes the relation between $x$ and `root`:
- For parity (XOR): `diff[x] = parity(x) ^ parity(parent[x])`. When attaching `rb` under `ra` to enforce `parity(a) ^ parity(b) == w`:
  $$\text{diff}[r_b] = \text{diff}[a] \oplus \text{diff}[b] \oplus w.$$
- If `ra == rb`, the constraint is consistent if and only if `(diff[a] ^ diff[b]) == w`.

```python
class BipartiteDSU:
    """Maintains online bipartiteness under constraints parity(u) ^ parity(v) == w."""

    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.parity = [0] * n  # XOR distance from node to its parent
        self.is_bipartite = True

    def find(self, x):
        path = []
        while self.parent[x] != x:
            path.append(x)
            x = self.parent[x]
        root = x
        acc = 0
        for node in reversed(path):
            acc ^= self.parity[node]
            self.parity[node] = acc
            self.parent[node] = root
        return root, acc

    def add_constraint(self, a, b, w=1):
        """Enforce color(a) ^ color(b) == w (w=1 for edge in bipartite graph)."""
        ra, pa = self.find(a)
        rb, pb = self.find(b)
        if ra == rb:
            if (pa ^ pb) != w:
                self.is_bipartite = False
                return False
            return True
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
            pa, pb = pb, pa
        self.parent[rb] = ra
        self.parity[rb] = pa ^ pb ^ w
        self.size[ra] += self.size[rb]
        return True
```

Replacing `^` with `+` and `-` turns `BipartiteDSU` directly into a **Weighted (Potential) DSU** supporting arbitrary queries `val[b] - val[a]`.

---

## 6. Common Pitfalls and Complexity

| Pitfall | Why It Breaks | Fix |
|---|---|---|
| Comparing `parent[a] == parent[b]` directly | Nodes may still point to stale intermediate ancestors | Always compare `find(a) == find(b)` |
| Reading `size[a]` instead of `size[find(a)]` | Only roots maintain up-to-date component sizes | Always index `size` through `find(x)` |
| Using path compression in Rollback DSU | Destroys $O(1)$ rollback and causes subtle state corruption | Use union by size only; keep `find` read-only |
| Updating `parity[rb]` before swapping `ra, rb` | Wrong root gets the parity offset | Swap `(ra, pa)` with `(rb, pb)` together |
| Recursive `find` in Python on unoptimized paths | Hits Python's 1000-frame recursion limit | Use iterative `while` loops |

| Variant | `find` | `union` | `rollback` | Memory |
|---|---|---|---|---|
| Naive (no heuristics) | $O(N)$ | $O(N)$ | — | $O(N)$ |
| Union by size / rank only | $O(\log N)$ worst | $O(\log N)$ worst | $O(1)$ | $O(N)$ |
| Path compression + Union by size | $O(\alpha(N))$ amort. | $O(\alpha(N))$ amort. | Not supported | $O(N)$ |
| Bipartite / Potential DSU | $O(\alpha(N))$ amort. | $O(\alpha(N))$ amort. | $O(1)$ if no compression | $O(N)$ |
