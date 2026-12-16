# Divisor Block Sums and the Dirichlet Hyperbola Method

Many number-theory problems ask you to evaluate sums over divisors up to $n = 10^{12}$, such as the sum of divisor counts $\sum_{k=1}^{n} d(k) = \sum_{i=1}^{n} \lfloor n / i \rfloor$, the sum of divisor sums $\sum_{k=1}^{n} \sigma(k) = \sum_{i=1}^{n} i \lfloor n / i \rfloor$, or the sum of remainders $\sum_{i=1}^{n} (n \bmod i)$. An $O(n)$ loop times out immediately at $n = 10^{12}$, yet the **Harmonic Lemma** groups identical quotients into at most $2\sqrt{n}$ contiguous blocks, computing the exact sum in **$O(\sqrt{n})$**!

---

## 1. The Harmonic Lemma ($\le 2\sqrt{n}$ Distinct Quotients)

**Theorem:** As $i$ ranges over $1, 2, \dots, n$, the floor quotient $q = \lfloor n / i \rfloor$ takes **at most $2\lfloor \sqrt{n} \rfloor$ distinct values**.

**Proof:** Split the range of $i$ at $S = \lfloor \sqrt{n} \rfloor$:
1. **Small divisors ($1 \le i \le S$):** There are only $S$ distinct values of $i$, so $\lfloor n / i \rfloor$ can take at most $S$ distinct values here.
2. **Large divisors ($i > S$):** Since $i \ge S + 1 > \sqrt{n}$, the quotient satisfies:
   $$1 \le \left\lfloor \frac{n}{i} \right\rfloor \le \left\lfloor \frac{n}{\sqrt{n}} \right\rfloor = \lfloor \sqrt{n} \rfloor = S$$
   Because the quotient is a positive integer in $\{1, 2, \dots, S\}$, it can take at most $S$ distinct values here too.

Combining both halves gives at most $S + S = 2\lfloor \sqrt{n} \rfloor$ distinct values! (More tightly, at most $2\lfloor \sqrt{n} \rfloor$ — or $2\lfloor \sqrt{n} \rfloor - 1$ when $\lfloor n / S \rfloor = S$.)

---

## 2. Jumping Block by Block in $O(\sqrt{n})$

For a fixed quotient $q = \lfloor n / l \rfloor \ge 1$, which indices $i \ge l$ share the **exact same** quotient $\lfloor n / i \rfloor = q$?

$$\left\lfloor \frac{n}{i} \right\rfloor = q \iff q \le \frac{n}{i} < q + 1 \iff \frac{n}{q + 1} < i \le \frac{n}{q}$$

Therefore, the rightmost index sharing quotient $q$ is:

$$r = \left\lfloor \frac{n}{q} \right\rfloor = \left\lfloor \frac{n}{\lfloor n / l \rfloor} \right\rfloor$$

Every $i \in [l, r]$ has $\lfloor n / i \rfloor = q$! So instead of stepping $l \leftarrow l + 1$, process the entire block $[l, r]$ in $O(1)$ and jump straight to $l \leftarrow r + 1$:

- **Sum of divisor counts:** $\sum_{i=1}^{n} \lfloor n / i \rfloor = \sum_{\text{blocks } [l, r]} (r - l + 1) \cdot q$.
- **Sum of divisors (CSES *Sum of Divisors*):** $\sum_{k=1}^{n} \sigma(k) = \sum_{i=1}^{n} i \lfloor n / i \rfloor$:
  On block $[l, r]$, the contribution is $q \cdot \sum_{i=l}^{r} i = q \cdot \frac{(l + r)(r - l + 1)}{2}$.
- **Sum of remainders:** $\sum_{i=1}^{n} (n \bmod i) = n^2 - \sum_{i=1}^{n} i \lfloor n / i \rfloor$.
- **General prefix-weighted sum** $\sum_{i=1}^{n} f(i) \lfloor n / i \rfloor$: if prefix sums $F(x) = \sum_{i=1}^{x} f(i)$ are known in $O(1)$, each block contributes $q \cdot \bigl(F(r) - F(l - 1)\bigr)$.
- **2D / multi-variable floor blocks** (e.g., $\sum_{i=1}^{\min(n, m)} \lfloor n / i \rfloor \lfloor m / i \rfloor$): jump to $r = \min\bigl(\lfloor n / \lfloor n / l \rfloor \rfloor,\ \lfloor m / \lfloor m / l \rfloor \rfloor\bigr)$, which still takes at most $2\sqrt{n} + 2\sqrt{m} = O(\sqrt{n} + \sqrt{m})$ blocks!

