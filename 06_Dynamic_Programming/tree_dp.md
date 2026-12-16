# Tree Dynamic Programming and Rerooting DP

Rooting an unrooted tree at vertex $0$ turns it into a natural DAG pointing from leaves to root. Every subtree $T_u$ is independent given the state at its root $u$, enabling $O(N)$ post-order DP. Two advanced tree DP techniques separate Gold-medal solutions from brute force: **Tree Knapsack** (whose naive-looking nested merge loop is actually $O(N^2)$ amortized!) and **Rerooting DP** (computing the answer for every possible root simultaneously in $O(N)$ using prefix/suffix child products to avoid division by zero).

---

## 1. State Design Framework: Subtree DP, Tree Knapsack, and Rerooting

| Component | Maximum Independent Set (Subtree DP) | Tree Knapsack (Select $k$ Nodes) | Rerooting DP (All-Roots Subtree Ways) |
|---|---|---|---|
| **State** | $dp[u][0/1]$: max weight independent set in $T_u$ excluding/including $u$ | $dp[u][k]$: best value picking $k$ nodes inside $T_u$ | `down[u]`: contribution of $T_u$ to parent; `up[u]`: contribution of $T \setminus T_u$ to $u$ |
| **Base Case** | $dp[u][0] = 0$, $dp[u][1] = w_u$ | $dp[u] = [0, w_u]$ (size 2 initially) | `down[leaf] = base`, `up[0] = identity` |
| **Transition** | $dp[u][0] \mathrel{+}= \max(dp[v][0], dp[v][1])$; $dp[u][1] \mathrel{+}= dp[v][0]$ | Convolve `dp[u]` (size $s_u$) with `dp[v]` (size $s_v$) | Pass 1 (post-order): combine children into `down[u]`; Pass 2 (pre-order): build prefix/suffix of children to compute `up[v]` |
| **Order** | **Post-order** (iterative reverse BFS/DFS order!) | **Post-order** | Pass 1: **Post-order**; Pass 2: **Pre-order** |
| **Answer** | $\max(dp[0][0], dp[0][1])$ | $dp[0][K]$ | For each $u$: combine `down[u]` with `up[u]` |
| **Reconstruction** | Top-down pass recording whether $u$ was taken given parent's state | Store split sizes $j$ per child merge and trace top-down | Usually per-root query value; trace from chosen root if needed |

---

## 2. Iterative Post-Order Traversal (Zero Recursion Stack Risk)

In Python, a path tree of $N = 2 \times 10^5$ nodes crashes even with `sys.setrecursionlimit` due to C stack limits. Generating a BFS/DFS parent-before-child ordering takes 6 lines and gives both:
- **Pre-order:** `order` (root first, parents before children)
- **Post-order:** `reversed(order)` (leaves first, children before parents)

```python
order = [0]
parent = [-1] * n
for u in order:
    for v in adj[u]:
        if v != parent[u]:
            parent[v] = u
            order.append(v)
# Post-order: for u in reversed(order)
# Pre-order:  for u in order
```

---

## 3. Knapsack on Trees: Proof of the $O(N^2)$ Amortized Bound

Suppose we want the maximum weight of a connected/independent subset of exactly $K$ nodes in a tree of $N$ nodes. At node $u$, we maintain `dp[u]` of current length `sz[u] + 1` and merge each child $v$ one by one:

```python
# Merge child v (size sz_v) into accumulated u (current size sz_u)
new_sz = min(K, sz_u + sz_v)
ndp = [-INF] * (new_sz + 1)
for a in range(sz_u + 1):
    for b in range(min(sz_v, K - a) + 1):
        ndp[a + b] = max(ndp[a + b], dp[u][a] + dp[v][b])
```

Naively this looks like $O(N \cdot K^2)$ or $O(N^3)$. **Why is the total number of inner-loop iterations strictly $O(N^2)$ (and $O(NK)$ when capped at $K$)?**

**Proof (LCA Pair-Counting):**
- When child $v$ is merged into $u$'s accumulated DP, `sz_u` is the number of nodes in $u$ plus all **previously merged** children of $u$, and `sz_v` is the number of nodes in $T_v$.
- The inner loop executes `sz_u * sz_v` iterations — which equals the exact number of unordered vertex pairs $(x, y)$ where $x$ lies in the previously merged part of $T_u$ and $y$ lies in $T_v$.
- For every such pair $(x, y)$, their **Lowest Common Ancestor is $\text{LCA}(x, y) = u$**, and $x$ and $y$ lie in different child branches of $u$ (or $x = u$).
- Because every unordered pair of distinct nodes $\{x, y\}$ in the tree has a **unique** LCA, each pair is charged **at most once** during the entire algorithm!
- Therefore total work across all nodes is $\le \binom{N}{2} = O(N^2)$! When capped at $K$, each subtree of size $\ge K$ merges with at most $O(N / K)$ other large subtrees, yielding the tight bound $O(NK)$!

