# Strongly Connected Components and 2-SAT

In a directed graph $G = (V, E)$, vertices $u$ and $v$ are **strongly connected** if $u \leadsto v$ and $v \leadsto u$. Strong connectivity partitions $V$ into maximal **Strongly Connected Components (SCCs)**. Contracting each SCC into a single vertex turns *any* directed graph into a DAG — unlocking DAG DP, reachability queries, and **2-SAT**.

---

## Algorithm Choice Guide: Kosaraju vs Tarjan

| Criterion | Kosaraju (2-Pass DFS) | Tarjan (1-Pass DFS) |
|---|---|---|
| **Time Complexity** | $O(V + E)$ | $O(V + E)$ |
| **Extra Graph Needed** | Builds transposed graph $G^T$ | Works directly on $G$ |
| **Auxiliary State** | `vis[]` + finish `order[]` | `tin[]`, `low[]`, `st`, `onStack[]` |
| **Component ID Order** | **Topological order** ($C_u \to C_v \implies \text{comp}[u] < \text{comp}[v]$) | **Reverse topological order** ($C_u \to C_v \implies \text{comp}[u] > \text{comp}[v]$) |
| **Best Used When** | You want dead-simple code with topological IDs ready for DP | You want lowest memory and single-pass speed (standard in C++ templates) |

---

## Formal Proofs and Structural Properties

### 1. The Condensation DAG

Contract each SCC $C_i$ into a super-node and keep directed edge $C_i \to C_j$ ($i \ne j$) whenever some $(u, v) \in E$ has $u \in C_i, v \in C_j$.

**Theorem.** The condensation graph $G^{\text{SCC}}$ is always a DAG.

**Proof.** A directed cycle $C_1 \to C_2 \to \dots \to C_k \to C_1$ ($k \ge 2$) would make all vertices in $C_1 \cup \dots \cup C_k$ mutually reachable, contradicting maximality of each SCC. $\square$

### 2. Kosaraju's 2-Pass Proof

- **Pass 1:** Run full DFS on $G$, recording vertices in order of finish time `tout[u]`.
- **Pass 2:** Scan vertices in **decreasing finish time** and run DFS on $G^T$ (all edges reversed).

**Proof.** Let $f(C) = \max_{x \in C} \text{tout}[x]$. For any edge $C_1 \to C_2$ in $G^{\text{SCC}}$ ($C_1 \ne C_2$), we claim $f(C_1) > f(C_2)$:
- If $C_1$ is entered first in Pass 1, DFS visits all of $C_2$ before finishing the entry vertex of $C_1$, so $f(C_1) > f(C_2)$.
- If $C_2$ is entered first, no path leads back to $C_1$, so all of $C_2$ finishes before $C_1$ is entered, giving $f(C_1) > f(C_2)$.

Hence the vertex with maximum finish time belongs to a **source SCC** of $G$, which is a **sink SCC** of $G^T$. Running DFS from it in $G^T$ cannot leave its SCC. Repeating in decreasing finish-time order extracts all SCCs in **topological order** of $G^{\text{SCC}}$. $\square$

### 3. Tarjan's Single-Pass Stack Invariant

Tarjan performs one DFS, pushing each discovered vertex onto `st` and setting `onStack[u] = true`:
- Tree edge $u \to v$ (`tin[v] == -1`): recurse on $v$, then `low[u] = min(low[u], low[v])`.
- Non-tree edge $u \to v$ with **`onStack[v] == true`**: `low[u] = min(low[u], tin[v])`.
- Non-tree edge $u \to v$ with `onStack[v] == false`: **ignore** (cross edge into an already-popped SCC).

**Invariant:** `low[u] == tin[u]` holds upon exiting $u$ **if and only if** $u$ is the entry root of its SCC. Every member of $u$'s SCC now sits contiguously on top of `st` down to $u$. Popping until $u$ labels the entire SCC and clears `onStack`. Because downstream SCCs are popped before upstream SCCs, Tarjan numbers SCCs in **reverse topological order**.

### 4. 2-SAT Reduction via SCC

Given $n$ Boolean variables $x_0, \dots, x_{n-1}$ and $m$ disjunctions $(a \lor b)$:
1. **Implication Graph:** Create $2n$ vertices: `2*i` for $x_i$ and `2*i + 1` for $\neg x_i$ (negation is `lit ^ 1`). Encode every clause using:
   $$(a \lor b) \iff (\neg a \to b) \land (\neg b \to a)$$
   Common constraints:
   - Force $a$ true: add $(\neg a \to a)$.
   - $a = b$: add $(a \to b)$, $(b \to a)$, $(\neg a \to \neg b)$, $(\neg b \to \neg a)$.
   - $a \ne b$ (XOR): add $(a \lor b)$ and $(\neg a \lor \neg b)$.
2. **Satisfiability Criterion:** Satisfiable **iff** `comp[2*i] != comp[2*i + 1]` for every $0 \le i < n$.
3. **Assignment Rule:** Choose whichever literal of $\{x_i, \neg x_i\}$ comes **later in topological order**, ensuring no edge goes from `true` to `false`:
   - **Tarjan** (reverse topological IDs): `ans[i] = (comp[2*i] < comp[2*i + 1])`.
   - **Kosaraju** (topological IDs): `ans[i] = (comp[2*i] > comp[2*i + 1])`.

---

## Worked Step-by-Step Dry Run: Tarjan + 2-SAT

