# Primes, Sieves, and Deterministic Miller-Rabin

Selecting the right prime algorithm in C++20 depends on the magnitude of $N$:
- **$N \le 10^7$ (list all primes / answer $10^6$ factorization queries):** Sieve of Eratosthenes ($O(N \log \log N)$) or Linear Sieve with Smallest Prime Factor (SPF, $O(N)$ build + $O(\log N)$ factorization).
- **$L, R \le 10^{12}$ with $R - L \le 10^6$:** Segmented Sieve.
- **$N < 2^{64}$ (primality testing of huge 64-bit numbers):** Deterministic Miller-Rabin using `__int128` modular multiplication.

---

## 1. Sieve of Eratosthenes ($O(N \log \log N)$)

Mark all numbers $2 \dots N$ initially prime (`vector<uint8_t> isPrime(n + 1, 1)` — faster than `vector<bool>` bit-packing). For each prime $p$ with `1LL * p * p <= n`, cross out multiples starting from **$p^2$**:

$$p^2,\ p^2 + p,\ p^2 + 2p,\ \dots \le N$$

**Why start at $p^2$?** Any composite $k \cdot p$ with $2 \le k < p$ has a prime factor $\le k < p$ and was already marked by an earlier prime.
**Complexity:** $\sum_{p \le \sqrt{N}} N / p = O(N \log \log N)$. In C++20, sieving $N = 10^7$ finishes in ~40 ms.

---

## 2. Linear Sieve and Smallest Prime Factor (SPF)

