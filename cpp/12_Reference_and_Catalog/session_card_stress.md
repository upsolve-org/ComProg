# Session Card: Local Stress Testing

**Core rule:** When you get WA and cannot spot the bug in 3 minutes, stop guessing — build a 3-file stress loop (`gen.cpp` + `brute.cpp` + `main.cpp`) over tiny random instances ($N \le 8$) to find a counterexample in seconds.

## Stress-Test Architecture

| Component | Role | Rules That Make It Effective |
|---|---|---|
| `gen.cpp` | Random small instance generator | Takes seed from `argv[1]` so every failure is 100% reproducible; mix small $N \in [1, 8]$, ties, negatives, edge shapes |
| `brute.cpp` | Obviously correct reference | Uses a **completely different**, simpler algorithm ($O(N^3)$, $O(2^N)$, or $O(N!)$) — never copy logic from `main.cpp` |
| `main.cpp` | Candidate contest solution | Compiled with `-O1 -g -fsanitize=address,undefined` during stress to catch UB simultaneously |
| `check.cpp` | Custom verifier (optional) | Required when the problem allows "print any valid answer" (verify validity + optimality instead of exact `cmp`) |

## Copy-Ready Plain C++20 Seeded Generator (`gen.cpp`)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main(int argc, char* argv[]) {
    uint64_t seed = (argc > 1)
        ? stoull(argv[1])
        : (uint64_t)chrono::steady_clock::now().time_since_epoch().count();
    mt19937_64 rng(seed);
    auto rand_int = [&](long long l, long long r) {
        return uniform_int_distribution<long long>(l, r)(rng);
    };

    // Generate small arrays with frequent duplicates, negatives, and edge n = 1
    int n = (int)rand_int(1, 8);
    cout << n << '\n';
    for (int i = 0; i < n; i++) {
        cout << rand_int(-5, 5) << " \n"[i + 1 == n];
    }

    // Random tree generator pattern (uncomment for tree problems):
    // for (int v = 2; v <= n; v++) {
    //     cout << rand_int(1, v - 1) << ' ' << v << '\n';
    // }
}
```

## Copy-Ready Stress Loops (Bash & PowerShell)

```sh
# Linux / macOS / Git Bash
g++ -std=gnu++20 -O1 -g -fsanitize=address,undefined main.cpp -o main
g++ -std=gnu++20 -O2 brute.cpp -o brute
g++ -std=gnu++20 -O2 gen.cpp -o gen

for i in $(seq 1 2000); do
    ./gen "$i" > in.txt
    ./main < in.txt > out_main.txt || { echo "RE on seed $i"; break; }
    ./brute < in.txt > out_brute.txt
    diff -u out_brute.txt out_main.txt || { echo "WA on seed $i"; break; }
done
```

```powershell
# Windows PowerShell
g++ -std=gnu++20 -O2 -Wall -Wextra main.cpp -o main.exe
g++ -std=gnu++20 -O2 brute.cpp -o brute.exe
g++ -std=gnu++20 -O2 gen.cpp -o gen.exe

for ($i = 1; $i -le 2000; $i++) {
    .\gen.exe $i | Set-Content -Encoding ascii in.txt
    Get-Content in.txt -Raw | .\main.exe | Set-Content -Encoding ascii out_main.txt
    if ($LASTEXITCODE -ne 0) { Write-Host "RE on seed $i"; break }
    Get-Content in.txt -Raw | .\brute.exe | Set-Content -Encoding ascii out_brute.txt
    if (Compare-Object @(Get-Content out_brute.txt) @(Get-Content out_main.txt)) {
        Write-Host "WA on seed $i"; break
    }
}
```

## Bug vs. Fix

**1. Generating values in $[-10^9, 10^9]$ hides tie-breaking and duplicate-value bugs:**

```cpp
// BUG: all elements are almost surely distinct -> never triggers duplicate or tie logic
long long x = rand_int(-1'000'000'000, 1'000'000'000);

// FIX: use a tiny alphabet [-3, 3] or [1, 3] for small-N stress; run a separate max-value test for overflow
long long x = rand_int(-3, 3);
```

**2. Seeding with `time(0)` generates the exact same test case for thousands of iterations in one second:**

```cpp
// BUG: time(0) only increments once per second -> 500 identical tests!
srand((unsigned)time(0));

// FIX: pass the loop counter `i` as argv[1] into mt19937_64 (deterministic & distinct every iteration)
mt19937_64 rng(stoull(argv[1]));
```

**3. Stress-testing `main.cpp` against a copy-pasted "slow version" shares the same misread assumption:**

```cpp
// BUG: both main.cpp and brute.cpp forget that the subarray must be non-empty -> stress passes, judge says WA
// FIX: write brute.cpp straight from the mathematical definition in the problem statement
```

## Pre-Submission Reminders

- Once a counterexample hits, lower $N$ in `gen.cpp` (e.g., $N \in [1, 4]$) to obtain the **smallest** failing input before tracing by hand.
- For graph problems, explicitly add generator modes for **disconnected graphs, chains, stars, self-loops/multi-edges** (if allowed), and **complete graphs**.
- Always run one dedicated **max-constraint stress test** ($N = N_{\max}, a_i = A_{\max}$) to check TLE, MLE, and 64-bit overflow separately from small-case logic stress.
