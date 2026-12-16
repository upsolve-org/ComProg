# Binary Lifting and Lowest Common Ancestor (LCA)

The **Lowest Common Ancestor** $\text{LCA}(u, v)$ of two vertices $u$ and $v$ in a rooted tree is the deepest vertex that is an ancestor of both $u$ and $v$. Finding LCAs quickly unlocks tree distances, $k$-th ancestor jumps, static path aggregates (like maximum edge weight between $u$ and $v$), and offline path updates via tree difference arrays.

---

## 1. The Power-of-2 Recurrence

Instead of storing every ancestor of every vertex ($O(N^2)$ memory), **binary lifting** stores only power-of-2 jumps:

$$\text{up}[k][u] = \text{the } 2^k\text{-th ancestor of } u$$

Setting `up[0][root] = root` (self-loop at the root, or `-1` if you want out-of-bounds detection for $k$-th ancestor queries) yields the doubling recurrence for $k = 1, 2, \dots, \text{LOG} - 1$:

$$\text{up}[k][u] = \text{up}[k - 1]\bigl[\text{up}[k - 1][u]\bigr]$$

Jumping $2^k$ steps upward is identical to jumping $2^{k-1}$ steps and then jumping $2^{k-1}$ steps again. Since the maximum depth of an $N$-vertex tree is $N - 1$, choosing $\text{LOG} = \lfloor \log_2 N \rfloor + 1$ (`n.bit_length()`) guarantees $2^{\text{LOG}} > N$.

**Memory layout tip:** Store `up[k][u]` with `k` as the outer dimension. In both Python and C++, building row `k` reads sequentially from row `k - 1` (`prev = up[k - 1]`), giving far better cache locality and eliminating nested list indirection in Python.

---

## 2. Core Queries in $O(\log N)$

### $k$-th Ancestor
Decompose $k$ in binary. For every set bit $b$ of $k$, jump `u = up[b][u]`:
- If `up[0][root] = -1` and you guard `if u == -1: break`, returning `-1` cleanly signals that $u$ has fewer than $k$ ancestors.

### Lowest Common Ancestor $\text{LCA}(u, v)$
1. **Equalize depths:** Assume $\text{depth}[u] \ge \text{depth}[v]$ (swap otherwise). Lift $u$ upward by $\Delta = \text{depth}[u] - \text{depth}[v]$ using the bits of $\Delta$.
2. **Direct ancestor check:** If $u = v$, then $v$ was an ancestor of $u$, so return $u$.
3. **Simultaneous binary search upward:** Iterate $k$ downward from $\text{LOG} - 1$ to $0$. Whenever $\text{up}[k][u] \ne \text{up}[k][v]$, lift both: `u = up[k][u]`, `v = up[k][v]`.
4. **Final step:** After the loop, $u$ and $v$ sit immediately below their LCA, so return $\text{up}[0][u]$.

Why must step 3 iterate $k$ **downward** and jump only when `up[k][u] != up[k][v]`? Because the predicate "is the $d$-th ancestor of $u$ different from the $d$-th ancestor of $v$?" is monotone: `True` for all $d < h$, and `False` for all $d \ge h$, where $h$ is the distance to the LCA. Greedy MSB-to-LSB binary search constructs $h - 1$ bit by bit!

### Tree Distance and Path Aggregates
- **Unweighted or weighted distance:** Precompute `dist[u]` = distance from root to $u$. Then:
  $$\text{distance}(u, v) = \text{dist}[u] + \text{dist}[v] - 2 \cdot \text{dist}[\text{LCA}(u, v)]$$
- **Static path aggregates (e.g., maximum edge weight on path $u \to v$):** Maintain a parallel table `mx[k][u]` storing the maximum edge weight on the $2^k$-edge upward segment starting at $u$:
  $$\text{mx}[k][u] = \max\bigl(\text{mx}[k - 1][u],\ \text{mx}[k - 1][\text{up}[k - 1][u]]\bigr)$$
  During the exact same lifting steps as LCA, accumulate `ans = max(ans, mx[k][u])` (and `mx[k][v]` during simultaneous lifting), plus a final `max(mx[0][u], mx[0][v])` before returning. This works for any associative operation (max, min, GCD, sum, bitwise OR/AND, matrix product).

---

## 3. Tree Difference Arrays (Offline Path Updates)

Suppose you have $Q$ updates of the form "add $+w$ to every vertex (or edge) on the simple path between $u$ and $v$", followed by asking for the final value of every vertex/edge.

Let $l = \text{LCA}(u, v)$. Place difference markers in an array `diff`:

- **Vertex path update ($u$ to $v$ inclusive):**
  - `diff[u] += w`
  - `diff[v] += w`
  - `diff[l] -= w`
  - If `parent[l] != -1`: `diff[parent[l]] -= w`
