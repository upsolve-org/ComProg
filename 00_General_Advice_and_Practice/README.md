# General Advice and Practice Philosophy

Competitive programming is the craft of reading a formal specification under time pressure, identifying the mathematical structure that governs the optimal answer, and turning that structure into bug-free code within strict time and memory budgets. Knowledge of advanced data structures matters far less early on than disciplined reading, complexity estimation, invariant-driven proofs, and systematic debugging.

## Reading Problem Statements Like a Formal Specification

Most wasted contest minutes trace back to a misread sentence rather than a missing algorithm. Treat every problem statement as a contract and extract five facts before brainstorming a solution:

1. **Input dimensions and sums of constraints.** Distinguish between a single test case bound ($N \le 2 \times 10^5$) and a multi-testcase sum bound ($\sum N \le 2 \times 10^5$ across $T \le 10^4$ test cases). If $T = 10^4$ and $\sum N \le 2 \times 10^5$, clearing a global array of size $2 \times 10^5$ per test case costs $O(T \cdot N_{\max}) = 2 \times 10^9$ and causes Time Limit Exceeded; you must only touch $O(N)$ state per test case.
2. **Value ranges and sign conventions.** Check whether values can be zero, negative, or up to $10^{18}$. In Python, integers have arbitrary precision, so overflow does not wrap, but multiplying numbers with thousands of digits degrades from $O(1)$ to $O(D^{1.585})$ or $O(D^2)$.
3. **Indexing and tie-breaking.** Confirm whether vertices, grids, and queries are 0-indexed or 1-indexed, whether output requires `YES`/`NO` or `Yes`/`No`, and what to print when no solution exists (`-1`, `0`, or an empty line).
4. **Invariants vs. degrees of freedom.** Write down what an allowed operation preserves (total sum, parity, XOR, relative order, connected components) and what it can change. Many contest problems reduce to checking whether the target shares the same invariant as the starting state.
5. **Degenerate edge cases.** Explicitly test your mental model on $N = 1$, all elements equal, strictly increasing/decreasing input, all negative values, and the maximum possible answer.

## Constraint-to-Complexity Budget in Python

A standard judge allows 1.0 to 2.0 seconds per test file. Under PyPy 3 (JIT-compiled), tight integer loops sustain roughly $5 \times 10^7$ to $10^8$ simple operations per second; under CPython 3, pure-Python loops sustain roughly $5 \times 10^6$ to $10^7$ operations per second, while C-backed built-ins (`sort`, `sum`, `bisect`, `math.gcd`) run at native C speed.

| Constraint $N$ | Target Complexity | Approximate Ops | Typical Techniques |
|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | Permutation enumeration, backtracking |
| $N \le 20$ | $O(2^N)$ or $O(N \cdot 2^N)$ | $\le 2 \times 10^7$ | Bitmask subset enumeration, bitmask DP |
| $N \le 40$ | $O(N \cdot 2^{N/2})$ | $\le 2 \times 10^7$ | Meet-in-the-middle |
| $N \le 400$ | $O(N^3)$ | $\le 6.4 \times 10^7$ | Floyd-Warshall, interval DP, cubic DP |
| $N \le 3000$ | $O(N^2)$ | $\le 9 \times 10^6$ | 2D DP, all-pairs checks, quadratic greedy |
| $N \le 2 \times 10^5$ | $O(N \log N)$ or $O(N)$ | $\le 3.6 \times 10^6$ | Sorting, binary search, two pointers, DSU, segment tree |
| $N \le 10^7$ | $O(N)$ | $\le 10^7$ | Linear sieve, prefix sums, single-pass scan |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Trial division, divisor enumeration |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, binary exponentiation, matrix power, closed-form math |

Reading constraints backwards narrows the search space of candidate algorithms before you touch the keyboard. When $N = 2 \times 10^5$ and a 1-second limit is given, do not spend ten minutes polishing an $O(N^2)$ loop; instead ask what structure drops one factor of $N$ to $\log N$ or $1$.

## Finding the Structure: Optimal Properties, Greedy, and DP

When a problem has no immediately obvious template, attack it with three structured questions:

