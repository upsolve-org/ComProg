# Bitwise Operations and Gaussian Linear XOR Basis

Every unsigned 64-bit integer is both a compact subset (**bitmask**) and a vector in $\mathbb{F}_2^{64}$, where bitwise XOR (`^`) acts as vector addition. C++20 adds portable hardware-accelerated `<bit>` functions (`popcount`, `countr_zero`, `countl_zero`, `bit_width`), and pairing bitwise arithmetic with a **Gaussian Linear XOR Basis** answers subset-XOR rank, representability, maximum XOR, and $k$-th smallest XOR queries in $O(B)$ time.

---

## 1. Bitmask Primitives and C++20 `<bit>`

Always use **unsigned** types (`uint32_t` or `uint64_t`) for shifts and C++20 `<bit>` functions (shifting into the sign bit of signed `int` or shifting by $\ge 32$ on 32-bit `1 << k` is Undefined Behavior!).

| Operation | C++20 Expression (`uint64_t x`) | Notes |
|---|---|---|
| Test $k$-th bit | `(x >> k) & 1ULL` | 0-indexed from LSB |
| Set / Clear / Toggle $k$-th bit | `x \| (1ULL << k)`, `x & ~(1ULL << k)`, `x ^ (1ULL << k)` | Always `1ULL`, never `1 << k` for $k \ge 31$ |
| **Lowest set bit (LSB)** | `x & -x` | Works on unsigned via wraparound (`x & (~x + 1)`) |
| **Clear lowest set bit (Kernighan)** | `x & (x - 1)` | Power-of-2 check: `has_single_bit(x)` or `x && !(x & (x - 1))` |
| Count set bits | `popcount(x)` | Single CPU `POPCNT` instruction |
| Trailing / Leading zeros | `countr_zero(x)`, `countl_zero(x)` | Safe even for `x == 0` (returns `64`) |
| Highest set bit index | `bit_width(x) - 1` | For `x > 0` |
| Enumerate non-empty submasks | `for (int s = mask; s > 0; s = (s - 1) & mask)` | Total iterations over all `mask` in $[0, 2^n)$ is $3^n$ |

### Key XOR Properties
- Self-inverse: $a \oplus a = 0$, $a \oplus 0 = a$.
- Prefix XOR range query: $\text{xor}[l \dots r] = \text{pref}[r + 1] \oplus \text{pref}[l]$.
- Sum-XOR identity: $a + b = (a \oplus b) + 2(a \mathbin{\&} b)$.
- $0 \oplus 1 \oplus \dots \oplus n$ cycles with period 4: `n, 1, n + 1, 0` for `n % 4 == 0, 1, 2, 3`.

---

## 2. Gaussian Linear XOR Basis over $\mathbb{F}_2$

Given $N$ integers $a_1, \dots, a_N < 2^B$, all subset XORs form a linear subspace $V \subseteq \mathbb{F}_2^B$. Maintain `array<uint64_t, B> basis{}` where `basis[b]` is either `0` or a vector whose highest set bit is `b`, along with `rank` (count of non-zero basis entries).

### Insertion (`insert(uint64_t x)`)
Scan $b$ from $B - 1$ down to $0$:
1. If `!((x >> b) & 1ULL)`, continue.
2. If `basis[b] == 0`: set `basis[b] = x`, increment `rank++`, return `true`.
3. Otherwise reduce: `x ^= basis[b]`.
4. Return `false` if `x` becomes `0` (already in the span).

### Core Queries in $O(B)$
1. **Basis rank and subset counting:**
   - Distinct representable subset XORs (including empty subset `0`): **$2^{\text{rank}}$**.
   - Number of subsets yielding any representable target $t$: **$2^{N - \text{rank}}$** (modulo $P$).
2. **Representability (`canForm(x)`):** Reduce `x` through the basis without mutating it; representable iff `x == 0`.
3. **Maximum subset XOR (`maxXor(seed = 0)`):** Start `ans = seed`. For $b = B - 1$ down to $0$: `ans = max(ans, ans ^ basis[b])`. Greedy is optimal because `basis[b]` is the unique remaining vector affecting bit $b$, and $2^b > \sum_{j < b} 2^j$.
4. **$k$-th smallest distinct subset XOR (via RREF):**
   Eliminate every lower pivot bit $b$ from every higher basis vector `hi > b`:
   ```cpp
   if ((rref[hi] >> b) & 1ULL) rref[hi] ^= rref[b];
   ```
   Collect the non-zero vectors in ascending order of pivot bit into `vecs[0 .. rank - 1]`. Because pivot bits no longer collide, the 0-indexed $k$-th smallest distinct subset XOR ($0 \le k < 2^{\text{rank}}$) is simply:
   $$\bigoplus_{\text{bit } i \text{ set in } k} \text{vecs}[i]$$

---

## 3. Worked Dry Run

Input: `[5, 6, 3, 7]` (`101, 110, 011, 111` in binary, $B = 3$):
1. Insert `5 (101)`: `basis[2] = 101`, `rank = 1`.
2. Insert `6 (110)`: `110 ^ 101 = 011` -> `basis[1] = 011`, `rank = 2`.
3. Insert `3 (011)`: `011 ^ 011 = 0` -> redundant, `rank = 2`.
4. Insert `7 (111)`: `111 ^ 101 = 010 -> 010 ^ 011 = 001` -> `basis[0] = 001`, `rank = 3`.

