# Primes, Sieves, and Deterministic Miller-Rabin

Prime numbers are the atoms of integer arithmetic: by the Fundamental Theorem of Arithmetic, every integer $n \ge 2$ factors uniquely into primes $n = p_1^{e_1} p_2^{e_2} \cdots p_k^{e_k}$. In competitive programming, your choice of prime algorithm depends sharply on the scale of $N$:

- **$N \le 10^7$ (all primes / many factorizations):** Sieve of Eratosthenes or Linear Sieve with Smallest Prime Factor (SPF).
- **$L, R \le 10^{12}$ with $R - L \le 10^6$:** Segmented Sieve.
- **$N \le 10^{18}$ (single primality checks):** Deterministic 64-bit Miller-Rabin.

---

## 1. Sieve of Eratosthenes ($O(N \log \log N)$)

To find all primes up to $N$, initialize `is_prime = bytearray([1]) * (N + 1)` with `0` and `1` cleared. For each prime $p \le \sqrt{N}$, cross out multiples starting at **$p^2$**:

$$p^2,\ p^2 + p,\ p^2 + 2p,\ \dots \le N$$

**Why start at $p^2$?** Any composite multiple $k \cdot p$ with $2 \le k < p$ has a prime factor $\le k < p$, so it was ALREADY crossed out by an earlier prime.

**Why $O(N \log \log N)$?** The total number of crossings is:
$$\sum_{p \le \sqrt{N}} \frac{N}{p} \approx N \ln \ln N$$
by Mertens' second theorem. In Python, using `bytearray` and C-level slice assignment `is_prime[p * p : n + 1 : p] = bytes(((n - p * p) // p) + 1)` runs **10–20x faster** than an explicit Python `for` loop — sieving $N = 10^7$ in under 0.15 seconds!

---

## 2. Linear Sieve and Smallest Prime Factor (SPF)

