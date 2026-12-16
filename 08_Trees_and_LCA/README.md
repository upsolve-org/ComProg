# Module 08: Trees and Lowest Common Ancestors

A tree on $N$ vertices is a connected acyclic undirected graph with exactly $N - 1$ edges. That single structural invariant gives trees properties that general graphs lack: between any two vertices $u$ and $v$ there is a unique simple path, removing any edge splits the tree into two components, and rooting the tree at any vertex induces a strict parent-child hierarchy with no back edges or cross edges.

In competitive programming (USACO Gold/Platinum, Codeforces 1600–2500, NOI.PH), tree problems almost always reduce to mapping non-linear tree structure onto 1D range queries or logarithmic ancestor hierarchies.

---

## Core Techniques in This Module

### 1. Tree Basics and Euler Tour Flattening
- **Diameter via 2-BFS / 2-DFS:** Finding the farthest vertex $x$ from an arbitrary start $s$, then the farthest vertex $y$ from $x$, is guaranteed to produce a diameter endpoint pair $(x, y)$.
- **Tree Centers and Centroids:** The center minimizes maximum distance to any other node (1 or 2 adjacent vertices at the midpoint of every diameter). A centroid minimizes the largest remaining component size when removed ($\le \lfloor N / 2 \rfloor$).
- **Euler Tour (`tin[u]`, `tout[u]`):** A DFS preorder numbering maps every subtree to a contiguous interval $[\text{tin}[u], \text{tout}[u]]$ of length $\text{sz}[u]$. Pairing this with a Fenwick tree or segment tree turns subtree updates and subtree sums into $O(\log N)$ 1D range operations.
- **Iterative DFS in Python:** Because Python's call stack has high frame overhead and recursion can segfault or hit `RecursionError` on a $2 \times 10^5$ path graph, production Python tree code uses an explicit stack.

### 2. Binary Lifting and Lowest Common Ancestor (LCA)
- **Jump Table:** Precompute $\text{up}[k][u]$, the $2^k$-th ancestor of $u$, using the doubling recurrence $\text{up}[k][u] = \text{up}[k-1][\text{up}[k-1][u]]$ in $O(N \log N)$.
- **Queries in $O(\log N)$:** $k$-th ancestor, $\text{LCA}(u, v)$, tree distance $d[u] + d[v] - 2d[\text{LCA}(u, v)]$, and static path aggregates (such as maximum edge weight on a path).
- **Tree Difference Arrays:** Adding $+w$ at $u$ and $v$, $-w$ at $\text{LCA}(u, v)$, and $-w$ at $\text{parent}[\text{LCA}(u, v)]$ accumulates vertex path updates offline in $O(N + Q \log N)$ via a single bottom-up pass.
- **$O(1)$ Euler-Tour RMQ LCA:** Comparing Binary Lifting ($O(\log N)$ query, simple, supports aggregates) against Euler-tour + Sparse Table ($O(1)$ query, $O(N \log N)$ build).

### 3. Heavy-Light Decomposition (HLD)
- **Light-Edge Bound:** Choosing the heaviest child at every vertex partitions the tree into vertex-disjoint heavy chains. Every step across a light edge doubles the subtree size, so any root-to-node path crosses at most $\lfloor \log_2 N \rfloor$ light edges.
- **Contiguous Chain Layout:** Visiting the heavy child first during the Euler tour ensures every heavy chain occupies a contiguous segment of array indices, and every subtree remains a single contiguous interval.
- **Dynamic Path Queries:** Combining HLD with a Segment Tree supports point or range updates and arbitrary associative path queries (max, min, sum, GCD) in $O(\log^2 N)$ time, for both vertex-weighted and edge-weighted trees.

### 4. Centroid Decomposition
- **Balanced Divide-and-Conquer on Trees:** Repeatedly removing a centroid and recursing on each resulting component builds the centroid tree of height at most $\lfloor \log_2 N \rfloor$.
- **All-Pairs Path Counting:** Any path in the original tree passes through the unique LCA of its endpoints in the centroid tree. Processing each centroid counts paths of exact length $K$ across different child subtrees in $O(N \log N)$ total time without double counting.
- **Dynamic Closest-Marked-Node Queries:** Because every vertex has at most $O(\log N)$ centroid ancestors, updates and queries only climb the centroid tree, running in $O(\log N)$ or $O(\log^2 N)$ per operation.

---

## Choosing the Right Tree Tool

| Problem Requirement | Recommended Tool | Build Time | Query Time |
|---|---|---|---|
| Subtree sum/min/max with point updates | Euler Tour + Fenwick / Segment Tree | $O(N)$ | $O(\log N)$ |
| Static path sum or offline path increments | LCA + Prefix Sums / Tree Difference Array | $O(N \log N)$ | $O(\log N)$ |
| Static path max/min/GCD or $k$-th ancestor | Binary Lifting | $O(N \log N)$ | $O(\log N)$ |
| Pure LCA with $Q \ge 10^6$ queries | Euler Tour + Sparse Table RMQ | $O(N \log N)$ | $O(1)$ |
| Dynamic path max/min/sum or path updates | Heavy-Light Decomposition + Segment Tree | $O(N)$ | $O(\log^2 N)$ |
| Count paths by length / dynamic closest marked node | Centroid Decomposition | $O(N \log N)$ | $O(\log N)$ to $O(\log^2 N)$ |

---

## Lesson Roadmap

1. **Tree Basics and Euler Tour** — Iterative DFS, subtree flattening, Fenwick subtree queries, 2-BFS diameter proof, centers, and centroids.
2. **Binary Lifting and LCA** — Power-of-2 jump tables, $k$-th ancestor, path distance and max edge, tree difference arrays, and Euler-tour RMQ LCA comparison.
3. **Heavy-Light Decomposition** — Heavy-child-first decomposition, $\log_2 N$ light-edge proof, vertex vs. edge path queries, and iterative Segment Tree integration.
4. **Centroid Decomposition** — Centroid existence proof, $O(\log N)$ centroid tree depth, exact-length path counting, and dynamic closest-marked-node updates.
