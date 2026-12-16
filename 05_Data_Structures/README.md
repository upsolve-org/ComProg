# Module 05: Data Structures

Data structures organize information so that queries and updates run in $O(1)$, $O(\alpha(N))$, or $O(\log N)$ time instead of $O(N)$ scans. In competitive programming, picking the lightest data structure whose worst-case bounds fit the constraints is half the problem: an overbuilt tree invites bugs and constant-factor TLE in Python, while an underpowered structure cannot support the required operations.

---

## Data-Structure Selection Matrix

Use this matrix to choose the minimal structure that handles your query and update pattern. Here $N$ is the array or set size, $Q$ is the number of operations, and $\alpha(N) \le 4$ is the inverse Ackermann function.

| Structure | Static / Dynamic | Supported Operations | Build | Query | Update | Space | Best Use Case |
|---|---|---|---|---|---|---|---|
| Prefix Sums | Static | Range sum, XOR (invertible ops) | $O(N)$ | $O(1)$ | $O(N)$ | $O(N)$ | Immutable array, range sum/XOR |
| Difference Array | Offline batch | Range add, final array read | $O(N)$ | $O(N)$ final | $O(1)$ | $O(N)$ | All range updates before all queries |
| Monotonic Stack / Deque | Linear scan | Nearest greater/smaller, sliding min/max | — | $O(1)$ amort. | $O(1)$ amort. | $O(N)$ | Histogram, sliding-window extrema, DP transitions |
| Disjoint Set Union (DSU) | Dynamic sets | Merge sets, connectivity, size/parity | $O(N)$ | $O(\alpha(N))$ | $O(\alpha(N))$ | $O(N)$ | Kruskal MST, offline intervals, bipartite checks |
| Sparse Table | Static | Idempotent range ops (`min`, `max`, `gcd`, `&`, `\|`) | $O(N \log N)$ | $O(1)$ | None | $O(N \log N)$ | Immutable RMQ, $O(1)$ Euler-tour LCA |
| Fenwick Tree (BIT) | Dynamic | Point add + prefix/range sum; range add + range sum (2 BITs); $k$-th element | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(N)$ | Fast invertible range sums, inversions, order stats |
| Segment Tree | Dynamic | Point update + arbitrary associative monoid query; $O(\log N)$ tree walk | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(2N)$–$O(4N)$ | Non-invertible range ops (`min`, `gcd`, max subarray) |
| Lazy Segment Tree | Dynamic | Range update (add, assign, affine) + range monoid query | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O(4N)$ | Online range updates + range queries |
| Persistent Segment Tree | Multi-version | Point update creating new version; query any past version; range $k$-th | $O(N)$ | $O(\log N)$ | $O(\log N)$ | $O((N+Q)\log N)$ | Online static range $k$-th smallest, versioned arrays |
| Ordered Set (BIT / Sqrt) | Dynamic set | Insert, erase, `order_of_key`, `find_by_order` | $O(U)$ / $O(1)$ | $O(\log U)$ / $O(\sqrt{N})$ | $O(\log U)$ / $O(\sqrt{N})$ | $O(U)$ / $O(N)$ | Dynamic rank queries, medians, inversion variants |
| Implicit Treap | Dynamic sequence | Split, merge, insert/erase at index, range reverse, range aggregate | $O(N \log N)$ | $O(\log N)$ exp. | $O(\log N)$ exp. | $O(N)$ | Cut-and-paste blocks, range reversals |

### Quick Decision Flowchart

1. **Are there no updates after initialization?**
   - Invertible operation (`+`, `^`): use **Prefix Sums** ($O(1)$).
   - Idempotent operation (`min`, `max`, `gcd`, `&`, `|`): use a **Sparse Table** ($O(1)$).
   - Static range $k$-th smallest or range distinct count online: use a **Persistent Segment Tree** ($O(\log N)$).
2. **Are updates only connectivity merges (no deletions)?**
   - Use **DSU** with path compression and union by size ($O(\alpha(N))$).
   - Need temporary merges that undo in LIFO order (e.g., divide-and-conquer on time)? Use **Rollback DSU** ($O(\log N)$).
3. **Are queries only over a sliding window or nearest larger/smaller neighbor?**
   - Use a **Monotonic Deque** or **Monotonic Stack** ($O(N)$ total).
4. **Are there point updates and range queries?**
   - Sum/XOR or frequency order statistics: use a **Fenwick Tree** (2x–3x faster in Python than a segment tree).
   - `min`, `max`, `gcd`, or custom struct monoids: use an **Iterative Segment Tree**.
5. **Are there both range updates and range queries?**
   - Range add + range sum only: **Two Fenwick Trees** (shorter and faster in Python).
   - Range assign, affine $ax + b$, range min/max, or bit flips: **Lazy Segment Tree**.
6. **Do indices themselves shift (insert/delete in the middle, cut-and-paste, reverse a subarray)?**
   - Segment trees have fixed leaf positions. Switch to an **Implicit Treap**.

---

## Python Performance Reality Check

CPython and PyPy3 have higher per-operation constant factors than compiled C++20, especially on pointer-heavy or recursive trees.

