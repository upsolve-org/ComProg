# Offline Dynamic Connectivity: Time Segment Tree and Rollback DSU

A standard Disjoint Set Union (DSU) merges components in near-$O(1)$ time, but it cannot delete an edge once two sets have been fused. When all edge insertions, edge deletions, and connectivity queries are known **offline** (before printing any answers), we can answer every query in $O((Q + M) \log Q \log N)$ using a **Time Segment Tree** paired with a **Rollback DSU**.

---

## Algorithm Choice Guide

| Dynamic Setting | Best Algorithm | Time Complexity | Key Idea |
|---|---|---|---|
| **Insertions only** | Standard DSU (path compression + union by size) | $O((Q + M) \alpha(N))$ | Direct `unite` and `find` |
| **Deletions only (offline)** | **Reverse Time** + Standard DSU | $O((Q + M) \alpha(N))$ | Build final graph with all surviving edges; process queries backwards so each deletion becomes an insertion |
| **Insertions + Deletions (offline)** | **Time Segment Tree + Rollback DSU** | $O((Q + M) \log Q \log N)$ | Map edge lifetimes `[l, r)` onto $O(\log Q)$ tree nodes and DFS with $O(1)$ undo |
| **Insertions + Deletions (online)** | Link-Cut Tree / Euler Tour Tree | $O(Q \log N)$ or $O(Q \log^2 N)$ | Heavy pointer structures; only needed when queries are interactive/encrypted |

---

## Formal Proofs and Structural Properties

### 1. Edge Lifetimes on a Time Segment Tree

Index the $Q$ operations by time $t = 0, 1, \dots, Q - 1$ (if there are $M$ initial edges present before time $0$, treat them as added at time $0$). Every undirected edge $e = (u, v)$ lives across one or more half-open time intervals $[l, r) \subseteq [0, Q)$:
- If $e$ is inserted at time $l$ and deleted at time $r$, its lifetime is $[l, r)$.
- If $e$ is inserted at time $l$ and never deleted, its lifetime is $[l, Q)$.

Build a Segment Tree over the time range $[0, Q)$. For each edge interval $[l, r)$, attach $e$ to the canonical segment tree nodes covering $[l, r)$ — just like a range update without lazy propagation.

**Structural Invariant:**
1. Every interval $[l, r)$ is decomposed into at most $2 \lceil \log_2 Q \rceil = O(\log Q)$ segment tree nodes.
2. For any leaf $t \in [0, Q)$, the union of edge lists stored along the path from the root down to leaf $t$ equals **precisely the set of edges alive at time $t$**!

Therefore, performing a single DFS over the segment tree:
- **On entering node `v`:** record `snapshot = len(history)`, then call `dsu.unite(u, v)` for every edge stored in `tree[v]`.
- **At leaf `[t, t + 1)`:** answer the query at time $t$ (e.g., `dsu.components` or `dsu.same(x, y)`).
- **On leaving node `v`:** roll back the DSU stack until `len(history) == snapshot`.

### 2. Rollback DSU: Why Union-by-Size Works and Path Compression Breaks

To roll back a merge in $O(1)$ time, each successful `unite(a, b)` pushes `(a, b)` (where `a` was attached under `b`) onto `history` and modifies only `parent[a] = b`, `size[b] += size[a]`, and `components -= 1`. Undoing simply pops `(a, b)` and restores `parent[a] = a`, `size[b] -= size[a]`, `components += 1`.

**Theorem (Worst-Case $O(\log N)$ Depth Without Path Compression).** Using union-by-size (`size[a] <= size[b]`) *without* path compression guarantees that every DSU tree has height at most $\lfloor \log_2 N \rfloor$, so every `find(x)` runs in **worst-case** $O(\log N)$ time.

**Proof.** Whenever `parent[a]` is set to `b`, the depth of every node in `a`'s subtree increases by $1$. Because `size[a] <= size[b]`, the new component size satisfies $\text{size}'[b] = \text{size}[a] + \text{size}[b] \ge 2 \cdot \text{size}[a]$. Thus every step upward from a vertex to its root at least doubles the component size. Since no component can exceed $N$ vertices, a vertex can have depth at most $\lfloor \log_2 N \rfloor$. $\square$

