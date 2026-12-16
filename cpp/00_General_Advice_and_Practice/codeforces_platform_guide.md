# Codeforces Platform, Scoring, and Hacking Defense (C++20)

## Intuition and Recognition

Knowing algorithms alone is not enough to maximize your Codeforces rating: platform scoring formulas, pretest vs. system-test pipelines, and directed C++ hacking attacks routinely decide hundreds of rank positions. On Codeforces, C++20 submissions are the #1 target of room and open-phase hackers because specific C++ idioms—unhardened `unordered_map`, 32-bit overflow, deep recursion, and quadratic edge cases—can be broken with deterministic counter-tests in seconds.

Mastering the platform mechanics and defensive coding habits below ensures that once your logic is right, your submission survives both hacking and full system tests.

## Contest Formats and Mathematical Scoring Models

### Divisions and Contest Structures

| Contest Type | Rated Range | Typical Rating Span | Scoring Rule | Hacking Policy |
|---|---|---|---|---|
| **Div. 4** | $< 1400$ | 800 – 1600 | ICPC-style | 12-hour open hacking after round |
| **Div. 3** | $< 1600$ | 800 – 2000 | ICPC-style | 12-hour open hacking after round |
| **Educational (Div. 2)** | $< 2100$ | 800 – 2600 | ICPC-style | 12-hour open hacking after round |
| **Div. 2** | $< 2100$ | 800 – 2800 | Codeforces dynamic scoring | Live room hacking (after locking) |
| **Div. 1** | $\ge 1900$ | 1500 – 3500 | Codeforces dynamic scoring | Live room hacking (after locking) |
| **Global / Div. 1+2** | All rated | 800 – 3500 | Codeforces dynamic scoring | Live room hacking (after locking) |

### Scoring Equations

**1. Standard Codeforces Dynamic Scoring (Div. 1, Div. 2, Global).**
For a problem with base score $M$ (e.g., $500, 1000, 1500, 2000, 2500$), accepted at minute $t$ with $w$ prior rejected submissions (excluding Compilation Error and errors on Test 1), the score in a standard 2-hour round is:
$$\text{Score}(P) = \max\!\left(0.3 M,\; M \cdot \left(1 - \frac{t}{250}\right) - 50 w\right)$$
A successful hack adds **+100 points**; an unsuccessful hack deducts **-50 points**. Notice that a single careless wrong submission costs 50 points—equal to 12.5 minutes of decay on a 1000-point problem or 25 minutes on a 500-point problem!

**2. ICPC-Style Scoring (Div. 3, Div. 4, Educational).**
Contestants are ranked primarily by **number of solved problems**, with ties broken by minimum **penalty time**:
$$\text{Penalty} = \sum_{P \text{ solved}} \bigl(t_P + 10 \cdot w_P\bigr)$$
Wrong submissions on problems you never solve add zero penalty, so attempting a late problem near the end of an ICPC-style round carries no downside.

## Step-by-Step Worked Dry Run: Pretests, Hacks, and System Tests

Trace what happens to a C++ submission on Problem C ($M = 1500$) in a Div. 2 round:

| Stage | What the Judge Runs | Possible Outcomes | Strategic Lesson |
|---|---|---|---|
| 1. Submit at $t = 40$ | Runs **Pretests** (e.g., 8 small/medium tests) | `Pretests passed` (provisional $1500(1 - 40/250) = 1260$ pts) | Pretests do **not** cover max-constraint anti-hash or corner cases! |
| 2. Locking (optional) | Locks your code; unlocks viewing other room members' passing solutions | Cannot resubmit C again; can hack others (+100 / -50) | Never lock if you have any doubt about overflow or $O(N^2)$ edge cases |
| 3. Hacking phase | Roommates (or everyone in 12h open hacking) inspect your code for flaws | If hacked: problem C drops to **0 pts** (unless unlocked in Div. 2, allowing resubmit with -50 penalty) | Harden `unordered_map`, check `long long`, avoid $O(T \cdot N_{\max})$ resets |
| 4. System tests | Runs full 60–150 hidden tests + all accepted hacks worldwide | `Accepted` (final points) or `Wrong answer / TLE on test k` (**0 pts**) | Treat `Pretests passed` as "not obviously broken", never as "done" |

## The Five Primary C++ Hack Vectors and Defenses

Hackers scan C++ submissions systematically for five patterns:

1. **Hash flooding `unordered_map` / `unordered_set`.** Default `std::hash<int>` is the identity function; inserting multiples of GCC's prime bucket size causes $\Theta(N^2)$ TLE.
   - *Defense:* Attach a runtime-seeded `SplitMix64` hasher, or replace with sorted `vector` / `std::map`.
2. **32-bit `int` overflow on maximum constraints.** A hacker sends $N = 2 \times 10^5$ copies of $a_i = 10^9$ to trigger signed overflow (UB -> WA).
   - *Defense:* Use `long long` for every sum, prefix sum, distance, and `1LL * a * b` product.
3. **$O(T \cdot N_{\max})$ global array clearing.** With $T = 10^5$ and $\sum N \le 2 \times 10^5$, writing `memset(cnt, 0, sizeof(cnt))` inside the test-case loop runs $2 \times 10^{10}$ byte writes (TLE).
   - *Defense:* Allocate `vector<int> cnt(n + 1, 0);` per test case or clear only indices `0..n`.
