# Modular Arithmetic and Combinatorics

Combinatorics problems in competitive programming typically require answers modulo a large prime $P$ ($10^9 + 7$ or $998244353$). In C++20, keeping every intermediate product in `long long` (since $(10^9 + 7)^2 \approx 10^{18} < 2^{63} - 1$) and mastering $O(N)$ factorial tables alongside Stars and Bars, Catalan numbers, Inclusion-Exclusion, and Derangements gives you an instant toolkit for Gold/Platinum counting problems.

---

## 1. Binary Exponentiation and Fermat's Little Theorem

### Binary Exponentiation ($O(\log e)$)
To evaluate $a^e \bmod m$, scan the binary bits of $e$:
- Initialize `res = 1 % m`, `base = (a % m + m) % m`.
- While `e > 0`: if `e & 1`, multiply `res = res * base % m`; square `base = base * base % m`; shift `e >>= 1`.
- For moduli $> 2 \times 10^9$, cast intermediate products to `(__int128)`.

### Fermat's Little Theorem
For any **prime** $P$ and integer $a$ with $P \nmid a$:

$$a^{P - 1} \equiv 1 \pmod P \implies a^{-1} \equiv a^{P - 2} \pmod P$$

Modular division $(a / b) \bmod P$ becomes `a * modPow(b, P - 2) % P`. (When $P$ is NOT prime, Fermat fails — use Extended Euclid instead.)

---

## 2. $O(N)$ `fact` / `invFact` Precomputation

Computing modular inverses of all factorials $0! \dots N!$ takes just **one** call to `modPow`:

1. Forward pass: `fact[0] = 1; fact[i] = fact[i - 1] * i % P` for $i = 1 \dots N$.
2. Top inverse: `invFact[N] = modPow(fact[N], P - 2)`.
3. Backward pass using $(i - 1)!^{-1} \equiv i!^{-1} \cdot i \pmod P$:
   ```cpp
   for (int i = N; i >= 1; i--) invFact[i - 1] = invFact[i] * i % P;
   ```

Now every binomial coefficient $\binom{n}{r} \bmod P$ is answered in **$O(1)$**:
$$\binom{n}{r} = \text{fact}[n] \cdot \text{invFact}[r] \bmod P \cdot \text{invFact}[n - r] \bmod P$$
You can even extract $i^{-1} \bmod P$ in $O(1)$ without exponentiation via `invFact[i] * fact[i - 1] % P`!

---

## 3. Core Combinatorial Frameworks

### Stars and Bars
- Number of non-negative integer solutions to $x_1 + x_2 + \dots + x_k = n$ ($x_i \ge 0$):
  $$\binom{n + k - 1}{k - 1}$$
- Positive integer solutions ($x_i \ge 1$): substitute $y_i = x_i - 1 \ge 0 \implies \binom{n - 1}{k - 1}$.
- Lower bounds $x_i \ge L_i$: shift $n' = n - \sum L_i$ and apply the non-negative formula.

### Catalan Numbers
The $n$-th **Catalan number** $C_n$ counts valid bracket strings of length $2n$, grid paths $(0,0) \to (n,n)$ never exceeding $y = x$, and full binary trees with $n$ internal nodes. By Andre's Reflection Principle:

$$C_n = \binom{2n}{n} - \binom{2n}{n - 1} = \frac{1}{n + 1} \binom{2n}{n}$$

First values: $1, 1, 2, 5, 14, 42, 132, 429$.

### Inclusion-Exclusion Principle (PIE)
For bad properties $A_1, \dots, A_m$ inside universe $U$:

$$\left|U \setminus \bigcup_{i=1}^m A_i\right| = \sum_{S \subseteq \{1,\dots,m\}} (-1)^{|S|} \left|\bigcap_{i \in S} A_i\right|$$

**Bounded Stars and Bars ($x_1 + \dots + x_k = n,\ 0 \le x_i \le U$):**
Bad event $A_i$ is $x_i \ge U + 1$. Grouping subsets $S$ by size $j = |S|$ collapses $2^k$ terms into an $O(k)$ sum:
$$\sum_{j=0}^{k} (-1)^j \binom{k}{j} \binom{n - j(U + 1) + k - 1}{k - 1}$$

### Derangements ($D_n$)
A **derangement** is a permutation of $\{1, \dots, n\}$ with $\pi(i) \ne i$ for all $i$. By PIE over fixed points:

$$D_n = n! \sum_{k=0}^{n} \frac{(-1)^k}{k!}$$

Or via the $O(N)$ linear recurrence ($D_0 = 1, D_1 = 0$):
$$D_n = (n - 1)\bigl(D_{n - 1} + D_{n - 2}\bigr) \bmod P$$
First values: $D_0 = 1, D_1 = 0, D_2 = 1, D_3 = 2, D_4 = 9, D_5 = 44$.

---

## 4. Worked Dry Run: Bounded Stars and Bars via PIE

