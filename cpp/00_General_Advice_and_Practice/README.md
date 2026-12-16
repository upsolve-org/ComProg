# C++ Module 00: General Advice and Practice Philosophy

Competitive programming in C++20 is the discipline of reading a problem specification with mathematical precision, choosing an algorithm that fits the time and memory budget, and implementing it without undefined behavior. C++20 gives you direct control over hardware speed and memory layout; the price is that the compiler assumes you obey every language rule (no signed overflow, no out-of-bounds reads, no uninitialized variables). This chapter sets the workflow and engineering habits used throughout the remaining twelve modules.

## Reading Problem Statements Like a Contract

Before typing `#include <bits/stdc++.h>`, extract five exact facts from the problem statement:

1. **Single-case vs. multi-testcase budgets.** Check both $N$ and $\sum N$ across $T$ test cases. If $T \le 10^5$ and $\sum N \le 2 \times 10^5$, calling `memset` on a global `200005`-element array per test case takes $O(T \cdot N_{\max}) = 2 \times 10^{10}$ operations and TLEs; allocate `vector` sized to `n` (or `n + 1`) per test case instead.
2. **Overflow ceilings.** If $N \le 2 \times 10^5$ and $|a_i| \le 10^9$, a sum can reach $2 \times 10^{14}$, which overflows 32-bit `int` ($\approx 2.14 \times 10^9$). Every accumulator, prefix sum, and product of two $10^9$ integers must use `long long` (64-bit, up to $\approx 9.22 \times 10^{18}$).
3. **Indexing and output format.** Confirm 0-based vs. 1-based indexing, exact impossible-case tokens (`-1` vs. `NO`), and trailing precision requirements for floating-point answers.
4. **Invariants and monotonicity.** Write down what stays invariant under allowed operations (sum, parity, XOR, order) and what characterizes an optimal solution.
5. **Boundary cases.** Check $n = 1$, empty answers, all equal elements, all negative elements, and maximum constraint values before submitting.

## Picking the Algorithm from the Constraint Budget

Under `-O2` on a modern judge, C++20 executes roughly $10^8$ to $3 \times 10^8$ simple operations per second (up to $10^9$ for tight cache-friendly loops without modulo or division). Match the constraint $N$ to its complexity budget before writing code:

| Constraint $N$ | Target Complexity | Approximate Ops | Standard C++20 Techniques |
|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | `next_permutation`, backtracking |
| $N \le 20$ | $O(2^N)$ or $O(N \cdot 2^N)$ | $\le 2 \times 10^7$ | Bitmask enumeration, bitmask DP |
| $N \le 40$ | $O(N \cdot 2^{N/2})$ | $\le 2 \times 10^7$ | Meet-in-the-middle |
| $N \le 500$ | $O(N^3)$ | $\le 1.25 \times 10^8$ | Floyd-Warshall, interval DP, cubic DP |
| $N \le 5000$ | $O(N^2)$ | $\le 2.5 \times 10^7$ | Quadratic DP, pairwise enumeration |
| $N \le 2 \times 10^5$ | $O(N \log N)$ or $O(N)$ | $\le 3.6 \times 10^6$ | `sort`, `set`, binary search, DSU, segment tree |
| $N \le 10^7$ | $O(N)$ | $\le 10^7$ | Linear sieve, prefix sums, two pointers |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Trial division, divisor enumeration |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, binary exponentiation, matrix power |

## The Deliberate Practice and Verification Loop

1. **Work on paper first.** State the invariant or recurrence, verify it on $n = 1, 2, 3, 4$, and check the worst-case complexity and overflow ceiling.
2. **Write the clean solution** using plain NOI.PH-style C++20 (`#include <bits/stdc++.h>`, `using namespace std;`, `'\n'` instead of `endl`, `long long` for accumulators).
3. **Stress-test against an $O(N^2)$ or $O(2^N)$ oracle** on thousands of tiny random inputs whenever you get WA or feel unsure of a greedy or boundary condition.
4. **Compile locally with sanitizers** (`-Wall -Wextra -fsanitize=address,undefined`) to catch out-of-bounds indexing and signed overflow immediately instead of guessing at runtime.
5. **Upsolve every missed contest problem** by implementing the solution from memory after reading the editorial, then logging the exact reason you missed it.

## Worked End-to-End Example: Kadane's Algorithm and Stress Testing

Problem: Given $n \le 2 \times 10^5$ integers with $|a_i| \le 10^9$, compute the maximum sum of a **non-empty** contiguous subarray.

- **Trap 1 (overflow):** `int` overflows at $2.14 \times 10^9$, whereas sums reach $2 \times 10^{14}$. Use `long long`.
- **Trap 2 (all-negative arrays):** Initializing `best = 0` returns `0` on `[-5, -2, -3]`, wrongly selecting the empty subarray. Initialize `best = LLONG_MIN` (or `a[0]`) and update `run = max((long long)x, run + x)`.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solveFast(const vector<int>& a) {
    long long best = LLONG_MIN, run = 0;
    for (int x : a) {
        run = max((long long)x, run + x);
        best = max(best, run);
    }
    return best;
}

long long solveBrute(const vector<int>& a) {
    long long best = LLONG_MIN;
    int n = (int)a.size();
    for (int l = 0; l < n; l++) {
        long long sum = 0;
        for (int r = l; r < n; r++) {
            sum += a[r];
            best = max(best, sum);
        }
    }
    return best;
}

int main() {
    mt19937 rng(42);
    for (int trial = 1; trial <= 2000; trial++) {
        int n = (int)(rng() % 8) + 1;
        vector<int> a(n);
        for (auto& x : a) x = (int)(rng() % 11) - 5;
        if (solveFast(a) != solveBrute(a)) {
            cout << "Mismatch on trial " << trial << '\n';
            return 1;
        }
    }
    cout << "All 2000 stress tests passed\n";
}
```

## Pre-Submission Checklist

- Asymptotic time and memory complexity fit the stated bounds (including $\sum N$).
- Every accumulator, prefix sum, and large product uses `long long` (with `1LL * a * b` when multiplying `int`s).
- Output uses `'\n'`, never `endl` inside loops.
- Container sizes are never subtracted as unsigned (`(int)v.size() - 1`, never `v.size() - 1`).
- Tested on $n = 1$, all equal values, all negative values, and local sanitizer build.

## Included Source Files

- `cpp_cp_guide.md` — C++20 survival guide: undefined behavior, 64-bit arithmetic, anti-hash `SplitMix64`, STL complexity traps, and sanitizer flags.
- `codeforces_platform_guide.md` — Divisions, dynamic vs. ICPC scoring, verdicts, hacking defenses, and local testing workflow.
- `contest_strategy_and_debugging.md` — Time management, subtask strategy, C++ stress testing, counterexample shrinking, and bug triage.
