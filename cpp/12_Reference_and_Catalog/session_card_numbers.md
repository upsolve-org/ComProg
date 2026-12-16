# Session Card: Numbers

**Core rule:** Signed integer overflow in C++20 is **undefined behavior** (not wraparound). Use `long long` for every sum, difference, and product that can exceed $2 \times 10^9$, `__int128` for 64-bit products modulo $M > 2 \times 10^9$, and integer arithmetic wherever exactness matters.

## Exact Numeric Bounds and Primitives

| Type / Operation | Exact Range / Formula | Contest Threshold |
|---|---|---|
| `int` (`int32_t`) | $[-2^{31},\; 2^{31}-1] \approx [-2.14 \times 10^9,\; 2.14 \times 10^9]$ | Safe for indices, small counts; overflows on $10^5 \times 10^5$ |
| `long long` (`int64_t`) | $[-2^{63},\; 2^{63}-1] \approx [-9.22 \times 10^{18},\; 9.22 \times 10^{18}]$ | Default for sums, coordinates, DP values, products $\le 3 \times 10^9$ |
| `uint64_t` | $[0,\; 2^{64}-1] \approx 1.84 \times 10^{19}$ | Required for `<bit>` ops and rolling-hash bitmasks |
| `__int128` | $[-2^{127},\; 2^{127}-1] \approx \pm 1.7 \times 10^{38}$ | Intermediate 64-bit modular multiply & cross-multiplication |
| `double` / `long double` | 53-bit ($\approx 15$ digits) / 64–113-bit significand | `double` loses integer precision above $2^{53} \approx 9 \times 10^{15}$ |
| Safe `INF` sentinel | `const long long INF = 4'000'000'000'000'000'000LL;` ($4 \times 10^{18}$) | `INF + INF` still fits inside `long long` without UB |
| Positive modulo | `((a % mod) + mod) % mod` | C++ `%` keeps the sign of the dividend (`-3 % 5 == -3`) |
| Exact integer floor/ceil div | `floor_div` / `ceil_div` (below) | C++ `/` truncates toward zero (`-3 / 2 == -1`, not `-2`) |

## Copy-Ready Plain C++20 Numeric Toolkit

```cpp
#include <bits/stdc++.h>
using namespace std;

long long mod_pow(long long base, long long exp, long long mod) {
    long long res = 1 % mod;
    base %= mod;
    if (base < 0) base += mod;
    while (exp > 0) {
        if (exp & 1) res = (long long)((__int128)res * base % mod);
        base = (long long)((__int128)base * base % mod);
        exp >>= 1;
    }
    return res;
}

// Exact floor and ceiling division for all signed a and positive b > 0
long long floor_div(long long a, long long b) {
    return a / b - ((a ^ b) < 0 && a % b != 0);
}
long long ceil_div(long long a, long long b) {
    return a / b + ((a ^ b) > 0 && a % b != 0);
}

// Exact floor(sqrt(n)) for n in [0, 9e18] without double precision loss
long long isqrt(long long n) {
    long long r = (long long)sqrtl((long double)n);
    while ((r + 1) <= n / (r + 1)) r++;
    while (r > 0 && r > n / r) r--;
    return r;
}

int main() {
    constexpr long long MOD = 1'000'000'007LL;
    long long inv3 = mod_pow(3, MOD - 2, MOD);  // Fermat inverse (prime MOD)
    cout << (3LL * inv3) % MOD << ' ' << floor_div(-7, 2) << ' '
         << ceil_div(7, 2) << ' ' << isqrt(1'000'000'000'000'000'000LL) << '\n';
}
```

## Bug vs. Fix

**1. Multiplying two `int`s overflows BEFORE assignment to `long long`:**

```cpp
// BUG: a * b is evaluated in 32-bit int -> UB when a = b = 100000
int a = 100000, b = 100000;
long long prod = a * b;

// FIX: promote left operand to long long before multiplying
long long prod = 1LL * a * b;
```

**2. `1 << k` shifts a 32-bit `int` (UB for $k \ge 31$) and `LLONG_MAX + w` overflows Dijkstra:**

```cpp
// BUG: 1 << 40 is UB; LLONG_MAX + w overflows to negative in edge relaxation
long long bit = 1 << k;
if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;  // UB if dist[u] == LLONG_MAX

// FIX: use 1ULL << k (with k < 64) and safe INF = 4e18 (or skip dist[u] == INF)
uint64_t bit = (k < 64) ? (1ULL << k) : 0ULL;
if (dist[u] < INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
```

**3. `sqrt((double)n)` is off by 1 near $n \approx 10^{18}$:**

```cpp
// BUG: double has only 53 bits of precision; (double)(10^18 - 1) rounds to 10^18
long long r = (long long)sqrt(999'999'999'999'999'999LL);  // returns 10^9 (wrong!)

// FIX: correct with integer while-loop adjustment (isqrt above)
long long r = isqrt(999'999'999'999'999'999LL);  // returns 999999999
```

## Pre-Submission Reminders

- Guard `INT_MIN / -1` and `LLONG_MIN / -1` (both trigger hardware SIGFPE / UB).
- For overflow-safe bounded multiplication `a * b > limit` ($a, b > 0$), check `a > limit / b` (or cast to `__int128`).
- Avoid `pow(base, exp)` on integers — it returns `double` and loses precision; always write integer binary exponentiation.
