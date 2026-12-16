# Heavy-Light Decomposition (HLD)

Binary lifting handles static path queries, and an Euler tour handles subtree queries. When a problem demands **both dynamic updates and arbitrary associative queries along tree paths** (such as updating a vertex or edge weight and querying the maximum, sum, or GCD on path $u \to v$, or adding $+x$ to every vertex on a path), **Heavy-Light Decomposition (HLD)** reduces any tree path into at most $O(\log N)$ contiguous array segments that a standard Segment Tree or Fenwick Tree can handle directly.

---

## 1. Heavy vs. Light Edges and the $\log_2 N$ Proof

Root the tree at vertex $0$ and compute subtree sizes $\text{sz}[u]$ for every vertex. For each non-leaf vertex $u$:

- Choose one child $h$ maximizing $\text{sz}[h]$ (break ties arbitrarily) and call $(u, h)$ a **heavy edge** ($h = \text{heavy}[u]$).
- Call all other edges $(u, c)$ to remaining children **light edges**.

Maximal connected paths of heavy edges partition all $N$ vertices into disjoint **heavy chains**. Every vertex $u$ belongs to exactly one heavy chain whose topmost vertex is `head[u]` (also called `top[u]`).

**Theorem (Light-Edge Bound):** Any path from the root to any vertex $v$ crosses at most $\lfloor \log_2 N \rfloor$ light edges.

**Proof:** Suppose $(p, c)$ is a light edge on the path from root to $v$, where $p$ is the parent of $c$. By definition of heavy edge, $p$ has a heavy child $h \ne c$ with $\text{sz}[h] \ge \text{sz}[c]$. Since $\text{sub}(h)$ and $\text{sub}(c)$ are disjoint subtrees inside $\text{sub}(p)$:

$$\text{sz}[p] \ge 1 + \text{sz}[h] + \text{sz}[c] > 2 \cdot \text{sz}[c] \implies \text{sz}[c] < \frac{\text{sz}[p]}{2}$$

Every time you descend across a light edge, the subtree size strictly drops by more than a factor of 2. Starting from $\text{sz}[\text{root}] = N$ and staying at least $1$, this can happen at most $\lfloor \log_2 N \rfloor$ times. Therefore, any root-to-$v$ path touches at most $\lfloor \log_2 N \rfloor + 1$ heavy chains, and any arbitrary path $u \to v$ (via $\text{LCA}(u, v)$) decomposes into at most $2 \lfloor \log_2 N \rfloor + 1 = O(\log N)$ contiguous chain segments!

---

## 2. Heavy-Child-First Euler Numbering

To serve both **path queries** and **subtree queries** from the same 1D Segment Tree, assign DFS preorder positions `pos[u]` with one crucial rule: **always visit `heavy[u]` before any light child of `u`**.

This single ordering rule produces two simultaneous invariants:

1. **Contiguous heavy chains:** Every heavy chain from `head[u]` down to `u` receives consecutive indices `[pos[head[u]], pos[u]]`, with `pos` strictly increasing as depth increases along the chain.
2. **Contiguous subtrees:** Because it is still a valid DFS preorder, the entire subtree of any vertex $u$ occupies the single contiguous interval `[pos[u], pos[u] + sz[u] - 1]`.

With iterative decomposition (no recursion risk on $N = 2 \times 10^5$ chains):
- Pass 1 (BFS + reverse pass): compute `parent`, `depth`, `sz`, and `heavy`.
- Pass 2 (explicit DFS stack pushing light children first, then `heavy[u]` last so `heavy[u]` is popped first!): assign `head[u]` and `pos[u]`.

---

## 3. Path Queries: Vertices vs. Edges

To query (or range-update) the path between $u$ and $v$:

1. While `head[u] != head[v]`:
   - Swap `u, v` if `depth[head[u]] < depth[head[v]]` so that `u` belongs to the chain whose head sits deeper.
   - Query the Segment Tree on `[pos[head[u]], pos[u]]`.
   - Jump across the light edge above the chain: `u = parent[head[u]]`.
2. Now `u` and `v` lie on the **same heavy chain**. Ensure `depth[u] <= depth[v]` (equivalently `pos[u] <= pos[v]`, swap if needed). Now `u` is $\text{LCA}(u, v)$!
   - **Vertex-weighted query:** Query `[pos[u], pos[v]]` (includes LCA `u`).
   - **Edge-weighted query:** Store each edge $(p, c)$'s weight at its **lower endpoint** $c$. Every vertex on the path except the LCA `u` represents its edge to its parent, which lies on the path; `u`'s parent edge lies *above* the path. Therefore, if `u != v`, query `[pos[u] + 1, pos[v]]` (skipping `pos[u]`)!

