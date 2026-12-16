# Bitwise Operations and Gaussian Linear XOR Basis

Integers in binary act simultaneously as compact sets (**bitmasks**) and vectors over the finite field $\mathbb{F}_2 = \{0, 1\}$, where bitwise XOR (`^`) is vector addition! Mastering low-level bit identities speeds up subset DP and Fenwick trees, while the **Gaussian Linear XOR Basis** solves subset-XOR optimization and counting problems in $O(B)$ time per element (where $B \le 60$ is the bit width).

---

## 1. Essential Bitmask Primitives and Identities

| Operation | Expression | Notes |
|---|---|---|
| Test $k$-th bit | `(x >> k) & 1` | 0-indexed from LSB |
| Set / Clear / Toggle $k$-th bit | `x \| (1 << k)`, `x & ~(1 << k)`, `x ^ (1 << k)` | Single bit update |
| **Lowest set bit (LSB)** | `x & -x` | Powers Fenwick trees (`i += i & -i`); returns `0` if `x == 0` |
| **Clear lowest set bit (Kernighan)** | `x & (x - 1)` | Drops the rightmost `1`; power-of-2 test: `x > 0 and (x & (x - 1)) == 0` |
| Count set bits (popcount) | `x.bit_count()` | Python 3.10+ C builtin |
| Index of highest set bit | `x.bit_length() - 1` | For `x > 0` |
| Enumerate all non-empty submasks of `mask` | `s = mask; while s: ...; s = (s - 1) & mask` | Total iterations across ALL masks in $[0, 2^n)$ is exactly $3^n$! |

**Why submask enumeration over all $2^n$ masks takes $O(3^n)$:** Every bit $i \in \{0, \dots, n - 1\}$ has 3 independent states across the pair `(mask, sub)`: bit $i$ is `0` in both, `1` in `mask` only, or `1` in both. By the binomial theorem, $\sum_{k=0}^n \binom{n}{k} 2^k = (1 + 2)^n = 3^n$.

### Key XOR Properties
Bitwise XOR (`^`) forms an abelian group where every element is its own inverse:
- **Self-inverse:** $a \oplus a = 0$, $a \oplus 0 = a$.
- **Prefix XOR:** $\text{xor}[l \dots r] = \text{pref}[r + 1] \oplus \text{pref}[l]$.
- **Addition identity:** $a + b = (a \oplus b) + 2(a \mathbin{\&} b)$ (useful in digit DP and constructive problems).
- **Prefix XOR of $0 \dots n$:** $0 \oplus 1 \oplus \dots \oplus n$ cycles with period 4: `n, 1, n + 1, 0` for `n % 4 == 0, 1, 2, 3`.

---

## 2. Gaussian Linear XOR Basis over $\mathbb{F}_2$

Given $N$ non-negative integers $a_1, \dots, a_N < 2^B$, the set of all XOR sums of subsets of $\{a_1, \dots, a_N\}$ is a **linear subspace** $V \subseteq \mathbb{F}_2^B$.

Instead of checking $2^N$ subsets, maintain a **basis** `basis[0 .. B - 1]` where `basis[b]` is either `0` or a vector whose **highest set bit is exactly $b$**, and `rank` is the number of non-zero basis entries.

### Insertion (`insert(x)`)
Scan $b$ from $B - 1$ down to $0$:
1. If bit $b$ of `x` is not set (`not ((x >> b) & 1)`), continue.
2. If `basis[b] == 0`: place `basis[b] = x`, increment `rank += 1`, and return `True` (`x` was linearly independent of previous vectors).
3. Otherwise eliminate bit $b$: `x ^= basis[b]`.
4. If `x` drops to `0`, return `False` (`x` is already a linear combination of the current basis).

### Core Queries Supported by the XOR Basis

1. **Basis rank & number of distinct subset XORs:**
   - There are exactly **$2^{\text{rank}}$** distinct values representable as subset XORs (including `0` from the empty subset).
   - Every representable value appears in exactly **$2^{N - \text{rank}}$** subsets! (Every subset of the $N - \text{rank}$ redundant elements has a unique completion using basis vectors to hit any target in $V$.)
