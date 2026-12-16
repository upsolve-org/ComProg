# Bridges, Articulation Points, and Bridge Trees

In an undirected graph $G = (V, E)$, a **bridge** (cut edge) is an edge whose removal increases the number of connected components. An **articulation point** (cut vertex) is a vertex whose removal — along with all incident edges — increases the number of connected components. Tarjan's DFS algorithm finds all bridges and articulation points in a single $O(V + E)$ pass.

---

## Structural Comparison Guide

| Concept | Definition | Tarjan Condition (Tree Edge $u \to v$) | Root Handling | Resulting Decomposition |
|---|---|---|---|---|
| **Bridge (Cut Edge)** | Removing edge $(u, v)$ disconnects $G$ | `low[v] > tin[u]` (strict) | Same condition applies to root | Removing all bridges leaves **2-Edge-Connected Components** (contracted into the **Bridge Tree**) |
| **Articulation Point (Cut Vertex)** | Removing vertex $u$ disconnects $G$ | `low[v] >= tin[u]` (non-strict) | Root $r$ is cut vertex **iff** `dfs_children > 1` | Splits edges into **Biconnected Components** (Block-Cut Tree) |
| **Parallel Edges** | Two edges between $u$ and $v$ | Neither can be a bridge | Must track **edge ID**, not parent vertex | Ignored safely when `edge_id == parent_edge` |

---

## Formal Definitions and Proofs

Run DFS from every unvisited vertex, assigning each vertex a strictly increasing discovery timestamp `tin[u]` (`0, 1, 2, ...`). Because $G$ is undirected, every edge in $G$ is either a **tree edge** or a **back edge** (no forward or cross edges exist).

### 1. Definition of `low[u]`

Define `low[u]` as the smallest discovery time reachable from the DFS subtree of $u$ by walking down zero or more tree edges and taking **at most one** back edge:
$$\text{low}[u] = \min\Big(\text{tin}[u],\; \min_{(u, w) \text{ back edge}} \text{tin}[w],\; \min_{(u, v) \text{ tree edge}} \text{low}[v]\Big)$$

> **Crucial Detail for Back Edges:** When inspecting a back edge $(u, w)$, update `low[u] = min(low[u], tin[w])` — **never** `min(low[u], low[w])`. For bridges the difference happens not to matter, but for **articulation points**, using `low[w]` would let `low[u]` chain through $w$ to an ancestor above $w$, hiding the fact that $w$ itself is a cut vertex separating $u$'s subtree from that ancestor!

### 2. Why Bridges Use Strict `low[v] > tin[u]`

First, can a **back edge** $(x, y)$ ever be a bridge? No: $x$ and $y$ are already connected by the tree path between them, so deleting $(x, y)$ leaves the component connected.

Now consider any **tree edge** $u \to v$ (where $u$ is the parent of $v$ in the DFS tree). Deleting $(u, v)$ separates $v$'s subtree $T_v$ from $V \setminus T_v$ **if and only if** no edge in $G \setminus \{(u, v)\}$ connects any vertex in $T_v$ to any vertex outside $T_v$. Since undirected DFS has no cross edges, any such escape edge must be a back edge from a vertex in $T_v$ to $u$ or a proper ancestor of $u$ — i.e., a vertex $w$ with `tin[w] <= tin[u]`.
- If `low[v] <= tin[u]`, such a back edge exists, so $T_v$ stays connected to $u$ even without $(u, v)$.
- If `low[v] > tin[u]`, no back edge escapes $T_v$ to $u$ or above, so **$(u, v)$ is a bridge**. $\square$

### 3. Why Articulation Points Use `low[v] >= tin[u]` and `children > 1` at the Root

