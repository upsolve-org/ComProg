# Longest Increasing Subsequence (LIS), LCS, and Edit Distance

Sequence DP aligns elements within one array (LIS) or between two sequences (LCS and Levenshtein edit distance). While $O(N^2)$ DP suffices for $N \le 5000$, contest constraints up to $N = 2 \times 10^5$ require **$O(N \log N)$ Patience Sorting** with explicit predecessor reconstruction and the **LCS-to-LIS permutation reduction**.

---

## 1. State Design Framework: LIS, LCS, and Edit Distance

| Component | LIS ($O(N \log N)$ Patience Sorting) | LCS of $A[0 \dots N-1], B[0 \dots M-1]$ | Levenshtein Edit Distance |
|---|---|---|---|
| **State** | `tails[k]`: smallest possible tail value of an increasing subsequence of length $k + 1$ | `dp[i][j]`: LCS length of prefixes $A[0..i-1]$ and $B[0..j-1]$ | `dp[i][j]`: min insert/delete/replace ops from $A[0..i-1]$ to $B[0..j-1]$ |
| **Base Case** | `tails` empty | `dp[i][0] = dp[0][j] = 0` | `dp[i][0] = i`, `dp[0][j] = j` |
| **Transition** | Locate first `p` via `lower_bound` (strict) or `upper_bound` (non-decreasing); set `tails[p] = x` | Match: `dp[i-1][j-1] + 1`; mismatch: `max(dp[i-1][j], dp[i][j-1])` | Match: `dp[i-1][j-1]`; mismatch: `1 + min({dp[i-1][j], dp[i][j-1], dp[i-1][j-1]})` |
| **Order** | Left-to-right $i = 0 \dots N-1$ | Increasing $i$, increasing $j$ | Increasing $i$, increasing $j$ |
| **Answer** | `tails.size()` | `dp[N][M]` | `dp[N][M]` |
| **Reconstruction** | Maintain `tail_idx[p] = i` and `parent[i] = tail_idx[p - 1]`; walk back from `tail_idx.back()` | Walk backward from `(N, M)`, taking diagonal on match | Walk backward from `(N, M)` checking which transition achieved `dp[i][j]` |

---

## 2. Patience Sorting Invariant & Full LIS Reconstruction

### Why `tails` Stays Sorted (and Why `tails` Is NOT a Valid Subsequence)

Because every increasing subsequence of length $k + 2$ contains a length-$(k + 1)$ prefix ending strictly before its last element, the minimum achievable tails satisfy `tails[0] < tails[1] < ...` (or `<=` for non-decreasing). This monotonicity justifies binary search in $O(\log N)$.

However, replacing an earlier entry `tails[p]` with a smaller element arriving later destroys chronological order: on `{10, 20, 5}`, `tails` finishes as `{5, 20}`, which is **not** a subsequence of the input.

### Exact Reconstruction via `tail_idx[]` and `parent[]`

Track two extra vectors of size $O(N)$:
- `tail_idx[p]`: the **input index** $i$ whose value currently sits in `tails[p]`.
- `parent[i]`: the input index immediately preceding $i$ in an optimal increasing subsequence ending at $A[i]$.

At step $i$, after finding `p`:
1. `parent[i] = (p > 0) ? tail_idx[p - 1] : -1;`
2. `tail_idx[p] = i;` and `tails[p] = A[i];`

Since `tail_idx[p - 1]` was assigned strictly before $i$ and satisfies $A[\text{tail\_idx}[p - 1]] < A[i]$ (strict) or $\le A[i]$ (non-decreasing), chasing `cur = parent[cur]` from `tail_idx.back()` and reversing guarantees a genuine optimal LIS.

### Strictly Increasing vs. Non-Decreasing

| Variant | STL Binary Search | Behavior on Equal Values (`x == tails[p]`) |
|---|---|---|
| **Strictly Increasing** ($<$) | `lower_bound(tails.begin(), tails.end(), x)` | Overwrites `tails[p]` (duplicates cannot extend length) |
| **Non-Decreasing / LNDS** ($\le$) | `upper_bound(tails.begin(), tails.end(), x)` | Places `x` after equal elements (duplicates extend length) |
| **Strictly Decreasing** ($>$) | Negate elements, use `lower_bound` | Equivalent to LIS on `-A[i]` |
| **Non-Increasing** ($\ge$) | Negate elements, use `upper_bound` | Equivalent to LNDS on `-A[i]` |