**Why Path Compression Breaks Rollback DSU:**
Path compression achieves $O(\alpha(N))$ *only in an amortized sense* — a single `find` can traverse $\Theta(\log N)$ or even $\Theta(N)$ pointers, paying for it by permanently shortening future queries. Once you allow **rollback**, an adversary can trigger a worst-case `find` right before a rollback, undo all pointer compressions, and force the exact same expensive traversal at every single leaf! That destroys amortization and can degrade runtime to $O(Q \cdot N)$ (and bloat the undo stack). Never use path compression in a Rollback DSU.

### 3. Complexity Proof

Let $K \le M + Q$ be the total number of edge lifetime intervals.
- **Insertion into Time Segment Tree:** Each interval hits $O(\log Q)$ nodes -> $O((Q + M) \log Q)$ total edge entries stored.
- **DFS Traversal:** Each stored edge triggers exactly one `unite` ($O(\log N)$ worst-case) and at most one rollback ($O(1)$).
- **Total Time:** $O((Q + M) \log Q \log N)$.
- **Total Space:** $O((Q + M) \log Q + N)$.

### 4. Extending the Same Trick Beyond Connectivity

The Time Segment Tree eliminates deletions for **any** data structure that supports fast insertion and $O(1)$ stack rollback:
- **Dynamic Bipartiteness:** Store `parity[x]` (XOR distance from `x` to `parent[x]`) in Rollback DSU. When merging `u` and `v` in different roots `ru != rv`, set `parity[ru] = par(u) ^ par(v) ^ 1`. When `ru == rv`, an odd cycle exists iff `par(u) == par(v)`! Save `(a, b, old_bipartite)` on the rollback stack.
- **Dynamic 0-1 Knapsack:** Push items onto a DP table as you descend the time tree; save/copy the $O(W)$ DP row per depth ($O(Q W \log Q)$ total).
- **Dynamic Linear XOR Basis:** Insert vectors on descent and roll back inserted basis slots on exit ($O(Q B \log Q)$ where $B = 60$).

---

## Worked Step-by-Step Dry Run

Consider $N = 3$ vertices (`0, 1, 2`) and $Q = 7$ queries (`t = 0..6`):
- `t=0`: `?`
- `t=1`: `+ (0, 1)`
- `t=2`: `?`
- `t=3`: `+ (1, 2)`
- `t=4`: `?`
- `t=5`: `- (0, 1)`
- `t=6`: `?`

**Step 1 — Extract half-open lifetime intervals $[l, r) \subseteq [0, 7)$:**
- Edge `(0, 1)`: added at `t=1`, deleted at `t=5` -> interval **`[1, 5)`**.
- Edge `(1, 2)`: added at `t=3`, never deleted -> interval **`[3, 7)`**.

**Step 2 — Place intervals on the Segment Tree over `[0, 7)`:**
- `[1, 5)` splits into canonical nodes covering `[1, 2)`, `[2, 3)`, `[3, 5)` (or `[1, 3)` and `[3, 5)` depending on `mid = (l+r)//2`). With `mid = (l+r)//2`:
  - Root `[0, 7)` splits into `[0, 3)` and `[3, 7)`.
  - `[1, 5)` goes into nodes `[1, 3)` and `[3, 5)`.
  - `[3, 7)` goes directly into node `[3, 7)`.

**Step 3 — DFS with Rollback DSU (`components = 3`):**
1. Enter `[0, 3)` -> enter leaf `[0, 1)`: no edges -> answer `?` at `t=0` = **`3`**.
2. Enter `[1, 3)`: join `(0, 1)` -> `components = 2`, `history = [(0, 1)]`.
   - Leaf `[1, 2)`: not `?`.
   - Leaf `[2, 3)`: answer `?` at `t=2` = **`2`**.
   - Leave `[1, 3)`: **rollback** `(0, 1)` -> `components = 3`, `history = []`.
3. Enter `[3, 7)`: join `(1, 2)` -> `components = 2`, `history = [(1, 2)]`.
   - Enter `[3, 5)`: join `(0, 1)` -> `components = 1`, `history = [(1, 2), (0, 1)]`.
     - Leaf `[4, 5)`: answer `?` at `t=4` = **`1`**.
     - Leave `[3, 5)`: **rollback** `(0, 1)` -> `components = 2`, `history = [(1, 2)]`.
   - Enter `[5, 7)` -> leaf `[6, 7)`: answer `?` at `t=6` = **`2`**.
   - Leave `[3, 7)`: **rollback** `(1, 2)` -> `components = 3`.

