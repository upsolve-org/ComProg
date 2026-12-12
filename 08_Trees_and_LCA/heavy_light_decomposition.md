# Heavy-light decomposition

A segment tree answers questions about a range of an array. Heavy-light decomposition cuts a tree into chains, so that a path in the tree becomes a few ranges of one array.

## 1. The Cut

For each vertex, call the child with the largest subtree its **heavy** child. Following heavy children gives chains. Every other edge is **light**.

When you go down a light edge, the subtree size drops to less than half. So any path from the root crosses at most $\log_2 n$ light edges, and any path in the tree touches $O(\log n)$ chains.

## 2. Positions

Give each vertex a position so that every chain takes consecutive places: visit the heavy child first. Each subtree also becomes one range, so subtree queries come for free.

## 3. A Path Query

While $u$ and $v$ are on different chains, take the one whose chain starts deeper, answer for the range from the top of its chain to it, and jump to the parent of the top. When both are on the same chain, answer for the range between them.

The program keeps a value on each vertex. Query `1 v x` sets the value of $v$, and query `2 u v` prints the largest value on the path from $u$ to $v$.

```python
import sys


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n, q = next(data), next(data)
    value = [next(data) for _ in range(n)]
    adj = [[] for _ in range(n)]
    for _ in range(n - 1):
        u, v = next(data) - 1, next(data) - 1
        adj[u].append(v)
        adj[v].append(u)

    parent, depth = [-1] * n, [0] * n
    size, heavy = [1] * n, [-1] * n
    order = [0]
    for u in order:
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                depth[v] = depth[u] + 1
                order.append(v)
    for v in reversed(order[1:]):
        p = parent[v]
        size[p] += size[v]
        if heavy[p] == -1 or size[v] > size[heavy[p]]:
            heavy[p] = v

    top, pos = [0] * n, [0] * n
    count = 0
    for u in order:                      # start a chain at the root and below light edges
        if parent[u] != -1 and heavy[parent[u]] == u:
            continue
        v = u
        while v != -1:
            top[v] = u
            pos[v] = count
            count += 1
            v = heavy[v]

    tree = [0] * (2 * n)
    for v in range(n):
        tree[n + pos[v]] = value[v]
    for i in range(n - 1, 0, -1):
        tree[i] = max(tree[2 * i], tree[2 * i + 1])

    def range_max(l, r):                 # both ends included
        best = float("-inf")
        l += n
        r += n + 1
        while l < r:
            if l & 1:
                best = max(best, tree[l])
                l += 1
            if r & 1:
                r -= 1
                best = max(best, tree[r])
            l //= 2
            r //= 2
        return best

    out = []
    for _ in range(q):
        kind, a, b = next(data), next(data), next(data)
        if kind == 1:
            i = n + pos[a - 1]
            tree[i] = b
            while i > 1:
                i //= 2
                tree[i] = max(tree[2 * i], tree[2 * i + 1])
            continue
        u, v = a - 1, b - 1
        best = float("-inf")
        while top[u] != top[v]:
            if depth[top[u]] < depth[top[v]]:
                u, v = v, u
            best = max(best, range_max(pos[top[u]], pos[u]))
            u = parent[top[u]]
        if pos[u] > pos[v]:
            u, v = v, u
        out.append(max(best, range_max(pos[u], pos[v])))
    print(*out, sep="\n")


main()
```

Example input:

```text
5 4
1 5 2 4 3
1 2
1 3
3 4
3 5
2 2 4
2 4 5
1 3 9
2 2 4
```

Example output:

```text
5
4
9
```

In the final range, the vertex with the smaller position is the lowest common ancestor. So this also answers LCA queries, without extra memory.

## 4. Values on Edges

Store the value of an edge at its lower vertex. On the final chain, skip the topmost vertex, because its edge leads out of the path.

## 5. When You Do Not Need It

- If no values change, binary lifting is shorter.
- If you only ask for sums on paths and change single vertices, an Euler tour with a Fenwick tree works in $O(\log n)$.

Use heavy-light decomposition when values change and you need a maximum, or when a whole path changes at once.

## 6. Complexity

Building takes $O(n)$. A path query takes $O(\log^2 n)$: $O(\log n)$ chains, with one segment tree query each.
