# Z-Algorithm

The Z-algorithm computes, for every position $i$ in a string $S[0 \dots n-1]$, the length of the longest common prefix (LCP) between the entire string $S$ and the suffix starting at $i$. Like KMP, it runs in strictly linear $O(N)$ time, and for many substring and border problems it yields shorter, more direct solutions than the prefix function.

## 1. Formal Definition and the Z-Box Invariant

For a 0-indexed string $S$ of length $n$, define the $Z$-array by:

$$Z[i] = \max \bigl\{\, k \in [0, n - i] \mid S[0 \dots k - 1] = S[i \dots i + k - 1] \,\bigr\} \quad \text{for } 1 \le i < n$$

By convention, $Z[0] = 0$ (or $Z[0] = n$ depending on the application; setting $Z[0] = 0$ avoids self-matching traps).

### The Rightmost Z-Box `[L, R]`

As we sweep $i$ from $1$ to $n - 1$, we maintain the interval $[L, R]$ of a previously discovered matching substring $S[L \dots R] = S[0 \dots R - L]$ with the **maximum right endpoint $R$** seen so far (initialized to $L = R = 0$).

When computing $Z[i]$:

1. **Case 1 ($i > R$, outside the Z-box):** We have no prior information about characters starting at $i$. Set $Z[i] = 0$ and compare $S[Z[i]]$ against $S[i + Z[i]]$ directly.
2. **Case 2 ($i \le R$, inside the Z-box):** Since $S[L \dots R] = S[0 \dots R - L]$, the suffix starting at $i$ agrees with the suffix starting at $k = i - L$ for at least the remaining length of the box, $R - i + 1$:
   - **Subcase 2a ($Z[i - L] < R - i + 1$):** The mismatch at $i - L$ occurs strictly **inside** the Z-box. Because $S[L \dots R]$ is an exact copy of $S[0 \dots R - L]$, the exact same mismatch happens at $i$, so $Z[i] = Z[i - L]$ immediately with **zero** extra character comparisons!
   - **Subcase 2b ($Z[i - L] \ge R - i + 1$):** The match is guaranteed to reach $R$, and might continue beyond $R$. Initialize $Z[i] = R - i + 1$ and run the naive `while` loop starting past $R$.

Both subcases unify into a single line:

```python
if i <= r:
    z[i] = min(r - i + 1, z[i - l])
```

After extending $Z[i]$ as far as possible, if $i + Z[i] - 1 > R$, update $L = i$ and $R = i + Z[i] - 1$.

## 2. Proof of $O(N)$ Time Complexity

Every iteration of the inner `while` loop either **succeeds** (character match) or **fails** (mismatch or end of string, terminating the `while` loop for index $i$):

- **Failed comparisons:** At most one per outer index $i$, so at most $n - 1$ total.
- **Successful comparisons:** Whenever `z[i]` increments inside the `while` loop, the index being matched satisfies $i + Z[i] > R$ (for Case 1, $i > R$; for Case 2a, the `while` condition fails immediately or never increments; for Case 2b, we start at $i + Z[i] = R + 1$). Therefore, after any successful `while` comparison, $i + Z[i] - 1$ strictly exceeds the old $R$, so $R$ increases by at least the number of successful comparisons in iteration $i$.
- Since $R$ starts at $0$, never decreases, and cannot exceed $n - 1$, the total number of successful comparisons across all $i$ is at most $n - 1$.

Total character comparisons are bounded by $2n - 2$, proving worst-case $O(N)$ time!

## 3. Z-Algorithm vs. KMP: Exact Comparison

Both algorithms compute linear-time self-similarity arrays, and you can convert between them in $O(N)$, but they excel at different tasks:

| Criterion | Z-Algorithm ($Z[i]$) | KMP Prefix Function ($\pi[i]$) |
| :--- | :--- | :--- |
| Meaning at index $i$ | Longest match **starting** at $i$ with prefix $S[0 \dots]$ | Longest border **ending** at $i$ |
| Pattern matching `P + '#' + T` | $Z[i] = |P|$ directly gives match **start** index | $\pi[i] = |P|$ gives match **end** index |
| Streaming online text | Not online (needs lookahead right of $i$) | Naturally online ($O(|P|)$ memory) |
| DP string automaton | Awkward to build transitions | Direct $O(\Sigma |P|)$ automaton |
| Prefix-suffix LCP queries | Direct $O(1)$ lookup $Z[i]$ | Requires walking border tree |
| Count occurrences of every prefix | Trivial difference array on $Z[i]$ (suffix sums) | Reverse DAG accumulation along $\pi[k-1]$ |

## 4. Key Applications

1. **Pattern Matching:** Run Z on $W = P + \text{'\#'} + T$. Every index $i > |P|$ with $Z[i] = |P|$ corresponds to an occurrence of $P$ starting at index $i - |P| - 1$ in $T$.
2. **Cyclic Shift Matching:** String $B$ is a cyclic shift of $A$ (with $|A| = |B| = n$) if and only if $B$ occurs in $A + A$. Run Z on $B + \text{'\#'} + A + A$; any index $i \in [n + 1, 2n]$ with $Z[i] = n$ gives a valid rotation offset $i - (n + 1)$.
3. **Number of Distinct Substrings in $O(N^2)$ (Online):** Maintaining a string $S$, when appending character $c$ to form $S' = S + c$, the new substrings ending at the end of $S'$ are suffixes of $S'$. Reversing $S'$ turns them into prefixes of $(S')^{\text{rev}}$. Computing $Z$ on $(S')^{\text{rev}}$ gives the longest prefix already appearing earlier as $z_{\max} = \max_{i \ge 1} Z[i]$, so appending $c$ adds exactly $|S'| - z_{\max}$ new distinct substrings!
4. **Shortest Repeating Period:** The smallest $p$ dividing $n$ such that $S$ is a repetition of $S[0 \dots p - 1]$ is the smallest $p \mid n$ with $p + Z[p] = n$ (or $p = n$ if none exists).

## 5. Worked Dry Run

Trace `z_function("aabcaabxaaaz")` ($n = 12$):

| $i$ | $S[i]$ | Old $[L, R]$ | Case | Init $Z[i]$ | Extension Matches | Final $Z[i]$ | New $[L, R]$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $1$ | `'a'` | $[0, 0]$ | $i > R$ | $0$ | `s[0]==s[1]` (`'a'`) | $1$ | $[1, 1]$ |
| $2$ | `'b'` | $[1, 1]$ | $i > R$ | $0$ | none | $0$ | $[1, 1]$ |
| $3$ | `'c'` | $[1, 1]$ | $i > R$ | $0$ | none | $0$ | $[1, 1]$ |
| $4$ | `'a'` | $[1, 1]$ | $i > R$ | $0$ | `s[0..2]==s[4..6]` (`"aab"`) | $3$ | $[4, 6]$ |
| $5$ | `'a'` | $[4, 6]$ | Inside: $Z[1]=1 < 2$ | $1$ | none (`s[1]!=s[6]`) | $1$ | $[4, 6]$ |
| $6$ | `'b'` | $[4, 6]$ | Inside: $Z[2]=0 < 1$ | $0$ | none (`s[0]!=s[6]`) | $0$ | $[4, 6]$ |
| $7$ | `'x'` | $[4, 6]$ | $i > R$ | $0$ | none | $0$ | $[4, 6]$ |
| $8$ | `'a'` | $[4, 6]$ | $i > R$ | $0$ | `s[0..1]==s[8..9]` (`"aa"`) | $2$ | $[8, 9]$ |
| $9$ | `'a'` | $[8, 9]$ | Boundary: $Z[1]=1 = 1$ | $1$ | `s[1]==s[10]` (`'a'`) | $2$ | $[9, 10]$ |
| $10$ | `'a'` | $[9, 10]$ | Boundary: $Z[1]=1 = 1$ | $1$ | none (`s[1]!=s[11]`) | $1$ | $[9, 10]$ |
| $11$ | `'z'` | $[9, 10]$ | $i > R$ | $0$ | none | $0$ | $[9, 10]$ |

