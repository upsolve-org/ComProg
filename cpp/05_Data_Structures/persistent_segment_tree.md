# Persistent Segment Tree

A **Persistent Segment Tree** keeps every historical version accessible after point updates, paying only $O(\log N)$ time and $O(\log N)$ extra nodes per version instead of copying the entire $O(N)$ array. Its most famous application is answering **online static range $k$-th smallest** queries in $O(\log N)$ time.

---

## 1. Path Copying, Node Pool, and Memory Sizing

### Path Copying ($O(\log N)$ Nodes per Update)

A point update touches only the single path from the root to one leaf — at most $\lceil \log_2 M \rceil + 1$ nodes. Instead of mutating nodes in place:
1. Allocate a new copy of each node on the modified path.
2. Point the modified child link to the newly allocated child copy, and reuse the old version's index for the unmodified child.
3. Save the new root index in `root[ver]`. Every previous `root[old_ver]` stays completely intact.

Because unchanged subtrees are shared across versions, implicit `2 * i` / `2 * i + 1` indexing breaks; each node stores explicit `int left, right` indices into a flat node pool.

### Node 0 as the Empty-Tree Sentinel

Initialize pool index `0` to `{left = 0, right = 0, cnt = 0}`. An empty tree is simply root `0`, and descending from `0` stays at `0` with count `0` — eliminating any $O(M)$ empty-tree build.

### Static Range $k$-th Smallest via `root[r] - root[l - 1]`

1. Coordinate-compress $a[0 \dots N-1]$ into `vals[0..M-1]`.
2. Build prefix versions `root[0] = 0` and `root[i] = insert(root[i - 1], 0, M, rank(a[i - 1]))`.
3. Every version shares identical interval splits $[lo, hi)$. For 1-based query $(l, r, k)$, walk `u = root[l - 1]` and `v = root[r]` together:
   - `in_left = pool[pool[v].left].cnt - pool[pool[u].left].cnt`.
   - If `k <= in_left`, move left (`u = pool[u].left`, `v = pool[v].left`, `hi = mid`).
   - Otherwise `k -= in_left` and move right (`u = pool[u].right`, `v = pool[v].right`, `lo = mid`).

### Memory Sizing (`N * 25`) and Dangling-Reference Safety

- Each point insert allocates $\lceil \log_2 M \rceil + 1$ nodes. For $N = 2 \times 10^5$, $\lceil \log_2(2 \times 10^5) \rceil = 18$, so ~20 nodes/version $\implies \approx 4 \times 10^6$ nodes.
- Each `Node { int left, right, cnt; }` is only **12 bytes**, so $5 \times 10^6$ nodes (`N * 25`) takes **60 MB** — well within standard 256 MB limits.
- **Critical C++ Pitfall:** Never write `pool[id].left = insert(pool[old].left, ...)` on a dynamically growing `std::vector` without pre-reserving or assigning to a local copy first! If `insert()` calls `pool.push_back(...)` and triggers reallocation, the reference `pool[id]` evaluated on the left-hand side becomes a **dangling reference** (undefined behavior / segfault). Pre-allocating a fixed pool (`vector<Node> pool(max_nodes)` with a bump counter `ptr`) avoids reallocation completely and is faster than `push_back`.

---

## 2. Worked Step-by-Step Dry Run

Let $a = [30, 10, 20, 10]$ ($N = 4$). Compressed values: `vals = [10, 20, 30]` ($M = 3$, ranks `0, 1, 2`).

| Version | Inserted | New Pool Entries `id: (range, L, R, cnt)` | `root[i]` |
|---|---|---|---|
| `root[0]` | — | `0: (empty, L=0, R=0, cnt=0)` | `0` |
| `root[1]` | `30` (rank 2) | `1: ([0,3), 0, 2, 1)`, `2: ([1,3), 0, 3, 1)`, `3: ([2,3), 0, 0, 1)` | `1` |
| `root[2]` | `10` (rank 0) | `4: ([0,3), 5, 2, 2)` *(shares R=2)*, `5: ([0,1), 0, 0, 1)` | `4` |
| `root[3]` | `20` (rank 1) | `6: ([0,3), 5, 7, 3)` *(shares L=5)*, `7: ([1,3), 8, 3, 2)` *(shares R=3)*, `8: ([1,2), 0, 0, 1)` | `6` |
| `root[4]` | `10` (rank 0) | `9: ([0,3), 10, 7, 4)` *(shares R=7)*, `10: ([0,1), 0, 0, 2)` | `9` |

**Trace query `l=2, r=4, k=2`** (subarray `[10, 20, 10]` $\implies$ 2nd smallest is `10`):
- `u = root[1] = 1`, `v = root[4] = 9`, `[lo, hi) = [0, 3)`, `mid = 1`.
- `in_left = pool[pool[9].left].cnt - pool[pool[1].left].cnt = pool[10].cnt - pool[0].cnt = 2 - 0 = 2`.
- `k = 2 <= 2` $\implies$ go left to `[0, 1)`, return `vals[0] = 10`.

