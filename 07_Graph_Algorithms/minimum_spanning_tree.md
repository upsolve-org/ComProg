# Minimum Spanning Trees and Kruskal Reconstruction Trees

Given a connected, undirected, weighted graph $G = (V, E)$, a **Minimum Spanning Tree (MST)** is a subset of $V - 1$ edges connecting all $V$ vertices with minimum possible total weight. Unlike Dijkstra, MST algorithms work seamlessly with **zero and negative edge weights** because they rely on relative edge-weight order rather than path-sum monotonicity.

---

## Algorithm Choice Guide

| Algorithm | Time Complexity | Data Structure | Best Used When |
|---|---|---|---|
| **Kruskal** | $O(E \log E)$ | Sort + DSU | Default for sparse graphs ($E \le 5 \times 10^5$); naturally handles disconnected forests and builds the Kruskal Reconstruction Tree |
| **Prim (Dense)** | $O(V^2)$ | `min_edge[V]` + `used[V]` | Complete or dense graphs ($V \le 5000, E = \Theta(V^2)$) such as Euclidean distance graphs where storing $E$ edges causes MLE/TLE |
| **Prim (Sparse)** | $O((V + E) \log V)$ | Min-heap (`heapq`) | Graph already stored as adjacency list; similar speed to Kruskal with slightly higher constant in Python |

---

## Formal Proofs and Structural Properties

### 1. The Cut Property

A **cut** $(S, V \setminus S)$ is any partition of $V$ into two non-empty subsets. An edge **crosses** the cut if one endpoint lies in $S$ and the other lies in $V \setminus S$.

**Theorem (Cut Property).** For any cut $(S, V \setminus S)$, let $e = (u, v)$ be a minimum-weight edge crossing the cut. Then there exists an MST containing $e$ (and if $e$ is the *unique* lightest crossing edge, *every* MST contains $e$).

