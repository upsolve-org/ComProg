# Centroid Decomposition

Divide-and-conquer on an array splits at the midpoint so both halves have size at most $N/2$, yielding recursion depth $\log_2 N$. **Centroid Decomposition** brings the exact same balanced divide-and-conquer principle to trees: at every step, remove a **centroid** vertex so that every remaining connected component has size at most $\lfloor N/2 \rfloor$, and recurse on each component independently.

---

## 1. Centroid Existence Proof ($\le N / 2$)

**Definition:** In a tree $T$ of $N$ vertices, a vertex $c$ is a **centroid** if removing $c$ leaves connected components each containing at most $\lfloor N / 2 \rfloor$ vertices.

**Theorem:** Every tree has at least one centroid (and at most two, which must be adjacent).

**Proof (Greedy Descent Algorithm):**
Root $T$ arbitrarily and compute subtree sizes $\text{sz}[u]$. Start at $u = \text{root}$. While $u$ has a child $v$ with $\text{sz}[v] > N / 2$, move $u \leftarrow v$.

1. **Termination:** Every step strictly decreases $\text{sz}[u]$, so the walk must terminate at some vertex $c$.
2. **Child components:** Since the walk stopped at $c$, every child $v$ of $c$ satisfies $\text{sz}[v] \le \lfloor N / 2 \rfloor$.
3. **Parent component:** How big is the remaining component above $c$ (size $N - \text{sz}[c]$)? If $c$ is the root, this size is $0 \le N/2$. Otherwise, we entered $c$ from its parent precisely because $\text{sz}[c] > N / 2$, which immediately implies:
   $$N - \text{sz}[c] < N - \frac{N}{2} = \frac{N}{2}$$
Thus every component left after deleting $c$ has size $\le \lfloor N / 2 \rfloor$, proving $c$ is a centroid!

---

## 2. The Centroid Tree and Its $O(\log N)$ Height

If we connect each centroid $c$ to the centroids found recursively in each component after deleting $c$, we obtain a new rooted tree on the same $N$ vertices called the **centroid tree**.

Three foundational properties make centroid decomposition extraordinarily powerful:

1. **Logarithmic height:** Every step down the centroid tree halves the component size, so the height of the centroid tree is at most $\lfloor \log_2 N \rfloor$. Every vertex has at most $\lfloor \log_2 N \rfloor + 1$ centroid ancestors!
2. **Total work across all levels is $O(N \log N)$:** At depth $d$ of the decomposition, the components are pairwise vertex-disjoint, so summing component sizes across a single level is at most $N$. Across $O(\log N)$ levels, visiting every vertex in every component costs $O(N \log N)$ total time.
3. **Path decomposition theorem:** For ANY two vertices $u, v$ in the original tree $T$, let $c = \text{LCA}_{\text{centroid}}(u, v)$ be their lowest common ancestor in the centroid tree. Then $c$ lies on the unique simple path between $u$ and $v$ in $T$, so:
   $$\text{dist}_T(u, v) = \text{dist}_T(u, c) + \text{dist}_T(c, v)$$
   Why? Because $c$ is the first centroid removed that separates $u$ and $v$ into different components (or equals one of them). Removing $c$ disconnects $u$ from $v$, so every path in $T$ between $u$ and $v$ must pass through $c$.

---

## 3. Application 1: Counting Paths of Exact Length $K$

Problem: Given an unweighted tree on $N$ vertices and an integer $K$, count the number of unordered pairs $(u, v)$ with $\text{dist}(u, v) = K$.

At each centroid $c$ (within its current unremoved component):
- Maintain a frequency array `cnt[d]` = number of vertices seen **in previously processed child subtrees of $c$** at distance $d$ from $c$, initialized with `cnt[0] = 1` (representing $c$ itself).
- For each unremoved neighbor $v$ of $c$:
  1. **Query phase:** Collect the distances `dists` of all vertices in $v$'s component from $c$ (starting at distance 1). For each $d \in \text{dists}$, if $d \le K$, add `cnt[K - d]` to the global answer.
  2. **Insert phase:** Only AFTER querying the entire child subtree of $v$, increment `cnt[d] += 1` for every $d \in \text{dists}$.
- **Crucial reset trick:** Reset `cnt[d] = 0` only for the distances $d \le \text{max\_depth}$ actually touched in this component (NOT `cnt = [0] * (K + 1)`!). Clearing the whole array of size $K$ at each of $N$ centroids would degrade the algorithm to $O(NK)$!

