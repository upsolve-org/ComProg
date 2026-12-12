from kit import *


def bar(x0, x1, y, state, h=0.6, label="", size=26):
    return Item(label, (x0 + x1) / 2, y, x1 - x0, h, state, size)


class PythonGuide(Film):
    def s0(self):
        file = Item("solve.py", -5.0, 0.9, 2.2, 1.0, "idle", 30)
        a, b = note("CPython", -3.2, 1.6, 30, BLUE, left=True), note("PyPy", -3.2, 0.2, 30, GREEN, left=True)
        yield "One program", file.show()
        yield "Two ways to run it", show(a, b)
        yield 1
        slow = bar(-1.5, 6.0, 1.6, "blue", label="long loop")
        warm = bar(-1.5, -0.2, 0.2, "warn", label="warm-up", size=22)
        fast = bar(-0.1, 0.9, 0.2, "on", label="")
        yield "CPython runs the loop step by step", slow.show()
        yield "PyPy compiles it first, then runs much faster", warm.show(), fast.show()
        yield 2
        yield "For a tiny program the warm-up can cost more", show(note("short program", -3.2, -0.9, 26, SOFT, left=True)), bar(-0.3, 0.2, -0.9, "blue").show(), bar(-0.3, 1.2, -1.5, "warn").show()
        yield "So time both on an input like the real tests", show(note("big input: choose PyPy", 2.0, -0.9, 28, GREEN, left=True))

    def s1(self):
        raw = Item("3 5 \\n 10 20 30", -3.6, 1.8, 5.2, 0.8, "idle", 32)
        tok = Cells(["3", "5", "10", "20", "30"], 0, 0.2, 1.1, 0.8, name="tokens", size=32)
        yield "The input is one piece of text", raw.show()
        yield "Splitting at spaces and line breaks gives tokens", tok.show(), tok.mark(range(5), "on")
        yield 1
        mem = note("10^6 numbers = about 7 MB of text, and far more as objects", 0, -1.4, 28, AMBER)
        yield "Read everything at once: short and fast", raw.mark("on")
        yield "but all of it is in memory", show(mem)
        yield 2
        yield "Line by line, only one line is in memory", tok.only((), "idle", "dim"), raw.mark("idle"), tok.mark([0, 1], "on")
        yield "Next line", tok.mark([0, 1], "dim"), tok.mark([2, 3, 4], "on")

    def s2(self):
        g = Grid([[""] * 12 for _ in range(12)], -4.2, 0.0, 0.38, 0.36, gap=0.04)
        v = Vars(["visits"], -1.0, 1.8, size=36)
        yield "One scan over 1,000 items", g.show(), g.mark([(0, c) for c in range(12)], "warn"), v.set(visits="1,000")
        yield "Scan again for every item: 1,000 times", g.mark([(r, c) for r in range(12) for c in range(12)], "warn"), v.set(visits="1,000,000")
        yield 1
        yield "A faster interpreter makes each visit cheaper", show(note("CPython    1,000,000 visits", -1.0, 0.8, 30, BLUE, left=True), note("PyPy       1,000,000 visits", -1.0, 0.2, 30, GREEN, left=True))
        yield "but the number of visits stays the same", g.mark([(r, c) for r in range(12) for c in range(12)], "bad")
        yield 2
        yield "Remember results instead of scanning again", g.only([(0, c) for c in range(12)], "on", "dim"), v.set(visits="1,000"), show(note("store it once, look it up later", -1.0, -0.7, 30, AMBER, left=True))

    def s3(self):
        a = Row("list", -6.2, 1.5, 0.95, 0.8, size=32)
        yield "Five items in a list", a.show(), [a.push(x) for x in (4, 8, 1, 9, 3)]
        yield "Remove the first: all the others move", a.pop(0), [a.mark(i, "bad") for i in range(4)]
        yield 1
        d = Row("deque", -6.2, 0.0, 0.95, 0.8, size=32)
        yield "A deque has two open ends", d.show(), [d.push(x) for x in (4, 8, 1, 9, 3)]
        yield "Take from the left or the right: nothing else moves", d.mark(0, "on"), d.mark(4, "on")
        yield 2
        yield "Queue: use a deque. Stack: a list is fine", show(note("remove first:  list O(n)   deque O(1)", -6.2, -1.2, 30, AMBER, left=True))
        yield "Ask which operation you repeat most", show(note("random access: list O(1)   deque O(n)", -6.2, -1.8, 30, SOFT, left=True))


