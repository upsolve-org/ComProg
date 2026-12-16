# Tree Dynamic Programming and Rerooting DP

Rooting a tree at node $0$ orients every edge away from the root, forming a DAG whose topological order is post-order (leaves before parents). Beyond linear-time subtree DP (Maximum Independent Set, Tree Diameter), two techniques unlock Gold-medal tree problems: **Tree Knapsack** (with its famous $O(N^2)$ amortized complexity proof) and **Rerooting DP** using prefix/suffix child products to avoid modular division.

---

## 1. State Design Framework: Subtree DP, Tree Knapsack, and Rerooting

| Component | Maximum Independent Set (Subtree DP) | Tree Knapsack (Select $k$ Nodes) | Rerooting DP (All-Roots Subtree Ways) |
|---|---|---|---|
| **State** | `dp[u][0/1]`: max weight MIS in $T_u$ excluding/including $u$ | `dp[u][k]`: best value picking $k$ nodes in $T_u$ | `down[u]`: contribution of $T_u$; `up[u]`: contribution of $T \setminus T_u$ |
| **Base Case** | `dp[u][0] = 0`, `dp[u][1] = w[u]` | `dp[u] = {0, w[u]}` | `down[leaf] = base`, `up[0] = identity` |
| **Transition** | `dp[u][0] += max(dp[v][0], dp[v][1])`; `dp[u][1] += dp[v][0]` | Convolve `dp[u]` (size $s_u$) with `dp[v]` (size $s_v$) | Pass 1 (post-order): fold children into `down[u]`; Pass 2 (pre-order): compute `up[v]` via prefix/suffix sibling products |
| **Order** | **Post-order** (iterative reverse BFS order) | **Post-order** | Pass 1: **Post-order**; Pass 2: **Pre-order** |
| **Answer** | `max(dp[0][0], dp[0][1])` | `dp[0][K]` | Combine `down[u]` and `up[u]` for every node $u$ |
| **Reconstruction** | Pre-order pass passing whether `parent[u]` was taken | Save split choice per merge and trace top-down | Evaluate per root directly |

---

## 2. Iterative Order Traversal (Eliminating Stack Overflow)

On a path tree of $2 \times 10^5$ nodes, recursive DFS hits OS stack limits on several judges (especially Windows). A 6-line iterative BFS builds both topological passes with zero recursion:
- **Pre-order:** `for (int u : order)` (parents before children)
- **Post-order:** `for (int i = n - 1; i >= 0; i--) { int u = order[i]; ... }` (children before parents)

---

## 3. Knapsack on Trees: Proof of the $O(N^2)$ Amortized Bound

When merging child $v$ (current DP size $s_v$) into node $u$'s accumulated DP (current size $s_u$), the convolution takes $s_u \cdot s_v$ operations.

**Proof That Total Work Is $O(N^2)$ (and $O(NK)$ When Capped at $K$):**
1. At the moment child $v$ is merged into $u$, $s_u$ equals the number of nodes already processed inside $T_u$ (namely $u$ plus all earlier children of $u$), while $s_v = |T_v|$.
2. Every iteration $(a, b)$ corresponds to pairing one node from the previously processed set with one node from $T_v$.
3. Every such pair $(x, y)$ has **unique Lowest Common Ancestor $\text{LCA}(x, y) = u$**.
4. Since each unordered pair $\{x, y\}$ of distinct tree vertices has exactly one LCA, it is counted **at most once** over the entire post-order traversal!
5. Summing over all merges yields at most $\binom{N}{2} = O(N^2)$ operations total. When capped at budget $K$, the exact bound tightens to $O(NK)$.

**Crucial Guard:** Bound the two inner loops by the **actual sizes** `su` and `sv`, never by `K` unconditionally — otherwise tiny subtrees inflate the bound to $O(NK^2)$.

---

## 4. Rerooting DP: Prefix & Suffix Products (Zero Division!)

**Problem (AtCoder DP V — Subtree):** Given a tree on $N$ nodes and arbitrary modulus $M$ (possibly composite!), for each node $r$, count connected subgraphs containing $r$ modulo $M$.