Why does splitting Query then Insert prevent double counting? Because when processing child subtree $T_i$, `cnt` contains only $\{c\}$ and vertices from earlier child subtrees $T_1, \dots, T_{i-1}$. Thus every counted pair $(x, y)$ has $x$ and $y$ in **distinct** branches of $c$ (or one endpoint is $c$), guaranteeing $c$ is on the simple path between $x$ and $y$ and every valid path is counted **exactly once**.

---

## 4. Application 2: Dynamic Closest-Marked-Node Queries

Problem (classic Codeforces 342E, *Xenia and Tree*): Start with vertex 0 marked red. Process $Q$ operations:
- `1 u`: mark vertex $u$ red.
- `2 u`: output the minimum distance from $u$ to any red vertex.

Using the **Path Decomposition Theorem**:
For every centroid $c$, maintain `best[c]` = minimum distance from $c$ to any red vertex inside $c$'s centroid-tree component (initialized to $\infty$).
During the decomposition, when processing centroid $c$, run a BFS inside $c$'s component and record `(c, dist(u, c))` in a list `ancestors[u]` for every vertex $u$ in that component (no separate LCA structure needed — every vertex stores at most $\log_2 N + 1$ `(centroid, dist)` pairs!).

- **Mark vertex $u$ (`1 u`):** For every `(c, d)` in `ancestors[u]`, set `best[c] = min(best[c], d)`.
- **Query closest marked vertex to $u$ (`2 u`):** Return $\min_{(c, d) \in \text{ancestors}[u]} \bigl(d + \text{best}[c]\bigr)$.

**Why is this exact?**
- Upper bound: Any `(c, d)` and red node $r$ in $c$'s component satisfy $\text{dist}(u, r) \le \text{dist}(u, c) + \text{dist}(c, r)$ by triangle inequality (even if paths overlap!).
- Tightness: For the true closest red vertex $r^*$, let $c^* = \text{LCA}_{\text{centroid}}(u, r^*)$. Both $u$ and $r^*$ belong to $c^*$'s component, AND $c^*$ lies on the shortest path between them, so $\text{dist}(u, c^*) + \text{best}[c^*] \le \text{dist}(u, c^*) + \text{dist}(c^*, r^*) = \text{dist}(u, r^*)$.

Each update and query inspects at most $O(\log N)$ stored ancestors — pure $O(\log N)$ per operation!

---

## 5. Worked Dry Run: Counting Paths of Length $K = 2$

Consider a 5-vertex path graph `0 - 1 - 2 - 3 - 4` and $K = 2$.

1. **Level 0 (component `{0, 1, 2, 3, 4}`, size 5):**
   - Centroid is `2` (both remaining components `{0, 1}` and `{3, 4}` have size $2 \le \lfloor 5/2 \rfloor$).
   - `cnt[0] = 1` (vertex 2).
   - Child branch `1` (`{1, 0}`): distances from `2` are `[1, 2]`.
     - Query: `cnt[2 - 1] = cnt[1] = 0`, `cnt[2 - 2] = cnt[0] = 1` (path `0 - 1 - 2`). `ans = 1`.
     - Insert: `cnt[1] = 1, cnt[2] = 1`.
   - Child branch `3` (`{3, 4}`): distances from `2` are `[1, 2]`.
     - Query: `cnt[2 - 1] = cnt[1] = 1` (path `1 - 2 - 3`), `cnt[2 - 2] = cnt[0] = 1` (path `2 - 3 - 4`). `ans = 3`.
     - Insert: `cnt[1] = 2, cnt[2] = 2`.
   - Reset `cnt[0..2]` to 0, mark `2` removed.
2. **Level 1 (components `{0, 1}` and `{3, 4}`, each size 2):**
   - Component `{0, 1}`: max distance is 1 < 2, adds 0.
   - Component `{3, 4}`: max distance is 1 < 2, adds 0.

Total paths of length 2 = **3** (`0-2`, `1-3`, `2-4`), each counted exactly once!

---

## 6. Clean Python Implementation

Fully iterative centroid decomposition (zero recursion depth limit issues on $N = 2 \times 10^5$ trees!), showing both exact-length-$K$ path counting and `ancestors` table construction for dynamic closest-marked-node queries.