Solve $(x_0 \lor x_1) \land (\neg x_0 \lor x_1) \land (\neg x_1 \lor x_2)$ on literals `0=x0, 1=!x0, 2=x1, 3=!x1, 4=x2, 5=!x2`:
- Edges: `1 -> 2`, `3 -> 0`, `0 -> 2`, `3 -> 1`, `2 -> 4`, `5 -> 3`.
- Tarjan DFS starting at `0`:
  1. `0 -> 2 -> 4`: `4` has no outgoing edges -> `low[4] == tin[4]` -> pop SCC `0 = {4}`.
  2. Back at `2`: `low[2] == tin[2]` -> pop SCC `1 = {2}`.
  3. Back at `0`: `low[0] == tin[0]` -> pop SCC `2 = {0}`.
  4. Start `1`: edge `1 -> 2` has `onStack[2] == false` (ignored!) -> pop SCC `3 = {1}`.
  5. Start `3`: edges `3 -> 0`, `3 -> 1` ignored -> pop SCC `4 = {3}`.
  6. Start `5`: edge `5 -> 3` ignored -> pop SCC `5 = {5}`.
- Check satisfiability: `comp = [2, 3, 1, 4, 0, 5]`. No `2*i` equals `2*i + 1` -> **Satisfiable**.
- Tarjan rule `ans[i] = (comp[2*i] < comp[2*i + 1])`:
  - `x0`: `2 < 3` -> `true`
  - `x1`: `1 < 4` -> `true`
  - `x2`: `0 < 5` -> `true`
- Check clauses with `(T, T, T)`: all three clauses hold!

---

## C++20 Implementation

This program provides a reusable single-pass Tarjan SCC engine and a complete `TwoSAT` class built directly on top of it.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct TarjanSCC {
    int n, timer = 0, numComps = 0;
    vector<vector<int>> adj;
    vector<int> tin, low, comp, st;
    vector<bool> onStack;

    TarjanSCC(int n) : n(n), adj(n), tin(n, -1), low(n, 0), comp(n, -1), onStack(n, false) {}

    void addEdge(int u, int v) { adj[u].push_back(v); }

    void dfs(int u) {
        tin[u] = low[u] = timer++;
        st.push_back(u);
        onStack[u] = true;
        for (int v : adj[u]) {
            if (tin[v] == -1) {
                dfs(v);
                low[u] = min(low[u], low[v]);
            } else if (onStack[v]) {
                low[u] = min(low[u], tin[v]); // Ignore cross edges to finished SCCs
            }
        }
        if (low[u] == tin[u]) {
            while (true) {
                int w = st.back();
                st.pop_back();
                onStack[w] = false;
                comp[w] = numComps;
                if (w == u) break;
            }
            ++numComps;
        }
    }

    int run() {
        for (int i = 0; i < n; i++) {
            if (tin[i] == -1) dfs(i);
        }
        return numComps; // comp[] is in REVERSE topological order
    }
};

struct TwoSAT {
    int n;
    TarjanSCC scc;

    TwoSAT(int n) : n(n), scc(2 * n) {}

    int lit(int var, bool isTrue) const { return 2 * var + (isTrue ? 0 : 1); }

    void addOr(int x, bool xTrue, int y, bool yTrue) {
        int a = lit(x, xTrue), b = lit(y, yTrue);
        scc.addEdge(a ^ 1, b);
        scc.addEdge(b ^ 1, a);
    }

    pair<bool, vector<bool>> solve() {
        scc.run();
        vector<bool> ans(n);
        for (int i = 0; i < n; i++) {
            if (scc.comp[2 * i] == scc.comp[2 * i + 1]) return {false, {}};
            // Tarjan gives REVERSE topological order: smaller comp ID is later in topo order
            ans[i] = (scc.comp[2 * i] < scc.comp[2 * i + 1]);
        }
        return {true, ans};
    }
};

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    TarjanSCC scc(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        scc.addEdge(u - 1, v - 1);
    }
    int k = scc.run();
    cout << k << '\n';
    for (int i = 0; i < n; i++) {
        // Reverse IDs so output is in topological order (1..k)
        cout << (k - scc.comp[i]) << (i + 1 == n ? '\n' : ' ');
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Omitting `onStack[v]` in Tarjan | Cross edges to already-extracted SCCs corrupt `low[u]` and falsely merge components | Check `else if (onStack[v]) low[u] = min(low[u], tin[v]);` |
| Using the wrong inequality in 2-SAT (`<` vs `>`) | Assigning `true` to an earlier topological literal allows `true -> false` contradictions | Remember: **Tarjan** = reverse topo (`comp[2*i] < comp[2*i+1]`), **Kosaraju** = topo (`>`) |
| Keeping duplicate edges in the condensation DAG | Multi-edges between two SCCs double-count paths in DAG DP | Deduplicate `(comp[u], comp[v])` pairs (`sort` + `unique`) after skipping `comp[u] == comp[v]` |
| Confusing `low[u]` update in Tarjan with `low[v]` on back edges | While `low[v]` works for SCCs, using `tin[v]` is safer and consistent with bridge/cut-vertex templates | Consistently write `low[u] = min(low[u], tin[v])` for non-tree active edges |
| Assuming DFS starts from vertex `0` covers the whole graph | Directed graphs often have unreachable components | Loop `for (int i = 0; i < n; i++) if (tin[i] == -1) dfs(i);` |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Kosaraju's Algorithm | $O(V + E)$ | $O(V + E)$ |
| Tarjan's Algorithm | $O(V + E)$ | $O(V + E)$ |
| 2-SAT ($n$ variables, $m$ clauses) | $O(n + m)$ | $O(n + m)$ |
