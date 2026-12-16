# C++20 in Competitive Programming: The Survival Guide

## Intuition and Recognition

C++20 is the dominant language in competitive programming because its zero-overhead abstractions, predictable memory layout, and rich STL containers (`vector`, `set`, `priority_queue`, `bitset`, `algorithm`) execute 10x to 50x faster than interpreted languages. The flip side is **undefined behavior (UB)**: C++ does not check array bounds, does not promote overflowing 32-bit integers automatically, and allows optimizing compilers (`-O2`) to produce bizarre results whenever UB occurs.

Master every habit in this guide early so that when a judge returns WA, TLE, or RE, you never waste thirty minutes hunting a silent C++ language trap instead of solving the algorithm.

## Language Mechanics and Cost Model

### 1. Integer Widths and Silent Overflow

| Type | Width | Signed Range | Typical Safe Use |
|---|---|---|---|
| `int` | 32-bit | $[-2.14 \times 10^9,\; 2.14 \times 10^9]$ | Indices, counts, individual values $\le 10^9$ |
| `long long` | 64-bit | $[-9.22 \times 10^{18},\; 9.22 \times 10^{18}]$ | Sums, prefix sums, products of two $10^9$ ints, distances |
| `unsigned long long` | 64-bit | $[0,\; 1.84 \times 10^{19}]$ | Bitmasks, rolling hashes, `SplitMix64` mixing |
| `__int128` (GCC 64-bit) | 128-bit | $[-1.7 \times 10^{38},\; 1.7 \times 10^{38}]$ | Multiplying two $10^{18}$ numbers modulo $M$ |

**Critical rule:** Promotion happens *after* evaluating an expression if both operands are `int`. Writing `long long area = a * b;` where `a` and `b` are `int` of size $10^6$ computes `a * b` in 32-bit `int` first (undefined overflow!) and only then converts the corrupted result to `long long`. Always lift at least one operand first: `1LL * a * b`.

### 2. Signed vs. Unsigned Subtraction (`v.size() - 1`)

`v.size()` returns `size_t`, which is **unsigned**. When `v` is empty (`v.size() == 0`), `v.size() - 1` wraps around to `SIZE_MAX` ($18{,}446{,}744{,}073{,}709{,}551{,}615$). A loop `for (int i = 0; i < v.size() - 1; i++)` immediately executes out of bounds and segfaults (RE). Always cast explicitly: `for (int i = 0; i + 1 < (int)v.size(); i++)` or `ssize(v)` (C++20 `std::ssize` returns signed `ptrdiff_t`!).

### 3. Why `unordered_map` Gets Hacked (Anti-Hash Analysis)

In GCC's `libstdc++`, `std::hash<int>` and `std::hash<long long>` are the **identity function** ($h(x) = x$), and hash table bucket counts follow a fixed known sequence of primes (e.g., `126271`, `107897`). An adversary can feed $N = 2 \times 10^5$ multiples of that prime so every key hashes to bucket `0`, turning $O(1)$ lookups into $\Theta(N)$ and total runtime into $\Theta(N^2)$ TLE!

Adding a runtime-seeded `SplitMix64` mixer makes the bucket mapping unpredictable to any offline test generator, restoring $O(1)$ expected lookup time.

### 4. Member vs. Free `lower_bound` on `std::set`

`std::lower_bound(first, last, val)` advances iterators via `std::advance`. On random-access iterators (`vector`, `deque`), `advance` jumps in $O(1)$ so `std::lower_bound` runs in $O(\log N)$. On bidirectional iterators (`set`, `map`, `multiset`), `advance` steps one pointer at a time in $O(N)$—turning `std::lower_bound(s.begin(), s.end(), x)` into **$O(N)$**! Always call the member function `s.lower_bound(x)`, which walks the red-black tree in $O(\log N)$.

## Step-by-Step Worked Dry Run: Tracing Two Classic C++ Bugs

