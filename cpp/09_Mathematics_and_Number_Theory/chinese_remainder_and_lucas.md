# Chinese Remainder Theorem and Lucas's Theorem

Two essential modular-arithmetic tools handle systems of congruences and giant binomials:
1. **General Non-Coprime CRT:** Merges arbitrary congruences $x \equiv r_i \pmod{m_i}$ step-by-step even when moduli share common factors, using `__int128` in C++20 to eliminate intermediate overflow.
2. **Lucas's Theorem:** Evaluates $\binom{n}{r} \bmod p$ for huge $n, r \le 10^{18}$ and small prime $p \le 10^6$ where $n \ge p$ invalidates Fermat's inverse of $n!$.

---

## 1. General Non-Coprime CRT (Pairwise Merging with `__int128`)

Rather than assuming $\gcd(m_i, m_j) = 1$, merge two congruences at a time:

$$x \equiv r_1 \pmod{m_1}, \qquad x \equiv r_2 \pmod{m_2}$$

Write $x = r_1 + m_1 t$. Substituting into the second congruence gives:

$$m_1 t \equiv r_2 - r_1 \pmod{m_2} \iff m_1 t + m_2 u = r_2 - r_1$$

Compute `g = extgcd(m1, m2, p, q)` so $m_1 p + m_2 q = g$:

1. **Consistency test:** A solution exists **if and only if $g \mid (r_2 - r_1)$**. Otherwise return `nullopt` (no solution).
2. **Solve for $t$ modulo $m_2' = m_2 / g$:**
   $$t \equiv \frac{r_2 - r_1}{g} \cdot p \pmod{m_2'}$$
3. **Merge into one congruence modulo $L = \operatorname{lcm}(m_1, m_2) = (m_1 / g) \cdot m_2$:**
   $$x \equiv (r_1 + m_1 t) \bmod L \pmod L$$

### Why `__int128` Is Mandatory in C++
Even when $m_1, m_2$ and $L = \operatorname{lcm}(m_1, m_2)$ all fit in `long long` ($\le 10^{18}$), both `((r2 - r1) / g) % m2Red` and `p % m2Red` can be as large as $10^{18}$, so multiplying them in 64-bit signed `long long` immediately overflows! Casting to `(__int128)` inside `crtPair`:
```cpp
long long t = (long long)((__int128)(((diff / g) % m2Red + m2Red) % m2Red) *
                          ((p % m2Red + m2Red) % m2Red) % m2Red);
long long r = (long long)(((__int128)r1 + (__int128)m1 * t) % lcm);
```
makes every intermediate product overflow-proof for all $L \le 9 \times 10^{18}$!

---

## 2. Lucas's Theorem for $\binom{n}{r} \bmod p$

For any **prime** $p$ and non-negative integers $n, r$, write $n$ and $r$ in base $p$:
$$n = (n_k \dots n_1 n_0)_p, \qquad r = (r_k \dots r_1 r_0)_p$$
**Lucas's Theorem:**
$$\binom{n}{r} \equiv \prod_{i=0}^{k} \binom{n_i}{r_i} \pmod p$$
with $\binom{a}{b} = 0$ if $b > a$.

**Proof sketch:** In $\mathbb{F}_p[x]$, $(1 + x)^p \equiv 1 + x^p \pmod p$. Writing $n = q_n p + n_0$ and $r = q_r p + r_0$ ($0 \le n_0, r_0 < p$):
$$(1 + x)^n \equiv (1 + x^p)^{q_n} (1 + x)^{n_0} = \left(\sum_j \binom{q_n}{j} x^{jp}\right)\left(\sum_{m=0}^{n_0} \binom{n_0}{m} x^m\right) \pmod p$$
Matching the unique term for $x^{q_r p + r_0}$ yields $\binom{n}{r} \equiv \binom{q_n}{q_r}\binom{n_0}{r_0} \pmod p$, and induction finishes the proof.

- **Binary shortcut ($p = 2$):** $\binom{n}{r} \bmod 2 = 1 \iff (r \mathbin{\&} n) == r$.
- **Squarefree composite modulus $M = p_1 \cdots p_k$:** Run Lucas separately for each distinct prime $p_i$ and merge the $k$ residues with `crtSystem`!

---

## 3. Worked Dry Runs

### Dry Run A: Non-Coprime CRT ($x \equiv 3 \pmod 6$ and $x \equiv 7 \pmod{10}$)
1. `extgcd(6, 10)` gives $g = 2, p = 2, q = -1$.
2. `diff = 7 - 3 = 4`, divisible by $g = 2$ -> `diff / g = 2`.
3. `m2Red = 10 / 2 = 5`, `t = (2 * 2) % 5 = 4`.
4. `lcm = (6 / 2) * 10 = 30`, `r = (3 + 6 * 4) % 30 = 27`.
Check: $27 \equiv 3 \pmod 6$ and $27 \equiv 7 \pmod{10}$.

### Dry Run B: Lucas's Theorem ($\binom{100}{25} \bmod 5$ and $\binom{100}{37} \bmod 5$)
- Base 5: $100 = (4, 0, 0)_5$, $25 = (1, 0, 0)_5$, $37 = (1, 2, 2)_5$.
- $\binom{100}{25} \equiv \binom{4}{1}\binom{0}{0}\binom{0}{0} = 4 \pmod 5$.
- $\binom{100}{37} \equiv \binom{4}{1}\binom{0}{2}\binom{0}{2} = 0 \pmod 5$.

---

## 4. Clean C++20 Implementation

Complete `__int128`-safe non-coprime CRT solver and $O(p)$-precomputed Lucas binomial engine.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long extgcd(long long a, long long b, long long& x, long long& y) {
    long long oldR = a, r = b;
    long long oldS = 1, s = 0;
    long long oldT = 0, t = 1;
    while (r != 0) {
        long long q = oldR / r;
        tie(oldR, r) = pair{r, oldR - q * r};
        tie(oldS, s) = pair{s, oldS - q * s};
        tie(oldT, t) = pair{t, oldT - q * t};
    }
    x = oldS;
    y = oldT;
    return oldR;
}

// Merge x = r1 (mod m1) and x = r2 (mod m2); returns {r, lcm} or nullopt.
optional<pair<long long, long long>> crtPair(long long r1, long long m1,
                                             long long r2, long long m2) {
    r1 = (r1 % m1 + m1) % m1;
    r2 = (r2 % m2 + m2) % m2;
    long long p, q;
    long long g = extgcd(m1, m2, p, q);
    long long diff = r2 - r1;
    if (diff % g != 0) return nullopt;

    long long m2Red = m2 / g;
    long long rhs = ((diff / g) % m2Red + m2Red) % m2Red;
    long long pMod = (p % m2Red + m2Red) % m2Red;
    long long t = (long long)((__int128)rhs * pMod % m2Red);

    __int128 lcmBig = (__int128)(m1 / g) * m2;
    long long lcm = (long long)lcmBig;
    long long r = (long long)(((__int128)r1 + (__int128)m1 * t) % lcm);
    return pair{r, lcm};
}

optional<pair<long long, long long>> crtSystem(const vector<pair<long long, long long>>& congs) {
    long long r = 0, m = 1;
    for (auto [ri, mi] : congs) {
        auto merged = crtPair(r, m, ri, mi);
        if (!merged) return nullopt;
        tie(r, m) = *merged;
    }
    return pair{r, m};
}

struct LucasComb {
    int p;
    vector<long long> fact, invFact;

    static long long modPow(long long base, long long exp, long long mod) {
        long long res = 1 % mod;
        base %= mod;
        while (exp > 0) {
            if (exp & 1) res = res * base % mod;
            base = base * base % mod;
            exp >>= 1;
        }
        return res;
    }

    explicit LucasComb(int p) : p(p), fact(p, 1), invFact(p, 1) {
        for (int i = 1; i < p; i++) fact[i] = fact[i - 1] * i % p;
        invFact[p - 1] = modPow(fact[p - 1], p - 2, p);
        for (int i = p - 1; i >= 1; i--) invFact[i - 1] = invFact[i] * i % p;
    }

    long long smallNCr(int n, int r) const {
        if (r < 0 || r > n) return 0;
        return fact[n] * invFact[r] % p * invFact[n - r] % p;
    }

    long long nCr(long long n, long long r) const {
        if (r < 0 || r > n) return 0;
        long long ans = 1;
        while (n > 0 || r > 0) {
            int ni = (int)(n % p);
            int ri = (int)(r % p);
            if (ri > ni) return 0;
            ans = ans * smallNCr(ni, ri) % p;
            n /= p;
            r /= p;
        }
        return ans;
    }
};

int main() {
    int mode;
    if (!(cin >> mode)) return 0;
    if (mode == 1) {
        int k;
        cin >> k;
        vector<pair<long long, long long>> congs(k);
        for (auto& [r, m] : congs) cin >> r >> m;
        auto res = crtSystem(congs);
        if (!res) cout << -1 << '\n';
        else cout << res->first << ' ' << res->second << '\n';
    } else {
        int p, q;
        cin >> p >> q;
        LucasComb lc(p);
        while (q--) {
            long long n, r;
            cin >> n >> r;
            cout << lc.nCr(n, r) << '\n';
        }
    }
}
```

Example input (Mode 1: CRT):

```text
1
2
3 6
7 10
```

Example output:

```text
27 30
```

---

## 5. Common Pitfalls and Edge Cases

- **64-bit overflow inside CRT:** Never multiply `(diff / g) * p` or `m1 * t` in `long long`; always cast to `__int128` first!
- **Negative `diff % g` and `% m2Red`:** C++ `%` preserves negative signs, so `-4 % 5 == -4`. Normalize every modular value with `(val % mod + mod) % mod`.
- **LCM overflowing `long long`:** If a problem feeds many moduli whose LCM can exceed $9 \times 10^{18}$, check `lcmBig > LIMIT` before casting back to `long long` (or check whether the answer only needs to be reduced modulo a given number via Garner's algorithm).
- **Composite $p$ in Lucas:** Lucas's Theorem ONLY holds for prime $p$. Calling `LucasComb(6)` produces garbage because $5! \equiv 0 \pmod 6$.
- **Zero-digit short circuit:** Returning `0` immediately when `ri > ni` avoids useless work and keeps queries snappy.

---

## 6. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Merge two congruences (`crtPair`) | $O(\log \min(m_1, m_2))$ | $O(1)$ |
| Solve $k$-congruence system (`crtSystem`) | $O(k \log L)$ | $O(1)$ |
| `LucasComb` Precomputation (prime $p$) | $O(p)$ | $O(p)$ |
| Lucas Query $\binom{n}{r} \bmod p$ | $O(\log_p n)$ | $O(1)$ |
| Parity of $\binom{n}{r}$ (`(r & n) == r`) | $O(1)$ | $O(1)$ |
