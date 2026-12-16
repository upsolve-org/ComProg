# Mo's Algorithm and Square-Root Decomposition

Square-root techniques trade logarithmic $O(\log N)$ structures for $O(\sqrt{N})$ simplicity, solving offline range queries and graph hub problems that Segment Trees cannot easily merge. This lesson covers optimal block sizing, serpentine Mo's ordering, the strict expand-before-shrink pointer rule, lazy sqrt blocks, and $O(M\sqrt{M})$ heavy-light triangle counting.

## 1. Mo's Algorithm: Offline Range Queries

Given a static array $A[0 \dots N - 1]$ and $Q$ offline queries $[L_i, R_i]$ (inclusive), suppose you maintain an active window $[l, r]$ supporting $O(1)$ transitions:
- `add(idx)`: insert $A[\text{idx}]$ into the window,
- `remove(idx)`: remove $A[\text{idx}]$ from the window.

### Optimal Block Size $B = \lfloor N / \sqrt{Q} \rfloor$

Partition the array into blocks of width $B$ and sort queries primarily by block index $\lfloor L_i / B \rfloor$, and secondarily by $R_i$. Count total pointer movements:
- **Left pointer `l`:** Within a block, each query moves `l` by at most $B$; switching blocks adds at most $N$ overall. Total `l` moves: $O(Q \cdot B)$.
- **Right pointer `r`:** Within each of the $\lceil N / B \rceil$ blocks, `r` moves monotonically across $[0, N - 1]$, costing at most $N$ per block. Total `r` moves: $O(N^2 / B)$.

Minimizing $Q \cdot B + N^2 / B$ by AM-GM sets $Q \cdot B = N^2 / B$:

$$B = \max\!\left(1, \left\lfloor \frac{N}{\sqrt{Q}} \right\rfloor\right) \implies \text{Total moves} = O\bigl(N\sqrt{Q}\bigr)$$

Notice that using $B = \lfloor \sqrt{N} \rfloor$ gives $O((N + Q)\sqrt{N})$, which is slower when $Q \ll N$ or $Q \gg N$. Using $B = \lfloor N / \sqrt{Q} \rfloor$ balances both terms cleanly.

### Serpentine (Zigzag) Comparator

With standard ascending `r` per block, after finishing block $b$ at $r \approx N - 1$, the first query of block $b + 1$ forces `r` to sweep all the way back to $0$, wasting up to $N$ moves per block boundary!

Sorting **even** blocks by `r` ascending and **odd** blocks by `r` descending turns the sweep into a snake path—cutting right-pointer movements by nearly **2x** with one extra line:

```python
key = lambda q: (q[0] // B, q[1] if (q[0] // B) % 2 == 0 else -q[1])
```

### The Strict Pointer-Order Rule: EXPAND Before SHRINK

Always write the four `while` loops in this **exact** order:

```python
while cur_l > ql:
    cur_l -= 1
    add(cur_l)
while cur_r < qr:
    cur_r += 1
    add(cur_r)
while cur_l < ql:
    remove(cur_l)
    cur_l += 1
while cur_r > qr:
    remove(cur_r)
    cur_r -= 1
```

**Why is this order mandatory?** Suppose the current window is $[5, 6]$ and the next query is $[1, 2]$. If you ran `while cur_r > qr: remove(cur_r); cur_r -= 1` *before* moving `cur_l`, then `cur_r` would cross below `cur_l = 5` and call `remove(4), remove(3)` on elements that were **never inside $[5, 6]$**! That drives `freq[x]` negative and corrupts `distinct` permanently. Expanding first temporarily grows $[5, 6] \to [1, 6]$ (always a valid non-empty interval!) before shrinking $[1, 6] \to [1, 2]$.

## 2. Block-Level Lazy Square-Root Decomposition

When queries are **online** with range updates (e.g., add `val` to $A[l \dots r]$ and query $\sum_{i=l}^r A[i]$), divide $A$ into blocks of size $B \approx \lfloor \sqrt{N} \rfloor$ storing:
- `block_sum[b]`: true sum of all elements in block `b` (including lazy additions),
- `lazy[b]`: uniform pending value added to every element in block `b`.

An interval $[l, r]$ decomposes into:
1. At most $B$ individual elements in the partial left block (push `lazy` or add `a[i] + lazy[b]` directly),
2. At most $N / B$ **full blocks** handled in $O(1)$ each (`lazy[b] += val; block_sum[b] += val * len_b`),
3. At most $B$ individual elements in the partial right block.

Both range add and range sum run in $O(\sqrt{N})$ time with minimal code.

## 3. Heavy-Light Vertex Degree Splitting ($O(M\sqrt{M})$ Triangles)

Square-root thinking also shines on graphs! Consider counting all triangles $(u, v, w)$ in a simple undirected graph with $N$ vertices and $M$ edges.

