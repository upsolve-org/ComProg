# Floating-Point Precision and Randomized Algorithms

Two subtle sources of Wrong Answer and TLE in contests are **floating-point rounding traps** (comparing `a == b`, infinite `while hi - lo > eps` loops) and **predictable algorithms hacked by adversarial tests** (like deterministic quicksort or fixed-base rolling hashes). Understanding IEEE-754 precision limits and modern randomized algorithms turns both pitfalls into reliable weapons.

---

## 1. IEEE-754 53-Bit Precision and Epsilon Traps

Python's `float` (and C++'s `double`) uses **IEEE-754 binary64**: 1 sign bit, 11 exponent bits, and **53 bits of significand** (about **15–17 decimal digits** of relative precision, machine epsilon $\varepsilon_{\text{mach}} = 2^{-52} \approx 2.22 \times 10^{-16}$).

Key consequences every contestant must know:

1. **Exact integer limit is $2^{53} \approx 9 \times 10^{15}$:** Every integer in $[-2^{53}, 2^{53}]$ is represented exactly, but `float(2**53 + 1) == float(2**53)`! Never pass $10^{18}$ integers through `float` (e.g., `n ** 0.5` instead of `math.isqrt(n)`, or `n / 2` instead of `n // 2`).
2. **Base-2 representation error:** `0.1 + 0.2 == 0.30000000000000004 != 0.3`. Never test `a == b` on computed floats; compare `abs(a - b) <= eps` (or relative tolerance `abs(a - b) <= eps * max(1.0, abs(a), abs(b))`).
3. **Catastrophic cancellation:** Subtracting two nearly equal large floats destroys significant digits. For example, solving $x^2 + 2bx + c = 0$ with $b = 10^8, c = 1$ via $-b + \sqrt{b^2 - c}$ loses almost all precision; compute the larger root $x_1 = -b - \operatorname{sgn}(b)\sqrt{b^2 - c}$ and obtain the smaller root accurately via Vieta's formula $x_2 = c / x_1$.
4. **Infinite loop trap in real binary search:** Suppose `lo = 1e9`, `hi = 1e9 + 1`, and you write `while hi - lo > 1e-9:`. At magnitude $10^9$, the gap between adjacent IEEE-754 floats (1 ULP) is $2^{-52} \cdot 10^9 \approx 2.2 \times 10^{-7} > 10^{-9}$! So `mid = (lo + hi) / 2` equals `lo` or `hi`, and the loop runs **forever (TLE)**!

---

## 2. Fixed-Iteration Binary Search on Reals

Never terminate binary search on reals with `while hi - lo > eps`. Always use a **fixed iteration count**:

```python
for _ in range(80):
    mid = (lo + hi) * 0.5
    if ok(mid):
        hi = mid
    else:
        lo = mid
```

