# KMP Prefix Function

The Knuth-Morris-Pratt (KMP) prefix function computes the longest proper border of every prefix of a string in strictly linear $O(N)$ time. Beyond exact pattern matching, the prefix function unlocks minimal periods, prefix frequency counting, and finite-state string automata for dynamic programming.

## 1. Formal Definition of $\pi[i]$

A **border** of a string $X$ is a string that is both a **proper prefix** and a **proper suffix** of $X$ (strictly shorter than $|X|$). For a 0-indexed string $S[0 \dots n-1]$, the prefix function $\pi[0 \dots n-1]$ is defined by:

$$\pi[0] = 0, \qquad \pi[i] = \max \bigl\{\, k \in [0, i] \mid S[0 \dots k-1] = S[i - k + 1 \dots i] \,\bigr\}$$

### The Border Chain Lemma

Every border of $S[0 \dots i]$ that is shorter than $\pi[i]$ is also a border of $S[0 \dots \pi[i] - 1]$, because $S[0 \dots \pi[i] - 1]$ equals the suffix of length $\pi[i]$ of $S[0 \dots i]$. By induction, the complete descending list of all non-empty border lengths of $S[0 \dots i]$ is:

$$\pi[i], \quad \pi[\pi[i] - 1], \quad \pi[\pi[\pi[i] - 1] - 1], \quad \dots$$

To compute $\pi[i]$ from $\pi[0 \dots i-1]$, any border of $S[0 \dots i]$ of length $k > 0$ arises by appending $S[i]$ to a border of $S[0 \dots i-1]$ of length $k - 1$. Therefore we test candidate lengths $j = \pi[i - 1], \pi[j - 1], \dots$ in strictly decreasing order until $S[j] = S[i]$ (giving $\pi[i] = j + 1$) or $j = 0$ (giving $\pi[i] = 0$).

## 2. Amortized $O(N)$ Potential-Function Proof

At first glance, the inner `while` loop looks nested inside the outer `for` loop, suggesting $O(N^2)$. A potential-function argument proves the exact total number of inner iterations is at most $N - 1$:

- Track the current value of $j$ across iterations $i = 1, 2, \dots, n - 1$, and define the potential $\Phi = j \ge 0$.
- Initially, before $i = 1$, $j = \pi[0] = 0$, so $\Phi_0 = 0$.
- In each outer step $i$:
  - Every execution of `j = pi[j - 1]` strictly decreases $j$ by at least $1$ (since $\pi[j - 1] \le j - 1 < j$), so $\Delta \Phi \le -1$.
  - After the `while` loop, the `if s[i] == s[j]: j += 1` line increases $j$ by at most $1$, so $\Delta \Phi \le +1$.
- Across all $n - 1$ outer iterations, $j$ increases by at most $n - 1$ in total, and since $j$ never drops below $0$:

$$(\text{total inner }\texttt{while}\text{ steps}) \le \sum (\text{total increments to } j) - \Phi_{\text{final}} \le n - 1$$

Hence the entire prefix function performs at most $2n - 2$ character comparisons: strictly $O(N)$ worst-case time!

## 3. Core Applications of $\pi$

### A. Overlapping Pattern Search

To find all occurrences (including overlapping ones, e.g., `"aba"` in `"ababa"` at indices `0` and `2`) of pattern $P$ (length $m$) in text $T$ (length $n$):
- **Concatenation method:** Build $W = P + \text{'\#'} + T$ where `'#'` does not appear in $P$ or $T$. Because `'#'` blocks any border from exceeding length $m$, every index $i > m$ with $\pi_W[i] = m$ marks a match ending at $i - (m + 1)$ in $T$, i.e., starting at $i - 2m$.
- **Streaming $O(m)$ memory method:** Compute $\pi$ only on $P$, then maintain the current matched prefix length `j` while scanning $T$ character by character. Whenever `j == m`, record a match and continue with `j = pi[j - 1]` so overlapping matches are never skipped.

