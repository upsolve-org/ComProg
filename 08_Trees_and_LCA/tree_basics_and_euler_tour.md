# Tree Basics and Euler Tour

A tree on $N$ vertices has $N - 1$ edges and no cycles. Once you pick an arbitrary root $r$, every vertex $u \ne r$ has a unique parent $\text{parent}[u]$ and a well-defined **subtree** $\text{sub}(u)$ consisting of $u$ and all its descendants. The Euler tour technique flattens this 2D hierarchy into a 1D array so that every subtree becomes a single contiguous interval.

---

## 1. Subtree Flattening via Euler Tour

During a Depth-First Search (DFS) starting from the root, maintain a global counter `timer` (0-indexed). When first entering vertex $u$, record `tin[u] = timer` and increment `timer`. After visiting every child of $u$, record `tout[u] = timer - 1` (inclusive interval) or `tout[u] = timer` (half-open interval).

In the **entry-only (preorder) Euler tour**, `timer` increments only on entry, so all $N$ vertices receive distinct positions in $[0, N - 1]$:

- Every vertex $v$ in the subtree of $u$ satisfies:
  $$\text{tin}[u] \le \text{tin}[v] \le \text{tout}[u]$$
- The size of $u$'s subtree is $\text{sz}[u] = \text{tout}[u] - \text{tin}[u] + 1$.
- **Ancestor test in $O(1)$:** $u$ is an ancestor of $v$ if and only if $\text{tin}[u] \le \text{tin}[v] \le \text{tout}[u]$.

Because `flat[tin[u]] = val[u]` packs every subtree into one contiguous slice `flat[tin[u] .. tout[u]]`:

- **Point update on $u$ + subtree sum query on $u$:** Update index `tin[u]` in a Fenwick tree (BIT) and query `[tin[u], tout[u]]` in $O(\log N)$.
- **Subtree range add + point query on $u$:** Add $+x$ at `tin[u]` and $-x$ at `tout[u] + 1` in a Fenwick tree; the value at $u$ is the prefix sum at `tin[u]`.
- **Root-to-node path sum with point updates (entry/exit tour):** If instead you record both entry `+val[u]` at `tin[u]` and exit `-val[u]` at `tout[u] + 1` (a $2N$ array), then any subtree completely before $v$ contributes $+w - w = 0$, leaving only the ancestors of $v$ on the root-to-$v$ path!

---

## 2. Iterative DFS in Python (No Stack Overflow on $N = 2 \times 10^5$)

A chain tree $1 - 2 - \dots - 200000$ has depth $2 \times 10^5$. Even with `sys.setrecursionlimit(300000)`, CPython can crash with a native C stack overflow on Linux/Windows judges or spend massive time allocating Python stack frames.

The clean, safe solution is an **explicit stack** with an entry/exit encoding: push `u` to enter, and immediately push `~u` (bitwise NOT, which is negative for non-negative `u`) as a post-order exit marker before pushing children.

- When popping `u >= 0`: assign `tin[u] = timer; timer += 1`, push `~u`, then push children `v != parent[u]` (setting `parent[v] = u`, `depth[v] = depth[u] + 1`).
- When popping `u < 0`: decode `node = ~u`, set `tout[node] = timer - 1`, and compute `sz[node] = tout[node] - tin[node] + 1`.

This handles $N = 2 \times 10^5$ chains in under 150 ms with zero recursion depth.

---

## 3. Tree Diameter and the 2-BFS Proof

The **diameter** of a tree is the maximum distance between any pair of vertices $(a, b)$. It can be found in $O(N)$ using two Breadth-First Searches (or DFS traversals):

1. Run BFS from an arbitrary vertex $s$. Let $x$ be a vertex of maximum distance from $s$.
2. Run BFS from $x$. Let $y$ be a vertex of maximum distance from $x$.
3. The path between $x$ and $y$ is a diameter of the tree.

**Proof of correctness (for non-negative edge weights):**
Let $(u, v)$ be any true diameter of the tree, and suppose for contradiction that $x$ is not an endpoint of any diameter. Let $P(s, x)$ and $P(u, v)$ be the unique simple paths between their endpoints.

- **Case 1: $P(s, x)$ and $P(u, v)$ share at least one vertex.** Let $w$ be the vertex on $P(u, v)$ closest to $s$. Since $x$ is farthest from $s$, $d(s, x) \ge d(s, u)$ and $d(s, x) \ge d(s, v)$. Splitting at $w$ gives $d(w, x) \ge d(w, u)$ and $d(w, x) \ge d(w, v)$. Without loss of generality, $P(w, x)$ does not overlap $P(w, v)$ beyond $w$ (or if it shares an edge with $P(w, v)$, swap $u$ and $v$). Then:
  $$d(x, v) = d(x, w) + d(w, v) \ge d(u, w) + d(w, v) = d(u, v)$$
  So $(x, v)$ is also a diameter, contradicting the assumption.
