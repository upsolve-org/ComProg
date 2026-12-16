# C++ Module 09: Mathematics, Number Theory, and Geometry

Unlike Python, C++20 uses fixed-width integer types, so arithmetic discipline is essential: products of two $10^9$ values require `long long` (64-bit), and products of two $10^{18}$ values (in 64-bit Miller-Rabin, general CRT, or large-coordinate geometry) require `__int128`. In exchange, C++20 gives native machine-speed sieves up to $10^7$, `<bit>` hardware intrinsics (`popcount`, `countr_zero`, `bit_width`), 80-bit `long double` on x86-64, and `mt19937_64` for fast, unhackable randomness.

---

## Core Topics in This Module

### 1. GCD and Extended Euclidean Algorithm
- **Lame's Bound:** Euclid runs in $O(\log \min(a, b))$ ($\le 87$ steps up to $10^{18}$); C++17+ also provides `std::gcd` and `std::lcm`.
- **Bezout's Identity & Linear Diophantine Equations:** Iterative `extgcd(a, b)` finds $ax + by = g$, solving $ax + by = c$ (full solution family) and general modular inverses modulo any composite $m$ when $\gcd(a, m) = 1$.

### 2. Primes, Sieves, and Deterministic Miller-Rabin
- **Sieve of Eratosthenes ($O(N \log \log N)$):** Starts crossing at `1LL * p * p` to avoid 32-bit overflow.
- **Linear Sieve & SPF Table ($O(N)$):** Marks every composite once by its smallest prime factor, enabling $O(\log N)$ prime factorization per query.
- **Segmented Sieve:** Sieves arbitrary windows $[L, R]$ up to $R = 10^{12}$ ($R - L \le 10^6$).
- **Deterministic 64-Bit Miller-Rabin:** Uses `__int128` modular multiplication (`(__int128)a * b % mod`) with 7 deterministic bases to test any `uint64_t` in microseconds.

### 3. Modular Arithmetic and Combinatorics
- **Binary Exponentiation & Fermat's Little Theorem:** $a^e \bmod m$ in $O(\log e)$ and $a^{-1} \equiv a^{P-2} \bmod P$ for prime $P$.
- **$O(N)$ `fact` / `invFact` Tables:** One Fermat inverse at $N$ followed by a backward loop gives $O(1)$ $\binom{n}{r} \bmod P$.
- **Counting Frameworks:** Stars and Bars, Catalan numbers, Inclusion-Exclusion Principle (PIE), and Derangements ($D_n$).

### 4. Bitwise Operations and Gaussian Linear XOR Basis
- **C++20 `<bit>` & Bitmasks:** `popcount`, `countr_zero`, `bit_width`, Kernighan `x & (x - 1)`, lowest set bit `x & -x`, and $O(3^n)$ submask iteration (always using unsigned types `uint64_t` for 64-bit shifts!).
- **Gaussian Linear XOR Basis:** Fixed-size `array<uint64_t, 60>` supporting insert, rank, representability, maximum subset XOR, and RREF $k$-th smallest subset XOR in $O(B)$.

### 5. Divisor Block Sums and Dirichlet Hyperbola
- **Harmonic Lemma:** At most $2\sqrt{n}$ distinct values of $\lfloor n / i \rfloor$, evaluating $\sum_{i=1}^n \lfloor n / i \rfloor$ and $\sum_{i=1}^n i \lfloor n / i \rfloor$ up to $n = 10^{12}$ in $O(\sqrt{n})$.
- **Dirichlet Hyperbola Method:** Splits $xy \le n$ at $\lfloor \sqrt{n} \rfloor$ for exact divisor sums in half as many steps.

### 6. Chinese Remainder Theorem and Lucas's Theorem
- **General Non-Coprime CRT:** Merges $x \equiv r_1 \pmod{m_1}$ and $x \equiv r_2 \pmod{m_2}$ with Extended Euclid and `__int128` overflow protection.
- **Lucas's Theorem:** Evaluates $\binom{n}{r} \bmod p$ for $n, r \le 10^{18}$ and small prime $p$ via base-$p$ digits.

### 7. Computational Geometry Basics
- **Exact Integer 2D Vectors:** `Point` struct with `dot`, `cross`, CCW/CW/collinear orientation, exact segment intersection, Shoelace $2A$, Pick's theorem ($2I = 2A - B + 2$), Andrew's Monotone Chain Convex Hull, and exact integer Point-in-Polygon.

### 8. Floating Point Precision and Randomized Algorithms
- **IEEE-754 `double` vs. `long double`:** Avoiding epsilon infinite loops with fixed-iteration real binary search.
- **`mt19937_64` + `chrono` Seeding:** Never use `rand()`! Covers Freivalds' $O(N^2)$ matrix verification, 3-way randomized Quickselect, and salted SplitMix64 hashing (`custom_hash` for `unordered_map` and multiset hashing).

---

## Quick Reference Map

| Problem Pattern | C++20 Tool | Complexity |
|---|---|---|
| $ax + by = c$ or $a^{-1} \bmod m$ (composite $m$) | Iterative `extgcd` | $O(\log \min(a, b))$ |
| Factor $Q$ numbers $\le 10^7$ / Test $N < 2^{64}$ | Linear Sieve SPF / `__int128` Miller-Rabin | $O(\log N)$ / $O(7 \log^3 N)$ |
| Multisets, parentheses, forbidden events | `fact`/`invFact`, Catalan, PIE, Derangements | $O(N)$ precomp, $O(1)$ query |
| Subset XOR max / rank / $k$-th XOR | `XorBasis` (`array<uint64_t, 60>`) | $O(B)$ |
| $\sum_{i=1}^n \lfloor n / i \rfloor$ for $n \le 10^{12}$ | Divisor Block Sums / Hyperbola | $O(\sqrt{n})$ |
| Non-coprime congruences / $\binom{10^{18}}{r} \bmod p$ | `__int128` CRT / Lucas's Theorem | $O(k \log L)$ / $O(p + \log_p n)$ |
| Segments, area, lattice points, hull, PIP | Integer `Point` (`cross`/`dot`), Monotone Chain | $O(N \log N)$ |
| Real search / matrix check / anti-hack hash | Fixed-iter search / Freivalds / `mt19937_64` | $O(80 \cdot f)$ / $O(N^2)$ / $O(1)$ |
