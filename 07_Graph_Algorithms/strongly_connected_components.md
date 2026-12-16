# Strongly Connected Components and 2-SAT

In a directed graph $G = (V, E)$, two vertices $u$ and $v$ are **strongly connected** if there is a directed path $u \leadsto v$ and a directed path $v \leadsto u$. Strong connectivity is an equivalence relation whose equivalence classes are the **Strongly Connected Components (SCCs)**. Contracting every SCC to a single vertex converts *any* directed graph into a DAG — enabling topological DP, reachability analysis, and **2-SAT**.

---

## Algorithm Choice Guide: Kosaraju vs Tarjan

| Criterion | Kosaraju (2-Pass DFS) | Tarjan (1-Pass DFS) |
|---|---|---|
| **Time Complexity** | $O(V + E)$ | $O(V + E)$ |
| **Extra Graph Needed** | Requires building transposed graph $G^T$ | Works directly on $G$ (no $G^T$) |
| **Auxiliary State** | `visited[]` + postorder `order[]` | `tin[]`, `low[]`, active `stack`, `on_stack[]` |
| **Component ID Order** | **Topological order** ($C_u \to C_v \implies \text{comp}[u] < \text{comp}[v]$) | **Reverse topological order** ($C_u \to C_v \implies \text{comp}[u] > \text{comp}[v]$) |
| **Best Used When** | You want the simplest iterative code and direct topological component IDs | Memory is tight (avoiding $G^T$) or you want lowest constant factor in 1 pass |

---

## Formal Proofs and Structural Properties

### 1. The Condensation DAG

Contract each SCC $C_i$ into a single super-node and add a directed edge $C_i \to C_j$ ($i \ne j$) whenever some $u \in C_i$ and $v \in C_j$ satisfy $(u, v) \in E$.

**Theorem.** The condensation graph $G^{\text{SCC}}$ is always a DAG.

**Proof.** If $G^{\text{SCC}}$ contained a directed cycle $C_1 \to C_2 \to \dots \to C_k \to C_1$ ($k \ge 2$), then every vertex in $C_1 \cup \dots \cup C_k$ could reach every other vertex in the union, contradicting the maximality of each SCC. $\square$

### 2. Kosaraju's 2-Pass Proof

Kosaraju runs:
- **Pass 1:** Full DFS on $G$, appending each vertex $u$ to `order` when its DFS finishes (`tout[u]`).
- **Pass 2:** Iterate `u` through `reversed(order)` (decreasing finish time) and run DFS on the transposed graph $G^T$ (all edges reversed). Each DFS tree in Pass 2 is one exact SCC.

**Proof.** Let $f(C) = \max_{x \in C} \text{tout}[x]$ be the latest finish time of any vertex in SCC $C$.
- **Claim:** For every edge $C_1 \to C_2$ in $G^{\text{SCC}}$ ($C_1 \ne C_2$), we have $f(C_1) > f(C_2)$.
  - *Case 1:* Pass 1 discovers some vertex of $C_1$ before any vertex of $C_2$. Because $C_1$ can reach all of $C_2$ and $C_2$ cannot return to $C_1$, that first vertex of $C_1$ cannot finish until all of $C_2$ has been explored and finished. Hence $f(C_1) > f(C_2)$.
  - *Case 2:* Pass 1 discovers $C_2$ first. Since no path leads from $C_2$ to $C_1$, every vertex of $C_2$ finishes before any vertex of $C_1$ is even visited. Again $f(C_1) > f(C_2)$.
- **Consequence:** The vertex $u$ with the globally largest finish time belongs to a **source SCC** of $G$ (no incoming edges in $G^{\text{SCC}}$), which is a **sink SCC** of $G^T$ (no outgoing edges in $(G^T)^{\text{SCC}}$)! Therefore, DFS from $u$ in $G^T$ cannot escape $u$'s SCC and discovers it completely. Deleting it and repeating in decreasing finish-time order peels off every SCC cleanly in **topological order** of $G^{\text{SCC}}$. $\square$

### 3. Tarjan's Single-Pass Stack Invariant

