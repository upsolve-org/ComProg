# Contest Strategy and Systematic Debugging (C++20)

## Intuition and Recognition

In live contests—whether a 2-hour Codeforces round or a 5-hour NOI.PH / IOI olympiad—a large share of lost points comes not from missing algorithms, but from poor time allocation, unverified invariants, and ineffective debugging. Staring passively at 80 lines of C++ after a Wrong Answer is the slowest way to find a bug. Instead, combine disciplined contest time-boxing with **automated stress testing** and **Address/Undefined-Behavior Sanitizers** to isolate counterexamples mechanically in seconds.

Reach for a stress tester immediately whenever:
- Sample tests pass, yet the judge returns Wrong Answer on test 2 or later.
- You rely on a greedy rule, binary-search boundary, or tricky casework that you are only 90% sure about.
- You already wrote a slow subtask solution in an olympiad (which doubles as your exact oracle!).

## Formalizing Contest Decisions and Debugging Invariants

### 1. Subtask and Time-Boxing Discipline

- **Olympiad format (NOI.PH / IOI):** Read all problems in the first 15 minutes. Code the easy $O(N^2)$ or $O(2^N)$ subtasks early to lock in partial points and create verified brute-force oracles for your full solutions.
- **20-minute stall timer:** If an approach has produced no new mathematical reduction or working invariant after 20 minutes, summarize what you tried on paper and move to another problem.
- **Pre-submit 30-second audit:** Before uploading, check five invariants: (1) $\sum N$ complexity, (2) 64-bit `long long` on every sum/product, (3) 0-indexed vs. 1-indexed output, (4) impossible-case token (`-1`, `NO`), and (5) clean state reset per test case.

### 2. Why Tiny Random Stress Testing Finds Almost Every Bug

If a subtle logic flaw occurs on only $p = 0.2\%$ of tiny arrays ($n \in [1, 8]$, values in $[-5, 5]$), testing $K = 5000$ independent random cases catches it with probability:
$$1 - (1 - 0.002)^{5000} \approx 99.995\%$$
In C++20, 5000 tiny stress trials run in **under 10 milliseconds**, and they produce a counterexample small enough to trace by hand in two minutes. Even better, compiling the stress harness with `-fsanitize=address,undefined` catches out-of-bounds writes, uninitialized reads, and signed overflows simultaneously across all 5000 trials!

## Step-by-Step Worked Dry Run: Finding and Shrinking a Bug

Suppose we are testing a candidate `fast(a)` for maximum non-empty subarray sum, where we accidentally initialized `long long best = 0;` instead of `LLONG_MIN`.

| Trial | Random `n` | Generated Array `a` | `brute(a)` | `fast(a)` (buggy) | Verdict |
|---|---|---|---|---|---|
| 1 | 4 | `[2, -1, 3, -4]` | `4` | `4` | Match |
| 2 | 3 | `[-2, 5, -1]` | `5` | `5` | Match |
| 3 | 2 | `[-3, -1]` | `-1` | `0` | **MISMATCH!** |

Now apply the 4-step debugging protocol to `a = [-3, -1]`:
1. **Shrink it.** Drop `-3` -> `a = [-1]`. `brute([-1]) = -1`, `fast([-1]) = 0`. Still fails! We now have the minimal 1-element counterexample `[-1]`.
2. **Compute the right answer on paper:** The only non-empty subarray of `[-1]` is `[-1]`, with sum `-1`.
3. **Trace variables line by line:** Before the loop, `best = 0, run = 0`. After `x = -1`, `run = max(-1LL, 0 + -1) = -1`, then `best = max(0LL, -1LL) = 0`.
4. **Identify the violated invariant:** `best` was initialized to `0` (representing the *empty* subarray), violating the non-empty invariant. Fix: initialize `best = LLONG_MIN` (or `a[0]`), re-run all 5000 trials -> 100% pass.

## Clean Reference Implementations

### 1. In-Process C++20 Stress Tester (`mt19937` Declared Outside the Loop)

