# Digit Dynamic Programming

Digit DP answers counting or summation queries over huge integer intervals $[L, R]$ (up to $10^{18}$ or even $10^{10000}$) where validity depends on base-$B$ digits. Instead of iterating over $R - L + 1$ integers, we construct numbers **one digit at a time** from most-significant to least-significant, collapsing all prefixes with identical future constraints into one DP state.

---

## 1. State Design Framework: Digit Automaton

Given an upper bound $X$ with decimal digits $d_0 d_1 \dots d_{D-1}$:

| Component | Specification |
|---|---|
| **Range Reduction** | Count in $[L, R]$ via $F(R) - F(L - 1)$ (or $F(R) - F(L) + \text{valid}(L)$ when $L$ is a huge string) |
| **State** | `(rem, prop, tight, started)` where `rem` = remaining digits to place ($D \dots 0$), `prop` = problem-specific summary (digit sum mod $K$, previous digit, bitmask of used digits, etc.), `tight` $\in \{0, 1\}$, `started` $\in \{0, 1\}$ |
| **Base Case** | `rem == 0`: return `1` if `prop` satisfies the target condition (and check whether `started == 0`, i.e., the number `0` itself, should count!) |
| **Transition** | Upper digit bound is `hi = digits[pos]` if `tight` else `9`. For each $c \in [0, \text{hi}]$: `ntight = tight and (c == hi)`; `nstarted = started or (c != 0)`; update `prop` only when `nstarted` is true |
| **Evaluation Order** | Top-down recursion from `rem = D` down to `0`, or bottom-up layer by layer over `pos = 0..D-1` |
| **Answer** | `solve(R) - solve(L - 1)` (taken modulo $M$ if required, normalized to $[0, M - 1]$) |
| **Reconstruction** | To find the $K$-th valid integer in $[0, R]$, greedily pick the smallest digit $c$ whose subtree count is $\ge K$, subtracting smaller counts from $K$ |

---

## 2. The Two Essential Flags: `tight` and `started`

### A. `tight` (Prefix-Match Constraint)
- `tight = True`: every digit placed so far matches $X$'s prefix, so the next digit cannot exceed `digits[pos]`.
- `tight = False`: some earlier digit was strictly smaller than $X$'s digit, so all remaining positions are free to pick any digit in `[0..9]`.
- At any position, at most **one** prefix of digits has `tight = True` (the exact prefix of $X$).

### B. `started` (Leading-Zero Isolation)
Whenever we pad shorter numbers with leading zeros (e.g., representing `7` as `007` when $X = 325$):
- If `started == False` and we place `c == 0`, that `0` is a **leading zero**, NOT an actual digit of the number!
- **When `started` is Mandatory:**
  - *No two equal adjacent digits:* `007` must be valid, not rejected because of `0 == 0`! Only check `c == prev` when `started == True`.
  - *Count of digit `0` / bitmask of distinct digits:* Leading zeros must not increment the zero-count or set bit `0` in the bitmask.
  - *Palindromes or product of digits:* Leading zeros must not multiply the product by `0`.
- **When `started` can be omitted:** Pure additive properties like "sum of digits mod $K$" or "value mod $K$", because adding $0$ changes neither sum nor value.

---

## 3. Multi-Query Optimization: Memoizing ONLY `!tight && started`

Suppose a problem gives $Q = 10^5$ queries `[L_i, R_i]`. Clearing the entire DP table per query wastes $O(Q \cdot D \cdot S)$ time.

**Key Insight:**
1. A state with `tight == True` depends on the exact remaining digits of $X$ — it is **not** reusable across different bounds $X$.
2. A state with `tight == False` AND `started == True` depends **only** on `(rem, prop)` (how many digits remain to the right, and the current property summary)! It is 100% independent of $X$ and independent of how many total digits $X$ had!
3. Therefore, **index your persistent memo table by `rem` (remaining digits from the right, NOT `pos` from the left!)** and read/write the memo table **only when `not tight and started`**.

**Complexity across $Q$ Queries:** Every `(rem, prop)` entry is computed **at most once across all $Q$ queries combined**! Each additional query only walks the $O(D)$ tight/unstarted spine, taking $O(D \cdot 10)$ time per query instead of $O(D \cdot S \cdot 10)$!

---

## 4. Worked Dry Run: No Adjacent Equal Digits on `[0, 32]`

Count integers $x \in [0, 32]$ with no two equal adjacent digits (`digits = [3, 2]`, $D = 2$):

| Prefix Built | `rem` | `tight` | `started` | `prev` | Allowed Next Digit $c$ | Valid Count |
|---|---|---|---|---|---|---|
| `""` | $2$ | `True` | `False` | `-` | $c = 0$ (stays `started=False`), $c \in \{1, 2\}$ (`tight=False`), $c = 3$ (`tight=True`) | $10 + 18 + 3 = 31$ |
| `"0"` | $1$ | `False` | `False` | `-` | Any $c \in [0..9]$ (leading zero does NOT block $c = 0$!) | $10$ (`0..9`) |
| `"1"` | $1$ | `False` | `True` | $1$ | $c \in [0..9] \setminus \{1\}$ | $9$ (`10, 12..19`) |
| `"2"` | $1$ | `False` | `True` | $2$ | $c \in [0..9] \setminus \{2\}$ | $9$ (`20, 21, 23..29`) |
| `"3"` | $1$ | `True` | `True` | $3$ | $c \in [0..2] \setminus \{3\} = \{0, 1, 2\}$ | $3$ (`30, 31, 32`) |

