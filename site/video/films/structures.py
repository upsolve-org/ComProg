from bisect import bisect_left

from kit import *


def low(i):
    return i & -i


class DsuGuide(Film):
    def s0(self):
        places = {1: (-4.6, 1.8), 2: (-5.6, 0.1), 3: (-3.6, 0.1), 4: (-3.6, -1.6), 5: (0.4, 1.8), 6: (-0.6, 0.1), 7: (1.4, 0.1), 8: (4.6, 1.8)}
        g = Graph(places, [(2, 1), (3, 1), (4, 3), (6, 5), (7, 5)], directed=True)
        yield "Eight vertices, no edges: eight separate sets", g.show(edges=False)
        for u, v in ((2, 1), (4, 3), (6, 5)):
            yield f"Join {v} and {u}: {u} now points at {v}", g.show_edge(u, v)
        yield 1
        yield "Join 1 and 3: one root points at the other", g.show_edge(3, 1)
        yield "Join 5 and 7", g.show_edge(7, 5)
        yield "Every arrow leads up to a root, which names the set", g.mark([1, 5, 8], "on")
        yield 2
        yield "Are 4 and 2 together? Follow the arrows", g.mark([4, 2], "warn"), g.edge(4, 3, AMBER), g.edge(3, 1, AMBER), g.edge(2, 1, AMBER)
        yield "Both reach 1: yes", show(note("find(4) = find(2) = 1", -3.2, -2.5, 28, GREEN))
        yield "4 and 7 reach different roots: no", g.mark(7, "bad"), g.edge(7, 5, RED), show(note("find(7) = 5", 2.6, -2.5, 28, RED))

    def s1(self):
        places = {1: (0, 1.9), **{i: (-4.4 + (i - 2) * 2.2, -0.9) for i in range(2, 7)}}
        g = Graph(places, [(2, 1)] + [(i, i - 1) for i in range(3, 7)], directed=True)
        v = Vars(["steps"], 3.6, 1.9, size=34)
        yield "A chain: 6 is five steps from its root", g.show()
        yield "find(6) walks the whole chain", g.mark([6, 5, 4, 3, 2], "warn"), [g.edge(i, i - 1, AMBER) for i in range(3, 7)], g.edge(2, 1, AMBER), v.set(steps=5)
        yield "It ends at the root, 1", g.mark(1, "on")
        yield 1
        for i in (6, 5, 4, 3):
            gone = g.cut(i, i - 1)
            yield f"Point {i} straight at the root", gone, Create(g.build_edge(i, 1)), g.mark(i, "on")
        yield 2
        yield "The chain is now a star", g.mark(2, "on")
        yield "Next time, find(6) takes one step", g.edge(6, 1), v.set(steps=1)

    def s2(self):
        places = {1: (-3.2, 1.9), 2: (-5.6, 0.0), 3: (-4.0, 0.0), 4: (-2.4, 0.0), 5: (-0.8, 0.0), 6: (3.4, 1.9), 7: (3.4, 0.0)}
        g = Graph(places, [(i, 1) for i in (2, 3, 4, 5)] + [(7, 6)], directed=True, tag_at={1: (-1.2, 0), 6: (1.3, 0)})
        yield "Two trees. Each root stores the size of its tree", g.show(), g.tag(1, "size 5"), g.tag(6, "size 2")
        yield "Hanging 1 under 6 would push five vertices deeper", g.mark([1, 2, 3, 4, 5], "bad")
        yield "Hanging 6 under 1 moves only two", g.mark([1, 2, 3, 4, 5], "on"), Create(g.build_edge(6, 1)), g.mark([6, 7], "warn"), g.tag(1, "size 7"), hide(g.tags.pop(6))
        yield 1
        yield "You only go one level deeper when your tree at least doubles"
        sizes = Row("your tree", -6.2, -1.7, 1.15, 0.7, size=28)
        yield "1, 2, 4, 8 ... reaches 200,000 in about 18 doublings", sizes.show()
        yield "So the depth is at most 18", [sizes.push(x, "blue") for x in (1, 2, 4, 8, "...", "2^18")]
        yield 2
        yield "With path compression the trees get flatter still", g.cut(7, 6)
        yield "7 also points straight at the root", Create(g.build_edge(7, 1)), g.mark([6, 7], "on")

    def s3(self):
        places = {1: (-5.4, 1.9), 2: (-6.1, 0.4), 3: (-4.7, 0.4), 4: (-1.6, 1.9), 5: (-1.6, 0.4)}
        g = Graph(places, [(2, 1), (3, 1), (5, 4)], directed=True, labels={1: "a", 2: "b", 3: "c", 4: "d", 5: "e"})
        left = Vars(["size", "min"], -6.2, -1.0, size=28, gap=0.5)
        right = Vars(["size", "min"], -2.4, -1.0, size=28, gap=0.5)
        yield "Each root can carry facts about its whole set", g.show()
        yield "Here: the size, and the smallest value inside", left.set(size=3, min=4), right.set(size=2, min=1)
        yield "When d joins a, combine the two facts", Create(g.build_edge(4, 1)), g.mark([1], "on")
        yield "size = 3 + 2, min = min(4, 1)", left.set(size=5, min=1), hide(*right.values.values()), g.mark([4, 5], "on")
        yield 1
        ops = [Item(t, 3.6, 2.2 - 0.75 * i, 3.4, 0.62, "idle", 26) for i, t in enumerate(("cut x-y", "cut y-z", "cut z-w"))]
        yield "DSU cannot split a set. These edges get deleted in order", [o.show() for o in ops]
        yield "Read the list from the bottom up", Create(arrow((6.2, 0.6), (6.2, 2.3), AMBER, 6))
        yield "and every cut becomes a join", [a for o, t in zip(ops, ("join x-y", "join y-z", "join z-w")) for a in o.set(t, "on")]
        yield 2
        yield "Answer the questions in reverse, then print them forward"
        yield "Every step is just find and union", [o.mark("blue") for o in ops]