**Orientation trick:** Orient every undirected edge $\{u, v\}$ from the endpoint of **smaller degree** to **larger degree** (breaking ties by smaller vertex ID: `(deg[u], u) < (deg[v], v)`):
1. The oriented graph is a strict DAG.
2. **Key Lemma:** Every vertex $u$ has out-degree $d^+(u) \le \sqrt{2M}$!
   - *Proof:* Every out-neighbor $v$ of $u$ has $\deg(v) \ge \deg(u) \ge d^+(u)$. Summing total degrees over all $d^+(u)$ out-neighbors gives:
   $$(d^+(u))^2 \le \sum_{u \to v} \deg(v) \le \sum_{w \in V} \deg(w) = 2M \implies d^+(u) \le \sqrt{2M}$$
3. Every undirected triangle $\{u, v, w\}$ becomes a unique directed pattern $u \to v$, $v \to w$, $u \to w$.
4. **Algorithm:** For each vertex $u$, mark all out-neighbors `mark[v] = u`. Then for each out-neighbor $v$ of $u$, iterate over out-neighbors $w$ of $v$; if `mark[w] == u`, increment `triangles += 1`!
5. **Exact work:** Each directed edge $u \to v$ visits $d^+(v) \le \sqrt{2M}$ edges, so total time is $\sum_{(u \to v)} d^+(v) \le M\sqrt{2M} = O(M\sqrt{M})$!

## 4. Worked Dry Run (Mo's Algorithm: Distinct Values)

Array $A = [1, 2, 1, 3, 2, 1]$ ($N = 6$), $Q = 4$ queries, $B = \lfloor 6 / \sqrt{4} \rfloor = 3$:
- Queries: $q_0 = [0, 2]$, $q_1 = [1, 5]$, $q_2 = [3, 5]$, $q_3 = [2, 3]$.
- Blocks: $q_0, q_1, q_3$ are in block $0$ (`0 // 3 = 0`, even $\implies$ sort by $R$ ascending); $q_2$ is in block $1$ (`3 // 3 = 1`, odd $\implies$ sort by $R$ descending).
- Sorted order: $q_0 = [0, 2]$, $q_3 = [2, 3]$, $q_1 = [1, 5]$, $q_2 = [3, 5]$.

Initial state: `l = 0, r = -1`, `freq = {1:0, 2:0, 3:0}`, `distinct = 0`:

| Query | Expand Steps | Shrink Steps | Window $[l, r]$ | `freq[1, 2, 3]` | `distinct` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $q_0 = [0, 2]$ | `r: -1->2` add `1, 2, 1` | none | $[0, 2]$ | `[2, 1, 0]` | $2$ |
| $q_3 = [2, 3]$ | `r: 2->3` add `3` | `l: 0->2` rem `1, 2` | $[2, 3]$ | `[1, 0, 1]` | $2$ |
| $q_1 = [1, 5]$ | `l: 2->1` add `2`; `r: 3->5` add `2, 1` | none | $[1, 5]$ | `[2, 2, 1]` | $3$ |
| $q_2 = [3, 5]$ | none | `l: 1->3` rem `2, 1` | $[3, 5]$ | `[1, 1, 1]` | $3$ |

Every single step preserves $l \le r + 1$ and valid non-negative frequencies!

## 5. Implementation (Python 3 / PyPy3)

