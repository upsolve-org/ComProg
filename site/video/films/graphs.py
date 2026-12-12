import heapq
from collections import deque

from kit import *


class GraphTraversalGuide(Film):
    places = {1: (-5.6, 1.2), 2: (-3.9, 1.9), 3: (-3.9, 0.2), 4: (-2.1, 1.9), 5: (-2.1, 0.2), 6: (-0.5, 1.1)}
    links = [(1, 2), (1, 3), (2, 4), (3, 5), (2, 3), (4, 6), (5, 6)]

    def s0(self):
        g = Graph(self.places, self.links)
        lists = {u: Row(f"{u}:", 1.6, 2.1 - 0.75 * (u - 1), 0.6, 0.55) for u in self.places}
        yield "A graph, and one empty list per vertex", g.show(), [r.show() for r in lists.values()]
        for u, v in self.links[:3]:
            yield f"Edge {u}-{v}: add {v} to list {u}, and {u} to list {v}", g.edge(u, v), lists[u].push(v, "on"), lists[v].push(u, "on")
        yield 1
        yield "A 6 x 6 matrix would store 36 entries for 7 edges", [r.mark(i, "idle") for r in lists.values() for i in range(len(r.items))]
        for u, v in self.links[3:5]:
            yield f"Lists store only real edges: {u}-{v}", g.edge(u, v), lists[u].push(v, "on"), lists[v].push(u, "on")
        yield 2
        for u, v in self.links[5:]:
            yield f"Undirected {u}-{v}: both lists change", g.edge(u, v), lists[u].push(v, "on"), lists[v].push(u, "on")
        yield "A directed edge 1 -> 2 would go into list 1 only", lists[1].mark(0, "warn"), lists[2].mark(0, "dim"), g.edge(1, 2, AMBER)

    def s1(self):
        g = Graph(self.places, self.links)
        q = Row("queue", -6.4, -1.4)
        c = Code(["push start, dist = 0", "while queue not empty:", "  u = pop front", "  for v in adj[u]:", "    if v not seen:", "      seen, dist[v] = dist[u]+1", "      push v"], 1.3, 1.9, width=5.4)
        dist = {1: 0}
        adj = {u: sorted([b for a, b in self.links if a == u] + [a for a, b in self.links if b == u]) for u in self.places}
        yield "Start at vertex 1 with distance 0", g.show(), c.show(), q.show()
        yield "Vertex 1 enters the queue", g.mark(1, "warn"), g.tag(1, 0), q.push(1, "warn"), c.at(0)
        todo, order = deque([1]), 0
        while todo:
            u = todo.popleft()
            order += 1
            if order == 2:
                yield 1
            if order == 4:
                yield 2
            new = [v for v in adj[u] if v not in dist]
            yield f"Pop {u}: distance {dist[u]}", q.pop(0), g.mark(u, "on"), c.at(2)
            for v in new:
                dist[v] = dist[u] + 1
                todo.append(v)
                yield f"{v} is new: mark it now, distance {dist[v]}", g.edge(u, v), g.mark(v, "warn"), g.tag(v, dist[v]), q.push(v, "warn"), c.at(5)
            if not new:
                yield f"Every neighbor of {u} is already marked, so nothing is added twice", c.at(4)
        yield "Each tag is the fewest edges from vertex 1", c.at(1)

    def s2(self):
        places = {1: (-5.6, 1.6), 2: (-4.0, 2.0), 3: (-2.4, 1.6), 4: (-4.0, 0.2), 5: (-2.4, 0.2), 6: (-0.4, 2.0), 7: (-0.4, 0.4)}
        links = [(1, 2), (2, 3), (1, 4), (4, 5), (3, 5), (6, 7)]
        g = Graph(places, links, tag_at={1: (0, -0.62), 4: (0, -0.62), 5: (0, -0.62), 7: (0, -0.62)})
        st = Row("stack", -6.4, -1.5)
        v = Vars(["components", "conflict"], 1.8, 1.8)
        adj = {u: sorted([b for a, b in links if a == u] + [a for a, b in links if b == u]) for u in places}
        yield "Follow one path as far as it goes, then back up", g.show(), st.show(), v.set(components=0)
        color, count, steps = {}, 0, 0
        for root in places:
            if root in color:
                continue
            count += 1
            color[root] = 0
            stack = [root]
            yield f"Vertex {root} is unseen: component {count}", g.mark(root, "on"), g.tag(root, 0, GREEN), st.push(root), v.set(components=count)
            while stack:
                u = stack[-1]
                nxt = next((w for w in adj[u] if w not in color), None)
                steps += 1
                if steps == 3:
                    yield 1
                if steps == 6:
                    yield 2
                if nxt is None:
                    stack.pop()
                    yield f"{u} has no unseen neighbor: pop it", st.pop()
                else:
                    color[nxt] = 1 - color[u]
                    stack.append(nxt)
                    yield f"Go {u} -> {nxt}, color {color[nxt]}", g.edge(u, nxt), g.mark(nxt, "on" if color[nxt] == 0 else "blue"), g.tag(nxt, color[nxt], GREEN if color[nxt] == 0 else BLUE), st.push(nxt)
        bad = [(a, b) for a, b in links if color[a] == color[b]]
        for a, b in bad:
            yield f"{a} and {b} share a color: the cycle is odd, so not bipartite", g.edge(a, b, RED), v.set(conflict=f"{a}-{b}")

    def s3(self):
        rows, cols = 4, 7
        sources = [(0, 0), (3, 5)]
        dist = {s: 0 for s in sources}
        todo = deque(sources)
        grid = Grid([[" "] * cols for _ in range(rows)], -2.9, 0.75, 0.82, 0.7)
        yield "Two sources share one grid", grid.show()
        yield "Seed both at distance 0 before the loop starts", [grid.set(*s, 0, "on") for s in sources]
        while todo:
            r, c = todo.popleft()
            for a, b in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= a < rows and 0 <= b < cols and (a, b) not in dist:
                    dist[a, b] = dist[r, c] + 1
                    todo.append((a, b))
        for d in range(1, max(dist.values()) + 1):
            ring = [k for k in dist if dist[k] == d]
            yield f"Wave {d}: each cell is reached by its nearest source first", [grid.set(*k, d, ["on", "warn", "blue", "violet", "idle"][d % 5]) for k in ring]
        yield 1
        q = Row("deque", 0.6, -1.9, 0.95)
        yield "0-1 BFS: the deque stays sorted by distance", q.show(), q.push("A:2"), q.push("B:3")
        yield "Pop A at distance 2", q.pop(0)
        yield "A -0-> C stays at distance 2: push to the front", q.push("C:2", "on", front=True)
        yield "A -1-> D becomes distance 3: push to the back", q.push("D:3", "warn")
        yield "So the front is always the closest vertex, with no heap", q.mark(0, "on")


