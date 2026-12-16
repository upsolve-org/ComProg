# Codeforces Platform, Scoring, and Contest Mechanics

## Intuition and Recognition

Competitive programming platforms are not just problem archives—their scoring rules, test pipelines, and hacking phases directly change how you should allocate time, write defensive code, and decide when to submit. On Codeforces, two contestants who solve the exact same problems can finish hundreds of places apart solely due to submission order, wrong-submission penalties, pretest overconfidence, or getting hacked after the contest ends.

Understanding the exact mechanics of Codeforces rounds (Standard, Educational, Div. 3/4, and Global) turns platform rules from a source of surprise losses into a predictable competitive advantage.

## Contest Formats and Mathematical Scoring Models

### Divisions and Target Ranges

| Contest Format | Rated Range | Typical Problem Span | Scoring System | Hacking Window |
|---|---|---|---|---|
| **Div. 4** | $< 1400$ | 800 – 1600 | ICPC-style | 12-hour open hacking after contest |
| **Div. 3** | $< 1600$ | 800 – 2000 | ICPC-style | 12-hour open hacking after contest |
| **Educational (Div. 2)** | $< 2100$ | 800 – 2600 | ICPC-style | 12-hour open hacking after contest |
| **Div. 2** | $< 2100$ | 800 – 2800 | Codeforces dynamic scoring | Live room hacking (after locking) |
| **Div. 1** | $\ge 1900$ | 1500 – 3500 | Codeforces dynamic scoring | Live room hacking (after locking) |
| **Global / Div. 1+2** | All rated | 800 – 3500 | Codeforces dynamic scoring | Live room hacking (after locking) |

### Scoring Equations

**1. Standard Codeforces Dynamic Scoring.**
Suppose problem $P$ has initial maximum value $M$ (for example, $500, 1000, 1500, 2000, 2500$), contest duration is $D$ minutes (typically $120$), you get Accepted at minute $t$, and you accumulated $w$ wrong submissions (excluding Compilation Error and errors on Test 1). Your score on problem $P$ is:
$$\text{Score}(P) = \max\!\left(0.3 M,\; M \cdot \left(1 - \frac{t}{250}\right) - 50 w\right)$$
*(In rounds with non-standard lengths, the decay rate per minute is $M / 250$ for 2-hour rounds and scales inversely with contest duration so that solving at the very end still yields roughly half the base value before penalties.)*

Key consequences of this formula:
- Every minute on a 2000-point problem costs $2000 / 250 = 8$ points, whereas on a 500-point problem it costs only $2$ points.
- Every wrong submission costs a flat **50 points**, equivalent to 25 minutes on a 500-point problem or 6.25 minutes on a 2000-point problem. Blind "submit-and-pray" guessing destroys your score.
- A successful hack awards **+100 points**; an unsuccessful hack deducts **-50 points**.

**2. ICPC-Style Scoring (Div. 3, Div. 4, Educational).**
Rankings are ordered first by **total problems solved** (higher is better), and ties are broken by **total penalty minutes** (lower is better):
$$\text{Penalty} = \sum_{P \text{ solved}} \bigl(t_P + 10 \cdot w_P\bigr)$$
*(Codeforces Educational and Div. 3/4 rounds use a 10-minute penalty per wrong submission; classic ICPC regional contests use 20 minutes. Wrong submissions on unsolved problems add 0 penalty.)*

## Step-by-Step Worked Dry Run: Comparing Two Contest Strategies

Consider a 120-minute Div. 2 round with problems A (500), B (1000), and C (1500). Compare two contestants who both solve A, B, and C:

| Event | Contestant X (Rushed submissions) | Contestant Y (3-minute edge-case check) |
|---|---|---|
| Problem A (500) | 1 WA, AC at $t = 8$ min | 0 WA, AC at $t = 11$ min |
| Score A | $500(1 - 8/250) - 50 = 434$ | $500(1 - 11/250) = 478$ |
| Problem B (1000) | 2 WA, AC at $t = 32$ min | 0 WA, AC at $t = 36$ min |
| Score B | $1000(1 - 32/250) - 100 = 772$ | $1000(1 - 36/250) = 856$ |
| Problem C (1500) | 1 WA, AC at $t = 78$ min | 0 WA, AC at $t = 82$ min |
| Score C | $1500(1 - 78/250) - 50 = 982$ | $1500(1 - 82/250) = 1008$ |
| **Total Score** | **2188** | **2342 (+154 points)** |

