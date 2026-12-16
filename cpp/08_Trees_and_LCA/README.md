# C++ Module 08: Trees and Lowest Common Ancestors

A tree on $N$ vertices is a connected acyclic graph with $N - 1$ edges. In C++20 competitive programming, trees are typically stored in `vector<vector<int>> adj(n)` (or flat CSR arrays for tight memory limits at $N = 10^6$). Because trees contain no cycles, tracking the `parent` vertex replaces a `visited` array, and iterative traversals eliminate stack-overflow hazards on $N = 2 \times 10^5$ path graphs (especially on judges with small default stack limits).

---

## Core Tree Techniques in C++20

### 1. Tree Basics and Euler Tour Flattening
- **Subtree Flattening (`[tin[u], tout[u]]`):** A single iterative DFS assigns contiguous preorder intervals to every subtree so that subtree sums and updates become $O(\log N)$ Fenwick or Segment Tree queries.
- **2-BFS Diameter Proof:** Two linear BFS passes find a tree diameter $(x, y)$ and its center(s) for any tree with non-negative weights.
- **Centers and Centroids:** Centers minimize maximum distance (at the midpoint of any diameter); centroids minimize the largest remaining component ($\le \lfloor N / 2 \rfloor$) and minimize the sum of distances.

### 2. Binary Lifting and LCA
- **Power-of-2 Table `up[k][u]`:** Storing `k` as the outer dimension keeps every level contiguous in memory, speeding up cache access during the `up[k][u] = up[k - 1][up[k - 1][u]]` build.
- **$O(\log N)$ Queries:** $k$-th ancestor, $\text{LCA}(u, v)$, weighted tree distance, and static path aggregates (`max`, `min`, `gcd`).
- **Tree Difference Arrays:** Apply $Q$ offline path additions in $O(N + Q \log N)$ via four point updates (`+w` at $u, v$; `-w` at `lca`, `-w` at `parent[lca]` for vertices, or `-2w` at `lca` for edges) followed by one reverse-BFS accumulation pass.
- **Euler-Tour + Sparse Table RMQ LCA:** Trades slightly more memory ($2N \log_2(2N)$) for $O(1)$ pure LCA queries using C++20 `std::bit_width`.

### 3. Heavy-Light Decomposition (HLD)
- **Light-Edge Bound:** Choosing the largest child subtree as the heavy child guarantees at most $\lfloor \log_2 N \rfloor$ light edges on any root-to-node path.
- **Heavy-Child-First Numbering:** Putting heavy chains first in DFS preorder makes every heavy chain AND every subtree contiguous in the same flat array.
- **Vertex vs. Edge Path Queries:** Pair HLD with an iterative Segment Tree for $O(\log^2 N)$ dynamic path queries; for edge weights stored at the lower endpoint, query `[pos[u] + 1, pos[v]]` on the final chain to exclude the LCA's parent edge.

### 4. Centroid Decomposition
- **Balanced Divide-and-Conquer:** Repeatedly removing a centroid bounds the centroid tree height by $\lfloor \log_2 N \rfloor$ and total work across all levels by $O(N \log N)$.
- **Exact-Length Path Counting:** Query each child subtree against a frequency array before inserting it, then reset only touched indices `0..maxDepth` to avoid $O(NK)$ blowup.
- **Dynamic Closest Marked Node:** Store at most $\lfloor \log_2 N \rfloor + 1$ `(centroid, dist)` pairs per vertex to answer mark and closest-distance queries in $O(\log N)$ time.

---

## Choosing the Right Tree Structure

| Task | Best Structure | Build | Query |
|---|---|---|---|
| Dynamic subtree sum / point update | Euler Tour + Fenwick Tree | $O(N)$ | $O(\log N)$ |
| Offline path additions | LCA + Tree Difference Array | $O(N \log N)$ | $O(\log N)$ |
| Static path max / min / $k$-th ancestor | Binary Lifting (`up` + `mx`) | $O(N \log N)$ | $O(\log N)$ |
| $Q \ge 10^6$ pure LCA queries | Euler Tour + Sparse Table RMQ | $O(N \log N)$ | $O(1)$ |
| Dynamic path max / sum / range update | HLD + Segment Tree | $O(N)$ | $O(\log^2 N)$ |
| Path count by length / closest marked node | Centroid Decomposition | $O(N \log N)$ | $O(\log N)$ |

---

## Lesson Roadmap

1. **Tree Basics and Euler Tour** — Iterative DFS without stack overflow, subtree flattening + Fenwick tree, 2-BFS diameter proof, centers, and centroids.
2. **Binary Lifting and LCA** — `up[k][u]` recurrence, $k$-th ancestor, path max edge, tree difference arrays, and $O(1)$ RMQ LCA comparison.
3. **Heavy-Light Decomposition** — $\log_2 N$ proof, heavy-child-first Euler numbering, vertex vs. edge queries, and iterative Segment Tree integration.
4. **Centroid Decomposition** — Centroid existence proof, $O(\log N)$ centroid tree height, length-$K$ path counting, and dynamic closest-marked-node queries.
