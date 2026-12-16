# Contest Strategy and Systematic Debugging

## Intuition and Recognition

In live contests—whether a 2-hour Codeforces round or a 5-hour NOI.PH / IOI olympiad—a large share of lost points has nothing to do with missing algorithmic theory. Points disappear to tunnel vision (spending 90 minutes on one dead-end idea), unverified edge cases, stale state across test cases, and staring blankly at 60 lines of code after a Wrong Answer.

Systematic contest execution and **automated stress testing** turn debugging from guesswork into a fast, mechanical process. Whenever samples pass but the judge returns Wrong Answer, stop staring at the screen and let a 20-line brute-force comparator locate the smallest counterexample in under a second.

## Formalizing Contest Decision-Making and Debugging Invariants

### 1. Subtask and Time-Boxing Strategy (Olympiads and Codeforces)

In an olympiad with partial scoring (such as NOI.PH or IOI):
- **Read every problem in the first 15 minutes.** Note the easy subtasks across all problems before committing deeply to any single full solution.
- **Bank brute-force subtasks early.** An $O(2^N)$ or $O(N^2)$ solution often earns 20–40 points immediately *and* gives you the exact oracle needed to stress-test your full $O(N \log N)$ solution later.
- **Enforce a 20-to-25 minute stall timer.** If you have not produced a new observation, reduction, or verifiable conjecture in 20 minutes, write down your current partial state on paper and switch problems. Returning with fresh eyes frequently dissolves fixed assumptions.

In a 2-hour Codeforces round:
- **Prove before coding.** Five minutes verifying an invariant on paper saves twenty minutes debugging a broken heuristic plus 50 penalty points.
- **Pre-submit 30-second audit.** Before hitting submit, verify: (1) constraints on $\sum N$, (2) 0-indexed vs. 1-indexed output, (3) exact impossible-case output (`-1` vs `NO`), (4) no leftover debug prints, and (5) clean state reset between test cases.

### 2. Why Stress Testing Works Mathematically

Suppose your fast solution `fast(X)` fails on some hidden test of size $N = 2 \times 10^5$. Almost every logic bug (off-by-one boundary, missed tie-breaking, broken greedy assumption, faulty invariant update) does **not** require $N = 2 \times 10^5$ to manifest—it already manifests on some minimal instance of size $N \le 8$ with values in $[-5, 5]$ (or $[0, 4]$).

The probability of hitting a bug class of density $p$ after $K$ independent small random tests is $1 - (1 - p)^K$. Even if a subtle corner case occurs in only $p = 0.2\%$ of tiny arrays, running $K = 5000$ tests (which takes $< 0.2$ seconds in Python for $N \le 8$) catches it with probability:
$$1 - (1 - 0.002)^{5000} \approx 1 - e^{-10} \approx 99.995\%$$
Better yet, tiny random tests expose the **smallest** failing input immediately, which you can trace line by line on paper in two minutes.

## Step-by-Step Worked Dry Run: Catching a Subtle Greedy Bug

Suppose we need the minimum number of coins from a coin set $C$ to form target sum $S$ (assuming $1 \in C$), and we mistakenly implement a greedy algorithm that always takes the largest coin $\le S$.

1. **Write the oracle (`brute_dp`)** using $O(S \cdot |C|)$ dynamic programming.
2. **Run a tiny random generator** with $|C| \in [2, 4]$, coin values in $[2, 8]$ (plus `1`), and target $S \in [1, 15]$.
3. **Trace the counterexample found by the stress tester:**

| Trial | Coins `C` | Target `S` | `greedy(C, S)` | `brute_dp(C, S)` | Verdict |
|---|---|---|---|---|---|
| 1 | `[1, 2, 5]` | `7` | `5 + 2` (2 coins) | `5 + 2` (2 coins) | Match |
| 2 | `[1, 3, 6]` | `9` | `6 + 3` (2 coins) | `6 + 3` (2 coins) | Match |
| 3 | `[1, 3, 4]` | `6` | `4 + 1 + 1` (3 coins) | `3 + 3` (2 coins) | **MISMATCH!** |

4. **Shrink the counterexample.** Can we remove any coin or lower $S$? With `C = [1, 3, 4]` and `S = 6`, dropping `4` or `3` makes them agree, and for all $S < 6$ they agree. So `C = [1, 3, 4], S = 6` is a minimal counterexample proving greedy is invalid in general and DP is required.

## Clean Reference Implementations

### 1. In-Process Stress Tester (Fixed Seed, Reproducible)

Always construct `rng = random.Random(seed)` **once before the test loop**—never inside the loop—so every iteration generates fresh data while remaining 100% reproducible when you re-run after a fix.

```python
import random


def brute(a):
    """Exact O(N^2) oracle for maximum non-empty subarray sum."""
    n = len(a)
    best = a[0]
    for l in range(n):
        s = 0
        for r in range(l, n):
            s += a[r]
            if s > best:
                best = s
    return best


def fast(a):
    """Candidate O(N) Kadane solution."""
    best = run = a[0]
    for x in a[1:]:
        run = max(run + x, x)
        best = max(best, run)
    return best


def stress_test(trials=2000, seed=1):
    rng = random.Random(seed)
    for t in range(1, trials + 1):
        n = rng.randint(1, 8)
        a = [rng.randint(-5, 5) for _ in range(n)]
        exp = brute(a)
        got = fast(a)
        if exp != got:
            print(f"Counterexample on trial {t}: n={n}, a={a}")
            print(f"  expected={exp}, got={got}")
            return a
    print(f"All {trials} trials agreed.")
    return None


if __name__ == "__main__":
    stress_test()
```

