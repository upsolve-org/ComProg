from bisect import bisect_left, bisect_right

from kit import *


class KnapsackGuide(Film):
    def s0(self):
        items = Cells(["w2 v3", "w3 v4", "w4 v5"], 0, 2.2, 1.9, 0.75, name="items", index=False, size=28)
        v = note("capacity 5: which items give the most value?", 0, 1.35, 28, AMBER)
        yield "Three items, each with a weight and a value", items.show()
        yield "They must fit in a bag of capacity 5", show(v)
        yield "Take or skip: every item doubles the choices", items.mark([0, 1, 2], "blue")
        yield 1
        rows = []
        for d in range(4):
            n = 2 ** d
            row = [Item("", (k + 0.5 - n / 2) * 11 / n, 0.55 - d * 0.75, min(1.2, 9 / n), 0.46, "warn") for k in range(n)]
            rows += row
            yield f"After {d} items: {n} case{'s' if n > 1 else ''}. With 40 items: a trillion" if d == 3 else f"After {d} item{'s' if d != 1 else ''}: {n} case{'s' if n > 1 else ''}", [i.show() for i in row]
        yield 2
        dp = Cells([0] * 6, 0, -0.6, 1.1, 0.85, name="best", size=32)
        yield "But only the total weight matters: 6 cases", [i.hide() for i in rows], dp.show()
        best = [0] * 6
        for k, (w, x) in enumerate(((2, 3), (3, 4), (4, 5))):
            new = [max(best[c], best[c - w] + x) if c >= w else best[c] for c in range(6)]
            yield f"Item {k + 1}: the best value for each capacity", items.only(k, "warn"), [dp.set(c, new[c], "on" if new[c] != best[c] else "idle") + dp.items[c].mark("on" if new[c] != best[c] else "idle") for c in range(6)]
            best = new
        yield f"Best value with capacity 5: {best[5]}", dp.only(5, "on")

    def s1(self):
        old = [0, 0, 3, 3, 3, 3, 3]
        c = Cells(old, 0, 1.4, 1.1, 0.85, name="best", size=32)
        yield "best[c] after the first item", c.show()
        yield "Second item: weight 2, value 4", show(note("best[c] = max(best[c], best[c - 2] + 4)", 0, 0.0, 30, AMBER))
        yield "Go from the largest capacity down", c.pin("c", 6, AMBER)
        yield 1
        best = list(old)
        for k in range(6, 1, -1):
            new = max(best[k], best[k - 2] + 4)
            yield f"c = {k}: best[{k - 2}] = {best[k - 2]} has not been touched yet", c.pin("c", k, AMBER), c.only(k - 2, "blue"), c.set(k, new, "on")
            best[k] = new
        yield 2
        bad = Cells([0, 0, 4, 4, 8, 8, 12], 0, -1.5, 1.1, 0.85, name="forward", size=32)
        yield "Going forward would use the item again: 4, 8, 12", c.only((), "on"), c.unpin("c"), bad.show(), bad.only((4, 5, 6), "bad")
        yield "Backward: each item is used once", c.mark(range(2, 7), "on")

    def s2(self):
        n = 9
        dp = [1] + [0] * n
        c = Cells(dp, 0, 0.8, 1.0, 0.85, name="ways", size=32)
        v = note("ways[c] += ways[c - coin]", 0, -1.0, 32, AMBER)
        yield "How many ways to pay each amount?", c.show()
        yield "One way to pay 0: use nothing", c.mark(0, "on"), show(v)
        for coin in (2, 5):
            for k in range(coin, n + 1):
                if coin == 2 and k == 5:
                    yield 1
                if coin == 5 and k == 7:
                    yield 2
                dp[k] += dp[k - coin]
                say = f"Coin {coin}, amount {k}: add ways[{k - coin}]"
                if coin == 2 and k == 6:
                    say = "ways[4] already used this coin, so it can repeat"
                yield say, c.only(k - coin, "blue"), c.set(k, dp[k], "on"), c.items[k].mark("on")

    def s3(self):
        n = 11
        unit = 0.92
        bits = [1] + [0] * (n - 1)
        a = Cells(bits, 0.9, 1.6, unit, 0.75, name="bits", size=30)
        b = Cells([0] * n, 0.9, 0.0, unit, 0.75, name="shifted", index=False, size=30)
        yield "Position s is 1 when the sum s is reachable", a.show()
        yield "Only the sum 0 at first", a.mark(0, "on")
        yield "All of it fits inside one number", a.frame(0, n - 1, SOFT)
        yield "Weights: 3, 4, 2", a.frame(1, 0)
        yield 1
        for k, w in enumerate((3, 4, 2)):
            if k == 2:
                yield 2
            sh = [0] * w + bits[:n - w]
            yield f"Shift by {w}: add {w} to every reachable sum", (b.show() if k == 0 else []), [b.set(i, sh[i], "warn" if sh[i] else "idle") + b.items[i].mark("warn" if sh[i] else "idle") for i in range(n)]
            bits = [x | y for x, y in zip(bits, sh)]
            yield f"OR them together: {sum(bits)} sums are reachable", [a.set(i, bits[i], "on" if bits[i] else "idle") for i in range(n)]


