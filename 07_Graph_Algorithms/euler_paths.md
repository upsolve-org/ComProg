# Euler Paths, Euler Circuits, and Hierholzer's Algorithm

An **Euler path** (or trail) visits every **edge** of a graph exactly once. An **Euler circuit** (or tour) is an Euler path that starts and ends at the same vertex. Unlike the NP-hard Hamiltonian path problem (visiting every *vertex* once), Euler paths and circuits have exact degree-parity characterizations and can be constructed in linear $O(V + E)$ time via **Hierholzer's algorithm**.

---

## Existence Criteria and Algorithm Choice Guide

| Graph Type | Goal | Degree Condition | Connectivity Condition | Start Vertex |
|---|---|---|---|---|
| **Undirected** | Euler Circuit | Every vertex has **even** degree | All vertices with $\deg(v) > 0$ lie in one component | Any vertex with $\deg(v) > 0$ (or fixed start if required) |
| **Undirected** | Euler Path | Exactly **0** or **2** vertices have odd degree | All vertices with $\deg(v) > 0$ lie in one component | Either odd-degree vertex (if 2); else any vertex with $\deg(v) > 0$ |
| **Directed** | Euler Circuit | $\text{in}(v) = \text{out}(v)$ for every $v$ | All vertices with $\text{in}(v) + \text{out}(v) > 0$ lie in one strongly connected component | Any vertex with $\text{out}(v) > 0$ |
| **Directed** | Euler Path | Every $v$ has $\text{in}(v) = \text{out}(v)$, OR one $s$ has $\text{out}(s) - \text{in}(s) = 1$ and one $t$ has $\text{in}(t) - \text{out}(t) = 1$ | All edges reachable along the walk (verified by `len(path) == m + 1`) | The unique vertex $s$ with $\text{out}(s) - \text{in}(s) = 1$ (if it exists); else any vertex with $\text{out}(v) > 0$ |

> **Why Hierholzer Beats Fleury:** Fleury's algorithm avoids bridges at each step and costs $O(E^2)$. **Hierholzer's algorithm** never tests for bridges and runs in strict $O(V + E)$ time using a current-edge pointer `ptr[u]`.

---

## Formal Proofs and Structural Properties

### 1. Why Degree Conditions Are Necessary and Sufficient

**Necessity:** Every time a walk enters an intermediate vertex $v$ and leaves it, it consumes $2$ incident edges in an undirected graph (or $1$ incoming + $1$ outgoing edge in a directed graph). Only the start vertex $s$ (if $s \ne t$) has one extra departure, and only the end vertex $t$ has one extra arrival. Therefore the degree parity / balance conditions are strictly necessary.

**Why Connectivity of Non-Isolated Vertices Matters:** Consider two disjoint triangles (`0-1-2-0` and `3-4-5-3`). Every vertex has even degree $2$, yet no single walk can cover both triangles! Conversely, **isolated vertices** ($\deg(v) = 0$) carry no edges and do **not** prevent an Euler path from existing. Both conditions are captured cleanly after running Hierholzer from a valid start vertex: **an Euler walk exists if and only if the degree checks pass AND the constructed walk contains all $E$ edges (`len(path) == E + 1`)**.

### 2. Hierholzer's Algorithm and Cycle Splicing Proof

Hierholzer maintains a walk stack `st = [start]` and an output list `circuit = []`:
1. Look at the top vertex `u = st[-1]`.
2. Advance `ptr[u]` past any already-used edges (for undirected graphs, check `used[edge_id]`).
3. If an unused outgoing edge `(u -> v)` exists: mark it used, advance `ptr[u]`, and push `v` onto `st`.
4. Otherwise (`ptr[u] == len(adj[u])`): `u` is stuck — pop `u` from `st` and append `u` to `circuit`.
5. Reverse `circuit` at the end.

**Proof of Correctness:**
- Starting at $s$, whenever we enter any vertex $v \ne t$, parity/balance guarantees an unused outgoing edge still exists, so the initial forward walk can **only** get stuck at the required terminal vertex $t$ (or $s$ for a circuit).
- Once stuck at $t$, every remaining unused edge forms a subgraph where *every* vertex has even degree (undirected) or $\text{in} = \text{out}$ (directed).
- As we backtrack along `st` appending finished vertices to `circuit`, the first vertex $u$ that still has an unused edge must begin an unused **closed sub-circuit** that returns to $u$. Walking that sub-circuit before popping $u$ appends the sub-circuit to `circuit` right before $u$ — which, after reversing `circuit`, splices the sub-circuit seamlessly into the main walk at $u$!
- By induction on the number of edges, every edge reachable from `start` is traversed exactly once.

