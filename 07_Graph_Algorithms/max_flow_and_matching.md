# Network flow and matching

Think of edges as pipes with a capacity. How much water can go from a source $s$ to a sink $t$? Many problems that mention neither water nor pipes turn into this question.

## 1. The Idea

Find a path from $s$ to $t$ with room left on every edge, and push as much as fits. For each edge you use, add the same amount of room in the opposite direction. That lets a later path undo a bad choice. When no path is left, the flow is as large as possible.

## 2. Dinic's Algorithm

Repeat until $t$ cannot be reached:

1. Run a BFS from $s$ and give each vertex its distance.
2. Run depth-first searches that only go to vertices one step farther. Keep a pointer for each vertex so that a dead edge is never tried twice.

The program reads $n$, $m$ and $m$ directed edges with capacities. It prints the maximum flow from vertex 1 to vertex $n$.

```python
import sys
from collections import deque


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]
    adj = [[] for _ in range(n)]
    to, room = [], []
    for i in range(m):
        u, v, capacity = data[2 + 3 * i:5 + 3 * i]
        adj[u - 1].append(len(to))
        to.append(v - 1)
        room.append(capacity)
        adj[v - 1].append(len(to))
        to.append(u - 1)
        room.append(0)

    s, t = 0, n - 1
    flow = 0
    while True:
        dist = [-1] * n
        dist[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for i in adj[u]:
                if room[i] and dist[to[i]] == -1:
                    dist[to[i]] = dist[u] + 1
                    queue.append(to[i])
        if dist[t] == -1:
            break

        at = [0] * n
        path = []                        # edges from s to the current vertex
        u = s
        while True:
            if u == t:
                pushed = min(room[i] for i in path)
                for i in path:
                    room[i] -= pushed
                    room[i ^ 1] += pushed
                flow += pushed
                path, u = [], s
            elif at[u] < len(adj[u]):
                i = adj[u][at[u]]
                if room[i] and dist[to[i]] == dist[u] + 1:
                    path.append(i)
                    u = to[i]
                else:
                    at[u] += 1
            elif path:
                u = to[path.pop() ^ 1]   # dead end: step back
                at[u] += 1
            else:
                break
    print(flow)


main()
```

Example input:

```text
4 5
1 2 3
1 3 2
2 3 5
2 4 2
3 4 3
```

Example output:

```text
5
```

Edges are stored in pairs, so the opposite of edge `i` is always `i ^ 1`.

## 3. Minimum Cut

A cut is a set of edges whose removal separates $s$ from $t$. The smallest total capacity of a cut equals the maximum flow. To find one, take the vertices you can still reach from $s$ at the end. The cut consists of the edges that leave this set.

## 4. Matching

You have workers and jobs, and each worker can do some of the jobs. To pair up as many as possible, connect $s$ to every worker, every worker to the jobs they can do, and every job to $t$, all with capacity 1. The maximum flow is the number of pairs. On such graphs Dinic's algorithm takes $O(m \sqrt{n})$.

In any graph with two sides:

- the smallest set of vertices that touches every edge has the same size as the largest matching;
- the largest set of vertices with no edge between them has size $n$ minus the largest matching.

## 5. How to Recognize a Flow Problem

- Small limits, with $n$ up to a few hundred or a few thousand.
- Each item is used a limited number of times.
- You choose a set to keep, and pay for every pair that gets separated. That is a minimum cut.
- A limit on a vertex: split it into an "in" and an "out" vertex joined by an edge with that capacity.

## 6. Complexity

Dinic's algorithm takes $O(n^2 m)$ in the worst case. In practice it is far faster. Python is slow for flow, so write large cases in C++.