### B. Minimal Period of a String

A positive integer $p$ is a **period** of $S$ if $S[i] = S[i + p]$ for all $0 \le i < n - p$. This condition holds if and only if $S[0 \dots n - p - 1] = S[p \dots n - 1]$, meaning $n - p$ is a border length of $S$!

Therefore, the **smallest period** of $S$ is:

$$p = n - \pi[n - 1]$$

- If $n \bmod p = 0$, then $S$ is an exact repetition of its prefix $S[0 \dots p - 1]$ repeated $n / p$ times (minimum compression unit).
- If $n \bmod p \ne 0$, $S$ still tiles with period $p$ except the last block is truncated, and the minimum exact repeating unit is $S$ itself.

### C. Counting Occurrences of Every Prefix in $O(N)$

Suppose we want `cnt[k]` = how many times prefix $S[0 \dots k - 1]$ appears as a substring of $S$, for all $k = 1 \dots n$.
- Start by initializing `ans[pi[i]] += 1` for every $i = 0 \dots n - 1$ (counting each position's longest matching prefix).
- Every occurrence of a prefix of length $k$ also ends an occurrence of its longest border of length $\pi[k - 1]$. Propagate counts down the border DAG in reverse length order $k = n - 1, \dots, 1$: `ans[pi[k - 1]] += ans[k]`.
- Finally, add $1$ to every `ans[k]` for the prefix $S[0 \dots k - 1]$ itself. Total time: $O(N)$.

### D. KMP Automaton ($O(\Sigma N)$ Transitions)

When doing DP over generated strings (e.g., "count strings of length $L$ that do not contain forbidden pattern $P$"), we need `aut[len][c]`: the new matched prefix length if we currently match `len` characters of $P$ and append character `c`. Naive fallback inside DP costs $O(L \cdot m^2)$, whereas precomputing the automaton takes $O(\Sigma m)$:

$$\text{aut}[i][c] = \begin{cases} i + 1 & \text{if } i < m \text{ and } c = P[i] \\ 0 & \text{if } i = 0 \text{ and } c \ne P[0] \\ \text{aut}[\pi[i - 1]][c] & \text{otherwise} \end{cases}$$

Because $\pi[i - 1] < i$, `aut[pi[i - 1]][c]` is already computed when processing state $i$, turning each transition into $O(1)$!

## 4. Worked Dry Run

Trace `prefix_function("ababaca")` ($n = 7$):

| $i$ | $s[i]$ | Starting $j = \pi[i-1]$ | Inner `while` Fallbacks | Match `s[i] == s[j]`? | Final $\pi[i]$ | Inner Steps |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | `'a'` | — | — | base case | $0$ | $0$ |
| $1$ | `'b'` | $0$ | none | `'b' != 'a'` | $0$ | $0$ |
| $2$ | `'a'` | $0$ | none | `'a' == 'a'` $\to j=1$ | $1$ | $0$ |
| $3$ | `'b'` | $1$ | none | `'b' == 'b'` $\to j=2$ | $2$ | $0$ |
| $4$ | `'a'` | $2$ | none | `'a' == 'a'` $\to j=3$ | $3$ | $0$ |
| $5$ | `'c'` | $3$ | $3 \to \pi[2]=1 \to \pi[0]=0$ | `'c' != 'a'` | $0$ | $2$ |
| $6$ | `'a'` | $0$ | none | `'a' == 'a'` $\to j=1$ | $1$ | $0$ |

Notice that at $i = 5$, `j` fell from $3 \to 1 \to 0$ (2 fallback steps), spending potential that was saved during $i = 2, 3, 4$ (3 increments). Total inner steps across the whole run: $2 \le 7 - 1$.

## 5. Implementation (Python 3 / PyPy3)

```python
import sys


def prefix_function(s: str) -> list[int]:
    n = len(s)
    pi = [0] * n
    j = 0
    for i in range(1, n):
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi


def kmp_search(text: str, pattern: str) -> list[int]:
    """Return all 0-indexed start positions of pattern in text (overlapping)."""
    m = len(pattern)
    if m == 0:
        return list(range(len(text) + 1))
    pi = prefix_function(pattern)
    matches = []
    j = 0
    for i, ch in enumerate(text):
        while j > 0 and ch != pattern[j]:
            j = pi[j - 1]
        if ch == pattern[j]:
            j += 1
        if j == m:
            matches.append(i - m + 1)
            j = pi[j - 1]
    return matches


def minimal_period(s: str) -> tuple[int, bool]:
    """Return (smallest_period, is_exact_repetition)."""
    n = len(s)
    if n == 0:
        return 0, True
    pi = prefix_function(s)
    p = n - pi[-1]
    return p, (n % p == 0)


def count_prefix_occurrences(s: str) -> list[int]:
    """Return cnt[1..n] where cnt[k] is occurrences of s[:k] in s."""
    n = len(s)
    pi = prefix_function(s)
    ans = [0] * (n + 1)
    for x in pi:
        ans[x] += 1
    for k in range(n - 1, 0, -1):
        ans[pi[k - 1]] += ans[k]
    for k in range(1, n + 1):
        ans[k] += 1
    return ans


def kmp_automaton(pattern: str, alpha: int = 26) -> list[list[int]]:
    """Build O(alpha * m) transition table aut[state][char_id] for DP."""
    m = len(pattern)
    pi = prefix_function(pattern)
    aut = [[0] * alpha for _ in range(m + 1)]
    for i in range(m + 1):
        for c in range(alpha):
            if i < m and ord(pattern[i]) - 97 == c:
                aut[i][c] = i + 1
            elif i > 0:
                aut[i][c] = aut[pi[i - 1]][c]
            else:
                aut[i][c] = 0
    return aut


def main():
    data = sys.stdin.read().split()
    if len(data) < 2:
        return
    pattern, text = data[0], data[1]
    pos = kmp_search(text, pattern)
    period, exact = minimal_period(pattern)
    print(f"Matches: {pos}")
    print(f"Minimal period of pattern: {period} (exact={exact})")


if __name__ == "__main__":
    main()
```

Example input:

```text
aba abababa
```

Example output:

```text
Matches: [0, 2, 4]
Minimal period of pattern: 2 (exact=False)
```

## 6. Common Pitfalls

- **Forgetting `j = pi[j - 1]` after a full match:** Setting `j = 0` after `j == m` misses overlapping occurrences such as `"aba"` inside `"ababa"`.
- **Separator collision in `P + '#' + T`:** If `'#'` can appear in the input alphabet (for example, arbitrary printable ASCII), use a sentinel outside the alphabet (like `'\0'`) or use the streaming `kmp_search` function above, which requires no sentinel at all.
- **Off-by-one in border jumps:** The border of the prefix of length `j` lives at index `j - 1`, so the fallback is always `j = pi[j - 1]`, never `pi[j]`.
- **Confusing smallest period with exact period:** For `"ababa"`, $n = 5$ and $\pi[4] = 3$, so $p = 5 - 3 = 2$. While `"ab"` tiles `"ababa"` with a partial last block, $5 \bmod 2 \ne 0$, so `"ababa"` is not an exact power of `"ab"`.

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Prefix function $\pi$ on string of length $N$ | $O(N)$ | $O(N)$ |
| Pattern search of $P$ ($M$) in $T$ ($N$) | $O(N + M)$ | $O(M)$ streaming / $O(N + M)$ concat |
| Minimal period | $O(N)$ | $O(N)$ |
| Count occurrences of every prefix | $O(N)$ | $O(N)$ |
| KMP automaton over alphabet size $\Sigma$ | $O(\Sigma M)$ | $O(\Sigma M)$ |
