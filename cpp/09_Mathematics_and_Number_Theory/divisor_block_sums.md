# Divisor Block Sums and the Dirichlet Hyperbola Method

Evaluating divisor sums like $\sum_{k=1}^{n} d(k) = \sum_{i=1}^{n} \lfloor n / i \rfloor$, $\sum_{k=1}^{n} \sigma(k) = \sum_{i=1}^{n} i \lfloor n / i \rfloor$, or $\sum_{i=1}^{n} (n \bmod i)$ for $n \le 10^{12}$ cannot be done in $O(n)$. The **Harmonic Lemma** shows $\lfloor n / i \rfloor$ takes at most $2\sqrt{n}$ distinct values, compressing the entire sum into **$O(\sqrt{n})$** block jumps — and the **Dirichlet Hyperbola Method** cuts the constant factor in half!

---

## 1. The Harmonic Lemma ($\le 2\sqrt{n}$ Distinct Quotients)

**Theorem:** As $i$ ranges over $1, 2, \dots, n$, the quotient $q = \lfloor n / i \rfloor$ takes **at most $2\lfloor \sqrt{n} \rfloor$ distinct values**.

**Proof:** Let $S = \lfloor \sqrt{n} \rfloor$:
1. For $1 \le i \le S$: there are only $S$ indices, yielding at most $S$ distinct values of $\lfloor n / i \rfloor$.
2. For $i > S$: since $i > \sqrt{n}$, we have $1 \le \lfloor n / i \rfloor \le \lfloor n / \sqrt{n} \rfloor = S$, so the quotient belongs to $\{1, 2, \dots, S\}$ — at most $S$ distinct values.

Together, there are at most $2S = 2\lfloor \sqrt{n} \rfloor$ distinct quotients!

---

## 2. $O(\sqrt{n})$ Block Jumping

For a starting index $l \in [1, n]$ with quotient $q = \lfloor n / l \rfloor \ge 1$, all indices $i$ sharing $\lfloor n / i \rfloor = q$ form a single contiguous interval $[l, r]$ where:

$$r = \left\lfloor \frac{n}{q} \right\rfloor = \left\lfloor \frac{n}{\lfloor n / l \rfloor} \right\rfloor$$

Process the entire interval $[l, r]$ in $O(1)$ and advance `l = r + 1`:
- **Sum of divisor counts:** $\sum_{i=1}^{n} \lfloor n / i \rfloor$ adds `(r - l + 1) * q`.
- **Sum of divisors:** $\sum_{k=1}^{n} \sigma(k) = \sum_{i=1}^{n} i \lfloor n / i \rfloor$ adds `q * ((l + r) * (r - l + 1) / 2)`.
- **Sum of remainders:** $\sum_{i=1}^{m} (n \bmod i) = n \cdot m - \sum_{i=1}^{\min(n, m)} i \lfloor n / i \rfloor$.
- **Prefix-weighted block sum** $\sum_{i=1}^{n} f(i) \lfloor n / i \rfloor$: adds `q * (F(r) - F(l - 1))` whenever $F(x) = \sum_{i=1}^{x} f(i)$ is computable in $O(1)$.
- **2D block jumping** ($\sum_{i=1}^{\min(n, m)} \lfloor n / i \rfloor \lfloor m / i \rfloor$): jump to `r = min(n / (n / l), m / (m / l))` in $O(\sqrt{n} + \sqrt{m})$ blocks!

---

## 3. The Dirichlet Hyperbola Method

For any Dirichlet convolution $(f * g)(k) = \sum_{xy = k} f(x) g(y)$, summing over $1 \le k \le n$ sums $f(x)g(y)$ over all positive integer pairs $(x, y)$ under the hyperbola $xy \le n$. Splitting at $S = \lfloor \sqrt{n} \rfloor$ by Inclusion-Exclusion on the strips $x \le S$ and $y \le S$ (overlapping on $[1, S]^2$):

$$\sum_{k=1}^{n} (f * g)(k) = \sum_{x=1}^{S} f(x)\, G\!\left(\left\lfloor \frac{n}{x} \right\rfloor\right) + \sum_{y=1}^{S} g(y)\, F\!\left(\left\lfloor \frac{n}{y} \right\rfloor\right) - F(S)\, G(S)$$

where $F(t) = \sum_{i=1}^{t} f(i)$ and $G(t) = \sum_{i=1}^{t} g(i)$.

**Special case $f = g = 1$ ($d = 1 * 1$, $F(t) = G(t) = t$):**
$$\sum_{k=1}^{n} d(k) = \sum_{i=1}^{n} \left\lfloor \frac{n}{i} \right\rfloor = 2 \sum_{x=1}^{\lfloor \sqrt{n} \rfloor} \left\lfloor \frac{n}{x} \right\rfloor - \lfloor \sqrt{n} \rfloor^2$$

This computes $\sum_{k=1}^{10^{12}} d(k)$ in just $10^6$ loop iterations (~3 ms in C++20)!

---

## 4. Worked Dry Run: $n = 12$

### Block Jumping on $n = 12$
| Block $[l, r]$ | $q = \lfloor 12 / l \rfloor$ | $r = \lfloor 12 / q \rfloor$ | Length | $\Delta \sum d(k)$ | $\sum_{i=l}^{r} i$ | $\Delta \sum \sigma(k)$ |
|---|---|---|---|---|---|---|
| `[1, 1]` | 12 | 1 | 1 | 12 | 1 | 12 |
| `[2, 2]` | 6 | 2 | 1 | 6 | 2 | 12 |
| `[3, 3]` | 4 | 3 | 1 | 4 | 3 | 12 |
| `[4, 4]` | 3 | 4 | 1 | 3 | 4 | 12 |
| `[5, 6]` | 2 | 6 | 2 | 4 | 11 | 22 |
| `[7, 12]` | 1 | 12 | 6 | 6 | 57 | 57 |

