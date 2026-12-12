import math

from kit import *


class GcdGuide(Film):
    def s0(self):
        unit = 0.23
        a, b = 48, 18
        x0 = -5.6

        def bar(v, y, state, name=None):
            return Item(name or v, x0 + v * unit / 2, y, v * unit, 0.62, state, 28)
        top = bar(48, 2.1, "blue")
        yield "gcd(48, 18): the longest stick that measures both", top.show(), bar(18, 1.3, "warn").show()
        cut = [Item(18, x0 + (9 + 18 * i) * unit, 2.1, 18 * unit, 0.62, "warn", 28) for i in range(2)] + [Item(12, x0 + 42 * unit, 2.1, 12 * unit, 0.62, "on", 28)]
        yield "18 fits into 48 twice, and 12 is left", top.hide(), [c.show() for c in cut]
        yield "Anything that divides 48 and 18 also divides 12", cut[2].mark("on")
        rows = Cells(["48, 18", "18, 12", "12, 6", "6, 0"], 0, -0.4, 2.0, 0.8, gap=0.6, index=False, size=32)
        yield 1
        yield "So gcd(48, 18) = gcd(18, 12)", rows.items[0].show(), rows.items[1].show()
        yield "12 mod 6 is 0", rows.items[2].show()
        yield "Every two steps the numbers at least halve", rows.items[3].show(), rows.mark([1, 3], "blue")
        yield 2
        yield "When one side is 0, the other is the answer: 6", rows.mark(3, "on"), show(note("gcd(48, 18) = 6", 0, -1.6, 38, GREEN))
        yield "The built-in gcd does exactly this", show(note("lcm(48, 18) = 48 / 6 x 18 = 144", 0, -2.35, 28, SOFT))

    def s1(self):
        t = Grid([["r", "x", "y"], ["240", "1", "0"], ["46", "0", "1"], ["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]], -3.6, 0.0, 1.5, 0.66, size=28)
        rule = [note("every row: r = 240x + 46y", 0.2, 2.2, 28, AMBER, left=True)]
        yield "Find x and y with 240x + 46y = gcd(240, 46)", t.show(), t.mark([(0, c) for c in range(3)], "dim")
        yield "Two rows are obvious: 240 is 1 times 240, 46 is 1 times 46", show(*rule), t.mark([(1, c) for c in range(3)], "blue"), t.mark([(2, c) for c in range(3)], "warn")
        p, q = (240, 1, 0), (46, 0, 1)
        k = 3
        while q[0]:
            f = p[0] // q[0]
            new = tuple(u - f * v for u, v in zip(p, q))
            if k == 5:
                yield 1
            if new[0] == 0:
                break
            yield f"{p[0]} - {f} x {q[0]} = {new[0]}: do the same to x and y", [t.set(k, c, new[c], "on") for c in range(3)], t.mark([(i, c) for i in range(1, k) for c in range(3)], "idle"), t.mark([(k - 2, c) for c in range(3)], "blue"), t.mark([(k - 1, c) for c in range(3)], "warn")
            p, q = q, new
            k += 1
        g, x, y = q
        assert 240 * x + 46 * y == g == 2
        yield f"240 x ({x}) + 46 x {y} = {g}", show(note(f"240 x ({x}) + 46 x {y} = {g}", 0.2, 1.4, 32, GREEN, left=True))
        yield "Only the last two rows are ever needed: a simple loop", t.mark([(i, c) for i in range(1, k - 2) for c in range(3)], "dim")
        yield 2
        yield "240x + 46y = 10 works: 10 is a multiple of 2", show(note("= 10:  multiply by 5", 0.2, 0.4, 30, GREEN, left=True))
        yield "The left side is always even", t.mark([(k - 1, c) for c in range(3)], "on")
        yield "so 240x + 46y = 7 has no solution", show(note("=  7:  impossible", 0.2, -0.3, 30, RED, left=True))

    def dial(self, m, x, y, r=1.35, size=0.62):
        pts = {i: (x + r * math.sin(i * math.tau / m), y + r * math.cos(i * math.tau / m)) for i in range(m)}
        return {i: Item(i, *p, size, size, "idle", 24, True) for i, p in pts.items()}

    def s2(self):
        d = self.dial(7, -4.2, 0.5)
        e = self.dial(6, 3.6, 0.5)
        yield "Multiply by 3 around a clock of 7 hours", [i.show() for i in d.values()], show(note("mod 7", -4.2, 0.5, 30, SOFT))
        row = Row("3 x k:", -6.8, -1.9, 0.62, 0.62, size=26)
        yield "3, 6, 2, 5, 1: we hit 1 at k = 5", row.show(), [row.push(3 * k % 7, "on" if 3 * k % 7 == 1 else "idle") for k in range(1, 6)], d[1].mark("on")
        yield "So 5 is the inverse of 3: 3 x 5 = 15 = 1 mod 7", show(note("inverse of 3 is 5", -4.2, -2.55, 26, GREEN))
        yield 1
        yield "On a clock of 6 hours, 3 only reaches 3 and 0", [i.show() for i in e.values()], show(note("mod 6", 3.6, 0.5, 30, SOFT)), e[3].mark("bad"), e[0].mark("bad")
        yield "3 and 6 share a factor: no inverse", show(note("gcd(3, 6) = 3", 3.6, -1.6, 28, RED))
        yield "But 5 works, though 6 is not prime: 5 x 5 = 25 = 1", e[0].mark("idle"), e[3].mark("idle"), e[1].mark("on"), e[5].mark("on")
        yield 2
        yield "The rule: the inverse exists when the gcd is 1", show(note("gcd(5, 6) = 1", 3.6, -2.2, 28, GREEN))
        yield "Extended Euclid gives it: 3 x 5 + 7 x (-2) = 1"
        yield "x from the last section is the inverse", d[5].mark("warn")

    def s3(self):
        unit = 0.74
        n = 16
        c = Cells(list(range(n)), 0, 1.8, 0.74, 0.65, gap=0.06, index=False, size=26)
        yield "Find x with x = 2 mod 3 and x = 3 mod 5", c.show()
        yield "x = 2 mod 3: every third number", c.mark(range(2, n, 3), "blue")
        yield "x = 3 mod 5: every fifth", c.mark(range(3, n, 5), "warn")
        yield "Both: 8", c.mark(8, "on")
        yield 1
        yield "The pattern repeats every lcm(3, 5) = 15", show(note("x = 8 mod 15", 0, 0.6, 38, GREEN))
        yield "With 4 and 6: the remainders must agree on the shared factor 2", show(note("x = 1 mod 4,  x = 3 mod 6   ->  x = 9 mod 12", 0, -0.5, 30, GREEN))
        yield "One odd, one even: impossible", show(note("x = 1 mod 4,  x = 2 mod 6   ->  no solution", 0, -1.2, 30, RED))
        yield 2
        yield "Merge a third condition into the result", show(note("x = 8 mod 15  and  x = 2 mod 7", 0, -1.9, 30, AMBER))
        yield "and so on, two at a time", show(note("->  x = 23 mod 105", 0, -2.5, 32, GREEN))


class SieveGuide(Film):
    def s0(self):
        n, w = 50, 10
        g = Grid([[r * w + c for c in range(1, w + 1)] for r in range(5)], -1.4, 0.0, 0.92, 0.82, size=28)
        at = lambda v: ((v - 1) // w, (v - 1) % w)
        v = Vars(["p", "p x p"], 4.2, 1.9, size=34, gap=0.65)
        yield "Cross out every number that has a smaller factor", g.show(), g.mark(at(1), "dim")
        out = {1}
        for p in (2, 3, 5, 7):
            if p == 3:
                yield 1
            if p == 7:
                yield 2
            new = [m for m in range(p * p, n + 1, p) if m not in out]
            out |= set(new)
            yield f"{p} is prime: start at {p} x {p} = {p * p}", g.mark(at(p), "on"), v.set(**{"p": p, "p x p": p * p}), g.mark(at(p * p), "bad")
            yield f"Cross out the rest of its multiples: {len(new)} new", [g.mark(at(m), "dim") for m in new]
            if p == 5:
                yield "10, 15 and 20 were already gone: they have a 2 or a 3", [g.mark(at(m), "warn") for m in (10, 15, 20)]
        yield "11 x 11 is past 50: everything left is prime", [g.mark(at(m), "dim") for m in (10, 15, 20)], [g.mark(at(m), "on") for m in range(2, 51) if m not in out]

    def s1(self):
        n = 24
        spf = list(range(n + 1))
        g = Grid([list(range(2, 13)), [""] * 11, list(range(13, 24)), [""] * 11], 0, 0.9, 1.02, 0.66, size=26)
        cell = lambda v: (1, v - 2) if v <= 12 else (3, v - 13)
        yield "For every number, its smallest prime factor", g.show(), g.mark([(r, c) for r in (0, 2) for c in range(11)], "dim")
        for p, st in ((2, "blue"), (3, "warn")):
            new = [m for m in range(p, 24, p) if spf[m] in (m,) and (m == p or spf[m] == m)]
            for m in new:
                spf[m] = p
            yield f"{p}: write {p} where nothing is written yet", [g.set(*cell(m), p, st) for m in new]
        rest = [m for m in range(2, 24) if spf[m] == m and m not in (2, 3)]
        yield "The others are prime: they are their own factor", [g.set(*cell(m), m, "on") for m in rest]
        yield 1
        row = Row("18 =", -4.0, -1.7, 1.0, 0.8, size=34)
        x = 18
        first = True
        yield "Factor 18: look it up", row.show()
        k = 0
        while x > 1:
            if k == 1:
                yield 2
            k += 1
            p = spf[x]
            yield f"spf[{x}] = {p}: divide, {x // p} left", row.push(p, "on"), g.mark(cell(x), "bad")
            x //= p
        yield "Three lookups: 2 x 3 x 3", [row.mark(i, "warn") for i in range(3)]

    def s2(self):
        v = Vars(["n", "d"], -6.0, 1.9, size=38, gap=0.75)
        row = Row("factors", -6.0, -0.2, 1.3, 0.8, size=32)
        yield "A table for 1,000,000,000,000 numbers does not fit", show(note("n up to 10^12", 2.0, 1.9, 34, RED, left=True))
        yield "For one number, try divisors up to its square root", show(note("square root: 10^6", 2.0, 1.2, 34, GREEN, left=True))
        n, d = 2020, 2
        yield "Factor 2020", v.set(n=n, d=d), row.show()
        yield 1
        while d * d <= n:
            hit = False
            while n % d == 0:
                n //= d
                hit = True
                yield f"{d} divides it: {n} left", row.push(d, "on"), v.set(n=n, d=d)
            d += 1
        yield f"{d} x {d} = {d * d} is above {n}: stop", v.set(d=d)
        yield f"{n} is larger than 1, so it is prime itself", row.push(n, "warn")
        yield 2
        yield "For numbers near 10^18 even 10^9 divisions are too many", show(note("Miller-Rabin", -6.0, -1.5, 34, VIOLET, left=True))
        yield "Miller-Rabin tests about 12 fixed bases instead", show(note("12 powers, exact for 64-bit numbers", -2.4, -1.5, 28, SOFT, left=True))
        yield "It answers prime or not, without the factors"

    def s3(self):
        lo, hi = 1000, 1019
        c = Grid([list(range(lo, lo + 10)), list(range(lo + 10, hi + 1))], 0, 1.2, 1.15, 0.85, size=28)
        cell = lambda v: ((v - lo) // 10, (v - lo) % 10)
        yield "Find the primes between 1000 and 1019", c.show()
        yield "We do not want to sieve everything below 1000", show(note("window: only 20 numbers", 0, 2.4, 28, AMBER))
        yield "The square root of 1019 is about 31.9", show(note("small primes up to 31", -5.6, -0.7, 28, SOFT, left=True))
        yield 1
        gone = set()
        base = Row("", -5.6, -1.6, 0.8, 0.7, size=28, title_w=0.1)
        groups = [(2,), (3,), (5, 7), (11, 13, 17, 19, 23, 29, 31)]
        yield "Sieve those first: 2, 3, 5, 7 ... 31", [base.push(p) for g in groups for p in g]
        i = 0
        for ps in groups:
            new = [m for p in ps for m in range((lo + p - 1) // p * p, hi + 1, p) if m not in gone]
            gone |= set(new)
            first = (lo + ps[0] - 1) // ps[0] * ps[0]
            yield (f"First multiple of {ps[0]} in the window: {first}. Cross out from there" if len(ps) == 1 else f"Multiples of {ps[0]} to {ps[-1]}"), [base.mark(i + k, "on") for k in range(len(ps))], [c.mark(cell(m), "dim") for m in dict.fromkeys(new)]
            i += len(ps)
        yield 2
        left = [m for m in range(lo, hi + 1) if m not in gone]
        assert left == [1009, 1013, 1019]
        yield f"Left over: {', '.join(map(str, left))}", [c.mark(cell(m), "on") for m in left]
        yield "Memory: the window, plus the small primes"


MOD = 1_000_000_007


class ModCombGuide(Film):
    def s0(self):
        rows = []
        yield "Factorials grow very fast", show(note("20! = 2,432,902,008,176,640,000", -6.0, 1.9, 32, INK, left=True))
        yield "25! does not fit in 64 bits", show(note("25! = 15,511,210,043,330,985,984,000,000", -6.0, 1.2, 32, RED, left=True))
        yield "So the problem asks for the remainder by 1,000,000,007", show(note("25! mod 1,000,000,007 = " + f"{math.factorial(25) % MOD:,}", -6.0, 0.5, 32, GREEN, left=True))
        yield 1
        v = Vars(["x"], -6.0, -0.8, size=38)
        yield "Take the remainder after every step. Start from 11!", v.set(x=f"{math.factorial(11):,}")
        for k in (12, 13, 14):
            x = math.factorial(k) % MOD
            full = (math.factorial(k - 1) % MOD) * k
            yield f"times {k}: {full:,}{' is too big, keep ' + format(x, ',') if full >= MOD else ''}", v.set(x=f"{x:,}")
        yield 2
        yield "Subtraction can go below zero", show(note("(3 - 5) mod 7", -6.0, -1.9, 32, AMBER, left=True))
        yield "Python gives 5. C++ gives -2, so add 7 first", show(note("= 5        C++: (3 - 5 + 7) % 7", -2.5, -1.9, 32, GREEN, left=True))

    def s1(self):
        row = Cells(["3^1", "3^2", "3^4", "3^8"], -1.6, 1.6, 1.7, 0.85, name="squares", index=False, size=32)
        bits = Cells([1, 0, 1, 1], -1.6, 0.4, 1.7, 0.7, name="bit of 13", index=False, size=30)
        v = Vars(["result"], -2.0, -1.0, size=38)
        yield "3 to the power 13, modulo 1000", row.show()
        yield "13 = 1 + 4 + 8", bits.show(), v.set(result=1)
        yield "Squaring gives each next power", row.mark([0, 1, 2, 3], "blue")
        yield 1
        r, b = 1, 3
        for i, bit in enumerate((1, 0, 1, 1)):
            say = f"3^{2 ** i} = {b}. "
            if bit:
                r = r * b % 1000
                say += f"Bit is on: multiply, result {r}"
            else:
                say += "Bit is off: skip"
            yield say, row.set(i, b), row.only(i, "on" if bit else "dim"), bits.only(i, "on" if bit else "dim"), v.set(result=r)
            b = b * b % 1000
        assert r == pow(3, 13, 1000)
        yield 2
        yield "Dividing by b means multiplying by its inverse", show(note("1 / b  =  b^(p-2)  mod p", 0, -1.9, 34, GREEN))
        yield "For p = 7, b = 3: 3^5 = 243 = 5 mod 7, and 3 x 5 = 15 = 1", show(note("p must be prime", 0, -2.5, 26, SOFT))

    def s2(self):
        p = 13
        f = [1]
        for i in range(1, 7):
            f.append(f[-1] * i % p)
        inv = [pow(x, -1, p) for x in f]
        a = Cells([""] * 7, 0.6, 1.7, 1.2, 0.85, name="fact", size=32)
        b = Cells([""] * 7, 0.6, -0.1, 1.2, 0.85, name="inverse", size=32)
        yield "Small example, modulo 13", a.show(), a.set(0, 1, "on")
        yield "Factorials from left to right", [a.set(i, f[i], "on") for i in range(1, 4)]
        yield "Each is the one before, times i", [a.set(i, f[i], "on") for i in range(4, 7)]
        yield 1
        yield f"One inverse at the end: 1 / {f[6]} = {inv[6]} mod 13", b.show(), b.set(6, inv[6], "warn")
        yield f"1/5! = 1/6! x 6: {inv[6]} x 6 = {inv[5]}", b.set(5, inv[5], "on")
        yield f"1/4! = 1/5! x 5: {inv[5]} x 5 = {inv[4]}", b.set(4, inv[4], "on")
        yield "Keep going to the left", [b.set(i, inv[i], "on") for i in range(4)]
        yield 2
        c = f[6] * inv[2] * inv[4] % p
        assert c == math.comb(6, 2) % p
        yield "6 choose 2 = 6! / (2! x 4!)", a.only(6, "warn"), b.only({2, 4}, "warn")
        yield f"{f[6]} x {inv[2]} x {inv[4]} = {c} mod 13, and 15 mod 13 = 2", show(note(f"{f[6]} x {inv[2]} x {inv[4]} mod 13 = {c}", 0, -1.8, 38, GREEN))

    def s3(self):
        def picture(bins):
            out = []
            for i, b in enumerate(bins):
                out += ["*"] * b + (["|"] if i < len(bins) - 1 else [])
            return out
        c = Cells(picture([2, 1, 2]), 0, 1.7, 0.95, 0.85, index=False, size=40)
        yield "Share 5 candies between 3 children", c.show(), c.mark([2, 4], "warn")
        split = note("2 + 1 + 2", 0, 0.75, 30, GREEN)
        yield "Two bars split the row: 2, 1 and 2", show(split)
        yield "Move the bars and you get another split: 0, 4, 1", [c.set(i, v, "warn" if v == "|" else "idle") for i, v in enumerate(picture([0, 4, 1]))], hide(split), show(note("0 + 4 + 1", 0, 0.75, 30, GREEN))
        yield "Choose 2 of the 7 places: 21 ways", show(note("C(7, 2) = 21", 4.0, 0.75, 32, AMBER))
        yield 1
        a = Circle(radius=0.95, color=BLUE, fill_color=BLUE, fill_opacity=0.15, stroke_width=4).move_to([-4.2, -1.2, 0])
        b = Circle(radius=0.95, color=AMBER, fill_color=AMBER, fill_opacity=0.15, stroke_width=4).move_to([-3.1, -1.2, 0])
        yield "Numbers up to 30 that avoid 2 and 3", show(a, b, note("by 2", -4.65, -1.2, 22, BLUE), note("by 3", -2.65, -1.2, 22, AMBER))
        t = [note("30 - 15 - 10", -0.6, -0.8, 34, INK, left=True), note("+ 5", 2.8, -0.8, 34, GREEN, left=True), note("= 10", 4.0, -0.8, 34, GREEN, left=True)]
        yield "Remove 15 multiples of 2 and 10 multiples of 3", show(t[0])
        yield "Multiples of 6 were removed twice: add 5 back", show(t[1], t[2])
        yield 2
        yield "Minus singles, plus pairs, minus triples, and so on", show(note("sign = (-1)^(rules broken)", -0.6, -1.7, 28, SOFT, left=True))
        yield "Each bad number ends up removed exactly once"


class BitwiseGuide(Film):
    def row(self, v, y, name, n=8, x=0.6, state="idle", index=False):
        s = f"{v & (1 << n) - 1:0{n}b}"
        return Cells(list(s), x, y, 0.85, 0.72, name=name, index=[2 ** (n - 1 - i) for i in range(n)] if index else False, size=32,
                     states={i: "on" for i, c in enumerate(s) if c == "1"} if state == "idle" else None)

    def s0(self):
        a, b = self.row(0b01101100, 2.0, "a"), self.row(0b01010110, 1.05, "b")
        yield "Two numbers, as bits", a.show(), b.show()
        ops = [("a & b", 0b01101100 & 0b01010110), ("a | b", 0b01101100 | 0b01010110), ("a ^ b", 0b01101100 ^ 0b01010110)]
        out = []
        yield "AND, OR and XOR work on all columns at once", [self_row.show() for self_row in [self.row(v, 0.1 - 0.9 * i, n) for i, (n, v) in enumerate(ops)] if not out.append(self_row)]
        yield 1
        yield "Back to one number", [o.hide() for o in out], b.hide()
        x = 0b01101100
        yield "Read bit 3: shift right by 3, then AND 1", a.frame(4, 4, AMBER), show(note("(a >> 3) & 1 = 1", 0, 0.7, 34, AMBER))
        steps = [("Set bit 0: OR with 1 << 0", "a | 1", x | 1, 7), ("Clear bit 2: AND with everything except bit 2", "a & ~4", (x | 1) & ~4, 5), ("Toggle bit 4: XOR with 1 << 4", "a ^ 16", (x | 1) & ~4 ^ 16, 3)]
        for k, (say, name, v, i) in enumerate(steps):
            bit = f"{v:08b}"[i]
            yield say, a.set(i, bit, "on" if bit == "1" else "bad"), a.frame(i, i, AMBER), show(note(name, 0, -0.1 - 0.65 * k, 30, GREEN))
        x = steps[-1][2]
        yield 2
        s = f"{x:08b}"
        yield f"Count the ones: {s.count('1')}", a.frame(1, 0), a.only([i for i, c in enumerate(s) if c == "1"], "warn"), show(note(f"popcount = {s.count('1')}", -3.0, -2.4, 30, AMBER))
        yield f"The length: {x.bit_length()} bits, so the highest one is bit {x.bit_length() - 1}", a.only(s.index("1"), "blue"), show(note(f"bit length = {x.bit_length()}", 3.0, -2.4, 30, BLUE))
        yield "Both are single machine instructions"

    def s1(self):
        x = 0b01011000
        a = self.row(x, 2.0, "x", index=False)
        b = self.row(x - 1, 1.0, "x - 1", index=False)
        yield "x = 88", a.show()
        yield "Subtract 1: look at the lowest 1 and everything right of it", b.show(), b.mark([5, 6, 7], "warn")
        yield "That 1 becomes 0, the zeros after it become 1", a.frame(4, 7, AMBER, "a"), b.frame(4, 7, AMBER, "b")
        c = self.row(x & x - 1, -0.1, "x & (x-1)", index=False)
        yield 1
        yield "AND them: the lowest 1 is gone", c.show(), c.mark(4, "bad")
        n = x & x - 1
        while n & n - 1:
            m = n & n - 1
            i = 7 - ((n & -n).bit_length() - 1)
            yield "Repeat: each step removes one 1", c.set(i, 0, "bad")
            n = m
        yield "Only one 1 is left: that is a power of two", c.mark([i for i in range(8) if f"{n:08b}"[i] == "1"], "warn")
        yield "One more step gives 0. Zero itself is not a power of two", c.set(f"{n:08b}".index("1"), 0, "bad")
        yield 2
        d = self.row(x & -x, -1.4, "x & -x", index=False)
        yield "x AND -x does the opposite", d.show()
        yield "It keeps only the lowest 1: here 8", d.mark(4, "warn")

    def s2(self):
        a = [5, 3, 7, 3, 5]
        c = Cells(a, 0, 1.9, 1.1, 0.85, index=False, size=34)
        v = Vars(["XOR of all"], -1.8, 0.6, size=36)
        yield "Every value appears twice, except one", c.show()
        yield "5 XOR 5 = 0, and 3 XOR 3 = 0", c.mark([0, 4], "blue"), c.mark([1, 3], "warn")
        yield "The pairs cancel, in any order", c.mark([0, 1, 3, 4], "dim")
        yield "Only 7 is left", c.mark(2, "on"), v.set(**{"XOR of all": 7})
        yield 1
        p = [0]
        for x in a:
            p.append(p[-1] ^ x)
        q = Cells(p, 0, -1.0, 1.1, 0.85, name="prefix", size=34)
        yield "Prefix XOR, like prefix sums", c.only((), "idle"), q.show()
        yield "XOR of positions 1 to 3?", c.frame(1, 3)
        yield f"P[4] XOR P[1] = {p[4]} XOR {p[1]} = {p[4] ^ p[1]}", q.only({1, 4}, "warn"), show(note(f"{p[4]} ^ {p[1]} = {p[4] ^ p[1]}", 4.2, 0.6, 34, GREEN))
        yield 2
        yield "Adding two numbers: XOR gives the sum without carries", show(note("6 + 3 = (6 ^ 3) + 2 x (6 & 3)", 0, -2.35, 30, AMBER))
        yield "AND finds the carries: 5 + 2 x 2 = 9"

    def s3(self):
        vals = [9, 5, 12, 3]
        n = 4
        inp = Cells(vals, -3.2, 2.1, 0.95, 0.8, name="numbers", index=False, size=32)
        rows = Grid([["", "", "", ""] for _ in range(n)], 2.6, 0.1, 0.85, 0.72, rows_at=["8", "4", "2", "1"], cols_at=["8", "4", "2", "1"], size=30)
        basis = {}
        yield "Four numbers. Which XOR sums can they make?", inp.show()
        yield "One slot for each highest bit", rows.show()
        log = None
        for k, x in enumerate(vals):
            if k == 1:
                yield 1
            if k == 3:
                yield 2
            inp_mark = inp.only(k, "warn")
            if k:
                yield f"{x} = {x:04b}: the slot for its highest bit is {'taken' if x.bit_length() - 1 in basis else 'free'}", inp_mark
                inp_mark = []
            y, used = x, []
            for b in (3, 2, 1, 0):
                if y >> b & 1:
                    if b in basis:
                        y ^= basis[b]
                        used.append(basis[b])
                    else:
                        basis[b] = y
                        break
            new = note(f"{x} = {x:04b}" if not used else f"{x} ^ {' ^ '.join(map(str, used))} = {y} = {y:04b}", -5.9, 0.6, 30, AMBER, left=True)
            top = y.bit_length() - 1
            yield (f"{x}: its highest slot is free, store it" if not used else f"{x}: XOR with what is there, {y} is left" + (": store it" if y else ": nothing new")), inp_mark, (hide(log) if log is not None else []), show(new), ([rows.set(3 - top, i, ch, "on" if ch == "1" else "idle") for i, ch in enumerate(f"{y:04b}")] if y else [])
            log = new
        best = 0
        path = []
        for b in (3, 2, 1, 0):
            if b in basis and best ^ basis[b] > best:
                best ^= basis[b]
                path.append(basis[b])
        allx = {0}
        for x in vals:
            allx |= {x ^ y for y in allx}
        assert best == max(allx)
        yield f"Largest XOR: from the top, take a row only if it helps: {best}", show(note(f"{' ^ '.join(map(str, path))} = {best}", -5.9, -0.4, 34, GREEN, left=True)), inp.only((), "idle")


def grundy(n, moves):
    g = []
    for i in range(n):
        seen = {g[i - m] for m in moves if m <= i}
        x = 0
        while x in seen:
            x += 1
        g.append(x)
    return g


class NimGuide(Film):
    def s0(self):
        n = 11
        c = Cells([""] * n, 0, 1.0, 1.02, 0.85, size=32)
        yield "One pile. Take 1, 2 or 3 stones. Taking the last one wins", c.show()
        yield "0 stones on your turn: you have already lost", c.set(0, "L", "bad")
        yield "Work upward from there", c.pin("stones", 0, AMBER)
        yield 1
        yield "1, 2 or 3 stones: take them all and win", [c.set(i, "W", "on") for i in (1, 2, 3)]
        yield "Winning means: some move reaches an L", c.pin("stones", 3, AMBER), show(arrow((c.at(3), 0.1), (c.at(0), 0.1), GREEN, 5))
        yield 2
        yield "4 stones: you can only leave 1, 2 or 3", c.set(4, "L", "bad"), c.pin("stones", 4, AMBER), show(note("every move gives a W", c.at(4), -0.6, 26, RED))
        yield "So multiples of 4 lose", [c.set(i, "L" if i % 4 == 0 else "W", "bad" if i % 4 == 0 else "on") for i in range(5, n)]

    def piles(self, sizes, x=-5.4, top=1.8):
        bits = Grid([list(f"{s:03b}") for s in sizes], -0.2, 1.1, 0.85, 0.75, cols_at=["4", "2", "1"], size=32)
        stones = [[Circle(radius=0.17, stroke_width=0, fill_color=BLUE, fill_opacity=1).move_to([-6.2 + 0.46 * k, bits.at(r, 0)[1], 0]) for k in range(s)] for r, s in enumerate(sizes)]
        return bits, stones

    def s1(self):
        sizes = [3, 4, 5]
        bits, stones = self.piles(sizes)
        tags = [note(f"= {s}", 1.7, bits.at(r, 0)[1], 30, SOFT) for r, s in enumerate(sizes)]
        yield "Three piles. Take any number from one pile", show(*[s for row in stones for s in row])
        yield "Write the sizes in binary", bits.show(), show(*tags)
        x = Cells(["", "", ""], -0.2, -0.9, 0.85, 0.75, name="XOR", index=False, size=32)
        yield "XOR each column: an odd number of ones gives 1", x.show(), [x.set(i, v, "warn" if v == "1" else "idle") for i, v in enumerate("010")]
        total = note("= 2", 1.7, -0.9, 32, AMBER)
        yield "3 ^ 4 ^ 5 = 2. Not zero: the player to move wins", show(total)
        yield 1
        yield "The XOR's highest bit is 2. Find a pile that has it", bits.mark((0, 1), "warn")
        yield "Pile 3 must become 3 ^ 2 = 1", show(note("3 ^ 2 = 1: take 2", 2.6, bits.at(0, 0)[1], 28, GREEN, left=True))
        yield "Take two stones", hide(*stones[0][1:]), bits.set(0, 1, 0, "on"), hide(tags[0]), show(note("= 1", 1.7, bits.at(0, 0)[1], 30, GREEN))
        zero = note("= 0", 1.7, -0.9, 32, GREEN)
        yield "Now every column is even: XOR 0", x.set(1, 0, "on"), hide(total), show(zero)
        yield 2
        yield "The opponent changes one pile, so some column becomes odd", x.mark([0, 1, 2], "bad"), hide(zero)
        yield "You fix it again, until no stones are left", x.mark([0, 1, 2], "on"), show(note("= 0", 1.7, -0.9, 32, GREEN))

    def s2(self):
        moves = (1, 3, 4)
        g = grundy(8, moves)
        c = Cells([""] * 8, 0, 1.7, 1.1, 0.85, name=None, size=34)
        yield "A different game: take 1, 3 or 4 stones", c.show()
        yield "Give each position one number", c.mark(0, "warn")
        yield "0 stones, no moves: the number is 0", c.set(0, 0, "on")
        old = None
        for i in range(1, 8):
            if i == 2:
                yield 1
            if i == 7:
                yield 2
            to = [i - m for m in moves if m <= i]
            seen = sorted({g[t] for t in to})
            new = note(f"mex{{{', '.join(map(str, seen))}}} = {g[i]}", 0, -0.1, 38, GREEN)
            yield f"{i}: moves reach {', '.join(map(str, to))}. Smallest number missing: {g[i]}", c.only(to, "blue"), c.set(i, g[i], "on"), (hide(old) if old is not None else []), show(new)
            old = new
        yield "With several piles, XOR their numbers", hide(old), c.only((), "idle")
        yield f"Piles of 4 and 6 together: {g[4]} ^ {g[6]} = {g[4] ^ g[6]}", c.only({4, 6}, "warn"), show(note(f"4 and 6 stones:  {g[4]} ^ {g[6]} = {g[4] ^ g[6]}, the first player {'wins' if g[4] ^ g[6] else 'loses'}", 0, -1.5, 32, AMBER))

    def s3(self):
        g = grundy(21, (1, 3, 4))
        t = Grid([g[i:i + 7] for i in (0, 7, 14)], -3.4, 0.9, 0.8, 0.72, rows_at=["0", "7", "14"], size=30)
        yield "Print more values of the same game", t.show()
        assert g[:7] == g[7:14] == g[14:]
        yield "Row after row is the same", t.mark([(0, c) for c in range(7)], "blue")
        yield "The period is 7", t.mark([(r, c) for r in (1, 2) for c in range(7)], "blue")
        yield "So a pile of 1,000,000,000 is just a lookup", show(note(f"10^9 mod 7 = {10 ** 9 % 7}:  value {g[10 ** 9 % 7]}", -3.4, -1.2, 30, GREEN))
        yield 1
        x, y, r = 3.9, 0.5, 1.6
        table = Circle(radius=r, stroke_color=LINE, stroke_width=4, fill_color=CARD, fill_opacity=1).move_to([x, y, 0])
        coin = lambda dx, dy, color: Circle(radius=0.24, stroke_width=0, fill_color=color, fill_opacity=1).move_to([x + dx, y + dy, 0]).set_z_index(3)
        yield "Place coins on a round table. No room left: you lose", show(table)
        yield "Play the center first", show(coin(0, 0, GREEN))
        yield "Then copy every move on the opposite side", show(coin(0.9, 0.6, RED), coin(-0.9, -0.6, GREEN))
        yield "If they had room, so do you", show(coin(-0.7, 0.9, RED), coin(0.7, -0.9, GREEN))
        yield 2
        yield "Not sure? Print a small table first", t.mark([(r_, c) for r_ in range(3) for c in (0, 2)], "bad")
        yield "The zeros, where you lose, show the pattern"