class Blocks:
    """The blocks of a Fenwick tree, each drawn over the positions it sums."""

    def __init__(self, a, x=-2.0, unit=1.1):
        self.a = [0] + list(a)
        n = len(a)
        self.n = n
        self.cells = Cells(a, x, -1.75, unit - 0.08, 0.7, index=True, start=1, size=30)
        self.tree = [0] * (n + 1)
        for i in range(1, n + 1):
            self.tree[i] = sum(self.a[i - low(i) + 1:i + 1])
        self.items = {}
        for i in range(1, n + 1):
            a0, b0 = self.cells.at(i - low(i)), self.cells.at(i - 1)
            self.items[i] = Item(self.tree[i], (a0 + b0) / 2, -0.7 + 0.85 * (low(i).bit_length() - 1), b0 - a0 + unit - 0.08, 0.68, size=30)

    def show(self):
        return self.cells.show() + [a for i in self.items.values() for a in i.show()]

    def mark(self, i, state):
        return self.items[i].mark(state)

    def only(self, where, state, rest="idle"):
        return [a for i, item in self.items.items() for a in item.mark(state if i in where else rest)]


class FenwickGuide(Film):
    a = [3, 2, 5, 1, 4, 6, 2, 3]

    def s0(self):
        b = Blocks(self.a)
        yield "Eight values, numbered from 1", b.cells.show()
        yield "Odd slots hold one value", [b.items[i].show() for i in (1, 3, 5, 7)]
        yield "Slots 2 and 6 hold two values", [b.items[i].show() for i in (2, 6)]
        yield "Slot 4 holds four, slot 8 holds eight", [b.items[i].show() for i in (4, 8)]
        yield 1
        t = [note("6      = 0110", 3.3, 1.9, 30, INK, left=True), note("-6     = 1010", 3.3, 1.3, 30, INK, left=True), note("6 & -6 = 0010", 3.3, 0.7, 30, GREEN, left=True)]
        yield "Take slot 6 in binary", b.mark(6, "on"), show(t[0])
        yield "6 AND -6 keeps only the lowest 1", show(t[1], t[2])
        yield "That is 2, so slot 6 covers two values: 5 and 6", b.cells.frame(4, 5)
        yield 2
        yield "Slot 4: lowest 1 is worth 4, so it covers 1 to 4", b.only({4}, "on"), b.cells.frame(0, 3), hide(*t)
        yield f"Its sum is 3 + 2 + 5 + 1 = {b.tree[4]}"

    def s1(self):
        b = Blocks(self.a)
        v = Vars(["i", "sum"], 3.6, 1.6, size=36, gap=0.7)
        yield "Sum of the first 7 values", b.show(), b.cells.frame(0, 6), v.set(i=7, sum=0)
        i, s, k = 7, 0, 0
        while i:
            if k == 2:
                yield 1
            s += b.tree[i]
            yield f"Add slot {i}: {b.tree[i]}", b.mark(i, "on"), v.set(i=i, sum=s)
            j = i - low(i)
            yield f"Remove the lowest 1: {i:04b} becomes {j:04b}", v.set(i=j)
            i = j
            k += 1
        yield "Three slots cover all seven values exactly once"
        yield 2
        yield "Sum of 3..7 = sum of first 7, minus sum of first 2", b.only({7, 6, 4}, "on"), b.mark(2, "bad"), b.cells.frame(2, 6)
        yield f"{s} - {b.tree[2]} = {s - b.tree[2]}", v.set(sum=s - b.tree[2])

    def s2(self):
        b = Blocks(self.a)
        v = Vars(["i"], 3.6, 1.6, size=36)
        yield "Add 5 to value 3", b.show(), b.cells.mark(2, "warn"), v.set(i=3)
        first = True
        for start, delta in ((3, 5), (5, 2)):
            if start == 5:
                yield 1
                yield "Now add 2 to value 5", b.only((), "on"), b.cells.only(4, "warn"), b.cells.set(2, 10), v.set(i=5)
            i = start
            while i <= 8:
                b.tree[i] += delta
                nxt = i + low(i)
                yield f"Slot {i} covers it: {b.tree[i]}. Next: {i} + {low(i)} = {nxt}", b.items[i].set(b.tree[i], "on"), v.set(i=nxt)
                i = nxt
        yield 2
        yield "Past the end: stop. Nothing else contains value 5", b.cells.set(4, 6)
        yield "Both operations touch at most log n slots", b.only((), "idle")

    def s3(self):
        a = [4, 2, 5, 1, 3]
        c = Cells(a, -1.6, 1.6, 1.05, 0.85, name="A", index=False, size=32)
        f = Cells([0] * 5, -1.6, -0.6, 1.05, 0.85, name="seen", index=["1", "2", "3", "4", "5"], size=32)
        v = Vars(["inversions"], 2.6, 1.6, size=32)
        yield "Count pairs where a bigger value comes first", c.show()
        yield "Keep a Fenwick tree of the values seen so far", f.show(), v.set(inversions=0)
        yield f"{a[0]}: nothing seen yet, then insert it", c.only(0, "warn"), f.set(3, 1, "blue")
        total, seen = 0, {4}
        yield 1
        for i, x in enumerate(a[1:], 1):
            if i == 4:
                yield 2
            bigger = [y for y in seen if y > x]
            total += len(bigger)
            yield f"{x}: {len(bigger)} larger value{'' if len(bigger) == 1 else 's'} seen before it", c.only(i, "warn"), [f.items[y - 1].mark("on" if y in bigger else "blue") for y in seen], v.set(inversions=total)
            seen.add(x)
            yield f"Insert {x}", f.set(x - 1, 1, "blue")