- **Pass 1 (`down[u]`):** Each child $v$ contributes either empty ($1$) or a connected subgraph containing $v$ (`down[v]`):
  $$\text{down}[u] = \prod_{v \in \text{ch}(u)} (\text{down}[v] + 1) \pmod M$$
- **Pass 2 (`up[v]`):** When rerooting from $u$ to child $c_i$ among $u$'s children $c_0, \dots, c_{d-1}$, dividing `down[u]` by `(down[c_i] + 1)` **fails** when $M$ is composite or `(down[c_i] + 1) % M == 0`.
  Instead, define $f_j = (\text{down}[c_j] + 1) \bmod M$, and build prefix and suffix products:
  $$\text{pref}[i] = \prod_{j < i} f_j \pmod M, \qquad \text{suff}[i] = \prod_{j > i} f_j \pmod M$$
  Then the sibling product is $\text{pref}[i] \cdot \text{suff}[i] \bmod M$, and:
  $$\text{up}[c_i] = \Big(\text{up}[u] \cdot (\text{pref}[i] \cdot \text{suff}[i] \bmod M) + 1\Big) \pmod M$$
- **Final Answer for Every Root $u$:** `ans[u] = down[u] * up[u] % M`.

This prefix/suffix decomposition applies to **any associative operation** (`max`, `min`, `gcd`, polynomial/matrix products) with no inverse required.

---

## 5. Worked Dry Run: Rerooting Connected Subgraphs

Tree rooted at $0$ with edges $(0,1), (0,2), (1,3), (1,4)$:

| Node $u$ | Children | `down[u]` | Sibling Product (`pref * suff`) | `up[u]` | Answer (`down * up`) |
|---|---|---|---|---|---|
| $0$ | `{1, 2}` | $(4+1)(1+1) = 10$ | `-` (root) | $1$ | $10$ |
| $1$ | `{3, 4}` | $(1+1)(1+1) = 4$ | $f_2 = 1 + 1 = 2$ | $1 \cdot 2 + 1 = 3$ | $12$ |
| $2$ | `{}` | $1$ | $f_1 = 4 + 1 = 5$ | $1 \cdot 5 + 1 = 6$ | $6$ |
| $3$ | `{}` | $1$ | $f_4 = 1 + 1 = 2$ | $3 \cdot 2 + 1 = 7$ | $7$ |
| $4$ | `{}` | $1$ | $f_3 = 1 + 1 = 2$ | $3 \cdot 2 + 1 = 7$ | $7$ |

Hand check for node $3$: connected sets containing $3$ are $\{3\}, \{3,1\}, \{3,1,4\}, \{3,1,0\}, \{3,1,4,0\}, \{3,1,0,2\}, \{3,1,4,0,2\}$ — exactly $7$.

---

## 6. Clean C++20 Implementations

### A. Iterative MIS & $O(NK)$ Amortized Tree Knapsack

```cpp
#include <bits/stdc++.h>
using namespace std;

long long tree_mis(int n, const vector<long long>& w, const vector<vector<int>>& adj) {
    vector<int> parent(n, -1), order;
    order.reserve(n);
    order.push_back(0);
    for (int i = 0; i < n; i++) {
        int u = order[i];
        for (int v : adj[u]) {
            if (v != parent[u]) {
                parent[v] = u;
                order.push_back(v);
            }
        }
    }
    vector<array<long long, 2>> dp(n);
    for (int i = 0; i < n; i++) dp[i] = {0, w[i]};
    for (int i = n - 1; i >= 1; i--) {
        int u = order[i], p = parent[u];
        dp[p][0] += max(dp[u][0], dp[u][1]);
        dp[p][1] += dp[u][0];
    }
    return max(dp[0][0], dp[0][1]);
}

long long tree_knapsack(int n, int k_cap, const vector<long long>& w, const vector<vector<int>>& adj) {
    vector<int> parent(n, -1), order;
    vector<vector<int>> children(n);
    order.reserve(n);
    order.push_back(0);
    for (int i = 0; i < n; i++) {
        int u = order[i];
        for (int v : adj[u]) {
            if (v != parent[u]) {
                parent[v] = u;
                children[u].push_back(v);
                order.push_back(v);
            }
        }
    }
    constexpr long long NEG_INF = -4'000'000'000'000'000'000LL;
    vector<vector<long long>> dp(n);
    for (int idx = n - 1; idx >= 0; idx--) {
        int u = order[idx];
        vector<long long> cur = {0, w[u]};
        for (int v : children[u]) {
            const auto& ch = dp[v];
            int su = int(cur.size()) - 1;
            int sv = int(ch.size()) - 1;
            int ns = min(k_cap, su + sv);
            vector<long long> ndp(ns + 1, NEG_INF);
            ndp[0] = 0;
            for (int a = 1; a <= su; a++) {
                if (cur[a] == NEG_INF) continue;
                int lim_b = min(sv, k_cap - a);
                for (int b = 0; b <= lim_b; b++) {
                    ndp[a + b] = max(ndp[a + b], cur[a] + ch[b]);
                }
            }
            cur.swap(ndp);
        }
        dp[u].swap(cur);
    }
    return *max_element(dp[0].begin(), dp[0].end());
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> w(n);
    for (int i = 0; i < n; i++) cin >> w[i];
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        --u; --v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    cout << tree_mis(n, w, adj) << '\n';
}
```

