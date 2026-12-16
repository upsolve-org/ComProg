# Session Card: Output

**Core rule:** Always terminate lines with `'\n'` (never `endl` outside interactive problems), set `fixed << setprecision(k)` once for floating-point answers, and match the statement's exact separators, casing, and empty-answer format.

## Quick Lookup Table

| Output Requirement | Plain C++20 Idiom | Critical Pitfall |
|---|---|---|
| Fast newline | `cout << ans << '\n';` | `endl` forces an OS `flush` every call (TLE on $10^5$ lines) |
| Space-separated array | `for (int i = 0; i < n; i++) cout << a[i] << " \n"[i + 1 == n];` | Handles `n == 1` cleanly; guard `if (n == 0) cout << '\n';` |
| Fixed decimal precision | `cout << fixed << setprecision(10) << val << '\n';` | Without `fixed`, `setprecision(10)` prints scientific notation |
| High-volume output buffer | Build into `string out; out.reserve(n * 8);` then `cout << out;` | Cuts stream formatting overhead on $10^6$+ tokens |
| Interactive query | `cout << "? " << l << ' ' << r << '\n' << flush;` | Forgetting `flush` causes `IDL` (Idleness Limit Exceeded) |
| Signed zero prevention | `if (fabs(x) < 1e-12) x = 0.0;` | Prevents printing `-0.0000000000` on strict string checkers |
| Yes/No / sentinel | `cout << (ok ? "YES\n" : "NO\n");` | Check exact case (`YES` vs `Yes`) and empty-set sentinel (`-1` vs `0`) |

## Copy-Ready Plain C++20 Patterns

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    // 1. Single-buffer formatting for large integer output
    int n = 5;
    string out;
    out.reserve((size_t)n * 12);
    for (int i = 1; i <= n; i++) {
        out += to_string(i * i);
        out += (i == n ? '\n' : ' ');
    }
    cout << out;

    // 2. Exact fixed floating-point formatting without negative zero
    double ans = -1e-15;
    if (fabs(ans) < 1e-12) ans = 0.0;
    cout << fixed << setprecision(9) << ans << '\n';

    // 3. Printing a 1-indexed list of chosen indices (possibly empty)
    vector<int> chosen{2, 4};
    cout << chosen.size() << '\n';
    for (int i = 0; i < (int)chosen.size(); i++) {
        cout << chosen[i] << " \n"[i + 1 == (int)chosen.size()];
    }
    if (chosen.empty()) cout << '\n';
}
```

## Bug vs. Fix

**1. Using `endl` inside a $2 \times 10^5$-line loop triggers TLE:**

```cpp
// BUG: flushes stdout 200,000 times -> > 1.5 seconds wasted on syscalls
for (int i = 0; i < q; i++) {
    cout << ans[i] << endl;
}

// FIX: write '\n' (or assemble into a reserved string buffer)
for (int i = 0; i < q; i++) {
    cout << ans[i] << '\n';
}
```

**2. Printing `double` with default `cout` prints only 6 significant digits (WA on $10^{-6}$ tolerance):**

```cpp
// BUG: prints 1.23457e+08 or 0.333333 -> fails 1e-9 absolute/relative checker
double x = 1.0 / 3.0;
cout << x << '\n';

// FIX: enable fixed mode with at least 9-12 digits of precision
cout << fixed << setprecision(10) << x << '\n';
```

**3. Printing a `char` vs `uint8_t` value outputs an ASCII symbol instead of a number:**

```cpp
// BUG: uint8_t is an alias for unsigned char -> prints non-printable ASCII byte '\x05'!
uint8_t cnt = 5;
cout << cnt << '\n';

// FIX: promote to int before streaming
cout << (int)cnt << '\n';
```

## Pre-Submission Reminders

- Verify whether output indices are **0-based** or **1-based** — this is one of the top silent WA causes on constructive problems.
- When a statement says "if multiple valid answers exist, print any", the **format** (count line, ordering, separators) is still strictly checked.
- Never print prompts (`"Enter n: "`) or trailing debug text; online judges compare stdout token-by-token or byte-by-byte.
