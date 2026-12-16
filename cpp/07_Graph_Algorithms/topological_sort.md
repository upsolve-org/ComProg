# Topological Sort and Dynamic Programming on DAGs

A **topological ordering** of a directed graph $G = (V, E)$ is a linear ordering $\pi = (v_1, v_2, \dots, v_V)$ of all vertices such that every directed edge $u \to v \in E$ has $u$ strictly before $v$ in $\pi$. Topological sort solves scheduling problems, detects directed cycles in linear time, and supplies the exact evaluation order for Dynamic Programming on Directed Acyclic Graphs (DAGs).

---

## Algorithm Choice Guide

| Variant | Core Container | Time Complexity | Cycle Detection | Best Used When |
|---|---|---|---|---|
| **Kahn's Algorithm (FIFO)** | `queue<int>` + `indeg[]` | $O(V + E)$ | Built-in (`order.size() < V`) | Default choice; iterative, zero stack risk, directly feeds DAG DP |
| **Kahn's Algorithm (Min-Heap)** | `priority_queue<int, vector<int>, greater<>>` | $O((V + E) \log V)$ | Built-in (`order.size() < V`) | Problem requires the **lexicographically smallest** valid order |
| **DFS Reverse Postorder** | Recursive / explicit stack + 3-color states | $O(V + E)$ | Requires 3-color back-edge check | Already performing DFS (e.g., Kosaraju's first pass) |

---

## Formal Proofs and Structural Properties

### 1. Existence Theorem (DAG $\iff$ Topological Order)

**Theorem.** A finite directed graph $G = (V, E)$ has a topological ordering if and only if $G$ is a DAG.

**Proof.**
- ($\Rightarrow$) If $\pi$ is a topological ordering and $u_1 \to u_2 \to \dots \to u_k \to u_1$ were a directed cycle, then $\text{pos}(u_1) < \text{pos}(u_2) < \dots < \text{pos}(u_k) < \text{pos}(u_1)$, impossible.
- ($\Leftarrow$) Every non-empty finite DAG has at least one vertex with in-degree $0$: start at any vertex and walk backwards along incoming edges. Since $G$ is acyclic, no vertex repeats, and since $V$ is finite, the walk must stop at a vertex of in-degree $0$. Place this vertex first, delete it (the remainder is still a DAG), and finish by induction on $|V|$. $\square$

### 2. Correctness of Kahn's Algorithm and Cycle Detection

Kahn's algorithm executes the inductive proof directly:
1. Count `indeg[v]` for all $v \in V$ and push every vertex with `indeg[v] == 0`.
2. Pop `u`, append `u` to `order`, and decrement `indeg[v]` for every edge `u -> v`. Push `v` when `indeg[v]` hits `0`.

**Cycle Detection Proof:** A vertex enters the queue only once all of its predecessors have been placed. On any directed cycle $C$, every vertex waits for its predecessor on $C$, so no vertex on $C$ (nor any vertex reachable from $C$) ever reaches `indeg == 0`. Thus `(int)order.size() < n` holds **if and only if** $G$ contains a directed cycle.

### 3. Lexicographically Smallest Topological Order (Min-Heap Proof)

Replace `queue<int>` with a min-heap `priority_queue<int, vector<int>, greater<int>>`. At step $i$, let $A_i$ be the set of unplaced vertices whose prerequisites all lie in positions $0 \dots i - 1$.

**Greedy Exchange Proof:** Any valid ordering sharing our prefix must pick its $i$-th vertex from $A_i$. Picking $x = \min(A_i)$ is valid because $x$ has in-degree $0$ in the remaining DAG, and removing $x$ leaves a DAG that is guaranteed to have a valid completion. No valid ordering can place a smaller vertex at position $i$, so popping the minimum at each step constructs the unique lexicographically smallest topological ordering.

> **Why DFS Postorder Fails Here:** Reversing a DFS postorder produces *some* valid topological sort, but sorting adjacency lists before DFS does **not** guarantee the lexicographically smallest topological ordering. Use min-heap Kahn whenever tie-breaking matters.

### 4. Dynamic Programming on DAGs

Iterating $u$ along `order` guarantees that every edge $x \to u$ has already been relaxed before $u$ is processed. This yields clean $O(V + E)$ solutions for:

1. **Longest Path in a DAG:** Initialize `dp[source] = 0` and `-INF` elsewhere (or `0` everywhere for the global longest path). For each $u$ in `order` and each edge $(u, v, w)$:
   $$\text{dp}[v] = \max(\text{dp}[v], \text{dp}[u] + w)$$
   Notice this works even when edge weights $w$ are negative.
2. **Counting Paths from $s$ to $t$:** Initialize `ways[s] = 1` and `0` elsewhere. For each $u$ in `order` and edge $u \to v$:
   $$\text{ways}[v] = (\text{ways}[v] + \text{ways}[u]) \bmod M$$

---

## Worked Step-by-Step Dry Run

Take a 6-vertex DAG (`0..5`) with edges:
`0 -> 2`, `0 -> 3`, `1 -> 3`, `1 -> 4`, `2 -> 5`, `3 -> 5`, `4 -> 5`.

Initial `indeg = [0, 0, 1, 2, 1, 3]`.
Goal: lexicographically smallest topological order and number of paths from `0` to `5`.

1. **Init min-heap:** `pq = {0, 1}`.
2. **Pop `0`:** `order = [0]`. Decrement `indeg[2]` to `0` (push `2`), `indeg[3]` to `1`. `pq = {1, 2}`.
3. **Pop `1`:** `order = [0, 1]`. Decrement `indeg[3]` to `0` (push `3`), `indeg[4]` to `0` (push `4`). `pq = {2, 3, 4}`.
4. **Pop `2`:** `order = [0, 1, 2]`. Decrement `indeg[5]` to `2`.
5. **Pop `3`:** `order = [0, 1, 2, 3]`. Decrement `indeg[5]` to `1`.
6. **Pop `4`:** `order = [0, 1, 2, 3, 4]`. Decrement `indeg[5]` to `0` (push `5`).
7. **Pop `5`:** `order = [0, 1, 2, 3, 4, 5]`.

Now sweep `order` with `ways = [1, 0, 0, 0, 0, 0]`:
- `u = 0`: `ways[2] = 1`, `ways[3] = 1`.
- `u = 1`: `ways[1] == 0`, skip.
- `u = 2`: `ways[5] += 1` (`1`).
- `u = 3`: `ways[5] += 1` (`2`).
- `u = 4`: `ways[4] == 0`, skip.
- `u = 5`: done. Result: `ways[5] = 2`.

---

## C++20 Implementation

This program implements both FIFO Kahn's algorithm and lexicographically smallest min-heap Kahn's algorithm, plus a helper for DAG longest path and path counting modulo $10^9 + 7$.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1'000'000'007;
const long long NEG_INF = -4e18;

vector<int> kahnToposort(int n, const vector<vector<int>>& adj, bool lexSmallest = false) {
    vector<int> indeg(n, 0);
    for (int u = 0; u < n; u++) {
        for (int v : adj[u]) ++indeg[v];
    }

    vector<int> order;
    order.reserve(n);

    if (lexSmallest) {
        priority_queue<int, vector<int>, greater<int>> pq;
        for (int i = 0; i < n; i++) {
            if (indeg[i] == 0) pq.push(i);
        }
        while (!pq.empty()) {
            int u = pq.top();
            pq.pop();
            order.push_back(u);
            for (int v : adj[u]) {
                if (--indeg[v] == 0) pq.push(v);
            }
        }
    } else {
        queue<int> q;
        for (int i = 0; i < n; i++) {
            if (indeg[i] == 0) q.push(i);
        }
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            order.push_back(u);
            for (int v : adj[u]) {
                if (--indeg[v] == 0) q.push(v);
            }
        }
    }

    if ((int)order.size() != n) return {}; // Cycle detected
    return order;
}

