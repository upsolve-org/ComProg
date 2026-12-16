# Floating-Point Precision and Randomized Algorithms

Two classic competitive programming hazards are **IEEE-754 floating-point traps** (precision loss, epsilon infinite loops) and **weak determinism** (using `rand()` or unrandomized `unordered_map`, both trivially hacked on Codeforces). Mastering `long double`, fixed-iteration real binary search, `mt19937_64` seeded from `chrono`, and core randomized algorithms makes your solutions both numerically rock-solid and hack-proof.

---

## 1. IEEE-754 53-Bit Precision, `long double`, and Epsilon Traps

- **`double` (IEEE-754 binary64):** 53-bit significand (~15–17 decimal digits, $\varepsilon_{\text{mach}} \approx 2.22 \times 10^{-16}$). Integers are exact only up to $2^{53} \approx 9 \times 10^{15}$; casting a `long long` near $10^{18}$ to `double` silently drops the low 10 bits!
- **`long double` (x86-64 GCC / Linux judges):** 80-bit extended precision with a **64-bit significand** (~19 decimal digits, $\varepsilon_{\text{mach}} \approx 1.08 \times 10^{-19}$), representing EVERY 64-bit integer accurately and adding 3+ extra digits of cushion for geometry and binary search. (Note: on MSVC/ARM64 `long double` is 64-bit, so still use exact integer math whenever possible.)
- **Epsilon comparison:** Never write `a == b` on computed floats. Compare `fabsl(a - b) <= EPS` (or relative `fabsl(a - b) <= EPS * max(1.0L, max(fabsl(a), fabsl(b)))`), typically `EPS = 1e-9L` or `1e-12L`.
- **Infinite loop trap in `while (hi - lo > 1e-9)`:** When `lo, hi` are around $10^9$, the gap between adjacent `double`s is $2^{-52} \cdot 10^9 \approx 2.2 \times 10^{-7} > 10^{-9}$, so `(lo + hi) / 2` equals `lo` or `hi` and the loop hangs forever (TLE)!

---

## 2. Fixed-Iteration Binary Search on Reals

Replace `while (hi - lo > EPS)` with a fixed loop count:

```cpp
for (int iter = 0; iter < 80; iter++) {
    long double mid = (lo + hi) * 0.5L;
    if (ok(mid)) hi = mid;
    else lo = mid;
}
```

After 80 iterations, the bracket width drops by $2^{-80} \approx 8 \times 10^{-25}$ — exceeding even 80-bit `long double` precision for any starting range up to $10^{18}$, with guaranteed $O(80 \cdot T_{\text{ok}})$ runtime and zero chance of hanging. Always print answers with `cout << fixed << setprecision(10) << ans << '\n';`.

---

## 3. Why Never `rand()` — Always `mt19937_64` + `chrono`

Never use C's `rand()` or `srand(time(0))` in contests:
- On Windows (`MinGW` / MSVC), `RAND_MAX` is only **`32767`** ($2^{15} - 1$), so `rand() % 100000` can NEVER generate numbers $\ge 32768$!
- `time(0)` has 1-second resolution and is trivial to predict during hacking.

Use C++'s 64-bit Mersenne Twister seeded with high-resolution nanosecond clock time:

```cpp
mt19937_64 rng((uint64_t)chrono::steady_clock::now().time_since_epoch().count());
```

Generate uniform integers in `[l, r]` via `uniform_int_distribution<long long>(l, r)(rng)` and shuffle vectors with `shuffle(v.begin(), v.end(), rng)`.

---

## 4. Three Essential Randomized Algorithms

### A. Freivalds' Algorithm ($O(N^2)$ Matrix Multiplication Check)
Verify $A \cdot B = C \pmod P$ for $N \times N$ matrices in $O(N^2)$ instead of $O(N^3)$:
1. Pick a uniformly random vector $r \in \mathbb{F}_P^N$.
2. Compute $u = B r$, then verify $A u = C r$ (three $O(N^2)$ matrix-vector products).
3. If $AB \ne C$, any non-zero entry $(AB - C)_{i, j} \ne 0$ leaves at most 1 bad choice of $r_j$ out of $P$ possibilities, so false-positive probability per trial is at most $1 / P \approx 10^{-9}$. Repeating 3 trials pushes error below $10^{-27}$!

### B. Randomized 3-Way Quickselect (Expected $O(N)$)
Find the 0-indexed $k$-th smallest element in expected $O(N)$ time (note: C++ also provides `nth_element`, and writing 3-way randomized Quickselect shows the exact Las Vegas mechanism):
1. Pick a uniformly random pivot `pivot = a[dist(rng)]` in `[l, r]`.
2. Partition `[l, r]` into three regions `< pivot`, `== pivot`, `> pivot` (Dutch National Flag — essential so all-equal arrays run in $O(N)$ instead of $O(N^2)$!).
3. Narrow `[l, r]` to the single partition containing `k`.

### C. Randomized Hashing (SplitMix64 Anti-Hack `unordered_map` & Multiset Hash)
Standard `std::unordered_map<long long, ...>` in GCC `libstdc++` uses the identity hash (`hash(x) == x`), allowing a 10-line adversarial test of multiples of prime bucket sizes to force **$O(N^2)$ TLE**! Mixing every key with a `chrono`-seeded SplitMix64 `CustomHash` completely defeats anti-hash hacks — and summing/XORing `splitmix64(x)` values hashes sets and multisets in $O(1)$ per update with $\approx 2^{-64}$ collision probability.

---

## 5. Worked Dry Run: Freivalds' Check

