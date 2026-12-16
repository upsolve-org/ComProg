# Z-Algorithm

The Z-algorithm computes, for every index $i$ in a string $S[0 \dots n - 1]$, the length of the longest common prefix (LCP) of $S$ and its suffix $S[i \dots n - 1]$ in strictly linear $O(N)$ time. Whenever a problem asks about prefix matches starting at arbitrary positions—pattern search, cyclic rotations, or prefix-suffix splits—the $Z$-array is often cleaner and shorter than KMP.

## 1. Formal Definition and Rightmost Z-Box Invariant

For a 0-indexed string $S$ of length $n$, define:

$$Z[i] = \max \bigl\{\, k \in [0, n - i] \mid S[0 \dots k - 1] = S[i \dots i + k - 1] \,\bigr\} \quad \text{for } 1 \le i < n$$

with $Z[0] = 0$ by convention (or $Z[0] = n$ if a problem counts the full string itself).

### Maintaining the Rightmost Z-Box $[L, R]$

As $i$ advances from $1$ to $n - 1$, maintain the inclusive interval $[L, R]$ of a previously found substring match $S[L \dots R] = S[0 \dots R - L]$ maximizing $R$ (initially $L = R = 0$):

1. **Outside the Z-box ($i > R$):** No prior characters at $i$ are known. Start with $Z[i] = 0$ and compare $S[Z[i]]$ against $S[i + Z[i]]$ directly.
2. **Inside the Z-box ($i \le R$):** Because $S[L \dots R] = S[0 \dots R - L]$, the suffix at $i$ matches the suffix at $k = i - L$ for at least the remaining box length $R - i + 1$:
   - **Strictly inside ($Z[i - L] < R - i + 1$):** The mismatch for $i - L$ lies strictly before $R - L$, so the exact same mismatch happens at $i$. Thus $Z[i] = Z[i - L]$ with zero character extensions!
   - **Reaching or crossing $R$ ($Z[i - L] \ge R - i + 1$):** We know at least $R - i + 1$ characters match. Initialize $Z[i] = R - i + 1$ and run the `while` loop starting at index $R + 1$.

Both cases collapse into one line:

```cpp
if (i <= r) z[i] = min(r - i + 1, z[i - l]);
```

After extending $Z[i]$, if $i + Z[i] - 1 > R$, update $L = i$ and $R = i + Z[i] - 1$.

## 2. Proof of $O(N)$ Time Complexity

Count all character comparisons performed by the inner `while` loop:

- **Mismatch comparisons:** Each index $i \in [1, n - 1]$ breaks out of the `while` loop at most once, giving at most $n - 1$ failing comparisons.
- **Matching comparisons:** Whenever the `while` loop succeeds and increments `z[i]`, we are comparing index $i + Z[i]$ strictly to the right of the old $R$ (if $i > R$, obviously $i + Z[i] > R$; if $i \le R$ and $Z[i - L] < R - i + 1$, the first comparison fails immediately; if $Z[i - L] \ge R - i + 1$, we start at $i + (R - i + 1) = R + 1 > R$). Therefore every successful increment pushes $R$ strictly right by $1$.
- Because $R$ starts at $0$, never decreases, and cannot exceed $n - 1$, there are at most $n - 1$ successful comparisons in total.

Total comparisons $\le 2n - 2$, guaranteeing worst-case $O(N)$ time!

## 3. Exact Comparison: Z-Algorithm vs. KMP

| Criterion | Z-Algorithm ($Z[i]$) | KMP Prefix Function ($\pi[i]$) |
| :--- | :--- | :--- |
| Value at index $i$ | Longest prefix of $S$ **starting** at $i$ | Longest proper border of $S[0 \dots i]$ **ending** at $i$ |
| Pattern search `P + '#' + T` | $Z[i] = |P|$ directly yields start index $i - |P| - 1$ | $\pi[i] = |P|$ yields end index |
| Online / streaming text | Not online (needs characters ahead of $i$) | Online with $O(|P|)$ memory |
| String DP automaton | Not suited for DP transitions | Direct $O(26 |P|)$ automaton |
| Prefix-suffix LCP at $i$ | $O(1)$ lookup $Z[i]$ | Must traverse border chain |
| Count all prefix frequencies | Difference array on $Z[i]$ + suffix sums | Reverse accumulation along $\pi[k - 1]$ |

