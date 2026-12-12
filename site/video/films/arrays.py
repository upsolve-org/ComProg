import random
from bisect import bisect_left, bisect_right
from collections import deque

from kit import *


class PrefixSumsGuide(Film):
    a = [3, 1, 4, 2, 5, 2]

    def prefix(self):
        p = [0]
        for x in self.a:
            p.append(p[-1] + x)
        return p

    def s0(self):
        p = self.prefix()
        top = Cells(self.a, 0.55, 1.5, 1.0, 0.8, name="A", size=32)
        low = Cells(["0"] + [""] * 6, 0, -0.9, 1.0, 0.8, name="P", size=32)
        yield "P[i] will hold the sum of the first i values", top.show()
        yield "P starts with an extra 0", low.show(), low.mark(0, "on")
        for i in range(2):
            yield f"P[{i + 1}] = {p[i]} + {self.a[i]} = {p[i + 1]}", top.only(i, "warn"), low.only(i, "blue"), low.set(i + 1, p[i + 1], "on")
        yield 1
        for i in (2, 3):
            yield f"P[{i + 1}] = {p[i]} + {self.a[i]} = {p[i + 1]}", top.only(i, "warn"), low.only(i, "blue"), low.set(i + 1, p[i + 1], "on")
        yield "The extra 0 means P[i] never needs a special case for i = 0", low.only(0, "warn")
        yield 2
        for i in (4, 5):
            yield f"P[{i + 1}] = {p[i]} + {self.a[i]} = {p[i + 1]}", top.only(i, "warn"), low.only(i, "blue"), low.set(i + 1, p[i + 1], "on")

    def s1(self):
        p = self.prefix()
        top = Cells(self.a, 0.55, 1.5, 1.0, 0.8, name="A", size=32)
        low = Cells(p, 0, -0.5, 1.0, 0.8, name="P", size=32)
        eq = None
        yield "What is the sum of A[1..3]?", top.show(), low.show(), top.frame(1, 3)
        yield f"P[4] = {p[4]} covers A[0..3]", low.only(4, "on"), top.frame(0, 3, BLUE, "big")
        yield f"P[1] = {p[1]} covers the part we do not want", low.mark(1, "bad"), top.mark(0, "bad")
        eq = note(f"P[4] - P[1] = {p[4]} - {p[1]} = {p[4] - p[1]}", 0, -2.3, 36, GREEN)
        yield f"Subtract: {p[4]} - {p[1]} = {p[4] - p[1]}", show(eq), top.frame(1, 0, name="big")
        for k, (l, r) in enumerate(((2, 5), (0, 2), (3, 4), (1, 5))):
            if k == 0:
                yield 1
            if k == 3:
                yield 2
            new = note(f"P[{r + 1}] - P[{l}] = {p[r + 1]} - {p[l]} = {p[r + 1] - p[l]}", 0, -2.3, 36, GREEN)
            yield f"Sum of A[{l}..{r}]: two lookups, however long the range", hide(eq), show(new), top.only([], "idle"), top.frame(l, r), low.only({r + 1}, "on"), low.mark(l, "bad")
            eq = new

    def s2(self):
        d = [0] * 7
        low = Cells(d, 0, 1.2, 1.0, 0.8, name="D", size=32)
        out = Cells([""] * 6, -0.55, -1.2, 1.0, 0.8, name="A", size=32)
        yield "Six zeros, and a list D of changes", low.show(), out.show()
        yield "D[i] says how much the value changes at position i", low.mark(range(7), "idle")
        ops = [(1, 4, 5), (0, 2, 3), (3, 5, -2)]
        for k, (l, r, v) in enumerate(ops):
            if k == 0:
                yield 1
            d[l] += v
            yield f"Add {v} to A[{l}..{r}]: D[{l}] += {v}", out.frame(l, r, BLUE), low.only(l, "on"), low.set(l, d[l], "on")
            d[r + 1] -= v
            yield f"and stop it after {r}: D[{r + 1}] -= {v}", low.set(r + 1, d[r + 1], "bad")
        yield 2
        run = 0
        for i in range(6):
            run += d[i]
            yield f"Running sum of D up to {i}: {run}", out.frame(1, 0), low.only(i, "warn"), out.set(i, run, "on")

    def s3(self):
        a = [[3, 1, 2, 4], [2, 5, 1, 3], [4, 2, 6, 1], [1, 3, 2, 5]]
        p = [[0] * 5 for _ in range(5)]
        for r in range(4):
            for c in range(4):
                p[r + 1][c + 1] = a[r][c] + p[r][c + 1] + p[r + 1][c] - p[r][c]
        g = Grid(a, -3.2, 0.0, 1.0, 0.95, size=32)
        region = lambda r0, c0, r1, c1: [(r, c) for r in range(r0, r1 + 1) for c in range(c0, c1 + 1)]
        yield "Each prefix value covers a whole rectangle from the corner", g.show()
        yield f"P(3,3) = {p[3][3]}: rows 0-2, columns 0-2", g.only(region(0, 0, 2, 2), "blue")
        yield 1
        eq = [note("to build one cell:", 0.4, 2.2, 28, SOFT, left=True), note(f"rows above        + {p[2][3]}", 0.4, 1.5, 30, BLUE, left=True),
              note(f"columns to left   + {p[3][2]}", 0.4, 0.9, 30, AMBER, left=True), note(f"counted twice     - {p[2][2]}", 0.4, 0.3, 30, RED, left=True),
              note(f"the cell itself   + {a[2][2]}", 0.4, -0.3, 30, GREEN, left=True), note(f"P(3,3) = {p[3][3]}", 0.4, -1.1, 36, GREEN, left=True)]
        yield "Take the rectangle above", g.only(region(0, 0, 1, 2), "blue"), show(eq[0], eq[1])
        yield "and the rectangle to the left", g.only(region(0, 0, 2, 1), "warn"), show(eq[2])
        yield "Their overlap was counted twice: subtract it once", g.only(region(0, 0, 1, 1), "bad"), show(eq[3])
        yield "Add the cell itself", g.only((2, 2), "on"), show(eq[4], eq[5])
        yield 2
        q = p[4][4] - p[1][4] - p[4][1] + p[1][1]
        yield "Query rows 1-3, columns 1-3", hide(*eq), g.only(region(1, 1, 3, 3), "on")
        t = [note(f"whole            {p[4][4]}", 0.4, 1.5, 30, INK, left=True), note(f"- top strip      {p[1][4]}", 0.4, 0.9, 30, RED, left=True),
             note(f"- left strip     {p[4][1]}", 0.4, 0.3, 30, RED, left=True), note(f"+ corner         {p[1][1]}", 0.4, -0.3, 30, AMBER, left=True), note(f"= {q}", 0.4, -1.1, 36, GREEN, left=True)]
        yield "Whole rectangle, minus the top strip", show(t[0], t[1]), g.mark(region(0, 0, 0, 3), "bad")
        yield "minus the left strip, plus the corner removed twice", show(t[2], t[3]), g.mark(region(1, 0, 3, 0), "bad"), g.mark((0, 0), "warn")
        yield f"Four lookups give {q}", show(t[4])