- **Max XOR:** `0 -> 5 -> 5^3 = 6 -> 6^1 = 7`.
- **RREF:** Clear bit 0 from `basis[2]` (`101 ^ 001 = 100 = 4`) and `basis[1]` (`011 ^ 001 = 010 = 2`). Sorted `vecs = [1, 2, 4]`.
- **0-indexed `k = 5 (101_2)`:** `vecs[0] ^ vecs[2] = 1 ^ 4 = 5`.

---

## 4. Clean C++20 Implementation

Complete `XorBasis<60>` supporting insert, representability, rank, maximum XOR, merging two bases, and $k$-th smallest distinct subset XOR.

```cpp
#include <bits/stdc++.h>
using namespace std;

template <int B = 60>
struct XorBasis {
    array<uint64_t, B> basis{};
    int rank = 0;
    int totalInserted = 0;

    bool insert(uint64_t x) {
        totalInserted++;
        for (int b = B - 1; b >= 0; b--) {
            if (!((x >> b) & 1ULL)) continue;
            if (basis[b] == 0) {
                basis[b] = x;
                rank++;
                return true;
            }
            x ^= basis[b];
        }
        return false;
    }

    bool canForm(uint64_t x) const {
        for (int b = B - 1; b >= 0; b--) {
            if ((x >> b) & 1ULL) {
                if (basis[b] == 0) return false;
                x ^= basis[b];
            }
        }
        return x == 0;
    }

    uint64_t maxXor(uint64_t seed = 0) const {
        uint64_t ans = seed;
        for (int b = B - 1; b >= 0; b--) {
            ans = max(ans, ans ^ basis[b]);
        }
        return ans;
    }

    vector<uint64_t> buildRREF() const {
        auto rref = basis;
        for (int b = 0; b < B; b++) {
            if (rref[b] == 0) continue;
            for (int hi = b + 1; hi < B; hi++) {
                if ((rref[hi] >> b) & 1ULL) rref[hi] ^= rref[b];
            }
        }
        vector<uint64_t> vecs;
        for (int b = 0; b < B; b++) {
            if (rref[b] != 0) vecs.push_back(rref[b]);
        }
        return vecs;
    }

    // 0-indexed k-th smallest distinct subset XOR (k = 0 returns 0).
    // Returns -1 (as signed long long via optional) if k >= 2^rank.
    optional<uint64_t> kthDistinctXor(uint64_t k, const vector<uint64_t>& vecs) const {
        if (rank < 64 && k >= (1ULL << rank)) return nullopt;
        uint64_t ans = 0;
        for (int i = 0; i < (int)vecs.size(); i++) {
            if ((k >> i) & 1ULL) ans ^= vecs[i];
        }
        return ans;
    }

    void merge(const XorBasis<B>& other) {
        for (uint64_t v : other.basis) {
            if (v) insert(v);
        }
    }
};

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    XorBasis<60> xb;
    for (int i = 0; i < n; i++) {
        uint64_t x;
        cin >> x;
        xb.insert(x);
    }
    auto rref = xb.buildRREF();
    cout << xb.rank << ' ' << xb.maxXor() << '\n';
    while (q--) {
        uint64_t k;
        cin >> k;
        auto res = xb.kthDistinctXor(k, rref);
        if (!res) cout << -1 << '\n';
        else cout << *res << '\n';
    }
}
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

- **`1 << k` overflow for $k \ge 31$:** `1` has type `int`, so `1 << 31` is Undefined Behavior and `1 << 40` does NOT produce $2^{40}$! Always write `1ULL << k` (or `1LL << k` for $k \le 62$).
- **Bitwise operator precedence:** `&`, `^`, `|` have LOWER precedence than `==` and `!=`! Always parenthesize: `if ((x & 1) == 0)`.
- **Signed shift right and `<bit>` functions:** C++20 `popcount`, `countr_zero`, `bit_width` ONLY accept **unsigned** integer types (`unsigned`, `uint64_t`). Passing `int` or `long long` fails to compile!
- **1-indexed non-empty $k$-th XOR vs. 0-indexed distinct XOR:** If the problem forbids the empty subset, `0` is formable iff `rank < totalInserted`. When `rank == totalInserted`, shift `k` (1-indexed non-empty `k` becomes 0-indexed `k` directly); when `rank < totalInserted`, 1-indexed `k` becomes 0-indexed `k - 1`.
- **`1ULL << 64` UB:** Never shift a 64-bit integer by `64` or more; guard `if (rank < 64 && k >= (1ULL << rank))`.

---

## 6. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| `<bit>` intrinsics (`popcount`, `countr_zero`, `bit_width`) | $O(1)$ | $O(1)$ |
| Enumerate all submasks over all $2^n$ masks | $O(3^n)$ | $O(1)$ |
| `XorBasis::insert`, `canForm`, `maxXor` | $O(B)$ | $O(B)$ |
| `buildRREF` / `merge` two bases | $O(B^2)$ | $O(B)$ |
| `kthDistinctXor` (after RREF) | $O(\text{rank}) \le O(B)$ | $O(B)$ |