- **Edge path update (store each edge at its deeper endpoint):**
  - `diff[u] += w`
  - `diff[v] += w`
  - `diff[l] -= 2 * w`

After all $Q$ updates, run a single bottom-up pass (iterating BFS `order` in reverse) accumulating `diff[parent[u]] += diff[u]`. The final `diff[u]` equals the sum of all paths covering $u$!

**Why it works:** Every vertex strictly between $u$ and $l$ has $u$ in its subtree ($+w$). The LCA $l$ has both $u$ and $v$ in its subtree ($+2w - w = +w$ for vertices, or $+2w - 2w = 0$ for edges). Every proper ancestor of $l$ sees $+w + w - w - w = 0$.

---

## 4. Comparison: Binary Lifting vs. $O(1)$ Euler-Tour RMQ LCA

There is a classic alternative that answers pure LCA queries in **$O(1)$** time:

1. Run an Euler tour recording vertex $u$ **every time you enter $u$ and every time you return to $u$ from a child**. This produces a tour array `euler` of length $2N - 1$, along with `first[u]` (first index of $u$ in `euler`).
2. $\text{LCA}(u, v)$ is the vertex of **minimum depth** in `euler[first[u] .. first[v]]`.
3. Build a Sparse Table over `euler` keyed by depth in $O(N \log N)$ time; each LCA query becomes one $O(1)$ Range Minimum Query!

| Feature | Binary Lifting | Euler Tour + Sparse Table RMQ |
|---|---|---|
| Build Time | $O(N \log N)$ | $O(N \log N)$ |
| Query Time | $O(\log N)$ | $O(1)$ |
| Memory | $N \log_2 N$ ints | $2N \log_2(2N)$ ints |
| $k$-th Ancestor Query | Native $O(\log N)$ | Not directly supported |
| Path Max / Min / Sum Aggregate | Native $O(\log N)$ | Not supported |
| Best Use Case | General CP, path aggregates, $k$-th ancestor | Pure LCA with $Q \ge 10^6$ or virtual trees |

---

## 5. Worked Dry Run

Tree rooted at 0 with weighted edges: `(0,1,w=4)`, `(0,2,w=7)`, `(1,3,w=5)`, `(1,4,w=2)`, `(3,5,w=9)`.

Depths: `depth = [0, 1, 1, 2, 2, 3]`.
`up[0]` (parents): `[-1, 0, 0, 1, 1, 3]` (with `-1` clamped or checked).
`mx[0]` (edge to parent): `[0, 4, 7, 5, 2, 9]`.

Build `k = 1` ($2^1 = 2$ steps):
- `up[1][5] = up[0][up[0][5]] = up[0][3] = 1`, `mx[1][5] = max(mx[0][5], mx[0][3]) = max(9, 5) = 9`.
- `up[1][3] = up[0][1] = 0`, `mx[1][3] = max(5, 4) = 5`.
- `up[1][4] = up[0][1] = 0`, `mx[1][4] = max(2, 4) = 4`.

Query `max_edge(5, 4)`:
1. `depth[5] = 3`, `depth[4] = 2`, diff = `1 = (1 << 0)`.
2. Lift `u = 5` by $2^0$: `ans = max(0, mx[0][5]) = 9`, `u = up[0][5] = 3`. Now `depth[3] == depth[4] == 2`.
3. `u != v` (`3 != 4`). Check `k = 1`: `up[1][3] = 0 == up[1][4] = 0`, do NOT jump. Check `k = 0`: `up[0][3] = 1 == up[0][4] = 1`, do NOT jump.
4. Final step: `ans = max(ans, mx[0][3], mx[0][4]) = max(9, 5, 2) = 9`, `lca = up[0][3] = 1`.

Result: $\text{LCA}(5, 4) = 1$, distance = $3 + 2 - 2(1) = 3$ edges, max edge weight = $9$.

---

## 6. Clean Python Implementation

Iterative BFS build (zero recursion), supporting $k$-th ancestor, LCA, tree distance, maximum edge weight on a path, and offline vertex path increments via tree difference array.