class ContestGuide(Film):
    def s0(self):
        rows = [("Div. 4", "below 1400", "on"), ("Div. 3", "below 1600", "blue"), ("Div. 2", "below 2100", "warn"), ("Div. 1", "1900 and up", "bad")]
        items = [[Item(n, -4.6, 1.9 - i * 0.9, 2.2, 0.75, s, 30), note(r, -3.1, 1.9 - i * 0.9, 30, INK, left=True)] for i, (n, r, s) in enumerate(rows)]
        yield "Rounds come in divisions, by rating", [i.show() + show(t) for i, t in items]
        yield "Check which ones count for you", show(note("usual limits; the announcement decides", -5.7, -1.8, 26, SOFT, left=True))
        yield 1
        yield "New here? Division 4 is a good first round", items[0][0].mark("warn"), show(note("start here", 0.4, 1.9, 30, GREEN, left=True))
        yield 2
        clock = Item("2:00:00", 4.2, 0.6, 2.8, 1.0, "idle", 38)
        yield "Missed one? Take it virtually", clock.show()
        yield "The same problems and the same clock", clock.set("1:59:59", "on")

    def s1(self):
        g = Grid([["time", "points"], ["0:05", "490"], ["0:30", "440"], ["1:00", "380"]], -4.0, 0.6, 2.1, 0.8, size=30)
        yield "A 500-point problem loses value as time passes", g.show(), g.mark([(0, 0), (0, 1)], "dim"), show(note("points round", -4.0, 2.5, 28, AMBER))
        yield "Faster is worth more", g.mark((1, 1), "on"), g.mark((3, 1), "bad")
        yield 1
        h = Grid([["team", "solved", "penalty"], ["A", "5", "610"], ["B", "4", "250"], ["C", "4", "390"]], 2.9, 0.6, 1.9, 0.8, size=30)
        yield "ICPC style: the number solved comes first", h.show(), h.mark([(0, c) for c in range(3)], "dim"), show(note("ICPC round", 2.9, 2.5, 28, AMBER)), h.mark([(r, 1) for r in (1, 2, 3)], "warn")
        yield "A wins with 5, whatever its penalty", h.mark([(1, c) for c in range(3)], "on"), h.mark([(2, 1), (3, 1)], "idle")
        yield "B and C are tied: less penalty time wins", h.mark((2, 2), "on"), h.mark((3, 2), "bad")
        yield 2
        yield "Read the scoring before you start", show(note("wrong tries usually cost extra", 0, -1.8, 30, SOFT))

    def s2(self):
        step = Cells(["submit", "pretests", "system tests"], 0, 1.8, 2.9, 0.85, gap=0.5, index=False, size=30)
        yield "Your solution passes the pretests", step.show(), step.mark([0, 1], "on")
        yield "Not final yet", step.mark(2, "warn")
        yield 1
        t = Cells(["n = 5", "n = 100", "n = 1", "n = 200000"], 0, 0.1, 2.6, 0.8, gap=0.2, index=False, size=28)
        yield "The full tests include the nasty cases", t.show(), t.mark([0, 1], "on")
        yield "n = 1 crashes, or the largest n is too slow", t.mark([2, 3], "bad"), step.mark(2, "bad")
        yield 2
        yield "Try the smallest case yourself", t.mark(2, "on")
        yield "and one at the limit, with a timer", t.mark(3, "on"), step.mark(2, "on")

    def s3(self):
        steps = ["problem C, wrong on test 7", "I assumed: all values are different", "counterexample: 2 2", "fix: allow equal neighbors", "solve it again from an empty file"]
        items = [Item(s, 0, 2.1 - 0.95 * i, 9.0, 0.75, "idle", 30) for i, s in enumerate(steps)]
        yield "Go back to a problem you missed", items[0].show(), items[0].mark("bad")
        yield "Which assumption was wrong?", items[1].show(), items[1].mark("warn")
        yield 1
        yield "Find the smallest input that breaks it", items[2].show(), items[2].mark("warn")
        yield "Say the fix in one sentence", items[3].show(), items[3].mark("blue")
        yield "Close everything and write it again", items[4].show(), items[4].mark("on")


