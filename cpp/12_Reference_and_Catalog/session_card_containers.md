# Session Card: Containers

**Core rule:** Default to flat contiguous `vector<T>` whenever possible; reach for `deque`, `priority_queue`, `set`/`map`, PBDS `tree`, or `bitset` only when you need their exact asymptotic operation.

## Quick Lookup Table

| Need | Container | Operations & Complexity | Contest Note |
|---|---|---|---|
| Dynamic array / stack | `vector<T>` | `push_back` / `pop_back` $O(1)$ amort, `v[i]` $O(1)$ | Call `v.reserve(n)` when final size is known |
| Two-ended queue / window | `deque<T>` | `push/pop` both ends $O(1)$, `d[i]` $O(1)$ | Use for 0-1 BFS and monotonic sliding windows |
| FIFO queue | `queue<T>` | `push`, `pop`, `front` $O(1)$ | Backed by `deque`; never index directly |
| Max-heap / min-heap | `priority_queue` | `push`/`pop` $O(\log N)$, `top` $O(1)$ | Use `greater<>` as 3rd arg for min-heap |
| Sorted unique / multi keys | `set<T>` / `multiset<T>` | `insert`, `erase`, `lower_bound` $O(\log N)$ | Always call **member** `s.lower_bound(x)` |
| Ordered key-value map | `map<K, V>` | lookup / insert $O(\log N)$ | ~48 B/node; prefer sorted `vector<pair<K,V>>` if static |
| Rank & $k$-th element | PBDS `tree` | `order_of_key`, `find_by_order` $O(\log N)$ | Needs `<ext/pb_ds/assoc_container.hpp>` |
| Fixed-size boolean set | `bitset<N>` | `&`, `|`, `^`, `<<`, `count()` $O(N / 64)$ | $N$ must be compile-time constant |
| Byte flags (dynamic size) | `vector<uint8_t>` | `v[i]` $O(1)$, 1 B/elem | Faster and safer than bit-packed `vector<bool>` |

## Copy-Ready Plain C++20 Patterns

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    // 1. Min-heap of (distance, node) for Dijkstra
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    pq.push({10, 2});
    pq.push({4, 1});
    auto [d, u] = pq.top();
    pq.pop();
    cout << d << ' ' << u << '\n';  // 4 1

    // 2. Multiset: erase ONE occurrence via iterator, never by value
    multiset<int> ms{3, 3, 5, 7};
    if (auto it = ms.find(3); it != ms.end()) {
        ms.erase(it);  // leaves {3, 5, 7}
    }
    auto lb = ms.lower_bound(4);  // O(log N) member lookup -> 5
    cout << *lb << ' ' << ms.size() << '\n';

    // 3. Bitset subset-sum DP in O(N * S / 64)
    bitset<100> reach;
    reach[0] = 1;
    for (int w : {3, 7, 11}) reach |= (reach << w);
    cout << reach[14] << ' ' << reach.count() << '\n';
}
```

## Bug vs. Fix

**1. `std::lower_bound` on `std::set` or `std::map` degrades silently to $O(N)$ TLE:**

```cpp
// BUG: bidirectional iterators make std::lower_bound walk linearly in O(N)
auto it = lower_bound(s.begin(), s.end(), x);

// FIX: member lower_bound walks the red-black tree in O(log N)
auto it = s.lower_bound(x);
```

**2. `multiset::erase(val)` deletes ALL copies of `val` instead of one:**

```cpp
// BUG: removes every copy of x from the multiset
ms.erase(x);

// FIX: find one iterator first, then erase that iterator
if (auto it = ms.find(x); it != ms.end()) ms.erase(it);
```

**3. `map::operator[]` inserts a zero entry on read, inflating `mp.size()` and memory:**

```cpp
// BUG: checking mp[k] inserts {k, 0} if k is absent
if (mp[k] > 0) ans++;

// FIX: use find() or contains() (C++20) when querying without inserting
if (auto it = mp.find(k); it != mp.end() && it->second > 0) ans++;
```

**4. Unsigned `.size() - 1` underflows to $2^{64} - 1$ when a container is empty:**

```cpp
// BUG: if v is empty, v.size() - 1 wraps to 18446744073709551615 -> infinite loop / RE
for (size_t i = 0; i < v.size() - 1; i++) { /* ... */ }

// FIX: use ssize(v) (C++20) or cast to int
for (int i = 0; i + 1 < (int)v.size(); i++) { /* ... */ }
```

## Pre-Submission Reminders

- Never call `.top()`, `.front()`, or `.back()` without verifying `!c.empty()`.
- `vector::push_back` may reallocate and invalidate all pointers, references, and iterators into that `vector`.
- Avoid `vector<bool>` when taking references (`auto& b : v` fails to bind a normal `bool&`); use `vector<uint8_t>` or `vector<char>`.