```python
import math
import sys


def mo_distinct_queries(arr: list[int], queries: list[tuple[int, int]]) -> list[int]:
    """Answer offline distinct-element count queries on inclusive [l, r] ranges."""
    n, q = len(arr), len(queries)
    if q == 0:
        return []
    # Coordinate-compress so frequency table is a fast dense list
    uniq = sorted(set(arr))
    comp = {v: i for i, v in enumerate(uniq)}
    a = [comp[v] for v in arr]

    block = max(1, int(n / math.sqrt(q)))
    order = list(range(q))
    order.sort(key=lambda i: (
        queries[i][0] // block,
        queries[i][1] if (queries[i][0] // block) % 2 == 0 else -queries[i][1],
    ))

    freq = [0] * len(uniq)
    distinct = 0
    ans = [0] * q
    cur_l, cur_r = 0, -1

    for idx in order:
        ql, qr = queries[idx]
        # EXPAND first
        while cur_l > ql:
            cur_l -= 1
            v = a[cur_l]
            if freq[v] == 0:
                distinct += 1
            freq[v] += 1
        while cur_r < qr:
            cur_r += 1
            v = a[cur_r]
            if freq[v] == 0:
                distinct += 1
            freq[v] += 1
        # SHRINK second
        while cur_l < ql:
            v = a[cur_l]
            freq[v] -= 1
            if freq[v] == 0:
                distinct -= 1
            cur_l += 1
        while cur_r > qr:
            v = a[cur_r]
            freq[v] -= 1
            if freq[v] == 0:
                distinct -= 1
            cur_r -= 1
        ans[idx] = distinct
    return ans


class LazySqrtSum:
    """Online O(sqrt(N)) range-add and range-sum decomposition."""

    def __init__(self, arr: list[int]):
        self.n = len(arr)
        self.b = max(1, math.isqrt(self.n))
        self.a = list(arr)
        num_blocks = (self.n + self.b - 1) // self.b
        self.block_sum = [0] * num_blocks
        self.lazy = [0] * num_blocks
        for i, val in enumerate(arr):
            self.block_sum[i // self.b] += val

    def range_add(self, l: int, r: int, delta: int) -> None:
        b = self.b
        bl, br = l // b, r // b
        if bl == br:
            for i in range(l, r + 1):
                self.a[i] += delta
            self.block_sum[bl] += delta * (r - l + 1)
            return
        left_end = (bl + 1) * b
        for i in range(l, left_end):
            self.a[i] += delta
        self.block_sum[bl] += delta * (left_end - l)
        for blk in range(bl + 1, br):
            self.lazy[blk] += delta
            self.block_sum[blk] += delta * b
        for i in range(br * b, r + 1):
            self.a[i] += delta
        self.block_sum[br] += delta * (r - br * b + 1)

    def range_sum(self, l: int, r: int) -> int:
        b = self.b
        bl, br = l // b, r // b
        total = 0
        if bl == br:
            laz = self.lazy[bl]
            for i in range(l, r + 1):
                total += self.a[i] + laz
            return total
        laz_l = self.lazy[bl]
        for i in range(l, (bl + 1) * b):
            total += self.a[i] + laz_l
        for blk in range(bl + 1, br):
            total += self.block_sum[blk]
        laz_r = self.lazy[br]
        for i in range(br * b, r + 1):
            total += self.a[i] + laz_r
        return total


def count_triangles(n: int, edges: list[tuple[int, int]]) -> int:
    """Count triangles in an undirected simple graph in O(M * sqrt(M))."""
    deg = [0] * n
    for u, v in edges:
        deg[u] += 1
        deg[v] += 1
    dag = [[] for _ in range(n)]
    for u, v in edges:
        if (deg[u], u) < (deg[v], v):
            dag[u].append(v)
        else:
            dag[v].append(u)
    mark = [-1] * n
    triangles = 0
    for u in range(n):
        for v in dag[u]:
            mark[v] = u
        for v in dag[u]:
            for w in dag[v]:
                if mark[w] == u:
                    triangles += 1
    return triangles


def main():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n, q = data[0], data[1]
    arr = data[2:2 + n]
    queries = []
    idx = 2 + n
    for _ in range(q):
        queries.append((data[idx], data[idx + 1]))
        idx += 2
    sys.stdout.write("\n".join(map(str, mo_distinct_queries(arr, queries))) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
6 4
1 2 1 3 2 1
0 2
1 5
3 5
2 3
```

Example output:

```text
2
3
3
2
```

## 6. Common Pitfalls

- **Shrinking before expanding in Mo's algorithm:** Always run both expansion loops (`cur_l > ql`, `cur_r < qr`) before both shrink loops (`cur_l < ql`, `cur_r > qr`), or `freq` can become negative when jumping across disjoint intervals.
- **Forgetting `cur_l = 0, cur_r = -1` initialization:** Initializing `cur_r = 0` claims index `0` is already in the window even though `freq[a[0]]` is still `0`! Starting at `[0, -1]` represents the genuinely empty interval.
- **Using a Python `dict` for `freq` inside Mo's loop:** Dictionary hashing adds a huge constant factor inside $O(N\sqrt{Q})$ pointer moves. Coordinate-compress `arr` once up front so `freq` is a plain `list[int]`.
- **Same-block bug in Lazy Sqrt Decomposition:** If `l` and `r` lie in the same block (`bl == br`), running the left-partial + right-partial loops without an `if bl == br` branch double-counts the entire block!
- **Duplicate edges in triangle counting:** Heavy-light orientation assumes a simple graph; deduplicate undirected edges first if input may contain parallel edges.

## 7. Complexity Summary

| Algorithm / Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Mo's Algorithm ($N$ elements, $Q$ queries, $B = \lfloor N/\sqrt{Q} \rfloor$) | $O((N + Q)\log Q + N\sqrt{Q})$ | $O(N + Q)$ |
| Lazy Sqrt Decomposition (build) | $O(N)$ | $O(N)$ |
| Lazy Sqrt Decomposition (range add / range sum) | $O(\sqrt{N})$ | $O(1)$ per op |
| Heavy-Light Degree-Oriented Triangle Counting | $O(M\sqrt{M})$ | $O(N + M)$ |