## 4. Core Applications

1. **Pattern Matching:** Run Z on $W = P + \text{'\#'} + T$ (with sentinel outside the alphabet). Every $i > |P|$ with $Z[i] = |P|$ gives a match starting at $i - |P| - 1$ in $T$.
2. **Cyclic Shift Matching:** String $B$ is a cyclic rotation of $A$ ($|A| = |B| = n$) iff $B$ occurs in $A + A$. Compute $Z$ on $B + \text{'\#'} + A + A$; each $i \in [n + 1, 2n]$ with $Z[i] = n$ marks a valid left-shift offset $i - (n + 1)$.
3. **Number of Distinct Substrings ($O(N^2)$):** Maintain the reversed prefix `rev`. When prepending the next character $c$, the new substrings ending at $c$ correspond to prefixes of `rev`. The longest prefix already seen earlier has length $\max_{i \ge 1} Z[i]$, so appending $c$ contributes exactly $|\text{rev}| - \max_{i \ge 1} Z[i]$ new distinct substrings!
4. **Shortest Exact Period:** The smallest $p \mid n$ such that $S$ repeats $S[0 \dots p - 1]$ is the smallest divisor $p$ of $n$ satisfying $p + Z[p] = n$ (or $p = n$ if none exists).

## 5. Worked Dry Run

Trace `z_function("aabcaabxaaaz")` ($n = 12$):

| $i$ | `s[i]` | Old $[L, R]$ | Branch | Init $Z[i]$ | Extensions | Final $Z[i]$ | New $[L, R]$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $1$ | `'a'` | $[0, 0]$ | $i > R$ | $0$ | `s[0]==s[1]` | $1$ | $[1, 1]$ |
| $2$ | `'b'` | $[1, 1]$ | $i > R$ | $0$ | none | $0$ | $[1, 1]$ |
| $3$ | `'c'` | $[1, 1]$ | $i > R$ | $0$ | none | $0$ | $[1, 1]$ |
| $4$ | `'a'` | $[1, 1]$ | $i > R$ | $0$ | `s[0..2]==s[4..6]` | $3$ | $[4, 6]$ |
| $5$ | `'a'` | $[4, 6]$ | Inside: $Z[1]=1 < 2$ | $1$ | none | $1$ | $[4, 6]$ |
| $6$ | `'b'` | $[4, 6]$ | Inside: $Z[2]=0 < 1$ | $0$ | none | $0$ | $[4, 6]$ |
| $7$ | `'x'` | $[4, 6]$ | $i > R$ | $0$ | none | $0$ | $[4, 6]$ |
| $8$ | `'a'` | $[4, 6]$ | $i > R$ | $0$ | `s[0..1]==s[8..9]` | $2$ | $[8, 9]$ |
| $9$ | `'a'` | $[8, 9]$ | Boundary: $Z[1]=1 = 1$ | $1$ | `s[1]==s[10]` | $2$ | $[9, 10]$ |
| $10$ | `'a'` | $[9, 10]$ | Boundary: $Z[1]=1 = 1$ | $1$ | none | $1$ | $[9, 10]$ |
| $11$ | `'z'` | $[9, 10]$ | $i > R$ | $0$ | none | $0$ | $[9, 10]$ |

Notice $i = 5$ finishes in $O(1)$ inside the Z-box, $i = 9$ hits the boundary and extends $R$ from $9$ to $10$, and $R$ advances monotonically $0 \to 1 \to 6 \to 9 \to 10$.

## 6. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> z_function(const string& s) {
    int n = (int)s.size();
    vector<int> z(n, 0);
    for (int i = 1, l = 0, r = 0; i < n; i++) {
        if (i <= r) z[i] = min(r - i + 1, z[i - l]);
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
        if (i + z[i] - 1 > r) {
            l = i;
            r = i + z[i] - 1;
        }
    }
    return z;
}

