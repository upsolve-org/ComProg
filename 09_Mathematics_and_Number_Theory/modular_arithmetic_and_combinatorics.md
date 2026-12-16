# Modular Arithmetic and Combinatorics

Counting problems in competitive programming almost always ask for answers modulo a large prime $P$ (commonly $10^9 + 7$ or $998244353 = 119 \cdot 2^{23} + 1$). Mastering modular exponentiation, linear-time factorial precomputation, and the four core combinatorial frameworks — Stars and Bars, Catalan numbers, Inclusion-Exclusion, and Derangements — covers the vast majority of Gold/Platinum counting problems.

---

## 1. Binary Exponentiation and Fermat's Little Theorem

### Binary Exponentiation ($O(\log e)$)
To compute $a^e \bmod m$, decompose $e$ in binary:

$$a^e = \begin{cases} 1 \bmod m & e = 0 \\ \bigl(a^2\bigr)^{e/2} \bmod m & e \text{ even} \\ a \cdot \bigl(a^2\bigr)^{(e-1)/2} \bmod m & e \text{ odd} \end{cases}$$

Each bit of $e$ requires at most two modular multiplications, taking $O(\log e)$ time even for $e = 10^{18}$. In Python, built-in `pow(a, e, m)` runs binary exponentiation in compiled C and is far faster than a Python loop.

### Fermat's Little Theorem
If $P$ is **prime** and $P \nmid a$, then:

$$a^{P - 1} \equiv 1 \pmod P \implies a^{-1} \equiv a^{P - 2} \pmod P$$