class BinarySearchGuide(Film):
    def s0(self):
        caps = list(range(1, 11))
        loads = [4, 2, 5, 3, 1, 3]
        days = 3

        def need(cap):
            used, left = 1, cap
            for x in loads:
                if x > left:
                    used, left = used + 1, cap
                left -= x
            return used
        ok = [c >= max(loads) and need(c) <= days for c in caps]
        first = ok.index(True)
        load = Cells(loads, 0, 1.8, 0.9, 0.75, name="loads", index=False, size=30)
        c = Cells(caps, 0, -0.5, 0.95, 0.8, name="capacity", index=False, size=30)
        c2 = [note("no" if not v else "yes", c.at(i), -1.25, 26, RED if not v else GREEN) for i, v in enumerate(ok)]
        yield "Ship these loads in order within 3 days", load.show()
        yield "What is the smallest daily capacity that works?", c.show()
        for i in (1, 3):
            yield f"Capacity {caps[i]}: fails", c.mark(i, "bad"), show(c2[i])
        yield 1
        for i in (8, 6):
            yield f"Capacity {caps[i]}: works, {need(caps[i])} days", c.mark(i, "on"), show(c2[i])
        yield f"The answers are what we search, not the loads", load.mark(range(6), "dim")
        yield 2
        rest = [i for i in range(10) if i not in (1, 3, 6, 8)]
        yield "Everything below a failure fails too", [c.mark(i, "bad") + show(c2[i]) for i in rest if not ok[i]]
        yield "Everything above a success works too", [c.mark(i, "on") + show(c2[i]) for i in rest if ok[i]]
        yield f"One flip from no to yes: the answer is {caps[first]}", c.frame(first, first, AMBER)

    def s1(self):
        a = [2, 3, 5, 8, 11, 13, 17, 19, 23, 29, 31]
        x = 17
        c = Cells(a, 0, 1.0, 0.95, 0.8, size=30)
        code_ = Code(["lo = -1, hi = n", "while hi - lo > 1:", "  mid = (lo + hi) // 2", "  if a[mid] >= x: hi = mid", "  else: lo = mid"], -2.6, -0.65, width=5.2, gap=0.44)
        yield "Find the first value that is at least 17", c.show(), code_.show()
        yield "lo starts before the array: always too small", c.pin("lo", -0.72, RED, False), code_.at(0)
        yield "hi starts after it: always big enough", c.pin("hi", 10.72, GREEN, False)
        yield 1
        lo, hi, k = -1, len(a), 0
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if hi - lo == 3 or k == 3:
                yield 2
            yield f"mid = {mid}: is {a[mid]} >= 17?", c.pin("mid", mid, AMBER), c.mark(mid, "warn"), code_.at(2)
            if a[mid] >= x:
                yield "Yes: hi moves to mid", c.mark(range(mid, hi), "on"), c.pin("hi", mid, GREEN, False), code_.at(3)
                hi = mid
            else:
                yield "No: lo moves to mid, and stays on the too-small side", c.mark(range(lo + 1, mid + 1), "bad"), c.pin("lo", mid, RED, False), code_.at(4)
                lo = mid
            k += 1
        yield f"lo and hi are neighbors: hi = {hi} is the answer", c.unpin("mid"), c.frame(hi, hi, AMBER), code_.at(1)

    def s2(self):
        a = [1, 3, 4, 4, 4, 7, 9, 12]
        c = Cells(a, 0, 0.7, 1.05, 0.85, size=32)
        yield "A sorted array. Where does 4 belong?", c.show()
        yield "All positions before, inside and after the 4s", c.mark([2, 3, 4], "warn")
        yield 1
        l, r = bisect_left(a, 4), bisect_right(a, 4)
        for i in range(l + 1):
            yield f"bisect_left: {a[i]} {'< 4, keep going' if a[i] < 4 else '>= 4, stop'}", c.pin("left", i, GREEN)
        for i in (l + 1, r):
            yield f"bisect_right: {a[i]} {'is not > 4, keep going' if a[i] <= 4 else '> 4, stop'}", c.pin("right", i, AMBER, False)
        yield 2
        yield f"left = {l}, right = {r}", c.frame(l, r - 1), c.mark([2, 3, 4], "on")
        yield f"{r} - {l} = {r - l} copies of 4", show(note(f"right - left = {r - l}", 0, -1.9, 38, GREEN))
        yield f"For 5: both give {bisect_left(a, 5)}, so 0 copies", c.frame(1, 0), c.pin("left", 5, GREEN), c.pin("right", 5, AMBER, False)

    def s3(self):
        f = lambda t: t * t - 2
        lo, hi = 1.0, 2.0
        x0, x1 = -5.6, 5.6
        pos = lambda t: x0 + (t - 1) * (x1 - x0)
        axis = line((x0, 1.0), (x1, 1.0), LINE, 5)
        ends = [note("1.0", x0, 0.5, 24, SOFT), note("2.0", x1, 0.5, 24, SOFT)]
        bar = line((x0, 1.0), (x1, 1.0), GREEN, 14)
        v = Vars(["round", "lo", "hi", "width"], -2.2, -0.2)
        yield "Find the square root of 2 between 1 and 2", show(axis, *ends), Create(bar)
        yield "Testing while hi - lo > epsilon can loop forever on rounding", v.set(round=0, lo=lo, hi=hi)
        for k in range(1, 12):
            if k == 3:
                yield 1
            if k == 8:
                yield 2
            mid = (lo + hi) / 2
            low = f(mid) < 0
            lo, hi = (mid, hi) if low else (lo, mid)
            new = line((pos(lo), 1.0), (max(pos(hi), pos(lo) + 0.03), 1.0), GREEN, 14)
            yield f"{mid:.6f} squared is {'below' if low else 'above'} 2: keep the {'right' if low else 'left'} half", Transform(bar, new), v.set(round=k, lo=f"{lo:.6f}", hi=f"{hi:.6f}", width=f"1/{2 ** k}")