- **Characterize an optimal solution.** Ask: "Suppose an oracle handed me an optimal solution. What properties must it satisfy?" Can it be reordered without worsening the objective? Must every chosen element belong to a small candidate set (for instance, endpoints of intervals or existing array values)?
- **Test an exchange argument (Greedy vs. DP).** Take any valid solution and swap two adjacent choices. If every suboptimal local choice can be strictly improved (or kept equal) by a local swap without breaking future validity, a greedy rule exists. If local choices create trade-offs whose payoff depends on future items—and only on a compact summary of the past—formulate a Dynamic Programming state.
- **Work small examples by hand.** Compute the answer for $N = 1, 2, 3, 4$ on paper. If a pattern appears, either prove why it holds by induction or try to construct the smallest counterexample that breaks it.

## Deliberate Practice and the Upsolving Loop

Rating growth comes from systematically closing gaps between what you can almost solve and what you can solve reliably under pressure:

1. **Train in the +100 to +200 rating band.** Problems far below your rating build typing speed but rarely teach new reductions; problems +500 above your rating lead to passive editorial reading.
2. **Apply a disciplined 30-to-45-minute thinking window.** Spend the window actively writing invariants, testing small cases, and trying brute-force formulations. If genuinely stuck, read only the first hint or key observation from the editorial, close it, and finish the proof yourself.
3. **Implement from memory.** After understanding an editorial, close the tab and write the full Python implementation from scratch. Passive reading creates an illusion of mastery that disappears in a live round.
4. **Upsolve after every contest.** Solve at least the first one or two problems you missed during the round. Keep a concise post-mortem log classifying each miss: misread statement, missing observation, known technique not recognized, or implementation bug.

## A Worked End-to-End Problem-Solving Loop

Consider the classic problem: given an array $A$ of length $N \le 2 \times 10^5$ with $-10^9 \le A_i \le 10^9$, find the maximum sum of a **non-empty** contiguous subarray.

1. **Check the budget.** Checking all $\binom{N+1}{2}$ subarrays costs $O(N^2)$ (or $O(N^3)$ naively), which is $4 \times 10^{10}$ operations—far too slow for $N = 2 \times 10^5$. We need $O(N)$ or $O(N \log N)$.
2. **Write the obviously correct brute force first.** On tiny inputs ($N \le 8$), the brute force serves as an oracle.
3. **Derive the invariant.** Let `best_end` be the maximum sum of a non-empty subarray ending at index $i$. Either we extend the best subarray ending at $i - 1$ (`best_end + A[i]`), or we start fresh at $i$ (`A[i]`). Thus $\text{best\_end}_i = \max(A_i, \text{best\_end}_{i-1} + A_i)$, which is Kadane's algorithm in $O(N)$ time and $O(1)$ space.
4. **Check edge cases.** What if all elements are negative, such as `[-5, -2, -3]`? Initializing `best = 0` would wrongly report `0` (the empty subarray). Initializing both `best` and `best_end` to `A[0]` preserves the non-empty invariant.
5. **Stress-test against the brute force** on thousands of tiny random arrays before submitting.

```python
import random


def brute_max_subarray(arr):
    n = len(arr)
    best = arr[0]
    for left in range(n):
        running = 0
        for right in range(left, n):
            running += arr[right]
            if running > best:
                best = running
    return best


def kadane_max_subarray(arr):
    best = best_end = arr[0]
    for x in arr[1:]:
        best_end = x if x > best_end + x else best_end + x
        if best_end > best:
            best = best_end
    return best


def verify():
    rng = random.Random(42)
    for case in range(1, 2001):
        n = rng.randint(1, 8)
        arr = [rng.randint(-5, 5) for _ in range(n)]
        expected = brute_max_subarray(arr)
        actual = kadane_max_subarray(arr)
        if expected != actual:
            print(f"Mismatch on case {case}: arr={arr}, expected={expected}, got={actual}")
            return
    print("All 2000 stress tests passed.")


if __name__ == "__main__":
    verify()
```

This five-step cycle—read constraints, build a small oracle, prove the invariant, stress-test on tiny inputs, and upsolve misses—governs every chapter that follows.

## Included Source Files

- `python_cp_guide.md` — PyPy 3 vs. CPython 3, fast I/O, anti-hacking, performance pitfalls, and standard library tools.
- `codeforces_platform_guide.md` — Divisions, scoring rules, pretests vs. system tests, hacking defense, and rating progression.
- `contest_strategy_and_debugging.md` — Time management, subtask strategy, stress testing, counterexample shrinking, and bug triage.