Because $(a / b) \bmod P = (a \cdot b^{-1}) \bmod P$, division modulo a prime reduces to multiplication by `pow(b, P - 2, P)`. (Remember: if $P$ is composite, Fermat's Little Theorem does NOT hold — use Extended Euclid or `pow(b, -1, m)` when $\gcd(b, m) = 1$.)

---

## 2. $O(N)$ Factorial and Inverse Factorial Precomputation

Computing $\binom{n}{r} = \frac{n!}{r!(n-r)!} \bmod P$ for $Q$ queries up to $N = 10^6$:
- Computing `pow(fact[i], P - 2, P)` separately for every $i$ takes $O(N \log P)$.
- **Better ($O(N)$ with only ONE modular inverse!):**
  1. Forward pass: `fact[i] = fact[i - 1] * i % P` for $i = 1 \dots N$.
  2. Single inverse at the top: `inv_fact[N] = pow(fact[N], P - 2, P)`.
  3. Backward pass using $(i - 1)!^{-1} = i!^{-1} \cdot i$:
     $$\text{inv\_fact}[i - 1] = \text{inv\_fact}[i] \cdot i \bmod P \qquad (i = N, N-1, \dots, 1)$$

Then every binomial query $\binom{n}{r} \bmod P$ runs in **$O(1)$**:
$$\binom{n}{r} = \text{fact}[n] \cdot \text{inv\_fact}[r] \bmod P \cdot \text{inv\_fact}[n - r] \bmod P$$
(returning `0` whenever $r < 0$ or $r > n$).

---

## 3. Core Combinatorial Identities

### Stars and Bars
- **Non-negative integer solutions** to $x_1 + x_2 + \dots + x_k = n$ ($x_i \ge 0$): place $k - 1$ dividers ("bars") among $n$ identical items ("stars"):
  $$\binom{n + k - 1}{k - 1}$$
- **Positive integer solutions** ($x_i \ge 1$): substitute $y_i = x_i - 1 \ge 0$ so $\sum y_i = n - k$:
  $$\binom{n - 1}{k - 1}$$
- **General lower bounds** ($x_i \ge L_i$): substitute $y_i = x_i - L_i \ge 0$ and replace $n$ with $n' = n - \sum L_i$.

### Catalan Numbers
The $n$-th **Catalan number** $C_n$ counts:
- Valid parenthesis sequences of $n$ pairs `(` and `)`,
- Monotone grid paths from $(0, 0)$ to $(n, n)$ that never cross above the diagonal $y = x$,
- Rooted full binary trees with $n$ internal nodes (or triangulations of a convex $(n + 2)$-gon).

By **Andre's Reflection Principle**, every invalid path from $(0, 0)$ to $(n, n)$ hits the forbidden line $y = x + 1$; reflecting the prefix before the first touch bijects invalid paths with ALL paths from $(-1, 1)$ to $(n, n)$ (which have $n + 1$ right steps and $n - 1$ up steps):

$$C_n = \binom{2n}{n} - \binom{2n}{n - 1} = \frac{1}{n + 1} \binom{2n}{n}$$

First terms: $C_0 = 1, C_1 = 1, C_2 = 2, C_3 = 5, C_4 = 14, C_5 = 42, C_6 = 132$.

### Inclusion-Exclusion Principle (PIE)
For finite sets $A_1, \dots, A_m$ inside a universe $U$, the number of elements avoiding ALL bad properties $A_i$ is:

$$\left|U \setminus \bigcup_{i=1}^m A_i\right| = \sum_{S \subseteq \{1,\dots,m\}} (-1)^{|S|} \left|\bigcap_{i \in S} A_i\right|$$

**Classic example (Stars & Bars with upper bounds):** Count $x_1 + \dots + x_k = n$ with $0 \le x_i \le U_i$. Let $A_i$ be the bad event $x_i \ge U_i + 1$. For any subset $S$, forcing $x_i \ge U_i + 1$ for $i \in S$ just shifts the remaining sum to $n - \sum_{i \in S} (U_i + 1)$ and applies Stars & Bars! When all $U_i = U$ are equal, identical subset sizes collapse into a single $O(k)$ sum:
$$\sum_{j=0}^{k} (-1)^j \binom{k}{j} \binom{n - j(U + 1) + k - 1}{k - 1}$$

### Derangements ($!n$ or $D_n$)
A **derangement** is a permutation of $\{1, \dots, n\}$ with **no fixed points** ($\pi(i) \ne i$ for all $i$). Applying PIE with $A_i = \{\pi : \pi(i) = i\}$ (since $|\bigcap_{i \in S} A_i| = (n - |S|)!$):

$$D_n = \sum_{k=0}^{n} (-1)^k \binom{n}{k} (n - k)! = n! \sum_{k=0}^{n} \frac{(-1)^k}{k!}$$

Equivalently, in $O(N)$ DP with base cases $D_0 = 1, D_1 = 0$:
$$D_n = (n - 1)(D_{n-1} + D_{n-2})$$
(Element 1 goes to some position $j \in \{2,\dots,n\}$: either $j$ goes to $1$, leaving $D_{n-2}$ ways for the remaining $n - 2$ elements, or $j$ does NOT go to $1$, leaving $D_{n-1}$ ways!)
First terms: $D_0 = 1, D_1 = 0, D_2 = 1, D_3 = 2, D_4 = 9, D_5 = 44$.

---

## 4. Worked Dry Run: Bounded Stars and Bars via PIE

Count integer solutions to $x_1 + x_2 + x_3 = 6$ with $0 \le x_i \le 3$.
Here $k = 3, n = 6, U = 3$, so violating an upper bound means $x_i \ge 4$:

- $j = 0$ (no bounds violated): $+\binom{3}{0} \binom{6 + 3 - 1}{2} = 1 \cdot \binom{8}{2} = +28$.
- $j = 1$ (one variable $\ge 4$, remaining sum $6 - 4 = 2$): $-\binom{3}{1} \binom{2 + 3 - 1}{2} = -3 \cdot \binom{4}{2} = -18$.
- $j = 2$ (two variables $\ge 4$, remaining sum $6 - 8 = -2 < 0$): $0$.

Total valid solutions: $28 - 18 = \mathbf{10}$.
Verify by symmetry ($y_i = 3 - x_i \ge 0 \implies y_1 + y_2 + y_3 = 9 - 6 = 3$): $\binom{3 + 3 - 1}{2} = \binom{5}{2} = 10$. Exact match!

---

## 5. Clean Python Implementation

Reusable $O(N)$ combinatorics toolkit supporting $nCr$, $nPr$, Stars and Bars, Catalan numbers, Derangements, and bounded sum PIE modulo $10^9 + 7$.

```python
import sys

MOD = 1_000_000_007


class Comb:
    def __init__(self, max_n, mod=MOD):
        self.mod = mod
        self.max_n = max_n
        fact = [1] * (max_n + 1)
        for i in range(1, max_n + 1):
            fact[i] = fact[i - 1] * i % mod

        inv_fact = [1] * (max_n + 1)
        inv_fact[max_n] = pow(fact[max_n], mod - 2, mod)
        for i in range(max_n, 0, -1):
            inv_fact[i - 1] = inv_fact[i] * i % mod

        self.fact = fact
        self.inv_fact = inv_fact

    def ncr(self, n, r):
        if r < 0 or r > n:
            return 0
        return self.fact[n] * self.inv_fact[r] % self.mod * self.inv_fact[n - r] % self.mod

    def npr(self, n, r):
        if r < 0 or r > n:
            return 0
        return self.fact[n] * self.inv_fact[n - r] % self.mod

    def stars_and_bars(self, n, k):
        """Solutions to x_1 + ... + x_k = n with x_i >= 0."""
        if n < 0 or k <= 0:
            return 1 if (n == 0 and k == 0) else 0
        return self.ncr(n + k - 1, k - 1)

    def catalan(self, n):
        """n-th Catalan number C_n = C(2n, n) / (n + 1) mod P."""
        if n < 0:
            return 0
        inv_n1 = self.inv_fact[n + 1] * self.fact[n] % self.mod
        return self.ncr(2 * n, n) * inv_n1 % self.mod

    def derangements_table(self, n):
        """Return D[0..n] where D[i] = number of derangements of i elements."""
        d = [0] * (n + 1)
        d[0] = 1
        for i in range(2, n + 1):
            d[i] = (i - 1) * (d[i - 1] + d[i - 2]) % self.mod
        return d

    def bounded_sum_ways(self, n, k, upper):
        """Solutions to x_1 + ... + x_k = n with 0 <= x_i <= upper."""
        ans = 0
        step = upper + 1
        for j in range(k + 1):
            rem = n - j * step
            if rem < 0:
                break
            term = self.ncr(k, j) * self.stars_and_bars(rem, k) % self.mod
            if j & 1:
                ans = (ans - term) % self.mod
            else:
                ans = (ans + term) % self.mod
        return ans


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    q = next(data, None)
    if q is None:
        return
    queries = [(next(data), next(data)) for _ in range(q)]
    max_n = max((n for n, _ in queries), default=0)
    comb = Comb(max_n)
    out = [str(comb.ncr(n, r)) for n, r in queries]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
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

- **Table size too small for Catalan or Stars & Bars:** Computing `catalan(N)` needs `fact[2 * N]` (not `fact[N]`), and `stars_and_bars(N, K)` needs `fact[N + K - 1]`. Always size `Comb` to the maximum index you will ever pass to `ncr`.
- **Dividing by $0 \bmod P$ when $n \ge P$:** Fermat's inverse `pow(fact[N], P - 2, P)` breaks if $N \ge P$ because $P \mid N!$, making `fact[N] % P == 0`! When $n \ge P$, switch to Lucas's Theorem.
- **Modular exponent of an exponent:** To compute $a^{(b^c)} \bmod P$ for prime $P$, reduce the exponent $b^c$ modulo **$P - 1$** (by Fermat's Little Theorem, when $P \nmid a$), NOT modulo $P$! Also watch the edge case $a \equiv 0 \pmod P$ with $b^c = 0$ ($0^0 = 1$).
- **Forgetting out-of-bounds guards in `ncr(n, r)`:** PIE loops frequently evaluate `ncr` with negative arguments (`rem < 0`); returning `0` cleanly for `r < 0 or r > n` prevents negative indexing bugs in Python!

---

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Binary Exponentiation (`pow(a, e, m)`) | $O(\log e)$ | $O(1)$ |
| `fact` + `inv_fact` Precomputation up to $N$ | $O(N + \log P)$ | $O(N)$ |
| Binomial $\binom{n}{r}$, Permutations $P(n, r)$, Catalan $C_n$ | $O(1)$ | $O(1)$ |
| Derangements Table $D_0 \dots D_N$ | $O(N)$ | $O(N)$ |
| Bounded Stars & Bars (equal upper bound $U$) | $O(\min(k, n / (U + 1)))$ | $O(1)$ |