Even though Contestant Y solved every single problem 3–4 minutes later, testing boundary cases locally before hitting Submit earned **+154 points**—more than the value of an entire successful hack.

## Pretests, System Tests, and the Hacking Pipeline

Understanding the three judging stages prevents the most painful mistake on Codeforces: celebrating too early after seeing green text.

1. **Pretests (Standard rounds only).** During the contest, your submission runs only on a small subset of tests (often 5 to 20 tests). "Pretests passed" does **not** guarantee correctness on maximum constraints, tricky edge cases, or anti-hash inputs.
2. **Hacking Phase.**
   - In **Standard Div. 1/2 rounds**, you may **lock** a problem that passed pretests. Locking permanently prevents you from resubmitting that problem, in exchange for viewing the source code of other contestants in your room and submitting counter-tests ("hacks").
   - In **Educational / Div. 3 / Div. 4 rounds**, there is no locking during the round; instead, a **12-hour open hacking phase** opens immediately afterward where any contestant can hack any passing submission.
3. **System Testing.** After the round (or open hacking), every surviving submission is re-run on the complete hidden test suite plus every successful hack submitted worldwide. Failing even one test converts your score on that problem to **0**.

### Should You Lock a Problem in Div. 1/2?

Locking trades safety (the ability to fix a bug later) for expected hacking points ($+100$ per hit, $-50$ per miss). Only lock when all three conditions hold:
- Your solution has been stress-tested against a brute force on tiny inputs and verified at maximum constraints.
- The problem has an obvious, common failure mode that many room members miss (such as unmasked Python dicts, missing $N = 1$ handling, or 32-bit overflow in C++).
- You are unlikely to gain more points by solving the next unsolved problem in the remaining minutes.

## Clean Reference Tools for Contest Readiness

### 1. Local Multi-Sample Batch Runner in Python

Before submitting, run your solution against both the sample tests and your own hand-crafted edge cases automatically so you never misread an output token:

```python
import subprocess
import sys

SAMPLES = [
    ("3\n1 2 3\n", "6"),
    ("1\n-1000000000\n", "-1000000000"),
    ("5\n-5 -2 -3 -4 -1\n", "-1"),
]


def run_checks(script_path: str):
    for idx, (inp, expected) in enumerate(SAMPLES, start=1):
        proc = subprocess.run(
            [sys.executable, script_path],
            input=inp,
            text=True,
            capture_output=True,
            timeout=2.0,
        )
        actual = proc.stdout.strip()
        if proc.returncode != 0:
            print(f"Case {idx}: RUNTIME ERROR\n{proc.stderr}")
            return
        if actual != expected.strip():
            print(f"Case {idx}: WA\n  expected: {expected!r}\n  actual:   {actual!r}")
            return
    print(f"All {len(SAMPLES)} local cases passed.")


if __name__ == "__main__":
    if len(sys.argv) == 2:
        run_checks(sys.argv[1])
```

### 2. Multi-Testcase Isolation Skeleton (Eliminating $O(T \cdot N_{\max})$ Hacks)

A classic Codeforces hack targets multi-testcase inputs where $T = 10^5$ and $\sum N \le 2 \times 10^5$, sending $10^5$ tiny test cases of size $N = 2$. Any code that allocates a fixed `MAX_N = 200005` list inside `for _ in range(t):` performs $2 \times 10^{10}$ operations and gets hacked with TLE. Always size every structure strictly to `n`:

```python
import sys


def solve_case(it) -> str:
    n = int(next(it))
    arr = [int(next(it)) for _ in range(n)]
    # Size auxiliary arrays strictly to n + 1, NEVER to a global MAX_N
    pref = [0] * (n + 1)
    for i, x in enumerate(arr):
        pref[i + 1] = pref[i] + x
    return str(pref[n])


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    t = int(next(it))
    out = [solve_case(it) for _ in range(t)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

### 3. Defensive Anti-Hack Checklist for Python Submissions

When submitting Python on Codeforces (especially in Educational/Div. 3/4 rounds with 12-hour open hacking), attackers specifically scan for five patterns:

1. **Unmasked integer keys in `dict` or `set`.** Fix: XOR keys with `RANDOM_MASK = random.getrandbits(64)` or replace hashing with sorting.
2. **Deep recursion on path graphs or skewed trees.** Fix: use an explicit stack instead of recursive DFS; if recursion is unavoidable, set `sys.setrecursionlimit` and watch PyPy memory.
3. **Worst-case $O(N^2)$ hidden inside Python built-ins.** Examples: `x in list`, `list.pop(0)`, `list.remove(x)`, or string `+=` in a loop.
4. **Slow $O(T \cdot N_{\max})$ array resets** when $\sum N \le 2 \times 10^5$ but $T = 10^5$ (e.g., allocating `[0] * 200005` inside the `for _ in range(t):` loop). Fix: size every array to `n + 1`, never to `MAX_N`.
5. **Floating-point precision errors** on large integers (`int(n ** 0.5)` fails around $10^{16}$). Fix: use `math.isqrt(n)` and exact integer arithmetic.

## Rating Tiers, Virtual Contests, and Progression Milestones

| Title | Rating Range | Core Mastery Needed to Break Through |
|---|---|---|
| **Newbie** | $< 1200$ | Fast I/O, arrays, strings, simulation, careful reading |
| **Pupil** | $1200 - 1399$ | Sorting, prefix sums, basic greedy, two pointers, binary search |
| **Specialist** | $1400 - 1599$ | Binary search on answer, BFS/DFS, basic DP, number theory (GCD/sieve) |
| **Expert** | $1600 - 1899$ | Trees, shortest paths, DSU, standard DP states, constructive thinking, combinatorics |
| **Candidate Master** | $1900 - 2099$ | Segment trees, Fenwick trees, bitmask/tree DP, SCC/bridges, hashing/KMP |
| **Master+** | $\ge 2100$ | Advanced DP optimizations, flow, HLD/centroid, game theory, fast proof fluency |

## Common Platform Pitfalls and Edge-Case Traps

- **Misreading verdicts.**
  - **WA (Wrong Answer):** Logic flaw, edge case, wrong output format, or precision error. Re-read the statement before changing code.
  - **TLE (Time Limit Exceeded):** Wrong asymptotic complexity, infinite loop, or Python constant-factor trap (CPython vs. PyPy 3, unmasked dict hacked, slow `input()`/`print()`).
  - **MLE (Memory Limit Exceeded):** Giant 2D list `[0] * M` allocated $N$ times, storing millions of tuples, or PyPy recursion stack bloat.
  - **RE (Runtime Error):** Index out of bounds, `RecursionError`, `ZeroDivisionError`, or `StopIteration` when reading malformed empty input.
  - **ILE (Idleness Limit Exceeded):** Interactive problem forgot to flush output (`print(..., flush=True)`) or read past the end of interaction.
- **Locking too early.** Never lock a problem in a Div. 1/2 round unless you have thoroughly stress-tested it and are confident in your edge cases—if you discover a bug 5 minutes after locking, you cannot fix it.
- **Ignoring the Standings / Problem Order.** Problem statements are ordered by *intended* difficulty, which is sometimes wrong. Glance at the scoreboard solve counts: if Problem D has more solves than Problem C, read D immediately.

## Verdict and Complexity Triage Table

| Symptom on Judge | Most Likely Cause in Python | First Action to Take |
|---|---|---|
| WA on Pretest 1 | Sample mismatch or formatting bug | Diff local output against samples character-by-character |
| WA on Test 2–5 | Edge case ($N = 1$, negatives, ties, empty output) | Build tiny brute force and stress-test $N \in [1, 8]$ |
| TLE on Test $\ge 10$ | Complexity too high, CPython chosen instead of PyPy 3, or anti-hash | Check worst-case $N$, switch to PyPy 3, mask `dict`/`set` keys |
| Hacked after round | Unmasked `dict`/`set`, $O(T \cdot N_{\max})$ init, or recursion limit | Inspect hack test case on Codeforces status page and upsolve |
| RE on large test | `RecursionError` or off-by-one index | Convert recursion to iterative stack; assert bounds |
