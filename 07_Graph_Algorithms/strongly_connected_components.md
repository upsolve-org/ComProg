# Strongly connected components

In a directed graph, two vertices are strongly connected when each one can reach the other. Grouping vertices this way splits the graph into components. Between the components there are no cycles, so the hard graph becomes a simple one.

## 1. Two Searches

Kosaraju's algorithm uses two depth-first searches:

1. Search the graph and write down each vertex when its search finishes.
2. Reverse every edge. Go through the list from the last finished to the first. Each search in the reversed graph collects exactly one component.

It works because the vertex that finishes last lies in a component with no edge coming in from the others. In the reversed graph, a search from it cannot escape into another component.

The program reads a directed graph. It prints the number of components, then the component of each vertex. Components are numbered in topological order.

```python
import sys


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]
    adj = [[] for _ in range(n)]
    rev = [[] for _ in range(n)]
    for i in range(m):
        u, v = data[2 + 2 * i] - 1, data[3 + 2 * i] - 1
        adj[u].append(v)
        rev[v].append(u)

    order = []
    at = [0] * n                         # at[v] = next edge of v to look at
    seen = [False] * n
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        path = [s]
        while path:
            u = path[-1]
            if at[u] == len(adj[u]):
                order.append(u)
                path.pop()
                continue
            v = adj[u][at[u]]
            at[u] += 1
            if not seen[v]:
                seen[v] = True
                path.append(v)

    comp = [0] * n
    count = 0
    for s in reversed(order):
        if comp[s]:
            continue
        count += 1
        comp[s] = count
        todo = [s]
        while todo:
            for v in rev[todo.pop()]:
                if not comp[v]:
                    comp[v] = count
                    todo.append(v)

    print(count)
    print(*comp)


main()
```

Example input:

```text
5 6
1 2
2 3
3 1
3 4
4 5
5 4
```

Example output:

```text
2
1 1 1 2 2
```

Both searches use their own stack, so a path of $2 \times 10^5$ vertices cannot overflow the call stack.

## 2. The Condensed Graph

Turn each component into one vertex, and keep the edges between different components. The result has no cycles, so you can:

- run DP in topological order, for example to find the path that collects the most coins;
- count the components with no incoming edge, which tells you how many starting points you need to reach everything;
- find how many edges to add so that everything becomes strongly connected: the larger of the number of components with no edge in and the number with no edge out, when there is more than one component.

## 3. 2-SAT

Each clause "$a$ or $b$" means "if not $a$, then $b$" and "if not $b$, then $a$". Draw these implications as edges between $2n$ vertices. The clauses can all be true exactly when no variable shares a component with its own negation. With the numbering above, set a variable to true when its component comes after the component of its negation.

## 4. Cycles When Each Vertex Has One Exit

If every vertex has exactly one outgoing edge, a walk must end in a cycle. Move one pointer by one step and another by two. They meet inside the cycle. Put one pointer back at the start, move both by one step, and they meet at the first vertex of the cycle. This is Floyd's algorithm, and it needs no memory for visited vertices.

## 5. Complexity

Two searches take $O(n + m)$ time and memory.