class TernarySearchGuide(Film):
    f = staticmethod(lambda t: (t - 6.2) ** 2 * 0.5 + 1)

    def s0(self):
        p = Plot(self.f, 0, 10, -5.5, 5.5, -1.8, 2.3)
        yield "A cost that falls, then rises", p.show()
        for t in (1, 3.5, 6.2, 8.5):
            yield f"At {t}: cost {self.f(t):.1f}", p.pin("t", t, AMBER)
        yield 1
        yield "One lowest point and no other dip: unimodal", p.pin("t", 6.2, GREEN)
        yield "Left of it the curve only falls", show(p.shade(0, 6.2, BLUE))
        yield "Right of it the curve only rises", show(p.shade(6.2, 10, AMBER))
        yield 2
        flat = line((p.px(2.0), p.py(self.f(3.2)) + 0.5), (p.px(4.4), p.py(self.f(3.2)) + 0.5), RED, 8)
        yield "A flat stretch would break it: equal costs give no direction", show(flat)
        yield "So check for plateaus first", hide(flat)

    def rounds(self, n):
        l, r = 0.0, 10.0
        for _ in range(n):
            a, b = l + (r - l) / 3, r - (r - l) / 3
            left = self.f(a) < self.f(b)
            yield l, r, a, b, left
            l, r = (l, b) if left else (a, r)

    def s1(self):
        p = Plot(self.f, 0, 10, -5.5, 5.5, -1.8, 2.3)
        yield "Look at the interval from L to R", p.show(), p.pin("L", 0, SOFT), p.pin("R", 10, SOFT)
        rs = list(self.rounds(3))
        for k, (l, r, a, b, left) in enumerate(rs):
            yield f"Probe one third and two thirds", p.pin("m1", a, BLUE), p.pin("m2", b, AMBER)
            if k == 0:
                yield 1
            if k == 1:
                yield 2
            yield f"f(m1) = {self.f(a):.1f}, f(m2) = {self.f(b):.1f}: {'m1' if left else 'm2'} is lower"
            yield f"The minimum cannot be {'right of m2' if left else 'left of m1'}: drop that third", show(p.shade(b, r) if left else p.shade(l, a)), p.unpin("m1", "m2"), p.pin("R", b, SOFT) if left else p.pin("L", a, SOFT)

    def s2(self):
        axis = line((-5.5, 2.2), (5.5, 2.2), LINE, 4)
        yield "Each round keeps 2/3 of the interval", show(axis)
        l, r = 0.0, 10.0
        x = lambda t: -5.5 + t * 1.1
        rows = list(self.rounds(14))
        for k, (l, r, a, b, left) in enumerate(rows[:9]):
            if k == 4:
                yield 1
            if k == 8:
                yield 2
            y = 1.8 - k * 0.42
            yield f"Round {k}: width {r - l:.2f}", show(line((x(l), y), (x(r), y), GREEN, 14))
        yield "After 80 rounds: 10 x (2/3)^80, about 10 ^ -13"
        yield "Each probe only needs the cost at one point"

    def s3(self):
        f = [40, 31, 23, 17, 12, 9, 7, 8, 11, 16, 22]
        c = Cells(f, 0, 0.9, 0.95, 0.8, size=30, name="f")
        l, r = 0, 10
        yield "Now only whole numbers are allowed", c.show(), c.pin("L", 0, SOFT, False), c.pin("R", 10, SOFT, False)
        while r - l > 3:
            a, b = l + (r - l) // 3, r - (r - l) // 3
            yield f"m1 = {a}, m2 = {b}: compare {f[a]} and {f[b]}", c.pin("m1", a, BLUE), c.pin("m2", b, AMBER)
            if f[a] < f[b]:
                yield "Drop everything from m2 on", c.mark(range(b + 1, r + 1), "dim"), c.pin("R", b, SOFT, False)
                r = b
            else:
                yield "Drop everything before m1", c.mark(range(l, a), "dim"), c.pin("L", a, SOFT, False)
                l = a
        yield 1
        yield f"Only {r - l + 1} numbers left: the thirds would now collide", c.unpin("m1", "m2")
        yield "Stop splitting here", c.frame(l, r)
        yield 2
        best = l
        for i in range(l, r + 1):
            best = i if f[i] < f[best] else best
            yield f"Check {i}: cost {f[i]}, best so far is {f[best]}", c.pin("i", i, GREEN), c.mark(i, "warn")
        yield f"The minimum is at {best}", c.mark(best, "on")