Why? Every iteration halves the interval width: after $K$ iterations, the interval shrinks by $2^{-K}$.
- After 60 iterations: $2^{-60} \approx 8.6 \times 10^{-19}$ (already below `double`'s 53-bit relative precision!).
- After 80–100 iterations: guaranteed to reach full IEEE-754 precision for any initial range up to $10^{18}$, with **zero possibility of an infinite loop**, predictable runtime, and exact termination.

For **output precision**, format with `f"{ans:.10f}"` (never bare `print(ans)`, which can print scientific notation like `1e-05` if the judge rejects it or truncate decimals).

---

## 3. Proper Randomness and Anti-Hack Seeding

Never seed a PRNG with a constant (`random.seed(42)`) on Codeforces or open-hacking contests: a hacker can read your code, precompute inputs that cause $O(N^2)$ collisions or worst-case pivots, and break your submission!

In Python:
- Standard `random.Random()` (with no argument) seeds from OS entropy (`os.urandom`), and `secrets.randbits(64)` provides cryptographically unpredictable 64-bit integers ideal for random hash salts and XOR masks (defeating Codeforces anti-hash tests and Python `dict` collision hacks!).
- For local reproducibility during debugging, pass a fixed seed; in submissions, use OS-seeded `random.Random()` or `secrets.randbits(64)`.

---

## 4. Three Essential Randomized Algorithms

### A. Freivalds' Algorithm ($O(N^2)$ Matrix Multiplication Verification)
Given three $N \times N$ matrices $A, B, C$ (say modulo $P$, or over integers), verify whether $A \cdot B = C$. Computing $A \cdot B$ directly costs $O(N^3)$ (TLE at $N = 1000$).

**Freivalds' trick:** Pick a uniformly random vector $r \in \{0, 1\}^N$ (or $r \in \mathbb{F}_P^N$) and check whether:
$$A(B r) = C r$$
Computing $u = B r$, then $A u$, and $C r$ takes only **three matrix-vector products = $O(N^2)$**!

**Error probability proof:** If $AB \ne C$, let $D = AB - C \ne 0$. Pick any non-zero entry $D_{i, j} \ne 0$. Fixing all coordinates $r_k$ ($k \ne j$), the $i$-th entry of $Dr$ is $D_{i, j} r_j + \sum_{k \ne j} D_{i, k} r_k = 0$, which has at most **1** solution for $r_j$ out of $2$ (for binary $r_j \in \{0, 1\}$, error $\le 1/2$) or out of $P$ (for $r_j \in \mathbb{F}_P$, error $\le 1/P$). Running $T = 30$ binary trials shrinks the false-positive probability to at most $2^{-30} < 10^{-9}$ — or just **2 trials over $\mathbb{F}_P$** ($P \approx 10^9$) shrinks error below $10^{-18}$!

### B. Randomized Quickselect (Expected $O(N)$ $k$-th Order Statistic)
To find the $k$-th smallest element in an unsorted array without sorting in $O(N \log N)$:
1. Choose a **uniformly random pivot** $p$ from `a[l .. r]`.
2. Perform a **3-way partition** into `< p`, `== p`, and `> p` (crucial so arrays of all equal elements do NOT degrade to $O(N^2)$!).
3. Recurse (or loop iteratively) into only the partition containing index $k$.

Because a random pivot lands in the middle 50% with probability $1/2$, expected total work satisfies $T(N) \le N + \frac{1}{2} T(3N/4) + \frac{1}{2} T(N)$, solving to **$O(N)$ expected time** regardless of input order!

### C. Randomized Hashing (Multiset / Set Equality & Anti-Hack `dict`)
- **Hash a multiset / set of integers in $O(1)$ update:** Map each integer value $x$ to a random 64-bit tag $h(x) = \text{splitmix64}(x \oplus \text{SALT})$. Combine tags by **XOR** (set equality / parity of frequencies) or **sum mod $2^{64}$** (multiset equality). Two sets/multisets match with collision probability $\le 2^{-64}$ per comparison, and prefix sums answer subarray-is-a-permutation queries in $O(1)$!
- **Defeating Python `dict` hash-collision hacks:** CPython hashes integers as `hash(x) == x`, so an adversary can feed multiples of table capacity causing $O(N^2)$ `dict` lookups. XORing every integer key with `SALT = secrets.randbits(63)` (`d[x ^ SALT]`) restores true $O(1)$ average lookup!

---

## 5. Worked Dry Run: Freivalds' Check

Check if $A \cdot B = C$ for $2 \times 2$ matrices:
$$A = \begin{pmatrix} 2 & 3 \\ 3 & 4 \end{pmatrix}, \quad B = \begin{pmatrix} 1 & 0 \\ 1 & 2 \end{pmatrix}, \quad C = \begin{pmatrix} 6 & 5 \\ 7 & 8 \end{pmatrix}$$
(Notice entry $(0, 0)$ of $AB$ is $2(1) + 3(1) = 5 \ne 6$, so $AB \ne C$.)

Pick random $r = (1, 1)^T$:
- $B r = (1, 3)^T$.
- $A (B r) = (2\cdot 1 + 3\cdot 3,\ 3\cdot 1 + 4\cdot 3)^T = (11, 15)^T$.
- $C r = (6 + 5,\ 7 + 8)^T = (11, 15)^T$ — **unlucky trial 1** passed!

Pick trial 2 random $r = (1, 0)^T$:
- $B r = (1, 1)^T$.
- $A(Br) = (5, 7)^T \ne C r = (6, 7)^T$ — **caught mismatch immediately!**

Over 30 independent trials, the probability of surviving every trial when $AB \ne C$ is at most $2^{-30} < 10^{-9}$.

---

## 6. Clean Python Implementation

Demonstrates fixed-iteration real binary search, Freivalds' $O(N^2)$ matrix check, iterative 3-way randomized Quickselect, and anti-hack SplitMix64 randomized multiset hashing.

```python
import random
import secrets
import sys

RNG = random.Random()
SALT = secrets.randbits(64)
MASK64 = (1 << 64) - 1


def splitmix64(x):
    """High-avalanche 64-bit hash function salted per run."""
    z = (x + SALT + 0x9E3779B97F4A7C15) & MASK64
    z = ((z ^ (z >> 30)) * 0xBF58476D1CE4E5B9) & MASK64
    z = ((z ^ (z >> 27)) * 0x94D049BB133111EB) & MASK64
    return z ^ (z >> 31)


def real_binary_search(lo, hi, predicate, iterations=80):
    """Fixed-iteration binary search avoiding epsilon infinite loops."""
    for _ in range(iterations):
        mid = (lo + hi) * 0.5
        if predicate(mid):
            hi = mid
        else:
            lo = mid
    return (lo + hi) * 0.5


def freivalds_check(A, B, C, mod=1_000_000_007, trials=3):
    """
    Verify A * B == C (mod mod) in O(trials * N^2).
    With random r in [0, mod - 1], false-positive probability <= (1/mod)^trials.
    """
    n = len(A)
    for _ in range(trials):
        r = [RNG.randrange(mod) for _ in range(n)]
        # br = B * r
        br = [sum(row[j] * r[j] for j in range(n)) % mod for row in B]
        # abr = A * (B * r), cr = C * r
        for i in range(n):
            lhs = sum(A[i][j] * br[j] for j in range(n)) % mod
            rhs = sum(C[i][j] * r[j] for j in range(n)) % mod
            if lhs != rhs:
                return False
    return True


def quickselect(arr, k):
    """
    Expected O(N) 3-way randomized Quickselect returning the 0-indexed
    k-th smallest element of arr (operates on a copy).
    """
    a = arr[:]
    l, r = 0, len(a) - 1
    while l <= r:
        pivot = a[RNG.randint(l, r)]
        lt, i, gt = l, l, r
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k < lt:
            r = lt - 1
        elif k > gt:
            l = gt + 1
        else:
            return pivot
    raise IndexError("k out of range")


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    k = next(data)  # 0-indexed order statistic
    arr = [next(data) for _ in range(n)]
    sys.stdout.write(f"{quickselect(arr, k)}\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
7 3
9 1 4 7 4 2 8
```

Example output:

```text
4
```

---

## 7. Common Pitfalls and Edge Cases

- **`while hi - lo > 1e-9` TLE:** When values reach $10^8$ or $10^9$, `1e-9` is smaller than 1 ULP of IEEE-754 `float`, causing an infinite loop. Always loop a fixed `60` to `100` iterations.
- **Forgetting 3-way partitioning in Quickselect:** Standard 2-way Lomuto/Hoare partition degrades to $O(N^2)$ when all array elements are equal! Dutch National Flag 3-way partitioning (`<`, `==`, `>`) makes all-equal arrays finish in a single $O(N)$ pass.
- **Birthday paradox in randomized hashing:** If you compare $M$ distinct hashes against each other (pairwise, not just one query), collision probability grows like $M^2 / (2 \cdot \text{Range})$. For $M = 2 \times 10^5$, a 32-bit hash collides with probability $\approx 99\%$! Always use **64-bit** hashes (or double 64-bit hashes) so $M^2 / 2^{65} \approx 10^{-9}$.
- **Using `float` where exact integers or `fractions.Fraction` work:** Never convert integers $> 2^{53}$ to `float` for comparisons, `sqrt`, or floor division.
- **Unseeded or constant-seeded RNG in hacks:** Avoid `random.seed(0)` in contest submissions on platforms with hacking (like Codeforces).

---

## 8. Complexity Summary

| Technique | Time Complexity | Space Complexity | Guarantee / Error Bound |
|---|---|---|---|
| Fixed-Iteration Real Binary Search ($K$ steps) | $O(K \cdot T_{\text{check}})$ | $O(1)$ | Interval width $\le (hi - lo) \cdot 2^{-K}$ |
| Freivalds' Matrix Check ($T$ trials over $\mathbb{F}_P$) | $O(T \cdot N^2)$ | $O(N)$ | False-positive prob. $\le P^{-T}$ |
| 3-Way Randomized Quickselect | $O(N)$ expected | $O(1)$ auxiliary | Exact answer (Las Vegas) |
| Salted 64-bit SplitMix64 Multiset Hash | $O(1)$ per update | $O(1)$ | Single collision prob. $\approx 2^{-64}$ |