Answers printed in chronological order: `3, 2, 1, 2`.

---

## Python Implementation

This implementation uses an explicit iterative segment-tree interval insertion and a Rollback DSU (strictly without path compression), handling duplicate edge insertions cleanly via a dictionary of open timestamps.

```python
import sys


class RollbackDSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.history = []  # Stack of (child, parent) merges
        self.components = n

    def find(self, x):
        # NO path compression: height <= floor(log2(n)) by union-by-size
        while self.parent[x] != x:
            x = self.parent[x]
        return x

    def unite(self, u, v):
        a, b = self.find(u), self.find(v)
        if a == b:
            return False
        if self.size[a] > self.size[b]:
            a, b = b, a
        self.parent[a] = b
        self.size[b] += self.size[a]
        self.history.append((a, b))
        self.components -= 1
        return True

    def snapshot(self):
        return len(self.history)

    def rollback(self, snap):
        while len(self.history) > snap:
            a, b = self.history.pop()
            self.parent[a] = a
            self.size[b] -= self.size[a]
            self.components += 1


def solve():
    sys.setrecursionlimit(100_000)
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n, q = int(tokens[0]), int(tokens[1])
    if q == 0:
        return

    tree = [[] for _ in range(4 * q)]
    asked = [False] * q

    def add_interval(ql, qr, edge):
        if ql >= qr:
            return
        stack = [(1, 0, q)]
        while stack:
            node, l, r = stack.pop()
            if qr <= l or r <= ql:
                continue
            if ql <= l and r <= qr:
                tree[node].append(edge)
                continue
            mid = (l + r) // 2
            stack.append((2 * node, l, mid))
            stack.append((2 * node + 1, mid, r))

    # Map edge -> list of open start times (handles parallel edge insertions safely)
    active = {}
    pos = 2
    for t in range(q):
        kind = tokens[pos]
        pos += 1
        if kind == "?":
            asked[t] = True
            continue
        u, v = int(tokens[pos]) - 1, int(tokens[pos + 1]) - 1
        pos += 2
        if u > v:
            u, v = v, u
        edge = (u, v)
        if kind == "+":
            active.setdefault(edge, []).append(t)
        else:
            start = active[edge].pop()
            add_interval(start, t, edge)

    for edge, starts in active.items():
        for start in starts:
            add_interval(start, q, edge)

    dsu = RollbackDSU(n)
    answers = []

    def dfs(node, l, r):
        snap = dsu.snapshot()
        for u, v in tree[node]:
            dsu.unite(u, v)
        if r - l == 1:
            if asked[l]:
                answers.append(str(dsu.components))
        else:
            mid = (l + r) // 2
            dfs(2 * node, l, mid)
            dfs(2 * node + 1, mid, r)
        dsu.rollback(snap)

    dfs(1, 0, q)
    if answers:
        sys.stdout.write("\n".join(answers) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Enabling path compression in `find()` | Destroys amortized complexity under rollback and corrupts undo state | Always write `while parent[x] != x: x = parent[x]` with **union-by-size only** |
| Forgetting to close edges still alive at the end of input | Edges that are never deleted are completely ignored | After reading all queries, add `[start, q)` for every remaining open edge |
| Using `4 * q` when `q == 0` | Crashes with empty segment tree / zero-length interval | Guard `if q == 0: return` and compress time to only query indices if desired |
| Overwriting `active[edge] = t` when parallel identical edges exist | Loses the first copy when two copies of `(u, v)` are active simultaneously | Store a list/stack of open timestamps (or a multiplicity counter) per canonical `(min(u, v), max(u, v))` |
| Pushing a dummy record when `a == b` and decrementing `components` anyway | Corrupts `components` count on cycles | Return early on `if a == b: return False` before modifying `history` or `components` |

| Variant | Time Complexity | Space Complexity |
|---|---|---|
| Deletion-Only Offline (Time Reversal + DSU) | $O((Q + M) \alpha(N))$ | $O(N + M + Q)$ |
| Full Offline Dynamic Connectivity (Time SegTree + Rollback DSU) | $O((Q + M) \log Q \log N)$ | $O((Q + M) \log Q + N)$ |
| Dynamic Bipartiteness (Time SegTree + Parity Rollback DSU) | $O((Q + M) \log Q \log N)$ | $O((Q + M) \log Q + N)$ |