2. **Representability test (`can_form(x)`):** Run the exact same reduction loop as `insert(x)` without modifying `basis`; `x` is representable iff it reduces to `0`.
3. **Maximum subset XOR (`max_xor(seed=0)`):** Start with `ans = seed`. For $b = B - 1$ down to $0$: if `basis[b]` exists and `(ans ^ basis[b]) > ans`, set `ans ^= basis[b]`. Greedy works because `basis[b]` is the ONLY remaining vector that can affect bit $b$, and $2^b > \sum_{j < b} 2^j$!
4. **$k$-th smallest distinct subset XOR (Reduced Row Echelon Form):**
   First normalize the basis into **RREF** so each pivot bit $b$ appears in `basis[b]` ONLY (for every higher pivot `i > b`, if bit `b` is set in `basis[i]`, do `basis[i] ^= basis[b]`). Collect the non-zero basis vectors in ascending order of pivot bit: `vec = [v_0, v_1, ..., v_{r-1}]`.
   - Because pivot bits do not interfere with one another, the subset XOR corresponding to binary index `k` ($0 \le k < 2^{\text{rank}}$, 0-indexed where `k = 0` gives `0`) is simply:
     $$\bigoplus_{\text{bit } j \text{ set in } k} v_j$$
   - If the problem excludes the empty subset unless `0` can be formed non-emptily (i.e., `rank < N`), adjust `k` by `1` when `rank == N` (if `0` is disallowed).

---

## 3. Worked Dry Run: XOR Basis, Max XOR, and $k$-th XOR

Input numbers: `[5, 6, 3, 7]` in binary (`B = 3`):
- `5 = 101`, `6 = 110`, `3 = 011`, `7 = 111`.

1. **Insert `5 (101)`:** bit 2 empty -> `basis[2] = 101 (5)`, `rank = 1`.
2. **Insert `6 (110)`:** bit 2 occupied -> `110 ^ 101 = 011 (3)`. Bit 1 empty -> `basis[1] = 011 (3)`, `rank = 2`.
3. **Insert `3 (011)`:** bit 2 is 0; bit 1 occupied -> `011 ^ 011 = 000` -> redundant! `rank` stays `2`.
4. **Insert `7 (111)`:** bit 2 -> `111 ^ 101 = 010 (2)`. Bit 1 -> `010 ^ 011 = 001 (1)`. Bit 0 empty -> `basis[0] = 001 (1)`, `rank = 3`.

Basis before RREF: `basis[2] = 101 (5)`, `basis[1] = 011 (3)`, `basis[0] = 001 (1)`.
- **Max subset XOR:** Start `ans = 0`. `b=2`: `0 ^ 5 = 5`. `b=1`: `5 ^ 3 = 6 > 5` -> `6`. `b=0`: `6 ^ 1 = 7 > 6` -> **`7`**.
- **RREF normalization:**
  - Eliminate bit 0 from higher pivots: `basis[2] ^= 001 -> 100 (4)`, `basis[1] ^= 001 -> 010 (2)`.
  - Eliminate bit 1 from bit 2: bit 1 of `basis[2]` is already 0.
  - Sorted RREF vectors: `vec = [001 (1), 010 (2), 100 (4)]`.
- **$k$-th smallest distinct XOR (0-indexed):**
  - `k = 0 (000)` -> `0`
  - `k = 5 (101)` -> `vec[0] ^ vec[2] = 1 ^ 4 = 5`
  - Every value in `0..7` is formable, each by $2^{4 - 3} = 2$ subsets!

---

## 4. Clean Python Implementation

Complete `XorBasis` class supporting insertion, representability, rank, maximum subset XOR, merging two bases in $O(B^2)$, and 0-indexed $k$-th smallest distinct subset XOR.