Now consider deleting **vertex** $u$ (and all its incident edges):
- **Case 1: $u$ is NOT the DFS root.** Vertex $u$ has a parent above it, and each DFS tree child $v$ heads a subtree $T_v$. Because $u$ itself is deleted, a back edge from $T_v$ that stops at $u$ (`tin[w] == tin[u]`) can **no longer** rescue $T_v$! To stay connected to $u$'s parent, $T_v$ must have a back edge reaching a **strict ancestor** of $u$ (`tin[w] < tin[u]`). Therefore, $u$ is an articulation point if and only if *at least one* DFS child $v$ satisfies `low[v] >= tin[u]`.
- **Case 2: $u$ IS the DFS root.** Since `tin[root]` is the minimum timestamp in its component, `low[v] >= tin[root]` is trivially true for *every* child $v$ — even when the root is a leaf of a path! Instead, because there are no cross edges between distinct subtrees of the root in an undirected DFS tree, deleting the root disconnects the component **if and only if** the root has **strictly more than one DFS child** (`children > 1`).

### 4. Handling Parallel Edges with Edge IDs

Suppose the input contains **two parallel edges** between `u` and `p` (with IDs `e1` and `e2`).
- **Naive bug:** `if v == parent: continue` skips *both* `e1` and `e2` when standing at `u`! As a result, `u` never notices the second parallel edge `e2` back to `p`, leaves `low[u] > tin[p]`, and falsely declares `(p, u)` a bridge!
- **Exact fix:** Store `(neighbor, edge_id)` in the adjacency list and pass `parent_edge` into DFS. Skip only `if edge_id == parent_edge: continue`. Then `e1` (the tree edge used to enter `u`) is skipped, while `e2` is processed as a back edge, updating `low[u] = min(low[u], tin[p])` and correctly preventing a false bridge!

### 5. Bridge Tree (2-Edge-Connected Components)

If you delete all bridges from a connected graph $G$, the remaining connected components are its **2-edge-connected components (2-ECCs)**: any two vertices in the same 2-ECC have at least two edge-disjoint paths between them. Contracting each 2-ECC into a single super-node and keeping only the bridges yields the **Bridge Tree** — a tree where every edge is a bridge of $G$.

---

## Worked Step-by-Step Dry Run

Consider 6 vertices (`0..5`) with 7 undirected edges (note edges `e4` and `e5` are **parallel edges** between `2` and `3`):
- `e0`: `(0, 1)`, `e1`: `(1, 2)`, `e2`: `(2, 0)` (triangle `0-1-2`)
- `e3`: `(0, 5)` (single edge off root `0`)
- `e4`: `(2, 3)`, `e5`: `(2, 3)` (parallel edges!)
- `e6`: `(3, 4)` (pendant edge)

Start DFS at root `0` (`parent_edge = -1`):
1. Enter `0`: `tin[0] = low[0] = 0`.
2. Tree edge `e0` (`0 -> 1`): `tin[1] = low[1] = 1` (`children[0] = 1`).
3. Tree edge `e1` (`1 -> 2`): `tin[2] = low[2] = 2`.
4. From `2`, inspect `e2` (`2 -> 0`, back edge): `low[2] = min(2, tin[0]) = 0`.
5. From `2`, tree edge `e4` (`2 -> 3`): `tin[3] = low[3] = 3`.
6. From `3`, inspect `e4` (`edge_id == parent_edge`): skip!
7. From `3`, inspect `e5` (`3 -> 2`, `edge_id != e4`): `2` is visited -> back edge! `low[3] = min(3, tin[2]) = 2`.
8. From `3`, tree edge `e6` (`3 -> 4`): `tin[4] = low[4] = 4`. Return from `4`:
   - `low[4] = 4 > tin[3] = 3` -> **`e6 = (3, 4)` is a BRIDGE!**
   - `low[4] = 4 >= tin[3] = 3` (and `3` is non-root) -> **`3` is an ARTICULATION POINT!**
9. Return from `3` to `2`:
   - `low[3] = 2` is NOT `> tin[2] = 2` -> **`(2, 3)` is NOT a bridge** (saved by parallel edge `e5`!).
   - `low[3] = 2 >= tin[2] = 2` (and `2` is non-root) -> **`2` is an ARTICULATION POINT!** (Deleting `2` isolates `{3, 4}`.)
10. Return from `2` to `1`: `low[1] = min(1, 0) = 0`. Neither bridge nor cut condition holds.
11. Return from `1` to `0`: `low[0] = min(0, 0) = 0`.
12. From `0`, tree edge `e3` (`0 -> 5`): `tin[5] = low[5] = 5` (`children[0] = 2`). Return from `5`:
    - `low[5] = 5 > tin[0] = 0` -> **`e3 = (0, 5)` is a BRIDGE!**