### 3. Why the Current-Edge Pointer `ptr[u]` Is Mandatory

Suppose $G$ is a "flower" graph: vertex $0$ is attached to $E/2$ separate 2-edge loops (`0 - i - 0`). Vertex $0$ has degree $E$ and is revisited $E/2$ times during backtracking.
- If each visit scans `adj[0]` from index `0` looking for an unused edge, total work is $\sum_{k=1}^{E/2} k = \Theta(E^2)$ -> **TLE!**
- With `ptr[u]` (only ever incrementing from `0` to `len(adj[u])`), each adjacency-list entry is inspected **at most once** across the entire algorithm, guaranteeing strict $O(V + E)$ time!

### 4. Classic Application: De Bruijn Sequences

To construct a shortest cyclic string over an alphabet of size $\Sigma$ containing every length-$k$ substring once (length $\Sigma^k$), build a directed graph whose vertices are all $\Sigma^{k-1}$ strings of length $k - 1$. For each vertex $s$ and character $c \in \Sigma$, add a directed edge $s \to \text{suffix}_{k-2}(s) + c$ labeled $c$. Every vertex has $\text{in} = \text{out} = \Sigma$, and the graph is strongly connected, so a directed Euler circuit via Hierholzer outputs a valid De Bruijn sequence in $O(\Sigma^k)$ time!

---

## Worked Step-by-Step Dry Run (Directed Euler Path)

Consider 4 vertices (`0..3`) with 5 directed edges:
`0 -> 1`, `1 -> 2`, `2 -> 1`, `1 -> 3`, `3 -> 2`? Wait — let's check degrees for:
`0 -> 1`, `1 -> 2`, `2 -> 0`, `0 -> 3`, `3 -> 2`, `2 -> 3`? Let's pick a clean Euler path with a spliced cycle:
Edges (5 directed edges): `0 -> 1`, `1 -> 2`, `2 -> 1`, `1 -> 3`, `3 -> 0`? Let's verify:
- `0`: out=1, in=1
- `1`: out=2 (`2`, `3`), in=2 (`0`, `2`)
- `2`: out=1 (`1`), in=1 (`1`)
- `3`: out=1 (`0`), in=1 (`1`)
That is an Euler **circuit** (all `in == out`). Let's see how Hierholzer splices `1 -> 2 -> 1` even if `1` takes `1 -> 3` first!

Adjacency lists: `adj[0] = [1]`, `adj[1] = [3, 2]`, `adj[2] = [1]`, `adj[3] = [0]`. Start `st = [0]`, `ptr = [0, 0, 0, 0]`, `circuit = []`:
1. `0` takes `0 -> 1` (`ptr[0]=1`): `st = [0, 1]`.
2. `1` takes `1 -> 3` (`ptr[1]=1`): `st = [0, 1, 3]`.
3. `3` takes `3 -> 0` (`ptr[3]=1`): `st = [0, 1, 3, 0]`.
4. `0` has `ptr[0] == 1` (stuck!) -> pop `0`, `circuit = [0]`, `st = [0, 1, 3]`.
5. `3` has `ptr[3] == 1` (stuck!) -> pop `3`, `circuit = [0, 3]`, `st = [0, 1]`.
6. `1` still has `ptr[1] = 1 < 2` -> takes `1 -> 2` (`ptr[1]=2`): `st = [0, 1, 2]`.
7. `2` takes `2 -> 1` (`ptr[2]=1`): `st = [0, 1, 2, 1]`.
8. `1` is now stuck -> pop `1`, `circuit = [0, 3, 1]`.
9. `2` stuck -> pop `2`, `circuit = [0, 3, 1, 2]`.
10. `1` stuck -> pop `1`, `circuit = [0, 3, 1, 2, 1]`.
11. `0` stuck -> pop `0`, `circuit = [0, 3, 1, 2, 1, 0]`.

Reverse `circuit`: **`0 -> 1 -> 2 -> 1 -> 3 -> 0`**! Every one of the 5 edges is traversed exactly once (`len == 6 == m + 1`).

---

## Python Implementation

Below are linear-time iterative Hierholzer implementations for both **undirected** graphs (handling parallel edges and self-loops via `used[eid]`) and **directed** graphs.

