# Disjoint Set Union (DSU / Union-Find)

A **Disjoint Set Union** (DSU) maintains a partition of $\{0, 1, \dots, N-1\}$ under `find(x)` (canonical set representative) and `unite(a, b)` (merge two sets). With path compression and union by size, every operation runs in $O(\alpha(N))$ amortized time — effectively a small constant ($\le 4$) for all practical inputs.

---

## 1. Intuition and Formal Guarantees

Represent each disjoint set as a rooted tree via an array `parent[0..N-1]` initialized to `parent[i] = i`. Without balancing, merging a chain `0 <- 1 <- ... <- N-1` yields $O(N)$ `find`. Two heuristics fix this:

1. **Union by Size (or Rank):** Store `sz[r]` for each root $r$. When uniting roots $a$ and $b$, attach the smaller tree under the larger root.
2. **Path Compression / Path Halving:** During `find(x)`, shorten the chain from $x$ to its root. Path halving (`x = parent[x] = parent[parent[x]]`) does this in a single non-recursive loop with minimal writes.

### Proof of the $O(\log N)$ Height Bound (Union by Size Alone)

**Claim:** *With union by size and no path compression, any tree of height $h$ has size at least $2^h$.*

**Proof:** By induction on merges. A single vertex has height $0$ and size $1 = 2^0$. When attaching root $b$ under root $a$ with $\text{sz}[a] \ge \text{sz}[b]$, the height increases only if $h(b) \ge h(a)$, giving new height $h' = h(b) + 1$. Then:
$$\text{sz}[a] + \text{sz}[b] \ge 2 \cdot \text{sz}[b] \ge 2 \cdot 2^{h(b)} = 2^{h'}.$$
Thus $h \le \lfloor \log_2 N \rfloor$. $\square$

### Why Combining Both Gives $O(\alpha(N))$

Tarjan (1975) showed that union by size/rank plus path compression (or path halving) executes $M$ operations on $N$ elements in $O((M + N)\,\alpha(N))$ time, where $\alpha(N)$ is the **inverse Ackermann function**.

- Every edge $(u, \text{parent}[u])$ points to a strictly higher rank.
- Partitioning ranks into Ackermann-indexed blocks means almost every pointer hop either promotes $u$'s parent across a rank block (paid for by a potential bound per node) or happens at most once per block level on the query path.
- Since $\alpha(N) \le 4$ for every $N \le 2^{2^{2^{65536}}}$, DSU behaves as $O(1)$ per operation.

---

## 2. Worked Step-by-Step Dry Run

Trace `DSU(6)` with union by size and path halving (`x = parent[x] = parent[parent[x]]`):

| Step | Operation | Root Lookup & Merge | `parent` | Root Sizes | `components` |
|---|---|---|---|---|---|
| 0 | Init | `parent[i] = i` | `[0, 1, 2, 3, 4, 5]` | all 1 | 6 |
| 1 | `unite(0, 1)` | `sz[0]=sz[1]=1`; attach `1 -> 0` | `[0, 0, 2, 3, 4, 5]` | `0:2` | 5 |
| 2 | `unite(2, 3)` | `sz[2]=sz[3]=1`; attach `3 -> 2` | `[0, 0, 2, 2, 4, 5]` | `0:2, 2:2` | 4 |
| 3 | `unite(4, 5)` | `sz[4]=sz[5]=1`; attach `5 -> 4` | `[0, 0, 2, 2, 4, 4]` | `0:2, 2:2, 4:2` | 3 |
| 4 | `unite(1, 3)` | `find(1)=0`, `find(3)=2`; attach `2 -> 0` | `[0, 0, 0, 2, 4, 4]` | `0:4, 4:2` | 2 |
| 5 | `unite(3, 5)` | `find(3)`: `parent[3]=parent[2]=0`, returns `0`; `find(5)=4` (sz 2 < 4); attach `4 -> 0` | `[0, 0, 0, 0, 0, 4]` | `0:6` | 1 |
| 6 | `find(5)` | `parent[5]=parent[4]=0`, returns `0` | `[0, 0, 0, 0, 0, 0]` | `0:6` | 1 |

---

## 3. Standard DSU (Path Halving + Union by Size)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> parent, sz;
    int components;

    explicit DSU(int n) : parent(n), sz(n, 1), components(n) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a;
        sz[a] += sz[b];
        components--;
        return true;
    }

    bool same(int a, int b) { return find(a) == find(b); }
    int size_of(int x) { return sz[find(x)]; }
};