**Bug 1 — Overflow before widening:**
Suppose `int a = 100000, b = 100000;` (true product $10^{10}$).
- `long long wrong = a * b;` -> computes `100000 * 100000` in 32-bit signed `int` -> UB (typically wraps to `1410065408`).
- `long long right = 1LL * a * b;` -> promotes `a` to `long long` *first*, multiplies in 64-bit -> exact `10000000000`.

**Bug 2 — Unsigned wraparound on empty vector:**
Suppose `vector<int> v = {};`.
- `v.size()` is `0ULL`.
- `v.size() - 1` evaluates to `18446744073709551615ULL`.
- In `i < v.size() - 1`, signed `i = 0` converts to `0ULL`, `0ULL < 18446744073709551615ULL` is `true`, and `v[0]` accesses invalid memory!
- Using `i + 1 < (int)v.size()` evaluates `1 < 0` -> `false` immediately and safely skips the loop.

## Clean Reference Implementations

### 1. Clean Plain NOI.PH-Style C++20 Skeleton

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a) cin >> x;

    long long sum = 0, sumSq = 0;
    for (int x : a) {
        sum += x;
        sumSq += 1LL * x * x;
    }
    cout << sum << ' ' << sumSq << '\n';
}
```

### 2. Anti-Hack `SplitMix64` Custom Hash for `unordered_map` / `unordered_set`

```cpp
#include <bits/stdc++.h>
using namespace std;

struct SplitMix64 {
    static uint64_t mix(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t seed =
            chrono::steady_clock::now().time_since_epoch().count();
        return (size_t)mix(x + seed);
    }
};

int main() {
    int n;
    cin >> n;
    unordered_map<long long, int, SplitMix64> freq;
    freq.reserve(n);
    freq.max_load_factor(0.25f);

    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        freq[x]++;
    }
    cout << freq.size() << '\n';
}
```

### 3. Safe STL Usage: `set::lower_bound`, `multiset::erase(it)`, and Iterative Traversal

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    // 1. Ordered set member lower_bound is O(log n)
    set<int> s = {10, 20, 30, 40};
    auto it = s.lower_bound(25);
    if (it != s.end()) cout << "First >= 25: " << *it << '\n';

    // 2. Removing ONE copy from a multiset (NEVER ms.erase(val), which deletes ALL copies)
    multiset<int> ms = {5, 5, 5, 8};
    auto one = ms.find(5);
    if (one != ms.end()) ms.erase(one);
    cout << "Remaining 5s: " << ms.count(5) << '\n';

    // 3. Explicit stack/queue traversal avoids blowing an 8 MB call stack on deep paths
    int n = 5;
    vector<vector<int>> adj(n);
    for (int i = 0; i + 1 < n; i++) {
        adj[i].push_back(i + 1);
        adj[i + 1].push_back(i);
    }
    vector<int> parent(n, -2), order;
    order.reserve(n);
    parent[0] = -1;
    order.push_back(0);
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) {
            if (parent[v] == -2) {
                parent[v] = u;
                order.push_back(v);
            }
        }
    }
    cout << "Visited nodes: " << order.size() << '\n';
}
```