```python
import sys


class BinaryLiftingTree:
    def __init__(self, n, adj, root=0):
        """
        adj[u] contains pairs (v, weight).
        Vertices are 0-indexed.
        """
        self.n = n
        self.root = root
        self.log = max(1, n.bit_length())
        self.depth = [0] * n
        self.dist = [0] * n
        self.order = [root]

        up0 = [-1] * n
        mx0 = [0] * n
        # Iterative BFS establishes topological order from root downward
        for u in self.order:
            pu = up0[u]
            du = self.depth[u]
            dist_u = self.dist[u]
            for v, w in adj[u]:
                if v != pu:
                    up0[v] = u
                    mx0[v] = w
                    self.depth[v] = du + 1
                    self.dist[v] = dist_u + w
                    self.order.append(v)

        self.up = [up0]
        self.mx = [mx0]
        for k in range(1, self.log):
            prev_up = self.up[k - 1]
            prev_mx = self.mx[k - 1]
            cur_up = [-1] * n
            cur_mx = [0] * n
            for u in range(n):
                mid = prev_up[u]
                if mid != -1:
                    cur_up[u] = prev_up[mid]
                    a = prev_mx[u]
                    b = prev_mx[mid]
                    cur_mx[u] = a if a >= b else b
            self.up.append(cur_up)
            self.mx.append(cur_mx)

    def kth_ancestor(self, u, k):
        """Return k-th ancestor of u, or -1 if it does not exist."""
        bit = 0
        while k > 0 and u != -1:
            if k & 1:
                u = self.up[bit][u]
            k >>= 1
            bit += 1
        return u

    def lca_and_max_edge(self, u, v):
        """Return (lca(u, v), max edge weight on path u-v)."""
        if self.depth[u] < self.depth[v]:
            u, v = v, u
        ans = 0
        diff = self.depth[u] - self.depth[v]
        bit = 0
        while diff > 0:
            if diff & 1:
                if self.mx[bit][u] > ans:
                    ans = self.mx[bit][u]
                u = self.up[bit][u]
            diff >>= 1
            bit += 1

        if u == v:
            return u, ans

        for k in range(self.log - 1, -1, -1):
            if self.up[k][u] != self.up[k][v]:
                if self.mx[k][u] > ans:
                    ans = self.mx[k][u]
                if self.mx[k][v] > ans:
                    ans = self.mx[k][v]
                u = self.up[k][u]
                v = self.up[k][v]

        ans = max(ans, self.mx[0][u], self.mx[0][v])
        return self.up[0][u], ans

    def distance(self, u, v):
        l, _ = self.lca_and_max_edge(u, v)
        return self.dist[u] + self.dist[v] - 2 * self.dist[l]

    def apply_vertex_path_adds(self, updates):
        """
        Offline tree difference array.
        updates: list of (u, v, delta). Returns final value at each vertex.
        """
        diff = [0] * self.n
        par = self.up[0]
        for u, v, delta in updates:
            l, _ = self.lca_and_max_edge(u, v)
            diff[u] += delta
            diff[v] += delta
            diff[l] -= delta
            if par[l] != -1:
                diff[par[l]] -= delta
        for u in reversed(self.order[1:]):
            diff[par[u]] += diff[u]
        return diff


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    q = next(data)
    adj = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = next(data) - 1
        v = next(data) - 1
        w = next(data)
        adj[u].append((v, w))
        adj[v].append((u, w))

    tree = BinaryLiftingTree(n, adj, root=0)
    out = []
    for _ in range(q):
        u = next(data) - 1
        v = next(data) - 1
        l, max_w = tree.lca_and_max_edge(u, v)
        out.append(f"{l + 1} {tree.distance(u, v)} {max_w}")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

---

## 7. Common Pitfalls and Edge Cases

- **Root sentinel bug:** If `up[0][root] = -1`, NEVER index `prev_up[-1]` in Python! In Python, `-1` wraps around to the last element of the list and silently corrupts the entire jump table. Always guard `if mid != -1:`.
- **Upward loop order:** In simultaneous lifting, `k` MUST iterate downward (`log - 1` down to `0`). Looping upward does not find the highest non-matching ancestors.
- **Equal endpoints (`u == v`):** For path max edge weight when `u == v`, there are no edges on the path; choose an appropriate identity element (`0` for non-negative weights, or `-10**18` if negative edge weights exist).
- **Vertex vs. edge difference array:** Vertex paths subtract `-w` at `lca` and `-w` at `parent[lca]`; edge paths subtract `-2w` at `lca` and nothing at `parent[lca]`. Mixing the two creates off-by-one bugs at the LCA.
- **Unrooted forest:** If the input is a forest instead of a single tree, run the BFS loop once per unvisited component.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Build `up` (and optional `mx`) table | $O(N \log N)$ | $O(N \log N)$ |
| $k$-th Ancestor Query | $O(\log N)$ | $O(1)$ |
| LCA / Distance / Static Path Max Query | $O(\log N)$ | $O(1)$ |
| Offline Tree Difference Array ($Q$ path updates) | $O(N + Q \log N)$ | $O(N)$ |
| Euler-Tour + Sparse Table LCA (alternative) | $O(N \log N)$ build, $O(1)$ query | $O(N \log N)$ |