def paths(cost):
    n, m = len(cost), len(cost[0])
    d = [[0] * m for _ in range(n)]
    for r in range(n):
        for c in range(m):
            before = [d[r - 1][c]] * (r > 0) + [d[r][c - 1]] * (c > 0)
            d[r][c] = cost[r][c] + (min(before) if before else 0)
    return d


class GridDpGuide(Film):
    cost = [[1, 3, 1, 5], [2, 4, 2, 1], [5, 1, 3, 2]]

    def s0(self):
        a = Grid(self.cost, -3.6, 0.5, 1.15, 0.95, size=32)
        d = paths(self.cost)
        b = Grid([[""] * 4 for _ in range(3)], 2.9, 0.5, 1.15, 0.95, size=32)
        t = [note("cost of each cell", -3.6, 2.35, 28, SOFT), note("cheapest way to reach it", 2.9, 2.35, 28, SOFT)]
        yield "Walk from the top left, moving only right or down", a.show(), show(t[0])
        yield "You can never come back, so there are no cycles", Create(arrow((-5.2, -1.4), (-2.0, -1.4), AMBER, 6)), Create(arrow((-6.3, 1.6), (-6.3, -0.6), AMBER, 6))
        yield "The start costs what it costs", b.show(), show(t[1]), b.set(0, 0, 1, "on")
        yield 1
        for k, (r, c) in enumerate([(r, c) for r in range(3) for c in range(4)][1:]):
            if k == 4:
                yield 2
            up, left = (d[r - 1][c] if r else None), (d[r][c - 1] if c else None)
            say = f"min({up}, {left}) + {self.cost[r][c]} = {d[r][c]}" if r and c else f"Only one way in: {up if left is None else left} + {self.cost[r][c]} = {d[r][c]}"
            yield say, b.only([x for x in ((r - 1, c), (r, c - 1)) if min(x) >= 0], "blue"), b.set(r, c, d[r][c], "on"), a.only((r, c), "warn")

    def s1(self):
        wall = {(1, 1), (0, 3), (2, 3)}
        rows, cols = 4, 5
        d = [[0] * cols for _ in range(rows)]
        g = Grid([["#" if (r, c) in wall else "" for c in range(cols)] for r in range(rows)], -2.4, 0.4, 1.15, 0.95, size=32)
        yield "How many paths avoid the walls?", g.show()
        yield "No path ends on a wall", g.mark(list(wall), "bad")
        yield "so each wall counts as 0", [g.set(r, c, 0) for r, c in wall]
        yield 1
        d[0][0] = 1
        yield "One way to stand at the start", g.set(0, 0, 1, "on")
        first_row = [(0, 1), (0, 2), (0, 4)]
        rest = [(r, c) for r in range(1, rows) for c in range(cols)]
        for r in range(rows):
            for c in range(cols):
                if (r, c) != (0, 0):
                    d[r][c] = 0 if (r, c) in wall else (d[r - 1][c] if r else 0) + (d[r][c - 1] if c else 0)
        yield "Top row: the wall cuts off everything behind it", [g.set(r, c, d[r][c], "on") for r, c in first_row]
        yield "Left column: one way straight down", [g.set(r, 0, d[r][0], "on") for r in range(1, rows)]
        yield 2
        for r in range(1, rows):
            yield f"Row {r}: from above plus from the left", [g.set(r, c, d[r][c], "on") for c in range(1, cols) if (r, c) not in wall]
        yield f"{d[-1][-1]} paths. In big grids, take the remainder after every addition", g.only((rows - 1, cols - 1), "warn", "idle")

    def s2(self):
        a = Grid(self.cost, -3.6, 0.9, 1.15, 0.95, size=32)
        d = paths(self.cost)
        row = Cells([""] * 4, 2.9, 0.9, 1.15, 0.95, name=None, size=32)
        yield "The same grid of costs", a.show(), show(note("one row of answers", 2.9, 2.0, 28, SOFT))
        yield "Row r needs only row r - 1 and itself", a.mark([(0, c) for c in range(4)], "blue"), a.mark([(1, c) for c in range(4)], "warn")
        yield "So keep one row and overwrite it", row.show(), [row.set(c, d[0][c], "blue") for c in range(4)]
        k = 0
        for r in (1, 2):
            for c in range(4):
                if k == 0:
                    yield 1
                if k == 3:
                    yield 2
                k += 1
                say = f"old value {d[r - 1][c]} is 'above', the left one is already new" if c else f"first column: {d[r - 1][0]} + {self.cost[r][0]}"
                yield say, a.only((r, c), "warn"), row.set(c, d[r][c], "on"), (row.mark(range(c + 1, 4), "blue") if c == 0 else [])

    def s3(self):
        d = paths(self.cost)
        b = Grid(d, -2.8, 0.7, 1.15, 0.95, size=32)
        moves = Row("moves", -6.2, -1.9, 0.9, 0.75, size=30)
        yield "The table tells the cost, but not the route", b.show()
        yield "Every cell knows where its value came from"
        yield "Compare the two neighbors: the smaller one was used", b.mark((2, 3), "on"), b.mark([(1, 3), (2, 2)], "blue")
        yield 1
        r, c, path = 2, 3, []
        while (r, c) != (0, 0):
            if r and (not c or d[r - 1][c] <= d[r][c - 1]):
                path.append("D")
                r -= 1
                say = f"{d[r][c]} above is smaller: we came down"
            else:
                path.append("R")
                c -= 1
                say = f"{d[r][c]} on the left is smaller: we came right"
            yield say, b.only([(2, 3)] + [(r, c)], "on") if len(path) == 1 else b.mark((r, c), "on"), (moves.show() if len(path) == 1 else []), moves.push(path[-1], "warn")
        yield 2
        yield "We walked backward, so reverse the list", moves.clear()
        yield f"The route is {' '.join(reversed(path))}", [moves.push(m, "on") for m in reversed(path)]


