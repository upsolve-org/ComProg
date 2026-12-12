# Segment tree with lazy updates

A plain segment tree changes one element at a time. When an update touches a whole range, write it down at a few nodes and push it further only when you must.

## 1. The Idea

Each node stores two things:

- the answer for its range, always up to date;
- a **pending** update that its children have not heard about yet.

An update visits the same $O(\log n)$ nodes a query would. At a node fully inside the range, change its answer, add to its pending update, and stop. Before going below a node, push its pending update to both children and clear it.

The program handles `1 l r x`, which adds $x$ to every element of a range, and `2 l r`, which prints the sum of a range.

```python
import sys


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n, q = next(data), next(data)
    total = [0] * (4 * n)
    pending = [0] * (4 * n)

    # Nodes cover l, ..., r - 1.
    def push(node, l, mid, r):
        x = pending[node]
        if x:
            total[2 * node] += x * (mid - l)
            pending[2 * node] += x
            total[2 * node + 1] += x * (r - mid)
            pending[2 * node + 1] += x
            pending[node] = 0

    def add(node, l, r, start, end, x):
        if start <= l and r <= end:
            total[node] += x * (r - l)
            pending[node] += x
            return
        mid = (l + r) // 2
        push(node, l, mid, r)
        if start < mid:
            add(2 * node, l, mid, start, end, x)
        if end > mid:
            add(2 * node + 1, mid, r, start, end, x)
        total[node] = total[2 * node] + total[2 * node + 1]

    def query(node, l, r, start, end):
        if start <= l and r <= end:
            return total[node]
        mid = (l + r) // 2
        push(node, l, mid, r)
        answer = 0
        if start < mid:
            answer += query(2 * node, l, mid, start, end)
        if end > mid:
            answer += query(2 * node + 1, mid, r, start, end)
        return answer

    for i in range(n):
        add(1, 0, n, i, i + 1, next(data))
    out = []
    for _ in range(q):
        kind, l, r = next(data), next(data), next(data)
        if kind == 1:
            add(1, 0, n, l - 1, r, next(data))
        else:
            out.append(query(1, 0, n, l - 1, r))
    print(*out, sep="\n")


main()
```

Example input:

```text
5 4
1 2 3 4 5
2 1 5
1 2 4 10
2 1 3
2 4 5
```

Example output:

```text
15
26
19
```

## 2. What to Define

For any pair of update and query you need three rules:

1. How does an update change the answer of a whole node? For "add $x$" and "sum", add $x$ times the length.
2. How do two pending updates combine? For "add", they add up.
3. What does "no update" look like? For "add", it is 0.

| Update | Query | Effect on a node |
|---|---|---|
| add $x$ | sum | $+\ x \cdot \text{length}$ |
| add $x$ | maximum | $+\ x$ |
| set to $x$ | sum | $x \cdot \text{length}$ |
| flip bits | number of ones | $\text{length} - \text{ones}$ |

## 3. Two Kinds of Updates Together

With both "set" and "add", the order matters. A new "set" erases a pending "add". A new "add" on top of a pending "set" changes the value that will be set. Write this rule on paper before you code it.

## 4. Common Bugs

- Forgetting to push before going down, in the query as well as in the update.
- Using a value as the "no update" mark that is also a legal update, such as 0 for "set to 0".
- Forgetting to multiply by the length.
- Sums that overflow 32 bits.

## 5. Do You Need It?

If all updates come before all queries, a difference array is enough. For "add to a range, read a sum", two Fenwick trees are shorter and faster.

## 6. Complexity

Each operation takes $O(\log n)$. The tree needs about $4n$ nodes.

Python is too slow for this tree at $2 \times 10^5$ updates and queries. Use C++ for limits that large.
