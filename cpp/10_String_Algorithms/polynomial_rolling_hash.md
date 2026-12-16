# Polynomial Rolling Hash

A polynomial rolling hash compresses any string $S = s_0 s_1 \dots s_{n-1}$ into prefix fingerprints so that any substring $S[l \dots r - 1]$ can be hashed in $O(1)$ time after $O(N)$ preprocessing. Paired with a reversed hash and binary search, it delivers $O(1)$ palindrome checks and $O(\log N)$ longest common prefix (LCP) and lexicographical comparisons between arbitrary substrings.

## 1. Mathematical Formulation

Choose a base $B$ and prime modulus $M$ with $\gcd(B, M) = 1$, and map each character to a positive integer $v(c) \ge 1$ (e.g., `unsigned char(c)` or `c - 'a' + 1`). Define prefix hashes $H[0 \dots n]$ and powers $P[0 \dots n]$:

$$H[0] = 0, \qquad H[i + 1] = \bigl(H[i] \cdot B + v(s_i)\bigr) \bmod M, \qquad P[i] = B^i \bmod M$$

Then $H[k] = \sum_{j=0}^{k-1} v(s_j) B^{k - 1 - j} \bmod M$. For any half-open interval $[l, r)$ of length $L = r - l$, subtracting the shifted prefix $H[l] \cdot B^L$ isolates the substring polynomial:

$$H(S[l \dots r - 1]) = \bigl(H[r] - H[l] \cdot P[r - l]\bigr) \bmod M$$

In C++, because `%` returns a negative remainder for negative dividends, write:

```cpp
long long val = (h[r] - h[l] * p[r - l]) % MOD;
if (val < 0) val += MOD;
```

### Why $v(\text{'a'})$ Must Be Non-Zero

If $v(\text{'a'}) = 0$, then `"a"`, `"aa"`, and `"aaa"` all hash to $0$, and `"ab"` collides with `"aab"`. Always map characters to strictly positive integers.

## 2. Birthday Paradox and Anti-Hash Defense

If your algorithm computes hashes of $K$ distinct substrings into $\{0, 1, \dots, M - 1\}$, the birthday-paradox collision probability is:

$$P(\text{collision}) = 1 - \prod_{i=0}^{K-1} \left(1 - \frac{i}{M}\right) \approx 1 - \exp\!\left(-\frac{K(K - 1)}{2M}\right) \approx \frac{K^2}{2M}$$

| Moduli Setup | Effective Space $M$ | $K = 10^5$ Substrings ($K^2 / 2M$) | $K = 10^6$ Substrings ($K^2 / 2M$) | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| Single 32-bit prime ($10^9 + 7$) | $\approx 10^9$ | $\approx 5.0$ ($> 99.3\%$ collision) | $\approx 500$ (certain collision) | Unsafe |
| Natural `uint64_t` overflow ($2^{64}$) | $1.84 \times 10^{19}$ | Deterministic Thue-Morse hack | Deterministic Thue-Morse hack | Unsafe on CF |
| Double prime ($10^9+7, 10^9+9$), fixed bases | $\approx 10^{18}$ | Hackable offline via birthday/LLL | Hackable offline via birthday/LLL | Hackable |
| Double prime, runtime-random bases $B_1, B_2$ | $\approx 10^{18}$ | $\approx 5 \times 10^{-9}$ | $\approx 5 \times 10^{-7}$ | Contest-safe |

### Why Single Fixed Hashes Fail on Codeforces

1. **Implicit mod $2^{64}$ (`unsigned long long` overflow):** For **every** odd base $B$, the Thue-Morse string $T_{11}$ of length $2^{11} = 2048$ and its bitwise complement $\overline{T_{11}}$ satisfy $H(T_{11}) \equiv H(\overline{T_{11}}) \pmod{2^{64}}$, because $\prod_{j=0}^{k-1}(B^{2^j} - 1)$ collects a factor of $2^{k(k+1)/2}$. Even randomizing $B$ cannot save mod $2^{64}$!
2. **Single fixed prime $10^9 + 7$ with known base (e.g., $B = 31, 131$):** Even without an adversary, $10^5$ substrings collide naturally by the birthday paradox. Against a hacker, colliding pairs of length $20$ take milliseconds to precompute.
3. **Solution — Double Random-Base Hashing:** Maintain two independent prime moduli $M_1 = 10^9 + 7$ and $M_2 = 10^9 + 9$ with runtime-random bases $B_1, B_2$ generated once via `mt19937_64` seeded by `chrono::steady_clock::now().time_since_epoch().count()`. Pack the pair `(x1, x2)` into a single `uint64_t` via `(uint64_t(x1) << 32) | uint64_t(x2)` for fast equality and sorting. (An alternative single-modulus option is the Mersenne prime $M = 2^{61} - 1$ using `__uint128_t` with a random base.)