class LisLcsGuide(Film):
    a = [5, 2, 8, 6, 3, 6, 9, 7]

    def s0(self):
        c = Cells(self.a, 0, 1.7, 1.0, 0.85, size=32)
        yield "Find the longest increasing subsequence", c.show()
        yield "For example 2, 3, 6, 9", c.mark([1, 4, 5, 6], "on")
        yield "Comparing every pair takes n x n steps", c.only((), "idle")
        yield 1
        t = Cells([2, 3, 6], 0, -0.5, 1.0, 0.85, name="tails", index=["len 1", "len 2", "len 3"], size=32)
        yield "After six values, two chains of length 2: 2, 6 and 2, 3", c.only([1, 3], "blue"), c.mark(4, "warn")
        yield "The one ending in 3 is easier to extend", c.only([1, 4], "on")
        yield "So for each length, keep only the smallest ending", t.show()
        yield "tails[1] = 3: length 2 can end as low as 3", t.mark(1, "on")
        yield 2
        yield "Longer chains end higher, so tails is sorted", t.only((0, 1, 2), "blue")
        yield "Sorted means we can binary search it"

    def s1(self):
        c = Cells(self.a, 0, 1.7, 1.0, 0.85, size=32)
        t = Row("tails", -4.6, -0.5, 1.0, 0.85, size=32)
        yield "Take the values one at a time", c.show(), t.show()
        tails = []
        for k, x in enumerate(self.a):
            if k == 2:
                yield 1
            if k == 6:
                yield 2
            i = bisect_left(tails, x)
            if i == len(tails):
                tails.append(x)
                yield f"{x} is bigger than every tail: append it", c.only(k, "warn"), t.push(x, "on")
            else:
                old, tails[i] = tails[i], x
                yield (f"First tail >= {x} is {old}: replace it" if old != x else f"{x} is already there: nothing changes"), c.only(k, "warn"), t.items[i].set(x, "on"), t.mark(i, "on")
        yield f"The longest chain has length {len(tails)}", [t.mark(i, "blue") for i in range(len(tails))]

    def s2(self):
        a, b = "ABCB", "BDCAB"
        n, m = len(a), len(b)
        d = [[0] * (m + 1) for _ in range(n + 1)]
        g = Grid([[0 if not r or not c else "" for c in range(m + 1)] for r in range(n + 1)], -1.4, -0.1, 1.0, 0.8, rows_at=["-", *a], cols_at=["-", *b], size=30)
        yield "ABCB against BDCAB: what can both spell in order?", g.show()
        yield "Each cell: the best for two prefixes", g.mark([(0, c) for c in range(m + 1)] + [(r, 0) for r in range(n + 1)], "dim")
        for r in range(1, n + 1):
            for c in range(1, m + 1):
                d[r][c] = d[r - 1][c - 1] + 1 if a[r - 1] == b[c - 1] else max(d[r - 1][c], d[r][c - 1])
        yield "Empty prefixes share nothing: 0"
        yield 1
        yield "A and B differ: best of above and left", g.mark([(0, 1), (1, 0)], "blue"), g.set(1, 1, 0, "warn")
        yield "Row A: the letters match at column 4, so diagonal + 1", g.mark([(0, 1), (1, 0)], "dim"), [g.set(1, c, d[1][c], "on" if a[0] == b[c - 1] else "idle") for c in range(2, m + 1)], g.mark((0, 3), "blue"), g.mark((1, 1), "idle")
        for r in range(2, n + 1):
            if r == 4:
                yield 2
            yield f"Row {a[r - 1]}: green where the letters match", [g.set(r, c, d[r][c], "on" if a[r - 1] == b[c - 1] else "idle") for c in range(1, m + 1)]
        yield f"Longest common subsequence: {d[n][m]}. Only the last two rows were needed", g.mark((n, m), "warn"), g.mark([(r, c) for r in range(n - 1) for c in range(m + 1)], "dim")

    def s3(self):
        a, b = "cat", "cart"
        n, m = len(a), len(b)
        d = [[r + c if not r or not c else 0 for c in range(m + 1)] for r in range(n + 1)]
        for r in range(1, n + 1):
            for c in range(1, m + 1):
                d[r][c] = min(d[r - 1][c] + 1, d[r][c - 1] + 1, d[r - 1][c - 1] + (a[r - 1] != b[c - 1]))
        g = Grid([[d[r][c] if not r or not c else "" for c in range(m + 1)] for r in range(n + 1)], -3.2, 0.2, 1.05, 0.9, rows_at=["-", *a], cols_at=["-", *b], size=32)
        yield "Turn cat into cart with the fewest edits", g.show()
        rules = [note("from above      delete   +1", 0.9, 1.6, 28, INK, left=True), note("from the left   insert   +1", 0.9, 1.0, 28, INK, left=True), note("diagonal, same letter    +0", 0.9, 0.4, 28, GREEN, left=True), note("diagonal, replace        +1", 0.9, -0.2, 28, INK, left=True)]
        yield "Each kind of edit is a step from a neighbor", show(*rules[:2])
        yield "A matching letter is free", show(*rules[2:])
        yield 1
        for r in range(1, n + 1):
            yield f"Row {a[r - 1]}: take the cheapest of the three", [g.set(r, c, d[r][c], "on" if a[r - 1] == b[c - 1] else "idle") for c in range(1, m + 1)]
        yield f"One edit: insert r", g.mark((n, m), "warn")
        yield 2
        yield "Walk back to see the edits: match, match, insert, match", g.mark([(0, 0), (1, 1), (2, 2), (2, 3)], "blue")
        yield "This is how a diff finds what changed"