**Bonus:** The final `u` after step 2 is $\text{LCA}(u, v)$ in $O(\log N)$ time with $O(N)$ memory — no Binary Lifting table needed!

---

## 4. Worked Dry Run

Consider a 7-vertex tree rooted at 0 with edges `(0,1), (0,2), (1,3), (1,4), (3,5), (2,6)` and vertex values `[4, 7, 2, 9, 1, 6, 8]`.

1. **Subtree sizes and heavy children:**
   - `sz = [7, 4, 2, 2, 1, 1, 1]`
   - `heavy[0] = 1` (sz 4 > sz 2), `heavy[1] = 3` (sz 2 > sz 1), `heavy[3] = 5`, `heavy[2] = 6`.
2. **Heavy-child-first DFS numbering:**
   - Chain 1 (head 0): `0 -> 1 -> 3 -> 5` gets `pos = 0, 1, 2, 3`.
   - Light child 4 of 1: Chain 2 (head 4): `4` gets `pos = 4`.
   - Light child 2 of 0: Chain 3 (head 2): `2 -> 6` gets `pos = 5, 6`.
   - Flattened values by `pos`: `[4, 7, 9, 6, 1, 2, 8]`.
   - Verify subtree of node 1 (`pos[1] = 1, sz[1] = 4`): indices `[1, 4]` contain nodes `{1, 3, 5, 4}` — exact subtree!
3. **Query max vertex on path `5` to `6`:**
   - `head[5] = 0` (`depth 0`), `head[6] = 2` (`depth 1`). Deeper head is `2` (`u = 6`).
   - Query `[pos[2], pos[6]] = [5, 6]` -> `max(2, 8) = 8`. Jump `u = parent[2] = 0`.
   - Now `head[0] == head[5] == 0`. `pos[0] = 0 <= pos[5] = 3`.
   - Query `[0, 3]` -> `max(4, 7, 9, 6) = 9`.
   - Combined answer: `max(8, 9) = 9`, LCA is `0`.
4. **If weights were on edges instead**, the final step queries `[pos[0] + 1, pos[5]] = [1, 3]`, skipping the non-existent parent edge of LCA `0`.

---

## 5. Clean Python Implementation (HLD + Iterative Segment Tree)

Supports:
- `1 v x`: set vertex $v$'s value to $x$.
- `2 u v`: maximum vertex value on path $u \to v$.
- `3 u`: maximum vertex value in subtree of $u$ (comes for free from heavy-child-first numbering!).