class FastIoGuide(Film):
    def s0(self):
        a = Row("input()", -6.4, 1.6, 0.9, 0.7, size=26, title_w=2.0)
        b = Row("buffer", -6.4, 0.2, 0.9, 0.7, size=26, title_w=2.0)
        yield "One call per line", a.show(), a.push("call", "bad"), show(note("1,000,000 lines", 2.8, 1.6, 28, SOFT, left=True))
        yield "Each call has a fixed cost, again and again", [a.push("call", "bad") for _ in range(3)]
        yield "A million small costs: seconds", [a.push("call", "bad") for _ in range(3)]
        yield 1
        big = Item("one large read", -1.6, 0.2, 5.6, 0.7, "on", 28)
        yield "Read a large block at once", b.show(), big.show()
        yield "Then hand out lines from memory", big.mark("blue"), show(note("well under 1 second", 2.6, 0.2, 28, GREEN, left=True))
        yield 2
        t = Cells(["3", "1", "4", "1", "5", "9"], -1.6, -1.4, 0.95, 0.75, name="tokens", index=False, size=30)
        yield "Numbers may be spread over several lines", t.show()
        yield "next() takes one token, wherever the line ends", t.pin("next", 0, AMBER), t.mark(0, "on")

    def s1(self):
        out = Row("screen", -6.4, 1.6, 0.9, 0.7, size=28, title_w=1.9)
        v = Vars(["writes"], 2.6, 1.6, size=34)
        yield "Print after every test", out.show(), v.set(writes=0)
        yield "Every flush is a separate write", out.push("7", "bad"), v.set(writes=1)
        yield "100,000 tests: 100,000 writes", out.push("3", "bad"), v.set(writes="100,000")
        yield 1
        lst = Row("answers", -6.4, 0.0, 0.9, 0.7, size=28, title_w=1.9)
        yield "Collect the answers in a list", out.clear(), lst.show(), [lst.push(x, "blue") for x in (7, 3, 12, 5)]
        yield "Join them and write once", Item("7 3 12 5", -2.6, 1.6, 3.6, 0.7, "on", 30).show(), v.set(writes=1)
        yield 2
        yield "The same answers, one write", [lst.mark(i, "on") for i in range(4)]
        yield "In C++: use newline characters, not endl", show(note("'\\n'  instead of  endl", -6.4, -1.4, 32, AMBER, left=True))

    def s2(self):
        rows = [("n", "n x n", "n log n"), ("1,000", "1,000,000", "10,000"), ("10,000", "100,000,000", "130,000"), ("200,000", "40,000,000,000", "3,500,000")]
        g = Grid([list(r) for r in rows], -1.4, 0.5, 3.2, 0.85, size=30)
        yield "Look at the largest n before choosing an idea", g.show(), g.mark([(0, c) for c in range(3)], "dim")
        yield "One second: about 10^8 simple steps in C++, 10^7 in Python", show(note("1 second", 4.9, 1.8, 26, SOFT), note("C++    10^8", 4.9, 1.2, 28, AMBER), note("Python 10^7", 4.9, 0.6, 28, AMBER))
        yield "n = 1,000: a double loop is fine", g.mark([(1, 1), (1, 2)], "on")
        yield 1
        yield "n = 200,000: the double loop needs 40 billion steps", g.mark((3, 1), "bad")
        yield "Sorting needs about 3.5 million", g.mark((3, 2), "on")
        yield "So the limit already points to n log n", g.mark((3, 0), "warn")
        yield 2
        yield "10,000: the double loop is borderline in C++", g.mark((2, 1), "warn"), g.mark((2, 2), "on")
        yield "Throw slow ideas away before writing them", g.mark([(3, 1)], "dim")

    def s3(self):
        c = Code(["solve():", "  read one test", "  seen = empty", "  compute the answer", "  store it", "", "t = read number of tests", "repeat t times: solve()", "print all answers"], -6.2, 2.2, width=6.6, gap=0.54, size=28)
        v = Vars(["test", "seen"], 1.4, 1.9, size=34, gap=0.7)
        yield "A template you can reuse", c.show()
        yield "One function handles one test", c.at(0)
        yield "Its variables live only inside it", c.at(3), v.set(test=1, seen="{4, 7}")
        yield 1
        yield "Test 2 starts with a clean state", c.at(2), v.set(test=2, seen="{}")
        bug = note("not cleared: 4 counts again", 1.1, 0.3, 28, RED, left=True)
        yield "Old data from test 1 is a classic bug", show(bug)
        yield 2
        yield "Before submitting, try n = 1", hide(bug), show(note("n = 1", 1.4, -0.5, 32, AMBER, left=True))
        yield "and the limits of the statement", show(note("all equal,  all maximum", 1.4, -1.1, 32, AMBER, left=True))