- **Case 2: $P(s, x)$ and $P(u, v)$ are vertex-disjoint.** Since the tree is connected, there is a unique shortest bridge path connecting some $a \in P(s, x)$ to some $b \in P(u, v)$ with $d(a, b) > 0$. Because $x$ is farthest from $s$, $d(s, a) + d(a, x) \ge d(s, a) + d(a, b) + \max(d(b, u), d(b, v))$, so $d(a, x) \ge d(a, b) + \max(d(b, u), d(b, v))$. Then:
  $$d(x, v) = d(x, a) + d(a, b) + d(b, v) > d(b, u) + d(b, v) = d(u, v)$$
  which contradicts $(u, v)$ being a diameter.

Hence $x$ must be an endpoint of some diameter, and the second BFS from $x$ finds the farthest vertex $y$ from $x$, achieving the exact diameter length. (Warning: 2-BFS fails if negative edge weights exist; use Tree DP in that case.)

---

## 4. Tree Centers and Tree Centroids

These two notions are often confused, so keep their definitions sharp:

- **Tree Center(s):** Vertices that minimize eccentricity $\max_{v} d(c, v)$. Every tree has either **1 center** (if diameter $D$ is even, at distance $D/2$ along any diameter) or **2 adjacent centers** (if $D$ is odd, at distances $\lfloor D/2 \rfloor$ and $\lceil D/2 \rceil$). You can find centers either by walking to the midpoint of a 2-BFS diameter or by iteratively peeling leaves (degree $\le 1$) layer by layer.
- **Tree Centroid(s):** Vertices whose removal splits the tree into components each of size at most $\lfloor N / 2 \rfloor$. Every tree has **1 or 2 adjacent centroids** (2 occur only when $N$ is even and an edge splits the tree into two components of exact size $N/2$). A centroid minimizes the sum of distances $\sum_v d(c, v)$ and is found in $O(N)$ from subtree sizes: vertex $u$ is a centroid iff $\max\bigl(N - \text{sz}[u], \max_{v \in \text{children}(u)} \text{sz}[v]\bigr) \le \lfloor N / 2 \rfloor$.

---

## 5. Worked Dry Run: Euler Tour and Subtree Sum

Consider a 6-vertex tree rooted at 1 with edges `(1,2), (1,3), (2,4), (2,5), (3,6)` and node values `val = [0, 5, 3, 2, 4, 1, 6]` (1-indexed).

Running DFS visiting children in ascending order:

| Step | Action | `timer` | `tin` / `tout` Updated |
|---|---|---|---|
| 1 | Enter 1 | 0 -> 1 | `tin[1] = 0` |
| 2 | Enter 2 | 1 -> 2 | `tin[2] = 1` |
| 3 | Enter 4, Exit 4 | 2 -> 3 | `tin[4] = 2, tout[4] = 2` |
| 4 | Enter 5, Exit 5 | 3 -> 4 | `tin[5] = 3, tout[5] = 3` |
| 5 | Exit 2 | 4 | `tout[2] = 3` |
| 6 | Enter 3 | 4 -> 5 | `tin[3] = 4` |
| 7 | Enter 6, Exit 6 | 5 -> 6 | `tin[6] = 5, tout[6] = 5` |
| 8 | Exit 3, Exit 1 | 6 | `tout[3] = 5, tout[1] = 5` |

The flattened array `flat[tin[u]] = val[u]` is:
- Index: `0  1  2  3  4  5`
- Node:  `1  2  4  5  3  6`
- Value: `5  3  4  1  2  6`

Now:
- Subtree of node 2 is `[tin[2], tout[2]] = [1, 3]` -> nodes `{2, 4, 5}` -> sum `3 + 4 + 1 = 8`.
- Update node 4 from `4` to `10` (delta `+6`): add `+6` at Fenwick position `tin[4] = 2`.
- New subtree sum of node 2 is `8 + 6 = 14`; subtree sum of node 3 (`[4, 5]`) remains `2 + 6 = 8`.

---

## 6. Clean Python Implementation

This complete program builds an iterative Euler tour, finds the diameter and centroids, and processes dynamic subtree sum queries:
- `1 u x`: set vertex $u$'s value to $x$.
- `2 u`: print the sum of values in vertex $u$'s subtree.