Totals: $\sum_{k=1}^{12} d(k) = \mathbf{35}$ and $\sum_{k=1}^{12} \sigma(k) = \mathbf{127}$ in 6 blocks.

### Hyperbola Formula Check ($S = \lfloor \sqrt{12} \rfloor = 3$)
$$2(\lfloor 12/1 \rfloor + \lfloor 12/2 \rfloor + \lfloor 12/3 \rfloor) - 3^2 = 2(12 + 6 + 4) - 9 = \mathbf{35}$$
Only 3 iterations!

---

## 5. Clean C++20 Implementation

Uses `__int128` for exact `sumDivisorCountsHyperbola` (avoiding 64-bit overflow in `2 * total - s * s` and the returned sum, even when $n$ approaches $10^{18}$), plus modular `sumOfDivisorsMod` and `sumOfRemaindersMod`.

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr long long MOD = 1'000'000'007;
constexpr long long INV2 = (MOD + 1) / 2;

long long isqrt64(long long n) {
    if (n <= 0) return 0;
    long long s = (long long)sqrt((long double)n);
    while (s + 1 <= n / (s + 1)) s++;
    while (s > 0 && s > n / s) s--;
    return s;
}

string toString(__int128 x) {
    if (x == 0) return "0";
    bool neg = x < 0;
    if (neg) x = -x;
    string s;
    while (x > 0) {
        s.push_back(char('0' + (int)(x % 10)));
        x /= 10;
    }
    if (neg) s.push_back('-');
    reverse(s.begin(), s.end());
    return s;
}

// Exact sum_{k=1..n} d(k) = sum_{i=1..n} floor(n / i) in O(sqrt(n)).
__int128 sumDivisorCountsHyperbola(long long n) {
    long long s = isqrt64(n);
    __int128 total = 0;
    for (long long x = 1; x <= s; x++) total += n / x;
    return 2 * total - (__int128)s * s;
}

// Compute sum_{k=1..n} sigma(k) = sum_{i=1..n} i * floor(n / i) mod MOD in O(sqrt(n)).
long long sumOfDivisorsMod(long long n) {
    long long ans = 0;
    for (long long l = 1, r; l <= n; l = r + 1) {
        long long q = n / l;
        r = n / q;
        long long cnt = (r - l + 1) % MOD;
        long long pairSum = (l + r) % MOD;
        long long arithSum = pairSum * cnt % MOD * INV2 % MOD;
        ans = (ans + (q % MOD) * arithSum) % MOD;
    }
    return ans;
}

// Compute sum_{i=1..m} (n mod i) mod MOD in O(sqrt(n)).
long long sumOfRemaindersMod(long long n, long long m) {
    long long total = (n % MOD) * (m % MOD) % MOD;
    long long limit = min(n, m);
    long long sub = 0;
    for (long long l = 1, r; l <= limit; l = r + 1) {
        long long q = n / l;
        r = min(limit, n / q);
        long long cnt = (r - l + 1) % MOD;
        long long pairSum = (l + r) % MOD;
        long long arithSum = pairSum * cnt % MOD * INV2 % MOD;
        sub = (sub + (q % MOD) * arithSum) % MOD;
    }
    return (total - sub + MOD) % MOD;
}

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    cout << toString(sumDivisorCountsHyperbola(n)) << ' ' << sumOfDivisorsMod(n) << '\n';
}
```

Example input:

```text
12
```

Example output:

```text
35 127
```

---

## 6. Common Pitfalls and Edge Cases

- **64-bit overflow in `(l + r) * (r - l + 1)`:** When $n = 10^{12}$, `l + r` and `r - l + 1` can both be $\sim 10^{12}$, so their product reaches $10^{24}$! Always reduce BOTH `(l + r) % MOD` and `(r - l + 1) % MOD` BEFORE multiplying (or use `__int128`).
- **Division by zero when $m > n$:** In $\sum_{i=1}^m (n \bmod i)$, once $l > n$, $q = n / l = 0$ and `n / q` crashes with `SIGFPE`! Always stop the block loop at `limit = min(n, m)` and clamp `r = min(limit, n / q)`.
- **Using `INV2 = (MOD + 1) / 2` with an even modulus:** Only valid when `MOD` is odd! For an even modulus, halve whichever of `(l + r)` or `(r - l + 1)` is even before reducing modulo `MOD`.
- **Inaccurate `(long long)sqrt((double)n)` for $n > 2^{53}$:** Always cast to `long double` and adjust with the two `while` loops in `isqrt64`.
- **`n == 0`:** All three functions return `0` cleanly when `n == 0`.

---

## 7. Complexity Summary

| Method | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Naive $\sum_{i=1}^n \lfloor n / i \rfloor$ | $O(n)$ | $O(1)$ | TLE for $n > 10^8$ |
| 1D Divisor Block Jumping | $O(\sqrt{n})$ | $O(1)$ | $\le 2\sqrt{n}$ blocks |
| 2D Block Jumping ($\lfloor n/i \rfloor, \lfloor m/i \rfloor$) | $O(\sqrt{n} + \sqrt{m})$ | $O(1)$ | $\le 2(\sqrt{n} + \sqrt{m})$ blocks |
| Dirichlet Hyperbola ($\sum d(k)$) | $O(\sqrt{n})$ | $O(1)$ | Exactly $\lfloor \sqrt{n} \rfloor$ iterations |
