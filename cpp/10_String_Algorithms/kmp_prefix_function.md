# KMP Prefix Function

The Knuth-Morris-Pratt (KMP) prefix function computes the longest proper border of every prefix of a string in strictly linear $O(N)$ worst-case time. Beyond exact pattern search, the prefix function solves minimal period detection, linear-time prefix occurrence counting, and $O(26 M)$ finite-state automaton transitions for string DP.

## 1. Formal Definition of $\pi[i]$

A **border** of a string $X$ is a string that is both a **proper prefix** and a **proper suffix** of $X$ (strictly shorter than $|X|$). For a 0-indexed string $S[0 \dots n - 1]$, define:

$$\pi[0] = 0, \qquad \pi[i] = \max \bigl\{\, k \in [0, i] \mid S[0 \dots k - 1] = S[i - k + 1 \dots i] \,\bigr\}$$

### Border Chain Lemma

Any border of $S[0 \dots i]$ strictly shorter than $\pi[i]$ is simultaneously a border of the prefix $S[0 \dots \pi[i] - 1]$. Applying this recursively, the complete strictly decreasing list of all non-empty border lengths of $S[0 \dots i]$ is:

$$\pi[i], \quad \pi[\pi[i] - 1], \quad \pi[\pi[\pi[i] - 1] - 1], \quad \dots$$

When extending from $i - 1$ to $i$, any border of $S[0 \dots i]$ of length $k > 0$ equals a border of $S[0 \dots i - 1]$ of length $k - 1$ followed by $S[i]$. Testing $j = \pi[i - 1], \pi[j - 1], \dots$ in descending order finds the longest valid $j$ with $S[j] = S[i]$ immediately.

## 2. Amortized $O(N)$ Potential-Function Proof

Although the `while (j > 0 && s[i] != s[j]) j = pi[j - 1];` loop sits inside the outer `for` loop, its total execution count across all $i = 1 \dots n - 1$ is bounded by $n - 1$:

- Define the non-negative potential $\Phi = j \ge 0$, starting at $\Phi_0 = \pi[0] = 0$.
- In each outer iteration $i$:
  - Each step of the inner `while` loop sets $j \leftarrow \pi[j - 1] \le j - 1$, strictly decreasing $\Phi$ by at least $1$ ($\Delta \Phi \le -1$).
  - After the `while` loop, `if (s[i] == s[j]) ++j;` increases $\Phi$ by at most $1$ ($\Delta \Phi \le +1$).
- Because $\Phi$ rises by at most $1$ per outer iteration and can never become negative:

$$(\text{total inner }\texttt{while}\text{ steps}) \le \sum_{i=1}^{n-1} 1 - \Phi_{\text{final}} \le n - 1$$

Each outer iteration performs one comparison that exits the `while` loop plus at most the amortized fallback comparisons, giving at most $2n - 2$ character comparisons in total—guaranteed $O(N)$ worst-case time!

## 3. Core Applications

### A. Overlapping Pattern Search

To locate all occurrences (including overlaps, such as `"aba"` inside `"abababa"` at `0, 2, 4`) of pattern $P$ (length $m$) in text $T$ (length $n$):
- **Concatenation method:** Compute $\pi$ on $W = P + \text{'\#'} + T$ where `'#'` does not appear in $P$ or $T$. Every index $i > m$ with $\pi_W[i] = m$ marks an occurrence starting at $i - 2m$ in $T$.
- **Streaming $O(m)$ memory method:** Compute $\pi$ on $P$ alone, then scan $T$ maintaining `j`. Whenever `j == m`, emit match start `i - m + 1` and immediately fall back `j = pi[j - 1]` so overlapping suffixes remain active.

### B. Minimal Period of a String

An integer $p \in [1, n]$ is a **period** of $S$ iff $S[i] = S[i + p]$ for all $0 \le i < n - p$, which is equivalent to $S[0 \dots n - p - 1] = S[p \dots n - 1]$ (meaning $n - p$ is a border of $S$). Thus the smallest period is:

$$p = n - \pi[n - 1]$$

- If $n \bmod p = 0$, $S$ is an exact repetition of $S[0 \dots p - 1]$ repeated $n / p$ times.
- Otherwise, $p$ is still the smallest tiling period (with a partial final block), while the smallest exact repeating unit has length $n$.

### C. Counting Occurrences of Every Prefix in $O(N)$

Let `cnt[k]` be the number of times prefix $S[0 \dots k - 1]$ occurs in $S$:
1. Initialize `cnt[pi[i]]++` for all $i = 0 \dots n - 1$.
2. For $k = n - 1$ down to $1$, propagate to the longest proper border: `cnt[pi[k - 1]] += cnt[k]`.
3. Add `1` to every `cnt[k]` ($1 \le k \le n$) to count the prefix $S[0 \dots k - 1]$ itself.

### D. KMP Automaton ($O(26 M)$ DP Transitions)

For DP problems such as *"count strings of length $L$ over `'a'..'z'` avoiding forbidden substring $P$"*, precompute `aut[i][c]` = next matched length when currently at prefix length $i$ and appending letter $c$:

$$\text{aut}[i][c] = \begin{cases} i + 1 & \text{if } i < m \text{ and } c = P[i] - \text{'a'} \\ 0 & \text{if } i = 0 \text{ and } c \ne P[0] - \text{'a'} \\ \text{aut}[\pi[i - 1]][c] & \text{otherwise} \end{cases}$$

