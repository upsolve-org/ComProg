# Session Card: Anti-Hash Hash Set

**Core rule:** Never submit `std::unordered_map` or `std::unordered_set` with the default `std::hash<int>` or `std::hash<long long>` on Codeforces or hackable rounds; GCC's identity hash can be forced into $O(N^2)$ collisions in under 50 lines of input.

## Hash Container Selection Table

| Option | Lookup Time | Hack-Proof? | Memory | When to Use |
|---|---|---|---|---|
| Sorted `vector` + `lower_bound` | $O(\log N)$ | Yes (deterministic) | Minimal (contiguous) | **Default choice** when all keys are known offline |
| `unordered_map<K, V, SplitMix64>` | $O(1)$ expected | Yes (runtime-seeded) | Moderate | Online key-value frequency / DP memoization |
| `gp_hash_table<K, V, SplitMix64>` | $O(1)$ expected (2–3x faster) | Yes (runtime-seeded) | Moderate | Tight TLE on $N \ge 5 \times 10^5$ online lookups |
| `std::map` / `std::set` | $O(\log N)$ worst-case | Yes (deterministic) | High (~48 B/node) | Need ordered traversal, predecessor, or successor |
| Default `unordered_map<long long, int>` | $O(N)$ worst-case (hacked!) | **No** | Moderate | Never use on integer keys in rated contests |

## Copy-Ready Plain C++20 `SplitMix64` (Scalar and Pair Keys)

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
            (uint64_t)chrono::steady_clock::now().time_since_epoch().count();
        return (size_t)mix(x + seed);
    }

    size_t operator()(const pair<long long, long long>& p) const {
        static const uint64_t seed =
            (uint64_t)chrono::steady_clock::now().time_since_epoch().count();
        uint64_t h1 = mix((uint64_t)p.first + seed);
        uint64_t h2 = mix((uint64_t)p.second + seed + 0x9e3779b97f4a7c15ULL);
        return (size_t)(h1 ^ (h2 + 0x9e3779b97f4a7c15ULL + (h1 << 6) + (h1 >> 2)));
    }
};

int main() {
    int n;
    cin >> n;
    unordered_map<long long, int, SplitMix64> freq;
    freq.reserve((size_t)n * 2);
    freq.max_load_factor(0.25f);

    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        freq[x]++;
    }

    unordered_set<pair<long long, long long>, SplitMix64> edges;
    edges.reserve((size_t)n * 2);
    edges.insert({1, 2});
    cout << freq.size() << ' ' << edges.contains({1, 2}) << '\n';
}
```

## Bug vs. Fix

**1. Using `reserve(n)` alone without a mixed hash still gets hacked to TLE:**

```cpp
// BUG: GCC hashes integer x to x; multiples of bucket_count all collide into bucket 0
unordered_map<long long, int> mp;
mp.reserve(200000);

// FIX: supply SplitMix64 AND reserve with low load factor
unordered_map<long long, int, SplitMix64> mp;
mp.reserve(400000);
mp.max_load_factor(0.25f);
```

**2. Taking a reference across insertions causes dangling-reference UB on rehash:**

```cpp
// BUG: inserting mp[y] can rehash the table, invalidating reference r
int& r = mp[x];
mp[y] = 5;
r += 1;  // UB if rehash occurred

// FIX: finish lookups/inserts before mutating, or re-index directly
mp[y] = 5;
mp[x] += 1;
```

**3. Clearing a large hash table with `.clear()` inside $T = 10^5$ tiny test cases is $O(T \cdot \text{buckets})$ TLE:**

```cpp
// BUG: global table keeps its huge bucket array across tests -> clear() walks every bucket!
static unordered_map<long long, int, SplitMix64> mp;
// inside solve(): mp.clear();  // O(bucket_count) every test!

// FIX: declare a fresh local table per test case (sized to current n)
unordered_map<long long, int, SplitMix64> mp;
mp.reserve((size_t)n * 2);
```

## Pre-Submission Reminders

- Use `mp.contains(k)` (C++20) or `mp.find(k) != mp.end()` to test membership without inserting a default `0` entry.
- For keys that are integers in $[0, M]$ with $M \le 10^6$, a plain `vector<int>` is 10x faster than any hash table.
- If you only need distinct counts or offline coordinate mapping, `ranges::sort` + `unique` + `lower_bound` beats hashing in both time and memory.
