# Centroid decomposition

Divide and conquer on an array splits it in the middle. A tree has a middle too. Splitting there lets you count or search over all paths quickly.

## 1. The Centroid

The centroid is a vertex whose removal leaves no piece larger than half of the tree. Every tree has one. To find it, start anywhere and keep walking into the piece that is larger than half, until there is none.

## 2. The Method

1. Find the centroid $c$.
2. Handle every path that passes through $c$.
3. Remove $c$ and repeat in each remaining piece.

Every path is handled exactly once: at the first centroid that lies on it. Because the size at least halves each time, each vertex takes part in at most $\log_2 n + 1$ rounds.

## 3. Counting Paths of Length $k$

For a fixed centroid, collect the distances from it, one piece at a time. A vertex at distance $d$ pairs with every earlier vertex at distance $k - d$. Update the counts only after the whole piece is done. Otherwise you would pair two vertices of the same piece, whose path does not go through the centroid.

The program reads $n$, $k$ and the edges, and prints the number of pairs of vertices at distance exactly $k$.

```python
import sys


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, k = data[0], data[1]
    adj = [[] for _ in range(n)]
    for i in range(n - 1):
        u, v = data[2 + 2 * i] - 1, data[3 + 2 * i] - 1
        adj[u].append(v)
        adj[v].append(u)

    removed = [False] * n
    parent, size, depth = [0] * n, [0] * n, [0] * n

    def collect(s, came_from, d):
        """List a piece starting at s, parents before children."""
        order = [s]
        parent[s] = came_from
        depth[s] = d
        for u in order:
            for v in adj[u]:
                if v != parent[u] and not removed[v]:
                    parent[v] = u
                    depth[v] = depth[u] + 1
                    order.append(v)
        return order

    answer = 0
    count = [0] * (n + 1)
    pieces = [0]
    while pieces:
        order = collect(pieces.pop(), -1, 0)
        total = len(order)
        for u in reversed(order):
            size[u] = 1 + sum(size[v] for v in adj[u] if v != parent[u] and not removed[v])
            if 2 * size[u] >= total:     # the deepest such vertex is a centroid
                centroid = u
                break

        removed[centroid] = True
        count[0] = 1
        deepest = 0
        for start in adj[centroid]:
            if removed[start]:
                continue
            piece = collect(start, centroid, 1)
            for v in piece:
                if depth[v] <= k:
                    answer += count[k - depth[v]]
            for v in piece:
                count[depth[v]] += 1
            deepest = max(deepest, depth[piece[-1]])
            pieces.append(start)
        for d in range(deepest + 1):
            count[d] = 0
    print(answer)


main()
```

Example input:

```text
5 2
1 2
2 3
3 4
2 5
```

Example output:

```text
4
```

After each centroid, clear only the counts you used. Clearing the whole array each time would cost $O(n^2)$.

## 4. The Centroid Tree

Let the parent of each centroid be the centroid of the round before. The new tree has depth at most $\log_2 n$. For any two vertices, the path between them goes through their lowest common ancestor in this new tree.

This answers questions such as "how far is the nearest red vertex?" while colors change. Each vertex updates its $O(\log n)$ ancestors, and a query looks at the same ancestors.

## 5. Practical Advice

- Mark removed centroids in an array, and skip them in every search.
- Use a loop instead of recursion for the searches. The pieces can be long paths.

## 6. Complexity

Each round looks at every vertex once, so the total is $O(n \log n)$.