Notice two critical details: (1) `mt19937 rng(1);` is declared **once before the loop** (declaring it inside the loop would reseed to `1` every iteration and test the exact same array 5000 times!), and (2) `uniform_int_distribution<int>` generates unbiased integers across negative and positive ranges.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long brute(const vector<int>& a) {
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

long long fast(const vector<int>& a) {
    long long best = LLONG_MIN, run = 0;
    for (int x : a) {
        run = max((long long)x, run + x);
        best = max(best, run);
    }
    return best;
}

int main() {
    int tests;
    if (!(cin >> tests)) return 0;

    mt19937 rng(1);  // MUST stay outside the loop
    uniform_int_distribution<int> lenDist(1, 8);
    uniform_int_distribution<int> valDist(-5, 5);

    for (int t = 1; t <= tests; t++) {
        int n = lenDist(rng);
        vector<int> a(n);
        for (auto& x : a) x = valDist(rng);

        long long exp = brute(a);
        long long got = fast(a);
        if (exp != got) {
            cout << "Different on test " << t << ":";
            for (int x : a) cout << ' ' << x;
            cout << "\nexpected=" << exp << " got=" << got << '\n';
            return 1;
        }
    }
    cout << "All " << tests << " tests agree\n";
}
```

### 2. Automatic Counterexample Shrinker (Delta Debugging)

When a stress test returns a failing vector `bad` of length 10 or 12, shrink it automatically down to its minimal core (often length 2 or 3) before printing:

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> shrinkCounterexample(vector<int> cur, function<bool(const vector<int>&)> fails) {
    bool improved = true;
    while (improved) {
        improved = false;
        if (cur.size() > 1) {
            for (int i = 0; i < (int)cur.size(); i++) {
                vector<int> cand = cur;
                cand.erase(cand.begin() + i);
                if (fails(cand)) {
                    cur = cand;
                    improved = true;
                    break;
                }
            }
        }
        if (improved) continue;
        for (int i = 0; i < (int)cur.size(); i++) {
            if (cur[i] == 0) continue;
            vector<int> cand = cur;
            cand[i] /= 2;
            if (cand[i] != cur[i] && fails(cand)) {
                cur = cand;
                improved = true;
                break;
            }
        }
    }
    return cur;
}

int main() {
    // Demo: find minimal vector whose sum is negative
    auto fails = [](const vector<int>& v) {
        return accumulate(v.begin(), v.end(), 0LL) < 0;
    };
    vector<int> minimal = shrinkCounterexample({3, -10, 4, -2, 1}, fails);
    for (int x : minimal) cout << x << ' ';
    cout << '\n';  // prints: -1
}
```

### 3. Targeted Graph & Tree Random Generator

Uniform random arrays miss graph corner cases. Generating random trees (plus explicit path and star graphs) tests DFS, LCA, and tree DP thoroughly:

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<pair<int, int>> randomTree(int n, mt19937& rng) {
    vector<int> perm(n);
    iota(perm.begin(), perm.end(), 1);
    shuffle(perm.begin(), perm.end(), rng);

    vector<pair<int, int>> edges;
    edges.reserve(max(0, n - 1));
    for (int i = 1; i < n; i++) {
        int parentIdx = (int)(rng() % i);
        edges.push_back({perm[parentIdx], perm[i]});
    }
    return edges;
}

int main() {
    mt19937 rng(7);
    auto edges = randomTree(6, rng);
    for (auto [u, v] : edges) cout << u << ' ' << v << '\n';
}
```

## Key Patterns and Debugging Weapons

1. **Zero-cost `#ifdef LOCAL` debug macro.** Print diagnostics to `cerr` (which online judges ignore) only when compiled locally with `-DLOCAL`:
   ```cpp
   #ifdef LOCAL
   #define dbg(x) cerr << #x << " = " << (x) << '\n'
   #else
   #define dbg(x) ((void)0)
   #endif
   ```
2. **Invariant `assert(...)` checks.** Assert every mathematical claim inside your code (`assert(lo <= ans && ans <= hi);`). During stress testing, an assertion fires on the exact first step where your assumption breaks.
3. **Verifying multi-answer constructive problems.** When multiple outputs are valid, do not compare `fast(in) == brute(in)` literally. Write a `verify(in, out)` function checking every constraint of the problem statement, and compare only the objective value against `brute`.
4. **Two-distribution stress testing.** Run 2000 trials with **tiny values** (`val in [-2, 2]`, maximizing duplicates and zeros) *plus* 2000 trials with **wide values** (`val in [-1e9, 1e9]`, exposing 32-bit overflow!).

## Common Pitfalls and Edge-Case Traps

- **Declaring `mt19937 rng(1);` inside the test loop.** Reseeds the PRNG on every iteration, running the exact same input thousands of times and giving a false sense of security.
- **Using `rand()` on Windows MinGW.** `RAND_MAX` is only `32767` on Windows, so `rand()` never generates numbers above 32,767 and misses overflow bugs! Always use `mt19937` or `mt19937_64`.
- **Comparing floating-point answers with `==`.** Check `fabs(a - b) <= 1e-9 * max(1.0, max(fabs(a), fabs(b)))` (or compare exact integers by cross-multiplying).
- **Forgetting to reset global vectors/arrays between test cases.** Prefer local variables inside `void solve()`, or explicitly `.assign(n, 0)` every container.
- **Leaving `cerr` debug output active inside an $O(N)$ loop on submission.** Even though judges ignore `stderr`, writing $2 \times 10^5$ lines to `cerr` still burns CPU time and causes TLE! Guard it with `#ifdef LOCAL` or delete it before submitting.

## Debugging Workflow and Time-Cost Table

| Stage | Typical Effort | Primary Bugs Caught |
|---|---|---|
| Statement & constraint re-read | 1–2 min | Misread limits, 0/1-indexing, impossible-case formatting |
| Sanitizer compile (`-fsanitize=address,undefined`) | 10 sec | Out-of-bounds indexing, signed overflow, uninitialized reads |
| Hand edge cases ($n = 1$, all equal, all negative, max $a_i$) | 2 min | Empty-subarray init, unsigned `size() - 1`, `int` overflow |
| In-process stress test (5000 tiny trials) | 3–5 min | Broken greedy logic, off-by-one loops, tie-breaking flaws |
| Counterexample shrinking + paper trace | 2–4 min | Exact line violating the loop invariant |
| Max-constraint local timing (`-O2` + `chrono`) | 1 min | TLE, MLE, recursion stack overflow, constant-factor spikes |