---

## 3. LCS $\to$ LIS Reduction ($O(N \log N)$)

When $N, M \le 2 \times 10^5$ and **sequence $A$ has distinct elements** (for instance, a permutation of $1 \dots N$):

1. Build `pos[A[i]] = i` (array or hash map).
2. Map $B$ to `C = {pos[b] : b in B and b appears in A}`.
3. A common subsequence of $A$ and $B$ is strictly increasing in both $A$'s indices and $B$'s order, so it corresponds bijectively to a **strictly increasing subsequence of $C$**.
4. Run $O(N \log N)$ Patience Sorting on $C$.

**When $A$ has limited duplicates:** Expand each $b \in B$ into all positions of $b$ in $A$ sorted in **descending** order, then run strict LIS. Descending order prevents a single element of $B$ from matching two positions in $A$.

---

## 4. Worked Dry Runs

### Dry Run A: Patience Sorting + Reconstruction on `A = {3, 1, 5, 2, 6, 4, 9}`

| Step $i$ | $A[i]$ | `pos` (`lower_bound`) | `tails` After Step | `tail_idx` After Step | `parent[i]` |
|---|---|---|---|---|---|
| $0$ | $3$ | $0$ | `{3}` | `{0}` | `-1` |
| $1$ | $1$ | $0$ | `{1}` | `{1}` | `-1` |
| $2$ | $5$ | $1$ | `{1, 5}` | `{1, 2}` | `1` |
| $3$ | $2$ | $1$ | `{1, 2}` | `{1, 3}` | `1` |
| $4$ | $6$ | $2$ | `{1, 2, 6}` | `{1, 3, 4}` | `3` |
| $5$ | $4$ | $2$ | `{1, 2, 4}` | `{1, 3, 5}` | `3` |
| $6$ | $9$ | $3$ | `{1, 2, 4, 9}` | `{1, 3, 5, 6}` | `5` |

Backtrack from `tail_idx[3] = 6`: $6 \to 5 \to 3 \to 1 \to -1$. Reversed indices `{1, 3, 5, 6}` yield `{1, 2, 4, 9}` (length 4).

### Dry Run B: Levenshtein Edit Distance (`A = "KITTEN"`, `B = "SITTING"`)

| `dp[i][j]` | `""` | `S` | `I` | `T` | `T` | `I` | `N` | `G` |
|---|---|---|---|---|---|---|---|---|
| `""` | $0$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ |
| `K` | $1$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ |
| `I` | $2$ | $2$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ |
| `T` | $3$ | $3$ | $2$ | $1$ | $2$ | $3$ | $4$ | $5$ |
| `T` | $4$ | $4$ | $3$ | $2$ | $1$ | $2$ | $3$ | $4$ |
| `E` | $5$ | $5$ | $4$ | $3$ | $2$ | $2$ | $3$ | $4$ |
| `N` | $6$ | $6$ | $5$ | $4$ | $3$ | $3$ | $2$ | $3$ |

Edit distance = `dp[6][7] = 3` (replace `K`$\to$`S`, replace `E`$\to$`I`, insert `G`).

---

## 5. Clean C++20 Implementations

### A. $O(N \log N)$ LIS with Full Reconstruction & LCS-to-LIS Reduction

