from kit import *

B, M = 31, 1009


def prefix_hash(s):
    h = [0]
    for c in s:
        h.append((h[-1] * B + ord(c) - 96) % M)
    return h


def prefix_function(s):
    pi = [0] * len(s)
    for i in range(1, len(s)):
        j = pi[i - 1]
        while j and s[i] != s[j]:
            j = pi[j - 1]
        pi[i] = j + (s[i] == s[j])
    return pi


def z_function(s):
    z, l, r = [0] * len(s), 0, 0
    for i in range(1, len(s)):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    return z


class RollingHashGuide(Film):
    def s0(self):
        s = "banana"
        c = Cells(list(s), 0, 1.9, 1.05, 0.85, size=34)
        code = Cells([ord(x) - 96 for x in s], 0, 0.7, 1.05, 0.7, name="number", index=False, size=28)
        h = prefix_hash(s)
        low = Cells([0] + [""] * 6, 0, -0.9, 1.15, 0.8, name="hash", size=28)
        yield "Turn each letter into a number: a = 1, b = 2, ...", c.show(), code.show()
        yield "Read the string as one number in base 31", low.show()
        yield "and keep only the remainder by 1009", show(note("h = h x 31 + letter   mod 1009", 0, -2.2, 30, AMBER))
        for i, x in enumerate(s):
            if i == 0:
                yield 1
            if i == 3:
                yield 2
            yield f"{h[i]} x 31 + {ord(x) - 96} = {h[i + 1]} mod 1009", c.only(i, "warn"), code.only(i, "warn"), low.set(i + 1, h[i + 1], "on")
        yield "Real programs use a modulus near 10^9 or 2^61"

    def s1(self):
        s = "banana"
        h = prefix_hash(s)
        c = Cells(list(s), 0.6, 1.9, 1.05, 0.85, size=34)
        low = Cells(h, 0, 0.3, 1.05, 0.8, name="hash", size=28)
        p3 = pow(B, 3, M)

        def sub(l, r):
            return (h[r] - h[l] * pow(B, r - l, M)) % M
        yield "The hash of ana at positions 1 to 3?", c.show(), low.show(), c.frame(1, 3)
        yield f"hash of bana: {h[4]}", low.only(4, "on"), c.frame(0, 3, BLUE, "big")
        yield f"hash of b: {h[1]}. Inside bana it was shifted by 3 letters", low.mark(1, "bad"), c.mark(0, "bad")
        e1 = note(f"{h[4]} - {h[1]} x 31^3 = {sub(1, 4)}  mod 1009", 0, -1.2, 34, GREEN)
        yield f"Subtract it: {sub(1, 4)}", show(e1), c.frame(1, 0, name="big")
        yield 1
        yield "Positions 3 to 5", c.frame(3, 5, AMBER, "second"), c.mark(0, "idle"), low.only({6}, "on"), low.mark(3, "bad")
        yield f"The same formula gives {sub(3, 6)}", show(note(f"{h[6]} - {h[3]} x 31^3 = {sub(3, 6)}  mod 1009", 0, -1.9, 34, GREEN))
        yield "Equal hashes: both are ana", c.mark([1, 2, 3, 4, 5], "on")
        assert sub(1, 4) == sub(3, 6)
        yield 2
        yield "To search for a pattern, slide a window", c.only((), "idle"), c.frame(1, 0, name="second"), c.frame(0, 2)
        yield "and compare one number at each place", c.frame(3, 5)

    def s2(self):
        import math
        yield "Two random strings rarely share a hash", show(note("chance for one pair: 1 in 1,000,000,000", -6.0, 1.9, 32, INK, left=True))
        yield "But 40,000 strings make 800 million pairs", show(note("40,000 x 40,000 / 2 = 800,000,000 pairs", -6.0, 1.2, 32, AMBER, left=True))
        chance = 1 - math.exp(-8e8 / 1e9)
        yield f"So some pair collides with a chance of about {chance:.0%}", show(note(f"chance of a collision: {chance:.0%}", -6.0, 0.5, 34, RED, left=True))
        yield 1
        a = Cells(["hash mod P1", "hash mod P2"], -2.0, -0.6, 4.0, 0.8, gap=0.25, index=False, size=28, states={0: "blue", 1: "violet"})
        yield "Keep two hashes with different moduli", a.show()
        yield "Both must agree before we say equal", a.mark([0, 1], "on")
        yield "And pick the base at random when the program starts", show(note("base = random(256, P1)", -6.0, -1.6, 30, GREEN, left=True))
        yield "Then nobody can prepare a test against you"
        yield 2
        yield "The collision chance drops to about 1 in a billion", show(note("with two hashes: 8 x 10^8 / 10^18, about 1 in 10^9", -6.0, -2.4, 30, GREEN, left=True))
        yield "Good enough for every contest"

    def s3(self):
        a, b = "abacabad", "abacabxy"
        ca = Cells(list(a), 0, 1.8, 1.0, 0.8, name="A", size=32)
        cb = Cells(list(b), 0, 0.4, 1.0, 0.8, name="B", index=False, size=32)
        yield "How long is the common start of A and B?", ca.show(), cb.show()
        yield "If 4 letters match, then 3, 2 and 1 match too", ca.mark(range(4), "on"), cb.mark(range(4), "on")
        yield "Yes, yes, yes, no, no: so binary search", ca.only((), "idle"), cb.only((), "idle")
        yield 1
        lo, hi = 0, 9
        v = Vars(["lo", "hi"], -1.0, -0.9, size=34, gap=0.65)
        while hi - lo > 1:
            m = (lo + hi) // 2
            ok = a[:m] == b[:m]
            yield f"Length {m}: the hashes {'are equal' if ok else 'differ'}", ca.frame(0, m - 1, GREEN if ok else RED), cb.frame(0, m - 1, GREEN if ok else RED), v.set(**({"lo": m, "hi": hi} if ok else {"hi": m, "lo": lo}))
            lo, hi = (m, hi) if ok else (lo, m)
        yield f"The common start has {lo} letters. Letter {lo} differs", ca.frame(0, lo - 1), cb.frame(0, lo - 1), ca.mark(lo, "bad"), cb.mark(lo, "bad")
        yield 2
        yield "Palindromes: grow the same way around a center", ca.only(3, "warn"), cb.frame(1, 0), cb.hide(), ca.frame(1, 0)
        yield "Compare the right side with the left side reversed", ca.frame(2, 4, AMBER)
        yield "Radius 3 works: abacaba", ca.frame(0, 6, GREEN), ca.mark(range(7), "on")