def stones(w):
    n = len(w)
    cost = {(i, i): 0 for i in range(n)}
    cut = {}
    for size in range(2, n + 1):
        for l in range(n - size + 1):
            r = l + size - 1
            cost[l, r], cut[l, r] = min((cost[l, k] + cost[k + 1, r] + sum(w[l:r + 1]), k) for k in range(l, r))
    return cost, cut


class IntervalDpGuide(Film):
    w = [4, 1, 3, 2]

    def s0(self):
        cost, _ = stones(self.w)
        c = Cells(self.w, -4.0, 1.5, 1.0, 0.85, name=None, size=32)
        g = Grid([["" if r <= k else None for k in range(4)] for r in range(4)], 2.6, 0.3, 1.1, 0.9, rows_at=["L=0", "L=1", "L=2", "L=3"], cols_at=["R=0", "R=1", "R=2", "R=3"], size=30)
        yield "Merge neighbors until one pile is left", c.show()
        yield "A merge costs the total of both piles", c.frame(0, 1, AMBER), show(note("merge 4 and 1: cost 5", -4.0, -0.3, 28, AMBER))
        yield "The cell (L, R) holds the cheapest way to merge that range", g.show()
        yield 1
        for size in range(1, 5):
            if size == 4:
                yield 2
            keys = [(l, l + size - 1) for l in range(5 - size)]
            yield (f"Length {size}: " + ("a single pile costs nothing" if size == 1 else "uses only shorter ranges")), c.frame(0, size - 1, GREEN), [g.set(*k, cost[k], "on") for k in keys], g.mark([k for k in cost if k not in keys and k[1] - k[0] < size], "idle")
        yield f"The whole range costs {cost[0, 3]}", g.mark((0, 3), "warn")

    def s1(self):
        cost, _ = stones(self.w)
        c = Cells(self.w, 0, 1.8, 1.2, 0.9, size=34)
        yield "The cheapest way to merge all four", c.show(), c.frame(0, 3, SOFT)
        yield "The last merge joins a left part and a right part"
        yield "Where is the boundary? Try every one", show(line((c.at(0) + 0.64, 2.5), (c.at(0) + 0.64, 1.1), AMBER, 5))
        yield 1
        rows = []
        total = sum(self.w)
        for k in range(3):
            value = cost[0, k] + cost[k + 1, 3] + total
            yield f"Split after {k}: left {cost[0, k]}, right {cost[k + 1, 3]}, final merge {total}", c.only(range(k + 1), "blue", "violet"), show(note(f"k = {k}:  {cost[0, k]:>2} + {cost[k + 1, 3]:>2} + {total} = {value}", -2.6, 0.2 - 0.65 * k, 32, GREEN if value == cost[0, 3] else INK, left=True))
        yield 2
        yield f"Keep the smallest: {cost[0, 3]}", c.only((), "idle")
        yield "n left ends, n right ends, n splits: n x n x n"
        yield "Fine for a few hundred items", show(note("400 x 400 x 400 / 6 = about 11 million", 0, -2.2, 28, SOFT))

    def s2(self):
        s = "abcda"
        n = len(s)
        c = Cells(list(s), 0, 1.7, 1.1, 0.9, size=36)
        yield "Longest palindrome you can keep by deleting letters", c.show()
        yield "Look at the two ends", c.pin("L", 0, AMBER), c.pin("R", 4, AMBER), c.mark([0, 4], "warn")
        yield "a and a match: keep both", c.mark([0, 4], "on")
        yield 1
        yield "What is left is a smaller range: L + 1 to R - 1", c.frame(1, 3), show(note("best(0, 4) = 2 + best(1, 3)", 0, -0.2, 34, GREEN))
        yield "Now b and d: no match", c.mark([1, 3], "bad"), c.pin("L", 1, AMBER), c.pin("R", 3, AMBER)
        yield "so drop one end or the other", show(note("best(1, 3) = max(best(2, 3), best(1, 2)) = 1", 0, -1.0, 30, INK))
        yield 2
        yield "Total: 2 + 1 = 3, for example aca", c.mark([1, 3], "dim"), c.mark([2], "on"), c.frame(1, 0)
        yield "Bracket problems also try every split in the middle"

    def s3(self):
        import math
        w = [1, 2, 6, 4]
        n = len(w)
        ring = [Item(x, -4.6 + 1.3 * math.cos(math.pi / 2 - i * math.pi / 2), 0.9 + 1.3 * math.sin(math.pi / 2 - i * math.pi / 2), 0.9, 0.9, "idle", 32, True) for i, x in enumerate(w)]
        c = Cells(w + w, 2.0, 0.9, 0.95, 0.85, size=32, index=[0, 1, 2, 3, "0", "1", "2", "3"])
        yield "Now the piles stand in a circle", [i.show() for i in ring]
        yield "The last one is next to the first", ring[0].mark("warn"), ring[3].mark("warn")
        yield "Cut the circle and write the list twice", c.show(), c.mark(range(4, 8), "blue")
        yield "Any starting point is now a straight range", c.frame(3, 6)
        yield 1
        cost, _ = stones(w + w)
        yield "Run the same DP on ranges of length up to n", c.frame(0, 3)
        yield "n windows, one for each place to cut", c.frame(1, 4)
        yield 2
        costs = [cost[i, i + n - 1] for i in range(n)]
        for i in (0, 1):
            yield f"Window {i}-{i + n - 1}: cost {costs[i]}", c.frame(i, i + n - 1), show(note(f"start {i}: {costs[i]}", 0.0 + i * 2.6, -0.9, 28, INK))
        yield f"The best of all {n} is {min(costs)}", show(note(f"start 2: {costs[2]}", 0.0, -1.6, 28, INK), note(f"start 3: {costs[3]}", 2.6, -1.6, 28, INK), note(f"best: {min(costs)}", 5.2, -1.25, 32, GREEN))