```cpp
#include <bits/stdc++.h>
using namespace std;

vector<long long> lis_reconstruct(const vector<long long>& a, bool strict = true) {
    int n = int(a.size());
    vector<long long> tails;
    vector<int> tail_idx;
    vector<int> parent(n, -1);

    for (int i = 0; i < n; i++) {
        auto it = strict
            ? lower_bound(tails.begin(), tails.end(), a[i])
            : upper_bound(tails.begin(), tails.end(), a[i]);
        int pos = int(it - tails.begin());
        if (pos > 0) parent[i] = tail_idx[pos - 1];
        if (pos == int(tails.size())) {
            tails.push_back(a[i]);
            tail_idx.push_back(i);
        } else {
            tails[pos] = a[i];
            tail_idx[pos] = i;
        }
    }

    vector<long long> res;
    for (int cur = tail_idx.empty() ? -1 : tail_idx.back(); cur != -1; cur = parent[cur]) {
        res.push_back(a[cur]);
    }
    reverse(res.begin(), res.end());
    return res;
}

vector<int> lcs_permutation(const vector<int>& a, const vector<int>& b) {
    int n = int(a.size());
    vector<int> pos(n + 1, -1);
    for (int i = 0; i < n; i++) pos[a[i]] = i;

    vector<long long> mapped;
    mapped.reserve(b.size());
    for (int x : b) {
        if (x >= 0 && x <= n && pos[x] != -1) mapped.push_back(pos[x]);
    }
    vector<long long> idx_lis = lis_reconstruct(mapped, true);
    vector<int> ans;
    ans.reserve(idx_lis.size());
    for (long long idx : idx_lis) ans.push_back(a[idx]);
    return ans;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    vector<long long> seq = lis_reconstruct(a, true);
    cout << seq.size() << '\n';
    for (size_t i = 0; i < seq.size(); i++) {
        if (i) cout << ' ';
        cout << seq[i];
    }
    cout << '\n';
}
```

### B. LCS Reconstruction & Rolling-Row Levenshtein Edit Distance

```cpp
#include <bits/stdc++.h>
using namespace std;

string lcs_reconstruct(const string& s, const string& t) {
    int n = int(s.size()), m = int(t.size());
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (s[i - 1] == t[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    string ans;
    int i = n, j = m;
    while (i > 0 && j > 0) {
        if (s[i - 1] == t[j - 1]) {
            ans.push_back(s[i - 1]);
            i--; j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) {
            i--;
        } else {
            j--;
        }
    }
    reverse(ans.begin(), ans.end());
    return ans;
}

int edit_distance_rolling(const string& s, const string& t) {
    if (s.size() < t.size()) return edit_distance_rolling(t, s);
    int m = int(t.size());
    vector<int> prev(m + 1), curr(m + 1);
    iota(prev.begin(), prev.end(), 0);
    for (int i = 1; i <= int(s.size()); i++) {
        curr[0] = i;
        for (int j = 1; j <= m; j++) {
            if (s[i - 1] == t[j - 1]) curr[j] = prev[j - 1];
            else curr[j] = 1 + min({prev[j], curr[j - 1], prev[j - 1]});
        }
        swap(prev, curr);
    }
    return prev[m];
}

int main() {
    string s, t;
    if (!(cin >> s >> t)) return 0;
    cout << lcs_reconstruct(s, t) << '\n';
    cout << edit_distance_rolling(s, t) << '\n';
}
```

---

## 6. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Printing `tails` directly as the LIS | Elements violate original relative order | Always reconstruct via `tail_idx[]` and `parent[]` |
| Swapping `lower_bound` and `upper_bound` | Duplicates wrongly accepted or rejected | `lower_bound` for strictly increasing, `upper_bound` for non-decreasing |
| Wrong base case in Edit Distance | `dp[i][0] = 0` gives distance $0$ against empty string | Initialize `dp[i][0] = i` and `dp[0][j] = j` |
| Forgetting to reverse after backtracking | Reconstructed LIS or LCS comes out backwards | Call `reverse(ans.begin(), ans.end())` |
| Ascending duplicate positions in LCS-to-LIS | One element of $B$ matches multiple indices in $A$ | Push positions of each $b \in B$ in $A$ in descending order |

| Algorithm | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| LIS (Patience Sorting + Reconstruction) | $O(N \log N)$ | $O(N)$ | Supports $N \le 2 \times 10^5$ |
| LCS (2D Tabulation + Reconstruction) | $O(NM)$ | $O(NM)$ | Length-only rolling uses $O(\min(N, M))$ |
| LCS $\to$ LIS (Permutation) | $O((N + M) \log N)$ | $O(N + M)$ | Requires distinct elements in one sequence |
| Levenshtein Edit Distance | $O(NM)$ | $O(\min(N, M))$ | Swap `prev` and `curr` each row |
