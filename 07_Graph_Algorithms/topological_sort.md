# Topological Sort and Dynamic Programming on DAGs

A **topological ordering** of a directed graph $G = (V, E)$ is a linear permutation $\pi = (v_1, v_2, \dots, v_V)$ of its vertices such that for every directed edge $u \to v \in E$, vertex $u$ appears strictly before $v$ in $\pi$. Topological sorting is the foundation of dependency scheduling, cycle checking, and dynamic programming on Directed Acyclic Graphs (DAGs).

---

## Algorithm Choice Guide

| Variant | Core Structure | Time Complexity | Cycle Detection | Best Used When |
|---|---|---|---|---|
| **Kahn's Algorithm (FIFO Queue)** | `deque` + `indeg[]` | $O(V + E)$ | Built-in (`len(order) < V`) | Default choice; iterative, zero recursion risk, directly feeds DAG DP |
| **Kahn's Algorithm (Min-Heap)** | `heapq` + `indeg[]` | $O((V + E) \log V)$ | Built-in (`len(order) < V`) | Problem asks for the **lexicographically smallest** (or largest) valid order |
| **DFS Reverse Postorder** | DFS stack + 3-color states | $O(V + E)$ | Requires explicit 3-state back-edge check | Already running DFS (e.g., Kosaraju's first pass or tree/DAG recursion) |

---

## Formal Proofs and Structural Properties

### 1. Existence Theorem (DAG $\iff$ Topological Order)

**Theorem.** A finite directed graph $G = (V, E)$ admits a topological ordering if and only if $G$ is a Directed Acyclic Graph (DAG).

**Proof.**
- ($\Rightarrow$) Suppose $\pi$ is a topological ordering and $G$ contains a directed cycle $u_1 \to u_2 \to \dots \to u_k \to u_1$. Letting $\text{pos}(x)$ be the index of $x$ in $\pi$, every edge requires $\text{pos}(u_1) < \text{pos}(u_2) < \dots < \text{pos}(u_k) < \text{pos}(u_1)$, a contradiction.
- ($\Leftarrow$) We first prove every non-empty finite DAG has at least one **source** (a vertex with in-degree $0$). Start at any vertex $w_0$; if its in-degree is nonzero, follow an incoming edge backwards to $w_1$, then $w_2$, and so on. Because $G$ has no cycle, no vertex can repeat; because $V$ is finite, this backward walk must terminate at a vertex with in-degree $0$. By induction on $|V|$, place this source first in $\pi$, delete it and its outgoing edges (leaving a smaller DAG), and append the topological order of the remaining graph. $\square$

### 2. Correctness of Kahn's Algorithm and Cycle Detection

Kahn's algorithm implements the inductive proof directly:
1. Compute `indeg[v]` for all $v \in V$, and push every vertex with `indeg[v] == 0` into a queue.
2. Repeatedly pop a vertex $u$, append it to `order`, and for every outgoing edge $u \to v$, decrement `indeg[v]`. When `indeg[v]` reaches $0$, push $v$.

**Cycle Detection Proof:** A vertex $v$ can only enter the queue after *all* of its incoming predecessors have been placed in `order`. If $G$ contains a directed cycle $C$, no vertex on $C$ can ever be the first vertex of $C$ to reach in-degree $0$, because its predecessor on $C$ is still unremoved. Hence every vertex on $C$ (and every vertex reachable from $C$) remains outside `order`, giving $|\text{order}| < V$. Conversely, if $G$ is a DAG, the remaining subgraph is always a DAG and therefore always contains a zero-in-degree vertex until $|\text{order}| = V$.

### 3. Lexicographically Smallest Topological Order (Min-Heap Proof)

Suppose we replace Kahn's FIFO queue with a min-heap (`heapq`). At each step $i$, let $A_i$ be the set of unplaced vertices whose prerequisites have all been placed in positions $1 \dots i - 1$.

**Greedy Exchange Proof:** Any valid topological ordering agreeing with our prefix $(v_1, \dots, v_{i-1})$ *must* choose its $i$-th vertex from $A_i$ (otherwise some prerequisite of $v_i$ would appear after $v_i$). Choosing $x = \min(A_i)$ is always valid because its in-degree in the remaining DAG is $0$, and since the remaining graph is still a DAG, a valid completion always exists. No valid ordering can place a smaller vertex at position $i$, so choosing $\min(A_i)$ at every step yields the unique lexicographically smallest topological ordering.

> **Why DFS Postorder Fails Here:** Standard DFS produces a valid topological ordering when reversed, but exploring smaller neighbors first does *not* guarantee the lexicographically smallest global ordering (it minimizes the *reverse* of a different tie-breaker). Always use min-heap Kahn for lexicographical constraints.

### 4. Dynamic Programming on DAGs

Because every edge $u \to v$ goes strictly forward in topological order $\pi$, processing vertices in the order $u = \pi[0], \pi[1], \dots, \pi[V-1]$ guarantees that when we reach $u$, **all incoming transitions into $u$ have already been computed**. This yields linear $O(V + E)$ solutions to two classic problems:

1. **Longest Path in a DAG:** Let `dp[u]` be the length (or maximum total edge weight) of the longest path ending at $u$ (or starting from a fixed source $s$, initialized with `dp[s] = 0` and `-INF` elsewhere). Relax along every edge $(u, v, w)$ in topological order:
   $$\text{dp}[v] = \max(\text{dp}[v], \text{dp}[u] + w)$$
   Unlike general graphs (where Longest Path is NP-hard), DAGs allow exact linear-time computation even with negative edge weights.
2. **Number of Paths from $s$ to $t$:** Initialize `ways[s] = 1` and `ways[x] = 0` for $x \ne s$. Process $u$ in topological order and for each $u \to v$:
   $$\text{ways}[v] = (\text{ways}[v] + \text{ways}[u]) \bmod M$$

---

## Worked Step-by-Step Dry Run

Consider a 6-vertex DAG (`0..5`) with edges:
`0 -> 2`, `0 -> 3`, `1 -> 3`, `1 -> 4`, `2 -> 5`, `3 -> 5`, `4 -> 5`.

Initial in-degrees: `indeg = [0, 0, 1, 2, 1, 3]`.
Goal: find the **lexicographically smallest** topological order and count paths from `0` to `5`.

1. **Initialize min-heap** with zero-in-degree nodes: `heap = [0, 1]`.
2. **Pop `0`:** `order = [0]`.
   - `0 -> 2`: `indeg[2]` becomes `0` -> push `2`.
   - `0 -> 3`: `indeg[3]` becomes `1`.
   - `heap = [1, 2]`.
3. **Pop `1`:** `order = [0, 1]`.
   - `1 -> 3`: `indeg[3]` becomes `0` -> push `3`.
   - `1 -> 4`: `indeg[4]` becomes `0` -> push `4`.
   - `heap = [2, 3, 4]`.
4. **Pop `2`:** `order = [0, 1, 2]`. `2 -> 5`: `indeg[5]` becomes `2`.
5. **Pop `3`:** `order = [0, 1, 2, 3]`. `3 -> 5`: `indeg[5]` becomes `1`.
6. **Pop `4`:** `order = [0, 1, 2, 3, 4]`. `4 -> 5`: `indeg[5]` becomes `0` -> push `5`.
7. **Pop `5`:** `order = [0, 1, 2, 3, 4, 5]`.

Now run path-counting DP from `s = 0` (`ways = [1, 0, 0, 0, 0, 0]`):
- `u = 0`: `ways[2] += 1` (`1`), `ways[3] += 1` (`1`).
- `u = 1`: `ways[1] = 0`, no change.
- `u = 2`: `ways[5] += 1` (`1`).
- `u = 3`: `ways[5] += 1` (`2`).
- `u = 4`: `ways[4] = 0`, no change.
- `u = 5`: finished. Total paths from `0` to `5`: `ways[5] = 2` (`0->2->5` and `0->3->5`).

---

## Python Implementation

This implementation provides Kahn's topological sort (both $O(V + E)$ FIFO and $O((V + E) \log V)$ lexicographical min-heap) plus DAG longest path and path counting.

```python
import heapq
import sys
from collections import deque

MOD = 10**9 + 7


def kahn_toposort(n, adj, lex_smallest=False):
    indeg = [0] * n
    for u in range(n):
        for v in adj[u]:
            indeg[v] += 1

    if lex_smallest:
        ready = [u for u in range(n) if indeg[u] == 0]
        heapq.heapify(ready)
        order = []
        while ready:
            u = heapq.heappop(ready)
            order.append(u)
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    heapq.heappush(ready, v)
    else:
        ready = deque(u for u in range(n) if indeg[u] == 0)
        order = []
        while ready:
            u = ready.popleft()
            order.append(u)
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    ready.append(v)

    if len(order) != n:
        return None  # Directed cycle detected
    return order


def dag_longest_path_and_ways(n, adj, order, source, target):
    """Returns (longest_edges_from_source, ways_mod) to target."""
    neg_inf = -(10**18)
    dp = [neg_inf] * n
    ways = [0] * n
    dp[source] = 0
    ways[source] = 1

    for u in order:
        if dp[u] == neg_inf:
            continue
        for v in adj[u]:
            if dp[u] + 1 > dp[v]:
                dp[v] = dp[u] + 1
            ways[v] = (ways[v] + ways[u]) % MOD

    return dp[target], ways[target]


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    adj = [[] for _ in range(n)]
    pos = 2
    for _ in range(m):
        u, v = data[pos] - 1, data[pos + 1] - 1
        pos += 2
        adj[u].append(v)

    order = kahn_toposort(n, adj, lex_smallest=True)
    if order is None:
        sys.stdout.write("IMPOSSIBLE\n")
        return

    sys.stdout.write(" ".join(str(x + 1) for x in order) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Forgetting to check `len(order) != n` | Silently outputs a truncated prefix when a directed cycle exists | Always verify `len(order) == n` before trusting the ordering or running DAG DP |
| Assuming a DAG has a unique topological order | Fails whenever two vertices have in-degree 0 simultaneously | A topological order is unique **if and only if** the queue never holds $> 1$ element (equivalently, every consecutive pair in `order` has an edge) |
| Propagating from unreachable vertices in DAG Longest Path | Adding edge weight to `-INF` can corrupt valid states or allow paths not starting at `source` | Skip `if dp[u] == neg_inf: continue` before relaxing outgoing edges |
| Using DFS postorder when lexicographically smallest order is required | DFS does not choose the global minimum available vertex at every step | Use min-heap Kahn (`heapq`) for lexicographical order |
| Forgetting isolated vertices | Vertices with `indeg == 0` and `outdeg == 0` are omitted if you only iterate over edge endpoints | Initialize `ready` by scanning all `0 <= u < n` |

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Kahn's Topological Sort (FIFO) | $O(V + E)$ | $O(V)$ |
| Lexicographical Kahn's Sort (Min-Heap) | $O((V + E) \log V)$ | $O(V)$ |
| DFS Reverse Postorder | $O(V + E)$ | $O(V)$ |
| DAG DP (Longest Path / Path Count) | $O(V + E)$ | $O(V)$ |