Count solutions to $x_1 + x_2 + x_3 = 6$ with $0 \le x_i \le 3$ ($k = 3, n = 6, U = 3$, violation shift $U + 1 = 4$):
- $j = 0$: $+\binom{3}{0}\binom{6 + 2}{2} = +1 \cdot 28 = +28$.
- $j = 1$: $-\binom{3}{1}\binom{2 + 2}{2} = -3 \cdot 6 = -18$.
- $j = 2$: remaining sum $6 - 8 = -2 < 0$, stop!

Answer: $28 - 18 = \mathbf{10}$.

---

## 5. Clean C++20 Implementation

Complete reusable `Comb` struct with $O(N)$ precomputation, $O(1)$ `nCr`/`nPr`/`catalan`, derangements table, and bounded-sum PIE.

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Comb {
    static constexpr long long MOD = 1'000'000'007;
    int maxN;
    vector<long long> fact, invFact;

    static long long modPow(long long base, long long exp) {
        long long res = 1;
        base %= MOD;
        if (base < 0) base += MOD;
        while (exp > 0) {
            if (exp & 1) res = res * base % MOD;
            base = base * base % MOD;
            exp >>= 1;
        }
        return res;
    }

    explicit Comb(int maxN) : maxN(maxN), fact(maxN + 1, 1), invFact(maxN + 1, 1) {
        for (int i = 1; i <= maxN; i++) fact[i] = fact[i - 1] * i % MOD;
        invFact[maxN] = modPow(fact[maxN], MOD - 2);
        for (int i = maxN; i >= 1; i--) invFact[i - 1] = invFact[i] * i % MOD;
    }

    long long nCr(int n, int r) const {
        if (r < 0 || r > n) return 0;
        return fact[n] * invFact[r] % MOD * invFact[n - r] % MOD;
    }

    long long nPr(int n, int r) const {
        if (r < 0 || r > n) return 0;
        return fact[n] * invFact[n - r] % MOD;
    }

    long long starsAndBars(int n, int k) const {
        if (n < 0 || k <= 0) return (n == 0 && k == 0) ? 1 : 0;
        return nCr(n + k - 1, k - 1);
    }

    long long catalan(int n) const {
        if (n < 0) return 0;
        long long invN1 = invFact[n + 1] * fact[n] % MOD;
        return nCr(2 * n, n) * invN1 % MOD;
    }

    vector<long long> derangements(int n) const {
        vector<long long> d(n + 1, 0);
        d[0] = 1;
        for (int i = 2; i <= n; i++) {
            d[i] = (i - 1) * ((d[i - 1] + d[i - 2]) % MOD) % MOD;
        }
        return d;
    }

    long long boundedSumWays(int n, int k, int upper) const {
        long long ans = 0;
        int step = upper + 1;
        for (int j = 0; j <= k; j++) {
            int rem = n - j * step;
            if (rem < 0) break;
            long long term = nCr(k, j) * starsAndBars(rem, k) % MOD;
            if (j & 1) ans = (ans - term + MOD) % MOD;
            else ans = (ans + term) % MOD;
        }
        return ans;
    }
};

int main() {
    int q;
    if (!(cin >> q)) return 0;
    vector<pair<int, int>> queries(q);
    int maxN = 0;
    for (auto& [n, r] : queries) {
        cin >> n >> r;
        maxN = max(maxN, n);
    }
    Comb comb(maxN);
    for (auto [n, r] : queries) {
        cout << comb.nCr(n, r) << '\n';
    }
}
```

Example input:

```text
4
5 2
10 5
6 0
4 7
```

Example output:

```text
10
252
1
0
```

---

## 6. Common Pitfalls and Edge Cases

- **Negative results from modular subtraction:** In C++, `(a - b) % MOD` can be negative! Always write `(a - b + MOD) % MOD` (or `ans -= term; if (ans < 0) ans += MOD;`).
- **Triple multiplication without intermediate `% MOD`:** Writing `fact[n] * invFact[r] * invFact[n - r] % MOD` multiplies three $10^9$ numbers ($\approx 10^{27}$), immediately overflowing `long long`! Always reduce after EVERY multiplication: `fact[n] * invFact[r] % MOD * invFact[n - r] % MOD`.
- **Undersized `fact` table:** Calling `catalan(N)` accesses `fact[2 * N]` and `invFact[N + 1]`; calling `starsAndBars(N, K)` accesses `fact[N + K - 1]`. Allocate `Comb` with enough headroom!
- **`n >= MOD`:** If $n \ge P$, then $P \mid n!$ so `fact[n] == 0` and Fermat's inverse breaks. Use Lucas's Theorem when $P$ is small.
- **Exponent tower $a^{b^c} \bmod P$:** Reduce the exponent $b^c$ modulo **$P - 1$** (not $P$) when $P \nmid a$.

---

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Binary Exponentiation (`modPow`) | $O(\log e)$ | $O(1)$ |
| `fact` + `invFact` Build up to $N$ | $O(N + \log P)$ | $O(N)$ |
| `nCr`, `nPr`, `starsAndBars`, `catalan` | $O(1)$ | $O(1)$ |
| Derangements Table $D_0 \dots D_N$ | $O(N)$ | $O(N)$ |
| Bounded Stars & Bars (equal upper bound $U$) | $O(\min(k, n / (U + 1)))$ | $O(1)$ |