class TwoPointersGuide(Film):
    def s0(self):
        a = [2, 1, 3, 2, 4, 1, 2, 3]
        c = Cells(a, 0, 1.2, 1.0, 0.85, size=32)
        v = Vars(["sum", "L moves", "R moves"], -2.0, -0.6)
        yield "Longest run with a sum of at most 7", c.show()
        l = s = lm = 0
        for r, x in enumerate(a):
            if r == 3:
                yield 1
            if r == 6:
                yield 2
            s += x
            yield f"R moves right: sum {s}", c.pin("R", r, GREEN), c.pin("L", l, AMBER, False), c.mark(r, "on"), v.set(**{"sum": s, "R moves": r + 1, "L moves": lm})
            drop = []
            while s > 7:
                s -= a[l]
                drop.append(l)
                l += 1
                lm += 1
            if drop:
                yield f"Too big: L moves right until the sum is {s}", c.mark(drop, "dim"), c.pin("L", l, AMBER, False), v.set(**{"sum": s, "L moves": lm})
        yield f"{lm} + {len(a)} moves for {len(a)} items: neither pointer ever goes back", c.only([], "idle")

    def s1(self):
        a = [1, 3, 4, 6, 8, 11, 13, 17]
        t = 14
        c = Cells(a, 0, 1.0, 1.05, 0.85, size=32)
        eq = note("target 14", 0, -1.3, 38, AMBER)
        yield "The values are sorted", c.show()
        yield "Find two of them that add up to 14", show(eq)
        l, r = 0, len(a) - 1
        yield "Start at the smallest and the largest", c.pin("L", l, BLUE), c.pin("R", r, AMBER)
        k = 0
        while a[l] + a[r] != t:
            if k == 1:
                yield 1
            s = a[l] + a[r]
            new = note(f"{a[l]} + {a[r]} = {s}  {'<' if s < t else '>'}  14", 0, -1.3, 38, RED)
            if s < t:
                yield f"{s} is too small: {a[l]} is useless with anything left, so L moves", hide(eq), show(new), c.mark(l, "dim"), c.pin("L", l + 1, BLUE)
                l += 1
            else:
                yield f"{s} is too big: {a[r]} is useless with anything left, so R moves", hide(eq), show(new), c.mark(r, "dim"), c.pin("R", r - 1, AMBER)
                r -= 1
            eq = new
            k += 1
        yield 2
        yield f"{a[l]} + {a[r]} = 14: found", hide(eq), show(note(f"{a[l]} + {a[r]} = 14", 0, -1.3, 42, GREEN)), c.mark([l, r], "on")
        yield f"{k + 1} comparisons instead of {len(a) * (len(a) - 1) // 2} pairs"

    def s2(self):
        s = "abcadbce"
        c = Cells(list(s), 0, 1.0, 1.05, 0.85, size=34)
        best = Vars(["length", "best"], -1.6, -0.9)
        yield "Longest stretch with no repeated letter", c.show()
        l = b = 0
        for r, ch in enumerate(s):
            if r == 2:
                yield 1
            if r == 6:
                yield 2
            clash = s.find(ch, l, r)
            yield f"Take {ch}" + (f": {ch} is already inside" if clash >= 0 else ": new"), c.frame(l, r, RED if clash >= 0 else GREEN), c.mark(r, "bad" if clash >= 0 else "on"), c.pin("R", r, GREEN), c.pin("L", l, AMBER, False)
            if clash >= 0:
                yield f"L passes the old {ch}", c.mark(range(l, clash + 1), "dim"), c.mark(r, "on"), c.frame(clash + 1, r), c.pin("L", clash + 1, AMBER, False)
                l = clash + 1
            b = max(b, r - l + 1)
            if r in (2, 5, 7):
                yield f"Length {r - l + 1}, best {b}", best.set(length=r - l + 1, best=b)

    def s3(self):
        a, b = [1, 3, 3, 6, 8], [2, 3, 5, 8, 9]
        ca, cb = Cells(a, -0.6, 1.7, 0.95, 0.75, name="A", index=False, size=30), Cells(b, -0.6, 0.3, 0.95, 0.75, name="B", index=False, size=30)
        out = Row("merged", -6.4, -1.5, 0.8)
        yield "Two sorted lists to merge into one", ca.show(), cb.show(), out.show()
        yield "One pointer at the head of each", ca.pin("i", 0, BLUE), cb.pin("j", 0, AMBER, False)
        yield 1
        i = j = 0
        last = None
        step = 0
        while i < len(a) or j < len(b):
            from_a = j >= len(b) or i < len(a) and a[i] <= b[j]
            x = a[i] if from_a else b[j]
            if step == 5:
                yield 2
            move = (ca.mark(i, "dim"), ca.pin("i", i + 1, BLUE)) if from_a else (cb.mark(j, "dim"), cb.pin("j", j + 1, AMBER, False))
            if x == last:
                yield f"{x} again: skip the copy", move
            else:
                yield f"Take the smaller head: {x}", move, out.push(x, "blue" if from_a else "warn")
            last = x
            i, j = (i + 1, j) if from_a else (i, j + 1)
            step += 1