13. Finish root `0`: `children[0] == 2 > 1` -> **`0` is an ARTICULATION POINT!**

Result: Bridges = `{(0, 5), (3, 4)}`; Articulation points = `{0, 2, 3}`.

---

## Python Implementation

This implementation uses an explicit iterative stack (avoiding Python's recursion limit on $V = 2 \times 10^5$) with edge-ID tracking so parallel edges and self-loops are handled cleanly.

```python
import sys


def find_bridges_and_cut_vertices(n, edges):
    """
    edges: list of (u, v) undirected edges (0-indexed).
    Returns (bridge_ids, cut_vertices).
    """
    adj = [[] for _ in range(n)]
    for eid, (u, v) in enumerate(edges):
        adj[u].append((v, eid))
        adj[v].append((u, eid))

    tin = [-1] * n
    low = [0] * n
    is_cut = [False] * n
    bridges = []
    timer = 0

    for root in range(n):
        if tin[root] != -1:
            continue
        tin[root] = low[root] = timer
        timer += 1
        # Stack frame: [u, parent_edge, adj_index, dfs_children]
        stack = [[root, -1, 0, 0]]

        while stack:
            frame = stack[-1]
            u, pe, idx, children = frame
            if idx < len(adj[u]):
                frame[2] = idx + 1
                v, eid = adj[u][idx]
                if eid == pe:
                    continue  # Skip only the exact tree edge we came from
                if tin[v] != -1:
                    # Back edge (including parallel edges and self-loops): use tin[v]
                    if tin[v] < low[u]:
                        low[u] = tin[v]
                else:
                    frame[3] += 1
                    tin[v] = low[v] = timer
                    timer += 1
                    stack.append([v, eid, 0, 0])
            else:
                stack.pop()
                if pe == -1:
                    if children > 1:
                        is_cut[u] = True
                else:
                    p = stack[-1][0]
                    if low[u] < low[p]:
                        low[p] = low[u]
                    if low[u] > tin[p]:
                        bridges.append(pe)
                    if stack[-1][1] != -1 and low[u] >= tin[p]:
                        is_cut[p] = True

    cut_vertices = [u for u in range(n) if is_cut[u]]
    return bridges, cut_vertices


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for _ in range(m):
        u, v = data[pos] - 1, data[pos + 1] - 1
        pos += 2
        edges.append((u, v))

    bridges, cuts = find_bridges_and_cut_vertices(n, edges)
    out = [f"{len(bridges)} {len(cuts)}"]
    for eid in sorted(bridges):
        u, v = edges[eid]
        out.append(f"{u + 1} {v + 1}")
    out.append(" ".join(str(u + 1) for u in cuts) if cuts else "NONE")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Skipping `v == parent` instead of `eid == parent_edge` | Parallel edges between `u` and `parent` are ignored, falsely marking them as bridges | Store `(v, edge_id)` in `adj` and skip only `eid == parent_edge` |
| Updating `low[u] = min(low[u], low[v])` on a back edge | Allows chaining through a cut vertex to a higher ancestor, missing articulation points | Always use `tin[v]` on back edges and `low[v]` only when returning from tree children |
| Applying `low[v] >= tin[u]` to the DFS root | Root always has minimum `tin`, so every child triggers it falsely | Guard non-root check with `pe != -1` and check `children > 1` for the root |
| Recording an articulation point into a list without deduplication | A vertex with 3 disconnected child subtrees triggers `low[v] >= tin[u]` 3 times | Set a boolean array `is_cut[u] = True` |
| Checking `children > 1` by counting `len(adj[root]) > 1` | Two neighbors of the root may lie in the same DFS subtree (e.g., a triangle) | Count actual DFS **tree** children discovered from `root` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Tarjan's Bridges & Articulation Points | $O(V + E)$ | $O(V + E)$ |
| 2-Edge-Connected Components / Bridge Tree | $O(V + E)$ | $O(V + E)$ |