class TopoSortGuide(Film):
    places = {1: (-5.6, 1.9), 2: (-5.6, 0.1), 3: (-3.5, 1.0), 4: (-1.4, 1.9), 5: (-1.4, 0.1), 6: (0.7, 1.0)}
    links = [(1, 3), (2, 3), (3, 4), (3, 5), (4, 6), (5, 6)]

    def s0(self):
        names = {1: "shirt", 2: "pants", 3: "belt", 4: "tie", 5: "shoes", 6: "go"}
        places = {k: (x + 2.4, y + 0.4) for k, (x, y) in self.places.items()}
        g = Graph(places, self.links, directed=True, r=0.5, labels=names)
        yield "Each arrow means: this must come before that", g.show()
        order = [1, 2, 3, 4, 5, 6]
        line_ = Row("order", -5.6, -1.9, 1.05)
        yield "Line them up so every arrow points forward", line_.show()
        for u in order[:3]:
            yield f"{names[u]}: everything before it is done", line_.push(names[u], "on"), g.mark(u, "on")
        yield 1
        for u in order[3:]:
            yield f"{names[u]}: everything before it is done", line_.push(names[u], "on"), g.mark(u, "on")
        yield 2
        back = CurvedArrow([places[6][0], places[6][1] - 0.55, 0], [places[3][0], places[3][1] - 0.55, 0], angle=-1.0, color=RED, stroke_width=6)
        yield "Add an arrow from go back to belt", Create(back), line_.clear()
        yield "belt waits for go, and go waits for belt: a cycle", g.mark([3, 4, 5, 6], "bad")
        yield "No order can satisfy a cycle", [g.edge(u, v, RED) for u, v in self.links[2:]]

    def s1(self):
        g = Graph(self.places, self.links, directed=True)
        deg = {u: sum(v == u for _, v in self.links) for u in self.places}
        q, out = Row("queue", -6.4, -1.2), Row("order", -6.4, -2.1)
        c = Code(["push all with indegree 0", "while queue not empty:", "  u = pop, append to order", "  for v after u:", "    indegree[v] -= 1", "    if 0: push v", "order shorter than V: cycle"], 1.9, 1.9, width=4.9)
        yield "The number beside a vertex is its indegree", g.show(), [g.tag(u, d, AMBER) for u, d in deg.items()], c.show()
        ready = deque(u for u in self.places if not deg[u])
        yield f"{list(ready)} wait for nothing: push them", q.show(), out.show(), [q.push(u, "warn") + g.mark(u, "warn") for u in ready], c.at(0)
        yield 1
        while ready:
            u = ready.popleft()
            yield f"Pop {u} and add it to the order", q.pop(0), out.push(u, "on"), g.mark(u, "on"), c.at(2)
            change, pushed = [], []
            for a, b in self.links:
                if a == u:
                    deg[b] -= 1
                    change += g.edge(a, b) + g.tag(b, deg[b], AMBER)
                    if not deg[b]:
                        ready.append(b)
                        pushed.append(b)
            if change:
                yield f"Its arrows are used up{': ' + str(pushed) + ' reach 0, push' if pushed else ''}", change, [q.push(b, "warn") + g.mark(b, "warn") for b in pushed], c.at(5 if pushed else 4)
        yield 2
        yield "All 6 were emitted, so there is no cycle", c.at(6), [out.mark(i, "on") for i in range(6)]
        yield "With a cycle, its vertices would never reach indegree 0"

    def s2(self):
        places = {5: (-5.6, 1.9), 2: (-5.6, 0.1), 1: (-3.5, 1.9), 4: (-3.5, 0.1), 3: (-1.4, 1.0), 6: (0.7, 1.0)}
        links = [(5, 1), (2, 4), (1, 3), (4, 3), (3, 6)]
        g = Graph(places, links, directed=True)
        deg = {u: sum(v == u for _, v in links) for u in places}
        fifo, heap, out = Row("ready (heap)", -6.4, -1.2, title_w=2.5), None, Row("order", -6.4, -2.1, title_w=2.5)
        v = Vars(["smallest"], 2.6, 1.6)
        yield "Each arrow means: this comes before that", g.show()
        yield "Several orders are valid: 5 2 1 4 3 6 is one of them", fifo.show(), out.show()
        yield "We want the one with the smallest labels first", v.set(smallest="?")
        ready = sorted(u for u in places if not deg[u])
        yield f"Ready now: {ready}, kept in sorted order", [fifo.push(u, "warn") + g.mark(u, "warn") for u in ready]
        yield 1
        while ready:
            u = ready.pop(0)
            yield f"Pop the smallest ready label: {u}", fifo.pop(0), out.push(u, "on"), g.mark(u, "on"), v.set(smallest=u)
            for a, b in links:
                if a == u:
                    deg[b] -= 1
                    if deg[b]:
                        yield f"{b} still waits for another vertex", g.edge(a, b)
                    else:
                        k = sum(x < b for x in ready)
                        ready.insert(k, b)
                        yield f"{b} is ready: insert it in position", g.edge(a, b), fifo.insert(k, b, "warn"), g.mark(b, "warn")
        yield 2
        yield "Each push and pop costs O(log n) instead of O(1)"
        yield "Result: the first order in the dictionary sense", [out.mark(i, "blue") for i in range(6)]

    def s3(self):
        g = Graph({k: (x + 1.2, y - 0.1) for k, (x, y) in self.places.items()}, self.links, directed=True, r=0.42)
        ways = {u: 0 for u in self.places}
        ways[1] = ways[2] = 1
        longest = {u: 0 for u in self.places}
        row = Cells([1, 2, 3, 4, 5, 6], -0.6, -2.0, name="topo order", index=False)
        yield "Walk the order once, left to right", g.show(), row.show()
        yield "ways[v] = number of paths that reach v", [g.tag(u, ways[u]) for u in ways]
        yield 1
        for u in range(1, 7):
            yield f"Vertex {u} is final: {ways[u]} path{'s' if ways[u] != 1 else ''}", row.mark(u - 1, "on"), g.mark(u, "on")
            push = []
            for a, b in self.links:
                if a == u:
                    ways[b] += ways[u]
                    longest[b] = max(longest[b], longest[u] + 1)
                    push += g.edge(a, b) + g.tag(b, ways[b])
            if push:
                yield f"Push {ways[u]} along each outgoing arrow", push
        yield 2
        yield f"{ways[6]} paths reach 6, because every source was finished first", g.mark(6, "warn")
        yield f"Use max instead of + and you get the longest path: {longest[6]} edges", [g.tag(u, longest[u], AMBER) for u in longest]


