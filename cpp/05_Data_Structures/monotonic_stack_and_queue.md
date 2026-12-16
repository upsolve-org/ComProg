# Monotonic Stack and Monotonic Deque

A **Monotonic Stack** keeps a monotone subsequence of indices so every element finds its nearest greater or smaller neighbor — and solves Largest Rectangle in Histogram — in $\Theta(N)$ total time. A **Monotonic Deque** adds $O(1)$ front pops to compute **sliding-window maximum and minimum** in $\Theta(N)$ total time (beating $O(N \log N)$ heaps or segment trees).

---

## 1. Domination Invariant and Amortized $O(N)$ Proof

Suppose we want the maximum over future windows ending at $t \ge i$. If an earlier index $j < i$ satisfies $a[j] \le a[i]$, then $j$ is strictly **dominated** by $i$: $i$ is both larger and expires later, so $j$ can never win any future window. Popping dominated indices from the back keeps the remaining values strictly decreasing from front to back.

### Amortized $O(N)$ Accounting Proof

Although one iteration's `while` loop can pop many indices at once:
1. Every index $i \in \{0, \dots, N-1\}$ is pushed **exactly once** ($N$ pushes total).
2. Every index is popped (from back or front) **at most once** ($\le N$ pops total).
3. Each push/pop costs $O(1)$, so total work across the entire scan is $\le 2N$ operations = $\Theta(N)$ worst-case ($O(1)$ amortized per step).

---

## 2. Worked Step-by-Step Dry Runs

### Dry Run 1: Largest Rectangle in Histogram (`h = [2, 1, 5, 6, 2, 3]`, sentinel `h[6] = 0`)

Each popped bar `mid` has right boundary `i` (first bar $\le h[\text{mid}]$) and left boundary `stack.back()` (or `-1` if empty), so `width = i - left - 1`:

| `i` | `h[i]` | Popped Bars & Areas | Stack Indices (Heights) | `best` |
|---|---|---|---|---|
| 0 | 2 | none | `[0]` (`[2]`) | 0 |
| 1 | 1 | pop `0` ($h=2$, `left=-1`, $w=1$, area `2`) | `[1]` (`[1]`) | 2 |
| 2 | 5 | none | `[1, 2]` (`[1, 5]`) | 2 |
| 3 | 6 | none | `[1, 2, 3]` (`[1, 5, 6]`) | 2 |
| 4 | 2 | pop `3` ($h=6$, `left=2`, $w=1$, area `6`); pop `2` ($h=5$, `left=1`, $w=2$, area `10`) | `[1, 4]` (`[1, 2]`) | 10 |
| 5 | 3 | none | `[1, 4, 5]` (`[1, 2, 3]`) | 10 |
| 6 | 0 | pop `5` (area `3`); pop `4` (`left=1`, $w=4$, area `8`); pop `1` (`left=-1`, $w=6$, area `6`) | `[6]` (`[0]`) | **10** |

### Dry Run 2: Sliding-Window Maximum (`a = [1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3`)

| `i` | `a[i]` | Popped Front | Popped Back | Deque Indices (Values) | Output |
|---|---|---|---|---|---|
| 0 | 1 | — | — | `[0]` (`[1]`) | — |
| 1 | 3 | — | `0` | `[1]` (`[3]`) | — |
| 2 | -1 | — | — | `[1, 2]` (`[3, -1]`) | `3` |
| 3 | -3 | — | — | `[1, 2, 3]` (`[3, -1, -3]`) | `3` |
| 4 | 5 | `1` ($\le 1$) | `3, 2` | `[4]` (`[5]`) | `5` |
| 5 | 3 | — | — | `[4, 5]` (`[5, 3]`) | `5` |
| 6 | 6 | — | `5, 4` | `[6]` (`[6]`) | `6` |
| 7 | 7 | — | `6` | `[7]` (`[7]`) | `7` |

---

## 3. Nearest Strictly Greater Element (Right)

Prefer `vector<int>` with `reserve(n)` over `std::stack<int>` for contiguous cache-friendly storage.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    vector<int> next_greater(n, -1);
    vector<int> st;
    st.reserve(n);
    for (int i = 0; i < n; i++) {
        while (!st.empty() && a[i] > a[st.back()]) {
            next_greater[st.back()] = i;
            st.pop_back();
        }
        st.push_back(i);
    }

    for (int i = 0; i < n; i++) {
        cout << (next_greater[i] == -1 ? 0 : next_greater[i] + 1) << (i + 1 == n ? '\n' : ' ');
    }
}
```

---

## 4. Largest Rectangle in a Histogram

Appending `0` at index `n` guarantees every bar is popped before the loop ends. Equal heights still produce the exact maximum because the rightmost equal bar inherits the full left span up to the true strictly shorter bar.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> h(n + 1, 0); // trailing 0 sentinel
    for (int i = 0; i < n; i++) cin >> h[i];

    vector<int> st;
    st.reserve(n + 1);
    long long best = 0;
    for (int i = 0; i <= n; i++) {
        while (!st.empty() && h[st.back()] >= h[i]) {
            long long height = h[st.back()];
            st.pop_back();
            int left = st.empty() ? -1 : st.back();
            best = max(best, height * (i - left - 1));
        }
        st.push_back(i);
    }
    cout << best << '\n';
}
```

Example input:

```text
6
2 1 5 6 2 3
```

Example output:

```text
10
```

---

## 5. Sliding-Window Maximum with `std::deque`

For sliding-window **minimum**, change `a[dq.back()] <= a[i]` to `a[dq.back()] >= a[i]`.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    deque<int> dq;
    for (int i = 0; i < n; i++) {
        if (!dq.empty() && dq.front() <= i - k) dq.pop_front();
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
        dq.push_back(i);
        if (i + 1 >= k) {
            cout << a[dq.front()] << (i + 1 == n ? '\n' : ' ');
        }
    }
}
```

Example input:

```text
8 3
1 3 -1 -3 5 3 6 7
```

Example output:

```text
3 3 5 5 6 7
```

---

## 6. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Pushing values instead of indices | Loses width info (histogram) and expiration info (sliding window) | Always store indices in `st` / `dq` |
| Missing trailing sentinel in Histogram | Remaining bars at end of array never compute their area | Append `0` to `h` and iterate `0 .. n` |
| `int` overflow on `height * width` | $10^9 \times 10^5 = 10^{14}$ overflows 32-bit `int` | Store `height` and `best` as `long long` |
| Off-by-one expiration `dq.front() < i - k` | Leaves `k + 1` elements in the window | Expire when `dq.front() <= i - k` |
| Double-counting equal elements in Sum of Subarray Mins | Both left and right scans using `<` count equal-min subarrays twice | Use `<` on one side and `<=` on the other |

| Problem | Structure | Time | Space |
|---|---|---|---|
| Next / Previous Greater or Smaller | `vector<int>` stack | $\Theta(N)$ | $O(N)$ |
| Largest Rectangle in Histogram | `vector<int>` stack | $\Theta(N)$ | $O(N)$ |
| Sum of Subarray Min / Max | `vector<int>` stack | $\Theta(N)$ | $O(N)$ |
| Sliding-Window Min / Max | `deque<int>` | $\Theta(N)$ | $O(K)$ |
| Monotonic-Queue DP Optimization | `deque<int>` | $\Theta(N)$ per layer | $O(N)$ |
