# Chinese remainders and Lucas

Two ways to take a problem about one awkward modulus and turn it into several easy ones.

## 1. Combining Two Remainders

You know that $x$ leaves remainder $r_1$ when divided by $m_1$, and $r_2$ when divided by $m_2$. Write $x = r_1 + m_1 k$. Then $k$ must satisfy

$$m_1 k \equiv r_2 - r_1 \pmod{m_2}$$

Let $g = \gcd(m_1, m_2)$. If $g$ does not divide $r_2 - r_1$, there is no answer. Otherwise divide everything by $g$, and find $k$ with the modular inverse of $\frac{m_1}{g}$ modulo $\frac{m_2}{g}$. The answer is unique modulo $\text{lcm}(m_1, m_2)$.

To combine many remainders, merge them one at a time.

The program reads $n$ pairs, remainder then modulus. It prints the smallest $x \ge 0$ and the combined modulus, or -1.

```python
import sys
from math import gcd


def main():
    data = list(map(int, sys.stdin.read().split()))
    r, m = 0, 1                          # x = r (mod m) so far
    for i in range(data[0]):
        r2, m2 = data[1 + 2 * i], data[2 + 2 * i]
        g = gcd(m, m2)
        if (r2 - r) % g:
            print(-1)
            return
        step = m2 // g
        k = (r2 - r) // g * pow(m // g, -1, step) % step
        r += m * k
        m *= step
    print(r, m)


main()
```

Example input:

```text
3
2 3
3 5
2 7
```

Example output:

```text
23 105
```

The extended Euclidean algorithm finds the inverse. Do not use Fermat's little theorem here, because the moduli are usually not prime.

## 2. Big Moduli Split into Primes

When you need an answer modulo $M = p_1 p_2 \cdots p_k$, with different primes, solve the problem modulo each prime and combine the results. Modulo a prime you can divide, which makes binomial coefficients easy.

## 3. Lucas's Theorem

Factorials stop working when $n \ge p$, because $n!$ is then zero modulo $p$. Lucas's theorem fixes that for a small prime $p$. Write $n$ and $k$ in base $p$, with digits $n_i$ and $k_i$:

$$\binom{n}{k} \equiv \prod_i \binom{n_i}{k_i} \pmod p$$

A digit pair with $k_i > n_i$ makes the whole product zero. Precompute factorials up to $p - 1$, then each query takes $O(\log_p n)$.

## 4. Practical Advice

- Products of two values below $10^{18}$ overflow 64 bits. In C++ use `__int128` for them, or keep the combined modulus below about $10^9$.
- Make remainders non-negative right after every subtraction.
- Merging $n$ pairs takes $O(n \log M)$.
