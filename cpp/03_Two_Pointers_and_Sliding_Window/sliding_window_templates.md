# Sliding Windows

A sliding window sweeps a contiguous interval `[l, r]` left-to-right across a `vector` or `string`, maintaining an incremental aggregate in $O(1)$ per step instead of recomputing over the whole range. Combined with a monotonic `deque` or the `at_most(k) - at_most(k - 1)` reduction, sliding windows solve a broad class of subarray optimization and counting problems in $\Theta(N)$ time.

## Intuition and Recognition

Match the problem statement to one of four sliding-window regimes:

1. **Fixed-length window (length $K$):** `r` scans from $K$ to $N - 1$ while `l = r - K + 1` shifts in lockstep. Invertible aggregates (sum, XOR, character counts) update via `a[i]` entering and `a[i - k]` leaving. Non-invertible extrema (min/max per length-$K$ window) use a **monotonic `deque<int>`**.
2. **Variable-length longest valid window (downward-closed):** Every subsegment of a valid window is valid. Expand `r`, then shrink `l` while **invalid**, and update `best = max(best, r - l + 1)` **after** the `while` loop.
3. **Variable-length shortest covering window (upward-closed):** Every supersegment of a valid window is valid. Expand `r`, then while **valid**, update `best = min(best, r - l + 1)` **inside** the `while` loop and shrink `l`.
4. **Exact-$K$ counting via subtraction:** "Exactly $K$ distinct values" is non-monotone, so compute `at_most(k) - at_most(k - 1)` with two downward-closed linear scans.

### Why Variable Sum Windows Break on Negative Numbers

Variable-length sum windows rely on $a[i] \ge 0$ so that shrinking `l` strictly reduces (or preserves) the sum and expanding `r` strictly raises (or preserves) it.

**Counterexample:** `a = [3, -2, 4, -3, 2]`, `limit = 2`, seeking the longest subarray with sum $\le 2$.
- At `r = 0`, `[3]` exceeds `2`, so a variable window drops `a[0] = 3` (`l = 1`).
- Yet `[0..3] = [3, -2, 4, -3]` has sum `2 <= 2` and length `4`. Having permanently evicted `l = 0`, the sliding window cannot recover it and outputs `3`.

When negative numbers are present, switch to prefix sums $P[0..N]$:
- Shortest subarray with sum $\ge S$: prefix sums + monotonic increasing `deque<int>` ($O(N)$).
- Longest subarray with sum $\le S$: prefix sums + coordinate-compressed Fenwick tree or monotone prefix-minimum stack with `lower_bound` ($O(N \log N)$).
- Exact sum $= S$: prefix sums + `map<long long, long long>` ($O(N \log N)$).

## Formal Proofs and Amortized Analysis

### Amortized $\le 2N$ Pointer-Movement Bound

Let $\Phi(l, r) = l + r$. Initially $\Phi = 0$. The outer loop increments `r` exactly $N$ times; the inner loop increments `l` only forward and never exceeds `r + 1`, so `l` increments at most $N$ times across the entire program. Total pointer moves $\le 2N$. Because every index enters the window once and leaves at most once, $O(1)$ enter/leave operations yield $\Theta(N)$ total time.

### Proof of `exact(k) = at_most(k) - at_most(k - 1)`

Let $S_k$ be all subarrays with $\le k$ distinct values and $E_k$ be all subarrays with exactly $k$ distinct values. For $k \ge 1$, $S_{k-1} \subseteq S_k$ and $E_k = S_k \setminus S_{k-1}$, so $|E_k| = |S_k| - |S_{k-1}|$. For each right endpoint `r`, once `l` is minimal with `[l..r]` having $\le k$ distinct values, every start $s \in [l, r]$ forms a valid subarray `[s..r]`. Summing `r - l + 1` over all `r` counts every element of $S_k$ exactly once.

### Proof of Monotonic `deque` Sliding-Window Maximum

Maintain `deque<int> dq` holding indices in increasing order of index and strictly decreasing order of value (`a[dq[0]] > a[dq[1]] > ...`). When index `i` arrives, any older index `j < i` at the back with `a[j] <= a[i]` is dominated: `i` has value at least `a[j]` and remains in future windows strictly longer than `j`. Popping `j` loses no future maximum. Since each index is pushed once and popped at most once, the loop performs $\le 2N$ deque operations: $\Theta(N)$ time.