4. **Stack overflow or quadratic graph inputs.** A hacker constructs a path graph `1-2-3-...-200000` to blow recursive DFS stack limits (especially on Windows/older judges) or a star graph to break degree-squared heuristics.
   - *Defense:* Prefer iterative BFS/DFS when depth can reach $2 \times 10^5$, and analyze worst-case degree distribution.
5. **`std::lower_bound(s.begin(), s.end(), x)` on `std::set` or `std::multiset`.** Compiles cleanly, passes small pretests, and TLEs on $N = 2 \times 10^5$.
   - *Defense:* Always call member `s.lower_bound(x)`.

## Clean Reference Implementations

### 1. Hack-Proof Frequency Counting Pattern (`SplitMix64`)

Counting equal pairs $(i < j, a_i = a_j)$ safely against anti-hash hacks and 32-bit overflow:

```cpp
#include <bits/stdc++.h>
using namespace std;

struct SplitMix64 {
    static uint64_t mix(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t seed =
            chrono::steady_clock::now().time_since_epoch().count();
        return (size_t)mix(x + seed);
    }
};

int main() {
    int n;
    cin >> n;
    unordered_map<long long, long long, SplitMix64> seen;
    seen.reserve(n);
    long long pairs = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pairs += seen[x];
        seen[x]++;
    }
    cout << pairs << '\n';
}
```

### 2. Zero-Hash Offline Alternative (Sort + Run-Length Count)

Whenever you do not need online lookups, sorting a `vector` eliminates hash tables completely, uses less memory, and cannot be hacked:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    sort(a.begin(), a.end());

    long long pairs = 0;
    for (int i = 0; i < n; ) {
        int j = i;
        while (j < n && a[j] == a[i]) j++;
        long long cnt = j - i;
        pairs += cnt * (cnt - 1) / 2;
        i = j;
    }
    cout << pairs << '\n';
}
```

### 3. Safe Multi-Testcase Isolation Skeleton

Encapsulating each test case in `solve()` guarantees no stale global state leaks from test case $k$ into test case $k + 1$, and guarantees $O(\sum N)$ work:

```cpp
#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    long long ans = accumulate(a.begin(), a.end(), 0LL);
    cout << ans << '\n';
}

int main() {
    int t;
    cin >> t;
    while (t--) solve();
}
```

## Key Patterns for Live Rounds

- **Read the scoreboard before picking your next problem.** If Problem D has 800 solves and Problem C has 350 solves, jump straight to D—intended difficulty order is not always accurate.
- **Test locally with sanitizers before submitting:**
  ```sh
  g++ -std=gnu++20 -O1 -g -Wall -Wextra -fsanitize=address,undefined main.cpp -o main
  ./main < sample.in
  ```
- **Always inspect the exact failing hack after an open-hacking round.** On the Codeforces status page, click any hacked submission to view the exact counter-test and the generator that broke it; every hack you analyze permanently hardens your future code.

## Common Platform Pitfalls and Verdict Triage

| Verdict | Exact Meaning | First Places to Check in C++20 |
|---|---|---|
| **CE** (Compilation Error) | Compiler rejected the source | Read only the **first** error line; check C++20 standard selection (GNU G++20) |
| **WA** (Wrong Answer) | Output disagreed on test $k$ | Re-read constraints/output format; check `int` overflow, $n = 1$, all negatives, uninitialized vars |
| **TLE** (Time Limit Exceeded) | Exceeded time limit | Check asymptotic bound, `endl` in loops, unhardened `unordered_map`, $O(T \cdot N_{\max})$ clearing, `std::lower_bound` on `set` |
| **RE** (Runtime Error) | Crash / non-zero exit | Out-of-bounds vector access, `v.size() - 1` underflow, division/modulo by 0, stack overflow |
| **MLE** (Memory Limit Exceeded) | Exceeded RAM cap (typically 256 MB) | Oversized 2D `vector` ($10^4 \times 10^4$ `long long` = 800 MB!), leaking memory across test cases |
| **ILE** (Idleness Limit Exceeded) | Program waited for input without flushing | Interactive problem forgot `cout << flush;` (or `endl`) after printing a query |

## Rating Tiers and C++20 Progression Milestones

| Codeforces Title | Rating Range | Core Mastery to Break Through |
|---|---|---|
| **Newbie** | $< 1200$ | Clean I/O, arrays, strings, avoiding UB and `int` overflow |
| **Pupil** | $1200 - 1399$ | `sort`, prefix sums, difference arrays, greedy, two pointers, binary search |
| **Specialist** | $1400 - 1599$ | Binary search on answer, BFS/DFS, basic DP, GCD/sieve, `set`/`map` idioms |
| **Expert** | $1600 - 1899$ | Trees, shortest paths, DSU, bitmask/interval DP, constructive proofs, combinatorics |
| **Candidate Master** | $1900 - 2099$ | Segment trees, Fenwick trees, LCA, SCC/bridges, hashing/KMP, stress-testing mastery |
| **Master+** | $\ge 2100$ | Lazy/persistent segment trees, DP optimizations, flow, HLD/centroid, fast proofs |