## 3. Palindromes, $O(\log N)$ LCP, and Lexicographical Order

### $O(1)$ Palindrome Queries

Build a second prefix hash $H_R$ on the reversed string $R = S^{\text{rev}}$. Substring $S[l \dots r - 1]$ corresponds to $R[n - r \dots n - l - 1]$, so:

$$S[l \dots r - 1] \text{ is a palindrome} \iff H_S(l, r) = H_R(n - r, n - l)$$

### $O(\log N)$ LCP and Substring Comparison

To compute $\operatorname{LCP}(i, j)$ between suffixes $S[i \dots]$ and $S[j \dots]$:
1. Binary search the largest $L \in [0, \min(n - i, n - j)]$ such that $H(i, i + L) = H(j, j + L)$.
2. To compare two arbitrary substrings $S[l_1 \dots r_1 - 1]$ and $S[l_2 \dots r_2 - 1]$ lexicographically:
   - Let $L = \min(\operatorname{LCP}(l_1, l_2), r_1 - l_1, r_2 - l_2)$.
   - If $L = r_1 - l_1$ or $L = r_2 - l_2$, compare lengths $r_1 - l_1$ vs $r_2 - l_2$.
   - Otherwise, compare the first mismatching characters $S[l_1 + L]$ and $S[l_2 + L]$.

## 4. Worked Dry Run

Trace $S = \text{"ababa"}$ ($n = 5$) with toy modulus $M = 101$, base $B = 31$, and $v(\text{'a'}) = 1, v(\text{'b'}) = 2$:

| Index $i$ | Char $s_i$ | $v(s_i)$ | $P[i] = 31^i \bmod 101$ | $H[i]$ (forward) | Reversed Char $r_i$ | $H_R[i]$ (reverse) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | — | — | $1$ | $0$ | — | $0$ |
| $1$ | `'a'` | $1$ | $31$ | $1$ | `'a'` | $1$ |
| $2$ | `'b'` | $2$ | $52$ | $33$ | `'b'` | $33$ |
| $3$ | `'a'` | $1$ | $97$ | $(33 \cdot 31 + 1) \bmod 101 = 14$ | `'a'` | $14$ |
| $4$ | `'b'` | $2$ | $78$ | $(14 \cdot 31 + 2) \bmod 101 = 32$ | `'b'` | $32$ |
| $5$ | `'a'` | $1$ | $95$ | $(32 \cdot 31 + 1) \bmod 101 = 84$ | `'a'` | $84$ |

Verify two queries:
1. **Substring equality $S[0..2]$ vs $S[2..4]$ (`"aba"` vs `"aba"`):**
   - $H(0, 3) = (14 - 0 \cdot 97) \bmod 101 = 14$.
   - $H(2, 5) = (84 - 33 \cdot 97) \bmod 101 = (-3117) \bmod 101 = 14$ (match!).
2. **Palindrome check on $S[1..3] = \text{"bab"}$:**
   - Forward: $H_S(1, 4) = (32 - 1 \cdot 97) \bmod 101 = (-65) \bmod 101 = 36$.
   - Reverse $[5 - 4, 5 - 1) = [1, 4)$: $H_R(1, 4) = (32 - 1 \cdot 97) \bmod 101 = 36$ (palindrome!).

