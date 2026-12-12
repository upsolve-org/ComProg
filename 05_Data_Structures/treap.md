# Treaps

A treap is a sequence you can cut and glue in $O(\log n)$. It moves, removes and reverses whole blocks, which neither an array nor a segment tree can do quickly.

## 1. A Tree with Random Priorities

Each node holds one element and a random priority. The tree keeps two rules:

- The elements read from left to right give the sequence.
- A parent has a higher priority than its children.

Because the priorities are random, the tree has the shape of a random search tree. Its expected depth is $O(\log n)$ for any input.

## 2. Split and Merge

Two short functions do everything:

- `split(t, k)` cuts the sequence into its first $k$ elements and the rest.
- `merge(a, b)` glues two sequences together. The root with the higher priority stays on top.

To work on elements $l \dots r$, split twice, change the middle part, and merge the three parts again.

## 3. Lazy Reversal

To reverse a block, swap the children of every node in it. Do not do that at once. Put a flag on the root of the block, and push the flag down when you go below that node, as in a lazy segment tree.

The program starts with $1, 2, \dots, n$. Each query `l r` reverses that block. It prints the final sequence.

```python
import random
import sys


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, q = data[0], data[1]
    # Node v holds the value v. Node 0 is the empty tree.
    left = [0] * (n + 1)
    right = [0] * (n + 1)
    size = [0] + [1] * n
    flip = [False] * (n + 1)
    priority = [random.random() for _ in range(n + 1)]

    def push(v):
        if flip[v]:
            left[v], right[v] = right[v], left[v]
            flip[left[v]] = not flip[left[v]]
            flip[right[v]] = not flip[right[v]]
            flip[v] = False

    def split(v, k):
        """Return the first k elements, and the rest."""
        if not v:
            return 0, 0
        push(v)
        left_size = size[left[v]]
        if k <= left_size:
            a, left[v] = split(left[v], k)
            size[v] = size[left[v]] + 1 + size[right[v]]
            return a, v
        right[v], b = split(right[v], k - left_size - 1)
        size[v] = size[left[v]] + 1 + size[right[v]]
        return v, b

    def merge(a, b):
        if not a or not b:
            return a or b
        if priority[a] > priority[b]:
            push(a)
            right[a] = merge(right[a], b)
            size[a] = size[left[a]] + 1 + size[right[a]]
            return a
        push(b)
        left[b] = merge(a, left[b])
        size[b] = size[left[b]] + 1 + size[right[b]]
        return b

    root = 0
    for v in range(1, n + 1):
        root = merge(root, v)
    for i in range(2, 2 + 2 * q, 2):
        l, r = data[i], data[i + 1]
        rest, after = split(root, r)
        before, block = split(rest, l - 1)
        flip[block] = not flip[block]
        root = merge(merge(before, block), after)

    out, path, v = [], [], root
    while path or v:
        while v:
            push(v)
            path.append(v)
            v = left[v]
        v = path.pop()
        out.append(v)
        v = right[v]
    print(*out)


main()
```

Example input:

```text
6 2
2 5
1 3
```

Example output:

```text
4 5 1 3 2 6
```

## 4. What Else It Can Do

- **Insert or delete at any position:** split and merge around it.
- **Move a block:** cut it out and glue it in elsewhere.
- **Sum or minimum of a range:** keep the value for the whole subtree in each node and update it together with the size.
- **An ordered set:** split by value instead of by position.

## 5. Do You Need It?

If you only need "how many elements are smaller than $x$", use an ordered set, or a Fenwick tree on sorted values. If only the final sequence matters and there are few queries, follow each position backwards through the queries instead.

## 6. Complexity

Each split and merge takes $O(\log n)$ on average. Building by merging one element at a time takes $O(n \log n)$. A treap in Python is too slow for $10^5$ queries, so use C++ there.