class Tree:
    """A segment tree with 8 leaves; each node sits over the leaves it covers."""

    def __init__(self, a, merge=lambda x, y: x + y, x=-1.5, unit=1.2):
        self.n = len(a)
        self.merge = merge
        self.value = [None] * self.n + list(a)
        for i in range(self.n - 1, 0, -1):
            self.value[i] = merge(self.value[2 * i], self.value[2 * i + 1])
        self.items, self.names = {}, {}
        for i in range(1, 2 * self.n):
            level = i.bit_length() - 1
            span = self.n >> level
            left = (i - (1 << level)) * span
            cx = x + (left + span / 2 - self.n / 2) * unit
            y = 2.1 - level * 1.12
            self.items[i] = Item(self.value[i], cx, y, span * unit - 0.12, 0.66, size=30)
            self.names[i] = note(i, cx, y - 0.5, 18, SOFT)

    def show(self, ids=None):
        return [a for i in ids or self.items for a in self.items[i].show() + show(self.names[i])]

    def only(self, where, state, rest="idle"):
        return [a for i, item in self.items.items() for a in item.mark(state if i in where else rest)]

    def mark(self, i, state):
        return self.items[i].mark(state)

    def set(self, i, value, state=None):
        self.value[i] = value
        return self.items[i].set(value, state)


