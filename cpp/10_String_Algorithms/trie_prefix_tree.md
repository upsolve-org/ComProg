# Trie and Binary Bitwise Trie

A **Trie** (prefix tree) stores a dynamic multiset of strings or fixed-width integers by sharing common prefixes along root-to-node paths. In C++20 contests, flat array-backed Tries beat pointer-based Tries by an order of magnitude in both speed and memory—powering dictionary prefix queries as well as **Binary Bitwise Tries** for maximum XOR and XOR-threshold counting.

## 1. Static / Flat Array-Based Character Trie

Every node `u` represents a prefix, with root `0` representing `""`. Store:
- `nxt[u][c]`: child index for letter `c` (`-1` if unallocated),
- `pass_cnt[u]`: number of active strings passing through `u`,
- `end_cnt[u]`: number of active strings ending at `u`.

### Why Flat Arrays Beat Pointer Allocations (`new Node()`)

Allocating `struct Node { Node* ch[26]; };` with `new` invokes `malloc` on every character, scatters nodes across the heap (causing L1/L2 cache misses on every step), wastes 8 bytes per 64-bit pointer (208 bytes per node!), and risks memory leaks across test cases.

In contrast, `vector<array<int, 26>> nxt;` stores 4-byte integer indices contiguously in memory (104 bytes per node, half the footprint), pre-reserves cleanly with `nxt.reserve(max_chars + 1)`, and clears in $O(1)$ via `nxt.clear()`.

### Safe Deletion via Reference Counts

To delete one occurrence of a word without freeing or relinking nodes, decrement `pass_cnt[u]` along every node on its path and `end_cnt[leaf]--`. An edge `v = nxt[u][c]` is **alive** if and only if:

$$v \ne -1 \quad \text{and} \quad \text{pass\_cnt}[v] > 0$$

## 2. Binary Bitwise Trie (XOR Powerhouse)

Represent each non-negative integer $x < 2^B$ ($B = 30$ for $x < 10^9$, $B = 60$ for $x < 10^{18}$) as a $B$-bit path from MSB $b = B - 1$ down to LSB $0$.

### A. Maximum XOR Pair and Maximum Subarray XOR

To maximize $x \oplus y$ over all stored $y$, walk from $b = B - 1$ down to $0$:
- Compute `bit = (x >> b) & 1` and `want = bit ^ 1`.
- Since $2^b > \sum_{j=0}^{b-1} 2^j$, taking branch `want` whenever `nxt[u][want] != -1 && cnt[nxt[u][want]] > 0` is strictly optimal and adds $2^b$ to the answer; otherwise descend along `bit`.

**Maximum Subarray XOR:** Define prefix XOR $P[0] = 0, P[i] = a_0 \oplus \dots \oplus a_{i-1}$. Every subarray $[l, r]$ has XOR $P[r + 1] \oplus P[l]$. Insert $P[0] = 0$ first, then for each $P[i]$ query `max_xor(P[i])` and insert `P[i]`, solving the problem in $O(N \cdot B)$.

### B. Count Pairs with $(x \oplus y) < K$

Walk from $b = B - 1$ down to $0$, maintaining node `u` of all numbers $y$ whose XOR with $x$ equals $K$ on all higher bits $> b$. Let $x_b = (x \gg b) \& 1$ and $k_b = (K \gg b) \& 1$:

- **If $k_b = 1$:** Branch $y_b = x_b$ makes bit $b$ of $(x \oplus y)$ equal $0 < 1 = k_b$, so **every** element in subtree `nxt[u][x_b]` satisfies $(x \oplus y) < K$. Add `cnt[nxt[u][x_b]]` immediately and descend into `nxt[u][x_b ^ 1]`.
- **If $k_b = 0$:** Branch $y_b = x_b \oplus 1$ yields bit $1 > 0 = k_b$ and fails. Descend only into `nxt[u][x_b]`.
- Stop early if `u == -1 || cnt[u] == 0`. Any leaf reached at the end has $x \oplus y = K$ and is not added (strict `< K`).