---

## 3. The Dirichlet Hyperbola Method

Consider the **Dirichlet convolution** $(f * g)(k) = \sum_{xy = k} f(x) g(y)$. Summing over all $1 \le k \le n$ counts every integer lattice point $(x, y)$ in the first quadrant under the hyperbola $xy \le n$:

$$\sum_{k=1}^{n} (f * g)(k) = \sum_{xy \le n} f(x) g(y)$$

Split the region $xy \le n$ into two overlapping strips along $S = \lfloor \sqrt{n} \rfloor$:
- Region $A$: $1 \le x \le S$, with $1 \le y \le \lfloor n / x \rfloor$,
- Region $B$: $1 \le y \le S$, with $1 \le x \le \lfloor n / y \rfloor$,
- Overlap $A \cap B$: the square $1 \le x \le S,\ 1 \le y \le S$.

By Inclusion-Exclusion on lattice points under the hyperbola ($F(t) = \sum_{i=1}^{t} f(i)$ and $G(t) = \sum_{i=1}^{t} g(i)$):

$$\sum_{k=1}^{n} (f * g)(k) = \sum_{x=1}^{S} f(x)\, G\!\left(\left\lfloor \frac{n}{x} \right\rfloor\right) + \sum_{y=1}^{S} g(y)\, F\!\left(\left\lfloor \frac{n}{y} \right\rfloor\right) - F(S)\, G(S)$$

### Magical Special Case: $f = g = 1$ (Divisor Counting Function $d = 1 * 1$)
Here $F(t) = G(t) = t$, so the hyperbola formula collapses to an even faster $O(\sqrt{n})$ loop with half the iterations and zero division jumps:

$$\sum_{k=1}^{n} d(k) = \sum_{i=1}^{n} \left\lfloor \frac{n}{i} \right\rfloor = 2 \sum_{x=1}^{\lfloor \sqrt{n} \rfloor} \left\lfloor \frac{n}{x} \right\rfloor - \lfloor \sqrt{n} \rfloor^2$$

Notice how clean that is: for $n = 10^{12}$, it executes just $10^6$ additions and integer divisions — with NO extra logic! And for general convolutions (like $f = \mu, g = \text{id}$ for $\sum \varphi(k)$ or $f = 1, g = \text{id}$ for $\sum \sigma(k)$), the exact same hyperbola formula applies directly.

---

## 4. Worked Dry Run: $n = 12$

### Method 1: Block Jumping for $\sum_{i=1}^{12} \lfloor 12 / i \rfloor$ and $\sum_{i=1}^{12} i \lfloor 12 / i \rfloor$

| Block $[l, r]$ | $q = \lfloor 12 / l \rfloor$ | $r = \lfloor 12 / q \rfloor$ | Length $r - l + 1$ | $\Delta \sum d(k)$ | Sum of $i$ in $[l, r]$ | $\Delta \sum \sigma(k)$ |
|---|---|---|---|---|---|---|
| `[1, 1]` | 12 | 1 | 1 | $1 \times 12 = 12$ | 1 | $12 \times 1 = 12$ |
| `[2, 2]` | 6 | 2 | 1 | $1 \times 6 = 6$ | 2 | $6 \times 2 = 12$ |
| `[3, 3]` | 4 | 3 | 1 | $1 \times 4 = 4$ | 3 | $4 \times 3 = 12$ |
| `[4, 4]` | 3 | 4 | 1 | $1 \times 3 = 3$ | 4 | $3 \times 4 = 12$ |
| `[5, 6]` | 2 | 6 | 2 | $2 \times 2 = 4$ | $5 + 6 = 11$ | $2 \times 11 = 22$ |
| `[7, 12]` | 1 | 12 | 6 | $6 \times 1 = 6$ | $57$ | $1 \times 57 = 57$ |

Totals: $\sum_{k=1}^{12} d(k) = 12 + 6 + 4 + 3 + 4 + 6 = \mathbf{35}$, and $\sum_{k=1}^{12} \sigma(k) = 12 + 12 + 12 + 12 + 22 + 57 = \mathbf{127}$.
Only **6 blocks** ($6 \le 2\lfloor \sqrt{12} \rfloor = 6$) instead of 12 steps!

### Method 2: Dirichlet Hyperbola Check ($S = \lfloor \sqrt{12} \rfloor = 3$)
$$2 \bigl(\lfloor 12/1 \rfloor + \lfloor 12/2 \rfloor + \lfloor 12/3 \rfloor\bigr) - 3^2 = 2(12 + 6 + 4) - 9 = 44 - 9 = \mathbf{35}$$
Only **3 iterations**!