class CatalogGuide(Film):
    def s0(self):
        ask = ["largest / smallest", "how many", "can we reach", "build one"]
        tools = ["greedy, DP, binary search", "combinatorics, DP", "BFS, DFS, DSU", "constructive"]
        left = [Item(a, -4.2, 1.9 - i * 0.95, 4.0, 0.75, "idle", 28) for i, a in enumerate(ask)]
        right = [Item(t, 2.6, 1.9 - i * 0.95, 5.6, 0.75, "idle", 28) for i, t in enumerate(tools)]
        links = [arrow((-2.1, 1.9 - i * 0.95), (-0.3, 1.9 - i * 0.95), LINE) for i in range(4)]
        yield "Thousands of problems, but few kinds of questions", [i.show() for i in left]
        yield "Each kind points to a small set of tools", show(*links), [i.show() for i in right]
        yield "The catalog is this map"
        yield 1
        for i, say in enumerate(("Largest or smallest something?", "Counting?", "Reachable or not?", "Asked to output an example?")):
            yield say, [x.mark("idle") for x in left + right], left[i].mark("warn"), right[i].mark("on")
        yield 2
        yield "Then let the limits cut the list", [x.mark("idle") for x in left + right], show(note("n = 200,000: no double loops", -3.4, -2.0, 28, AMBER))
        yield "Only n or n log n tools remain", right[0].mark("on"), left[0].mark("warn")

    def s1(self):
        def chain(y, a, b, c, states=("idle", "idle", "on")):
            w = 3.6
            items = [Item(v, -4.5 + i * 4.5, y, w, 0.8, s, 26) for i, (v, s) in enumerate(zip((a, b, c), states))]
            return items, [arrow((-2.65 + i * 4.5, y), (-1.85 + i * 4.5, y), AMBER) for i in range(2)]
        one, a1 = chain(1.8, "hard problem", "known tool A", "known tool B")
        yield "A harder problem looks new", one[0].show()
        yield "Often it is two familiar tools in a row", show(*a1), one[1].show(), one[2].show()
        yield "The work is finding the step between them", [a.animate.set_color(GREEN) for a in a1]
        yield 1
        two, a2 = chain(0.4, "sum in a subtree", "Euler tour", "Fenwick tree")
        yield "Subtree sums: first flatten the tree", two[0].show(), show(a2[0]), two[1].show()
        yield "then it is a range sum", show(a2[1]), two[2].show()
        yield 2
        three, a3 = chain(-1.0, "smallest maximum", "binary search X", "greedy: X enough?")
        yield "Smallest possible maximum: guess a value X", three[0].show(), show(a3[0]), three[1].show()
        yield "then only check: is X enough?", show(a3[1]), three[2].show()

    def s2(self):
        a = [Item(t, -4.2, 2.0 - 1.1 * i, 4.2, 0.8, s, 28) for i, (t, s) in enumerate((("random small test", "idle"), ("fast solution", "blue"), ("brute force", "warn"), ("same answer?", "idle")))]
        yield "Wrong answer on test 14, and you cannot see it", show(note("wrong answer on test 14", 2.6, 2.0, 32, RED))
        yield "Make tiny random tests", a[0].show()
        yield "Solve each with your code and with a slow, obvious one", a[1].show(), a[2].show(), a[3].show()
        yield 1
        rows = [("2 1 3", "3", "3"), ("1 2", "2", "2"), ("2 2 1", "2", "3")]
        g = Grid([["test", "fast", "brute"]] + [list(r) for r in rows], 2.6, 0.0, 2.0, 0.75, size=28)
        yield "Run them again and again", g.show(), g.mark([(0, c) for c in range(3)], "dim"), g.mark([(r, c) for r in (1, 2) for c in (1, 2)], "on")
        yield "Until one differs", g.mark([(3, c) for c in range(3)], "bad"), a[3].mark("bad")
        yield 2
        yield "Three numbers are easy to trace by hand", g.mark((3, 0), "warn")
        yield "Equal values break it: that is the bug", show(note("2 2 1: equal neighbors", 2.6, -2.1, 30, GREEN))

    def s3(self):
        steps = [Item(t, -5.1 + 3.4 * i, 1.7, 3.0, 0.85, "idle", 26) for i, t in enumerate(("contest", "upsolve in 24 h", "write it yourself", "log the key idea"))]
        ar = [arrow((-3.55 + 3.4 * i, 1.7), (-3.25 + 3.4 * i, 1.7), AMBER) for i in range(3)]
        yield "Pick problems a little above your rating", steps[0].show(), show(note("your rating 1200:  try 1200 to 1500", 0, 0.4, 32, AMBER))
        yield "Too easy teaches little, too hard teaches nothing", steps[0].mark("on")
        yield "After a contest, solve the next problem you missed", show(ar[0]), steps[1].show(), steps[1].mark("on")
        yield 1
        yield "Stuck? Read the editorial, then close it", show(ar[1]), steps[2].show()
        yield "Write the code from your own understanding", steps[2].mark("on")
        yield 2
        yield "Write down what unlocked the problem", show(ar[2]), steps[3].show(), steps[3].mark("on")
        yield "One line is enough", show(note("1462F: fix one segment, count those that miss it", 0, -0.8, 30, GREEN))


