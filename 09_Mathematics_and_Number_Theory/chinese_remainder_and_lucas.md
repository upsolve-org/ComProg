# Chinese Remainder Theorem and Lucas's Theorem

Two classic modular-arithmetic obstacles show up repeatedly in high-level contests:
1. Combining residues modulo **several moduli** (even when those moduli are NOT pairwise coprime) — solved by the **General Chinese Remainder Theorem (CRT)**.
2. Computing $\binom{n}{r} \bmod p$ when $n$ is huge ($n \le 10^{18}$) and the prime modulus $p$ is **small** ($p \le 10^6$, so $n \ge p$ breaks Fermat's inverse of $n!$) — solved by **Lucas's Theorem**.

---

## 1. General Non-Coprime CRT (Step-by-Step Merging)

Suppose we want to solve a system of $k$ congruences:

$$x \equiv a_1 \pmod{m_1}, \qquad x \equiv a_2 \pmod{m_2}, \qquad \dots, \qquad x \equiv a_k \pmod{m_k}$$

Instead of assuming $\gcd(m_i, m_j) = 1$, **merge two congruences at a time** into one equivalent congruence!

Consider merging:
$$x \equiv r_1 \pmod{m_1}, \qquad x \equiv r_2 \pmod{m_2}$$

Write $x = r_1 + m_1 \cdot t$ for an unknown integer $t$. Substituting into the second congruence gives:

$$r_1 + m_1 t \equiv r_2 \pmod{m_2} \iff m_1 t \equiv r_2 - r_1 \pmod{m_2}$$

This is a linear Diophantine equation $m_1 t + m_2 u = r_2 - r_1$! Let $(g, p, q) = \text{extgcd}(m_1, m_2)$ so $m_1 p + m_2 q = g = \gcd(m_1, m_2)$:

1. **Consistency check:** A solution exists **if and only if $g \mid (r_2 - r_1)$** (equivalently $r_1 \equiv r_2 \pmod g$). If not, the entire system has **no solution**.
2. **Solve for $t$ modulo $m_2 / g$:** Dividing by $g$, let $m_2' = m_2 / g$. Since $(m_1 / g) p \equiv 1 \pmod{m_2'}$:
   $$t \equiv \frac{r_2 - r_1}{g} \cdot p \pmod{m_2'}$$
3. **Combined congruence:** Substituting $t$ back into $x = r_1 + m_1 t$ gives a **unique** residue modulo $L = \operatorname{lcm}(m_1, m_2) = (m_1 / g) \cdot m_2$:
   $$x \equiv \bigl(r_1 + m_1 t\bigr) \bmod L \pmod L$$

Repeating this fold across all $k$ congruences solves ANY system (coprime or not) in $O(k \log L)$!

**Overflow note:** Even when the final $\operatorname{lcm}$ fits in 64 bits, computing $\frac{r_2 - r_1}{g} \cdot p \bmod m_2'$ can overflow 64-bit signed integers in C++ (requiring `__int128`). In Python, arbitrary-precision integers eliminate intermediate overflow automatically, though reducing both factors modulo $m_2'$ first keeps numbers tiny and fast.

---

## 2. Lucas's Theorem for $\binom{n}{r} \bmod p$

When $p$ is prime and $n \ge p$, standard factorial tables fail because $p \mid n!$ has no inverse modulo $p$.

**Lucas's Theorem:** For any prime $p$ and non-negative integers $n, r$, write $n$ and $r$ in **base $p$**:
$$n = (n_k n_{k-1} \dots n_1 n_0)_p, \qquad r = (r_k r_{k-1} \dots r_1 r_0)_p$$
Then:
$$\binom{n}{r} \equiv \prod_{i=0}^{k} \binom{n_i}{r_i} \pmod p$$
(with the convention $\binom{a}{b} = 0$ whenever $b > a$).

### Proof Sketch via Freshman's Dream in $\mathbb{F}_p[x]$
Because $p$ is prime, $p \mid \binom{p}{j}$ for all $1 \le j \le p - 1$, so $(1 + x)^p \equiv 1 + x^p \pmod p$. Writing $n = q_n p + n_0$ and $r = q_r p + r_0$ with $0 \le n_0, r_0 < p$:

$$(1 + x)^n = \bigl((1 + x)^p\bigr)^{q_n} (1 + x)^{n_0} \equiv (1 + x^p)^{q_n} (1 + x)^{n_0} \pmod p$$

Expand both factors using the binomial theorem:
$$\sum_{j=0}^{q_n} \binom{q_n}{j} x^{jp} \cdot \sum_{m=0}^{n_0} \binom{n_0}{m} x^m$$

Because $0 \le m \le n_0 < p$, every exponent $jp + m$ arises in a **unique** way! Matching the coefficient of $x^r = x^{q_r p + r_0}$ immediately gives:
$$\binom{n}{r} \equiv \binom{q_n}{q_r} \binom{n_0}{r_0} \pmod p$$
Applying induction on $q_n$ proves Lucas's Theorem!

**Corollary ($p = 2$):** $\binom{n}{r} \bmod 2 = 1$ **if and only if** every 1-bit of $r$ is also a 1-bit of $n$, i.e., `(r & n) == r` (or `(r & ~n) == 0`)!

**Bonus (Squarefree Composite Modulus via CRT + Lucas):** If $M = p_1 p_2 \cdots p_k$ is a product of distinct small primes (e.g., $M = 142857$ or $M = 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11$), compute $\binom{n}{r} \bmod p_i$ via Lucas for each prime $p_i$, then combine all $k$ residues using CRT!

---

## 3. Worked Dry Runs

### Dry Run A: Non-Coprime CRT
Solve $x \equiv 3 \pmod 6$ and $x \equiv 7 \pmod{10}$:
1. `extgcd(6, 10)` gives $g = 2$, $p = 2, q = -1$ (check: $6(2) + 10(-1) = 2$).
2. Difference $r_2 - r_1 = 7 - 3 = 4$. Divisible by $g = 2$? Yes! $(r_2 - r_1)/g = 2$.
3. $m_2' = 10 / 2 = 5$. Compute $t = (2 \cdot 2) \bmod 5 = 4$.
4. $L = (6 / 2) \cdot 10 = 30$. Combined residue: $x = (3 + 6 \cdot 4) \bmod 30 = \mathbf{27} \pmod{30}$.
   Check: $27 \bmod 6 = 3$ and $27 \bmod 10 = 7$.

If instead the second congruence were $x \equiv 6 \pmod{10}$, then $r_2 - r_1 = 3$ is NOT divisible by $g = 2$ -> immediately returns **no solution** (since $x$ cannot be both odd mod 6 and even mod 10).

### Dry Run B: Lucas's Theorem for $\binom{100}{37} \bmod 5$
Convert to base $5$:
- $100 = 4 \cdot 25 + 0 \cdot 5 + 0 = (4, 0, 0)_5$.
- $37 = 1 \cdot 25 + 2 \cdot 5 + 2 = (1, 2, 2)_5$.

Apply Lucas digit-by-digit:
$$\binom{100}{37} \equiv \binom{4}{1} \binom{0}{2} \binom{0}{2} \equiv 4 \cdot 0 \cdot 0 = \mathbf{0} \pmod 5$$
Because a digit of $r$ exceeds the corresponding digit of $n$ ($2 > 0$), $\binom{100}{37}$ is divisible by $5$!

Now try $\binom{100}{25} \bmod 5$: $100 = (4, 0, 0)_5$, $25 = (1, 0, 0)_5$:
$$\binom{100}{25} \equiv \binom{4}{1}\binom{0}{0}\binom{0}{0} = 4 \cdot 1 \cdot 1 = \mathbf{4} \pmod 5$$

---

## 4. Clean Python Implementation

Implements general non-coprime CRT (`crt_pair` and `crt_system`) and Lucas's theorem (`LucasComb`) with $O(p)$ precomputation and $O(\log_p n)$ queries.

```python
import sys


def extgcd(a, b):
    old_r, r = a, b
    old_s, s = 1, 0
    old_t, t = 0, 1
    while r != 0:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_s, s = s, old_s - q * s
        old_t, t = t, old_t - q * t
    return old_r, old_s, old_t


def crt_pair(r1, m1, r2, m2):
    """
    Merge x = r1 (mod m1) and x = r2 (mod m2) without requiring coprimality.
    Returns (r, lcm) with 0 <= r < lcm, or None if inconsistent.
    """
    r1 %= m1
    r2 %= m2
    g, p, _ = extgcd(m1, m2)
    diff = r2 - r1
    if diff % g != 0:
        return None
    m2_red = m2 // g
    t = ((diff // g) % m2_red) * (p % m2_red) % m2_red
    lcm = (m1 // g) * m2
    r = (r1 + m1 * t) % lcm
    return r, lcm


def crt_system(congruences):
    """
    Solve a list of (remainder, modulus) pairs.
    Returns (r, M) with 0 <= r < M, or None if inconsistent.
    """
    r, m = 0, 1
    for ri, mi in congruences:
        merged = crt_pair(r, m, ri, mi)
        if merged is None:
            return None
        r, m = merged
    return r, m


class LucasComb:
    """Compute C(n, r) mod p for prime p (p <= 10^6) and n, r up to 10^18."""

    def __init__(self, p):
        self.p = p
        fact = [1] * p
        for i in range(1, p):
            fact[i] = fact[i - 1] * i % p
        inv_fact = [1] * p
        inv_fact[p - 1] = pow(fact[p - 1], p - 2, p)
        for i in range(p - 1, 0, -1):
            inv_fact[i - 1] = inv_fact[i] * i % p
        self.fact = fact
        self.inv_fact = inv_fact

    def small_ncr(self, n, r):
        if r < 0 or r > n:
            return 0
        p = self.p
        return self.fact[n] * self.inv_fact[r] % p * self.inv_fact[n - r] % p

    def ncr(self, n, r):
        if r < 0 or r > n:
            return 0
        p = self.p
        ans = 1
        while n > 0 or r > 0:
            ni = n % p
            ri = r % p
            if ri > ni:
                return 0
            ans = ans * self.small_ncr(ni, ri) % p
            n //= p
            r //= p
        return ans


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    mode = next(data, None)
    if mode is None:
        return
    if mode == 1:
        # Mode 1: CRT on k pairs (r_i, m_i)
        k = next(data)
        congs = [(next(data), next(data)) for _ in range(k)]
        res = crt_system(congs)
        sys.stdout.write("-1\n" if res is None else f"{res[0]} {res[1]}\n")
    else:
        # Mode 2: Lucas C(n, r) mod prime p for q queries
        p = next(data)
        q = next(data)
        lc = LucasComb(p)
        out = [str(lc.ncr(next(data), next(data))) for _ in range(q)]
        sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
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

- **Assuming moduli are pairwise coprime:** Standard textbook CRT formulas $x = \sum a_i M_i y_i \bmod M$ crash or produce wrong answers when $\gcd(m_i, m_j) > 1$. Always use the general pairwise Extended-Euclid merge (`crt_pair`).
- **Negative input remainders:** Normalize `r1 %= m1` and `r2 %= m2` up front so all arithmetic stays non-negative and consistent.
- **LCM growth in large CRT systems:** Merging 50 congruences with coprime moduli up to $10^9$ can make `lcm` reach $10^{450}$! Python handles bigints automatically, while in C++ you must watch whether the problem guarantees $\operatorname{lcm} \le 10^{18}$ (or asks for the answer modulo another number, which requires Garner's algorithm).
- **Applying Lucas's Theorem to a composite modulus:** Lucas's Theorem requires $p$ to be **prime**. For a squarefree composite modulus, factor it into primes, run Lucas per prime, and merge with CRT; for prime powers $p^e$ ($e \ge 2$), you need Granville's generalization (Lucas for prime powers).
- **Zero-answer short circuit in Lucas:** Stopping as soon as `ri > ni` immediately returns `0` without wasting extra divisions.

---

## 6. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Merge two congruences (`crt_pair`) | $O(\log \min(m_1, m_2))$ | $O(1)$ |
| Solve $k$-congruence CRT system | $O(k \log L)$ | $O(1)$ |
| Lucas Precomputation (prime $p$) | $O(p)$ | $O(p)$ |
| Lucas Query $\binom{n}{r} \bmod p$ | $O(\log_p n)$ | $O(1)$ |
| $\binom{n}{r} \bmod 2$ (`(r & n) == r`) | $O(1)$ | $O(1)$ |