class TreeDpGuide(Film):
    places = {1: (-3.4, 2.1), 2: (-5.0, 0.6), 3: (-1.8, 0.6), 4: (-6.0, -0.9), 5: (-4.0, -0.9), 6: (-2.6, -0.9), 7: (-1.0, -0.9)}
    links = [(1, 2), (1, 3), (2, 4), (2, 5), (3, 6), (3, 7)]

    def s0(self):
        flat_ = {1: (-1.0, 1.4), 2: (-3.0, 1.4), 3: (1.0, 1.4), 4: (-4.6, 2.2), 5: (-4.6, 0.6), 6: (2.6, 2.2), 7: (2.6, 0.6)}
        g = Graph(flat_, self.links)
        yield "A tree has no top until you choose one", g.show()
        new = spread(self.places, 1, 1, 3.4, 0)
        h = Graph(new, self.links)
        yield "Pick 1 as the root", g.mark(1, "on")
        yield "Now everything hangs below it", hide(*[p for i in g.nodes.values() for p in i.parts], *g.edges.values()), h.show(), h.mark(1, "on")
        yield 1
        yield "Start at the leaves", h.mark([4, 5, 6, 7], "warn")
        yield "Send answers up", h.mark([2, 3], "warn"), [h.edge(u, v, AMBER) for u, v in self.links[2:]]
        yield "until the root has everything", h.edge(1, 2, AMBER), h.edge(1, 3, AMBER)
        yield 2
        yield "From 2, the neighbors are 1, 4 and 5", h.mark([1, 4, 5], "blue"), h.mark([3, 6, 7], "idle")
        yield "1 is the parent: skip it, or you loop forever", h.mark(1, "bad"), h.edge(1, 2, RED)

    def s1(self):
        g = Graph(self.places, self.links)
        o = Row("order", 0.4, 1.4, 0.62, 0.62, size=26)
        o2 = Row("reverse", 0.4, 0.2, 0.62, 0.62, size=26)
        yield "Recursion on a very deep tree can crash", g.show(), g.mark([1, 2, 4], "bad")
        yield "Use a list instead", o.show(), g.mark([1, 2, 4], "idle")
        yield "Start with the root", o.push(1, "on"), g.mark(1, "on")
        yield 1
        for u, kids in ((1, (2, 3)), (2, (4, 5)), (3, (6, 7))):
            yield f"Visit {u}: append its children {kids[0]} and {kids[1]}", [o.push(k, "on") for k in kids], g.mark(list(kids), "on")
        yield 2
        yield "Read the same list backward", o2.show(), [o2.push(k, "warn") for k in (7, 6, 5, 4, 3, 2, 1)], g.mark(list(self.places), "idle")
        yield "Every child now comes before its parent", [o2.mark(i, "on") for i in range(4)], g.mark([4, 5, 6, 7], "on")

    def s2(self):
        w = {1: 6, 2: 4, 3: 5, 4: 3, 5: 2, 6: 1, 7: 2}
        at = {1: (1.35, 0), 2: (-1.15, 0), 3: (1.35, 0), 4: (0, -0.68), 5: (0, -0.68), 6: (0, -0.68), 7: (0, -0.68)}
        g = Graph(self.places, self.links, labels=w, tag_at=at)
        rule = [note("take = value + skip of children", 0.4, 1.9, 26, GREEN, left=True), note("skip = best of each child", 0.4, 1.3, 26, BLUE, left=True)]
        yield "Pick vertices with the largest sum, never two neighbors", g.show()
        yield "Each vertex keeps two answers: take it, or skip it", show(*rule)
        take, skip = {}, {}
        for u in (4, 5, 6, 7):
            take[u], skip[u] = w[u], 0
        yield "A leaf: take its value, or 0", [g.tag(u, f"{take[u]} | 0", AMBER) for u in (4, 5, 6, 7)]
        yield 1
        for u, kids in ((2, (4, 5)), (3, (6, 7)), (1, (2, 3))):
            take[u] = w[u] + sum(skip[k] for k in kids)
            skip[u] = sum(max(take[k], skip[k]) for k in kids)
            yield f"take = {w[u]} + {' + '.join(str(skip[k]) for k in kids)} = {take[u]},  skip = {' + '.join(str(max(take[k], skip[k])) for k in kids)} = {skip[u]}", g.mark(u, "warn"), [g.edge(u, k, AMBER) for k in kids], g.tag(u, f"{take[u]} | {skip[u]}", AMBER)
        yield 2
        chosen = []

        def pick(u, may):
            use = may and take[u] >= skip[u]
            chosen.extend([u] * use)
            for a, b in self.links:
                if a == u:
                    pick(b, not use)
        pick(1, True)
        assert sum(w[u] for u in chosen) == max(take[1], skip[1])
        yield f"The answer is {max(take[1], skip[1])}", g.mark(list(w), "dim"), g.mark(chosen, "on")
        yield "Every edge was used once: linear time"

    def s3(self):
        sub = {1: 7, 2: 3, 3: 3, 4: 1, 5: 1, 6: 1, 7: 1}
        parent = {v: u for u, v in self.links}
        at = {1: (1.15, 0), 2: (-1.0, 0), 3: (1.0, 0), 4: (0, -0.68), 5: (0, -0.68), 6: (0, -0.68), 7: (0, -0.68)}
        g = Graph(self.places, self.links, tag_at=at)
        ans = {1: 2 * 1 + 4 * 2}
        yield "Sum of distances from every vertex to all the others", g.show()
        yield "First pass, going up: the size of each subtree", [g.tag(u, f"n={s}") for u, s in sub.items()]
        yield "and the answer for the root: 10", g.mark(1, "on"), g.tag(1, ans[1], GREEN)
        yield 1
        rule = note("ans = parent - size + (7 - size)", 0.4, 1.3, 26, AMBER, left=True)
        yield "Move the root from 1 to 2", show(rule), g.edge(1, 2, AMBER), g.mark(2, "warn")
        yield "3 vertices get closer, 4 get farther: 10 - 3 + 4 = 11", g.tag(2, 11, GREEN), g.mark(2, "on")
        ans[2] = ans[3] = 11
        yield "The same for 3", g.edge(1, 3, AMBER), g.tag(3, 11, GREEN), g.mark(3, "on")
        for u in (4, 5, 6, 7):
            ans[u] = ans[parent[u]] - sub[u] + 7 - sub[u]
        yield 2
        yield f"Leaves: 11 - 1 + 6 = {ans[4]}", [g.tag(u, ans[u], GREEN) + g.mark(u, "on") for u in (4, 5, 6, 7)], [g.edge(u, v, AMBER) for u, v in self.links[2:]]
        yield "Two passes answer every root"