class ConstructiveGuide(Film):
    def s0(self):
        c = Cells([1, 2, 3, 4], 0, 1.7, 1.1, 0.85, index=False, size=34)
        yield "Split 1..n into two groups with equal sums", c.show()
        yield "Or say that it is impossible"
        yield "n = 4: 1 + 4 = 2 + 3", c.mark([0, 3], "on"), c.mark([1, 2], "blue")
        yield 1
        t = Grid([["n", "total", "half"], ["4", "10", "5"], ["5", "15", "7.5"], ["6", "21", "10.5"], ["7", "28", "14"]], 0, -0.6, 1.9, 0.6, size=28)
        yield "Look at the total before building anything", t.show(), t.mark([(0, k) for k in range(3)], "dim")
        yield "n = 5: the total is 15, which is odd", t.mark([(2, k) for k in range(3)], "bad")
        yield "n = 6: odd again", t.mark([(3, k) for k in range(3)], "bad")
        yield "n = 7: 28 is even, so there is hope", t.mark([(4, k) for k in range(3)], "on"), t.mark([(1, k) for k in range(3)], "on")
        yield 2
        yield "Odd total: print -1 and stop", show(note("print -1", 4.6, -0.6, 32, RED))
        yield "The builder now only sees inputs that work"
        yield "Fewer special cases, fewer bugs"

    def s1(self):
        n = 7
        src = Cells(list(range(1, n + 1)), 0, 2.0, 0.95, 0.75, index=False, size=30)
        out = Cells([""] * n, 0, 0.7, 0.95, 0.75, index=False, size=30)
        yield "Order 1..7 so that all neighbor differences are distinct", src.show(), out.show()
        l, r, order = 0, n - 1, []
        while l <= r:
            order.append(l)
            l += 1
            if l <= r:
                order.append(r)
                r -= 1
        for k in range(0, n, 2):
            part = order[k:k + 2]
            yield ("Take the smallest, then the largest" if k == 0 else f"Then {' and '.join(str(i + 1) for i in part)}"), [src.mark(i, "dim") for i in part], [out.set(k + j, i + 1, "on" if j == 0 else "blue") for j, i in enumerate(part)]
        diffs = [abs(order[i] - order[i + 1]) for i in range(n - 1)]
        assert diffs == list(range(n - 1, 0, -1))
        yield f"Differences: {', '.join(map(str, diffs))}", show(*[note(d, (out.at(i) + out.at(i + 1)) / 2, 0.05, 26, AMBER) for i, d in enumerate(diffs)])
        yield 1
        g = Grid([[""] * 8 for _ in range(3)], 0, -1.5, 0.75, 0.6, size=24)
        yield "A grid to cut into connected pieces", g.show()
        snake = [(r, c if r % 2 == 0 else 7 - c) for r in range(3) for c in range(8)]
        yield "Walk it like a snake: right, down, left, down", [g.set(*k, i + 1) for i, k in enumerate(snake)]
        a = 0
        for size, st in ((5, "on"), (9, "blue"), (10, "warn")):
            yield f"Cut off the next {size} cells: always connected", [g.mark(k, st) for k in snake[a:a + size]]
            a += size
        yield 2
        yield "Try known shapes first"
        yield "Zigzag, snake, star, chain"

    def s2(self):
        row = Row("pieces of 13", -6.4, 1.9, 0.95, 0.8, size=32)
        yield "Split 13 so that every sum from 1 to 13 is possible", row.show()
        left = 13
        for p in (1, 2, 4):
            left -= p
            yield f"Take {p}: {left} left", row.push(p, "blue")
        yield f"8 does not fit into {left}, so the last piece is {left}", row.push(left, "warn")
        yield "11 = 4 + 1 + 6", row.mark(0, "on"), row.mark(2, "on"), row.mark(3, "on"), show(note("11 = 1 + 4 + 6", 2.6, 1.9, 30, GREEN, left=True))
        yield 1
        import math
        star = {0: (-4.4, -0.9), **{i: (-4.4 + 1.35 * math.cos(i * math.tau / 6), -0.9 + 1.25 * math.sin(i * math.tau / 6)) for i in range(1, 7)}}
        g = Graph(star, [(0, i) for i in range(1, 7)], r=0.2, labels={i: "" for i in star})
        yield "A star: 6 leaves, longest path 2", g.show(), show(note("star", -4.4, 0.75, 26, SOFT))
        path = {i: (-1.8 + 1.1 * i, -0.2) for i in range(7)}
        h = Graph(path, [(i, i + 1) for i in range(6)], r=0.2, labels={i: "" for i in path})
        yield "A chain: 2 leaves, longest path 6", h.show(), show(note("chain", 1.5, 0.35, 26, SOFT))
        mixed = {**{i: (-1.8 + 1.1 * i, -1.7) for i in range(5)}, 5: (3.2, -1.0), 6: (3.2, -2.4)}
        m = Graph(mixed, [(0, 1), (1, 2), (2, 3), (3, 4), (3, 5), (3, 6)], r=0.2, labels={i: "" for i in mixed})
        yield "Need a longest path of exactly 4? Make a chain of 4 edges", [m.nodes[i].show() for i in range(5)], [m.show_edge(i, i + 1) for i in range(4)], m.mark(list(range(5)), "on")
        yield "and hang the remaining vertices near its end", [m.nodes[i].show() for i in (5, 6)], [m.show_edge(3, i) for i in (5, 6)]
        yield 2
        yield "One number decides everything: the length of the chain", m.mark([5, 6], "warn")
        yield "Choose it, and the rest follows"

    def s3(self):
        yield "Many answers are correct, so the sample proves little", show(note("sample:  1 4 2 3    yours:  1 4 2 3", -6.0, 1.9, 30, INK, left=True))
        c = Code(["check(n, answer):", "  each of 1..n appears once?", "  all differences distinct?", "for n = 1 .. 200:", "  check(n, build(n))"], -6.0, 1.0, width=6.6, gap=0.54, size=28)
        yield "It only shows that one case works"
        yield "Let a small program test the rules", c.show()
        yield 1
        g = Grid([list(range(1, 9)), [""] * 8], 4.0, -0.3, 0.66, 0.7, size=26)
        yield "Is every number used once?", c.at(1)
        yield "Is every rule satisfied?", c.at(2)
        yield "Run it on every small n", c.at(4), g.show(), [g.set(1, i, "ok", "on") for i in range(5)]
        yield 2
        yield "n = 6 breaks: found it before submitting", g.set(1, 5, "bad", "bad")
        yield "A wrong submission often costs 10 or 20 minutes"