The Sieve of Eratosthenes crosses composites like $30 = 2 \times 3 \times 5$ three times. The **Linear Sieve (Euler's Sieve)** crosses every composite **exactly once** via its **smallest prime factor** $\text{spf}[x]$ in true **$O(N)$** time:

Maintain a list `primes` and array `spf[0..N]`. For $i = 2 \dots N$:
1. If `spf[i] == 0`: `i` is prime, so set `spf[i] = i` and append `i` to `primes`.
2. For each prime $p \in \text{primes}$:
   - If $p > \text{spf}[i]$ or $i \cdot p > N$: **break**.
   - Set `spf[i * p] = p`.

**Proof every composite $m$ is marked once:** Write $m = p \cdot i$ where $p = \text{spf}(m)$ is the smallest prime factor of $m$. Then $p \le \text{spf}(i)$, so when the outer loop reaches $i$, the inner loop reaches $p$ before breaking and marks `spf[i * p] = p`. No other factorization $m = q \cdot j$ with $q > \text{spf}(j)$ can mark $m$ because the loop breaks immediately once $p > \text{spf}[j]$!

**$O(\log N)$ Factorization per Query:** Once `spf` is built, factor any $x \le N$ by repeatedly extracting `p = spf[x]` and dividing `x //= p` until `x == 1`. Because $x$ drops by at least a factor of $2$ each division, this takes at most $\lfloor \log_2 x \rfloor$ steps!

---

## 3. Segmented Sieve for $[L, R]$ up to $10^{12}$

Suppose you need all primes in $[L, R]$ where $1 \le L \le R \le 10^{12}$ and $R - L \le 10^6$. A regular sieve up to $10^{12}$ is impossible (terabytes of RAM), yet every composite in $[L, R]$ has a prime factor $\le \sqrt{R} \le 10^6$!

1. Sieve all **base primes** up to $\lfloor \sqrt{R} \rfloor$ in $O(\sqrt{R} \log \log R)$.
2. Allocate a window `seg = bytearray([1]) * (R - L + 1)` representing `[L, R]`.
3. For each base prime $p$:
   - Compute the first multiple of $p$ in $[L, R]$ that is at least $p^2$:
     $$\text{start} = \max\left(p^2,\ \left\lceil \frac{L}{p} \right\rceil \cdot p\right) = \max\bigl(p^2,\ ((L + p - 1) // p) \cdot p\bigr)$$
   - Cross out `seg[start - L : R - L + 1 : p]`.
4. Handle `L == 1` by setting `seg[0] = 0`.

Total time: $O(\sqrt{R} \log \log R + (R - L) \log \log R)$, memory: $O(\sqrt{R} + R - L)$.

---

## 4. Deterministic 64-Bit Miller-Rabin Primality Test

When $N \le 10^{18}$, even $O(\sqrt{N})$ trial division takes $10^9$ steps (TLE). **Miller-Rabin** tests primality in $O(k \log^3 N)$ (a few microseconds in Python!).

Write $n - 1 = d \cdot 2^s$ with $d$ odd. If $n$ is an odd prime and $a$ is not a multiple of $n$, Fermat's Little Theorem says $a^{n-1} \equiv 1 \pmod n$, and the only square roots of $1 \pmod n$ are $\pm 1$. Repeatedly taking square roots from $a^{d \cdot 2^s}$ downward implies either:

1. $a^d \equiv 1 \pmod n$, **or**
2. $a^{d \cdot 2^r} \equiv -1 \pmod n$ for some $0 \le r < s$.

If neither holds for some base $a$, then $a$ is a **witness** proving $n$ is composite.

**Deterministic 64-bit guarantee:** By Sinclair (2011), testing just the **7 bases** `{2, 325, 9375, 28178, 450775, 9780504, 1795265022}` (or the 12 prime bases `{2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}`) has **zero false positives** for ALL integers $n < 2^{64} \approx 1.84 \times 10^{19}$! And because Python's `pow(a, d, n)` uses arbitrary precision in C, there is zero risk of 64-bit overflow.

---

## 5. Worked Dry Run

### Linear Sieve up to $N = 12$
- `i = 2`: `spf[2] = 2`, `primes = [2]`. Mark `2*2 = 4` (`spf[4] = 2`).
- `i = 3`: `spf[3] = 3`, `primes = [2, 3]`. Mark `3*2 = 6` (`spf[6] = 2`), `3*3 = 9` (`spf[9] = 3`).
- `i = 4`: `spf[4] = 2`. Mark `4*2 = 8` (`spf[8] = 2`). Next prime `p = 3 > spf[4] = 2` -> **break!** (Crucially, `12` is NOT marked as `4 * 3`; it waits for `6 * 2`!)
- `i = 5`: `spf[5] = 5`, `primes = [2, 3, 5]`. Mark `5*2 = 10` (`spf[10] = 2`). `5*3 = 15 > 12` -> break.
- `i = 6`: `spf[6] = 2`. Mark `6*2 = 12` (`spf[12] = 2`). `p = 3 > spf[6] = 2` -> break.

Every composite in `[2..12]` (`4, 6, 8, 9, 10, 12`) was touched **exactly once**, and factoring `12` follows `12 -> 6 -> 3 -> 1` yielding `2 * 2 * 3`.

### Miller-Rabin on $n = 341$ (a base-2 Fermat pseudoprime: $2^{340} \equiv 1 \pmod{341}$, yet $341 = 11 \times 31$)
- $n - 1 = 340 = 85 \cdot 2^2$ ($d = 85, s = 2$).
- Test base $a = 2$:
  - $x = 2^{85} \bmod 341 = 32 \notin \{1, 340\}$.
  - Square ($r = 1$): $x = 32^2 \bmod 341 = 1024 \bmod 341 = 1 \ne 340$!
  - We reached $1$ from $32 \not\equiv \pm 1 \pmod{341}$ — a non-trivial square root of $1$! Miller-Rabin catches $341$ immediately on the very first base $a = 2$.

---

## 6. Clean Python Implementation

Includes fast Eratosthenes sieve, Linear Sieve with SPF factorization, Segmented Sieve for $[L, R] \le 10^{12}$, and Deterministic 64-bit Miller-Rabin.

```python
import math
import sys


def sieve_eratosthenes(n):
    """Fast O(N log log N) sieve using bytearray slicing."""
    if n < 2:
        return []
    is_prime = bytearray([1]) * (n + 1)
    is_prime[0] = is_prime[1] = 0
    limit = math.isqrt(n)
    for p in range(2, limit + 1):
        if is_prime[p]:
            start = p * p
            count = ((n - start) // p) + 1
            is_prime[start : n + 1 : p] = bytes(count)
    return [i for i in range(2, n + 1) if is_prime[i]]


def linear_sieve_spf(n):
    """O(N) Linear Sieve returning (primes, spf)."""
    spf = [0] * (n + 1)
    primes = []
    for i in range(2, n + 1):
        if spf[i] == 0:
            spf[i] = i
            primes.append(i)
        si = spf[i]
        for p in primes:
            ip = i * p
            if p > si or ip > n:
                break
            spf[ip] = p
    return primes, spf


def factorize_spf(x, spf):
    """O(log x) prime factorization returning list of (prime, exponent)."""
    factors = []
    while x > 1:
        p = spf[x]
        cnt = 0
        while x % p == 0:
            x //= p
            cnt += 1
        factors.append((p, cnt))
    return factors


def segmented_sieve(L, R):
    """All primes in [L, R] for 1 <= L <= R <= 10^12, R - L <= 10^6."""
    if R < 2:
        return []
    L = max(L, 2)
    base_primes = sieve_eratosthenes(math.isqrt(R))
    size = R - L + 1
    seg = bytearray([1]) * size
    for p in base_primes:
        start = max(p * p, ((L + p - 1) // p) * p)
        if start <= R:
            offset = start - L
            count = ((R - start) // p) + 1
            seg[offset : size : p] = bytes(count)
    return [L + i for i in range(size) if seg[i]]


def is_prime_64(n):
    """Deterministic Miller-Rabin primality test for all 0 <= n < 2^64."""
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n == p:
            return True
        if n % p == 0:
            return False

    # Write n - 1 = d * 2^s with d odd
    d = n - 1
    s = (d & -d).bit_length() - 1
    d >>= s

    # Deterministic witness set for all n < 2^64 (Sinclair 2011)
    for a in (2, 325, 9375, 28178, 450775, 9780504, 1795265022):
        a %= n
        if a == 0:
            continue
        x = pow(a, d, n)
        if x == 1 or x == n - 1:
            continue
        for _ in range(s - 1):
            x = (x * x) % n
            if x == n - 1:
                break
        else:
            return False
    return True


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    q = next(data, None)
    if q is None:
        return
    out = []
    for _ in range(q):
        x = next(data)
        out.append("PRIME" if is_prime_64(x) else "COMPOSITE")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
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

- **Forgetting `L = 1` in Segmented Sieve:** `1` is NOT prime, and no prime $p \ge 2$ crosses out `1` when starting from $\max(p^2, \lceil L/p \rceil p)$. Always clamp `L = max(L, 2)`.
- **Marking a prime itself in Segmented Sieve:** If `L <= p`, computing `((L + p - 1) // p) * p` yields `p` itself! Taking `max(p * p, ...)` prevents accidentally marking prime `p` as composite.
- **Miller-Rabin base `a >= n`:** For small $n$, bases like `325` or `1795265022` can be multiples of $n$, giving `a % n == 0` which would falsely flag a prime as composite. Always take `a %= n` and `if a == 0: continue`.
- **Using `int(n ** 0.5)` for $n > 2^{53}$:** Floating-point `sqrt` loses precision around $10^{16}$. Always use exact integer `math.isqrt(n)`.
- **Linear sieve memory in Python:** A Python list of $10^7$ integers uses ~80 MB (and ~300 MB with Python int objects); for pure primality up to $10^7$, `bytearray` Eratosthenes uses only 10 MB and runs faster in Python.

---

## 8. Complexity Summary

| Algorithm | Time Complexity | Space Complexity | Practical Range |
|---|---|---|---|
| Trial Division | $O(\sqrt{N})$ | $O(1)$ | Single $N \le 10^{12}$ |
| Sieve of Eratosthenes | $O(N \log \log N)$ | $O(N)$ bytes | $N \le 10^7$ |
| Linear Sieve + SPF Table | $O(N)$ build, $O(\log N)$ factor | $O(N)$ ints | $N \le 5 \times 10^6$ (Python) |
| Segmented Sieve on $[L, R]$ | $O(\sqrt{R}\log\log R + (R-L)\log\log R)$ | $O(\sqrt{R} + R - L)$ | $R \le 10^{12}, R - L \le 10^6$ |
| Deterministic 64-bit Miller-Rabin | $O(k \log^3 N)$ ($k = 7$) | $O(1)$ | Any $N < 2^{64}$ |
