# Ordered Set with GNU PBDS (`__gnu_pbds::tree`)

`std::set` keeps elements sorted in a red-black tree, but it cannot tell you the **rank** of an element or fetch the **$k$-th smallest element** in $O(\log N)$ (`std::distance` and `std::advance` are $O(N)$ on tree iterators).

GNU libstdc++ (used by Codeforces, AtCoder, CSES, and NOI.PH) ships an augmented red-black tree inside **Policy-Based Data Structures (PBDS)** that maintains subtree sizes on every node automatically, adding two $O(\log N)$ operations:

1. `order_of_key(x)` — number of stored elements **strictly less than** `x` (returns `size_t`).
2. `find_by_order(k)` — iterator to the $k$-th smallest element (0-indexed; returns `end()` if $k \ge \text{size}$).

---

## 1. Exact Headers and Type Alias

The PBDS headers are **not** included by `<bits/stdc++.h>`. Always include them explicitly before `main()`:

```cpp
#include <bits/stdc++.h>
#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>
using namespace std;
using namespace __gnu_pbds;

template <class T>
using ordered_set = tree<
    T,
    null_type,                          // set (use a value type for ordered_map)
    less<T>,                            // strict weak ordering comparator
    rb_tree_tag,                        // red-black tree balancing
    tree_order_statistics_node_update   // augments each node with subtree size
>;
```

### How `tree_order_statistics_node_update` Works

Every red-black tree node stores an extra integer `metadata` equal to the size of its subtree. Whenever an insertion, deletion, or tree rotation occurs, PBDS calls the node-update hook bottom-up along the $O(\log N)$ path to refresh subtree sizes:
- `find_by_order(k)` compares `k` against `left_subtree_size` and walks left or right down the tree in $O(\log N)$.
- `order_of_key(x)` searches for `x` and accumulates `left_subtree_size + 1` whenever branching right, also in $O(\log N)$.

---

## 2. Ordered Multiset via `{val, uid}` — and Why `less_equal<T>` Breaks `erase`

PBDS `tree` is a **set** (unique keys only). How do you store duplicates?

### NEVER Use `less_equal<T>` as the Comparator!

A common internet shortcut replaces `less<T>` with `less_equal<T>` to allow duplicates. **This breaks core tree invariants:**
- A balanced BST determines key equality by $\text{equiv}(a, b) \iff \neg\text{cmp}(a, b) \land \neg\text{cmp}(b, a)$.
- With `less_equal<T>`, `cmp(x, x)` is **`true`**, violating strict weak ordering!
- As a result:
  - `s.find(x)` **always returns `s.end()`** (it never considers two equal keys equivalent).
  - `s.erase(x)` **silently does nothing**!
  - `s.lower_bound(x)` behaves like `upper_bound(x)` and vice versa!

### The Clean, Bug-Free Solution: `ordered_set<pair<long long, int>>`

Pair every value with a monotonically increasing unique insertion ID `uid++`:

```cpp
ordered_set<pair<long long, int>> ms;
int uid = 0;

// Insert x (allows arbitrary duplicates):
ms.insert({x, uid++});

// Count of elements strictly less than x:
int cnt_less = (int)ms.order_of_key({x, INT_MIN});

// Count of elements less than or equal to x:
int cnt_leq = (int)ms.order_of_key({x, INT_MAX});

// k-th smallest value (0-indexed):
long long kth_val = ms.find_by_order(k)->first;

// Erase ONE occurrence of x safely:
auto it = ms.lower_bound({x, INT_MIN});
if (it != ms.end() && it->first == x) {
    ms.erase(it);
}
```

Because every `{x, uid}` pair is distinct and compared with strict `less<>`, `find`, `erase`, `lower_bound`, `upper_bound`, `order_of_key`, and `find_by_order` all obey exact strict weak ordering with zero quirks!

---

## 3. Worked Step-by-Step Dry Run (Inversion Counting with Duplicates)

Count pairs $(i, j)$ with $i < j$ and $a[i] > a[j]$ on $a = [3, 1, 3, 2]$ using `ordered_set<pair<long long, int>>`:

For element $a[i]$ after inserting $i$ previous elements, the number of earlier elements **strictly greater** than $a[i]$ is:
$$i - \text{order\_of\_key}(\{a[i], \text{INT\_MAX}\})$$
(because `order_of_key({a[i], INT_MAX})` counts all earlier pairs with value $\le a[i]$!).

| Step `i` | `a[i]` | Set Before Step | `order_of_key({a[i], INT_MAX})` | New Inversions (`i - leq`) | Total Inversions | Set After Insert |
|---|---|---|---|---|---|---|
| 0 | 3 | `{}` | `0` | `0 - 0 = 0` | 0 | `{(3,0)}` |
| 1 | 1 | `{(3,0)}` | `0` | `1 - 0 = 1` (`3 > 1`) | 1 | `{(1,1), (3,0)}` |
| 2 | 3 | `{(1,1), (3,0)}` | `2` (both `1<=3` and `3<=3`) | `2 - 2 = 0` | 1 | `{(1,1), (3,0), (3,2)}` |
| 3 | 2 | `{(1,1), (3,0), (3,2)}` | `1` (only `1<=2`) | `3 - 1 = 2` (`3>2`, `3>2`) | **3** | `{(1,1), (2,3), (3,0), (3,2)}` |