Since $\pi[i - 1] < i$, row `pi[i - 1]` is already finalized when computing row `i`. Each DP transition becomes an $O(1)$ table lookup `aut[state][c]`.

## 4. Worked Dry Run

Trace `prefix_function("ababaca")` ($n = 7$):

| $i$ | `s[i]` | Initial $j = \pi[i-1]$ | Fallback Chain (`j = pi[j-1]`) | Match `s[i] == s[j]`? | Final $\pi[i]$ | Inner Steps |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | `'a'` | — | — | base case | $0$ | $0$ |
| $1$ | `'b'` | $0$ | none | `'b' != 'a'` | $0$ | $0$ |
| $2$ | `'a'` | $0$ | none | `'a' == 'a'` $\to 1$ | $1$ | $0$ |
| $3$ | `'b'` | $1$ | none | `'b' == 'b'` $\to 2$ | $2$ | $0$ |
| $4$ | `'a'` | $2$ | none | `'a' == 'a'` $\to 3$ | $3$ | $0$ |
| $5$ | `'c'` | $3$ | $3 \to \pi[2]=1 \to \pi[0]=0$ | `'c' != 'a'` | $0$ | $2$ |
| $6$ | `'a'` | $0$ | none | `'a' == 'a'` $\to 1$ | $1$ | $0$ |

Total inner steps: $2 \le 7 - 1$, paid for by the $3$ increments accumulated at $i = 2, 3, 4$.

## 5. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> prefix_function(const string& s) {
    int n = (int)s.size();
    vector<int> pi(n, 0);
    for (int i = 1, j = 0; i < n; i++) {
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) ++j;
        pi[i] = j;
    }
    return pi;
}

// Streaming O(N + M) overlapping pattern search using O(M) memory
vector<int> kmp_search(const string& text, const string& pattern) {
    int m = (int)pattern.size();
    vector<int> matches;
    if (m == 0) {
        for (int i = 0; i <= (int)text.size(); i++) matches.push_back(i);
        return matches;
    }
    vector<int> pi = prefix_function(pattern);
    for (int i = 0, j = 0; i < (int)text.size(); i++) {
        while (j > 0 && text[i] != pattern[j]) j = pi[j - 1];
        if (text[i] == pattern[j]) ++j;
        if (j == m) {
            matches.push_back(i - m + 1);
            j = pi[j - 1];
        }
    }
    return matches;
}

// Returns {smallest_period, is_exact_repetition}
pair<int, bool> minimal_period(const string& s) {
    int n = (int)s.size();
    if (n == 0) return {0, true};
    vector<int> pi = prefix_function(s);
    int p = n - pi[n - 1];
    return {p, n % p == 0};
}

// cnt[k] = number of occurrences of s[0..k-1] inside s (1 <= k <= n)
vector<int> count_prefix_occurrences(const string& s) {
    int n = (int)s.size();
    vector<int> pi = prefix_function(s);
    vector<int> cnt(n + 1, 0);
    for (int x : pi) cnt[x]++;
    for (int k = n - 1; k >= 1; k--) cnt[pi[k - 1]] += cnt[k];
    for (int k = 1; k <= n; k++) cnt[k]++;
    return cnt;
}

// O(26 * M) KMP automaton for string DP over lowercase 'a'..'z'
vector<array<int, 26>> kmp_automaton(const string& pattern) {
    int m = (int)pattern.size();
    vector<int> pi = prefix_function(pattern);
    vector<array<int, 26>> aut(m + 1);
    for (int i = 0; i <= m; i++) {
        for (int c = 0; c < 26; c++) {
            if (i < m && pattern[i] - 'a' == c) {
                aut[i][c] = i + 1;
            } else if (i > 0) {
                aut[i][c] = aut[pi[i - 1]][c];
            } else {
                aut[i][c] = 0;
            }
        }
    }
    return aut;
}

int main() {
    string pattern, text;
    if (!(cin >> pattern >> text)) return 0;
    vector<int> pos = kmp_search(text, pattern);
    auto [period, exact] = minimal_period(pattern);
    cout << "Matches:";
    for (int idx : pos) cout << ' ' << idx;
    cout << '\n';
    cout << "Minimal period: " << period << " (exact=" << (exact ? "true" : "false") << ")\n";
}
```

Example input:

```text
aba abababa
```

Example output:

```text
Matches: 0 2 4
Minimal period: 2 (exact=false)
```

## 6. Common Pitfalls

- **Resetting `j = 0` on a full match:** Always set `j = pi[j - 1]` when `j == m`; setting `j = 0` skips overlapping occurrences.
- **Indexing `pi[j]` instead of `pi[j - 1]`:** The prefix of length `j` ends at index `j - 1`, so its longest proper border is `pi[j - 1]`.
- **Empty pattern `m == 0`:** Guard `m == 0` before indexing `pattern[0]` or `pi[m - 1]`.
- **Sentinel collision in `P + '#' + T`:** If the alphabet can contain `'#'`, prefer the streaming `kmp_search` above, which needs no sentinel and uses only $O(M)$ extra memory.

## 7. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Prefix function $\pi$ on length $N$ | $O(N)$ | $O(N)$ |
| Overlapping pattern search ($|P| = M, |T| = N$) | $O(N + M)$ | $O(M)$ streaming / $O(N + M)$ concat |
| Minimal period | $O(N)$ | $O(N)$ |
| Prefix occurrence counts for all $1 \dots N$ | $O(N)$ | $O(N)$ |
| KMP automaton over alphabet $\Sigma$ | $O(\Sigma M)$ | $O(\Sigma M)$ |