The **Linear Sieve (Euler's Sieve)** visits every composite number **exactly once**, recording its smallest prime factor `spf[x]` in strict **$O(N)$** time:

For $i = 2 \dots N$:
1. If `spf[i] == 0`: `spf[i] = i`, push `i` to `primes`.
2. For each `p` in `primes`:
   - If `p > spf[i]` or `1LL * i * p > n`, **break**.
   - Set `spf[i * p] = p`.

**Proof each composite is hit once:** Write composite $m = p \cdot i$ where $p = \text{spf}(m)$. Then $p \le \text{spf}(i)$, so `m` is marked when the outer loop reaches `i` and inner loop reaches `p`. For any larger prime divisor $q > p$ with $m = q \cdot j$, we have $\text{spf}(j) = p < q$, so the `p > spf[j]` break stops before `q` ever marks `m`!

**$O(\log N)$ Factorization:** Repeatedly read `p = spf[x]` and divide out all powers of `p` while `x > 1`. Every division shrinks `x` by at least half, so any $x \le 10^7$ factors in at most 23 steps.

---

## 3. Segmented Sieve for $[L, R]$ up to $10^{12}$

Every composite in $[L, R]$ has a prime divisor $\le \lfloor \sqrt{R} \rfloor \le 10^6$:
1. Run Eratosthenes up to $S = \lfloor \sqrt{R} \rfloor$ to collect `basePrimes`.
2. Allocate `vector<uint8_t> seg(R - L + 1, 1)`.
3. For each `p` in `basePrimes`:
   - Compute `long long start = max(1LL * p * p, ((L + p - 1) / p) * p);`
   - Mark `seg[m - L] = 0` for `m = start; m <= R; m += p`.
4. If `L == 1`, explicitly set `seg[0] = 0`.

Runs in $O(\sqrt{R} \log \log R + (R - L) \log \log R)$ time and $O(\sqrt{R} + R - L)$ memory.

---

## 4. Deterministic 64-Bit Miller-Rabin

Write $n - 1 = d \cdot 2^s$ with $d$ odd (`int s = countr_zero(n - 1); uint64_t d = (n - 1) >> s;`).
If $n$ is an odd prime and $n \nmid a$, then either $a^d \equiv 1 \pmod n$ or $a^{d \cdot 2^r} \equiv n - 1 \pmod n$ for some $0 \le r < s$. If neither holds, $a$ is a **composite witness**.

**Deterministic 64-bit witness set (Sinclair 2011):** Testing just the 7 bases
$$\{2,\ 325,\ 9375,\ 28178,\ 450775,\ 9780504,\ 1795265022\}$$
is **100% deterministic (zero false positives)** for EVERY unsigned 64-bit integer $n < 2^{64}$!
In C++20 on 64-bit systems (GNU `g++`), use `(__int128)a * b % mod` so squaring values up to $2^{64} - 1$ never overflows!

---

## 5. Worked Dry Run

### Linear Sieve up to $N = 12$
- `i = 2`: `spf[2] = 2`, `primes = [2]`. Mark `4` (`spf[4] = 2`).
- `i = 3`: `spf[3] = 3`, `primes = [2, 3]`. Mark `6` (`spf[6] = 2`), `9` (`spf[9] = 3`).
- `i = 4`: `spf[4] = 2`. Mark `8` (`spf[8] = 2`). Next `p = 3 > spf[4] = 2` -> **break!** (`12` is skipped here and marked later as `6 * 2`.)
- `i = 5`: `spf[5] = 5`, `primes = [2, 3, 5]`. Mark `10` (`spf[10] = 2`).
- `i = 6`: `spf[6] = 2`. Mark `12` (`spf[12] = 2`). Break at `p = 3 > 2`.

Factoring `12`: `spf[12] = 2 -> 6`, `spf[6] = 2 -> 3`, `spf[3] = 3 -> 1` => $2^2 \cdot 3^1$.

### Miller-Rabin on $n = 341 = 11 \times 31$
- $n - 1 = 340 = 85 \cdot 2^2$ (`d = 85, s = 2`).
- Base `a = 2`: `x = 2^85 mod 341 = 32`. Not `1` or `340`.
- Square (`r = 1`): `x = 32^2 mod 341 = 1024 mod 341 = 1 != 340`. Loop finishes without hitting `340` -> **COMPOSITE!**

---

## 6. Clean C++20 Implementation

Complete implementation containing Eratosthenes sieve, Linear Sieve + SPF factorization, Segmented Sieve, and Deterministic 64-bit Miller-Rabin using C++20 `countr_zero` and `__int128`.

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> sieveEratosthenes(int n) {
    if (n < 2) return {};
    vector<uint8_t> isPrime(n + 1, 1);
    isPrime[0] = isPrime[1] = 0;
    for (int p = 2; 1LL * p * p <= n; p++) {
        if (isPrime[p]) {
            for (int m = p * p; m <= n; m += p) isPrime[m] = 0;
        }
    }
    vector<int> primes;
    for (int i = 2; i <= n; i++) {
        if (isPrime[i]) primes.push_back(i);
    }
    return primes;
}

pair<vector<int>, vector<int>> linearSieveSPF(int n) {
    vector<int> spf(n + 1, 0), primes;
    for (int i = 2; i <= n; i++) {
        if (spf[i] == 0) {
            spf[i] = i;
            primes.push_back(i);
        }
        for (int p : primes) {
            if (p > spf[i] || 1LL * i * p > n) break;
            spf[i * p] = p;
        }
    }
    return {primes, spf};
}

vector<pair<int, int>> factorizeSPF(int x, const vector<int>& spf) {
    vector<pair<int, int>> factors;
    while (x > 1) {
        int p = spf[x], cnt = 0;
        while (x % p == 0) {
            x /= p;
            cnt++;
        }
        factors.push_back({p, cnt});
    }
    return factors;
}

vector<long long> segmentedSieve(long long L, long long R) {
    if (R < 2) return {};
    L = max(L, 2LL);
    long long lim = (long long)sqrt((long double)R);
    while ((lim + 1) * (lim + 1) <= R) lim++;
    while (lim * lim > R) lim--;

    vector<int> basePrimes = sieveEratosthenes((int)lim);
    vector<uint8_t> seg(R - L + 1, 1);
    for (int p : basePrimes) {
        long long start = max(1LL * p * p, ((L + p - 1) / p) * p);
        for (long long m = start; m <= R; m += p) seg[m - L] = 0;
    }
    vector<long long> primes;
    for (long long i = 0; i <= R - L; i++) {
        if (seg[i]) primes.push_back(L + i);
    }
    return primes;
}

uint64_t modMul(uint64_t a, uint64_t b, uint64_t mod) {
    return (uint64_t)((unsigned __int128)a * b % mod);
}

uint64_t modPow(uint64_t base, uint64_t exp, uint64_t mod) {
    uint64_t res = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1) res = modMul(res, base, mod);
        base = modMul(base, base, mod);
        exp >>= 1;
    }
    return res;
}