Tarjan performs one DFS, pushing each discovered vertex onto a stack `st` and marking `on_stack[u] = True`:
- Tree edge $u \to v$ (`tin[v] == -1`): recurse on $v$, then `low[u] = min(low[u], low[v])`.
- Non-tree edge $u \to v$ with **`on_stack[v] == True`**: `low[u] = min(low[u], tin[v])`.
- Non-tree edge $u \to v$ with `on_stack[v] == False`: **ignore!** (Cross edge into an already-completed SCC.)

**Invariant:** A vertex $u$ is the **root** (first-visited vertex) of its SCC if and only if `low[u] == tin[u]` when DFS finishes $u$. At that exact moment, all vertices belonging to $u$'s SCC sit contiguously at the top of `st` down to $u$. Popping until $u$ extracts the entire SCC and sets `on_stack[w] = False`. Because child SCCs finish before parent SCCs, Tarjan assigns component IDs in **reverse topological order**.

### 4. 2-SAT Reduction via SCC

In **2-SAT**, we have $n$ Boolean variables $x_0, \dots, x_{n-1}$ and $m$ clauses of the form $(a \lor b)$, where $a, b$ are literals ($x_i$ or $\neg x_i$).

1. **Implication Graph:** Create $2n$ vertices: `2*i` represents $x_i$ (True) and `2*i + 1` represents $\neg x_i$ (False), so negating any literal is `lit ^ 1`. Every clause $(a \lor b)$ is logically equivalent to two directed implications:
   $$(a \lor b) \iff (\neg a \to b) \land (\neg b \to a)$$
   Useful encodings:
   - Force $a = \text{True}$: add $(\neg a \to a)$ (i.e., clause $a \lor a$).
   - $a = b$: add $(a \to b)$, $(b \to a)$, $(\neg a \to \neg b)$, $(\neg b \to \neg a)$.
   - $a \ne b$ (XOR): add $(a \lor b)$ and $(\neg a \lor \neg b)$.
2. **Satisfiability Criterion:** Run SCC on the implication graph. The formula is satisfiable **if and only if** no variable shares an SCC with its negation (`comp[2*i] != comp[2*i + 1]` for all $i$).
3. **Constructing a Valid Assignment:** In a valid assignment, we can never have a path $\text{True} \leadsto \text{False}$. Because the implication graph is skew-symmetric ($u \to v \iff \neg v \to \neg u$), picking whichever literal of $\{x_i, \neg x_i\}$ appears **later in topological order** guarantees no edge goes from a chosen `True` literal to a chosen `False` literal:
   - With **Kosaraju** (topological IDs): `val[i] = (comp[2*i] > comp[2*i + 1])`.
   - With **Tarjan** (reverse topological IDs): `val[i] = (comp[2*i] < comp[2*i + 1])`.

---

## Worked Step-by-Step Dry Run: 2-SAT via Kosaraju

Solve $(x_0 \lor x_1) \land (\neg x_0 \lor x_1) \land (\neg x_1 \lor x_2)$ ($n = 3$ variables, 6 literal nodes `0..5`: `0=x0, 1=!x0, 2=x1, 3=!x1, 4=x2, 5=!x2`):
- Clause $(x_0 \lor x_1)$: `1 -> 2`, `3 -> 0`.
- Clause $(\neg x_0 \lor x_1)$: `0 -> 2`, `3 -> 1`.
- Clause $(\neg x_1 \lor x_2)$: `2 -> 4`, `5 -> 3`.

Notice the chain of implications: `5 (!x2) -> 3 (!x1) -> {0 (x0), 1 (!x0)} -> 2 (x1) -> 4 (x2)`.
1. Every literal is in its own SCC (6 SCCs), so no `2*i` shares an SCC with `2*i + 1` -> **Satisfiable!**
2. Kosaraju assigns topological SCC IDs increasing along directed edges, e.g.:
   `comp[5]=0`, `comp[3]=1`, `comp[0]=2`, `comp[1]=3`, `comp[2]=4`, `comp[4]=5`.