```python
import sys

NEG_INF = -10**18


class HLD:
    def __init__(self, n, adj, values, root=0):
        self.n = n
        self.parent = [-1] * n
        self.depth = [0] * n
        self.sz = [1] * n
        self.heavy = [-1] * n
        self.head = [0] * n
        self.pos = [0] * n

        # Pass 1: iterative BFS + reverse pass for subtree sizes and heavy children
        order = [root]
        for u in order:
            pu = self.parent[u]
            du = self.depth[u]
            for v in adj[u]:
                if v != pu:
                    self.parent[v] = u
                    self.depth[v] = du + 1
                    order.append(v)

        for u in reversed(order[1:]):
            p = self.parent[u]
            self.sz[p] += self.sz[u]
            if self.heavy[p] == -1 or self.sz[u] > self.sz[self.heavy[p]]:
                self.heavy[p] = u

        # Pass 2: iterative heavy-child-first DFS so both chains and subtrees are contiguous
        timer = 0
        stack = [(root, root)]
        while stack:
            u, h = stack.pop()
            self.head[u] = h
            self.pos[u] = timer
            timer += 1
            pu = self.parent[u]
            hu = self.heavy[u]
            for v in adj[u]:
                if v != pu and v != hu:
                    stack.append((v, v))
            if hu != -1:
                # Push heavy child last so it is popped next
                stack.append((hu, h))

        # Iterative Segment Tree over pos[0..n-1]
        self.tree = [NEG_INF] * (2 * n)
        for u in range(n):
            self.tree[n + self.pos[u]] = values[u]
        for i in range(n - 1, 0, -1):
            a, b = self.tree[2 * i], self.tree[2 * i + 1]
            self.tree[i] = a if a >= b else b

    def update_vertex(self, u, val):
        i = self.n + self.pos[u]
        self.tree[i] = val
        i >>= 1
        while i > 0:
            a, b = self.tree[2 * i], self.tree[2 * i + 1]
            self.tree[i] = a if a >= b else b
            i >>= 1

    def _range_max(self, l, r):
        """Inclusive range maximum on [l, r]."""
        res = NEG_INF
        l += self.n
        r += self.n + 1
        tree = self.tree
        while l < r:
            if l & 1:
                if tree[l] > res:
                    res = tree[l]
                l += 1
            if r & 1:
                r -= 1
                if tree[r] > res:
                    res = tree[r]
            l >>= 1
            r >>= 1
        return res

    def query_path_vertices(self, u, v):
        res = NEG_INF
        head, depth, parent, pos = self.head, self.depth, self.parent, self.pos
        while head[u] != head[v]:
            if depth[head[u]] < depth[head[v]]:
                u, v = v, u
            cur = self._range_max(pos[head[u]], pos[u])
            if cur > res:
                res = cur
            u = parent[head[u]]
        if pos[u] > pos[v]:
            u, v = v, u
        cur = self._range_max(pos[u], pos[v])
        return cur if cur > res else res

    def query_path_edges(self, u, v):
        """When each edge weight is stored at its deeper endpoint."""
        res = NEG_INF
        head, depth, parent, pos = self.head, self.depth, self.parent, self.pos
        while head[u] != head[v]:
            if depth[head[u]] < depth[head[v]]:
                u, v = v, u
            cur = self._range_max(pos[head[u]], pos[u])
            if cur > res:
                res = cur
            u = parent[head[u]]
        if pos[u] > pos[v]:
            u, v = v, u
        if u != v:
            cur = self._range_max(pos[u] + 1, pos[v])
            if cur > res:
                res = cur
        return res

    def query_subtree(self, u):
        return self._range_max(self.pos[u], self.pos[u] + self.sz[u] - 1)


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    q = next(data)
    values = [next(data) for _ in range(n)]
    adj = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = next(data) - 1
        v = next(data) - 1
        adj[u].append(v)
        adj[v].append(u)

    hld = HLD(n, adj, values, root=0)
    out = []
    for _ in range(q):
        kind = next(data)
        if kind == 1:
            v = next(data) - 1
            x = next(data)
            hld.update_vertex(v, x)
        elif kind == 2:
            u = next(data) - 1
            v = next(data) - 1
            out.append(str(hld.query_path_vertices(u, v)))
        else:
            u = next(data) - 1
            out.append(str(hld.query_subtree(u)))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

---

## 6. Common Pitfalls and Edge Cases

- **Comparing `depth[u]` instead of `depth[head[u]]`:** Inside the `while head[u] != head[v]` loop, you MUST compare `depth[head[u]] < depth[head[v]]`, NOT `depth[u] < depth[v]`. Comparing `depth[u]` can jump `u` past the LCA!
- **Forgetting `pos[u] + 1` on edge queries:** When weights live on edges (stored at the child endpoint), forgetting to skip `pos[u]` on the final chain erroneously includes the edge between `LCA(u, v)` and `parent[LCA(u, v)]`. Also guard `if u != v` so querying `(u, u)` does not produce an empty inverted interval `[pos[u] + 1, pos[u]]`.
- **Non-commutative path operations (e.g., matrix multiplication or string hashing):** Because segments climbed from `u` go *upward* while segments climbed from `v` go *downward*, you must store separate left-to-right and right-to-left aggregates in each Segment Tree node, accumulate `left_ans` (from `u` upward) and `right_ans` (from `v` upward) separately, and merge them in path order.
- **Wrong DFS push order:** In iterative Pass 2, push all light children first and `heavy[u]` **last** (LIFO stack pops `heavy[u]` immediately). If you assign chains by BFS order instead of DFS order, chains stay contiguous, but subtrees are NO LONGER contiguous!
- **Overkill check:** If there are no updates, Binary Lifting is simpler and faster. If queries are only invertible path sums with point updates, Euler Tour + Fenwick Tree answers in $O(\log N)$ instead of $O(\log^2 N)$.

---

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Build HLD + Segment Tree | $O(N)$ | $O(N)$ |
| Point Update (vertex or edge) | $O(\log N)$ | $O(1)$ |
| Path Query (point update + segtree) | $O(\log^2 N)$ | $O(1)$ |
| Path Range Update (lazy segtree) | $O(\log^2 N)$ | $O(1)$ |
| Subtree Query / Subtree Update | $O(\log N)$ | $O(1)$ |
| LCA Query via HLD | $O(\log N)$ | $O(1)$ |