### B. Rerooting DP with Prefix/Suffix Products (AtCoder DP V)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long mod;
    if (!(cin >> n >> mod)) return 0;
    vector<vector<int>> adj(n);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        --u; --v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    vector<int> parent(n, -1), order;
    vector<vector<int>> children(n);
    order.reserve(n);
    order.push_back(0);
    for (int i = 0; i < n; i++) {
        int u = order[i];
        for (int v : adj[u]) {
            if (v != parent[u]) {
                parent[v] = u;
                children[u].push_back(v);
                order.push_back(v);
            }
        }
    }

    vector<long long> down(n, 1), up(n, 1);
    for (int i = n - 1; i >= 0; i--) {
        int u = order[i];
        long long prod = 1 % mod;
        for (int v : children[u]) {
            prod = prod * ((down[v] + 1) % mod) % mod;
        }
        down[u] = prod;
    }

    for (int u : order) {
        const auto& ch = children[u];
        int d = int(ch.size());
        if (d == 0) continue;
        vector<long long> pref(d, 1 % mod);
        for (int i = 1; i < d; i++) {
            pref[i] = pref[i - 1] * ((down[ch[i - 1]] + 1) % mod) % mod;
        }
        long long suff = 1 % mod;
        for (int i = d - 1; i >= 0; i--) {
            int v = ch[i];
            long long sib = pref[i] * suff % mod;
            up[v] = (up[u] * sib + 1) % mod;
            suff = suff * ((down[v] + 1) % mod) % mod;
        }
    }

    for (int u = 0; u < n; u++) {
        cout << (down[u] * up[u]) % mod << '\n';
    }
}
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Recursive DFS on a $2 \times 10^5$ path graph | Stack overflow crash | Build iterative `order` array and sweep forward/backward |
| Using modular inverse instead of prefix/suffix in Rerooting | Fails when `mod` is non-prime or `(down[v] + 1) % mod == 0` | Always compute `pref[i] * suff` without division |
| Overflowing `a * b` before `% mod` | Wrong answer when `mod` is up to $10^9$ | Use `long long` for `down`, `up`, `pref`, `suff`, and reduce after every multiply |
| Looping `0..K` in Tree Knapsack instead of actual subtree sizes | $O(NK^2)$ TLE | Bound inner loops by `su = cur.size() - 1` and `sv = ch.size() - 1` |
| Forgetting `% mod` when `mod == 1` | Prints `1` instead of `0` | Initialize identities to `1 % mod` and reduce final answer `% mod` |

| Pattern | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| Subtree DP (MIS, Diameter) | $O(N)$ | $O(N)$ | $N \le 2 \times 10^5$ |
| Tree Knapsack (Capped $K$) | $O(N^2)$ / $O(NK)$ amortized | $O(N^2)$ / $O(NK)$ | $N \le 5000$ |
| Rerooting DP (Prefix/Suffix) | $O(N)$ | $O(N)$ | $N \le 2 \times 10^5$ |