**Trace query `l=1, r=3, k=2`** (subarray `[30, 10, 20]` $\implies$ 2nd smallest is `20`):
- `u = root[0] = 0`, `v = root[3] = 6`, `[lo, hi) = [0, 3)`, `mid = 1`.
- `in_left = pool[5].cnt - pool[0].cnt = 1`. `k = 2 > 1` $\implies$ `k = 1`, go right (`u = 0, v = 7`, `[1, 3)`).
- `mid = 2`: `in_left = pool[8].cnt - pool[0].cnt = 1`. `k = 1 <= 1` $\implies$ go left (`[1, 2)`), return `vals[1] = 20`.

---

## 3. Clean Implementation in C++20 (Pre-Allocated Pool, Static Range $k$-th Smallest)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int left = 0;
    int right = 0;
    int cnt = 0;
};

struct PersistentSegTree {
    int m;
    int ptr = 1; // node 0 is the empty tree sentinel
    vector<Node> pool;

    PersistentSegTree(int m, int max_nodes) : m(m), pool(max_nodes) {}

    int insert(int old, int lo, int hi, int p) {
        int id = ptr++;
        pool[id] = pool[old];
        pool[id].cnt++;
        if (hi - lo > 1) {
            int mid = (lo + hi) / 2;
            if (p < mid) pool[id].left = insert(pool[old].left, lo, mid, p);
            else pool[id].right = insert(pool[old].right, mid, hi, p);
        }
        return id;
    }

    // Returns 0-based compressed rank of k-th smallest (1-based k) in version v - version u.
    int kth(int u, int v, int k) const {
        int lo = 0, hi = m;
        while (hi - lo > 1) {
            int mid = (lo + hi) / 2;
            int in_left = pool[pool[v].left].cnt - pool[pool[u].left].cnt;
            if (k <= in_left) {
                u = pool[u].left;
                v = pool[v].left;
                hi = mid;
            } else {
                k -= in_left;
                u = pool[u].right;
                v = pool[v].right;
                lo = mid;
            }
        }
        return lo;
    }
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& x : a) cin >> x;

    vector<int> vals = a;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();

    // Each insert creates <= ceil(log2(m)) + 1 <= 20 nodes for n <= 2e5; 25 * n is safe.
    PersistentSegTree pst(m, max(100, n * 25));
    vector<int> root(n + 1, 0);
    for (int i = 0; i < n; i++) {
        int p = (int)(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin());
        root[i + 1] = pst.insert(root[i], 0, m, p);
    }

    while (q--) {
        int l, r, k;
        cin >> l >> r >> k;
        int idx = pst.kth(root[l - 1], root[r], k);
        cout << vals[idx] << '\n';
    }
}
```

Example input:

```text
7 3
1 5 2 6 3 7 4
2 5 3
4 4 1
1 7 3
```

Example output:

```text
5
6
3
```

---

## 4. High-Value Extensions

- **Online Distinct Values in $[l, r]$:** Build `root[i]` over positions `1..N`. Put `+1` at index `i`, and if `a[i]` previously appeared at `prev[a[i]]`, also put `-1` at `prev[a[i]]` (two inserts per `i`, so allocate `N * 50` nodes). Query sum of `[l, r]` in `root[r]`.
- **Tree-Path $k$-th Smallest (SPOJ COT):** Build `root[u] = insert(root[parent[u]], ..., rank(val[u]))` during DFS. For path $(u, v)$ with $w = \text{LCA}(u, v)$, compute `in_left` using four roots: `cnt[L(u)] + cnt[L(v)] - cnt[L(w)] - cnt[L(parent[w])]`.
- **Dynamic Point Updates on Historical Versions:** Keep an array of version roots `root[ver]` and create a new root on every update (`max_nodes = (N + Q) * 25`).

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Persistent pool overflow | Updating twice per step (e.g. distinct-count) or `N + Q` versions exceeds `N * 25` | Compute `updates * (ceil(log2(M)) + 2)` and multiply by a safety margin |
| Dangling reference on `vector::push_back` | `pool[id].left = insert(...)` invalidates `pool[id]` if `pool` reallocates | Pre-allocate `vector<Node> pool(max_nodes)` with fixed `ptr++`, or assign into a local `Node copy` first |
| Using raw pointers `new Node()` | 2x memory (8-byte pointers + heap headers) and slow allocations | Always use `int` indices in a flat `vector<Node>` |
| Querying `root[l]` instead of `root[l - 1]` | Excludes the $l$-th element | Always diff `root[r] - root[l - 1]` |

| Operation | Time | Space Added |
|---|---|---|
| Build $N$ prefix versions | $O(N \log N)$ | $O(N \log N)$ ($\approx 20N$ nodes) |
| Point Update (new version) | $O(\log N)$ | $O(\log N)$ nodes |
| Range $k$-th Smallest / Version Query | $O(\log N)$ | $O(1)$ |
