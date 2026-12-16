# Session Card: Debugging under Time Pressure

**Core rule:** Never stare at code guessing for 15 minutes — shrink the failing input to $N \le 6$, run with AddressSanitizer + UBSan (`-fsanitize=address,undefined`), and trace invariants on `cerr` behind `#ifdef LOCAL`.

## 5-Minute Triage Protocol

| Stage | Action | What It Rules Out Immediately |
|---|---|---|
| 1. Verdict check | Read verdict literally (`WA`, `TLE`, `RE`, `MLE`, `CE`) | Wrong debugging track (e.g., optimizing speed on a WA) |
| 2. Compiler flags | Recompile with `-Wall -Wextra -Wshadow -Wconversion` | Uninitialized vars, shadowed loop indices, narrowing casts |
| 3. Sanitizer build | Run `-O1 -g -fsanitize=address,undefined` on samples + stress | Out-of-bounds, signed overflow, bad shifts, null/dangling refs |
| 4. STL debug build | Run `-D_GLIBCXX_DEBUG` on samples + stress | Invalid iterators, non-strict comparators, empty `.back()`/`.top()` |
| 5. Shrink & bisect | Stress against brute force on $N \in [1, 6]$; minimize failing case | Locates exact step where state diverges from truth |
| 6. Re-read statement | Re-check 0/1-indexing, tie rules, constraints, modulo, edge $N = 1$ | Catches misread rules responsible for most multi-WA streaks |

## Copy-Ready Local Debug Macro Header

Compile locally with `-DLOCAL` so every assertion and trace disappears cleanly on the judge (and `cerr` never contaminates `cout`):

```cpp
#include <bits/stdc++.h>
using namespace std;

#ifdef LOCAL
#define DBG(x) cerr << #x << " = " << (x) << " (line " << __LINE__ << ")\n"
#define CHECK(cond) do { \
    if (!(cond)) { \
        cerr << "CHECK failed: " #cond " at line " << __LINE__ << '\n'; \
        abort(); \
    } \
} while (0)
#else
#define DBG(x) ((void)0)
#define CHECK(cond) ((void)0)
#endif

template <class T>
void dump_vec(const string& name, const vector<T>& v) {
#ifdef LOCAL
    cerr << name << " = [";
    for (int i = 0; i < (int)v.size(); i++) {
        if (i) cerr << ", ";
        cerr << v[i];
    }
    cerr << "]\n";
#else
    (void)name;
    (void)v;
#endif
}

int main() {
    int n;
    cin >> n;
    CHECK(n >= 1);
    vector<int> a(n);
    for (int& x : a) cin >> x;
    dump_vec("a", a);
    long long sum = accumulate(a.begin(), a.end(), 0LL);
    DBG(sum);
    cout << sum << '\n';
}
```

## Exact Local Verification Commands

```sh
# 1. Catch warnings, shadowing, and sanitizer UB on small cases
g++ -std=gnu++20 -O1 -g -DLOCAL -Wall -Wextra -Wshadow -fsanitize=address,undefined main.cpp -o main_san
./main_san < sample.in

# 2. Catch STL misuse (invalid iterators, unsorted binary search, non-strict sort)
g++ -std=gnu++20 -O2 -DLOCAL -D_GLIBCXX_DEBUG main.cpp -o main_dbg
./main_dbg < sample.in

# 3. Final release build & timing on max constraints
g++ -std=gnu++20 -O2 -Wall -Wextra main.cpp -o main
./main < max_case.in > /dev/null
```

## Bug vs. Fix

**1. Printing debug traces to `cout` causes instant WA on submission:**

```cpp
// BUG: leaks debug line into judge output stream
cout << "debug mid=" << mid << '\n';

// FIX: guard with #ifdef LOCAL and always write to cerr
#ifdef LOCAL
cerr << "mid=" << mid << '\n';
#endif
```

**2. Variable shadowing hides the outer value you meant to update:**

```cpp
// BUG: inner `long long ans` shadows outer `ans`, leaving outer `ans == 0`
long long ans = 0;
for (int i = 0; i < n; i++) {
    long long ans = a[i] * 2LL;  // caught immediately by -Wshadow
}

// FIX: assign to the existing variable without redeclaring its type
long long ans = 0;
for (int i = 0; i < n; i++) {
    ans = max(ans, a[i] * 2LL);
}
```

## Pre-Submission Reminders

- Always test from redirected files (`./main < in.txt`), never hand-typed terminal lines that mix stdin/stdout visually.
- On Compile Error (`CE`), read **only the first error line**; later errors are usually cascades from that single typo.
- Remove or `#ifdef LOCAL`-wrap heavy `cerr` dumps inside $10^5$ loops; even ignored `cerr` writes cost wall-clock time and can cause TLE.