```python
import sys


class XorBasis:
    def __init__(self, bits=60):
        self.bits = bits
        self.basis = [0] * bits
        self.rank = 0
        self.total_inserted = 0

    def insert(self, x):
        self.total_inserted += 1
        for b in range(self.bits - 1, -1, -1):
            if not ((x >> b) & 1):
                continue
            if self.basis[b] == 0:
                self.basis[b] = x
                self.rank += 1
                return True
            x ^= self.basis[b]
        return False

    def can_form(self, x):
        for b in range(self.bits - 1, -1, -1):
            if (x >> b) & 1:
                if self.basis[b] == 0:
                    return False
                x ^= self.basis[b]
        return x == 0

    def max_xor(self, seed=0):
        ans = seed
        for b in range(self.bits - 1, -1, -1):
            cand = ans ^ self.basis[b]
            if cand > ans:
                ans = cand
        return ans

    def build_rref(self):
        """Return ascending list of RREF basis vectors for k-th XOR queries."""
        rref = self.basis[:]
        for b in range(self.bits):
            if rref[b] == 0:
                continue
            for hi in range(b + 1, self.bits):
                if (rref[hi] >> b) & 1:
                    rref[hi] ^= rref[b]
        return [v for v in rref if v != 0]

    def kth_distinct_xor(self, k, rref_vecs=None):
        """
        0-indexed k-th smallest distinct subset XOR (k = 0 returns 0).
        Returns -1 if k >= 2^rank.
        """
        if k < 0 or k >= (1 << self.rank):
            return -1
        vecs = self.build_rref() if rref_vecs is None else rref_vecs
        ans = 0
        for i, v in enumerate(vecs):
            if (k >> i) & 1:
                ans ^= v
        return ans

    def merge(self, other):
        for v in other.basis:
            if v:
                self.insert(v)


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(data, None)
    if n is None:
        return
    q = next(data)
    xb = XorBasis(bits=60)
    for _ in range(n):
        xb.insert(next(data))

    rref = xb.build_rref()
    out = [f"{xb.rank} {xb.max_xor()}"]
    for _ in range(q):
        k = next(data)  # 0-indexed k-th distinct subset XOR
        out.append(str(xb.kth_distinct_xor(k, rref)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

Example input:

```text
4 3
5 6 3 7
0
5
7
```

Example output:

```text
3 7
0
5
7
```

---

## 5. Common Pitfalls and Edge Cases

- **Operator precedence trap:** Bitwise operators `&`, `^`, `|` bind **looser** than comparison operators `==`, `!=`, `<` in Python (and C++)! Writing `x & 1 == 0` parses as `x & (1 == 0)` which is always `0`! Always parenthesize: `(x & 1) == 0`.
- **Empty vs. non-empty subsets in $k$-th XOR:** Some problems ask for the $k$-th smallest **non-empty** subset XOR (1-indexed). If `rank == total_inserted` (all vectors linearly independent), `0` CANNOT be formed by a non-empty subset, so 1-indexed $k$-th non-empty XOR corresponds directly to `kth_distinct_xor(k)`. If `rank < total_inserted`, `0` CAN be formed by a non-empty subset, so 1-indexed $k$ corresponds to `kth_distinct_xor(k - 1)`.
- **Forgetting RREF before $k$-th XOR:** Without eliminating lower pivot bits from higher basis vectors, combining vectors by bits of `k` does NOT produce values in sorted order!
- **Bit width too small:** Values up to $10^{18} < 2^{60}$ require `bits = 60` (or `62`/`63` for full signed 64-bit integers). Using `bits = 30` silently corrupts numbers $\ge 2^{30}$.
- **Submask loop termination:** `while s > 0: ...; s = (s - 1) & mask` visits every non-empty submask; remember to process `s = 0` separately if the empty submask matters!

---

## 6. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Bitwise primitive (`x & -x`, `x & (x - 1)`, `bit_count`) | $O(1)$ | $O(1)$ |
| Enumerate all submasks of all $2^n$ masks | $O(3^n)$ | $O(1)$ |
| XOR Basis `insert`, `can_form`, `max_xor` | $O(B)$ | $O(B)$ |
| Build RREF / Merge two XOR bases | $O(B^2)$ | $O(B)$ |
| $k$-th Smallest Distinct Subset XOR (after RREF) | $O(\text{rank}) \le O(B)$ | $O(B)$ |