### 4. Modern C++20 Bit Operations and Floating-Point Output

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    unsigned long long mask;
    double a, b;
    if (!(cin >> mask >> a >> b)) return 0;

    // C++20 <bit> intrinsics compile to single hardware instructions (popcnt / tzcnt / lzcnt)
    cout << popcount(mask) << ' ' << countr_zero(mask) << ' ' << bit_width(mask) << '\n';

    // Fixed decimal formatting for real-valued problems
    cout << fixed << setprecision(10) << (a / b) << '\n';
}
```

## Key Patterns and Local Compilation Flags

1. **Sanitizer debug build (use locally while testing and stress-testing):**
   ```sh
   g++ -std=gnu++20 -O1 -g -Wall -Wextra -Wshadow -fsanitize=address,undefined -D_GLIBCXX_DEBUG main.cpp -o main
   ```
   - `-Wall -Wextra -Wshadow`: flags uninitialized variables, signed/unsigned comparisons, and shadowed names.
   - `-fsanitize=address,undefined`: aborts immediately with exact line numbers on out-of-bounds memory access or signed integer overflow.
   - `-D_GLIBCXX_DEBUG`: checks `vector` indexing, iterator invalidation, and sortedness preconditions in STL algorithms.
2. **Release benchmark build (mirrors the online judge):**
   ```sh
   g++ -std=gnu++20 -O2 main.cpp -o main
   ```
   Never submit with sanitizer flags or debug macros enabled—they add 2x–5x runtime overhead.
3. **Prefer `vector` + `sort` over `unordered_map` when offline.** Sorting a `vector` of $2 \times 10^5$ integers takes ~15 ms with tiny cache-friendly memory and zero hash attack surface.
4. **Avoid `vector<bool>` when taking references.** `vector<bool>` is bit-packed and returns proxy objects rather than `bool&`; use `vector<char>` or `vector<uint8_t>` for fast boolean flags, and `bitset<N>` when you want 64-way bitwise parallelism.

## Common Pitfalls and Edge-Case Traps

| Pitfall | Failure Mode | Fix |
|---|---|---|
| `cout << x << endl;` in a loop | Flushes OS buffer every line ($2 \times 10^5$ syscalls -> TLE) | Use `'\n'` (flush only in interactive problems) |
| `ms.erase(x)` on `multiset` | Deletes **every** copy of `x` (WA) | `auto it = ms.find(x); if (it != ms.end()) ms.erase(it);` |
| `std::lower_bound(s.begin(), s.end(), x)` | $O(N)$ linear walk on `set`/`map` (TLE) | Use member `s.lower_bound(x)` ($O(\log N)$) |
| `v.size() - 1` when `v` is empty | Unsigned underflow to `SIZE_MAX` (RE) | `(int)v.size() - 1` or `i + 1 < (int)v.size()` |
| `int sum = 0;` for $N = 10^5, a_i = 10^9$ | Signed 32-bit overflow (UB / WA) | Use `long long sum = 0;` |
| Uninitialized local array `int dp[100];` | Holds garbage stack memory (WA / UB) | Use `vector<int> dp(100, 0);` or `int dp[100] = {};` |
| Iterator invalidation during `push_back` / `erase` | Dangling pointer / crash (RE / UB) | Reserve upfront, index by integer, or use `erase-remove` idiom |
| `m[key]` read on `map` / `unordered_map` | Silently **inserts** `key -> 0`, inflating `.size()` and memory | Use `m.contains(key)` (C++20) or `m.find(key) != m.end()` |

## Exact Time and Space Complexity Table

| Container / Operation | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| `vector::push_back` / `pop_back` | $O(1)$ amortized | $O(N)$ | Call `.reserve(n)` to avoid reallocations |
| `vector::erase` / `insert` at front | $O(N)$ | $O(N)$ | Use `deque` for $O(1)$ front operations |
| `std::sort` (Introsort) | $O(N \log N)$ worst-case | $O(\log N)$ stack | Not stable; use `stable_sort` if order matters |
| `set` / `map` insert, erase, `lower_bound` | $O(\log N)$ worst-case | $O(N)$ (~48 B/node) | Red-black tree; immune to hash hacks |
| `unordered_map` with `SplitMix64` | $O(1)$ expected | $O(N)$ | Hardened against Codeforces anti-hash tests |
| `priority_queue` push / pop / top | $O(\log N)$ / $O(\log N)$ / $O(1)$ | $O(N)$ | Max-heap by default; pass `greater<>` for min-heap |
| `bitset<M>` bitwise OR / AND / shift | $O(M / 64)$ | $M / 8$ bytes | Word-level parallelism, 64x speedup over bool loops |
| `popcount` / `countr_zero` (C++20) | $O(1)$ (1 CPU instruction) | $O(1)$ | Requires unsigned integer argument |
