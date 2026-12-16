# Module 09: Mathematics, Number Theory, and Geometry

Mathematics problems in competitive programming span number theory, combinatorics, linear algebra over $\mathbb{F}_2$, computational geometry, and randomized algorithms. Python's arbitrary-precision `int` removes intermediate overflow bugs (such as 64-bit multiplication overflow in Miller-Rabin, CRT, or cross products), letting you focus directly on exact invariants while still hitting $O(\log N)$ and $O(\sqrt{N})$ asymptotic bounds.

---

## Core Topics in This Module

### 1. GCD and Extended Euclidean Algorithm
- **Euclidean Algorithm & Lame's Bound:** Consecutive remainders drop like reverse Fibonacci numbers, proving $O(\log \min(a, b))$ steps.
- **Bezout's Identity & Linear Diophantine Equations:** Extended Euclid computes integers $(x, y)$ with $ax + by = \gcd(a, b)$, yielding the entire solution family of $ax + by = c$ and general modular inverses modulo any composite $m$ when $\gcd(a, m) = 1$.

### 2. Primes, Sieves, and Miller-Rabin
- **Sieve of Eratosthenes ($O(N \log \log N)$):** Crossing multiples starting at $p^2$ using fast Python slice assignment (`is_prime[p*p::p] = ...`).
- **Linear Sieve & Smallest Prime Factor (SPF):** Marks every composite exactly once in $O(N)$, enabling $O(\log N)$ prime factorization per query.
- **Segmented Sieve:** Finds all primes in an arbitrary interval $[L, R]$ with $R \le 10^{12}$ and $R - L \le 10^6$ in $O(\sqrt{R} + (R - L)\log\log R)$.
- **Deterministic 64-Bit Miller-Rabin:** Tests primality of any integer up to $2^{64}$ in $O(k \log^3 N)$ with a fixed 7-base or 12-base witness set.

### 3. Modular Arithmetic and Combinatorics
- **Binary Exponentiation & Fermat's Little Theorem:** Fast modular powers $a^b \bmod m$ in $O(\log b)$ and modular inverses $a^{p-2} \bmod p$ for prime $p$.
- **$O(N)$ Factorial Tables:** Precomputing `fact` and `inv_fact` answers $\binom{n}{r} \bmod p$ in $O(1)$.
- **Counting Toolkit:** Stars and Bars, Catalan numbers, Inclusion-Exclusion Principle, and Derangements ($!n$).

### 4. Bitwise Operations and XOR Linear Basis
- **Bitwise Primitives:** Bitmask iteration, Brian Kernighan's `x & (x - 1)`, lowest set bit `x & -x`, submask enumeration in $O(3^n)$, and XOR cancellation properties.
- **Gaussian Linear XOR Basis:** Maintains at most $B$ basis vectors over $\mathbb{F}_2$ to compute basis rank, subset representability, maximum subset XOR, and $k$-th smallest subset XOR in $O(B)$.

### 5. Divisor Block Sums and Dirichlet Hyperbola
- **Harmonic Lemma:** Proves $\lfloor n / i \rfloor$ takes at most $2\sqrt{n}$ distinct values, computing $\sum_{i=1}^n \lfloor n / i \rfloor$ in $O(\sqrt{n})$ by jumping from $l$ to $r = \lfloor n / \lfloor n / l \rfloor \rfloor$.
- **Dirichlet Hyperbola Method:** Splits divisor sums along $xy \le n$ at $\sqrt{n}$ to evaluate sums of multiplicative functions in $O(\sqrt{n})$.

### 6. Chinese Remainder Theorem and Lucas's Theorem
- **General Non-Coprime CRT:** Merges arbitrary congruences $x \equiv a_i \pmod{m_i}$ pairwise via Extended Euclid without requiring pairwise coprime moduli.
- **Lucas's Theorem:** Computes $\binom{n}{r} \bmod p$ for huge $n, r \le 10^{18}$ and small prime $p$ via base-$p$ digit decomposition.

### 7. Computational Geometry Basics
- **Exact Integer 2D Vectors:** Dot product, 2D cross product, CCW/CW/collinear orientation tests, and segment intersection with zero floating-point error.
- **Polygons and Convex Hull:** Shoelace doubled area ($2A$), Pick's theorem ($A = I + B/2 - 1$), Andrew's Monotone Chain Convex Hull in $O(N \log N)$, and Point-in-Polygon (ray casting / winding).

### 8. Floating Point Precision and Randomized Algorithms
- **IEEE-754 Precision Discipline:** Understanding 53-bit significand limits, epsilon traps, and fixed-iteration binary search on reals.
- **Modern Randomness:** Using `random.SystemRandom` / explicit `random.Random(seed)` (never predictable weak seeds), plus Freivalds' $O(N^2)$ matrix multiplication check, expected $O(N)$ Quickselect, and randomized polynomial/set hashing.

---

## Quick Reference Map

| Problem Pattern | Primary Technique | Complexity |
|---|---|---|
| Solve $ax + by = c$ or $a^{-1} \bmod m$ (composite $m$) | Extended Euclidean Algorithm | $O(\log \min(a, b))$ |
| Factor $Q$ numbers $\le 10^7$ / Test $N \le 10^{18}$ prime | Linear Sieve SPF / Deterministic Miller-Rabin | $O(\log N)$ / $O(12 \log^3 N)$ |
| Count multisets, balanced brackets, forbidden sets | Stars & Bars, Catalan, Inclusion-Exclusion | $O(N)$ precomp, $O(1)$ query |
| Maximum subset XOR / $k$-th smallest XOR | Gaussian Linear XOR Basis | $O(B)$ per insert/query |
| Sum $\sum_{i=1}^n \lfloor n / i \rfloor$ for $n \le 10^{12}$ | Divisor Block Sums / Hyperbola | $O(\sqrt{n})$ |
| System of congruences / $\binom{10^{18}}{r} \bmod p$ | General CRT / Lucas's Theorem | $O(k \log M)$ / $O(p + \log_p n)$ |
| Segments, area, lattice points, convex hull | Integer Cross Product, Pick's, Monotone Chain | $O(N \log N)$ |
| Real binary search / fast verification | Fixed-iteration search / Freivalds / Quickselect | $O(60 \cdot f)$ / $O(N^2)$ / $O(N)$ |