class KmpGuide(Film):
    def s0(self):
        s = "abacaba"
        pi = prefix_function(s)
        c = Cells(list(s), 0, 1.6, 1.1, 0.85, size=34)
        p = Cells([""] * 7, 0, 0.1, 1.1, 0.8, name="pi", index=False, size=32)
        yield "For each end position, look for a border", c.show(), p.show()
        yield "a border: the same text at the start and at the end", c.frame(0, 2, BLUE), c.mark([0], "on"), c.mark([2], "on")
        yield "aba starts and ends with a: pi[2] = 1", p.set(0, 0, "idle"), p.set(1, 0, "idle"), p.set(2, 1, "on")
        yield "abac: no border, pi[3] = 0", c.frame(0, 3, BLUE), c.only((), "on"), p.set(3, 0, "idle")
        yield 1
        yield "abaca: border a, length 1", c.frame(0, 4, BLUE), c.mark([0], "on"), c.mark([4], "on"), p.set(4, 1, "on")
        yield "abacab: border ab, length 2", c.frame(0, 5, BLUE), c.mark([0, 1], "on"), c.mark([4, 5], "on"), p.set(5, 2, "on")
        yield 2
        yield "abacaba: border aba, length 3", c.frame(0, 6, BLUE), c.mark([0, 1, 2], "on"), c.mark([4, 5, 6], "on"), p.set(6, 3, "on")
        assert pi == [0, 0, 1, 0, 1, 2, 3]
        yield "A failed match can slide the pattern to its border", show(note("next letter fails: shift the pattern by 7 - 3 = 4", 0, -1.4, 30, AMBER))
        yield "Those 3 letters are known to match already", show(note("no letter of the text is read twice", 0, -2.1, 30, GREEN))

    def s1(self):
        s = "aabaaab"
        n = len(s)
        pi = prefix_function(s)
        c = Cells(list(s), 0, 1.6, 1.1, 0.85, size=34)
        p = Cells([0] + [""] * (n - 1), 0, -0.4, 1.1, 0.8, name="pi", index=False, size=32)
        yield "Compute pi from left to right", c.show(), p.show()
        for i in range(1, n):
            j = pi[i - 1]
            if i == 3:
                yield 1
            if i == 6:
                yield 2
            falls = 0
            first = True
            while True:
                ok = s[i] == s[j]
                if ok or j == 0:
                    yield f"i = {i}: {s[i]} {'=' if ok else 'is not'} {s[j]}" + (f", the border grows to {j + 1}" if ok else ", no border"), c.only({i, j}, "on" if ok else "bad"), c.pin("i", i, AMBER), c.pin("j", j, BLUE, False), p.set(i, pi[i], "on" if ok else "idle"), p.only((), "on")
                    break
                yield f"i = {i}: {s[i]} is not {s[j]}. Fall back: j = pi[{j - 1}] = {pi[j - 1]}", c.only({i, j}, "bad"), c.pin("i", i, AMBER), c.pin("j", j, BLUE, False), p.only(j - 1, "warn")
                j = pi[j - 1]
        yield "j goes up at most once per letter", c.only((), "idle"), p.only((), "idle")
        yield "Every fall back makes j smaller"
        yield "It cannot fall more often than it rose: linear time", show(note("at most n steps up, so at most n steps down", 0, -1.8, 32, GREEN))

    def s2(self):
        pat, text_ = "aba", "cababa"
        s = pat + "#" + text_
        pi = prefix_function(s)
        c = Cells(list(s), 0, 1.6, 1.0, 0.85, size=34)
        p = Cells([""] * len(s), 0, 0.0, 1.0, 0.8, name="pi", index=False, size=32)
        yield "Find aba in cababa", c.show(), c.mark(range(3), "blue"), c.mark(range(4, 10), "idle")
        yield "Join them with a # that appears in neither", c.mark(3, "warn")
        yield "Compute pi over the whole thing", p.show(), [p.set(i, pi[i]) for i in range(4)]
        yield "The # keeps every border at length 3 or less", p.frame(0, 2, BLUE)
        yield 1
        for i in range(4, 10):
            hit = pi[i] == 3
            if i in (4, 5, 6):
                if i == 4:
                    yield "Read the text", p.frame(1, 0), [p.set(k, pi[k]) for k in (4, 5, 6)]
                continue
            yield (f"pi = 3: aba ends here, at text position {i - 4}" if hit else "pi = 2: not a full match"), p.set(i, pi[i], "on" if hit else "idle"), c.frame(i - 2, i, GREEN if hit else AMBER)
        yield 2
        yield "Two matches, and they overlap", c.mark([5, 6, 7, 8, 9], "on"), c.frame(1, 0)
        yield "No hash, so no false matches", show(note("matches start at 1 and 3", 0, -1.5, 34, GREEN))

    def s3(self):
        s = "abcabcabc"
        n = len(s)
        pi = prefix_function(s)
        c = Cells(list(s), 0, 1.6, 1.0, 0.85, size=34)
        yield "Is this string one piece, repeated?", c.show()
        yield f"Its longest border has length {pi[-1]}", c.frame(0, 5, BLUE, "a"), c.frame(3, 8, AMBER, "b")
        yield "Shifting by 9 - 6 = 3 gives the same letters", show(note(f"n - pi[n-1] = 9 - {pi[-1]} = 3", 0, 0.3, 34, AMBER))
        yield 1
        yield "3 divides 9", c.frame(1, 0, name="a"), c.frame(1, 0, name="b")
        yield "So it is abc three times", [c.frame(i, i + 2, GREEN, f"k{i}") for i in (0, 3, 6)]
        yield 2
        t = "ababa"
        q = prefix_function(t)
        cnt = [0] * 6
        for x in q:
            cnt[x] += 1
        row = Cells([cnt[i] for i in range(1, 6)], 0, -1.3, 1.5, 0.75, name="count", index=["a", "ab", "aba", "abab", "ababa"], size=30)
        yield "How often does each prefix of ababa appear?", row.show()
        for i in range(5, 0, -1):
            if q[i - 1]:
                cnt[q[i - 1]] += cnt[i]
        final = [cnt[i] + 1 for i in range(1, 6)]
        occurrences = [sum(t[k:].startswith(t[:i]) for k in range(5)) for i in range(1, 6)]
        # counts add up from the longest prefix down, plus one for the prefix itself
        assert final == occurrences
        yield "From long to short, pass each count to its border", row.mark(range(5), "warn")
        yield f"a: {occurrences[0]} times, ab: {occurrences[1]}, aba: {occurrences[2]}", [row.set(i, occurrences[i], "on") for i in range(5)]