pair<long long, long long> dagLongestAndWays(
    int n, const vector<vector<int>>& adj, const vector<int>& order, int source, int target
) {
    vector<long long> dp(n, NEG_INF), ways(n, 0);
    dp[source] = 0;
    ways[source] = 1;

    for (int u : order) {
        if (dp[u] == NEG_INF) continue;
        for (int v : adj[u]) {
            dp[v] = max(dp[v], dp[u] + 1);
            ways[v] = (ways[v] + ways[u]) % MOD;
        }
    }
    return {dp[target], ways[target]};
}

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u - 1].push_back(v - 1);
    }

    vector<int> order = kahnToposort(n, adj, true);
    if (order.empty()) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }

    for (int i = 0; i < n; i++) {
        cout << order[i] + 1 << (i + 1 == n ? '\n' : ' ');
    }
}
```

---

## Common Pitfalls and Complexity

| Pitfall | Why It Breaks | How to Prevent It |
|---|---|---|
| Skipping the `(int)order.size() != n` check | Silently produces a partial vertex list on graphs with cycles | Always check `(int)order.size() == n` |
| Assuming uniqueness of the topological order | Fails whenever multiple vertices are simultaneously ready | Order is unique **iff** the ready queue never contains more than 1 vertex at once |
| Relaxing unreachable vertices in DAG longest path | `NEG_INF + w` underflows or leaks paths not originating at `source` | Guard with `if (dp[u] == NEG_INF) continue;` |
| Using `priority_queue<int>` without `greater<int>` | C++ `priority_queue` is a **max-heap** by default, producing the lexicographically *largest* order | Pass `vector<int>, greater<int>` for lexicographically smallest order |
| Overflowing path counts in a DAG | A $100$-vertex DAG can have $2^{50}$ paths (exceeding 32-bit `int` and even `long long`) | Use 64-bit `long long` and reduce modulo $M$ on every addition |

| Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Kahn's Algorithm (FIFO) | $O(V + E)$ | $O(V)$ |
| Min-Heap Kahn's Algorithm | $O((V + E) \log V)$ | $O(V)$ |
| DFS Reverse Postorder | $O(V + E)$ | $O(V)$ |
| DAG DP (Longest Path / Path Count) | $O(V + E)$ | $O(V)$ |