class SlidingWindowGuide(Film):
    def s0(self):
        a = [4, 2, 7, 1, 3, 6, 2, 5]
        c = Cells(a, 0, 1.0, 1.05, 0.85, size=32)
        v = Vars(["sum"], -0.9, -1.1, size=40)
        s = sum(a[:4])
        yield f"The window knows its own sum: {s}", c.show(), c.frame(0, 3), v.set(sum=s)
        yield "When it moves, most of it stays the same", c.mark([1, 2, 3], "blue")
        yield 1
        for r in (4, 5, 6):
            if r == 5:
                yield 2
            s += a[r]
            yield f"{a[r]} enters on the right: {s}", c.only(r, "on"), c.frame(r - 4, r), v.set(sum=s)
            s -= a[r - 4]
            yield f"{a[r - 4]} leaves on the left: {s}", c.only(r - 4, "bad"), c.frame(r - 3, r), v.set(sum=s)
        yield "Two operations per move, whatever the window size", c.only([], "idle")

    def s1(self):
        a = [2, 5, 1, 8, 2, 9, 1, 3]
        k = 3
        c = Cells(a, 0, 1.2, 1.05, 0.85, size=32)
        v = Vars(["sum", "best"], -1.2, -0.8, size=36)
        s = 0
        yield "K = 3: build the first window", c.show()
        for i in range(k):
            s += a[i]
            yield f"Add A[{i}]: sum {s}", c.frame(0, i), c.mark(i, "on"), v.set(sum=s)
        best = s
        yield 1
        for i in range(k, len(a)):
            if i == 6:
                yield 2
            s += a[i] - a[i - k]
            best = max(best, s)
            yield f"+ A[{i}] = {a[i]},  - A[{i - k}] = {a[i - k]}:  sum {s}", c.frame(i - k + 1, i), c.mark(i, "on"), c.mark(i - k, "dim"), v.set(sum=s, best=best)

    def s2(self):
        a = [2, 3, 1, 2, 4, 3, 1]
        need = 7
        c = Cells(a, 0, 1.2, 1.05, 0.85, size=32)
        v = Vars(["sum", "best"], -1.2, -0.8, size=36)
        yield "Shortest run with a sum of at least 7", c.show()
        l = s = 0
        best = None
        events = 0
        for r, x in enumerate(a):
            s += x
            if r == 3:
                yield 1
            yield f"Grow right: sum {s}", c.frame(l, r, GREEN if s >= need else AMBER), c.mark(r, "on"), v.set(sum=s)
            while s >= need:
                n = r - l + 1
                best = n if best is None else min(best, n)
                events += 1
                if events == 4:
                    yield 2
                s -= a[l]
                yield f"Valid with length {n}. Drop {a[l]} and test again", c.mark(l, "dim"), c.frame(l + 1, r, GREEN if s >= need else AMBER), v.set(sum=s, best=best)
                l += 1

    def s3(self):
        a = [2, 1, 3, 2, 1]
        limit = 5
        c = Cells(a, -2.6, 1.6, 1.0, 0.8, size=32)
        v = Vars(["total"], -4.6, -1.3, size=40)
        yield "Count every run with a sum of at most 5", c.show(), v.set(total=0)
        l = s = total = 0
        old = []
        for r, x in enumerate(a):
            if r == 1:
                yield 1
            if r == 4:
                yield 2
            s += x
            drop = []
            while s > limit:
                s -= a[l]
                drop.append(l)
                l += 1
            n = r - l + 1
            total += n
            runs = [note(str(a[i:r + 1]).replace(" ", ""), 1.6, 1.9 - 0.65 * k, 30, GREEN, left=True) for k, i in enumerate(range(l, r + 1))]
            yield f"R = {r}: the window is A[{l}..{r}]", c.frame(l, r), c.mark(drop, "dim"), c.mark(r, "on"), hide(*old)
            yield f"{n} run{'s' if n > 1 else ''} end{'s' if n == 1 else ''} here: R - L + 1 = {n}", show(*runs), v.set(total=total)
            old = runs


class SortingGuide(Film):
    def s0(self):
        a = [7, 2, 9, 4, 7, 1, 4]
        c = Cells(a, 0, 0.8, 1.05, 0.9, index=False, size=34)
        yield "Are there equal values? Unsorted, every pair needs a check", c.show()
        yield "Equal values can sit far apart", c.mark([0, 4], "warn"), c.mark([3, 6], "blue")
        yield 1
        n = len(a)
        order = list(a)
        for i in range(1, n):
            j = i
            while j and order[j - 1] > order[j]:
                j -= 1
                order[j], order[j + 1] = order[j + 1], order[j]
            moves = []
            item = c.items.pop(i)
            c.items.insert(j, item)
            for k, it in enumerate(c.items):
                moves += it.move(c.at(k), c.y)
            yield f"Put {item.value} in its place", moves
        yield 2
        yield "Now equal values are neighbors", [x for k in range(n - 1) if order[k] == order[k + 1] for x in c.frame(k, k + 1, GREEN, str(k))]
        yield "One pass over neighbors finds them all"

    def s1(self):
        people = [("Ana", 3), ("Ben", 5), ("Cy", 3), ("Dee", 4), ("Eve", 5)]
        rows = [Item(f"{n:<4}{s}", -4.2, 1.9 - i * 0.85, 2.8, 0.7, size=30) for i, (n, s) in enumerate(people)]
        keys = [Item(f"({-s}, {n})", 0.2, 1.9 - i * 0.85, 3.6, 0.7, "blue", 28) for i, (n, s) in enumerate(people)]
        yield "Highest score first, then by name", [r.show() for r in rows]
        yield "The key turns each row into a tuple", [k.show() for k in keys[:2]]
        yield "Tuples compare left to right", [k.show() for k in keys[2:]]
        yield 1
        yield "-5 sorts before -3, so high scores come first", [k.mark("on") for k, (_, s) in zip(keys, people) if s == 5]
        yield "Equal scores fall through to the name", [k.mark("warn") for k, (_, s) in zip(keys, people) if s == 3]
        yield 2
        order = sorted(range(5), key=lambda i: (-people[i][1], people[i][0]))
        for place, i in enumerate(order):
            y = 1.9 - place * 0.85
            yield f"Place {place + 1}: {people[i][0]}", show(note(f"{place + 1}. {people[i][0]} {people[i][1]}", 3.4, y, 32, GREEN, left=True)), rows[i].mark("on")

    def s2(self):
        spans = [(1, 5), (2, 7), (4, 8), (6, 10)]
        s = Spans(spans, 0, 11, top=2.3, gap=0.55)
        v = Vars(["active", "most"], -5.4, -1.2, size=34)
        yield "How many intervals overlap at once?", s.show()
        events = sorted([(a, 1, i) for i, (a, b) in enumerate(spans)] + [(b, -1, i) for i, (a, b) in enumerate(spans)], key=lambda e: (e[0], e[1]))
        yield "Every start is +1, every end is -1", [show(line((s.map(t), s.ruler_y - 0.02), (s.map(t), s.ruler_y + 0.2), GREEN if d > 0 else RED, 6)) for t, d, _ in events]
        yield 1
        sweep = line((s.map(0), 2.6), (s.map(0), s.ruler_y), AMBER, 5)
        yield "Sweep from left to right", Create(sweep), v.set(active=0, most=0)
        on = most = 0
        for k, (t, d, i) in enumerate(events):
            if k == 5:
                yield 2
            on += d
            most = max(most, on)
            yield f"t = {t}: {'a start, +1' if d > 0 else 'an end, -1'}", sweep.animate.move_to([s.map(t), (2.6 + s.ruler_y) / 2, 0]), s.mark(i, "on" if d > 0 else "dim"), v.set(active=on, most=most)

    def s3(self):
        a = [900000, 42, 7_000_000, 42, 1_000_000_000]
        c = Cells([f"{x:,}" for x in a], 0.6, 1.8, 2.15, 0.8, name="A", index=False, size=26)
        yield "Five values, up to a billion", c.show()
        yield "An array with a billion slots is too big", c.mark(4, "bad")
        u = sorted(set(a))
        s = Cells([f"{x:,}" for x in u], 0.6, 0.2, 2.15, 0.8, name="sorted", size=26)
        yield "Sort the distinct values", c.mark(4, "idle"), s.show()
        yield 1
        r = Cells([""] * 5, 0.6, -1.7, 2.15, 0.8, name="rank", index=False, size=32)
        yield "Each value becomes its position in that list", r.show()
        for i, x in enumerate(a):
            if i == 4:
                yield 2
            k = u.index(x)
            yield f"{x:,} is at position {k}", c.only(i, "warn"), s.only(k, "warn"), r.set(i, k, "on")
        yield "The order is the same, and 4 slots are enough", c.only([], "idle"), s.only([], "idle")