Total in `[0, 32]` = $10 + 9 + 9 + 3 = 31$. (Check: out of $33$ numbers `0..32`, only `11` and `22` fail $\implies 33 - 2 = 31$!) Notice how without `started`, `"0"` would have set `prev = 0` and falsely rejected the number `0` itself!

### Choosing the Property State (`prop`)

| Problem Requirement | State Component `prop` | State Size $S$ |
|---|---|---|
| Digit sum divisible by $K$ | `sum_mod_k` $\in [0, K - 1]$ | $K$ |
| Number itself divisible by $K$ | `val_mod_k` $\in [0, K - 1]$ (`(val * 10 + d) % K`) | $K$ |
| No two adjacent equal digits | `last_digit` $\in [0, 9]$ | $10$ |
| Uses at most $M$ non-zero digits | `nonzero_cnt` $\in [0, M]$ | $M + 1$ |
| All digits distinct | `used_mask` $\in [0, 2^{10} - 1]$ | $1024$ |
| Avoids forbidden substring pattern | KMP / Aho-Corasick automaton state | $|\text{states}|$ |

---

## 5. Clean Python 3 / PyPy3 Implementation

```python
import sys


def make_no_adjacent_solver():
    # Persistent cross-query memo indexed ONLY by (rem, prev) for (!tight and started)
    # Max 20 digits for 64-bit unsigned integers, prev in 0..9
    memo = [[-1] * 10 for _ in range(21)]

    def count_up_to(x):
        if x < 0:
            return 0
        digits = [int(ch) for ch in str(x)]
        n = len(digits)

        def dfs(pos, prev, tight, started):
            rem = n - pos
            if rem == 0:
                return 1
            if not tight and started and memo[rem][prev] != -1:
                return memo[rem][prev]

            hi = digits[pos] if tight else 9
            total = 0
            for d in range(hi + 1):
                ntight = tight and (d == hi)
                if not started and d == 0:
                    total += dfs(pos + 1, 0, ntight, False)
                else:
                    if started and d == prev:
                        continue
                    total += dfs(pos + 1, d, ntight, True)

            if not tight and started:
                memo[rem][prev] = total
            return total

        return dfs(0, 0, True, False)

    return count_up_to


def count_digit_sum_divisible(low, high, k, mod=1_000_000_007):
    """Iterative Digit DP: count integers in [low, high] with digit sum == 0 (mod k)."""
    def up_to(x):
        if x < 0:
            return 0
        # free[r] = count of strictly-smaller prefixes with digit sum r mod k
        free = [0] * k
        tight_rem = 0
        for ch in str(x):
            lim = int(ch)
            nfree = [0] * k
            for r in range(k):
                ways = free[r]
                if ways == 0:
                    continue
                for d in range(10):
                    nr = (r + d) % k
                    nfree[nr] = (nfree[nr] + ways) % mod
            for d in range(lim):
                nr = (tight_rem + d) % k
                nfree[nr] = (nfree[nr] + 1) % mod
            tight_rem = (tight_rem + lim) % mod
            free = nfree
        return (free[0] + (1 if tight_rem == 0 else 0)) % mod

    return (up_to(high) - up_to(low - 1)) % mod


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    q = data[0]
    count_up_to = make_no_adjacent_solver()
    out = []
    idx = 1
    for _ in range(q):
        l, r = data[idx], data[idx + 1]
        idx += 2
        out.append(str(count_up_to(r) - count_up_to(l - 1)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

---

## 6. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Omitting `started` (leading-zero flag) | `007` rejected for adjacent zeros, or `0` counted in distinct digits | Track `started`; keep `started = False` when placing `0` before first non-zero digit |
| Memoizing `tight == True` across multiple queries | Query 2 reuses Query 1's bound-dependent counts | Only cache and read `memo` when `not tight and started` |
| Indexing cross-query memo by `pos` (from left) instead of `rem` (from right) | `pos = 1` means 2 digits left in a 3-digit query, but 5 digits left in a 6-digit query | Always key cross-query memo by `rem = n - pos` |
| `L = 0` causing `L - 1 = -1` string conversion `"-1"` | `int("-")` crashes with `ValueError` | Guard `if x < 0: return 0` at the top of `count_up_to(x)` |
| Huge $L, R$ up to $10^{10000}$ passed as strings | Decrementing string $L$ is annoying and error-prone | Compute `(solve(R) - solve(L) + is_valid(L)) % MOD` directly on strings |

| Pattern | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Single-Query Digit DP | $O(D \cdot S \cdot B)$ | $O(D \cdot S)$ | $D \le 19$ for $10^{18}$, base $B = 10$ |
| $Q$ Queries with Persistent `!tight && started` Memo | $O(D \cdot S \cdot B + Q \cdot D \cdot B)$ | $O(D \cdot S)$ | Memo indexed by `rem = D - pos` |
| $K$-th Valid Number Reconstruction | $O(D \cdot S \cdot B)$ | $O(D \cdot S)$ | Walk digit-by-digit consuming counts |