class SegmentTreeGuide(Film):
    a = [3, 1, 4, 2, 5, 2, 6, 1]

    def s0(self):
        t = Tree(self.a)
        yield "Eight values at the bottom", t.show(range(8, 16))
        yield "Each pair gets a parent with its sum", t.show(range(4, 8))
        yield "Pairs of pairs, up to one node for everything", t.show((1, 2, 3))
        yield 1
        yield "Number the nodes: the root is 1", t.only({1}, "on")
        yield "The leaves are 8 to 15", t.only(range(8, 16), "on")
        yield "The parent of 13 is 13 / 2 = 6", t.only({13}, "warn"), t.mark(6, "on")
        yield "The children of 6 are 12 and 13", t.only({12, 13}, "warn"), t.mark(6, "on")
        yield 2
        row = Row("in memory", -6.4, -2.35, 0.55, 0.5, size=20)
        yield "So the whole tree is one flat array", t.only((), "on"), row.show(), [row.push(t.value[i], "blue") for i in range(1, 16)]
        yield "No pointers and no recursion"

    def s1(self):
        t = Tree(self.a)
        c = Code(["i = pos + n", "tree[i] = value", "while i > 1:", "  i = i // 2", "  tree[i] =", "    tree[2i] + tree[2i+1]"], 3.55, 2.1, width=3.4, gap=0.46, size=22)
        yield "Change the value at position 2 from 4 to 9", t.show(), c.show()
        yield "Its leaf is 2 + 8 = 10", t.mark(10, "warn"), c.at(0)
        yield "Write 9 there", t.set(10, 9, "on"), c.at(1)
        yield 1
        i = 5
        while i:
            if i == 1:
                yield 2
            new = t.value[2 * i] + t.value[2 * i + 1]
            yield f"Node {i} = {t.value[2 * i]} + {t.value[2 * i + 1]} = {new}", t.only({2 * i, 2 * i + 1}, "blue"), t.set(i, new, "on"), c.at(4)
            i //= 2
        yield "Four nodes changed out of fifteen", t.only({10, 5, 2, 1}, "on")

    def s2(self):
        t = Tree(self.a)
        v = Vars(["L", "R", "sum"], 4.0, 1.8, size=34, gap=0.65)
        l, r, s = 1 + 8, 6 + 8 + 1, 0
        yield "Sum of positions 1 to 6", t.show(), t.only(range(9, 15), "blue")
        yield "L starts at leaf 9, R just after leaf 14", v.set(L=l, R=r, sum=0)
        yield "Climb from both sides toward the root", t.only({9, 14}, "warn")
        yield 1
        taken = set()
        while l < r:
            note_ = []
            if l & 1:
                s += t.value[l]
                taken.add(l)
                l += 1
                yield f"L is a right child: take node {l - 1}, step inward", t.only(taken, "on"), v.set(L=l, sum=s)
            if r & 1:
                r -= 1
                s += t.value[r]
                taken.add(r)
                yield f"R is past a left child: take node {r}", t.only(taken, "on"), v.set(R=r, sum=s)
            l //= 2
            r //= 2
            if l < r:
                yield "Both move up one level", v.set(L=l, R=r)
        yield 2
        yield f"{len(taken)} nodes cover the six values: {s}", v.set(L=l, R=r)

    def s3(self):
        import math
        t = Tree(self.a, min)
        yield "The same tree, storing the minimum instead", t.show()
        for name, f, a in (("maximum", max, self.a), ("greatest common divisor", math.gcd, [12, 18, 6, 24, 30, 15, 45, 60])):
            new = Tree(a, f)
            yield f"Only the merge changes: {name}", [t.set(i, new.value[i]) for i in range(1, 16)]
        yield "It works when the grouping of the merges does not matter", t.only({1, 2, 3}, "on")
        yield 1
        ids = [note("empty range", 5.0, 2.2, 24, SOFT), note("sum: 0", 5.0, 1.5, 28, AMBER), note("min: +inf", 5.0, 0.95, 28, AMBER), note("max: -inf", 5.0, 0.4, 28, AMBER), note("gcd: 0", 5.0, -0.15, 28, AMBER)]
        yield "An empty range must return a value that changes nothing", show(*ids[:3])
        yield "Returning 0 for a minimum would be a bug", show(*ids[3:]), t.only((), "on")
        yield 2
        yield "To add 5 to four values, write a note on one node", t.only({2}, "warn"), show(note("+5", -3.9, 1.65, 26, AMBER))
        yield "and pass it down only when someone looks below", t.only({4, 5}, "warn")


