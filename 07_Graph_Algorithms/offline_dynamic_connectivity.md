# Connectivity when edges come and go

A disjoint set union handles new edges easily, but it cannot remove one. If you may read all queries before answering, there are two ways around this.

## 1. Only Removals: Go Backwards

Read everything, remove all the edges that will be removed, and process the queries from last to first. Each removal becomes an insertion, which is what a disjoint set union does well.

## 2. Both: Split Time into a Tree

Each edge is present from the moment it is added until it is removed. Build a segment tree over time, and put each edge into the $O(\log q)$ nodes that cover its lifetime.

Then walk the tree from the root. On entering a node, join the edges stored there. On leaving it, undo them. At a leaf, exactly the edges that exist at that moment are joined.

## 3. A Disjoint Set That Can Undo

Remember each change on a stack. To undo, restore the last one. This forbids path compression, because it changes too many parents at once. Joining the smaller set into the larger one is enough to keep every `find` at $O(\log n)$.

The program handles three kinds of queries: `+ u v` adds an edge, `- u v` removes it, and `?` asks for the number of connected components.

```python
import sys


def main():
    data = sys.stdin.read().split()
    n, q = int(data[0]), int(data[1])
    tree = [[] for _ in range(4 * q)]
    asked = [False] * q

    def add_edge(start, end, e):
        todo = [(1, 0, q)]
        while todo:
            node, l, r = todo.pop()
            if end <= l or r <= start:
                continue
            if start <= l and r <= end:
                tree[node].append(e)
            else:
                mid = (l + r) // 2
                todo.append((2 * node, l, mid))
                todo.append((2 * node + 1, mid, r))

    since = {}                           # edge -> time it was added
    at = 2
    for i in range(q):
        kind = data[at]
        if kind == "?":
            asked[i] = True
            at += 1
            continue
        u, v = int(data[at + 1]) - 1, int(data[at + 2]) - 1
        at += 3
        e = (min(u, v), max(u, v))
        if kind == "+":
            since[e] = i
        else:
            add_edge(since.pop(e), i, e)
    for e, start in since.items():
        add_edge(start, q, e)

    parent = list(range(n))
    size = [1] * n
    history = []                         # (child, parent) of each join
    out = []

    def find(v):
        while parent[v] != v:
            v = parent[v]
        return v

    def walk(node, l, r):
        before = len(history)
        for u, v in tree[node]:
            a, b = find(u), find(v)
            if a != b:
                if size[a] > size[b]:
                    a, b = b, a
                parent[a] = b
                size[b] += size[a]
                history.append((a, b))
        if r - l == 1:
            if asked[l]:
                out.append(n - len(history))
        else:
            mid = (l + r) // 2
            walk(2 * node, l, mid)
            walk(2 * node + 1, mid, r)
        while len(history) > before:
            a, b = history.pop()
            parent[a] = a
            size[b] -= size[a]

    walk(1, 0, q)
    print(*out, sep="\n")


main()
```

Example input:

```text
3 7
?
+ 1 2
?
+ 2 3
?
- 1 2
?
```

Example output:

```text
3
2
1
2
```

An edge that is never removed lives until the end.

## 4. The Same Trick Elsewhere

This method works for any structure that can add quickly and undo, but cannot delete:

- checking whether a graph has two sides, by storing the parity of the path to the parent;
- a knapsack whose items come and go;
- a set of vectors under XOR.

## 5. Complexity

Each edge goes to $O(\log q)$ nodes, and each join takes $O(\log n)$. The total is $O(q \log q \log n)$.
