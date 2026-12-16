# Persistent Segment Tree

A **Persistent Segment Tree** preserves every historical version of the tree after each point update. You can query any past version — or take the **difference between two versions** — in $O(\log N)$ time without copying the whole $O(N)$ tree on each change.

Its flagship application is answering **online static range $k$-th smallest** queries ("What is the $k$-th smallest value in $a[l \dots r]$?") in $O(\log N)$ per query.

---

## 1. Path Copying and Node-Pool Architecture

### Why Path Copying Costs Only $O(\log N)$ Nodes

A single point update on a Segment Tree over $M$ leaves modifies **only the nodes on one root-to-leaf path** — at most $\lceil \log_2 M \rceil + 1$ nodes. Every subtree branching off that path is completely untouched.

Instead of overwriting nodes in place:
1. Create a fresh copy of each node along the root-to-leaf path.
2. For each new node, point its **modified** child to the next newly allocated copy, and point its **unchanged** child directly to the corresponding child of the previous version.
3. Return the new root index. Every old root still reaches its exact original tree!

Because unchanged subtrees are shared by multiple versions, the nodes form a **DAG** rather than a strict array heap. The implicit `2 * i` / `2 * i + 1` indexing rule **no longer works** — every node must store explicit `left[v]` and `right[v]` child indices.

### The Node-0 Empty-Tree Sentinel

Reserve index `0` as the universal empty tree: `left[0] = 0`, `right[0] = 0`, `cnt[0] = 0`.
- Any untouched subtree starts by pointing to `0`.
- Updating from `old = 0` walks down `left[0] == 0` / `right[0] == 0` naturally, eliminating an $O(M)$ initial build of an all-zero tree!

### Static Range $k$-th Smallest via `root[r] - root[l - 1]`

1. **Coordinate-compress** the array $a[0 \dots N-1]$ into sorted unique values `vals[0..M-1]`.
2. Build $N + 1$ prefix frequency trees:
   - `root[0] = 0` (empty multiset).
   - `root[i]` copies the path from `root[i - 1]` and increments frequency at `rank(a[i - 1])` by $+1$.
3. Because every version shares the exact same value-range split `[lo, hi)` at every depth and frequency counts are additive, the frequency of any value interval $[lo, mid)$ inside subarray $a[l \dots r]$ (1-based) is simply:
   $$\text{in\_left} = \text{cnt}[\text{left}[v]] - \text{cnt}[\text{left}[u]]$$
   where $(u, v)$ descend in lockstep from `root[l - 1]` and `root[r]`.
4. **Simultaneous descent:**
   - If `k <= in_left`, the $k$-th smallest value lies in $[lo, mid)$: move `(u, v) = (left[u], left[v])`, `hi = mid`.
   - Else subtract `in_left` from `k` and move right: `(u, v) = (right[u], right[v])`, `lo = mid`.
   - Stop when `lo + 1 == hi` and return `vals[lo]`.

### Memory Sizing Calculation (`N * 25`)

Each version allocates $\lceil \log_2 M \rceil + 1$ nodes:
- At $N = 2 \times 10^5$, $\lceil \log_2(2 \times 10^5) \rceil = 18$, so each insert creates up to $19$–$20$ nodes.
- Total nodes across $N$ versions: $\approx 4 \times 10^6$.
- A safe rule of thumb for pre-sized pools is **`(N + Q) * 25`** (or `N * 25` for static prefix builds).

---

## 2. Worked Step-by-Step Dry Run

Let $a = [30, 10, 20, 10]$ ($N = 4$). Sorted unique values: `vals = [10, 20, 30]` ($M = 3$, ranks `0, 1, 2`).

Value intervals: root covers `[0, 3)`, `mid = 1` $\implies$ left `[0, 1)` (val `10`), right `[1, 3)` (`mid = 2` $\implies$ `[1, 2)` val `20`, `[2, 3)` val `30`).

**Pool construction (`node_id: (range, left, right, cnt)`):**

| Version | Inserted | Newly Allocated Nodes | `root[i]` |
|---|---|---|---|
| `root[0]` | — | `0: (empty, L=0, R=0, cnt=0)` | `0` |
| `root[1]` | `30` (rank 2) | `1: ([0,3), L=0, R=2, cnt=1)`, `2: ([1,3), L=0, R=3, cnt=1)`, `3: ([2,3), L=0, R=0, cnt=1)` | `1` |
| `root[2]` | `10` (rank 0) | `4: ([0,3), L=5, R=2, cnt=2)` *(shares R=2!)*, `5: ([0,1), L=0, R=0, cnt=1)` | `4` |
| `root[3]` | `20` (rank 1) | `6: ([0,3), L=5, R=7, cnt=3)` *(shares L=5!)*, `7: ([1,3), L=8, R=3, cnt=2)` *(shares R=3!)*, `8: ([1,2), L=0, R=0, cnt=1)` | `6` |
| `root[4]` | `10` (rank 0) | `9: ([0,3), L=10, R=7, cnt=4)` *(shares R=7!)*, `10: ([0,1), L=0, R=0, cnt=2)` | `9` |

**Query: 2nd smallest in 1-based range `[2, 4]`** (subarray `[10, 20, 10]`, sorted `[10, 10, 20]` $\implies$ answer `10`):
- Start: `u = root[1] = 1`, `v = root[4] = 9`, `[lo, hi) = [0, 3)`, `k = 2`.
- Step 1 (`mid = 1`): `in_left = cnt[left[9]] - cnt[left[1]] = cnt[10] - cnt[0] = 2 - 0 = 2`.
- Since `k = 2 <= 2`, go left: `u = left[1] = 0`, `v = left[9] = 10`, `[lo, hi) = [0, 1)`.
- Leaf reached (`lo + 1 == hi`): return `vals[0] = 10`. Exact!