```python
import sys
from collections import deque


class Fenwick:
    def __init__(self, n):
        self.n = n
        self.bit = [0] * (n + 1)

    def add(self, idx, delta):
        """Add delta at 0-based index idx."""
        i = idx + 1
        while i <= self.n:
            self.bit[i] += delta
            i += i & -i

    def prefix_sum(self, idx):
        """Sum of flat[0..idx] inclusive (0-based)."""
        s = 0
        i = idx + 1
        while i > 0:
            s += self.bit[i]
            i -= i & -i
        return s

    def range_sum(self, l, r):
        return self.prefix_sum(r) - (self.prefix_sum(l - 1) if l > 0 else 0)


def euler_tour_iterative(n, adj, root=0):
    parent = [-1] * n
    depth = [0] * n
    tin = [0] * n
    tout = [0] * n
    sz = [0] * n
    timer = 0

    stack = [root]
    while stack:
        u = stack.pop()
        if u >= 0:
            tin[u] = timer
            timer += 1
            stack.append(~u)
            # Push in reverse order so smaller neighbors are visited first
            for v in reversed(adj[u]):
                if v != parent[u]:
                    parent[v] = u
                    depth[v] = depth[u] + 1
                    stack.append(v)
        else:
            node = ~u
            tout[node] = timer - 1
            sz[node] = tout[node] - tin[node] + 1

    return parent, depth, tin, tout, sz


def tree_diameter_and_centers(n, adj):
    def bfs(start):
        dist = [-1] * n
        par = [-1] * n
        dist[start] = 0
        q = deque([start])
        far = start
        while q:
            u = q.popleft()
            far = u
            for v in adj[u]:
                if dist[v] == -1:
                    dist[v] = dist[u] + 1
                    par[v] = u
                    q.append(v)
        return far, dist, par

    x, _, _ = bfs(0)
    y, dist, par = bfs(x)
    diameter = dist[y]

    # Reconstruct diameter path to extract center(s)
    path = []
    cur = y
    while cur != -1:
        path.append(cur)
        cur = par[cur]
    m = len(path)
    centers = [path[m // 2]] if m % 2 == 1 else [path[m // 2 - 1], path[m // 2]]
    return diameter, (x, y), centers


def find_centroids(n, adj, parent, sz):
    centroids = []
    half = n // 2
    for u in range(n):
        max_comp = n - sz[u]
        for v in adj[u]:
            if v != parent[u]:
                if sz[v] > max_comp:
                    max_comp = sz[v]
        if max_comp <= half:
            centroids.append(u)
    return centroids


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    q = next(data)
    val = [next(data) for _ in range(n)]
    adj = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = next(data) - 1
        v = next(data) - 1
        adj[u].append(v)
        adj[v].append(u)

    parent, depth, tin, tout, sz = euler_tour_iterative(n, adj, root=0)
    fw = Fenwick(n)
    for u in range(n):
        fw.add(tin[u], val[u])

    out = []
    for _ in range(q):
        kind = next(data)
        if kind == 1:
            u = next(data) - 1
            x = next(data)
            fw.add(tin[u], x - val[u])
            val[u] = x
        else:
            u = next(data) - 1
            out.append(str(fw.range_sum(tin[u], tout[u])))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
6 3
5 3 2 4 1 6
1 2
1 3
2 4
2 5
3 6
2 2
1 4 10
2 2
```

Example output:

```text
8
14
```

---

## 7. Common Pitfalls and Edge Cases

- **Recursion depth on skewed trees:** Always prefer iterative DFS for $N \ge 10^5$ in Python. Calling `sys.setrecursionlimit` alone does not increase the OS C-stack limit.
- **Confusing `tin[u]` with vertex ID `u`:** Every Fenwick or Segment Tree query MUST index by `tin[u]`, never by `u`.
- **Point set vs. point add:** When query `1 u x` *sets* `val[u] = x`, add the delta `x - val[u]` to the Fenwick tree and update `val[u] = x`.
- **Disconnected input or $N = 1$:** For $N = 1$, there are 0 edges; `tin[0] = tout[0] = 0`, diameter is 0, and node 0 is both center and centroid.
- **Negative edge weights in diameter:** 2-BFS assumes non-negative weights; with negative weights, compute diameter using bottom-up Tree DP tracking the top two downward paths at every node.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Iterative Euler Tour (`tin`, `tout`, `sz`, `depth`) | $O(N)$ | $O(N)$ |
| Ancestor check (`is_ancestor(u, v)`) | $O(1)$ | $O(1)$ |
| 2-BFS Diameter and Centers | $O(N)$ | $O(N)$ |
| Find All Centroids | $O(N)$ | $O(N)$ |
| Fenwick Point Update / Subtree Sum Query | $O(\log N)$ | $O(N)$ |