## 3. Worked Dry Run (Binary Bitwise Trie)

Suppose a 5-bit Binary Trie ($B = 5$) holds `{3, 10, 5, 25, 2, 8}`:
- `3 = 00011`, `10 = 01010`, `5 = 00101`, `25 = 11001`, `2 = 00010`, `8 = 01000`.

Trace `max_xor(x = 5)` (`00101`):

| Bit $b$ | $x_b$ | Desired `want` $= x_b \oplus 1$ | Alive Branches | Taken | XOR Bit Gained | Remaining Set |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $4$ | $0$ | $1$ | `0` (`cnt=5`), `1` (`cnt=1`) | `1` | $1$ ($+16$) | `{25}` |
| $3$ | $0$ | $1$ | `1` (`cnt=1`) | `1` | $1$ ($+8$) | `{25}` |
| $2$ | $1$ | $0$ | `0` (`cnt=1`) | `0` | $1$ ($+4$) | `{25}` |
| $1$ | $0$ | $1$ | `0` (`cnt=1`) | `0` (forced) | $0$ ($+0$) | `{25}` |
| $0$ | $1$ | $0$ | `1` (`cnt=1`) | `1` (forced) | $0$ ($+0$) | `{25}` |

Result: $16 + 8 + 4 = 28 = 5 \oplus 25$.

Trace `count_xor_less(x = 5, K = 10)` (`x = 00101`, `K = 01010`):
- $b = 4$: $k_4 = 0, x_4 = 0 \implies$ go to branch `0` (`{2, 3, 5, 8, 10}`).
- $b = 3$: $k_3 = 1, x_3 = 0 \implies$ add `cnt[branch 0] = 3` (`{2, 3, 5}`), descend to branch `1` (`{8, 10}`).
- $b = 2$: $k_2 = 0, x_2 = 1 \implies$ go to branch `1`, which is empty. Break!
- Total: $3$ (`5^2=7, 5^3=6, 5^5=0`).

## 4. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

struct CharTrie {
    vector<array<int, 26>> nxt;
    vector<int> pass_cnt, end_cnt;

    explicit CharTrie(int reserve_nodes = 1) {
        nxt.reserve(reserve_nodes);
        pass_cnt.reserve(reserve_nodes);
        end_cnt.reserve(reserve_nodes);
        new_node();
    }

    int new_node() {
        array<int, 26> row;
        row.fill(-1);
        nxt.push_back(row);
        pass_cnt.push_back(0);
        end_cnt.push_back(0);
        return (int)nxt.size() - 1;
    }

    void insert(const string& word) {
        int u = 0;
        pass_cnt[u]++;
        for (char ch : word) {
            int c = ch - 'a';
            if (nxt[u][c] == -1) {
                int v = new_node();
                nxt[u][c] = v;
            }
            u = nxt[u][c];
            pass_cnt[u]++;
        }
        end_cnt[u]++;
    }

    int count_equal(const string& word) const {
        int u = 0;
        for (char ch : word) {
            u = nxt[u][ch - 'a'];
            if (u == -1 || pass_cnt[u] == 0) return 0;
        }
        return end_cnt[u];
    }

    int count_prefix(const string& pref) const {
        int u = 0;
        for (char ch : pref) {
            u = nxt[u][ch - 'a'];
            if (u == -1 || pass_cnt[u] == 0) return 0;
        }
        return pass_cnt[u];
    }

    bool remove(const string& word) {
        if (count_equal(word) == 0) return false;
        int u = 0;
        pass_cnt[u]--;
        for (char ch : word) {
            u = nxt[u][ch - 'a'];
            pass_cnt[u]--;
        }
        end_cnt[u]--;
        return true;
    }
};

struct BinaryTrie {
    static constexpr int BITS = 30;
    vector<array<int, 2>> ch;
    vector<int> cnt;