## Step-by-Step Worked Dry Runs

### Dry Run 1: Variable Longest Window with Sum $\le S$

Input: `a = [2, 1, 5, 1, 1]`, `limit = 7`.

| `r` | `a[r]` | Sum after add | Shrink actions | Valid `[l..r]` | `run` | `r - l + 1` | `best` |
| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | 2 | 2 | none | `[0..0]` | 2 | 1 | 1 |
| 1 | 1 | 3 | none | `[0..1]` | 3 | 2 | 2 |
| 2 | 5 | 8 | pop `a[0]=2` (`l`: 0 -> 1) | `[1..2]` | 6 | 2 | 2 |
| 3 | 1 | 7 | none | `[1..3]` | 7 | 3 | 3 |
| 4 | 1 | 8 | pop `a[1]=1` (`l`: 1 -> 2) | `[2..4]` | 7 | 3 | 3 |

### Dry Run 2: Shortest Covering Window

Input: `s = "ABACBC"`, required distinct types = `{'A', 'B', 'C'}` (`required = 3`).

| `r` | `s[r]` | `formed` | Shrink while `formed == 3` | `best` |
| :---: | :---: | :---: | :--- | :---: |
| 0 | `'A'` | 1 | — | $\infty$ |
| 1 | `'B'` | 2 | — | $\infty$ |
| 2 | `'A'` | 2 | — | $\infty$ |
| 3 | `'C'` | 3 | `len=4` (`[0..3]`), pop `'A'` (`l`->1, `formed=3`), `len=3` (`[1..3]`), pop `'B'` (`l`->2, `formed=2`) | 3 |
| 4 | `'B'` | 3 | `len=3` (`[2..4]`), pop `'A'` (`l`->3, `formed=2`) | 3 |
| 5 | `'C'` | 2 | — | 3 |

### Dry Run 3: At-Most-$K$ Distinct Subarrays

Input: `a = [1, 2, 1, 3, 2]`, `k = 2`.

| `r` | `a[r]` | Shrink actions | Valid `[l..r]` | `distinct` | `r - l + 1` | `ans` |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| 0 | 1 | none | `[0..0]` | 1 | 1 | 1 |
| 1 | 2 | none | `[0..1]` | 2 | 2 | 3 |
| 2 | 1 | none | `[0..2]` | 2 | 3 | 6 |
| 3 | 3 | pop `a[0]=1`, pop `a[1]=2` (`l`: 0 -> 2) | `[2..3]` | 2 | 2 | 8 |
| 4 | 2 | pop `a[2]=1` (`l`: 2 -> 3) | `[3..4]` | 2 | 2 | 10 |

## Clean C++20 Reference Implementations

### 1. Fixed-Length Window Sum and Monotonic Deque Maximum

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    // 1. Maximum sum of any length-k window (works with negative values)
    long long run = accumulate(a.begin(), a.begin() + k, 0LL);
    long long best_sum = run;
    for (int i = k; i < n; i++) {
        run += a[i] - a[i - k];
        best_sum = max(best_sum, run);
    }
    cout << best_sum << '\n';

    // 2. Maximum element of every length-k window in O(N) via monotonic deque
    deque<int> dq;
    for (int i = 0; i < n; i++) {
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
        dq.push_back(i);
        if (dq.front() <= i - k) dq.pop_front();
        if (i + 1 >= k) {
            cout << a[dq.front()] << (i + 1 == n ? '\n' : ' ');
        }
    }
}
```

### 2. Variable-Length Longest Subarray with Sum $\le S$

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long limit;
    cin >> n >> limit;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    long long run = 0;
    int best = 0;
    int l = 0;
    for (int r = 0; r < n; r++) {
        run += a[r];
        while (l <= r && run > limit) {
            run -= a[l];
            l++;
        }
        if (run <= limit) {
            best = max(best, r - l + 1);
        }
    }
    cout << best << '\n';
}
```

When `a[r] > limit` (and `limit >= 0`), `l` advances to `r + 1`, leaving `run == 0` and an empty window of length `r - l + 1 == 0`. Adding `l <= r` also protects against negative `limit`.