| Structure | $N, Q \le 10^5$ (PyPy3) | $N, Q \le 2 \times 10^5$ (PyPy3) | Python Optimization Tips |
|---|---|---|---|
| DSU (iterative path halving) | Comfortable | Comfortable | Flat `list` arrays, avoid recursion |
| Monotonic Stack / Deque | Comfortable | Comfortable | `list` for stack, `collections.deque` for queue |
| Sparse Table | Comfortable | Comfortable | Build row-by-row with `list(map(min, row, row[half:]))` |
| Fenwick Tree | Comfortable | Comfortable | Inline `while i <= n` loops in tight inner paths |
| Iterative Segment Tree | Comfortable | Comfortable | Power-of-two or `2 * n` flat array, no recursion |
| Ordered Set (Offline BIT / Sqrt) | Comfortable | Tight (BIT comfortable) | Prefer offline coordinate-compressed BIT over online sqrt when possible |
| Lazy Segment Tree | Comfortable | Tight (often TLE on 1s) | Iterative lazy or two-BIT trick for range-add/range-sum; use C++ for tight 1s limits |
| Persistent Segment Tree | Tight | Usually TLE / MLE | Use parallel flat `list` pools (`left`, `right`, `cnt`), never Node objects; use C++ at $2 \times 10^5$ |
| Implicit Treap | Tight ($Q \le 5 \times 10^4$) | Usually TLE | Parallel flat `list` pools instead of class instances; use C++ at $10^5+$ |

> [!TIP]
> Never allocate $2 \times 10^5$ Python class instances (`class Node: ...`) for trees in a contest. Each Python object carries ~56+ bytes of overhead plus attribute dictionary lookups. Parallel integer arrays (`left = []`, `right = []`, `val = []`) cut memory by 4x and speed up traversals dramatically.

---

## Core Concepts Preview

### 1. Disjoint Set Union (DSU)

Maintains dynamic connected components under `find(x)` and `union(a, b)`. Combining **path halving** with **union by size** gives $O(\alpha(N))$ amortized time per operation.

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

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
```

### 2. Fenwick Tree (Binary Indexed Tree)

Every 1-based index $i$ owns the half-open interval $(i - \text{lowbit}(i),\, i]$, where $\text{lowbit}(i) = i \mathbin{\&} (-i)$. Updates climb via `i += i & -i` and prefix queries descend via `i -= i & -i`, both in at most $\lfloor \log_2 N \rfloor + 1$ steps. With binary lifting, the same array finds the $k$-th smallest element in $O(\log N)$.

### 3. Segment Trees (Iterative, Lazy, Persistent)

- **Iterative Segment Tree**: stores an arbitrary associative monoid in $2N$ cells with zero recursion overhead.
- **Lazy Segment Tree**: attaches deferred update tags to internal nodes and pushes them to children strictly before recursing in both `update` and `query`.
- **Persistent Segment Tree**: replaces in-place mutation with **path copying**, allocating $O(\log N)$ new nodes per update so every historical version remains queryable.

### 4. Sparse Table, Monotonic Structures, Ordered Set, and Treap

- **Sparse Table**: precomputes $2^j$-length blocks so idempotent queries combine two overlapping blocks in $O(1)$.
- **Monotonic Stack & Deque**: discard dominated candidates immediately so every element is pushed once and popped at most once ($O(N)$ total).
- **Ordered Set in Python**: combines coordinate compression with a Fenwick Tree offline, or uses sqrt-decomposed sorted buckets online.
- **Implicit Treap**: random heap priorities yield $O(\log N)$ expected height while subtree sizes act as implicit indices, enabling $O(\log N)$ splits, merges, and lazy range reversals.

---

## Common Pitfalls Across Chapter 05

- **0-based index passed into a 1-based Fenwick Tree**: `0 & -0 == 0`, causing an infinite loop in `add(0, delta)`.
- **Insufficient Segment Tree allocation**: recursive trees over arbitrary $N$ require `4 * n` entries, not `2 * n`.
- **Forgetting `push()` before descending**: both `query` and `update` in lazy segment trees and implicit treaps must push pending tags before inspecting children.
- **Using a Sparse Table for range sum**: overlapping blocks double-count the intersection when the operator is not idempotent.
- **Python recursion limit**: recursive segment trees or treaps on skewed/deep paths require `sys.setrecursionlimit(300000)` (or better, an iterative implementation).

---

## Lesson Roadmap

1. **Disjoint Set Union** (`dsu_disjoint_set_union.md`) — Path compression, union by size, inverse Ackermann proof sketch, rollback DSU, and weighted/bipartite DSU.
2. **Fenwick Tree** (`fenwick_tree.md`) — Lowbit intervals, $O(N)$ build, dual-BIT range-add/range-sum, and $O(\log N)$ binary lifting.
3. **Segment Tree** (`segment_tree.md`) — Monoid algebra, iterative vs recursive trees, non-commutative merges, and $O(\log N)$ tree walking.
4. **Monotonic Stack and Queue** (`monotonic_stack_and_queue.md`) — Nearest greater/smaller, largest rectangle in histogram, sliding-window maximum, and amortized $O(N)$ proof.
5. **Ordered Set in Python** (`ordered_set_python.md`) — Offline coordinate-compressed BIT and online sqrt-decomposed sorted buckets.
6. **Sparse Table** (`sparse_table.md`) — Idempotence, $O(1)$ overlap vs $O(\log N)$ disjoint queries, binary lifting, and $O(1)$ LCA.
7. **Lazy Segment Tree** (`lazy_segment_tree.md`) — Tag composition algebra (range assign + add, affine $ax + b$), push-down invariants, and sentinel pitfalls.
8. **Persistent Segment Tree** (`persistent_segment_tree.md`) — Path copying, node-0 empty sentinel, static range $k$-th smallest, and pool sizing.
9. **Treap** (`treap.md`) — Randomized heap-priority balance proof, split/merge invariants, and implicit treap with lazy reversal.