class OrderedSetGuide(Film):
    def s0(self):
        row = Row("sorted list", -6.4, 1.4, 0.95, 0.8, size=30)
        vals = [1, 3, 4, 8, 9, 12]
        yield "We want a set that stays sorted while it changes", row.show(), [row.push(x) for x in vals]
        yield "C++ has std::set for this. Python has no built-in one", row.mark(0, "on")
        yield "A plain sorted list looks like an easy answer", row.mark(0, "idle")
        yield 1
        yield "Insert 2: finding the place is fast", row.mark(0, "warn"), row.mark(1, "warn")
        yield "but every larger value must shift", row.mark(0, "idle"), [row.mark(i, "bad") for i in range(1, 6)]
        yield "Five moves here, up to 200,000 in a real test", row.insert(1, 2, "on")
        yield "Insert 0 at the front: everything moves", row.insert(0, 0, "on")
        yield 2
        a = Item("Fenwick tree: all keys known first", 0, -0.6, 9.6, 0.8, "blue", 28)
        b = Item("buckets: keys arrive live", 0, -1.7, 9.6, 0.8, "violet", 28)
        yield "If you know all keys in advance: a Fenwick tree", a.show()
        yield "If you do not: split the list into buckets", b.show()

    keys = [40, 10, 70, 20, 40, 55, 90, 33, 70, 61]

    def s1(self):
        ks = sorted(set(self.keys))
        raw = Cells(self.keys, 0, 2.2, 1.0, 0.7, index=False, size=28)
        k = Cells(ks, 0, 0.7, 1.15, 0.75, name="keys", index=False, size=28)
        yield "Every key that will ever appear", raw.show()
        yield "Sort them and remove copies", k.show()
        ranks = [note(i + 1, k.at(i), 0.05, 24, AMBER) for i in range(8)]
        yield "Each key gets a rank from 1 to 8", show(*ranks)
        yield 1
        n = Cells([0] * 8, 0, -1.3, 1.15, 0.75, name="count", index=False, size=28)
        yield "Keep a count for each rank, all zero", n.show(), raw.only((), "on", "dim")
        for x, d in ((40, 1), (70, 1), (20, 1), (70, -1), (10, 1)):
            i = ks.index(x)
            on = d > 0
            if x == 10:
                yield 2
            yield f"{'Insert' if on else 'Delete'} {x}: rank {i + 1} {'+1' if on else '-1'}", k.only(i, "warn"), n.set(i, 1 if on else 0, "on" if on else "idle")
        yield "How many are smaller than 55? Sum ranks 1 to 4", k.only(4, "warn"), n.frame(0, 3)
        yield "10, 20 and 40: the answer is 3", show(note("3 smaller than 55", 0, -2.3, 32, GREEN))

    def s2(self):
        count = [1, 0, 2, 1, 1, 0, 1, 1]
        b = Blocks(count)
        v = Vars(["k", "pos", "left"], 3.4, 1.9, size=32, gap=0.6)
        yield "Counts at the bottom, Fenwick slots above", b.show()
        pos, left = 0, 5
        yield "Where is the 5th smallest element?", v.set(k=5, pos=0, left=5)
        yield "Start at 0 and try the biggest jump first", b.mark(8, "dim")
        first = True
        for step in (4, 2, 1):
            if first:
                yield 1
                first = False
            elif step == 1:
                yield 2
            i = pos + step
            yield f"Jump {step}: slot {i} holds {b.tree[i]} elements, {left} still needed", b.mark(i, "warn"), b.cells.frame(pos, i - 1, AMBER)
            if b.tree[i] < left:
                left -= b.tree[i]
                pos = i
                yield f"{b.tree[i]} < needed: jump, {left} left", b.mark(i, "on"), v.set(pos=pos, left=left)
            else:
                yield "Enough elements in there: do not jump", b.mark(i, "bad")
        yield f"The answer is the next position: {pos + 1}", b.cells.frame(pos, pos, GREEN), b.cells.mark(pos, "on")

    def s3(self):
        blocks = [[1, 3, 4], [8, 9, 12, 15], [20, 22, 27]]
        rows = [Row(f"bucket {i + 1}", -6.0, 2.0 - i * 1.0, 0.9, 0.75, size=28) for i in range(3)]
        yield "Keep several short sorted lists", [r.show() for r in rows]
        yield "Each holds about sqrt(n) elements", [r.push(x) for r, b in zip(rows, blocks) for x in b]
        yield "Insert 10: look only at the first value of each bucket", [r.mark(0, "warn") for r in rows]
        yield 1
        yield "It belongs in bucket 2", [r.mark(0, "idle") for r in rows], [rows[1].mark(i, "blue") for i in range(4)]
        yield "Shift a few elements inside that bucket only", rows[1].insert(bisect_left(blocks[1], 10), 10, "on")
        four = Row("new bucket", -6.0, -1.0, 0.9, 0.75, size=28)
        yield "Five is too many: split it in two", [rows[1].mark(i, "bad") for i in (3, 4)]
        yield 2
        yield "Move the upper half to a new bucket", rows[1].pop(), four.show(), four.push(12, "on")
        yield "Every bucket stays short, so every step stays cheap", rows[1].pop(), four.push(15, "on")