---

## 5. Clean Python Implementation

Computes $\sum_{k=1}^{n} d(k)$ via the hyperbola method, $\sum_{k=1}^{n} \sigma(k) \bmod (10^9 + 7)$ via divisor block sums, and $\sum_{i=1}^{m} (n \bmod i) \bmod (10^9 + 7)$ (handling $m > n$ cleanly!).

```python
import math
import sys

MOD = 1_000_000_007
INV2 = (MOD + 1) // 2


def sum_divisor_counts_hyperbola(n):
    """Exact sum_{k=1..n} d(k) = sum_{i=1..n} floor(n / i) in O(sqrt(n))."""
    s = math.isqrt(n)
    total = 0
    for x in range(1, s + 1):
        total += n // x
    return 2 * total - s * s


def sum_of_divisors_mod(n, mod=MOD):
    """
    Compute sum_{k=1..n} sigma(k) = sum_{i=1..n} i * floor(n / i) modulo mod
    in O(sqrt(n)) via divisor block jumping.
    """
    inv2 = (mod + 1) // 2  # valid for any odd mod (like 10^9 + 7)
    ans = 0
    l = 1
    while l <= n:
        q = n // l
        r = n // q
        # Sum of integers in [l, r]: (l + r) * (r - l + 1) / 2
        count = (r - l + 1) % mod
        pair_sum = (l + r) % mod
        arith_sum = pair_sum * count % mod * inv2 % mod
        ans = (ans + (q % mod) * arith_sum) % mod
        l = r + 1
    return ans


def sum_of_remainders_mod(n, m, mod=MOD):
    """
    Compute sum_{i=1..m} (n mod i) modulo mod in O(sqrt(n)).
    Note: for i > n, n mod i == n.
    """
    inv2 = (mod + 1) // 2
    total = (n % mod) * (m % mod) % mod
    limit = min(n, m)
    subtract = 0
    l = 1
    while l <= limit:
        q = n // l
        r = min(limit, n // q)
        count = (r - l + 1) % mod
        pair_sum = (l + r) % mod
        arith_sum = pair_sum * count % mod * inv2 % mod
        subtract = (subtract + (q % mod) * arith_sum) % mod
        l = r + 1
    return (total - subtract) % mod


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    # Default outputs: sum of divisor counts (exact) and sum of divisors (mod 10^9+7)
    sys.stdout.write(
        f"{sum_divisor_counts_hyperbola(n)} {sum_of_divisors_mod(n)}\n"
    )


if __name__ == "__main__":
    main()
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

- **Forgetting to clamp `r = min(limit, n // q)` when summing up to $m < n$:** If the loop upper bound is $m < n$, `n // q` can exceed $m$ on the final block and overshoot the sum. Always clamp `r` to `min(limit, n // q)`.
- **Division by zero when $l > n$:** In $\sum_{i=1}^{m} (n \bmod i)$ when $m > n$, for $i > n$ we have $q = \lfloor n / i \rfloor = 0$, so `n // q` would raise `ZeroDivisionError`! Handle `i > n` separately (each contributes `n`) and loop only up to `min(n, m)`.
- **Using `INV2` with an even modulus:** `(mod + 1) // 2` is only $2^{-1} \bmod \text{mod}$ when `mod` is odd. If `mod` can be even, divide the even factor among `(l + r)` and `(r - l + 1)` by `2` BEFORE taking `% mod`!
- **Floating-point `sqrt` precision loss:** Never use `int(n ** 0.5)` for $n \ge 10^{15}$; always use exact `math.isqrt(n)`.
- **Off-by-one on empty range $n = 0$:** Return `0` cleanly when $n = 0$.

---

## 7. Complexity Summary

| Method | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Naive sum $\sum_{i=1}^{n} \lfloor n / i \rfloor$ | $O(n)$ | $O(1)$ | TLE for $n > 10^8$ |
| Divisor Block Jumping (1D) | $O(\sqrt{n})$ | $O(1)$ | $\le 2\sqrt{n}$ blocks |
| 2D Block Jumping ($\lfloor n/i \rfloor, \lfloor m/i \rfloor$) | $O(\sqrt{n} + \sqrt{m})$ | $O(1)$ | $\le 2(\sqrt{n} + \sqrt{m})$ blocks |
| Dirichlet Hyperbola ($\sum_{k=1}^n d(k)$) | $O(\sqrt{n})$ | $O(1)$ | Exactly $\lfloor \sqrt{n} \rfloor$ iterations |