Observe all three branches: $i = 5$ reuses $Z[1]$ with zero extensions; $i = 9$ hits the right boundary $R = 9$ and extends to $R = 10$; and $R$ advances monotonically $0 \to 1 \to 6 \to 9 \to 10$.

## 6. Implementation (Python 3 / PyPy3)

```python
import sys


def z_function(s: str) -> list[int]:
    n = len(s)
    z = [0] * n
    l = r = 0
    for i in range(1, n):
        if i <= r:
            z[i] = min(r - i + 1, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] - 1 > r:
            l, r = i, i + z[i] - 1
    return z


def z_search(text: str, pattern: str, sep: str = "\0") -> list[int]:
    """Return all 0-indexed start positions of pattern in text."""
    m = len(pattern)
    if m == 0:
        return list(range(len(text) + 1))
    z = z_function(pattern + sep + text)
    return [i - m - 1 for i in range(m + 1, len(z)) if z[i] == m]


def cyclic_shift_offsets(a: str, b: str) -> list[int]:
    """Return all k in [0, n) such that rotating a left by k produces b."""
    n = len(a)
    if n != len(b):
        return []
    if n == 0:
        return [0]
    z = z_function(b + "\0" + a + a)
    return [i - n - 1 for i in range(n + 1, 2 * n + 1) if z[i] == n]


def count_distinct_substrings(s: str) -> int:
    """Count distinct non-empty substrings of s in O(N^2) using Z."""
    total = 0
    rev_prefix = ""
    for ch in s:
        rev_prefix = ch + rev_prefix
        z = z_function(rev_prefix)
        total += len(rev_prefix) - (max(z[1:]) if len(z) > 1 else 0)
    return total


def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    s = tokens[0]
    print("Z-array:", z_function(s))
    print("Distinct substrings:", count_distinct_substrings(s))
    if len(tokens) >= 2:
        t = tokens[1]
        print("Cyclic shift offsets:", cyclic_shift_offsets(s, t))


if __name__ == "__main__":
    main()
```

Example input:

```text
aabcaabxaaaz
```

Example output:

```text
Z-array: [0, 1, 0, 0, 3, 1, 0, 0, 2, 2, 1, 0]
Distinct substrings: 66
```

Note that you can also convert between $Z$ and KMP's $\pi$ in $O(N)$: each index $i \ge 1$ with $Z[i] > 0$ implies $\pi[i + k - 1] \ge k$ for $1 \le k \le Z[i]$, which fills $\pi$ in one pass when assigning the earliest index first.

## 7. Common Pitfalls

- **Off-by-one on `[L, R]` convention:** This implementation uses an **inclusive** right bound `[l, r]`, so remaining length is `r - i + 1` and updates use `i + z[i] - 1 > r`. If you prefer a half-open `[l, r)` bound, use `if i < r: z[i] = min(r - i, z[i - l])` and `if i + z[i] > r: l, r = i, i + z[i]`. Never mix the two conventions!
- **Forgetting `Z[0] = 0` vs `Z[0] = n`:** When counting occurrences of every prefix via `Z`, remember to include the whole string itself (`Z[0] = n`). When computing `max(z)` for distinct substrings, exclude index `0` if you set `z[0] = n`.
- **Sentinel appearing in input:** Using `'#'` fails if input strings can contain punctuation. Using `"\0"` (or an integer list with `-1` as sentinel) prevents accidental matches across the boundary.
- **Excessive string concatenation in distinct-substring loop:** For $N \le 3000$, $O(N^2)$ Z-algorithm is fast and tiny to code; for $N > 5000$, use Suffix Automaton or Suffix Array + LCP instead.

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Compute $Z$-array of length $N$ | $O(N)$ | $O(N)$ |
| Pattern matching ($|P| = M, |T| = N$) | $O(N + M)$ | $O(N + M)$ |
| All cyclic shift matches ($|A| = |B| = N$) | $O(N)$ | $O(N)$ |
| Count distinct substrings via incremental Z | $O(N^2)$ | $O(N)$ |
| Convert $Z \leftrightarrow \pi$ | $O(N)$ | $O(N)$ |