### 3. Variable-Length Shortest Covering Window

Find the shortest contiguous subarray of `s` containing every distinct character that appears in `s` (e.g., Codeforces 701C):

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    string s;
    cin >> n >> s;

    array<int, 256> seen{};
    int required = 0;
    for (unsigned char c : s) {
        if (seen[c] == 0) required++;
        seen[c]++;
    }

    array<int, 256> freq{};
    int formed = 0;
    int best = n;
    int l = 0;
    for (int r = 0; r < n; r++) {
        unsigned char in = s[r];
        if (freq[in] == 0) formed++;
        freq[in]++;

        while (formed == required) {
            best = min(best, r - l + 1);
            unsigned char out = s[l];
            freq[out]--;
            if (freq[out] == 0) formed--;
            l++;
        }
    }
    cout << best << '\n';
}
```

### 4. At-Most-$K$ and Exact-$K$ Distinct Subarrays (with Coordinate Compression)

Compressing arbitrary `long long` values into `[0, U - 1]` lets you use a flat `vector<int> freq(U, 0)` — strictly $O(N)$ per scan with zero hash-table risk:

```cpp
#include <bits/stdc++.h>
using namespace std;

long long at_most_k(const vector<int>& a, int u, int k) {
    if (k <= 0) return 0;
    vector<int> freq(u, 0);
    int distinct = 0;
    int l = 0;
    long long total = 0;
    for (int r = 0; r < (int)a.size(); r++) {
        if (freq[a[r]] == 0) distinct++;
        freq[a[r]]++;
        while (distinct > k) {
            freq[a[l]]--;
            if (freq[a[l]] == 0) distinct--;
            l++;
        }
        total += r - l + 1;
    }
    return total;
}

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> raw(n);
    for (auto& x : raw) cin >> x;

    vector<long long> vals = raw;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());

    vector<int> a(n);
    for (int i = 0; i < n; i++) {
        a[i] = (int)(lower_bound(vals.begin(), vals.end(), raw[i]) - vals.begin());
    }

    long long at_most = at_most_k(a, (int)vals.size(), k);
    long long exact = at_most - at_most_k(a, (int)vals.size(), k - 1);
    cout << at_most << ' ' << exact << '\n';
}
```

## Common Pitfalls and Edge Cases

1. **32-bit `int` overflow in `total += r - l + 1`:** For $N = 200{,}000$, total subarrays reach $N(N+1)/2 \approx 2 \times 10^{10}$. Always store the answer in `long long`.
2. **Missing `if (k <= 0) return 0;` in `at_most_k`:** Calling `at_most_k(a, u, k - 1)` when `k == 0` passes `-1`, causing the inner `while (distinct > -1)` loop to walk past `a.size()` and trigger undefined behavior.
3. **Out-of-bounds `freq[a[r]]` on large or negative values:** Only index `vector<int> freq` directly when $0 \le a[i] \le V$ is guaranteed; otherwise coordinate-compress first as shown above.
4. **Hacking `unordered_map` on Codeforces:** Default `unordered_map<int, int>` can degrade to $O(N^2)$ under adversarial tests. Coordinate compression + `vector<int>` is faster, simpler, and worst-case $O(N \log N)$.
5. **Negative numbers in variable sum window:** Fixed-length sum and deque max allow negatives; variable-length sum $\le S$ does not.

## Exact Time and Space Complexity

| Template | Time Complexity | Extra Space | Notes |
| :--- | :---: | :---: | :--- |
| Fixed-length window sum | $O(N)$ | $O(1)$ | Works with negative values |
| Sliding-window max (`deque<int>`) | $O(N)$ | $O(K)$ | Replaces $O(N \log K)$ `multiset` |
| Variable longest sum $\le S$ | $O(N)$ | $O(1)$ | Requires $a[i] \ge 0$ |
| Variable shortest covering window | $O(N)$ | $O(\|\Sigma\|)$ | Update `best` inside shrink loop |
| `at_most_k` (bounded values) | $O(N)$ | $O(V)$ | `long long` return type |
| `exact_k` (arbitrary values) | $O(N \log N)$ | $O(N)$ | $O(N \log N)$ compression + two $O(N)$ scans |