3. Evaluate `val[i] = (comp[2*i] > comp[2*i + 1])`:
   - `x0`: `comp[0]=2 > comp[1]=3` -> `False`
   - `x1`: `comp[2]=4 > comp[3]=1` -> `True`
   - `x2`: `comp[4]=5 > comp[5]=0` -> `True`
4. Verify all clauses with `(F, T, T)`: $(F \lor T) = T$, $(T \lor T) = T$, $(F \lor T) = T$. Valid!

---

## Python Implementation

Below is an iterative Kosaraju SCC implementation (safe for $V = 2 \times 10^5$ in Python) paired with a complete 2-SAT solver.

```python
import sys


def kosaraju_scc(n, adj):
    """
    Iterative Kosaraju's algorithm.
    Returns (num_comps, comp) where comp[u] is in topological order of the condensation DAG:
    if u -> v and comp[u] != comp[v], then comp[u] < comp[v].
    """
    radj = [[] for _ in range(n)]
    for u in range(n):
        for v in adj[u]:
            radj[v].append(u)

    visited = [False] * n
    order = []
    for root in range(n):
        if visited[root]:
            continue
        stack = [(root, 0)]
        visited[root] = True
        while stack:
            u, idx = stack[-1]
            if idx < len(adj[u]):
                stack[-1] = (u, idx + 1)
                v = adj[u][idx]
                if not visited[v]:
                    visited[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)

    comp = [-1] * n
    num_comps = 0
    for root in reversed(order):
        if comp[root] != -1:
            continue
        stack = [root]
        comp[root] = num_comps
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = num_comps
                    stack.append(v)
        num_comps += 1

    return num_comps, comp


class TwoSAT:
    def __init__(self, n):
        self.n = n
        self.adj = [[] for _ in range(2 * n)]

    def _lit(self, var, is_true):
        return 2 * var if is_true else 2 * var + 1

    def add_or(self, x, x_true, y, y_true):
        """Adds clause (x == x_true) OR (y == y_true)."""
        a = self._lit(x, x_true)
        b = self._lit(y, y_true)
        self.adj[a ^ 1].append(b)
        self.adj[b ^ 1].append(a)

    def solve(self):
        _, comp = kosaraju_scc(2 * self.n, self.adj)
        ans = [False] * self.n
        for i in range(self.n):
            if comp[2 * i] == comp[2 * i + 1]:
                return None  # Unsatisfiable
            # Kosaraju outputs topological order: pick literal with LARGER comp ID
            ans[i] = comp[2 * i] > comp[2 * i + 1]
        return ans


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

    k, comp = kosaraju_scc(n, adj)
    sys.stdout.write(f"{k}\n" + " ".join(str(c + 1) for c in comp) + "\n")


if __name__ == "__main__":
    solve()
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Forgetting `if on_stack[v]` in Tarjan's algorithm | Cross edges into already-finished SCCs lower `low[u]`, merging unrelated SCCs together | Only update `low[u] = min(low[u], tin[v])` when `on_stack[v]` is `True` |
| Flipping `<` and `>` in 2-SAT assignment | Kosaraju produces **topological** IDs while Tarjan produces **reverse topological** IDs | Always pick the literal **later in topological order**: `>` for Kosaraju, `<` for Tarjan |
| Adding duplicate edges to the condensation DAG | Breaks path-counting DP on the condensation DAG | Deduplicate `(comp[u], comp[v])` pairs (e.g., sort + unique) when building $G^{\text{SCC}}$ |
| Forgetting self-loops when condensing | Creates `comp[u] -> comp[u]` edges in the condensation DAG | Skip edges with `comp[u] == comp[v]` |
| Confusing SCCs with undirected connected components | Running plain DFS/BFS on a directed graph ignores edge orientation | Always use Kosaraju or Tarjan for directed strong connectivity |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Kosaraju's Algorithm | $O(V + E)$ | $O(V + E)$ (stores $G$ and $G^T$) |
| Tarjan's Algorithm | $O(V + E)$ | $O(V + E)$ (single graph + stack) |
| 2-SAT ($n$ vars, $m$ clauses) | $O(n + m)$ | $O(n + m)$ |