```python
import sys


def count_paths_of_length_k(n, adj, k):
    """Count unordered pairs (u, v) at distance exactly k in O(N log N)."""
    if k <= 0 or k >= n:
        return 0
    removed = [False] * n
    parent = [-1] * n
    sz = [0] * n
    cnt = [0] * (k + 1)
    ans = 0

    def find_centroid(start):
        order = [start]
        parent[start] = -1
        for u in order:
            pu = parent[u]
            for v in adj[u]:
                if not removed[v] and v != pu:
                    parent[v] = u
                    order.append(v)
        comp_size = len(order)
        for u in order:
            sz[u] = 1
        for u in reversed(order[1:]):
            sz[parent[u]] += sz[u]

        half = comp_size // 2
        curr = start
        prev = -1
        while True:
            moved = False
            for v in adj[curr]:
                if not removed[v] and v != prev and sz[v] > half:
                    prev = curr
                    curr = v
                    moved = True
                    break
            if not moved:
                return curr

    # Iterative stack of component entry vertices
    comp_stack = [0]
    while comp_stack:
        entry = comp_stack.pop()
        c = find_centroid(entry)
        removed[c] = True

        cnt[0] = 1
        max_d = 0
        for nxt in adj[c]:
            if removed[nxt]:
                continue
            # Collect distances in this child subtree iteratively
            sub_dists = []
            bfs = [(nxt, c, 1)]
            for u, p, d in bfs:
                if d <= k:
                    sub_dists.append(d)
                    if d < k:
                        for w in adj[u]:
                            if not removed[w] and w != p:
                                bfs.append((w, u, d + 1))
            # Query against previous child subtrees
            for d in sub_dists:
                ans += cnt[k - d]
            # Insert into frequency array
            for d in sub_dists:
                cnt[d] += 1
                if d > max_d:
                    max_d = d

        # Reset ONLY touched entries to maintain O(N log N)
        for d in range(max_d + 1):
            cnt[d] = 0

        for nxt in adj[c]:
            if not removed[nxt]:
                comp_stack.append(nxt)

    return ans


def build_centroid_ancestors(n, adj):
    """
    Build ancestors[u] = list of (centroid, dist(u, centroid)) for dynamic
    closest-marked-node queries in O(log N) per update/query.
    """
    removed = [False] * n
    parent = [-1] * n
    sz = [0] * n
    ancestors = [[] for _ in range(n)]

    comp_stack = [0]
    while comp_stack:
        start = comp_stack.pop()
        order = [start]
        parent[start] = -1
        for u in order:
            pu = parent[u]
            for v in adj[u]:
                if not removed[v] and v != pu:
                    parent[v] = u
                    order.append(v)
        comp_size = len(order)
        for u in order:
            sz[u] = 1
        for u in reversed(order[1:]):
            sz[parent[u]] += sz[u]

        half = comp_size // 2
        c, prev = start, -1
        while True:
            for v in adj[c]:
                if not removed[v] and v != prev and sz[v] > half:
                    prev, c = c, v
                    break
            else:
                break

        # BFS from centroid c inside current component
        bfs = [(c, -1, 0)]
        for u, p, d in bfs:
            ancestors[u].append((c, d))
            for v in adj[u]:
                if not removed[v] and v != p:
                    bfs.append((v, u, d + 1))

        removed[c] = True
        for v in adj[c]:
            if not removed[v]:
                comp_stack.append(v)

    return ancestors


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    k = next(data)
    adj = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = next(data) - 1
        v = next(data) - 1
        adj[u].append(v)
        adj[v].append(u)
    sys.stdout.write(str(count_paths_of_length_k(n, adj, k)) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
5 2
1 2
2 3
3 4
4 5
```

Example output:

```text
3
```

---

## 7. Common Pitfalls and Edge Cases

- **Clearing the entire `cnt` array at every centroid:** Zeroing `cnt[0..K]` inside every component turns $O(N \log N)$ into $O(NK)$ (instant TLE!). Always clear only `0..max_d` (or track touched keys).
- **Double counting within the same child subtree:** Never insert a vertex into `cnt` before finishing queries for its entire child subtree; otherwise paths that bend inside the same child subtree (not passing through $c$) get miscounted as passing through $c$.
- **Forgetting to mark `removed[c] = True` before recursing:** If `c` is not marked removed before spawning sub-components, child BFS traversals leak back through `c` into the rest of the tree.
- **Computing `sz` with stale `n` instead of `comp_size`:** Always pass the **current component size** `len(order)` into the `half = comp_size // 2` threshold, never the global `n`.
- **Single-node components:** When `comp_size == 1`, the single vertex is its own centroid; guard `K == 0` separately if the problem asks about zero-length paths.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Build Centroid Tree / Ancestor Distances | $O(N \log N)$ | $O(N \log N)$ |
| Count Paths of Exact Length $K$ | $O(N \log N)$ | $O(N)$ |
| Count Paths of Length in $[L, R]$ (with BIT) | $O(N \log^2 N)$ | $O(N)$ |
| Dynamic Closest Marked Node (Update / Query) | $O(\log N)$ | $O(N \log N)$ |
| Maximum Centroid Tree Depth | $\le \lfloor \log_2 N \rfloor$ | — |
