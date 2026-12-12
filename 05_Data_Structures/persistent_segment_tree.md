# Persistent segment trees

A persistent structure keeps every old version. After each change you can still ask questions about the past, and you do not pay for a full copy.

## 1. Copy Only the Path

A change to one element of a segment tree touches only the nodes from the root to one leaf, about $\log_2 n$ of them. Instead of changing them, create new copies. The new copies point to the old nodes for everything that stayed the same. The new root is the new version, and the old root still shows the old one.

Nodes need explicit links to their children now, because the rule "children are $2i$ and $2i + 1$" no longer works.

## 2. The K-th Smallest in a Range

Build one version per position. Version $i$ counts how often each value appears among the first $i$ elements. Then version $r$ minus version $l - 1$ holds the counts for the range $l \dots r$, as with prefix sums.

Walk down both versions at the same time. If the left child holds at least $k$ elements, go left. Otherwise subtract them from $k$ and go right.

The program reads an array and queries `l r k`, and prints the $k$-th smallest element of each range.

```python
import sys


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, q = data[0], data[1]
    a = data[2:2 + n]
    values = sorted(set(a))
    place = {x: i for i, x in enumerate(values)}
    left, right, count = [0], [0], [0]   # node 0 is the empty tree

    def insert(old, p):
        """Return the root of a copy with one more element at position p."""
        root = len(count)
        l, r = 0, len(values)
        while True:
            node = len(count)
            count.append(count[old] + 1)
            left.append(left[old])
            right.append(right[old])
            if r - l == 1:
                return root
            mid = (l + r) // 2
            if p < mid:
                old, r = left[old], mid
                left[node] = node + 1
            else:
                old, l = right[old], mid
                right[node] = node + 1

    roots = [0]
    for x in a:
        roots.append(insert(roots[-1], place[x]))

    out = []
    for i in range(2 + n, 2 + n + 3 * q, 3):
        start, end, k = data[i:i + 3]
        u, v = roots[start - 1], roots[end]
        l, r = 0, len(values)
        while r - l > 1:
            mid = (l + r) // 2
            in_left = count[left[v]] - count[left[u]]
            if k <= in_left:
                u, v, r = left[u], left[v], mid
            else:
                k -= in_left
                u, v, l = right[u], right[v], mid
        out.append(values[l])
    print(*out, sep="\n")


main()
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

Node 0 stands for an empty tree: it counts nothing, and both of its children are itself. That saves building an empty first version.

## 3. More Uses

- **How many elements of a range are at most $x$?** Walk the same two versions.
- **How many different values are in a range?** Build the versions by position, and keep a 1 only at the last appearance of each value so far.
- **The same on a tree path:** build each vertex's version from its parent's. Combine the versions of $u$, $v$, their lowest common ancestor and its parent.

## 4. Alternatives

If all queries are known in advance, you can often sort them and use one ordinary Fenwick tree. That is shorter and needs less memory. Use persistence when each query depends on the answer before it.

## 5. Complexity

Each version adds $O(\log n)$ nodes, so $n$ versions need $O(n \log n)$ memory: about 4 million nodes for $n = 2 \times 10^5$. Each query takes $O(\log n)$.

In Python this takes several seconds at $2 \times 10^5$ queries, so use C++ when the limit is tight.
