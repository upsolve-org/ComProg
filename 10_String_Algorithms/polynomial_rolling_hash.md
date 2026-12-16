# Polynomial Rolling Hash

A polynomial rolling hash maps any string $S = s_0 s_1 \dots s_{n-1}$ to an integer fingerprint so that any substring $S[l \dots r]$ can be fingerprinted in $O(1)$ time after $O(N)$ preprocessing. Combined with binary search, this also unlocks $O(1)$ palindrome checks and $O(\log N)$ longest common prefix (LCP) and lexicographical comparison between arbitrary substrings.

## 1. Mathematical Formulation

Fix a base $B$ and a large prime modulus $M$ with $\gcd(B, M) = 1$, and map each character $c$ to a positive integer $v(c) \ge 1$ (for lowercase ASCII, $v(c) = \text{ord}(c) - \text{ord}(\text{'a'}) + 1$). Define the prefix hashes $H[0 \dots n]$ and base powers $P[0 \dots n]$ by:

$$H[0] = 0, \qquad H[i + 1] = \bigl(H[i] \cdot B + v(s_i)\bigr) \bmod M, \qquad P[i] = B^i \bmod M$$

Expanding the recurrence shows that $H[k] = \sum_{j=0}^{k-1} v(s_j) B^{k-1-j} \bmod M$. Therefore, for any half-open interval $[l, r)$ of length $L = r - l$, the prefix $H[l]$ has been shifted left by $B^L$ inside $H[r]$:

$$H(S[l \dots r-1]) = \bigl(H[r] - H[l] \cdot P[r - l]\bigr) \bmod M$$

Because $P[r - l]$ is precomputed, every substring hash takes one multiplication and one subtraction: $O(1)$ time.

### Why $v(\text{'a'})$ Must Be Non-Zero

If $v(\text{'a'}) = 0$, then $H(\text{"a"}) = 0$, $H(\text{"aa"}) = 0$, and $H(\text{"ab"}) = H(\text{"aab"})$. Leading `'a'` characters vanish completely. Assigning $v(c) \in \{1, \dots, 26\}$ (or raw ASCII `ord(c)`) guarantees that different lengths of `'a'` produce distinct polynomials.

## 2. Birthday Paradox and Why Single Fixed Hashes Fail

Suppose your solution hashes $K$ distinct substrings into $\{0, 1, \dots, M-1\}$. Even assuming perfectly uniform hashes, the probability that at least two distinct substrings collide is governed by the birthday paradox:

$$P(\text{collision}) = 1 - \prod_{i=0}^{K-1} \left(1 - \frac{i}{M}\right) \approx 1 - \exp\!\left(-\frac{K(K - 1)}{2M}\right) \approx \frac{K^2}{2M}$$

| Moduli Setup | Effective Space $M$ | $K = 10^5$ Substrings ($K^2 / 2M$) | $K = 10^6$ Substrings ($K^2 / 2M$) | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| Single 32-bit prime ($10^9+7$) | $\approx 10^9$ | $\approx 5.0$ (collision probability $> 99.3\%$) | $\approx 500$ (guaranteed collision) | Unsafe |
| Single 64-bit unsigned wrap ($2^{64}$) | $1.84 \times 10^{19}$ | Deterministic Thue-Morse hack | Deterministic Thue-Morse hack | Unsafe on CF |
| Double prime ($10^9+7$, $10^9+9$) with fixed base | $\approx 10^{18}$ | Vulnerable to LLL/birthday hack | Vulnerable to LLL/birthday hack | Hackable |
| Double prime with random bases $B_1, B_2$ | $\approx 10^{18}$ | $\approx 5 \times 10^{-9}$ | $\approx 5 \times 10^{-7}$ | Contest-safe |

### How Single Fixed Hashes Get Hacked on Codeforces

1. **Mod $2^{64}$ (implicit overflow) + any fixed base:** The Thue-Morse sequence ($T_0 = \text{"a"}$, $T_{k+1} = T_k + \overline{T_k}$) satisfies $H(T_{11}) \equiv H(\overline{T_{11}}) \pmod{2^{64}}$ for **every odd base $B$**, because $\prod_{j=0}^{k-1} (B^{2^j} - 1)$ accumulates a factor of $2^{k(k+1)/2}$! A string of length $2^{11} = 2048$ kills every mod-$2^{64}$ hash regardless of how randomly you pick $B$.
2. **Single fixed prime ($10^9+7$) + fixed base (e.g., $B = 31$ or $131$):** A hacker can run a birthday search in under one second offline and construct two strings of length $20$ with identical hash, causing WA during hacking phase.
3. **Defense — Double Random-Base Hashing:** Use two distinct large primes $M_1 = 10^9 + 7$ and $M_2 = 10^9 + 9$ (or $10^9 + 21$ and $10^9 + 33$), and pick independent random bases $B_1, B_2 \in [256, M - 2]$ at runtime using `secrets.randbelow` (backed by OS entropy, never a predictable fixed seed). Even an adversary who reads your source code cannot construct a collision without guessing your runtime bases.