class ZAlgoGuide(Film):
    def s0(self):
        s = "aabaacaab"
        z = z_function(s)
        n = len(s)
        c = Cells(list(s), 0, 1.6, 1.0, 0.85, size=34)
        p = Cells(["-"] + [""] * (n - 1), 0, 0.0, 1.0, 0.8, name="z", index=False, size=32)
        yield "At each position: how much of the beginning repeats here?", c.show(), p.show()
        for i in range(1, n):
            if i == 4:
                yield 1
            if i == 7:
                yield 2
            k = z[i]
            yield (f"Position {i}: {s[i:i + k]} matches the start, z = {k}" if k else f"Position {i}: {s[i]} is not a, z = 0"), c.only(set(range(k)) | set(range(i, i + k)), "on"), c.pin("i", i, AMBER), c.frame(i, i + k - 1, GREEN), p.set(i, k, "on" if k else "idle")
            if i == 1:
                yield "a matches a, then b is not a: stop", c.mark(2, "bad")

    def s1(self):
        s = "aabxaabxaay"
        z = z_function(s)
        n = len(s)
        c = Cells(list(s), 0, 1.5, 0.98, 0.85, size=34)
        p = Cells(["-"] + [z[i] for i in range(1, 5)] + [""] * (n - 5), 0, -0.6, 0.98, 0.8, name="z", index=False, size=32)
        yield "z is known up to position 4", c.show(), p.show()
        yield f"z[4] = {z[4]}: the box from 4 to {4 + z[4] - 1} equals the start", c.frame(4, 4 + z[4] - 1, BLUE, "box"), p.mark(4, "blue")
        yield "Remember this box: it reaches furthest right", c.frame(0, z[4] - 1, SOFT, "start")
        yield 1
        l, r = 4, 4 + z[4]
        for i in (5, 6, 7):
            yield f"i = {i} is in the box. Its twin is {i} - 4 = {i - l}", c.pin("i", i, AMBER), c.pin("twin", i - l, BLUE, False), c.only({i, i - l}, "warn")
            yield f"z[{i - l}] = {z[i - l]}, so z[{i}] = {z[i]} with no new comparison", p.set(i, z[i], "on")
        i = 8
        yield f"i = 8: the twin is 4 with z = {z[4]}, but the box ends after {r - i} letters", c.pin("i", 8, AMBER), c.pin("twin", 4, BLUE, False), c.only({8, 4}, "warn")
        yield f"Copy only {r - i}: what is past the box is unknown", p.set(8, min(r - i, z[4]), "warn")
        yield 2
        yield "Compare from the box's edge on", c.only({r, r - i}, "on" if r < n and s[r] == s[r - i] else "bad")
        assert z[8] == 2
        yield f"z[8] = {z[8]}", p.set(8, z[8], "on"), p.mark(8, "on")

    def s2(self):
        s = "abababc"
        n = len(s)
        c = Cells(list(s), 0, 1.5, 1.1, 0.85, size=34)
        v = Vars(["R", "comparisons"], -1.6, -0.6, size=36, gap=0.7)
        yield "Follow R, the right edge of the box", c.show(), v.set(R=0, comparisons=0)
        z, l, r, count = [0] * n, 0, 0, 0
        for i in range(1, n):
            if i == 3:
                yield 1
            if i == 7:
                yield 2
            start = min(r - i, z[i - l]) if i < r else 0
            k, tries = start, 0
            while i + k < n:
                tries += 1
                if s[k] != s[i + k]:
                    break
                k += 1
            # inside the box with a shorter copy nothing needs comparing
            if i < r and z[i - l] < r - i:
                tries = 0
                k = start
            z[i] = k
            count += tries
            old = r
            if i + k > r:
                l, r = i, i + k
            say = f"i = {i}: compare until it fails, z = {k}. R moves to {r}" if r > old else (f"i = {i}: copied z = {k}, nothing to compare" if not tries else f"i = {i}: first comparison fails, z = {k}. R stays")
            yield say, c.pin("i", i, AMBER), (c.frame(l, r - 1, BLUE, "box") if r else []), v.set(R=r, comparisons=count), c.only(range(old, r), "on")
        assert z == z_function(s)
        yield "R only moves right, so at most n letters are matched", c.only((), "idle")
        yield 2
        yield f"{count} comparisons for {n} letters", v.set(comparisons=count)

    def s3(self):
        s = "ab#cabab"
        z = z_function(s)
        c = Cells(list(s), 0, 1.9, 1.0, 0.8, size=32)
        p = Cells(["-"] + [""] * 7, 0, 0.6, 1.0, 0.7, name="z", index=False, size=30)
        yield "Find ab in cabab: pattern, #, text", c.show(), p.show(), c.mark([0, 1], "blue"), c.mark(2, "warn")
        yield "z = 2, the pattern length, marks each match", [p.set(i, z[i], "on" if z[i] == 2 else "idle") for i in range(1, 8)]
        yield "Matches start at text positions 1 and 3", c.frame(4, 5, GREEN, "a"), c.frame(6, 7, GREEN, "b")
        yield 1
        t = "aabaab"
        d = Cells(list(t + t), 0.4, -0.7, 0.86, 0.75, name="S + S", size=30)
        zz = z_function(t + t)
        yield "Write S = aabaab twice", d.show(), d.mark(range(6), "blue")
        yield "Each rotation of S is a window of length 6", d.frame(1, 6, AMBER)
        yield f"z[3] = {zz[3]}, at least 6: rotating by 3 gives S again", d.frame(3, 8, GREEN), d.mark(range(3, 9), "on")
        z1 = z_function(t)
        yield 2
        yield f"In S alone, z[3] = {z1[3]}, and 3 + {z1[3]} = 6 reaches the end", d.frame(3, 5, GREEN), d.only(range(3, 6), "on", "dim"), d.mark(range(3), "blue")
        yield "So aab is a border", show(note("i + z[i] = n   ->   border of length z[i]", 0, -2.2, 32, GREEN))
        assert z1[3] == 3