    explicit BinaryTrie(int reserve_nodes = 1) {
        ch.reserve(reserve_nodes);
        cnt.reserve(reserve_nodes);
        ch.push_back({-1, -1});
        cnt.push_back(0);
    }

    // delta = +1 to insert, delta = -1 to delete (assuming x is present)
    void add(int x, int delta = 1) {
        int u = 0;
        cnt[u] += delta;
        for (int b = BITS - 1; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (ch[u][bit] == -1) {
                int v = (int)ch.size();
                ch[u][bit] = v;
                ch.push_back({-1, -1});
                cnt.push_back(0);
            }
            u = ch[u][bit];
            cnt[u] += delta;
        }
    }

    int max_xor(int x) const {
        if (cnt[0] == 0) return 0;
        int u = 0, ans = 0;
        for (int b = BITS - 1; b >= 0; b--) {
            int bit = (x >> b) & 1;
            int want = bit ^ 1;
            if (ch[u][want] != -1 && cnt[ch[u][want]] > 0) {
                ans |= (1 << b);
                u = ch[u][want];
            } else {
                u = ch[u][bit];
            }
        }
        return ans;
    }

    // Count stored elements y such that (x ^ y) < k
    int count_xor_less(int x, int k) const {
        if (k <= 0 || cnt[0] == 0) return 0;
        int u = 0, total = 0;
        for (int b = BITS - 1; b >= 0; b--) {
            int xb = (x >> b) & 1;
            int kb = (k >> b) & 1;
            if (kb) {
                int same = ch[u][xb];
                if (same != -1) total += cnt[same];
                u = ch[u][xb ^ 1];
            } else {
                u = ch[u][xb];
            }
            if (u == -1 || cnt[u] == 0) break;
        }
        return total;
    }
};

int max_subarray_xor(const vector<int>& a) {
    BinaryTrie trie((int)a.size() * BinaryTrie::BITS + 5);
    trie.add(0, 1);
    int pref = 0, best = 0;
    for (int x : a) {
        pref ^= x;
        best = max(best, trie.max_xor(pref));
        trie.add(pref, 1);
    }
    return best;
}

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<int> a(n);
    for (int& x : a) cin >> x;

    BinaryTrie trie(n * BinaryTrie::BITS + 5);
    long long pairs_less = 0;
    for (int x : a) {
        pairs_less += trie.count_xor_less(x, k);
        trie.add(x, 1);
    }
    cout << max_subarray_xor(a) << ' ' << pairs_less << '\n';
}
```

Example input:

```text
6 10
3 10 5 25 2 8
```

Example output:

```text
31 6
```

## 5. Common Pitfalls

- **Vector reallocation invalidating references:** Never write `int& ref = nxt[u][c]; ref = new_node();` because `nxt.push_back(...)` inside `new_node()` can reallocate `nxt` and leave `ref` dangling! Always compute `int v = new_node(); nxt[u][c] = v;` in two separate statements.
- **Forgetting `trie.add(0, 1)` for maximum subarray XOR:** Without prefix `0`, subarrays beginning at index `0` are omitted.
- **Checking only `ch[u][want] != -1` after deletion:** Deleted paths still have allocated indices with `cnt == 0`. Always require `ch[u][want] != -1 && cnt[ch[u][want]] > 0`.
- **Shift overflow on 64-bit Binary Tries:** When `BITS = 60` (`long long`), write `(x >> b) & 1LL` and `1LL << b`, never `1 << b` (which is 32-bit UB for $b \ge 31$).

## 6. Complexity Summary

| Structure / Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Character Trie insert / remove / query | $O(|S|)$ | $O(\Sigma \cdot \sum |S|)$ |
| Binary Trie insert / delete | $O(B)$ | $O(N \cdot B)$ nodes |
| Maximum XOR pair / subarray XOR | $O(N \cdot B)$ | $O(N \cdot B)$ |
| Count pairs with $(a_i \oplus a_j) < K$ | $O(N \cdot B)$ | $O(N \cdot B)$ |