## 3. Reverse Hashes, Palindromes, LCP, and Lexicographical Order

### $O(1)$ Substring Palindrome Checks

Precompute a second rolling hash on the reversed string $R = S^{\text{rev}}$. A substring $S[l \dots r-1]$ corresponds to $R[n - r \dots n - l - 1]$. Then:

$$S[l \dots r-1] \text{ is a palindrome} \iff H_S(l, r) = H_R(n - r, n - l)$$

### $O(\log N)$ LCP and Lexicographical Substring Comparison

To find the longest common prefix of $S[i \dots n-1]$ and $S[j \dots n-1]$:
- Binary search the maximum length $L \in [0, \min(n - i, n - j)]$ such that $H(i, i + L) = H(j, j + L)$.
- Once $L = \operatorname{LCP}(i, j)$ is found, the first differing character is at offset $L$. Comparing two substrings $S[l_1 \dots r_1-1]$ and $S[l_2 \dots r_2-1]$ takes $O(\log N)$:
  1. Let $L = \min(\operatorname{LCP}(l_1, l_2), r_1 - l_1, r_2 - l_2)$.
  2. If $L = r_1 - l_1$ or $L = r_2 - l_2$, the shorter substring is smaller (or equal if lengths match).
  3. Otherwise, compare the single characters $S[l_1 + L]$ and $S[l_2 + L]$.

This allows sorting $K$ substrings in $O(K \log K \log N)$ without a suffix array.

## 4. Worked Dry Run

Trace $S = \text{"ababa"}$ ($n = 5$) with a toy modulus $M = 101$, base $B = 31$, and $v(\text{'a'}) = 1, v(\text{'b'}) = 2$:

| Index $i$ | Char $s_i$ | $v(s_i)$ | $P[i] = 31^i \bmod 101$ | $H[i]$ (forward) | Reversed Char $r_i$ | $H_R[i]$ (reverse) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | — | — | $1$ | $0$ | — | $0$ |
| $1$ | `'a'` | $1$ | $31$ | $(0 \cdot 31 + 1) = 1$ | `'a'` | $1$ |
| $2$ | `'b'` | $2$ | $52$ | $(1 \cdot 31 + 2) = 33$ | `'b'` | $33$ |
| $3$ | `'a'` | $1$ | $97$ | $(33 \cdot 31 + 1) \bmod 101 = 14$ | `'a'` | $14$ |
| $4$ | `'b'` | $2$ | $78$ | $(14 \cdot 31 + 2) \bmod 101 = 32$ | `'b'` | $32$ |
| $5$ | `'a'` | $1$ | $95$ | $(32 \cdot 31 + 1) \bmod 101 = 84$ | `'a'` | $84$ |

Now check two queries on $S = \text{"ababa"}$:
1. **Are $S[0 \dots 2] = \text{"aba"}$ and $S[2 \dots 4] = \text{"aba"}$ equal?**
   - $H(0, 3) = (H[3] - H[0] \cdot P[3]) \bmod 101 = (14 - 0) = 14$.
   - $H(2, 5) = (H[5] - H[2] \cdot P[3]) \bmod 101 = (84 - 33 \cdot 97) \bmod 101 = (84 - 3201) \bmod 101 = (-3117) \bmod 101 = 14$.
   - Equal!
2. **Is $S[1 \dots 3] = \text{"bab"}$ a palindrome?**
   - Forward: $H_S(1, 4) = (H[4] - H[1] \cdot P[3]) \bmod 101 = (32 - 1 \cdot 97) \bmod 101 = 36$.
   - Reverse range $[5 - 4, 5 - 1) = [1, 4)$: $H_R(1, 4) = (32 - 1 \cdot 97) \bmod 101 = 36$.
   - Equal, so `"bab"` is a palindrome!

## 5. Implementation (Python 3 / PyPy3)

Packing `(h1 << 31) | h2` into a single 62-bit Python integer avoids tuple allocation overhead when inserting hashes into a `set` or `dict`.