Notice how `{a[i], INT_MAX}` correctly treats the duplicate `3` at index 2 as **not** an inversion (`3 > 3` is false)! Using `{a[i], INT_MIN}` would have miscounted equal elements as inversions!

---

## 4. Complete C++20 Implementations

### Program 1: Dynamic Ordered Multiset (Insert, Erase One, Rank, $k$-th Smallest)

```cpp
#include <bits/stdc++.h>
#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>
using namespace std;
using namespace __gnu_pbds;

template <class T>
using ordered_set = tree<T, null_type, less<T>, rb_tree_tag, tree_order_statistics_node_update>;

int main() {
    int q;
    cin >> q;
    ordered_set<pair<long long, int>> ms;
    int uid = 0;

    while (q--) {
        string cmd;
        long long x;
        cin >> cmd >> x;
        if (cmd == "add") {
            ms.insert({x, uid++});
        } else if (cmd == "remove") {
            auto it = ms.lower_bound({x, INT_MIN});
            if (it != ms.end() && it->first == x) ms.erase(it);
        } else if (cmd == "order") {
            cout << ms.order_of_key({x, INT_MIN}) << '\n';
        } else if (cmd == "find") {
            if (x < 0 || x >= (long long)ms.size()) cout << -1 << '\n';
            else cout << ms.find_by_order((size_t)x)->first << '\n';
        }
    }
}
```

Example input:

```text
9
add 10
add 20
add 10
add 5
order 10
find 2
remove 10
order 15
find 2
```

Example output:

```text
1
10
2
20
```

### Program 2: Inversion Count (Arbitrary 64-Bit Values, No Compression Needed)

```cpp
#include <bits/stdc++.h>
#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>
using namespace std;
using namespace __gnu_pbds;

template <class T>
using ordered_set = tree<T, null_type, less<T>, rb_tree_tag, tree_order_statistics_node_update>;

int main() {
    int n;
    cin >> n;
    ordered_set<pair<long long, int>> ms;
    long long inversions = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        long long leq = (long long)ms.order_of_key({x, INT_MAX});
        inversions += i - leq;
        ms.insert({x, i});
    }
    cout << inversions << '\n';
}
```

---

## 5. Portability and Performance Comparison

- **Portability:** PBDS is specific to **GNU libstdc++** (GCC). It is unavailable under Apple Clang `libc++` or MSVC unless you switch compilers. When you need portable code — or maximum speed on $N = 5 \times 10^5$ offline queries — use a **Coordinate-Compressed Fenwick Tree** (2x–4x faster constant factor and ~3x less memory than pointer-based RB-tree nodes).
- **When PBDS wins:** Online problems where values span $[-10^{18}, 10^{18}]$, interactive problems, sliding-window median, and fast contest coding where 5 lines of PBDS replace 40 lines of compression + BIT.

---

## 6. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Using `less_equal<T>` for a multiset | Breaks strict weak ordering; `find` and `erase` silently fail | Always use `pair<T, int>` (`{val, uid}`) with `less<>` |
| Dereferencing `find_by_order(k)` without bounds check | Returns `end()` when `k >= size()` (undefined behavior) | Guard `if (k >= 0 && k < (int)s.size())` before dereferencing |
| Mixing `{x, INT_MIN}` vs `{x, INT_MAX}` in `order_of_key` | `{x, INT_MIN}` counts `< x`; `{x, INT_MAX}` counts `<= x` | Double-check whether equal keys should be counted |
| Calling `std::lower_bound(s.begin(), s.end(), x)` | Runs in $O(N)$ on bidirectional tree iterators | Always call the member `s.lower_bound(x)` ($O(\log N)$) |
| Using `int` for `uid` when `INT_MIN`/`INT_MAX` sentinel collides | Only possible if `uid` starts at `INT_MIN` or reaches `INT_MAX` | Start `uid = 0` (`uid++` stays in $[0, 10^7]$, never touching `INT_MIN`/`INT_MAX`) |

| Operation | PBDS `ordered_set` | Coordinate-Compressed BIT |
|---|---|---|
| `insert` / `erase` | $O(\log N)$ | $O(\log U)$ (offline) |
| `order_of_key` / `find_by_order` | $O(\log N)$ | $O(\log U)$ |
| `lower_bound` / predecessor / successor | $O(\log N)$ | $O(\log U)$ |
| Constant factor & memory | Higher (~48 bytes/node, heap pointers) | Very low (flat `vector`, cache-friendly) |
| Online arbitrary $10^{18}$ keys | Native | Requires offline compression |