class GreedyGuide(Film):
    def s0(self):
        coins = [25, 10, 5, 1]
        row = Cells(coins, 0, 1.8, 1.1, 0.85, name="coins", index=False, size=32)
        v = Vars(["left"], -5.6, 0.3, size=38)
        paid = Row("paid", -5.6, -1.0, 0.85, 0.75)
        left = 67
        yield "Pay 67 with as few coins as possible", row.show(), v.set(left=left), paid.show()
        while left > 12:
            c = next(x for x in coins if x <= left)
            left -= c
            yield f"Take the largest coin that fits: {c}", row.only(coins.index(c), "on"), paid.push(c, "on"), v.set(left=left)
        yield 1
        while left:
            c = next(x for x in coins if x <= left)
            left -= c
            yield f"Take {c}, and never look back", row.only(coins.index(c), "on"), paid.push(c, "on"), v.set(left=left)
        yield 2
        yield "It depends on the coins. With 4, 3, 1, pay 6:", row.only([], "dim")
        yield "Greedy takes 4 + 1 + 1, but 3 + 3 is better", show(note("4 + 1 + 1", -2.2, -2.2, 34, RED), note("3 + 3", 1.6, -2.2, 34, GREEN))
        yield "So a greedy rule needs a proof"

    def s1(self):
        spans = sorted([(0, 6), (1, 4), (3, 5), (5, 7), (3, 9), (6, 10), (8, 11)], key=lambda s: s[1])
        s = Spans(spans, 0, 12, top=2.4, gap=0.52)
        v = Vars(["last end", "count"], 2.8, -2.0, size=30, gap=0.5)
        v.x = -5.4
        yield "Sorted by finish time, earliest on top", s.show()
        last = n = 0
        yield "Nothing is booked yet", v.set(**{"last end": 0, "count": 0})
        for k, (a, b) in enumerate(spans):
            if k == 1:
                yield 1
            if k == 5:
                yield 2
            if a >= last:
                last, n = b, n + 1
                yield f"{a}-{b} starts after the last one ended: take it", s.mark(k, "on"), v.set(**{"last end": last, "count": n})
            else:
                yield f"{a}-{b} starts at {a}, before {last}: skip", s.mark(k, "dim")
        yield f"{n} events. Finishing early leaves the most room"

    def s2(self):
        def row(y, jobs, state):
            x, out = -5.4, []
            for name, w in jobs:
                out.append(Item(name, x + w / 2, y, w - 0.06, 0.8, state, 30))
                x += w
            return out
        best = row(1.5, [("X", 3.2), ("B", 2.6), ("C", 3.4)], "blue")
        mine = row(-0.6, [("A", 2.2), ("B", 2.6), ("C", 3.4)], "on")
        tags = [note("some best schedule", -5.4, 2.3, 28, BLUE, left=True), note("greedy picks A: it ends first", -5.4, 0.25, 28, GREEN, left=True)]
        yield "Imagine a best schedule that starts with X", show(tags[0]), [i.show() for i in best]
        yield "Greedy starts with A, which ends no later than X", show(tags[1]), mine[0].show()
        yield 1
        yield "Mark where A ends", show(line((-3.2, 2.0), (-3.2, 1.0), AMBER, 5).set_z_index(3), line((-3.2, -0.1), (-3.2, -1.1), AMBER, 5).set_z_index(3))
        yield "Swap X for A: B still starts after A ends", best[0].mark("bad"), mine[1].show()
        yield "The rest fits unchanged", mine[2].show(), best[1].mark("on"), best[2].mark("on")
        yield "Same number of jobs, so starting with A is also best"
        yield 2
        t = [note(f"random test {i}: greedy {g}, brute force {b}", -5.4, -1.6 - 0.45 * k, 26, GREEN, left=True) for k, (i, g, b) in enumerate([(1, 3, 3), (2, 4, 4), (3, 2, 2)])]
        for m in t:
            yield "Still compare with brute force on small cases", show(m)

    def s3(self):
        jobs = [(3, 5), (4, 6), (8, 3), (9, 2), (10, 4)]
        c = Cells([f"{t} by {d}" for d, t in jobs], 0, 1.7, 2.3, 0.85, name="", index=False, size=28)
        h = Row("chosen (longest first)", -6.2, -0.4, 0.9, 0.75)
        v = Vars(["time used"], -6.2, -1.8, size=34)
        yield "Jobs as 'length by deadline'. Finish as many as possible", c.show()
        chosen, used = [], 0
        first = True
        for k, (d, t) in enumerate(jobs):
            if k == 1:
                yield 1
            if k == 4:
                yield 2
            used += t
            chosen.append(t)
            chosen.sort(reverse=True)
            yield f"Accept the job of length {t}: time {used}", (h.show() if first else []), c.only(k, "warn"), h.insert(chosen.index(t), t, "on"), v.set(**{"time used": used})
            first = False
            if used > d:
                worst = chosen.pop(0)
                used -= worst
                yield f"{used + worst} > {d}: regret the longest job, {worst}", h.pop(0), v.set(**{"time used": used})
        yield f"{len(chosen)} jobs fit", [h.mark(i, "blue") for i in range(len(chosen))]