```python
import secrets
import sys


class DoubleHash:
    MOD1 = 1_000_000_007
    MOD2 = 1_000_000_009
    BASE1 = 256 + secrets.randbelow(MOD1 - 512)
    BASE2 = 256 + secrets.randbelow(MOD2 - 512)

    def __init__(self, s: str):
        self.s = s
        n = len(s)
        self.n = n
        m1, m2 = self.MOD1, self.MOD2
        b1, b2 = self.BASE1, self.BASE2

        p1 = [1] * (n + 1)
        p2 = [1] * (n + 1)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        rh1 = [0] * (n + 1)
        rh2 = [0] * (n + 1)

        for i in range(n):
            p1[i + 1] = (p1[i] * b1) % m1
            p2[i + 1] = (p2[i] * b2) % m2

            v = ord(s[i])
            h1[i + 1] = (h1[i] * b1 + v) % m1
            h2[i + 1] = (h2[i] * b2 + v) % m2

            rv = ord(s[n - 1 - i])
            rh1[i + 1] = (rh1[i] * b1 + rv) % m1
            rh2[i + 1] = (rh2[i] * b2 + rv) % m2

        self.p1, self.p2 = p1, p2
        self.h1, self.h2 = h1, h2
        self.rh1, self.rh2 = rh1, rh2

    def get(self, l: int, r: int) -> int:
        """Hash of half-open substring s[l:r], packed into one int."""
        length = r - l
        x1 = (self.h1[r] - self.h1[l] * self.p1[length]) % self.MOD1
        x2 = (self.h2[r] - self.h2[l] * self.p2[length]) % self.MOD2
        return (x1 << 31) | x2

    def get_rev(self, l: int, r: int) -> int:
        """Hash of s[l:r] read backwards."""
        rl, rr = self.n - r, self.n - l
        length = r - l
        x1 = (self.rh1[rr] - self.rh1[rl] * self.p1[length]) % self.MOD1
        x2 = (self.rh2[rr] - self.rh2[rl] * self.p2[length]) % self.MOD2
        return (x1 << 31) | x2

    def is_palindrome(self, l: int, r: int) -> bool:
        return self.get(l, r) == self.get_rev(l, r)

    def lcp(self, i: int, j: int) -> int:
        """Longest common prefix of s[i:] and s[j:] in O(log N)."""
        lo, hi = 0, self.n - max(i, j)
        while lo < hi:
            mid = (lo + hi + 1) >> 1
            if self.get(i, i + mid) == self.get(j, j + mid):
                lo = mid
            else:
                hi = mid - 1
        return lo

    def compare(self, l1: int, r1: int, l2: int, r2: int) -> int:
        """Returns -1 if s[l1:r1] < s[l2:r2], 0 if equal, +1 if greater."""
        len1, len2 = r1 - l1, r2 - l2
        common = min(self.lcp(l1, l2), len1, len2)
        if common == len1 or common == len2:
            return (len1 > len2) - (len1 < len2)
        c1, c2 = self.s[l1 + common], self.s[l2 + common]
        return (c1 > c2) - (c1 < c2)


def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    s = tokens[0]
    dh = DoubleHash(s)
    # Example driver: read queries: "eq l1 r1 l2 r2", "pal l r", "lcp i j"
    out = []
    idx = 1
    while idx < len(tokens):
        op = tokens[idx]
        if op == "eq":
            l1, r1, l2, r2 = map(int, tokens[idx + 1:idx + 5])
            out.append("YES" if dh.get(l1, r1) == dh.get(l2, r2) else "NO")
            idx += 5
        elif op == "pal":
            l, r = map(int, tokens[idx + 1:idx + 3])
            out.append("YES" if dh.is_palindrome(l, r) else "NO")
            idx += 3
        elif op == "lcp":
            i, j = map(int, tokens[idx + 1:idx + 3])
            out.append(str(dh.lcp(i, j)))
            idx += 3
        else:
            break
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
ababa
eq 0 3 2 5
pal 1 4
lcp 0 2
```

Example output:

```text
YES
YES
3
```

## 6. Common Pitfalls

- **Different bases across two strings:** If you construct two `DoubleHash` objects to compare substrings of $S$ and $T$, both objects **must** share the same `BASE1` and `BASE2` (here stored as class attributes initialized once per process).
- **Zero-mapped characters:** Never map `'a'` to `0`. Using `ord(c)` directly works cleanly for any ASCII string because `ord(c) >= 33 > 0`.
- **Anti-hash tests on Python `dict`/`set`:** In CPython, `hash(x) == x` for small integers, which can cause quadratic hash-table probing if an adversary predicts your keys. With randomized bases $B_1, B_2$, the packed hash values are already pseudorandom, preventing bucket collisions as well.
- **Recomputing powers per query:** Never call `pow(B, r - l, M)` inside a query loop; that turns $O(1)$ queries into $O(\log N)$. Always precompute the `p1` and `p2` tables once.

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Build forward + reverse tables | $O(N)$ | $O(N)$ |
| Substring hash `get(l, r)` | $O(1)$ | $O(1)$ |
| Palindrome check `is_palindrome(l, r)` | $O(1)$ | $O(1)$ |
| Longest Common Prefix `lcp(i, j)` | $O(\log N)$ | $O(1)$ |
| Lexicographical substring compare | $O(\log N)$ | $O(1)$ |
| Distinct substrings of length $L$ | $O(N)$ expected | $O(N)$ |
