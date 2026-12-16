# Session Card: Test Cases

**Core rule:** Never submit after passing only the sample cases — design one targeted edge test per known failure mode (boundary size, extreme values, sign/ties, degenerate topology, and multi-test reset) and keep them in an automated harness.

## Targeted Edge-Case Design Matrix

| Category | Concrete Test Cases to Craft | Bugs This Immediately Exposes |
|---|---|---|
| Minimal size | $N = 1$, $N = 2$, $M = 0$ edges, empty query result | Out-of-bounds `a[1]`, empty container `.back()`, missing base case |
| Value extremes | All $a_i = A_{\max}$ ($10^9$), all $a_i = -10^9$, $a_i = 0$ | 32-bit `int` overflow, sentinel `INF` too small, division by zero |
| Ties & uniformity | All elements equal, already sorted, reverse sorted | Non-strict `<`/`<=` bugs, quicksort/binary-search off-by-one |
| Sign transitions | All negative, single positive among negatives, alternating signs | Initializing best answer to `0` instead of `-INF` or `a[0]` |
| Graph/tree shapes | Line graph (depth $N$), star graph (deg $N-1$), disconnected, $V=1$ | Stack overflow, $O(\text{deg}^2)$ loops, missing unvisited components |
| Multi-test isolation | $T = 3$: large test -> tiny test ($N=1$) -> large test | Stale arrays, uncleared `visited[]`, early `return` skipping unread input |

## Copy-Ready Plain C++20 Self-Testing Harness

Put your core solver in a pure function `solve_one(istream& in, ostream& out)` so you can run a battery of targeted regression cases in one compile:

```cpp
#include <bits/stdc++.h>
using namespace std;

void solve_one(istream& in, ostream& out) {
    int n;
    in >> n;
    vector<long long> a(n);
    for (auto& x : a) in >> x;

    // Kadane's algorithm: maximum non-empty subarray sum
    long long best = a[0], cur = a[0];
    for (int i = 1; i < n; i++) {
        cur = max(a[i], cur + a[i]);
        best = max(best, cur);
    }
    out << best << '\n';
}

#ifdef RUN_TESTS
int main() {
    struct Case { string name, input, expected; };
    vector<Case> cases = {
        {"all_negative",    "5\n-1 -2 -3 -4 -5\n", "-1\n"},
        {"single_negative", "1\n-8\n",             "-8\n"},
        {"bridge_negative", "3\n2 -1 2\n",         "3\n"},
        {"int32_overflow",  "4\n1000000000 1000000000 1000000000 1000000000\n", "4000000000\n"},
        {"all_zeros",       "3\n0 0 0\n",          "0\n"},
    };
    int failures = 0;
    for (const auto& tc : cases) {
        istringstream in(tc.input);
        ostringstream out;
        solve_one(in, out);
        if (out.str() != tc.expected) {
            cerr << "FAIL [" << tc.name << "]: expected [" << tc.expected
                 << "] got [" << out.str() << "]\n";
            failures++;
        }
    }
    cout << (failures == 0 ? "ALL PASSED\n" : to_string(failures) + " FAILED\n");
    return failures;
}
#else
int main() {
    solve_one(cin, cout);
}
#endif
```

Compile tests with `g++ -std=gnu++20 -O1 -g -DRUN_TESTS -fsanitize=address,undefined main.cpp -o test_bin && ./test_bin`, and submit the exact same file without `-DRUN_TESTS`.

## Bug vs. Fix

**1. Testing only with `system("./main < in.txt")` fails across OS shells and hides whitespace mismatches:**

```cpp
// BUG: depends on POSIX shell redirection and getline() drops trailing newline differences
system("./main < in.txt > out.txt");
string actual;
getline(ifstream("out.txt"), actual);

// FIX: pass istringstream / ostringstream directly into solve_one(in, out) (instant, portable, exact)
istringstream in(tc.input);
ostringstream out;
solve_one(in, out);
```

**2. Adding five similar random cases while missing the single adversarial edge case:**

```cpp
// BUG: five positive arrays never reveal `long long best = 0;` failing on all-negative input
// FIX: one crisp test per failure mode (all_negative, n=1, overflow, ties, multi-test)
```

## Pre-Submission Reminders

- Verify multi-test isolation explicitly by concatenating a large case followed by an $N = 1$ case in a single run.
- Always include at least one case that tests the **maximum answer value** (e.g. $N \cdot A_{\max} \approx 2 \times 10^{14}$) to catch 32-bit truncation.
- Print the test name, input, expected output, and actual output on failure so bugs are reproducible in one glance.
