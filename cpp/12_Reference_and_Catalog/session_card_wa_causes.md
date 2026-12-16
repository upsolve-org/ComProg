# Session Card: Common WA Causes

**Core rule:** Nine out of ten Wrong Answers come from the same eight mechanical bugs — audit this checklist top-to-bottom before rewriting your algorithm.

## Symptom-to-Cause Lookup Table

| WA / Failure Symptom | Most Probable Cause | Exact C++20 Fix |
|---|---|---|
| WA on test 1 or 2 | Misread format, 0- vs 1-indexing, or missing $N = 1$ base case | Re-read Output section word-by-word; dry-run $N = 1$ |
| WA on negative inputs | Answer initialized to `0`, or `%` produced a negative remainder | Init to `a[0]` / `-INF`; use `((x % M) + M) % M` |
| WA on large test (test 10+) | 32-bit `int` overflow in product, sum, or `accumulate(..., 0)` | Promote to `long long` (`1LL * a * b`, `0LL`) and safe `INF = 4e18` |
| WA on multi-test input | Global state not cleared, OR early `return` skipped unread input | Rebuild local containers inside `solve()`; read ALL input first |
| WA only on equal/tied inputs | Non-strict comparator (`<=`), or unstable tie-breaking order | Strictly `<`, add deterministic secondary tie-breaker key |
| WA on floating-point output | Default 6-digit `cout`, or `double` precision loss above $2^{53}$ | Use `fixed << setprecision(10)` or switch to exact integer math |
| WA on "print any" task | Valid values but wrong ordering, count, or separator | Re-check every constraint on the output object, not just optimality |
| Works locally, WA on judge | Uninitialized local variable or out-of-bounds memory read (UB) | Run `-O1 -g -fsanitize=address,undefined` and `-Wall -Wextra` |

## Copy-Ready Multi-Test Safe Template (`solve()` Isolation)

```cpp
#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n;
    long long target;
    cin >> n >> target;

    // 1. Read ALL input for this test case BEFORE any early return
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    if (n == 1) {
        cout << (a[0] == target ? "YES\n" : "NO\n");
        return;  // safe: entire test case was already consumed
    }

    // 2. Fresh local state + 64-bit arithmetic + exact sentinel
    long long best = numeric_limits<long long>::min();
    for (int i = 0; i < n; i++) {
        best = max(best, a[i]);
    }
    long long sum = accumulate(a.begin(), a.end(), 0LL);
    cout << (best >= target || sum >= target ? "YES\n" : "NO\n");
}

int main() {
    int tests = 1;
    cin >> tests;
    while (tests--) solve();
}
```

## Bug vs. Fix

**1. Returning early before reading the rest of a test case corrupts every subsequent test case:**

```cpp
// BUG: returns mid-loop when x == 0; remaining tokens leak into the NEXT test case!
void solve() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if (x == 0) { cout << "YES\n"; return; }
    }
    cout << "NO\n";
}

// FIX: read the entire array first (or set a flag and finish the input loop)
void solve() {
    int n;
    cin >> n;
    bool has_zero = false;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if (x == 0) has_zero = true;
    }
    cout << (has_zero ? "YES\n" : "NO\n");
}
```

**2. Negative modulo in C++ stays negative (`-1 % 5 == -1`, crashing `cnt[r]`):**

```cpp
// BUG: negative remainder indexes out of bounds or misses bucket 4
int r = (a[i] - b[i]) % mod;

// FIX: normalize into [0, mod - 1]
long long r = ((a[i] - b[i]) % mod + mod) % mod;
```

**3. Binary search off-by-one or integer midpoint overflow:**

```cpp
// BUG: lo + hi overflows int when lo, hi ~ 1.5e9; wrong update causes infinite loop
int mid = (lo + hi) / 2;

// FIX: overflow-proof midpoint with explicit half-open or closed invariant
long long mid = lo + (hi - lo) / 2;
```

## Pre-Submission Reminders

- If a single fix fails twice in a row, **stop patching** — re-read the problem statement from line 1 and build a 20-line brute-force stress test.
- Check every constant (`MOD = 1'000'000'007` vs `998'244'353`, `INF = 4e18` vs `1e9`).
- Confirm `long long` on loop bounds too: `for (int i = 1; i * i <= n; i++)` overflows `int` when $n > 2 \times 10^9$; write `1LL * i * i <= n`.
