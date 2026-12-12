import heapq
from collections import deque

from kit import *

INF = float("inf")


def show_number(x):
    return "inf" if x == INF else x


class BellmanFloydGuide(Film):
    places = {"S": (-5.8, 0.5), "A": (-3.4, 1.8), "B": (-3.4, -0.8), "C": (-0.8, 1.8), "D": (-0.8, -0.8)}

    def s0(self):
        links = [("C", "D", 2), ("B", "A", -3), ("A", "C", 1), ("S", "A", 4), ("S", "B", 5)]
        at = {"S": (-0.1, 0.7), "A": (-0.2, 0.72), "B": (0, -0.72), "C": (0, 0.72), "D": (0, -0.72)}
        g = Graph(self.places, links, directed=True, tag_at=at)
        v = Vars(["round", "changes"], 1.6, 1.9, size=34)
        table = [note(f"{a} -> {b}  {w:+d}", 1.6 + 2.5 * (i // 3), 0.3 - 0.6 * (i % 3), 28, INK, left=True) for i, (a, b, w) in enumerate(links)]
        d = dict.fromkeys(self.places, INF)
        d["S"] = 0
        yield "One edge here costs -3", g.show(), g.edge("B", "A", RED)
        yield "Dijkstra would fix A at 4, but S -> B -> A costs 2", g.mark("A", "bad")
        yield "So never call a vertex final. Just try all edges again", g.mark("A", "idle"), [g.tag(u, show_number(x)) for u, x in d.items()], show(*table)
        yield 1
        for k in range(1, 5):
            n = 0
            moves = []
            for a, b, w in links:
                if d[a] + w < d[b]:
                    d[b] = d[a] + w
                    n += 1
                    moves += [(a, b)]
            if k == 4:
                yield 2
            touched = {b for _, b in moves}
            yield (f"Round {k}: {', '.join(f'{b} = {d[b]}' for b in sorted(touched))}" if n else f"Round {k}: no change, so stop early"), v.set(round=k, changes=n), [g.edge(a, b, GREEN if (a, b) in moves else LINE, 8 if (a, b) in moves else 4) for a, b, _ in links], [g.tag(b, d[b]) for b in sorted(touched)], [g.mark(u, "on" if u in touched else "idle") for u in self.places]
            if n == 0:
                break
        yield "5 vertices need at most 4 rounds", [g.mark(u, "blue") for u in self.places]

    def s1(self):
        places = {"S": (-6.0, 0.5), "A": (-4.0, 0.5), "B": (-2.3, 1.9), "C": (-2.3, -0.9), "D": (0.2, 1.9), "E": (2.2, 0.5), "F": (0.2, -0.9)}
        links = [("S", "A", 1), ("A", "B", 2), ("B", "C", -5), ("C", "A", 1), ("B", "D", 3), ("D", "E", 1), ("S", "F", 4)]
        places["F"] = (-5.0, -1.9)
        at = {"F": (0.85, 0), "A": (-0.2, 0.7), "C": (0, -0.7)}
        g = Graph(places, links, directed=True, tag_at=at)
        total = note("2 - 5 + 1 = -2", 3.3, 2.0, 34, RED, left=True)
        yield "Look at the loop A -> B -> C -> A", g.show(), g.mark(["A", "B", "C"], "warn")
        yield "Once around costs -2", show(total), [g.edge(u, v, RED) for u, v in (("A", "B"), ("B", "C"), ("C", "A"))]
        yield "Around again and again: always cheaper. Round V still improves", g.mark(["A", "B", "C"], "bad")
        yield 1
        q = Row("queue", 0.8, -1.9, 0.75, 0.65, size=28)
        yield "Put the vertices that improved in round V in a queue", q.show(), [q.push(u, "bad") for u in "ABC"]
        yield "Walk forward from them", q.clear(), q.push("D", "bad"), g.mark("D", "bad"), g.edge("B", "D", RED)
        yield "E is reachable from the loop too", q.clear(), q.push("E", "bad"), g.mark("E", "bad"), g.edge("D", "E", RED)
        yield 2
        yield "All of these have no shortest path", q.clear(), [g.tag(u, "-inf", RED) for u in "ABCDE"]
        yield "F is not behind the loop, so its answer is fine", g.mark("F", "on"), g.tag("F", 4, GREEN)

    def s2(self):
        places = {0: (-5.8, 1.6), 1: (-2.8, 1.6), 2: (-2.8, -1.0), 3: (-5.8, -1.0)}
        links = [(0, 1, 3), (1, 2, 4), (2, 3, 1), (3, 0, 7), (0, 2, 9)]
        g = Graph(places, links, directed=True)
        d = [[0 if i == j else INF for j in range(4)] for i in range(4)]
        for a, b, w in links:
            d[a][b] = w
        t = Grid([[show_number(x) for x in row] for row in d], 2.6, 0.5, 1.1, 0.8, rows_at=range(4), cols_at=range(4), size=30)
        yield "Distances between every pair", g.show()
        yield "Row = from, column = to. Start with the edges", t.show(), t.mark([(i, i) for i in range(4)], "dim")
        yield "inf means: no path known yet"
        yield "Now allow one more middle vertex at a time"
        for k in range(4):
            if k == 0:
                yield 1
            if k == 3:
                yield 2
            change = []
            for i in range(4):
                for j in range(4):
                    if d[i][k] + d[k][j] < d[i][j]:
                        d[i][j] = d[i][k] + d[k][j]
                        change.append((i, j))
            yield f"k = {k}: paths may now pass through {k}", g.mark(list(places), "idle"), g.mark(k, "warn"), t.only([(k, j) for j in range(4)] + [(i, k) for i in range(4)], "warn")
            yield (f"{len(change)} cell{'s' if len(change) != 1 else ''} improve{'s' if len(change) == 1 else ''}: d[i][{k}] + d[{k}][j]" if change else "Nothing improves"), [t.set(i, j, d[i][j], "on") for i, j in change]

    def s3(self):
        yield from self.negative()
        yield 1
        a = [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 1]]
        t = Grid(a, -4.0, 0.1, 0.95, 0.8, rows_at=range(4), cols_at=range(4), size=30)
        left = note("can i reach j?", -4.0, 2.4, 28, SOFT)
        yield "Same three loops, new question: can i reach j?", t.show(), show(left), show(note("use OR and AND", -4.0, -2.2, 28, AMBER))
        for k in range(1, 3):
            new = []
            for i in range(4):
                for j in range(4):
                    if not a[i][j] and a[i][k] and a[k][j]:
                        a[i][j] = 1
                        new.append((i, j))
            yield f"Through {k}: more pairs become 1", [t.set(i, j, 1, "on") for i, j in new]
        g = Graph({"i": (0.8, 0.6), "k": (3.2, 1.8), "j": (5.6, 0.6)}, [("i", "k", 8), ("k", "j", 5), ("i", "j", 3)])
        yield "Widest path: the narrowest edge decides", g.show(), g.edge("i", "k"), g.edge("k", "j"), show(note("use max and min", 3.2, -2.2, 28, AMBER))
        yield "max(3, min(8, 5)) = 5", show(note("max(3, min(8, 5)) = 5", 3.2, -0.9, 32, GREEN))

    def negative(self):
        d = [[0, 2, INF], [INF, 0, -5], [1, INF, 0]]
        for k in range(3):
            for i in range(3):
                for j in range(3):
                    d[i][j] = min(d[i][j], d[i][k] + d[k][j])
        assert all(d[i][i] < 0 for i in range(3))
        places = {0: (-5.4, 0.2), 1: (-3.6, 1.8), 2: (-1.8, 0.2)}
        g = Graph(places, [(0, 1, 2), (1, 2, -5), (2, 0, 1)], directed=True)
        t = Grid(d, 3.0, 0.6, 1.2, 0.95, rows_at=range(3), cols_at=range(3), size=32)
        yield "After the three loops, look at the diagonal", g.show(), t.show()
        yield "d[i][i] should be 0: staying put is free", t.mark([(i, i) for i in range(3)], "warn")
        yield "Here it is negative: a round trip that costs less than 0", t.mark([(i, i) for i in range(3)], "bad")
        yield "So vertices 0, 1 and 2 are on a negative cycle", g.mark([0, 1, 2], "bad"), [g.edge(u, v, RED) for u, v in ((0, 1), (1, 2), (2, 0))]
        yield t.hide(), hide(*[p for i in g.nodes.values() for p in i.parts], *g.edges.values(), *g.weights.values())


class MstGuide(Film):
    places = {"A": (-6.0, 0.6), "B": (-4.2, 1.9), "C": (-4.2, -0.8), "D": (-1.8, 1.9), "E": (-1.8, -0.8), "F": (0.0, 0.6)}
    links = [("A", "B", 4), ("A", "C", 2), ("B", "C", 1), ("B", "D", 7), ("C", "E", 8), ("D", "E", 3), ("D", "F", 6), ("E", "F", 5)]

    def kruskal(self):
        comp = {k: k for k in self.places}
        for u, v, w in sorted(self.links, key=lambda e: e[2]):
            a, b = comp[u], comp[v]
            if a != b:
                comp = {k: a if x == b else x for k, x in comp.items()}
            yield u, v, w, a != b

    def s0(self):
        g = Graph(self.places, self.links)
        v = Vars(["edges", "total"], 1.8, 1.8, size=34)
        tree = [(a, b, w) for a, b, w, ok in self.kruskal() if ok]
        yield "Six towns, and the price of each road", g.show()
        yield "Keep everyone connected for the lowest total price"
        yield f"Five roads are enough: {sum(w for *_, w in tree)}", [g.edge(a, b) for a, b, _ in tree], v.set(edges=5, total=sum(w for *_, w in tree))
        yield 1
        yield "Remove the road B-D: two groups remain", g.mark(["A", "B", "C"], "blue"), g.mark(["D", "E", "F"], "violet"), g.edge("B", "D", RED)
        yield "Only B-D (7) and C-E (8) cross between the groups", g.edge("B", "D", AMBER), g.edge("C", "E", AMBER)
        yield "The cheapest crossing road is always safe to take: 7", g.edge("B", "D"), g.edge("C", "E", LINE, 4)
        yield "Adding A-B instead closes a loop A-B-C", g.mark(["D", "E", "F"], "idle"), g.mark(["A", "B", "C"], "bad"), g.edge("A", "B", RED)
        yield "and the most expensive road in a loop is useless", g.edge("A", "B", LINE, 4), g.mark(["A", "B", "C"], "idle")

    def s1(self):
        g = Graph(self.places, self.links)
        order = sorted(self.links, key=lambda e: e[2])
        lst = [Item(f"{u}-{v}  {w}", 2.6 + 2.3 * (i // 4), 1.9 - 0.75 * (i % 4), 2.0, 0.62, "idle", 28) for i, (u, v, w) in enumerate(order)]
        v = Vars(["total"], 1.7, -1.6, size=36)
        yield "Sort the roads by price", g.show(), [i.show() for i in lst]
        yield "Cheapest first", v.set(total=0)
        color = {k: k for k in self.places}
        total = 0
        taken = 0
        shades = {"A": "blue", "B": "blue", "D": "violet", "C": "blue", "E": "violet", "F": "violet"}
        for i, (a, b, w) in enumerate(order):
            if taken == 5:
                break
            if i == 1:
                yield 1
            ca, cb = color[a], color[b]
            if ca == cb:
                yield f"{a} and {b} are already together: skip", lst[i].mark("bad"), g.edge(a, b, RED)
                continue
            color = {k: ca if x == cb else x for k, x in color.items()}
            total += w
            taken += 1
            if taken == 5:
                yield 2
            members = [k for k in color if color[k] == ca]
            yield f"{a}-{b} joins two groups: take it", lst[i].mark("on"), g.edge(a, b), v.set(total=total), [g.mark(m, "on" if taken == 5 else shades[ca]) for m in members]
        yield "Five roads taken: stop"

    def s2(self):
        g = Graph(self.places, self.links)
        h = Row("heap", -6.4, -2.1, 1.25, 0.65, size=26)
        v = Vars(["total"], 1.8, 1.8, size=36)
        c = Code(["push start with price 0", "pop the cheapest road", "already inside? skip", "add the town and its roads"], 1.6, 0.9, width=5.2, gap=0.5)
        adj = {k: [] for k in self.places}
        for a, b, w in self.links:
            adj[a].append((w, b))
            adj[b].append((w, a))
        yield "Grow one group from A", g.show(), h.show(), v.set(total=0), c.show()
        inside, heap, total, n = set(), [(0, "A", "")], 0, 0
        while heap and len(inside) < 6:
            w, u, p = heapq.heappop(heap)
            first = not p
            if u in inside:
                yield f"{p}-{u} ({w}) leads inside: skip", h.pop(0), c.at(2)
                continue
            inside.add(u)
            total += w
            n += 1
            if n == 3:
                yield 1
            if n == 5:
                yield 2
            new = [(x, b, u) for x, b in adj[u] if b not in inside]
            for e in new:
                heapq.heappush(heap, e)
            heap.sort()
            yield (f"Start: A is inside" if first else f"Cheapest road out: {p}-{u} for {w}"), ([] if first else [h.pop(0), g.edge(p, u)]), g.mark(u, "on"), v.set(total=total), c.at(0 if first else 1)
            if new and len(inside) < 6:
                yield f"Add the roads from {u}", h.clear(), [h.push(f"{b}:{x}", "warn" if i == 0 else "idle") for i, (x, b, _) in enumerate(heap)], c.at(3)

    def s3(self):
        g = Graph(self.places, self.links)
        tree = [(a, b, w) for a, b, w, ok in self.kruskal() if ok]
        yield "The finished tree", g.show(), [g.edge(a, b) for a, b, _ in tree], [g.edge(a, b, "#2E2E2E", 3) for a, b, w in self.links if (a, b, w) not in tree]
        yield "From A to F: the largest road on the way is 7", [g.edge(a, b, AMBER) for a, b in (("A", "C"), ("B", "C"), ("B", "D"), ("D", "E"), ("E", "F"))], g.mark(["A", "F"], "warn")
        yield "Every other route has to use a 7 or an 8", show(note("largest on the way: 7", 1.2, 1.8, 30, AMBER, left=True))
        yield 1
        yield "Skip the last merge and you get two clusters", [g.edge(a, b) for a, b in (("A", "C"), ("B", "C"), ("D", "E"), ("E", "F"))], g.edge("B", "D", RED)
        yield "6 towns, 4 roads: 2 groups", g.cut("B", "D"), g.mark(["A", "B", "C"], "blue"), g.mark(["D", "E", "F"], "violet")
        yield "The cheapest way to build exactly two groups", show(note("2 + 1 + 3 + 5 = 11", 1.2, 1.1, 30, GREEN, left=True))
        yield 2
        yield "Count the roads at the end", show(note("need V - 1 = 5", 1.2, 0.2, 30, INK, left=True))
        yield "Fewer than 5 means: no spanning tree exists", show(note("got 4: not connected", 1.2, -0.4, 30, RED, left=True))


class BridgesGuide(Film):
    places = {1: (-5.8, 1.7), 2: (-5.8, -0.6), 3: (-4.0, 0.55), 4: (-1.8, 0.55), 5: (0.0, 1.7), 6: (0.0, -0.6)}
    links = [(1, 2), (2, 3), (1, 3), (3, 4), (4, 5), (5, 6), (4, 6)]
    at = {1: (0, 0.7), 2: (0, -0.7), 3: (0, 0.7), 4: (0, 0.7), 5: (0, 0.7), 6: (0, -0.7)}

    def run(self, root=1):
        adj = {u: sorted([b for a, b in self.links if a == u] + [a for a, b in self.links if b == u]) for u in self.places}
        tin, low_, events, kids = {}, {}, [], {}

        def go(u, p):
            tin[u] = low_[u] = len(tin) + 1
            events.append(("enter", u, p, tin[u], low_[u]))
            for v in adj[u]:
                if v == p:
                    continue
                if v in tin:
                    if tin[v] < low_[u]:
                        low_[u] = tin[v]
                        events.append(("back", u, v, tin[u], low_[u]))
                else:
                    kids.setdefault(u, []).append(v)
                    go(v, u)
                    if low_[v] < low_[u]:
                        low_[u] = low_[v]
                        events.append(("up", u, v, tin[u], low_[u]))
        go(root, 0)
        return tin, low_, events, kids

    def s0(self):
        g = Graph(self.places, self.links, tag_at=self.at)
        *_, events, _ = self.run()
        yield "Walk the graph, numbering vertices as we meet them", g.show(), show(note("tag: tin / low", 2.0, 1.9, 30, SOFT, left=True))
        for k, (kind, u, v, t, l) in enumerate(events):
            if k == 4:
                yield 1
            if k == 8:
                yield 2
            if kind == "enter":
                yield f"Enter {u} at time {t}" + (f", by the tree edge {v}-{u}" if v else ""), g.mark(u, "on"), (g.edge(v, u) if v else []), g.tag(u, f"{t}/{l}")
            elif kind == "back":
                yield f"{u} also touches {v}, seen at time {l}: low[{u}] = {l}", g.edge(u, v, AMBER), g.tag(u, f"{t}/{l}", AMBER)
            else:
                yield f"Back in {u}: its child {v} can reach time {l}, so {u} can too", g.tag(u, f"{t}/{l}", AMBER)
        yield "Never count the edge we came in by", show(note("amber: an edge back up", 2.0, 1.3, 28, AMBER, left=True))

    def ready(self, **more):
        tin, low_, _, kids = self.run()
        g = Graph(self.places, self.links, tag_at=self.at, **more)
        tags = [g.tag(u, f"{tin[u]}/{low_[u]}") for u in tin]
        return g, tags, tin, low_

    def s1(self):
        g, tags, tin, low_ = self.ready()
        yield "Every vertex now has its time and its low value", g.show(), tags, show(note("tag: tin / low", 2.0, 1.9, 30, SOFT, left=True))
        yield f"Edge 2-3: low[3] = {low_[3]} is not above tin[2] = {tin[2]}", g.edge(2, 3, AMBER), g.mark([2, 3], "warn")
        yield "3 can climb past 2 another way: not a bridge", g.edge(2, 3, LINE, 4), g.edge(1, 3), g.mark([2, 3], "idle")
        yield 1
        yield f"Edge 3-4: low[4] = {low_[4]} > tin[3] = {tin[3]}", g.edge(1, 3, LINE, 4), g.edge(3, 4, RED), g.mark([4, 5, 6], "bad")
        yield "Nothing in the red part has another way out"
        yield "So 3-4 is a bridge", show(note("low[4] > tin[3]: bridge", 1.6, 0.6, 30, RED, left=True))
        yield 2
        yield "Cut it, and the graph falls apart", g.cut(3, 4), g.mark([1, 2, 3], "blue"), g.mark([4, 5, 6], "violet")
        yield "Two separate pieces"

    def s2(self):
        g, tags, tin, low_ = self.ready()
        yield "Now remove a vertex instead of an edge", g.show(), tags
        yield f"Vertex 3, child 4: low[4] = {low_[4]} and tin[3] = {tin[3]}", g.mark(3, "warn"), g.edge(3, 4, AMBER)
        yield "low[4] >= tin[3]: the child cannot get above 3", show(note("low[child] >= tin[u]", 2.0, 1.9, 30, AMBER, left=True))
        yield "Equal is enough: reaching u itself does not help once u is gone"
        yield 1
        yield "Remove 3: 1 and 2 lose the rest", g.mark(3, "bad"), [g.edge(*e, "#2E2E2E", 3) for e in ((2, 3), (1, 3), (3, 4))]
        yield "3 is a cut vertex. 4 is one too", g.mark([1, 2], "blue"), g.mark([5, 6], "violet"), g.mark(4, "bad"), show(note("cut vertices: 3 and 4", 2.0, 1.3, 30, RED, left=True))
        yield 2
        yield "The root has nothing above it, so it needs its own rule", g.mark([1, 2, 3, 4, 5, 6], "idle"), g.mark(1, "warn"), [g.edge(*e, LINE, 4) for e in ((2, 3), (1, 3), (3, 4))]
        yield "Root 1 has one tree child, 2: it is not a cut vertex", g.edge(1, 2, GREEN)
        yield "With two or more tree children, it would be", show(note("root: 2+ children", 2.0, 0.7, 30, AMBER, left=True))

    def s3(self):
        places = {1: (-6.0, 1.9), 2: (-6.0, 0.3), 3: (-4.6, 1.1), 4: (-2.8, 1.1), 5: (-1.4, 1.9), 6: (-1.4, 0.3), 7: (-4.6, -0.9)}
        links = [(1, 2), (2, 3), (1, 3), (3, 4), (4, 5), (5, 6), (4, 6), (3, 7)]
        g = Graph(places, links)
        yield "Two bridges here: 3-4 and 3-7", g.show(), g.edge(3, 4, RED), g.edge(3, 7, RED)
        yield "What stays connected without bridges is one group", g.mark([1, 2, 3], "blue"), g.mark([4, 5, 6], "violet"), g.mark(7, "warn")
        b = Graph({"123": (2.4, 1.1), "456": (5.0, 1.1), "7": (2.4, -1.3)}, [("123", "456"), ("123", "7")], r=0.6, size=28)
        yield "Shrink each group to one vertex: the bridges form a tree", b.show(), b.mark("123", "blue"), b.mark("456", "violet"), b.mark("7", "warn")
        yield 1
        yield "From 7 to 5 in the graph", g.mark([7, 5], "on")
        yield "becomes 7 to 456 in the tree", b.edge("123", "7"), b.edge("123", "456")
        yield "Both bridges are on the path: every route needs them", g.edge(3, 4), g.edge(3, 7)
        yield 2
        yield "One more road between 7 and 6 would remove both bridges", Create(g.build_edge(6, 7)), g.edge(6, 7, AMBER)
        yield "Questions about bridges become questions about a tree"


class EulerTourGuide(Film):
    places = {1: (-3.4, 2.1), 2: (-5.0, 0.8), 3: (-1.8, 0.8), 4: (-6.0, -0.5), 5: (-4.0, -0.5), 6: (-2.6, -0.5), 7: (-1.0, -0.5)}
    links = [(1, 2), (1, 3), (2, 4), (2, 5), (3, 6), (3, 7)]
    at = {1: (1.0, 0), 2: (-0.95, 0), 3: (0.95, 0), 4: (0, -0.68), 5: (0, -0.68), 6: (0, -0.68), 7: (0, -0.68)}

    def s0(self):
        g = Graph(self.places, self.links, tag_at=self.at)
        yield "7 vertices, 6 edges, and no loops", g.show()
        yield "Exactly one path from 4 to 7", g.mark([4, 2, 1, 3, 7], "warn"), [g.edge(*e, AMBER) for e in ((2, 4), (1, 2), (1, 3), (3, 7))]
        yield "Take 1 as the root", g.mark(list(self.places), "idle"), g.mark(1, "on"), [g.edge(*e, LINE, 4) for e in self.links]
        yield 1
        for d, level in enumerate(([1], [2, 3], [4, 5, 6, 7])):
            yield f"Depth {d}: {d} step{'s' if d != 1 else ''} from the root", [g.tag(u, f"d{d}") for u in level], g.mark(level, ["on", "blue", "violet"][d])
        yield 2
        yield "Going back up: each leaf has size 1", [g.tag(u, "n=1", AMBER) for u in (4, 5, 6, 7)]
        yield "A parent adds its children, plus itself: 3", [g.tag(u, "n=3", AMBER) for u in (2, 3)]
        yield "The root has all 7", g.tag(1, "n=7", AMBER)

    def s1(self):
        g = Graph(self.places, self.links, tag_at=self.at)
        c = Cells([""] * 7, -2.4, -2.1, 0.95, 0.65, name="tour", size=30)
        yield "Number each vertex when the walk first enters it", g.show(), c.show()
        order = [1, 2, 4, 5, 3, 6, 7]
        for i, u in enumerate(order):
            if i == 3:
                yield 1
            yield f"Enter {u} at time {i}", g.mark(u, "on"), g.tag(u, i, AMBER), c.set(i, u, "on")
        yield "Subtree of 2: vertices 2, 4, 5", g.mark(order, "idle"), c.only((), "idle"), g.mark([2, 4, 5], "blue"), c.mark([1, 2, 3], "blue")
        yield "They sit side by side in the tour: positions 1 to 3", c.frame(1, 3, BLUE)
        yield 2
        yield "Subtree of 3: positions 4 to 6", g.mark([3, 6, 7], "violet"), c.mark([4, 5, 6], "violet"), c.frame(4, 6, VIOLET)
        yield "Add 10 to a whole subtree", show(note("add 10 to positions 4..6", 1.4, 1.9, 28, AMBER, left=True))
        yield "It is just a range update on an array", show(note("Fenwick or segment tree", 1.4, 1.3, 28, GREEN, left=True))

    def s2(self):
        places = {1: (-5.6, 1.8), 2: (-4.2, 0.6), 3: (-2.4, 0.6), 4: (-0.6, 1.8), 5: (-0.6, -0.6), 6: (1.4, -0.6), 7: (-4.2, -1.2), 8: (3.4, -0.6)}
        links = [(1, 2), (2, 3), (3, 4), (3, 5), (5, 6), (2, 7), (6, 8)]
        at = {2: (0.0, 0.7), 7: (0, -0.7), 5: (0, -0.7), 6: (0, -0.7), 8: (0, -0.7)}
        g = Graph(places, links, tag_at=at)

        def bfs(s):
            d, q = {s: 0}, deque([s])
            while q:
                u = q.popleft()
                for a, b in links:
                    for x, y in ((a, b), (b, a)):
                        if x == u and y not in d:
                            d[y] = d[u] + 1
                            q.append(y)
            return d
        yield "Which two vertices are farthest apart?", g.show()
        yield "Trying every start would be slow"
        yield 1
        d = bfs(4)
        yield "Start anywhere, for example at 4", g.mark(4, "warn"), g.tag(4, 0)
        for ring in (1, 2):
            yield f"Distance {ring}", [g.tag(u, x) for u, x in d.items() if x == ring]
        far = max(d, key=d.get)
        yield f"The farthest is {far}, at distance {d[far]}: call it A", [g.tag(u, x) for u, x in d.items() if x > 2], g.mark(4, "idle"), g.mark(far, "on")
        yield 2
        e = bfs(far)
        end = max(e, key=e.get)
        yield f"Measure again from {far}", [g.tag(u, x, AMBER) for u, x in e.items()]
        path = [(6, 8), (5, 6), (3, 5), (2, 3), (1, 2) if end == 1 else (2, 7)]
        yield f"The farthest is now {end}: the longest path has {e[end]} edges", g.mark(end, "on"), [g.edge(*p) for p in path]

    def s3(self):
        places = {1: (-5.8, 1.9), 2: (-5.8, 0.2), 3: (-3.8, 0.9), 4: (-1.8, 1.9), 5: (-1.8, 0.2), 6: (0.2, 1.9), 7: (0.2, 0.2), 8: (-3.8, -1.0)}
        links = [(1, 2), (1, 3), (3, 4), (3, 5), (4, 6), (5, 7), (3, 8)]
        at = {1: (0, 0.7), 2: (0, -0.7), 3: (-0.5, 0.65), 4: (0, 0.7), 5: (0, -0.7), 6: (0, 0.7), 7: (0, -0.7), 8: (0, -0.7)}
        size = {1: 8, 2: 1, 3: 6, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1}
        g = Graph(places, links, tag_at=at)
        yield "8 vertices. Find the one that balances the tree", g.show()
        yield "Removing it must leave pieces of at most 4", show(note("8 / 2 = 4", 2.0, 1.9, 34, AMBER, left=True))
        yield "Root at 1 and count subtree sizes", [g.tag(u, f"n={s}") for u, s in size.items()]
        yield 1
        yield "Start at 1", g.mark(1, "warn")
        yield "Child 3 has 6 vertices, more than 4: step into it", g.mark(1, "idle"), g.mark(3, "warn"), g.edge(1, 3, AMBER)
        yield "Its children have 2, 2 and 1: none above 4", g.mark([4, 5, 8], "blue")
        yield "Stop: 3 is the centroid", g.mark(3, "on")
        yield 2
        yield "Without it, the pieces have 2, 2, 2 and 1 vertices", [g.edge(*e, "#2E2E2E", 3) for e in ((1, 3), (3, 4), (3, 5), (3, 8))], g.mark([1, 2], "warn"), g.mark([4, 6], "blue"), g.mark([5, 7], "violet")
        yield "Every piece is at most half: repeat inside each"


class LcaGuide(Film):
    parent = {1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 4, 7: 5, 8: 6, 9: 7}
    places = {1: (-3.6, 2.2), 2: (-4.4, 1.15), 3: (-2.6, 1.15), 4: (-5.4, 0.1), 5: (-3.4, 0.1), 6: (-5.4, -0.95), 7: (-3.4, -0.95), 8: (-5.4, -2.0), 9: (-3.4, -2.0)}

    def graph(self, **more):
        return Graph(self.places, [(p, v) for v, p in self.parent.items() if p], r=0.36, size=26, **more)

    def up(self, u, steps):
        for _ in range(steps):
            u = self.parent.get(u, 0)
        return u

    def s0(self):
        n = 8
        g = Graph({i: (-5.8 + 1.65 * i, 1.6) for i in range(n)}, [(i, i + 1) for i in range(n - 1)])
        t = Grid([[""] * n for _ in range(3)], 0.0, -1.1, 1.35, 0.72, rows_at=["1", "2", "4"], cols_at=range(n), size=28)
        yield "A path: the parent of 5 is 4, and 0 is the root", g.show()
        yield "For every vertex, store who is 1, 2 and 4 steps up", t.show()
        yield "One step up: the parent", [t.set(0, v, max(0, v - 1), "blue") for v in range(n)]
        yield 1
        yield "Two steps = one step, then one step again", g.mark(6, "warn"), g.mark(5, "blue"), t.mark((0, 6), "warn"), t.mark((0, 5), "warn")
        yield "up2[6] = up1[up1[6]] = up1[5] = 4", g.mark(4, "on"), t.set(1, 6, 4, "on")
        yield "Fill the whole row this way", t.mark([(0, v) for v in range(n)], "idle"), [t.set(1, v, max(0, v - 2), "on") for v in range(n)]
        yield 2
        yield "Four steps = two steps, twice", t.mark([(1, v) for v in range(n)], "blue"), [t.set(2, v, max(0, v - 4), "on") for v in range(n)]
        yield "log n rows of n numbers"

    def s1(self):
        n = 14
        c = Cells(list(range(n)), 0, 1.0, 0.86, 0.75, index=False, size=28)
        v = Vars(["at", "left"], -0.9, -1.2, size=36, gap=0.65)
        yield "Who is 11 steps above vertex 13?", c.show(), c.pin("u", 13, AMBER)
        yield "11 = 8 + 2 + 1", show(note("11 = 1011 in binary", 0, -0.35, 34, GREEN)), v.set(at=13, left=11)
        yield "So three jumps will do", c.mark(13, "warn")
        yield 1
        u, left = 13, 11
        for step in (1, 2, 4, 8):
            if left & step:
                u -= step
                left -= step
                yield f"Bit {step} is on: jump {step}", c.mark(u, "on"), c.pin("u", u, AMBER), v.set(at=u, left=left)
            else:
                yield f"Bit {step} is off: no jump"
        yield 2
        yield "Eleven steps took three jumps", c.frame(2, 12, SOFT)
        yield "For 200,000 vertices: at most 18 jumps"

    def s2(self):
        depth = {}
        for u in self.parent:
            depth[u] = depth[self.parent[u]] + 1 if self.parent[u] else 0
        g = self.graph()
        u, v = 8, 7
        info = Vars(["u", "v", "jump"], 0.6, 1.9, size=36, gap=0.7)
        yield "Where do the paths from 8 and 7 to the root meet?", g.show(), g.mark(8, "warn"), g.mark(7, "blue"), info.set(u=8, v=7)
        yield f"8 has depth {depth[8]}, 7 has depth {depth[7]}", show(*[note(f"depth {d}", -0.9, 2.2 - 1.05 * d, 20, SOFT) for d in range(5)])
        u = self.up(8, 1)
        yield f"Lift 8 by one: now both are at depth {depth[u]}", g.mark(8, "dim"), g.mark(u, "warn"), g.edge(6, 8, AMBER), info.set(u=u)
        yield 1
        yield "6 and 7 are different, so keep going"
        yield 2
        yield "Jump 4: both leave the tree, so the targets match. Too far", info.set(jump=4)
        a, b = self.up(u, 2), self.up(v, 2)
        assert a == b == 2
        yield "Jump 2: both land on 2. The same, so do not jump", info.set(jump=2), g.mark(2, "bad")
        a, b = self.up(u, 1), self.up(v, 1)
        yield f"Jump 1: {a} and {b} differ, so take it", info.set(jump=1, u=a, v=b), g.mark(2, "idle"), g.mark([6, 7], "dim"), g.mark(a, "warn"), g.mark(b, "blue"), g.edge(4, 6, AMBER), g.edge(5, 7, BLUE)
        yield "One step above both is the answer: 2", g.mark(2, "on"), g.edge(2, 4), g.edge(2, 5), show(note("LCA(8, 7) = 2", 0.6, -0.7, 36, GREEN, left=True))

    def s3(self):
        g = self.graph()
        yield "How far is 8 from 9?", g.show(), g.mark([8, 9], "warn")
        yield "Their lowest common ancestor is 2", g.mark(2, "on")
        yield "Climb from 8 to 2: three edges", [g.edge(*e, AMBER) for e in ((6, 8), (4, 6), (2, 4))]
        yield "Go down from 2 to 9: three edges", [g.edge(*e, BLUE) for e in ((2, 5), (5, 7), (7, 9))]
        yield 1
        t = [note("depth[8] = 4", 0.4, 1.9, 32, AMBER, left=True), note("depth[9] = 4", 0.4, 1.3, 32, BLUE, left=True), note("depth[2] = 1", 0.4, 0.7, 32, GREEN, left=True)]
        yield "Both depths count the part above 2", show(*t), g.edge(1, 2, RED)
        yield "so subtract it twice: 4 + 4 - 2 x 1 = 6", show(note("4 + 4 - 2 x 1 = 6", 0.4, -0.1, 38, INK, left=True))
        yield 2
        w = {(2, 4): 3, (4, 6): 1, (6, 8): 5, (2, 5): 2, (5, 7): 4, (7, 9): 2, (1, 2): 7}
        yield "With weights on the edges", show(*[note(x, (self.places[a][0] + self.places[b][0]) / 2 + (-0.35 if b in (4, 6, 8, 2) else 0.35), (self.places[a][1] + self.places[b][1]) / 2, 24, AMBER) for (a, b), x in w.items()])
        yield "use the distance from the root instead of the depth"
        yield "16 + 15 - 2 x 7 = 17", show(note("16 + 15 - 2 x 7 = 17", 0.4, -0.9, 38, GREEN, left=True))