**Proof (Exchange Argument).** Let $T$ be any MST. If $e \in T$, we are done. Otherwise, adding $e$ to $T$ creates a unique cycle $C$. Since $e$ connects $S$ to $V \setminus S$, the path between $u$ and $v$ in $T$ must also cross the cut at least once along some edge $f \ne e$. Because $e$ is a minimum-weight crossing edge, $w(e) \le w(f)$. Forming $T' = (T \setminus \{f\}) \cup \{e\}$ preserves connectivity and edge count ($V - 1$), so $T'$ is a spanning tree with $w(T') = w(T) - w(f) + w(e) \le w(T)$. Thus $T'$ is an MST containing $e$. (If $w(e) < w(f)$ strictly, $w(T') < w(T)$, contradicting that $T$ was an MST.) $\square$

- **Why Kruskal works:** When Kruskal inspects the lightest remaining edge $e = (u, v)$ joining two distinct DSU components, $e$ is a minimum-weight edge crossing the cut $(C_u, V \setminus C_u)$, where $C_u$ is $u$'s current component. By the Cut Property, taking $e$ is always safe.
- **Why Prim works:** Prim grows a single vertex set $S$ and always picks the lightest edge crossing $(S, V \setminus S)$, directly applying the Cut Property at every step.

### 2. The Cycle Property

**Theorem (Cycle Property).** If $e$ is the strictly heaviest edge on some cycle $C$ in $G$, then $e$ belongs to **no** MST of $G$.

**Proof.** Suppose an MST $T$ contains $e$. Removing $e$ splits $T$ into two connected components $(A, B)$. The remaining path $C \setminus \{e\}$ connects the endpoints of $e$, so it must contain at least one edge $f$ crossing $(A, B)$ with $w(f) < w(e)$. Then $(T \setminus \{e\}) \cup \{f\}$ is a spanning tree of strictly smaller total weight, contradicting that $T$ is an MST. $\square$

### 3. Bottleneck (Minimax) Paths and the Kruskal Reconstruction Tree

**Theorem (Minimax Path Property).** For every pair of vertices $u, v \in V$, the unique path between $u$ and $v$ in any MST minimizes the **maximum edge weight** among all paths between $u$ and $v$ in $G$.

*Proof sketch:* If some path $P$ in $G$ had all edges strictly lighter than the heaviest edge $e^*$ on the MST path between $u$ and $v$, removing $e^*$ from the MST splits $V$ into two components $(A, B)$ separated by $e^*$, and $P$ would have to cross $(A, B)$ using an edge lighter than $e^*$ — contradicting the Cut Property.

**Kruskal Reconstruction Tree (KRT):** To answer queries like *"what is the smallest threshold $W$ so $u$ and $v$ are connected?"* or *"find the $k$-th value among all vertices reachable from $u$ using edges of weight $\le W$"*:
1. Start with $V$ leaf nodes `0 .. V - 1` (each its own DSU root).
2. Sort edges in ascending order of weight. Whenever an edge `(u, v, w)` merges two distinct roots `ru` and `rv`:
   - Create a new internal node `p` (numbered `V, V + 1, ...`) with `val[p] = w`.
   - Attach `ru` and `rv` as the left and right children of `p`.
   - Set `dsu_root[ru] = dsu_root[rv] = p`.
3. **Key Properties of the KRT:**
   - It is a binary tree with at most $2V - 1$ nodes whose internal node weights are **monotonically non-decreasing** as you walk toward the root (a max-heap tree!).
   - The minimum possible maximum edge weight on any path from $u$ to $v$ equals `val[LCA(u, v)]`.
   - The set of all vertices reachable from $u$ using edges of weight $\le W$ is **precisely the leaf set of the subtree** rooted at the highest ancestor of $u$ with `val[anc] <= W`, which can be found in $O(\log V)$ by binary lifting and queried over an Euler tour with a segment tree!

---

## Worked Step-by-Step Dry Run

Consider 5 vertices (`0..4`) with 7 undirected edges sorted by weight:
1. `(0, 1, w=1)`
2. `(2, 3, w=2)`
3. `(1, 2, w=3)`
4. `(0, 2, w=4)`
5. `(3, 4, w=5)`
6. `(1, 4, w=6)`
7. `(0, 4, w=9)`

Run Kruskal + KRT construction (`next_node = 5`, initial roots `[0, 1, 2, 3, 4]`):
1. Edge `(0, 1, 1)`: roots `0 != 1` -> **take** (`total = 1`). Create KRT node `5` (`val[5] = 1`, children `0, 1`).
2. Edge `(2, 3, 2)`: roots `2 != 3` -> **take** (`total = 3`). Create KRT node `6` (`val[6] = 2`, children `2, 3`).
3. Edge `(1, 2, 3)`: roots `5 != 6` -> **take** (`total = 6`). Create KRT node `7` (`val[7] = 3`, children `5, 6`).
4. Edge `(0, 2, 4)`: roots `7 == 7` -> **skip** (creates cycle `0-1-2-0`, heaviest edge `4`).
5. Edge `(3, 4, 5)`: roots `7 != 4` -> **take** (`total = 11`). Create KRT node `8` (`val[8] = 5`, children `7, 4`).
6. Now `taken == 4 == V - 1`: stop early!

MST total weight = `11`. Notice on the KRT:
- `LCA(0, 3) = 7` -> bottleneck path from `0` to `3` has max edge `val[7] = 3`.
- Reachable from `0` with threshold $W = 3$: climb from `0 -> 5 (1) -> 7 (3)` (parent `8` has `val = 5 > 3`, stop!). Subtree of `7` has leaves `{0, 1, 2, 3}`.

---

## Python Implementation

Below are Kruskal's MST with iterative path-compressing DSU, the Kruskal Reconstruction Tree builder, and dense $O(V^2)$ Prim's algorithm.

```python
import sys

INF = 10**18


class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def unite(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True


def kruskal_mst(n, edges):
    """edges: list of (w, u, v). Returns (total_weight, mst_edges) or (None, []) if disconnected."""
    edges_sorted = sorted(edges)
    dsu = DSU(n)
    total = 0
    chosen = []
    for w, u, v in edges_sorted:
        if dsu.unite(u, v):
            total += w
            chosen.append((u, v, w))
            if len(chosen) == n - 1:
                break
    if len(chosen) != n - 1:
        return None, []
    return total, chosen


def build_kruskal_reconstruction_tree(n, edges):
    """Returns (krt_children, krt_val, root_of_dsu) for nodes 0 .. 2n-2."""
    parent = list(range(2 * n))
    val = [0] * (2 * n)
    children = [[] for _ in range(2 * n)]
    nxt_node = n

    def find(x):
        r = x
        while parent[r] != r:
            r = parent[r]
        while parent[x] != r:
            p = parent[x]
            parent[x] = r
            x = p
        return r

    for w, u, v in sorted(edges):
        ru, rv = find(u), find(v)
        if ru == rv:
            continue
        p = nxt_node
        nxt_node += 1
        val[p] = w
        children[p] = [ru, rv]
        parent[ru] = parent[rv] = p

    return children[:nxt_node], val[:nxt_node], find


def prim_dense(n, weight_matrix):
    """O(V^2) Prim for dense / complete graphs."""
    in_mst = [False] * n
    min_e = [INF] * n
    min_e[0] = 0
    total = 0

    for _ in range(n):
        u = -1
        for i in range(n):
            if not in_mst[i] and (u == -1 or min_e[i] < min_e[u]):
                u = i
        if u == -1 or min_e[u] == INF:
            return None  # Graph is disconnected
        in_mst[u] = True
        total += min_e[u]
        row = weight_matrix[u]
        for v in range(n):
            if not in_mst[v] and row[v] < min_e[v]:
                min_e[v] = row[v]
    return total


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for _ in range(m):
        u, v, w = data[pos] - 1, data[pos + 1] - 1, data[pos + 2]
        pos += 3
        edges.append((w, u, v))

    total, _ = kruskal_mst(n, edges)
    sys.stdout.write("IMPOSSIBLE\n" if total is None else f"{total}\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Forgetting to check `len(chosen) == n - 1` | Prints a partial forest weight when the graph is disconnected | Explicitly test `len(chosen) == n - 1` (handle $n = 1$ cleanly: 0 edges needed, weight 0) |
| Using Kruskal on a complete graph ($V = 5000, E = 1.25 \times 10^7$) | Storing and sorting $O(V^2)$ edges causes MLE/TLE | Use dense $O(V^2)$ Prim computing edge weights on the fly |
| Assuming MST edges are unique | Equal-weight edges can yield multiple distinct MSTs with identical total weight | Never assume uniqueness unless edge weights are distinct; if checking if an edge is *in all* MSTs, process equal-weight batches together |
| Merging `dsu_root` by size in a KRT | Overwrites the newly created internal node ID `p` as the root | In a KRT, always make the new internal node `p` the parent of both `ru` and `rv` (`parent[ru] = parent[rv] = p`) |
| Sorting `(u, v, w)` tuples instead of `(w, u, v)` | Sorts by vertex index instead of weight | Place weight `w` first in the tuple or pass `key=lambda e: e[2]` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Kruskal + DSU | $O(E \log E + E \alpha(V))$ | $O(V + E)$ |
| Prim (Dense Array) | $O(V^2)$ | $O(V)$ (with implicit weights) |
| Prim (Binary Heap) | $O((V + E) \log V)$ | $O(V + E)$ |
| Kruskal Reconstruction Tree Build | $O(E \log E)$ | $O(V)$ nodes |