```python
import sys


def euler_undirected(n, edges, require_circuit=False, fixed_start=None):
    """
    edges: list of (u, v) undirected edges (0-indexed).
    Returns vertex sequence of length len(edges) + 1, or None if impossible.
    """
    m = len(edges)
    adj = [[] for _ in range(n)]
    deg = [0] * n
    for eid, (u, v) in enumerate(edges):
        adj[u].append((v, eid))
        adj[v].append((u, eid))
        deg[u] += 1
        deg[v] += 1

    odd = [u for u in range(n) if deg[u] & 1]
    if require_circuit:
        if odd:
            return None
    else:
        if len(odd) not in (0, 2):
            return None

    if m == 0:
        return [0 if fixed_start is None else fixed_start]

    if fixed_start is not None:
        if odd and fixed_start not in odd:
            return None
        start = fixed_start
    elif odd:
        start = odd[0]
    else:
        start = next(u for u in range(n) if deg[u] > 0)

    ptr = [0] * n
    used = [False] * m
    st = [start]
    path = []

    while st:
        u = st[-1]
        while ptr[u] < len(adj[u]) and used[adj[u][ptr[u]][1]]:
            ptr[u] += 1
        if ptr[u] < len(adj[u]):
            v, eid = adj[u][ptr[u]]
            ptr[u] += 1
            used[eid] = True
            st.append(v)
        else:
            path.append(st.pop())

    if len(path) != m + 1:
        return None  # Edges lie in multiple connected components
    path.reverse()
    return path


def euler_directed(n, edges, require_circuit=False):
    """
    edges: list of (u, v) directed edges (0-indexed).
    Returns vertex sequence of length len(edges) + 1, or None if impossible.
    """
    m = len(edges)
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    outdeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        outdeg[u] += 1
        indeg[v] += 1

    start_nodes = []
    end_nodes = []
    for u in range(n):
        diff = outdeg[u] - indeg[u]
        if diff == 1:
            start_nodes.append(u)
        elif diff == -1:
            end_nodes.append(u)
        elif diff != 0:
            return None

    if require_circuit:
        if start_nodes or end_nodes:
            return None
    else:
        if not ((len(start_nodes) == 0 and len(end_nodes) == 0) or
                (len(start_nodes) == 1 and len(end_nodes) == 1)):
            return None

    if m == 0:
        return [0]

    start = start_nodes[0] if start_nodes else next(u for u in range(n) if outdeg[u] > 0)

    ptr = [0] * n
    st = [start]
    path = []
    while st:
        u = st[-1]
        if ptr[u] < len(adj[u]):
            v = adj[u][ptr[u]]
            ptr[u] += 1
            st.append(v)
        else:
            path.append(st.pop())

    if len(path) != m + 1:
        return None
    path.reverse()
    return path


def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for _ in range(m):
        edges.append((data[pos] - 1, data[pos + 1] - 1))
        pos += 2

    path = euler_undirected(n, edges, require_circuit=True, fixed_start=0)
    if path is None:
        sys.stdout.write("IMPOSSIBLE\n")
    else:
        sys.stdout.write(" ".join(str(x + 1) for x in path) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Scanning `adj[u]` from index `0` instead of advancing `ptr[u]` | Re-scans dead edges on every backtrack, causing $O(E^2)$ TLE on high-degree vertices | Maintain `ptr[u]` (or pop from the end of `adj[u]`) so every entry is touched once |
| Forgetting to check `len(path) == m + 1` | Disconnected graphs with valid degrees (e.g., two disjoint triangles) return a partial tour | Always verify `len(path) == m + 1` after Hierholzer finishes |
| Rejecting graphs with isolated vertices ($\deg(v) = 0$) | Isolated vertices have no edges to traverse and are allowed in Euler paths/circuits | Check connectivity only on edges (automatically handled by `len(path) == m + 1`) |
| Deleting reverse undirected edges with `adj[v].remove(u)` | Linear search inside a list costs $O(E^2)$ and breaks parallel edges | Assign each undirected edge an ID `0..m-1` and track `used[eid]` in $O(1)$ |
| Forgetting to reverse `path` | Directed Euler paths come out backwards (from sink to source) | Always reverse the postorder list before printing |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Hierholzer (Undirected, with `ptr[]` + `used[]`) | $O(V + E)$ | $O(V + E)$ |
| Hierholzer (Directed, with `ptr[]`) | $O(V + E)$ | $O(V + E)$ |
| Fleury's Algorithm (for comparison — do not use) | $O(E^2)$ | $O(V + E)$ |