Check $A \cdot B = C$ for:
$$A = \begin{pmatrix} 2 & 3 \\ 3 & 4 \end{pmatrix}, \quad B = \begin{pmatrix} 1 & 0 \\ 1 & 2 \end{pmatrix}, \quad C = \begin{pmatrix} 6 & 5 \\ 7 & 8 \end{pmatrix}$$
(True $(AB)_{0,0} = 5 \ne 6$.)
- Trial 1: $r = (1, 1)^T \implies Br = (1, 3)^T \implies A(Br) = (11, 15)^T = Cr$ (unlucky!).
- Trial 2: $r = (1, 0)^T \implies Br = (1, 1)^T \implies A(Br) = (5, 7)^T \ne (6, 7)^T = Cr$ -> **mismatch caught!**

---

## 6. Clean C++20 Implementation

Combines fixed-iteration `long double` binary search, `mt19937_64` seeded with `chrono`, Freivalds' $O(N^2)$ matrix verifier, iterative 3-way randomized Quickselect, and SplitMix64 `CustomHash` for `unordered_map`.

```cpp
#include <bits/stdc++.h>
using namespace std;

mt19937_64 rng((uint64_t)chrono::steady_clock::now().time_since_epoch().count());

struct CustomHash {
    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t FIXED_RANDOM =
            (uint64_t)chrono::steady_clock::now().time_since_epoch().count();
        return (size_t)splitmix64(x + FIXED_RANDOM);
    }
};

template <class Pred>
long double realBinarySearch(long double lo, long double hi, Pred ok, int iters = 80) {
    for (int i = 0; i < iters; i++) {
        long double mid = (lo + hi) * 0.5L;
        if (ok(mid)) hi = mid;
        else lo = mid;
    }
    return (lo + hi) * 0.5L;
}

bool freivaldsCheck(const vector<vector<long long>>& A,
                    const vector<vector<long long>>& B,
                    const vector<vector<long long>>& C,
                    long long mod = 1'000'000'007, int trials = 3) {
    int n = (int)A.size();
    uniform_int_distribution<long long> dist(0, mod - 1);
    vector<long long> r(n), br(n);
    for (int t = 0; t < trials; t++) {
        for (int i = 0; i < n; i++) r[i] = dist(rng);
        for (int i = 0; i < n; i++) {
            long long s = 0;
            for (int j = 0; j < n; j++) s = (s + B[i][j] * r[j]) % mod;
            br[i] = s;
        }
        for (int i = 0; i < n; i++) {
            long long lhs = 0, rhs = 0;
            for (int j = 0; j < n; j++) {
                lhs = (lhs + A[i][j] * br[j]) % mod;
                rhs = (rhs + C[i][j] * r[j]) % mod;
            }
            if (lhs != rhs) return false;
        }
    }
    return true;
}

long long quickselect(vector<long long> a, int k) {
    int l = 0, r = (int)a.size() - 1;
    while (l <= r) {
        int idx = (int)uniform_int_distribution<int>(l, r)(rng);
        long long pivot = a[idx];
        int lt = l, i = l, gt = r;
        while (i <= gt) {
            if (a[i] < pivot) swap(a[lt++], a[i++]);
            else if (a[i] > pivot) swap(a[i], a[gt--]);
            else i++;
        }
        if (k < lt) r = lt - 1;
        else if (k > gt) l = gt + 1;
        else return pivot;
    }
    return -1;
}

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    cout << quickselect(a, k) << '\n';
}
```

Example input:

```text
7 3
9 1 4 7 4 2 8
```

Example output:

```text
4
```

---

## 7. Common Pitfalls and Edge Cases

- **Using `rand()` or `srand(time(0))`:** `RAND_MAX == 32767` on Windows and predictable `time(0)` seeds break randomized algorithms and get hacked. Always use `mt19937_64` seeded with `chrono::steady_clock`.
- **`while (hi - lo > 1e-9)` TLE:** Fails whenever `hi` is large ($\ge 10^8$) because `1e-9` falls below 1 ULP. Always use fixed-iteration loops (80 iterations).
- **Bare `unordered_map<long long, int>` on Codeforces:** Easily blown up to $O(N^2)$ by anti-hash tests. Attach `CustomHash` (`unordered_map<long long, int, CustomHash>`) or use `std::map` / sorted `vector` when $O(\log N)$ suffices.
- **2-way partition Quickselect on duplicate arrays:** Without 3-way `< / == / >` partitioning, an array of $2 \times 10^5$ identical numbers takes $O(N^2)$!
- **Negative zero `-0.000000` in output:** After rounding near zero, add `if (fabsl(ans) < 1e-12L) ans = 0.0L;` before printing so judges comparing text never see `-0.000000`.

---

## 8. Complexity Summary

| Technique | Time Complexity | Space Complexity | Guarantee / Error Bound |
|---|---|---|---|
| Fixed-Iteration Real Binary Search ($K$ steps) | $O(K \cdot T_{\text{ok}})$ | $O(1)$ | Interval width $\le (hi - lo) \cdot 2^{-K}$ |
| Freivalds' Matrix Check ($T$ trials over $\mathbb{F}_P$) | $O(T \cdot N^2)$ | $O(N)$ | False-positive prob. $\le P^{-T}$ |
| 3-Way Randomized Quickselect | $O(N)$ expected | $O(1)$ auxiliary | Exact answer (Las Vegas) |
| SplitMix64 `CustomHash` / Multiset Hash | $O(1)$ per operation | $O(1)$ | Single collision prob. $\approx 2^{-64}$ |