**Critical Implementation Detail:** You MUST loop up to the **actual current subtree sizes** `sz_u` and `sz_v` (not a fixed `K` for every child!). Looping `0..K` on tiny leaf subtrees destroys the amortized proof and degrades runtime back to $O(N K^2)$.

---

## 4. Rerooting DP: Prefix & Suffix Products (No Division!)

**Classic Problem (AtCoder DP V — Subtree):** Given a tree of $N$ nodes and a modulus $M$ (not necessarily prime!), for **every** node $r \in \{0 \dots N - 1\}$, count how many connected subgraphs containing $r$ exist, modulo $M$.

- **Pass 1 (Bottom-Up `down[u]`):** If $r = u$ is the root of its subtree, each child $v$ either contributes $0$ chosen nodes ($1$ way) or a non-empty connected component containing $v$ (`down[v]` ways):
  $$\text{down}[u] = \prod_{v \in \text{ch}(u)} (\text{down}[v] + 1) \pmod M$$
- **Pass 2 (Top-Down `up[v]`):** When shifting the root from $u$ to child $v$, the rest of the tree outside $T_v$ consists of everything above $u$ (`up[u]`) AND all **sibling** subtrees $w \in \text{ch}(u) \setminus \{v\}$.
  - **Why Division Fails:** Computing $\text{down}[u] \cdot (\text{down}[v] + 1)^{-1} \bmod M$ breaks whenever $M$ is composite OR whenever $\text{down}[v] + 1 \equiv 0 \pmod M$!
  - **Prefix/Suffix Product Trick:** For the ordered list of children $c_0, c_1, \dots, c_{d-1}$ of $u$, let $f_i = (\text{down}[c_i] + 1) \bmod M$. Precompute:
    $$\text{pref}[i] = \prod_{j < i} f_j \pmod M, \qquad \text{suff}[i] = \prod_{j > i} f_j \pmod M$$
    Then the product over all siblings of $c_i$ is simply $\text{pref}[i] \cdot \text{suff}[i] \pmod M$, with **zero divisions**! Therefore:
    $$\text{up}[c_i] = \Big(\text{up}[u] \cdot \text{pref}[i] \bmod M \cdot \text{suff}[i] \bmod M\Big) + 1 \pmod M$$
  - **Final Answer for Root $u$:** $\text{ans}[u] = \text{down}[u] \cdot \text{up}[u] \pmod M$.

This exact prefix/suffix pattern generalizes to **any associative monoid** (including `max`, `min`, `gcd`, and matrix products where inverses do not even exist!).

---

## 5. Worked Dry Run: Rerooting Connected Subgraphs ($M = 10^9 + 7$)

Consider the 5-node tree rooted at $0$ with edges $(0,1), (0,2), (1,3), (1,4)$:

| Node $u$ | Children of $u$ | `down[u]` $= \prod (\text{down}[v] + 1)$ | Sibling Product $\text{pref} \cdot \text{suff}$ | `up[u]` | Answer `down[u] * up[u]` |
|---|---|---|---|---|---|
| $0$ | `[1, 2]` | $(4+1)(1+1) = 10$ | `-` (root) | $1$ | $10 \cdot 1 = 10$ |
| $1$ | `[3, 4]` | $(1+1)(1+1) = 4$ | $f_2 = 1 + 1 = 2$ (sibling $2$) | $1 \cdot 2 + 1 = 3$ | $4 \cdot 3 = 12$ |
| $2$ | `[]` | $1$ | $f_1 = 4 + 1 = 5$ (sibling $1$) | $1 \cdot 5 + 1 = 6$ | $1 \cdot 6 = 6$ |
| $3$ | `[]` | $1$ | $f_4 = 1 + 1 = 2$ (sibling $4$) | $3 \cdot 2 + 1 = 7$ | $1 \cdot 7 = 7$ |
| $4$ | `[]` | $1$ | $f_3 = 1 + 1 = 2$ (sibling $3$) | $3 \cdot 2 + 1 = 7$ | $1 \cdot 7 = 7$ |

Hand verification for node $3$: connected subgraphs containing $3$ are $\{3\}, \{3,1\}, \{3,1,4\}, \{3,1,0\}, \{3,1,4,0\}, \{3,1,0,2\}, \{3,1,4,0,2\}$ — exactly $7$. The prefix/suffix formula produces all $N$ root answers in $O(N)$ with zero modular divisions.