**Query: 2nd smallest in 1-based range `[1, 3]`** (subarray `[30, 10, 20]` $\implies$ answer `20`):
- Start: `u = root[0] = 0`, `v = root[3] = 6`, `[lo, hi) = [0, 3)`, `k = 2`.
- Step 1 (`mid = 1`): `in_left = cnt[left[6]] - cnt[left[0]] = cnt[5] - 0 = 1`.
- Since `k = 2 > 1`: `k = 2 - 1 = 1`, go right: `u = 0`, `v = right[6] = 7`, `[lo, hi) = [1, 3)`.
- Step 2 (`mid = 2`): `in_left = cnt[left[7]] - cnt[0] = cnt[8] - 0 = 1`.
- Since `k = 1 <= 1`: go left: `[lo, hi) = [1, 2)` $\implies$ return `vals[1] = 20`. Exact!

---

## 3. Clean Implementation in Python (Flat Parallel Pool)

> [!NOTE]
> **Python Constant-Factor Warning:** Even with parallel flat lists (and avoiding Python `Node` objects completely), building $2 \times 10^5$ persistent versions (~4 million list appends) takes several seconds in CPython and can hit memory/time limits in PyPy3 under tight 1–2s judges. Use this clean iterative implementation for $N, Q \le 5 \times 10^4$ or generous limits, and use C++20 for $N = 2 \times 10^5$.

```python
import sys


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    data = list(map(int, tokens))
    n, q = data[0], data[1]
    arr = data[2:2 + n]

    vals = sorted(set(arr))
    m = len(vals)
    rank = {x: i for i, x in enumerate(vals)}

    # Parallel flat pools; node 0 is the empty tree sentinel.
    left = [0]
    right = [0]
    cnt = [0]

    def insert(old, p):
        """Iteratively copy the root-to-leaf path for rank p and return new root."""
        new_root = len(cnt)
        lo, hi = 0, m
        while True:
            node = len(cnt)
            cnt.append(cnt[old] + 1)
            left.append(left[old])
            right.append(right[old])
            if hi - lo == 1:
                return new_root
            mid = (lo + hi) // 2
            if p < mid:
                old = left[old]
                left[node] = node + 1
                hi = mid
            else:
                old = right[old]
                right[node] = node + 1
                lo = mid

    roots = [0] * (n + 1)
    for i, x in enumerate(arr):
        roots[i + 1] = insert(roots[i], rank[x])

    out = []
    pos = 2 + n
    for _ in range(q):
        l = data[pos]
        r = data[pos + 1]
        k = data[pos + 2]
        pos += 3
        u, v = roots[l - 1], roots[r]
        lo, hi = 0, m
        while hi - lo > 1:
            mid = (lo + hi) // 2
            in_left = cnt[left[v]] - cnt[left[u]]
            if k <= in_left:
                u = left[u]
                v = left[v]
                hi = mid
            else:
                k -= in_left
                u = right[u]
                v = right[v]
                lo = mid
        out.append(str(vals[lo]))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input (`l r k`, 1-based inclusive):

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

## 4. More Persistent Patterns

1. **Online Distinct Elements in $[l, r]$:** Build versions over positions $1 \dots N$. When inserting $a[i]$, add $+1$ at position $i$, and if $a[i]$ last appeared at `prev[a[i]]`, also add $-1$ at `prev[a[i]]`. Then `root[r]` holds a `1` strictly at the rightmost occurrence $\le r$ of each distinct value, so the distinct count in $[l, r]$ is simply `query_sum(root[r], l, r)`!
2. **Tree-Path $k$-th Smallest (SPOJ COT):** Build `root[u]` from `root[parent[u]]` during DFS. For any path $(u, v)$ with $w = \text{LCA}(u, v)$, the frequency of values on the path is:
   $$\text{root}[u] + \text{root}[v] - \text{root}[w] - \text{root}[\text{parent}[w]].$$
   Descend all 4 roots simultaneously in $O(\log N)$!
3. **Offline Alternative:** If all queries are known upfront and do not depend on previous answers, offline sweep + Fenwick Tree (or Merge Sort Tree) is often shorter and uses $O(N)$ memory instead of $O(N \log N)$.

---

## 5. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Using `class Node` objects in Python | ~60+ bytes/object causes MLE/TLE at $10^5$ | Always use flat parallel lists `left`, `right`, `cnt` |
| Using `roots[l]` instead of `roots[l - 1]` | Drops element `a[l - 1]` from the 1-based range `[l, r]` | Subtract `roots[l - 1]` from `roots[r]` |
| Forgetting to coordinate-compress negative or $10^9$ values | Value range $2 \times 10^9$ cannot be indexed directly without dynamic bounds | Compress values to `0 .. M - 1` before building |
| Underestimating memory at $N = 2 \times 10^5$ | ~20 nodes/version $\times 2 \times 10^5 = 4 \times 10^6$ nodes | Size pool/budget to `N * 25` nodes |

| Operation | Time | Space Added |
|---|---|---|
| Build $N$ prefix versions | $O(N \log N)$ | $O(N \log N)$ ($\approx 20N$ nodes) |
| Point Update (new version) | $O(\log N)$ | $O(\log N)$ nodes |
| Range $k$-th Smallest / Version Query | $O(\log N)$ | $O(1)$ |