## 5. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct DoubleHash {
    static constexpr long long MOD1 = 1'000'000'007;
    static constexpr long long MOD2 = 1'000'000'009;

    static pair<long long, long long> shared_bases() {
        static const pair<long long, long long> bases = [] {
            mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
            long long b1 = uniform_int_distribution<long long>(256, MOD1 - 2)(rng);
            long long b2 = uniform_int_distribution<long long>(256, MOD2 - 2)(rng);
            return make_pair(b1, b2);
        }();
        return bases;
    }

    string s;
    int n = 0;
    long long b1 = 0, b2 = 0;
    vector<long long> p1, p2, h1, h2, rh1, rh2;

    explicit DoubleHash(const string& str) : s(str), n((int)str.size()) {
        auto [base1, base2] = shared_bases();
        b1 = base1;
        b2 = base2;
        p1.assign(n + 1, 1);
        p2.assign(n + 1, 1);
        h1.assign(n + 1, 0);
        h2.assign(n + 1, 0);
        rh1.assign(n + 1, 0);
        rh2.assign(n + 1, 0);
        for (int i = 0; i < n; i++) {
            p1[i + 1] = (p1[i] * b1) % MOD1;
            p2[i + 1] = (p2[i] * b2) % MOD2;
            long long v = static_cast<unsigned char>(s[i]);
            h1[i + 1] = (h1[i] * b1 + v) % MOD1;
            h2[i + 1] = (h2[i] * b2 + v) % MOD2;
            long long rv = static_cast<unsigned char>(s[n - 1 - i]);
            rh1[i + 1] = (rh1[i] * b1 + rv) % MOD1;
            rh2[i + 1] = (rh2[i] * b2 + rv) % MOD2;
        }
    }

    // Half-open [l, r) hash packed into uint64_t
    uint64_t get(int l, int r) const {
        int len = r - l;
        long long x1 = (h1[r] - h1[l] * p1[len]) % MOD1;
        if (x1 < 0) x1 += MOD1;
        long long x2 = (h2[r] - h2[l] * p2[len]) % MOD2;
        if (x2 < 0) x2 += MOD2;
        return (static_cast<uint64_t>(x1) << 32) | static_cast<uint64_t>(x2);
    }

    // Hash of s[l..r-1] read in reverse
    uint64_t get_rev(int l, int r) const {
        int rl = n - r, rr = n - l, len = r - l;
        long long x1 = (rh1[rr] - rh1[rl] * p1[len]) % MOD1;
        if (x1 < 0) x1 += MOD1;
        long long x2 = (rh2[rr] - rh2[rl] * p2[len]) % MOD2;
        if (x2 < 0) x2 += MOD2;
        return (static_cast<uint64_t>(x1) << 32) | static_cast<uint64_t>(x2);
    }

    bool is_palindrome(int l, int r) const {
        return get(l, r) == get_rev(l, r);
    }

    int lcp(int i, int j) const {
        int lo = 0, hi = n - max(i, j);
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (get(i, i + mid) == get(j, j + mid)) lo = mid;
            else hi = mid - 1;
        }
        return lo;
    }

    // Returns -1 if s[l1..r1) < s[l2..r2), 0 if equal, +1 if greater
    int compare(int l1, int r1, int l2, int r2) const {
        int len1 = r1 - l1, len2 = r2 - l2;
        int common = min({lcp(l1, l2), len1, len2});
        if (common == len1 || common == len2) {
            return (len1 > len2) - (len1 < len2);
        }
        return (s[l1 + common] > s[l2 + common]) - (s[l1 + common] < s[l2 + common]);
    }
};

int main() {
    string s;
    if (!(cin >> s)) return 0;
    DoubleHash dh(s);
    string op;
    while (cin >> op) {
        if (op == "eq") {
            int l1, r1, l2, r2;
            cin >> l1 >> r1 >> l2 >> r2;
            cout << (dh.get(l1, r1) == dh.get(l2, r2) ? "YES" : "NO") << '\n';
        } else if (op == "pal") {
            int l, r;
            cin >> l >> r;
            cout << (dh.is_palindrome(l, r) ? "YES" : "NO") << '\n';
        } else if (op == "lcp") {
            int i, j;
            cin >> i >> j;
            cout << dh.lcp(i, j) << '\n';
        }
    }
}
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

- **32-bit multiplication overflow:** `h[l] * p[len]` can reach $10^{18}$, which overflows `int`. Always keep `h1, h2, p1, p2` as `long long` (64-bit signed).
- **Negative modulo in C++:** Writing `(h[r] - h[l] * p[len]) % MOD` without adding `MOD` when negative produces values in $(-M, 0)$, causing identical substrings to compare unequal!
- **Different random bases across two strings:** Because `shared_bases()` uses a `static const` pair initialized once per process, every `DoubleHash` instance built on different strings shares the exact same bases so cross-string hashes compare validly.
- **Using `int` shift `x1 << 32`:** Shifting a 32-bit signed `int` by 32 is undefined behavior in C++. Always cast to `uint64_t` before shifting.

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Build forward + reverse tables | $O(N)$ | $O(N)$ |
| Substring hash `get(l, r)` | $O(1)$ | $O(1)$ |
| Palindrome check `is_palindrome(l, r)` | $O(1)$ | $O(1)$ |
| Longest Common Prefix `lcp(i, j)` | $O(\log N)$ | $O(1)$ |
| Lexicographical substring compare | $O(\log N)$ | $O(1)$ |
| Sort $K$ substrings using `compare` | $O(K \log K \log N)$ | $O(K)$ |