---

## 6. Clean Python 3 / PyPy3 Implementation

```python
import sys


def tree_mis_iterative(n, weights, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    order = [0]
    parent = [-1] * n
    for u in order:
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                order.append(v)

    dp0 = [0] * n
    dp1 = list(weights)
    for u in reversed(order):
        p = parent[u]
        if p != -1:
            dp0[p] += dp0[u] if dp0[u] >= dp1[u] else dp1[u]
            dp1[p] += dp0[u]
    return dp0[0] if dp0[0] >= dp1[0] else dp1[0]


def tree_knapsack_connected(n, k_cap, weights, edges):
    """Max sum of a rooted connected component of size <= k_cap containing node 0. O(N * K)."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    order = [0]
    parent = [-1] * n
    children = [[] for _ in range(n)]
    for u in order:
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                children[u].append(v)
                order.append(v)

    NEG_INF = -10**18
    dp = [None] * n
    for u in reversed(order):
        # cur[s] = max weight picking s nodes in u's processed subtree (must include u for s >= 1)
        cur = [0, weights[u]]
        for v in children[u]:
            child = dp[v]
            su = len(cur) - 1
            sv = len(child) - 1
            new_sz = min(k_cap, su + sv)
            ndp = [NEG_INF] * (new_sz + 1)
            ndp[0] = 0
            for a in range(1, su + 1):
                va = cur[a]
                if va == NEG_INF:
                    continue
                lim_b = min(sv, k_cap - a)
                for b in range(lim_b + 1):
                    cand = va + child[b]
                    if cand > ndp[a + b]:
                        ndp[a + b] = cand
            cur = ndp
        dp[u] = cur
    return max(dp[0])


def rerooting_subtree_ways(n, mod, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    order = [0]
    parent = [-1] * n
    children = [[] for _ in range(n)]
    for u in order:
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                children[u].append(v)
                order.append(v)

    down = [1] * n
    for u in reversed(order):
        prod = 1
        for v in children[u]:
            prod = (prod * (down[v] + 1)) % mod
        down[u] = prod

    up = [1] * n
    for u in order:
        ch = children[u]
        d = len(ch)
        if d == 0:
            continue
        pref = [1] * d
        for i in range(1, d):
            pref[i] = (pref[i - 1] * (down[ch[i - 1]] + 1)) % mod
        suff = 1
        for i in range(d - 1, -1, -1):
            v = ch[i]
            sib_prod = (pref[i] * suff) % mod
            up[v] = (up[u] * sib_prod + 1) % mod
            suff = (suff * (down[v] + 1)) % mod

    return [(down[u] * up[u]) % mod for u in range(n)]


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, mod = data[0], data[1]
    edges = [(data[2 + 2 * i] - 1, data[3 + 2 * i] - 1) for i in range(n - 1)]
    ans = rerooting_subtree_ways(n, mod, edges)
    sys.stdout.write("\n".join(map(str, ans)) + "\n")


if __name__ == "__main__":
    main()
```

---

## 7. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Recursive DFS on a $2 \times 10^5$-node path tree | `RecursionError` or segmentation fault | Always build iterative BFS `order` and loop `reversed(order)` / `order` |
| Dividing by `(down[v] + 1)` in Rerooting DP | Runtime zero-division or wrong answer when `mod` is composite | Use `pref[i] * suff` sibling products (works for any modulus and any monoid!) |
| Looping up to `K` instead of `sz_u, sz_v` in Tree Knapsack | Degrades $O(NK)$ amortized bound to $O(NK^2)$ TLE | Bound inner loops strictly by actual `len(cur) - 1` and `len(child) - 1` |
| Including parent edge in `children[u]` | Cycles back up to parent and corrupts DP | Filter `if v != parent[u]` when building `children` |
| Modifying `dp[u]` in place while convolving child `v` | Reuses child `v` multiple times inside the same merge | Write convolution output into a fresh `ndp` array |

| Pattern | Time Complexity | Space Complexity | Typical Constraints |
|---|---|---|---|
| Subtree DP (MIS, Diameter, Sizes) | $O(N)$ | $O(N)$ | $N \le 2 \times 10^5$ |
| Tree Knapsack (Exact/Capped $K$) | $O(N^2)$ / $O(NK)$ amortized | $O(N^2)$ / $O(NK)$ | $N \le 5000$ |
| Rerooting DP (Prefix/Suffix) | $O(N)$ | $O(N)$ | $N \le 2 \times 10^5$ |