vector<int> z_search(const string& text, const string& pattern, char sep = '\0') {
    int m = (int)pattern.size();
    vector<int> matches;
    if (m == 0) {
        for (int i = 0; i <= (int)text.size(); i++) matches.push_back(i);
        return matches;
    }
    string combined;
    combined.reserve(pattern.size() + 1 + text.size());
    combined += pattern;
    combined.push_back(sep);
    combined += text;
    vector<int> z = z_function(combined);
    for (int i = m + 1; i < (int)z.size(); i++) {
        if (z[i] == m) matches.push_back(i - m - 1);
    }
    return matches;
}

vector<int> cyclic_shift_offsets(const string& a, const string& b) {
    int n = (int)a.size();
    if (n != (int)b.size()) return {};
    if (n == 0) return {0};
    string combined;
    combined.reserve(3 * n + 1);
    combined += b;
    combined.push_back('\0');
    combined += a;
    combined += a;
    vector<int> z = z_function(combined);
    vector<int> shifts;
    for (int i = n + 1; i <= 2 * n; i++) {
        if (z[i] == n) shifts.push_back(i - n - 1);
    }
    return shifts;
}

long long count_distinct_substrings(const string& s) {
    long long total = 0;
    string rev;
    rev.reserve(s.size());
    for (char c : s) {
        rev.insert(rev.begin(), c);
        vector<int> z = z_function(rev);
        int best = 0;
        for (int i = 1; i < (int)z.size(); i++) best = max(best, z[i]);
        total += (int)rev.size() - best;
    }
    return total;
}

int main() {
    string s;
    if (!(cin >> s)) return 0;
    vector<int> z = z_function(s);
    cout << "Z-array:";
    for (int v : z) cout << ' ' << v;
    cout << '\n';
    cout << "Distinct substrings: " << count_distinct_substrings(s) << '\n';
    string t;
    if (cin >> t) {
        vector<int> shifts = cyclic_shift_offsets(s, t);
        cout << "Cyclic shift offsets:";
        for (int k : shifts) cout << ' ' << k;
        cout << '\n';
    }
}
```

Example input:

```text
aabcaabxaaaz
```

Example output:

```text
Z-array: 0 1 0 0 3 1 0 0 2 2 1 0
Distinct substrings: 66
```

## 7. Common Pitfalls

- **Mixing inclusive `[l, r]` with half-open `[l, r)`:** With inclusive `[l, r]`, check `i <= r`, use `r - i + 1`, and update when `i + z[i] - 1 > r`. With half-open `[l, r)`, check `i < r`, use `r - i`, and update when `i + z[i] > r`. Mixing the two causes silent off-by-one errors or $O(N^2)$ degradation!
- **Sentinel character appearing inside input:** Using `'#'` breaks if input contains arbitrary printable ASCII. `'\0'` is completely safe in `std::string` (which stores its explicit length, unlike C-strings) or use `vector<int>` with `-1`.
- **Forgetting `z[0]` convention:** Because `z[0]` is left as `0`, remember to handle the full string separately if counting prefix occurrences or computing `max` over suffixes.
- **Using $O(N^2)$ distinct substrings when $N > 5000$:** For $N \le 3000$, incremental Z-algorithm is fast and bug-free; for $N = 10^5$, switch to Suffix Array + Kasai LCP or Suffix Automaton.

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Compute $Z$-array of length $N$ | $O(N)$ | $O(N)$ |
| Pattern matching ($|P| = M, |T| = N$) | $O(N + M)$ | $O(N + M)$ |
| All cyclic shift offsets ($|A| = |B| = N$) | $O(N)$ | $O(N)$ |
| Count distinct substrings (incremental Z) | $O(N^2)$ | $O(N)$ |
| Convert $Z \leftrightarrow \pi$ | $O(N)$ | $O(N)$ |
