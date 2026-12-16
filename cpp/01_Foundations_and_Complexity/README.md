# C++ Module 01: Foundations and Complexity

Two skills determine whether every subsequent algorithm passes on an online judge: predicting runtime and memory cost directly from constraints before coding, and building linear-time array primitives (**Prefix Sums** and **Difference Arrays**) alongside **Complete Search and Backtracking** for small-input problems. C++20 makes hardware cost transparent—you can benchmark loops with `std::chrono`, avoid unnecessary allocations, and write exact, cache-friendly primitives.

## Time and Memory Budgets in C++20

Under `-O2`, a typical judging server executes roughly $10^8$ to $3 \times 10^8$ simple operations per second (faster for simple linear scans without integer division or modulo, slower for pointer-chasing trees or hash maps). Memory limits are typically 256 MB (roughly $6.4 \times 10^7$ `int`s or $3.2 \times 10^7$ `long long`s).

| Constraint $N$ | Safe Complexity | Worst-Case Ops | Representative C++20 Approaches |
|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | `next_permutation`, pruned backtracking |
| $N \le 20$ | $O(2^N)$ or $O(N \cdot 2^N)$ | $\le 2 \times 10^7$ | Bitmask subset iteration, bitmask DP |
| $N \le 40$ | $O(N \cdot 2^{N/2})$ | $\le 2 \times 10^7$ | Meet-in-the-middle |
| $N \le 500$ | $O(N^3)$ | $\le 1.25 \times 10^8$ | Floyd-Warshall, interval DP, matrix multiplication |
| $N \le 5000$ | $O(N^2)$ | $\le 2.5 \times 10^7$ | 2D DP, all-pairs checks |
| $N \le 2 \times 10^5$ | $O(N \log N)$ or $O(N)$ | $\le 3.6 \times 10^6$ | Sorting, binary search, prefix sums, DSU, segment tree |
| $N \le 10^7$ | $O(N)$ | $\le 10^7$ | Linear sieve, prefix/difference scan |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Trial division, divisor enumeration |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, binary exponentiation, closed form |

Measure locally with `chrono::steady_clock` whenever a constant factor looks tight:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    const int n = 2'000'000;
    vector<int> a(n, 1);
    auto start = chrono::steady_clock::now();
    long long sum = accumulate(a.begin(), a.end(), 0LL);
    double ms = chrono::duration<double, milli>(chrono::steady_clock::now() - start).count();
    cout << sum << " in " << ms << " ms\n";
}
```

## 1D and 2D Prefix Sums

Using 1-based indexing with a zero sentinel `pre[0] = 0`, any inclusive range sum $[l, r]$ ($1 \le l \le r \le n$) is answered in $O(1)$ with zero boundary branches:
$$\sum_{i=l}^{r} a_i = \text{pre}[r] - \text{pre}[l - 1]$$

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> pre(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;  // 1-indexed inclusive
        cout << pre[r] - pre[l - 1] << '\n';
    }
}
```

In two dimensions, inclusion-exclusion answers any submatrix $[r_1, r_2] \times [c_1, c_2]$ in $O(1)$ after $O(RC)$ precomputation:
$$\text{Sum}(r_1, c_1, r_2, c_2) = P[r_2][c_2] - P[r_1 - 1][c_2] - P[r_2][c_1 - 1] + P[r_1 - 1][c_1 - 1]$$

## Difference Arrays

A difference array is the discrete inverse of a prefix sum: adding $+v$ to every element in $[l, r]$ ($1 \le l \le r \le n$) requires only two point updates (`diff[l] += v;` and `diff[r + 1] -= v;`) on a vector sized `n + 2`, followed by one $O(n)$ prefix sweep to materialize the final values.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> diff(n + 2, 0);
    for (int i = 0; i < m; i++) {
        int l, r;
        long long v;
        cin >> l >> r >> v;
        diff[l] += v;
        diff[r + 1] -= v;
    }
    long long run = 0;
    for (int i = 1; i <= n; i++) {
        run += diff[i];
        cout << run << (i == n ? '\n' : ' ');
    }
}
```

## Complete Search, Backtracking, and Bitsets

When constraints are small ($N \le 20$ for subsets, $N \le 10$ for permutations, $N \le 40$ for meet-in-the-middle), exhaustive search is the exact intended algorithm:
- **Bitmask enumeration** visits all $2^N$ subsets with one flat integer loop and zero recursion overhead.
- **Pruned backtracking** builds candidates incrementally with $O(1)$ invariant checks (such as `row - col + n` and `row + col` in $N$-Queens) and undoes every mutation after recursing.
- **`std::bitset<M>`** packs 64 boolean states into a single 64-bit register, accelerating subset-sum shifts and bitwise intersections by a factor of 64.

## Pre-Submission Checklist for Module 01

- Every prefix sum and difference array uses `vector<long long>` (sums of $2 \times 10^5$ values of $10^9$ reach $2 \times 10^{14}$).
- 1-indexed difference arrays are sized `n + 2` so `diff[r + 1]` is always in bounds when `r == n`.
- Backtracking undoes every shared-state mutation symmetrically after the recursive call.

## Included Source Files

- `fast_io_and_templates.md` — Plain I/O vs. untied streams, output buffering, custom byte parsing, and template hygiene.
- `prefix_sums_and_diff_arrays.md` — 1D/2D prefix sums, 1D/2D difference arrays, XOR/min analysis, and prefix-sum hash maps.
- `complete_search_and_backtracking.md` — Bitmask enumeration, pruned N-Queens, branch-and-bound, and meet-in-the-middle.