class DijkstraGuide(Film):
    places = {1: (-5.9, 0.9), 2: (-3.9, 2.0), 3: (-3.9, -0.2), 4: (-1.6, 2.0), 5: (-1.6, -0.2)}
    links = [(1, 2, 4), (1, 3, 1), (3, 2, 2), (2, 4, 5), (3, 5, 7), (5, 4, 1), (2, 5, 3)]
    below = {3: (0, -0.65), 5: (0, -0.65)}

    def run(self):
        """Yields (u, d, stale, [(v, w, nd, better)]) for each pop."""
        dist = {u: float("inf") for u in self.places}
        dist[1] = 0
        heap = [(0, 1)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                yield u, d, True, []
                continue
            out = []
            for a, b, w in self.links:
                if a == u:
                    better = d + w < dist[b]
                    out.append((b, w, d + w, better, dist[b]))
                    if better:
                        dist[b] = d + w
                        heapq.heappush(heap, (dist[b], b))
            yield u, d, False, out

    def s0(self):
        g = Graph(self.places, self.links, directed=True, tag_at=self.below)
        yield "Every weight is zero or more", g.show()
        yield "The goal: the cheapest total from vertex 1 to every vertex", [g.edge(a, b, AMBER, 5) for a, b, _ in self.links]
        yield 1
        yield "Distance to the start is 0", [g.edge(a, b, LINE, 4) for a, b, _ in self.links], g.mark(1, "on"), g.tag(1, 0, GREEN)
        yield "Everything else starts at infinity", [g.tag(u, "inf", SOFT) for u in (2, 3, 4, 5)]
        yield 2
        t = [note("via 3: 1", 2.6, 1.6, 28, GREEN, left=True), note("via 2: 4 + more", 2.6, 0.8, 28, RED, left=True)]
        yield "Vertex 3 is the closest one not finished: distance 1", g.edge(1, 3), g.tag(3, 1, GREEN), g.mark(3, "warn"), g.tag(2, 4, AMBER), show(t[0])
        yield "Any detour through 2 already costs at least 4", g.edge(1, 2, RED), show(t[1])
        yield "So 1 is final for vertex 3", g.mark(3, "on")

    def s1(self):
        g = Graph(self.places, self.links, directed=True, tag_at=self.below)
        h = Row("heap", -6.5, -1.9, 1.15)
        c = Code(["pop smallest (d, u)", "if d > dist[u]: skip", "for each edge u -> v:", "  push (d + w, v) if better"], 1.2, 1.9, width=5.4)
        dist = {1: 0}
        items = [(0, 1)]
        yield "The heap holds (distance, vertex) pairs", g.show(), g.tag(1, 0, GREEN), h.show(), c.show()
        yield "Start with (0, 1)", h.push("0,1", "warn"), c.at(0)
        for k, (u, d, stale, out) in enumerate(self.run()):
            if k == 1:
                yield 1
            items.remove((d, u))
            if stale:
                yield 2
                yield f"({d}, {u}) is stale: dist[{u}] is already {dist[u]}, so skip it", h.pop(0), c.at(1)
                continue
            yield f"Pop ({d}, {u}): vertex {u} is final", h.pop(0), g.mark(u, "on"), c.at(0)
            for v, w, nd, better, _ in out:
                if better:
                    dist[v] = nd
                    items.append((nd, v))
                    items.sort()
                    yield f"{d} + {w} = {nd} is shorter for {v}: push ({nd}, {v})", g.edge(u, v), g.tag(v, nd, AMBER), h.insert(items.index((nd, v)), f"{nd},{v}", "warn"), c.at(3)

    def s2(self):
        g = Graph(self.places, self.links, directed=True, tag_at=self.below)
        calc = None
        dist = {1: 0}
        yield "Each vertex keeps the best distance found so far", g.show()
        yield "Only the start is known", g.tag(1, 0, GREEN), [g.tag(u, "inf", SOFT) for u in (2, 3, 4, 5)]
        tests = 0
        for u, d, stale, out in self.run():
            if stale:
                continue
            for v, w, nd, better, old in out:
                tests += 1
                if tests == 2:
                    yield 1
                if tests == 5:
                    yield 2
                new = note(f"{d} + {w} = {nd}  {'<' if better else '>='}  {'inf' if old == float('inf') else old}", 1.6, 1.4, 34, GREEN if better else RED, left=True)
                yield (f"Edge {u} -> {v}: {'shorter, update and push' if better else 'not shorter, leave it alone'}",
                       hide(calc) if calc is not None else [], show(new), g.mark(u, "on"), g.edge(u, v, GREEN if better else RED), g.tag(v, nd, GREEN) if better else [])
                calc = new

    def s3(self):
        top = {("A", 0): (-5.6, 1.6), ("B", 0): (-2.8, 1.6), ("C", 0): (0, 1.6), ("D", 0): (2.8, 1.6)}
        low = {(k, 1): (x, -0.9) for (k, _), (x, _) in top.items()}
        w = [("A", "B", 8), ("B", "C", 6), ("C", "D", 9)]
        links = [((a, k), (b, k), c) for a, b, c in w for k in (0, 1)] + [((a, 0), (b, 1), c // 2) for a, b, c in w]
        g = Graph({**top, **low}, links, directed=True, r=0.42, labels={k: k[0] for k in [*top, *low]}, tag_at={k: (0, -0.72) for k in low})
        upper = [p for k in top for p in g.nodes[k].parts] + [m for (a, b), m in [*g.edges.items(), *g.weights.items()] if a[1] == b[1] == 0]
        lower = [p for k in low for p in g.nodes[k].parts] + [m for (a, b), m in [*g.edges.items(), *g.weights.items()] if a[1] == b[1] == 1]
        cross = [m for (a, b), m in [*g.edges.items(), *g.weights.items()] if a[1] != b[1]]
        names = [note("coupon unused", 5.2, 1.6, 22, SOFT), note("coupon used", 5.2, -0.9, 22, SOFT)]
        yield "One coupon halves one edge. Where should it go?", show(*upper, names[0])
        yield "Copy the graph: a second layer means the coupon is spent", show(*lower, names[1])
        yield 1
        yield "Using the coupon is an edge down to the second layer, at half price", show(*cross)
        dist, parent = {("A", 0): 0}, {}
        heap = [(0, ("A", 0))]
        seen = []
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist.get(u, 1e9):
                continue
            seen.append((u, d))
            for a, b, c in links:
                if a == u and d + c < dist.get(b, 1e9):
                    dist[b], parent[b] = d + c, a
                    heapq.heappush(heap, (d + c, b))
        for u, d in seen:
            yield f"{u[0]} with the coupon {'used' if u[1] else 'unused'}: cost {d}", g.mark(u, "on"), g.tag(u, d)
        yield 2
        u = ("D", 1)
        while u in parent:
            yield f"Walk the parents back: {u[0]} came from {parent[u][0]}", g.edge(parent[u], u, AMBER), g.mark(u, "warn")
            u = parent[u]
        yield f"Best cost is {dist['D', 1]}, with the coupon on the most expensive edge", g.mark(("A", 0), "warn")