class MonotonicGuide(Film):
    def s0(self):
        a = [3, 7, 4, 6, 2, 8]
        c = Cells(a, 0, 1.7, 1.05, 0.85, size=32)
        s = Row("stack", -5.0, -0.9, 0.95, 0.8, size=30)
        yield "Keep the stack increasing from bottom to top", c.show(), s.show()
        st, n = [], 0
        for i, x in enumerate(a):
            yield f"{x} arrives", c.only(i, "warn"), c.pin("i", i, AMBER)
            if i == 1:
                yield 1
            if i == 4:
                yield 2
            while st and st[-1] > x:
                y = st.pop()
                yield f"{y} > {x}: pop {y}, it can never be the minimum again", s.pop()
            st.append(x)
            yield f"Push {x}", s.push(x, "on")

    def s1(self):
        a = [5, 3, 1, 4, 2, 6]
        c = Cells(a, 0, 1.9, 1.05, 0.8, name="A", index=False, size=32)
        r = Cells([""] * 6, 0, 0.7, 1.05, 0.8, name="next greater", index=False, size=32)
        s = Row("stack", -5.2, -1.2, 0.95, 0.8, size=30)
        yield "Values wait on the stack until something bigger comes", c.show(), r.show(), s.show()
        st = []
        marked = False
        for i, x in enumerate(a):
            if i == 5:
                yield 2
            while st and a[st[-1]] < x:
                if not marked:
                    marked = True
                    yield 1
                j = st.pop()
                yield f"{x} is bigger than {a[j]}: that is its answer", c.mark(i, "warn"), r.set(j, x, "on"), s.pop(), c.mark(j, "dim")
            below = f", {a[st[-1]]} below it is its greater neighbor on the left" if st and i == 3 else ""
            st.append(i)
            yield f"Push {x}{below}", c.mark(i, "blue"), s.push(x, "blue")
        yield "Nothing bigger follows 6", r.set(5, -1, "bad")

    def s2(self):
        a = [4, 2, 5, 3, 1, 2, 6, 1]
        k = 3
        c = Cells(a, 0, 1.6, 1.0, 0.85, size=32)
        q = Row("deque", -5.4, -0.6, 0.95, 0.8, size=30)
        out = Row("max", -5.4, -1.9, 0.95, 0.8, size=30, title_w=1.35)
        yield "Largest value in each window of 3", c.show(), q.show(), out.show()
        d = deque()
        for i, x in enumerate(a):
            if i == 2:
                yield 1
            if i == 6:
                yield 2
            if d and d[0] <= i - k:
                yield f"{a[d[0]]} left the window: drop it from the front", q.pop(0), c.frame(i - k + 1, i)
                d.popleft()
            n = 0
            while d and a[d[-1]] <= x:
                d.pop()
                n += 1
            pops = []
            for _ in range(n):
                pops += q.pop()
            d.append(i)
            yield (f"{x} removes {n} smaller value{'s' if n > 1 else ''} from the back" if n else f"{x} goes to the back"), c.frame(max(0, i - k + 1), i), pops, q.push(x, "on")
            if i >= k - 1:
                yield f"The front is the maximum: {a[d[0]]}", out.push(a[d[0]], "warn")

    def s3(self):
        h = [2, 1, 5, 6, 2, 3]
        b = Bars(h, -2.6, -1.9, 1.0, 0.62)
        v = Vars(["area", "best"], 2.2, 1.2, size=38, gap=0.8)
        yield "Six bars of different heights", b.show()
        yield "What is the largest rectangle that fits inside them?"
        yield "Each bar stretches until it meets a shorter one", b.mark(range(6), "idle")
        st, best = [], 0
        shape = None
        yield 1
        k = 0
        for i, x in enumerate(h + [0]):
            while st and h[st[-1]] >= x:
                j = st.pop()
                l = st[-1] + 1 if st else 0
                area = h[j] * (i - l)
                best = max(best, area)
                new = b.area(l, i - 1, h[j], GREEN if area == best else AMBER)
                if k == 3:
                    yield 2
                k += 1
                yield f"Height {h[j]} spans {i - l} bar{'s' if i - l > 1 else ''}: area {area}", (Transform(shape, new) if shape is not None else Create(new)), v.set(area=area, best=best)
                shape = new if shape is None else shape
            st.append(i)
        yield f"The best rectangle has area {best}", Transform(shape, b.area(2, 3, 5)), v.set(area=best)