class TrieGuide(Film):
    words = ["car", "cat", "cab", "dog", "do"]
    places = {"": (-3.2, 2.2), "c": (-4.8, 1.0), "d": (-1.6, 1.0), "ca": (-4.8, -0.2), "do": (-1.6, -0.2),
              "car": (-6.2, -1.5), "cat": (-4.8, -1.5), "cab": (-3.4, -1.5), "dog": (-1.6, -1.5)}

    def graph(self, **more):
        return Graph(self.places, [(k[:-1], k) for k in self.places if k], labels={k: k[-1:] for k in self.places}, r=0.38, **more)

    def s0(self):
        g = self.graph(tag_at={"": (0.7, 0), "c": (-0.7, 0), "d": (0.7, 0), "ca": (-0.7, 0)})
        have = {""}
        yield "Start with one empty root", g.nodes[""].show()
        for w in self.words[:3]:
            new = [w[:i] for i in range(1, len(w) + 1) if w[:i] not in have]
            have |= set(new)
            yield f"Insert {w}: {len(new)} new node{'s' if len(new) > 1 else ''}", [g.nodes[k].show() for k in new], [g.show_edge(k[:-1], k) for k in new]
        yield 1
        new = ["d", "do", "dog"]
        yield "Insert dog: a separate branch", [g.nodes[k].show() for k in new], [g.show_edge(k[:-1], k) for k in new]
        ids = {k: i for i, k in enumerate(self.places)}
        table = Grid([[ids["c"], ids["d"], "-"], [ids["ca"], "-", "-"], [ids["do"], "-", "-"], [ids["car"], ids["cat"], ids["cab"]]], 3.6, 0.5, 1.1, 0.68, rows_at=["0", "1", "2", "3"], size=26)
        yield "Number the nodes, and store children as numbers", [g.tag(k, i, AMBER) for k, i in ids.items() if k in ("", "c", "d", "ca")]
        yield "One table: row = node, entries = its children", table.show()
        yield "Flat arrays are smaller and faster than objects", table.only([(0, 0), (1, 0)], "blue")
        yield 2
        for i in range(1, 4):
            yield f"Look up cat: step {i}, letter {'cat'[i - 1]}", g.mark("cat"[:i], "on"), g.edge("cat"[:i - 1], "cat"[:i])
        yield "Three steps, even with a million words stored"

    def s1(self):
        at = {"": (0.75, 0), "c": (-0.6, 0), "d": (0.6, 0), "ca": (-0.6, 0), "do": (0.6, 0), "car": (0, -0.62), "cat": (0, -0.62), "cab": (0, -0.62), "dog": (0.6, 0)}
        g = self.graph(tag_at=at)
        yield "Give every node a counter", g.show(), [g.tag(k, 0) for k in self.places if k]
        count = dict.fromkeys(self.places, 0)
        for w in self.words[:4]:
            for i in range(1, len(w) + 1):
                count[w[:i]] += 1
            yield f"Insert {w}: add 1 to every node on the way", g.mark([k for k in self.places if k], "idle"), g.mark([w[:i] for i in range(1, len(w) + 1)], "warn"), [g.tag(w[:i], count[w[:i]]) for i in range(1, len(w) + 1)]
        yield 1
        yield "Insert do: it ends in the middle of dog", g.mark([k for k in self.places if k], "idle"), g.mark(["d", "do"], "warn"), g.tag("d", 2), g.tag("do", 2)
        yield "So mark where words end", g.mark(["d"], "idle"), g.mark(self.words, "on")
        yield "d is only a prefix, do is a word", show(note("green = a word ends here", 3.4, 2.2, 28, GREEN))
        yield 2
        yield "How many words start with ca?", g.edge("", "c", AMBER), g.edge("c", "ca", AMBER), g.mark("c", "warn")
        yield "Walk two letters and read the counter: 3", g.mark("ca", "warn"), show(note("starts with ca: 3", 3.4, 1.2, 32, AMBER))

    def binary(self, values, bits=3):
        places = {"": (-2.4, 2.3)}
        for d in range(1, bits + 1):
            for k in range(2 ** d):
                places[f"{k:0{d}b}"] = (-2.4 + (k + 0.5 - 2 ** (d - 1)) * 8.4 / 2 ** d, 2.3 - 1.35 * d)
        need = {f"{v:0{bits}b}"[:i] for v in values for i in range(bits + 1)}
        places = {k: p for k, p in places.items() if k in need}
        return Graph(places, [(k[:-1], k) for k in places if k], labels={k: k[-1:] for k in places}, r=0.36)

    def s2(self):
        vals = [5, 3, 6, 4]
        g = self.binary(vals)
        table = Cells([""] * 3, 4.6, 1.8, 0.85, 0.8, index=["4", "2", "1"], size=34)
        yield "Write each number as bits, highest bit first", g.nodes[""].show(), table.show()
        have = {""}
        for v in vals:
            if v == 6:
                yield 1
            if v == 4:
                yield 2
            b = f"{v:03b}"
            yield f"{v} is {b}", [table.set(i, c, "blue") for i, c in enumerate(b)]
            new = [b[:i] for i in (1, 2, 3) if b[:i] not in have]
            have |= set(new)
            yield f"Insert {b}: {len(new)} new node{'s' if len(new) != 1 else ''}", [g.mark(k, "idle") for k in have if k], [g.nodes[k].show() for k in new], [g.show_edge(k[:-1], k) for k in new], [g.mark(b[:i], "on") for i in (1, 2, 3)], show(note(v, g.places[b][0], g.places[b][1] - 0.65, 28, AMBER))
            if v == 5:
                yield "The path down spells the number"
        yield "Every operation takes one step per bit", [g.mark(k, "idle") for k in have if k]

    def s3(self):
        vals = [5, 3, 6, 0]
        x = 2
        g = self.binary(vals)
        bits = Cells(list(f"{x:03b}"), 4.8, 1.9, 0.85, 0.75, name="x", index=False, size=34)
        res = Cells([""] * 3, 4.8, 0.7, 0.85, 0.75, name="XOR", index=["4", "2", "1"], size=34)
        yield "The set holds 5, 3, 6 and 0", g.show(), show(*[note(v, g.places[f"{v:03b}"][0], g.places[f"{v:03b}"][1] - 0.65, 28, AMBER) for v in vals])
        yield "Which one gives the largest XOR with x = 2?", bits.show(), res.show()
        yield "Read x from its highest bit", bits.mark(0, "warn")
        at, total = "", 0
        for i, c in enumerate(f"{x:03b}"):
            if i == 0:
                yield 1
            if i == 2:
                yield 2
            want = "1" if c == "0" else "0"
            ok = at + want in g.places
            at += want if ok else c
            total = total * 2 + ok
            yield f"Bit {c}: we want {want}. {'It exists, so take it' if ok else 'Not there, take ' + c}", bits.only(i, "warn"), g.edge(at[:-1], at), g.mark(at, "on"), res.set(i, int(ok), "on" if ok else "bad")
        best = int(at, 2)
        assert total == max(v ^ x for v in vals) == best ^ x
        yield f"{best} XOR {x} = {total}, the best possible", bits.only((), "idle"), show(note(f"{best} XOR {x} = {total}", 4.4, -0.8, 34, GREEN))