int main() {
    int n, q;
    cin >> n >> q;
    DSU dsu(n);
    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
        if (type == 1) dsu.unite(a - 1, b - 1);
        else cout << (dsu.same(a - 1, b - 1) ? "YES\n" : "NO\n");
    }
}
```

Example input:

```text
5 5
1 1 2
1 2 3
2 1 3
2 1 4
1 3 4
```

Example output:

```text
YES
NO
```

---

## 4. Rollback DSU (Offline Dynamic Connectivity)

When undoing merges in LIFO order (such as during a DFS over a time-segment tree), **never compress paths**. Path compression mutates pointers outside the merged pair, breaking $O(1)$ rollback. Union by size alone guarantees $O(\log N)$ **worst-case** `find` and `unite`, and $O(1)$ per rollback step.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct RollbackDSU {
    vector<int> parent, sz;
    vector<pair<int, int>> history; // (child, parent); {-1, -1} for no-op
    int components;

    explicit RollbackDSU(int n) : parent(n), sz(n, 1), components(n) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) const {
        while (parent[x] != x) x = parent[x];
        return x;
    }

    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) {
            history.push_back({-1, -1});
            return false;
        }
        if (sz[a] < sz[b]) swap(a, b);
        history.push_back({b, a});
        parent[b] = a;
        sz[a] += sz[b];
        components--;
        return true;
    }

    int snapshot() const { return (int)history.size(); }

    void rollback_to(int snap) {
        while ((int)history.size() > snap) {
            auto [child, par] = history.back();
            history.pop_back();
            if (child == -1) continue;
            parent[child] = child;
            sz[par] -= sz[child];
            components++;
        }
    }
};

int main() {
    RollbackDSU dsu(4);
    int s0 = dsu.snapshot();
    dsu.unite(0, 1);
    int s1 = dsu.snapshot();
    dsu.unite(1, 2);
    cout << dsu.components << ' ' << (dsu.find(0) == dsu.find(2)) << '\n'; // 2 1
    dsu.rollback_to(s1);
    cout << dsu.components << ' ' << (dsu.find(0) == dsu.find(2)) << '\n'; // 3 0
    dsu.rollback_to(s0);
    cout << dsu.components << '\n';                                        // 4
}
```

---

## 5. Bipartite and Weighted (Potential) DSU

To track relative parity (`color[u] ^ color[v] == w`) or relative potential (`val[v] - val[u] == w`), store `parity[x]` (the XOR relation between `x` and `parent[x]`). When attaching root `rb` under `ra` with constraint `color[a] ^ color[b] == w`, the required root-to-root offset is:
$$\text{parity}[r_b] = \text{parity}(a \to r_a) \oplus \text{parity}(b \to r_b) \oplus w.$$

```cpp
#include <bits/stdc++.h>
using namespace std;

struct BipartiteDSU {
    vector<int> parent, sz, parity;
    bool ok = true;

    explicit BipartiteDSU(int n) : parent(n), sz(n, 1), parity(n, 0) {
        iota(parent.begin(), parent.end(), 0);
    }

    pair<int, int> find(int x) {
        if (parent[x] == x) return {x, 0};
        auto [root, p] = find(parent[x]);
        parent[x] = root;
        parity[x] ^= p;
        return {root, parity[x]};
    }

    bool add_edge(int a, int b, int w = 1) {
        auto [ra, pa] = find(a);
        auto [rb, pb] = find(b);
        if (ra == rb) {
            if ((pa ^ pb) != w) {
                ok = false;
                return false;
            }
            return true;
        }
        if (sz[ra] < sz[rb]) {
            swap(ra, rb);
            swap(pa, pb);
        }
        parent[rb] = ra;
        parity[rb] = pa ^ pb ^ w;
        sz[ra] += sz[rb];
        return true;
    }
};

int main() {
    int n, m;
    cin >> n >> m;
    BipartiteDSU dsu(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        dsu.add_edge(u - 1, v - 1, 1);
    }
    cout << (dsu.ok ? "BIPARTITE\n" : "ODD CYCLE\n");
}
```

For a **Weighted (Potential) DSU** enforcing $x_b - x_a = w$, replace `parity[x]` with `long long diff[x]` representing $x_{\text{node}} - x_{\text{parent}}$, update `diff[x] += d` on compression, and set `diff[rb] = da - db + w` (or flip the sign of `w` if `ra` and `rb` were swapped!).

---

## 6. Classic Pattern: DSU on Intervals ("Next Unused Cell")

To paint intervals $[l, r]$ where each cell is painted at most once, let `nxt[i]` be the smallest unpainted index $\ge i$ (`nxt[n] = n` is a sentinel). Painting index $i$ merges `nxt[i]` with `find(i + 1)`. Every index is painted at most once, so $Q$ range paints take $O((N + Q)\,\alpha(N))$ total time.

---

## 7. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Comparing `parent[a] == parent[b]` | Intermediate pointers may not yet point to the root | Always call `find(a) == find(b)` |
| Reading `sz[x]` directly | Non-root entries hold stale sizes | Always read `sz[find(x)]` |
| Compressing paths in `RollbackDSU` | Corrupts history and breaks rollback | Keep `find` `const` with no mutation |
| Forgetting to negate `w` when swapping roots in Potential DSU | $x_b - x_a = w$ is asymmetric (unlike XOR) | Negate `w` when swapping `(ra, da)` and `(rb, db)` |

| Variant | `find` | `unite` | `rollback` | Memory |
|---|---|---|---|---|
| Naive | $O(N)$ | $O(N)$ | — | $O(N)$ |
| Union by size only (`RollbackDSU`) | $O(\log N)$ worst | $O(\log N)$ worst | $O(1)$ | $O(N)$ |
| Path halving + Union by size | $O(\alpha(N))$ amort. | $O(\alpha(N))$ amort. | None | $O(N)$ |
| Bipartite / Potential DSU | $O(\alpha(N))$ amort. | $O(\alpha(N))$ amort. | $O(1)$ without compression | $O(N)$ |