class MoSqrtGuide(Film):
    a = [3, 1, 4, 1, 5, 9, 2, 6, 5]

    def s0(self):
        a = self.a
        c = Cells(a, 0, 0.2, 1.0, 0.85, size=32)
        sums = [Item(sum(a[i:i + 3]), c.at(i + 1), 1.8, 3.1, 0.75, "blue", 32) for i in (0, 3, 6)]
        yield "Nine values, blocks of three", c.show(), [c.frame(i, i + 2, BLUE, str(i)) for i in (0, 3, 6)]
        for k, i in enumerate((0, 3, 6)):
            yield f"Block {k} stores its sum: {sums[k].value}", sums[k].show()
        yield 1
        v = Vars(["sum"], -0.9, -1.7, size=40)
        yield "Sum of A[2..7]", c.frame(2, 7, AMBER, "q"), v.set(sum=0)
        yield "Left edge: one value by itself", c.mark(2, "on"), v.set(sum=4)
        yield "Middle block: use the stored sum", sums[1].mark("on"), v.set(sum=4 + 15)
        yield "Right edge: two values by themselves", c.mark([6, 7], "on"), v.set(sum=4 + 15 + 8)
        yield 2
        yield "Small blocks: many blocks. Big blocks: long edges", v.set(sum=27)
        yield "The square root of n balances the two"

    def queries(self):
        qs = [(0, 7), (4, 5), (1, 3), (7, 8), (5, 8), (2, 5), (3, 8), (6, 7)]
        order = sorted(qs, key=lambda q: (q[0] // 3, q[1] if q[0] // 3 % 2 == 0 else -q[1]))
        return qs, order

    def s1(self):
        qs, order = self.queries()

        def plot(items, x, name):
            px, py = lambda l: x + l * 0.55, lambda r: -1.9 + r * 0.5
            mobs = [line((x - 0.2, -2.1), (x + 4.7, -2.1), LINE), line((x - 0.2, -2.1), (x - 0.2, 2.2), LINE), note(name, x + 2.2, 2.5, 26, SOFT)]
            dots = [Item(i + 1, px(l), py(r), 0.46, 0.46, "blue", 22, True) for i, (l, r) in enumerate(items)]
            path = [line((px(a), py(b)), (px(c), py(d)), AMBER, 4) for (a, b), (c, d) in zip(items, items[1:])]
            cost = sum(abs(a - c) + abs(b - d) for (a, b), (c, d) in zip(items, items[1:]))
            return mobs, dots, path, cost
        m1, d1, p1, c1 = plot(qs, -6.2, "as given")
        m2, d2, p2, c2 = plot(order, 0.9, "Mo's order")
        yield "Each dot is a query: left end across, right end up", show(*m1), [d.show() for d in d1]
        yield f"In the given order the pointers travel {c1} steps", [Create(p) for p in p1]
        yield "Group by block of the left end", show(*m2), [d.mark(["on", "warn", "violet"][l // 3]) for d, (l, r) in zip(d1, qs)]
        yield 1
        for block in range(3):
            ids = [i for i, (l, r) in enumerate(order) if l // 3 == block]
            yield f"Block {block}: right ends go {'up' if block % 2 == 0 else 'down'}", [d2[i].show() + d2[i].mark(["on", "warn", "violet"][block]) for i in ids], [Create(p2[i - 1]) for i in ids if i]
        yield 2
        yield f"The same queries now cost {c2} steps instead of {c1}", show(note(f"{c1} steps", -3.9, -2.5, 28, RED), note(f"{c2} steps", 3.2, -2.5, 28, GREEN))
        yield "Over many queries the saving is enormous"

    def s2(self):
        a = [1, 2, 1, 3, 2, 2, 1, 3]
        c = Cells(a, 0, 1.6, 1.0, 0.85, size=32)
        f = Cells([0, 0, 0], 0, -0.9, 1.1, 0.85, name="count", index=["1", "2", "3"], size=32)
        v = Vars(["distinct"], 2.6, -0.9, size=34)
        yield "How many different values are in the window?", c.show(), f.show(), v.set(distinct=0)
        count = [0] * 4
        l, r = 2, 1
        distinct = 0
        step = 0
        for ql, qr in ((2, 4), (1, 5), (4, 7)):
            moves = []
            while l > ql:
                l -= 1
                moves.append((l, 1))
            while r < qr:
                r += 1
                moves.append((r, 1))
            while l < ql:
                moves.append((l, -1))
                l += 1
            while r > qr:
                moves.append((r, -1))
                r -= 1
            lo, hi = moves[0][0], moves[0][0]
            for i, d in moves:
                step += 1
                if step == 4:
                    yield 1
                if step == 8:
                    yield 2
                x = a[i]
                count[x] += d
                distinct += (count[x] == 1) if d > 0 else -(count[x] == 0)
                yield f"{'Add' if d > 0 else 'Remove'} A[{i}] = {x}: one counter changes", c.mark(i, "on" if d > 0 else "dim"), f.only(x - 1, "on" if d > 0 else "bad"), f.set(x - 1, count[x]), v.set(distinct=distinct)

    def s3(self):
        import math
        places = {"h": (-4.6, 0.4), **{i: (-4.6 + 2.0 * math.cos(i * math.tau / 8), 0.4 + 1.75 * math.sin(i * math.tau / 8)) for i in range(8)}, "a": (0.2, 1.4), "b": (0.2, -0.6), "c": (1.9, 0.4)}
        g = Graph(places, [("h", i) for i in range(8)] + [("a", "b"), ("b", "c"), ("a", "c"), (0, "a")], r=0.3, labels={k: "" for k in places})
        yield "One vertex has 8 neighbors, the others have few", g.show()
        yield "Degree above the square root of m: heavy", g.mark("h", "bad"), show(note("heavy: 8 > 3", 3.0, 2.2, 28, RED, left=True))
        yield "The rest are light", g.mark([*range(8), "a", "b", "c"], "on"), show(note("light: at most 3", 3.0, 1.5, 28, GREEN, left=True))
        yield 1
        yield "Update a light vertex: just visit its few neighbors", g.mark("b", "warn"), g.edge("b", "a", AMBER), g.edge("b", "c", AMBER)
        yield "Update a heavy one: write one number on it, visit nobody", g.mark("h", "warn"), show(note("+1 stored here", -4.6, -1.95, 26, AMBER))
        yield "A query adds what its heavy neighbors have stored", g.mark(0, "warn"), g.edge("h", 0, AMBER)
        yield 2
        yield "There are at most about sqrt(m) heavy vertices", g.mark("h", "bad")
        yield "So both operations cost O(sqrt m), even on a star", show(note("O(sqrt m) each", 3.0, 0.6, 32, AMBER, left=True))