bool isPrime64(uint64_t n) {
    if (n < 2) return false;
    for (uint64_t p : {2ULL, 3ULL, 5ULL, 7ULL, 11ULL, 13ULL, 17ULL, 19ULL, 23ULL, 29ULL, 31ULL, 37ULL}) {
        if (n == p) return true;
        if (n % p == 0) return false;
    }
    int s = countr_zero(n - 1);
    uint64_t d = (n - 1) >> s;
    for (uint64_t a : {2ULL, 325ULL, 9375ULL, 28178ULL, 450775ULL, 9780504ULL, 1795265022ULL}) {
        a %= n;
        if (a == 0) continue;
        uint64_t x = modPow(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool composite = true;
        for (int r = 1; r < s; r++) {
            x = modMul(x, x, n);
            if (x == n - 1) {
                composite = false;
                break;
            }
        }
        if (composite) return false;
    }
    return true;
}

int main() {
    int q;
    if (!(cin >> q)) return 0;
    while (q--) {
        uint64_t x;
        cin >> x;
        cout << (isPrime64(x) ? "PRIME\n" : "COMPOSITE\n");
    }
}
```

Example input:

```text
4
2
341
1000000007
999999999999999989
```

Example output:

```text
PRIME
COMPOSITE
PRIME
PRIME
```

---

## 7. Common Pitfalls and Edge Cases

- **32-bit overflow in `p * p`:** Writing `for (int p = 2; p * p <= n; p++)` overflows signed `int` when `p >= 46341` ($N > 2.1 \times 10^9$). Always write `1LL * p * p <= n`.
- **64-bit overflow in Miller-Rabin:** Multiplying two 64-bit values `(a * b) % n` overflows `uint64_t` for $n > 2^{32}$. Always cast to `unsigned __int128` inside `modMul`.
- **Base multiple of `n` in Miller-Rabin:** Always reduce `a %= n; if (a == 0) continue;` so primes dividing one of the fixed bases (e.g., `325 = 5^2 * 13`) are never falsely rejected.
- **`L == 1` and `L <= p` in Segmented Sieve:** Clamp `L = max(L, 2LL)` and start crossing at `max(1LL * p * p, ((L + p - 1) / p) * p)` so prime `p` itself is never crossed out.
- **`sqrt(R)` rounding error:** Adjust `lim` with `while` loops after `sqrt((long double)R)` to guarantee exact `isqrt(R)` up to $10^{18}$.

---

## 8. Complexity Summary

| Algorithm | Time Complexity | Space Complexity | Practical Range |
|---|---|---|---|
| Trial Division | $O(\sqrt{N})$ | $O(1)$ | Single $N \le 10^{12}$ |
| Sieve of Eratosthenes | $O(N \log \log N)$ | $O(N)$ bytes | $N \le 10^8$ |
| Linear Sieve + SPF Table | $O(N)$ build, $O(\log N)$ factor | $O(N)$ ints | $N \le 2 \times 10^7$ |
| Segmented Sieve on $[L, R]$ | $O(\sqrt{R}\log\log R + (R-L)\log\log R)$ | $O(\sqrt{R} + R - L)$ | $R \le 10^{12}, R - L \le 10^6$ |
| Deterministic 64-bit Miller-Rabin | $O(7 \log^3 N)$ | $O(1)$ | All `uint64_t` ($< 2^{64}$) |