class BitmaskDpGuide(Film):
    def s0(self):
        names = ["axe", "bow", "cup", "dye"]
        items = Cells(names, -2.4, 1.8, 1.4, 0.85, index=["bit 0", "bit 1", "bit 2", "bit 3"], size=30)
        bits = Cells([0] * 4, -2.4, -0.2, 1.4, 0.85, name="", index=False, size=34)
        v = Vars(["mask"], 2.0, -0.2, size=36)
        yield "Four items. Which ones are in the bag?", items.show()
        yield "One bit per item: 0 means no", bits.show(), v.set(mask=0)
        yield "Take bow and dye: 2 + 8 = 10", items.mark([1, 3], "on"), bits.set(1, 1, "on"), bits.set(3, 1, "on"), v.set(mask=10)
        yield 1
        yield "Bit 1 is on: bow is inside", items.only(1, "warn"), bits.mark(1, "warn")
        yield "Bit 2 is off: cup is not", items.only(2, "warn"), bits.mark(2, "warn"), bits.mark(1, "on")
        yield 2
        op = note("is cup in?   mask & 4 = 0", -5.5, -1.7, 32, AMBER, left=True)
        yield "Test: AND with one bit", show(op)
        op2 = note("add cup:     mask | 4 = 14", -5.5, -1.7, 32, GREEN, left=True)
        yield "Add: OR with that bit", hide(op), show(op2), bits.set(2, 1, "on"), v.set(mask=14), items.only([1, 2, 3], "on")
        op3 = note("remove bow:  mask ^ 2 = 12", -5.5, -1.7, 32, RED, left=True)
        yield "Remove: XOR with a bit that is on", hide(op2), show(op3), bits.set(1, 0, "idle"), v.set(mask=12), items.only([2, 3], "on")

    def s1(self):
        places = {0: (-5.8, 0.2), 1: (-3.4, 1.9), 2: (-3.4, 0.2), 4: (-3.4, -1.5), 3: (-0.6, 1.9), 5: (-0.6, 0.2), 6: (-0.6, -1.5), 7: (1.8, 0.2)}
        links = [(m, m | 1 << b) for m in range(8) for b in range(3) if not m >> b & 1]
        g = Graph(places, links, directed=True, labels={m: f"{m:03b}" for m in places}, r=0.46, size=26)
        v = Vars(["mask", "binary"], 3.2, 1.8, size=34)
        yield "All subsets of three items", g.show(edges=False), v.set(mask=0, binary="000")
        done = set()
        for m in range(8):
            if m == 4:
                yield 1
            if m == 7:
                yield 2
            out = [(a, b) for a, b in links if a == m]
            yield (f"Mask {m}: every arrow goes to a larger number" if out else "Mask 7: everything is taken"), v.set(mask=m, binary=f"{m:03b}"), g.mark(m, "on"), [Create(g.edges[e]) for e in out]
            if m == 4:
                yield "To add item 0: 100 | 001 = 101", g.edge(4, 5, AMBER), g.mark(5, "warn")
                yield "To add item 1: 100 | 010 = 110", g.edge(4, 6, AMBER), g.mark(6, "warn")
        yield "Counting upward is always a valid order"

    def s2(self):
        t = [note("orders of 20 items", -6.2, 1.9, 30, INK, left=True), note("2,432,902,008,176,640,000", 0.2, 1.9, 34, RED, left=True),
             note("subsets x 20", -6.2, 1.0, 30, INK, left=True), note("20,971,520", 0.2, 1.0, 34, GREEN, left=True)]
        yield "Visit 20 cities: how many different orders?", show(t[0])
        yield "Far too many to try", show(t[1])
        yield "But there are only a million subsets", show(t[2])
        yield "times 20 for the last city", show(t[3])
        yield 1
        a = Row("route 1", -6.2, -0.3, 0.85, 0.75, size=30)
        b = Row("route 2", -6.2, -1.3, 0.85, 0.75, size=30)
        yield "Two routes through the same cities", a.show(), b.show(), [a.push(x) for x in "ABCD"], [b.push(x) for x in "ACBD"]
        yield "Same set, same last city: the future is identical", a.mark(3, "warn"), b.mark(3, "warn")
        yield "So only the shorter one matters", show(note("length 17", 0.6, -0.3, 30, GREEN), note("length 21", 0.6, -1.3, 30, RED)), [b.mark(i, "dim") for i in range(4)]
        yield 2
        yield "best[visited set][last city]", show(note("best[{A,B,C,D}][D] = 17", -6.2, -2.3, 32, AMBER, left=True))
        yield "The order itself is forgotten"

    def s3(self):
        m = 0b1101
        c = Cells(list(f"{m:04b}"), -4.0, 1.9, 0.9, 0.75, name="m", index=["8", "4", "2", "1"], size=32)
        r = Row("sub", -6.3, 0.2, 1.2, 0.65, size=26, title_w=0.9)
        r2 = Row("", -6.3, -0.6, 1.2, 0.65, size=26, title_w=0.9)
        yield "List every submask of 1101", c.show()
        yield "Start with the mask itself", r.show(), r.push(f"{m:04b}", "on")
        sub, k = m, 1
        while sub:
            nxt = (sub - 1) & m
            yield f"({sub:04b} - 1) & 1101 = {nxt:04b}", r.push(f"{nxt:04b}", "on") if k < 8 else []
            sub, k = nxt, k + 1
        yield 1
        a = [3, 1, 4, 2]
        g = Cells(a, 0, -1.6, 1.5, 0.75, name="f", index=["00", "01", "10", "11"], size=32)
        yield "Now a sum over all submasks, for every mask", [x for item in r.items for x in item.mark("dim")], g.show()
        for bit in range(2):
            for i in range(4):
                if i >> bit & 1:
                    a[i] += a[i ^ 1 << bit]
                    yield f"Bit {bit}: f[{i:02b}] += f[{i ^ 1 << bit:02b}]", g.only(i ^ 1 << bit, "blue"), g.set(i, a[i], "on"), g.items[i].mark("on")
        yield f"f[11] = 3 + 1 + 4 + 2 = {a[3]}: one pass per bit", g.only(3, "warn")