### 2. Automatic Counterexample Shrinker (Delta Debugging)

Once a stress test finds a failing array `bad`, shrink it automatically by greedily deleting elements or shrinking magnitudes toward zero while the mismatch persists:

```python
def shrink_counterexample(bad, is_failing):
    cur = list(bad)
    improved = True
    while improved:
        improved = False
        # Try deleting one element at a time (keeping non-empty)
        if len(cur) > 1:
            for i in range(len(cur)):
                cand = cur[:i] + cur[i + 1:]
                if is_failing(cand):
                    cur = cand
                    improved = True
                    break
        if improved:
            continue
        # Try moving values closer to 0
        for i, val in enumerate(cur):
            if val == 0:
                continue
            cand = list(cur)
            cand[i] = val // 2 if val > 0 else -((-val) // 2)
            if cand[i] != val and is_failing(cand):
                cur = cand
                improved = True
                break
    return cur
```

### 3. External Process Stress Harness (Comparing Two Scripts)

When your brute force and fast solution are separate standalone scripts (`brute.py` and `fast.py`) reading from `stdin`, compare their outputs through `subprocess`:

```python
import random
import subprocess
import sys


def make_test(rng):
    n = rng.randint(1, 10)
    a = [rng.randint(-10, 10) for _ in range(n)]
    return f"{n}\n" + " ".join(map(str, a)) + "\n"


def run_script(path, data):
    res = subprocess.run(
        [sys.executable, path],
        input=data,
        text=True,
        capture_output=True,
        check=True,
    )
    return res.stdout.strip()


def compare_scripts(brute_path, fast_path, trials=500):
    rng = random.Random(7)
    for t in range(1, trials + 1):
        inp = make_test(rng)
        out_b = run_script(brute_path, inp)
        out_f = run_script(fast_path, inp)
        if out_b != out_f:
            print(f"Mismatch on test {t}:\n{inp}--- brute ---\n{out_b}\n--- fast ---\n{out_f}")
            return
    print(f"All {trials} tests matched.")
```

## Key Patterns and Specialized Random Generators

Uniform random arrays miss structural edge cases. Build targeted generators for the problem's domain:

- **Duplicate-heavy and boundary arrays:** Draw values from `{0, 1}` or `{-1, 0, 1}` as well as wide ranges like `[-10**9, 10**9]`. Many sorting, binary-search, and two-pointer bugs only appear when adjacent values are equal.
- **Random trees of size $N$:** For each node `v` from `2` to `n`, attach an edge `(rng.randint(1, v - 1), v)`, then randomly permute labels. Also explicitly generate **star graphs** (all nodes attached to `1`) and **path graphs** (`1-2-3-...-n`), which expose recursion depth and quadratic degree bugs.
- **Multiple-answer checker (`verifier`):** When a problem says "print *any* valid construction", your fast solution and brute force may legitimately output different valid answers. Write a `verify(inp, output)` function that checks all problem constraints and compares only the optimal objective value against `brute`.
- **Assertion-driven debugging:** Add `assert` statements for every invariant you claim holds (for instance, `assert lo <= ans <= hi` or `assert len(res) == n`). An assertion failure points straight to the exact line where your proof broke.

## Common Pitfalls and Edge-Case Traps

- **Reseeding the RNG inside the loop.** Writing `random.seed(1)` inside `for t in range(trials):` tests the exact same array thousands of times. Always seed once outside the loop.
- **Testing only large random inputs.** Large random graphs are almost always connected with small diameter ($\approx \log N$) and rarely trigger disconnected components, cycles of length 3, or $N = 1$. Always start with $N \in [1, 8]$ and tiny value alphabets.
- **Dirty state across multi-testcase loops.** Mutating a module-level list, visited array, or cache without resetting between test cases passes single-case tests and fails multi-testcase tests. Encapsulate each test case inside a function `solve_one()`.
- **Using `==` on floating-point numbers.** Compare floats with `abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))`, or better yet, cross-multiply to keep comparisons in exact integers.
- **Leaving debug `print(...)` calls in the submitted file.** Print diagnostics to `sys.stderr` (`print("dbg:", x, file=sys.stderr)`), which online judges ignore on standard output—and still remove them before final submission so they do not cost I/O time.

## Debugging Workflow and Cost Summary

| Debugging Step | Typical Time Cost | What It Catches |
|---|---|---|
| Re-read statement & constraints | 1–2 min | Misread 0/1-indexing, $\sum N$ limits, impossible-case token |
| Hand-crafted edge cases ($N = 1$, all equal, all negative) | 2–3 min | Base-case initialization bugs, empty-range bugs |
| In-process stress test ($N \le 8$, 2000 trials) | 3–5 min to write, $< 0.2$ s to run | Logic flaws, broken greedy claims, off-by-one invariants |
| Counterexample shrinking + trace table | 2–4 min | Exact line where code diverges from paper invariant |
| Max-constraint timing test ($N = N_{\max}$) | 1 min | TLE, MLE, `RecursionError`, worst-case constant factors |
| Post-contest upsolving + error log | 30–60 min after contest | Permanent elimination of recurring blind spots |
