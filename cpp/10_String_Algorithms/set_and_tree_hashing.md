# Set and Tree Hashing

Polynomial rolling hashes enforce strict sequence order. Yet many NOI.PH and Div. 1 problems ask whether two **sets**, **multisets**, or **trees** are identical regardless of element order or child ordering. By combining randomized 64-bit bit-mixing (`splitmix64`) with commutative algebra, we obtain $O(1)$ set/multiset range queries and linear-time rooted and unrooted tree isomorphism.

## 1. Zobrist XOR Hashing for Sets

Assign each distinct key $x$ a uniformly random 64-bit integer $r(x) \in [0, 2^{64} - 1]$ via `splitmix64(x ^ SEED)`. The Zobrist hash of a set $A$ is:

$$H_{\oplus}(A) = \bigoplus_{x \in A} r(x)$$

Properties:
- **Order-independent:** XOR is commutative and associative.
- **$O(1)$ toggle:** Inserting or removing $x$ is simply `h ^= r(x)`.
- **Prefix even-frequency test:** Let $P[i] = \bigoplus_{j=0}^{i-1} r(a_j)$. Then $P[l] = P[r]$ iff every value in $a[l \dots r - 1]$ occurs an **even** number of times.
- **Exact collision bound:** For any two distinct sets $A \ne B$, their symmetric difference $A \triangle B$ is non-empty, so $H_{\oplus}(A) \oplus H_{\oplus}(B)$ is uniformly distributed over $2^{64}$ values:

$$\Pr\bigl[H_{\oplus}(A) = H_{\oplus}(B)\bigr] = 2^{-64}$$

With $Q$ queried hashes compared pairwise, the birthday collision bound is $O(Q^2 / 2^{64}) \approx 5 \times 10^{-8}$ at $Q = 10^6$.

## 2. Additive `splitmix64` Hashing for Multisets

### Why Plain XOR Fails on Duplicate Elements

Because $r(x) \oplus r(x) = 0$, XOR collapses every even multiplicity to zero:

$$H_{\oplus}(\{5, 5\}) = 0 = H_{\oplus}(\emptyset), \qquad H_{\oplus}(\{2, 2, 7\}) = H_{\oplus}(\{7\})$$

Thus Zobrist XOR cannot test whether two subarrays are anagrams/permutations of each other when elements repeat.

### The Fix: Unsigned 64-Bit Additive Hashing

In C++, unsigned integer addition (`uint64_t`) is well-defined modulo $2^{64}$. Define the multiset hash as the sum of randomized 64-bit weights:

$$H_{+}(M) = \sum_{x \in M} w(x) \pmod{2^{64}}, \qquad w(x) = \operatorname{splitmix64}(x \oplus \text{SEED})$$

- **Insert $x$:** `h += w(x);`
- **Erase $x$:** `h -= w(x);`
- **Subarray multiset equality in $O(1)$:** Precompute `pref[i + 1] = pref[i] + w(a[i])`. Two subarrays match as multisets iff `pref[r1] - pref[l1] == pref[r2] - pref[l2]`.
- **Subarray is a permutation of $1 \dots L$:** Precompute `perm[L] = sum_{v=1}^L w(v)` and check `pref[r] - pref[l] == perm[r - l]` in $O(1)$.
- **Frequency divisible by $k$:** Maintain `cnt[x] % k`; when `cnt[x]` advances $0 \to 1 \dots \to k - 1$ add `w(x)`, and when it wraps $k - 1 \to 0$ subtract `uint64_t(k - 1) * w(x)`.

## 3. Rooted Tree Isomorphism Hashing

Two rooted trees $T_1, T_2$ are **isomorphic** iff there exists a root-preserving, adjacency-preserving bijection between their vertices (children are unordered).

### Method A: Randomized Nonlinear `splitmix64` Tree Hash ($O(N)$)

Compute bottom-up hashes from leaves to root:

$$h(v) = 1 + \sum_{c \in \text{children}(v)} \operatorname{splitmix64}\bigl(h(c) \oplus \text{SEED}\bigr) \pmod{2^{64}}$$

**Why nonlinearity is essential:**
- Plain $h(v) = 1 + \sum h(c)$ simply equals the subtree size!
- Linear $h(v) = 1 + \sum A \cdot h(c)$ equals $\sum_{u \in \text{sub}(v)} A^{\text{depth}(u) - \text{depth}(v)}$, colliding whenever two non-isomorphic trees share the same node count at every depth!
- Passing every child hash through the nonlinear `splitmix64` bijection scrambles all 64 bits before the commutative sum, breaking every linear dependence. (An equivalent alternative is randomized polynomial hashing $\prod_c (r_{\text{depth}} + h(c)) \bmod M$.)

### Method B: Deterministic AHU Canonical IDs ($O(N \log N)$, Zero Collisions)

1. Recursively compute integer IDs `id[c]` for all children of `v`.
2. Build `vector<int> sig` of child IDs and `sort(sig.begin(), sig.end())`.
3. Map `sig` through a shared `map<vector<int>, int> canon` to assign a unique integer ID.

Two rooted trees are isomorphic iff their roots get the exact same canonical ID, with zero probability of collision!

## 4. Unrooted Tree Isomorphism via Centroids

Unrooted trees have no given root. Root both trees at a **centroid**: a vertex $c$ whose removal leaves every connected component of size $\le \lfloor N / 2 \rfloor$. Every tree has **1 or 2 centroids** (when 2, they are joined by an edge).

Algorithm:
1. If $|T_1| \ne |T_2|$, return `false`.
2. Compute centroid lists $C_1$ of $T_1$ and $C_2$ of $T_2$ ($1 \le |C_1|, |C_2| \le 2$).
3. If $|C_1| \ne |C_2|$, return `false`.
4. Hash $T_1$ rooted at $C_1[0]$ and compare against $T_2$ rooted at each $c \in C_2$ (at most 2 rooted DFS passes). The unrooted trees are isomorphic iff at least one matches!

## 5. Worked Dry Run

### Part A: XOR vs. Additive Hash on `a = [2, 5, 2, 5]`

With toy weights $w(2) = 10$ and $w(5) = 23$:

| Prefix $i$ | Element `a[i-1]` | Prefix XOR $P_{\oplus}[i]$ | Prefix Sum $P_{+}[i]$ | Meaning |
| :--- | :--- | :--- | :--- | :--- |
| $0$ | — | $0$ | $0$ | Empty prefix |
| $1$ | $2$ | $10$ | $10$ | `{2}` |
| $2$ | $5$ | $10 \oplus 23 = 29$ | $33$ | `{2, 5}` |
| $3$ | $2$ | $29 \oplus 10 = 23$ | $43$ | XOR collides with `{5}`, Sum distinguishes `{2, 2, 5}` |
| $4$ | $5$ | $23 \oplus 23 = 0$ | $66$ | $P_{\oplus}[4] = P_{\oplus}[0] \implies$ even counts on `[0, 4)` |

Range check: `P+[2] - P+[0] = 33 == P+[4] - P+[2] = 33` confirms `[2, 5]` and `[2, 5]` are equal multisets, while `P+[4] - P+[0] = 66 != 0` properly separates `[2, 5, 2, 5]` from empty!

### Part B: Bottom-Up AHU IDs on Two Isomorphic 5-Node Trees

$T_1$ (root `1`): `(1,2), (1,3), (2,4), (2,5)`.
$T_2$ (root `1`): `(1,2), (1,3), (3,4), (3,5)`.

| Vertices | Sorted Child IDs | Assigned ID |
| :--- | :--- | :--- |
| Leaves `4, 5, 3` ($T_1$) and `4, 5, 2` ($T_2$) | `{}` | `1` |
| Vertex `2` ($T_1$) and Vertex `3` ($T_2$) | `{1, 1}` | `2` |
| Root `1` ($T_1$, children `2, 3`) | `{1, 2}` | `3` |
| Root `1` ($T_2$, children `2, 3`) | `{1, 2}` | `3` (Isomorphic!) |

## 6. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

const uint64_t SEED = chrono::steady_clock::now().time_since_epoch().count();

uint64_t splitmix64(uint64_t x) {
    x += 0x9e3779b97f4a7c15ULL;
    x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
    x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
    return x ^ (x >> 31);
}

uint64_t elem_weight(uint64_t x) {
    return splitmix64(x ^ SEED);
}

// Count subarrays where every value appears an even number of times (Zobrist XOR)
long long count_even_frequency_subarrays(const vector<int>& a) {
    map<uint64_t, long long> seen;
    uint64_t h = 0;
    seen[0] = 1;
    long long ans = 0;
    for (int x : a) {
        h ^= elem_weight(static_cast<uint64_t>(x));
        ans += seen[h];
        seen[h]++;
    }
    return ans;
}

// Prefix additive multiset hashes mod 2^64
vector<uint64_t> build_multiset_prefix(const vector<int>& a) {
    vector<uint64_t> pref(a.size() + 1, 0);
    for (size_t i = 0; i < a.size(); i++) {
        pref[i + 1] = pref[i] + elem_weight(static_cast<uint64_t>(a[i]));
    }
    return pref;
}

// Find all centroids (1 or 2) of an n-vertex tree (1-indexed)
vector<int> find_centroids(int n, const vector<vector<int>>& adj) {
    vector<int> sub(n + 1, 0), centroids;
    auto dfs = [&](auto&& self, int u, int p) -> void {
        sub[u] = 1;
        int max_part = 0;
        for (int v : adj[u]) {
            if (v == p) continue;
            self(self, v, u);
            sub[u] += sub[v];
            max_part = max(max_part, sub[v]);
        }
        max_part = max(max_part, n - sub[u]);
        if (max_part <= n / 2) centroids.push_back(u);
    };
    dfs(dfs, 1, 0);
    return centroids;
}

// Randomized nonlinear rooted tree hash in O(N)
uint64_t rooted_tree_hash(const vector<vector<int>>& adj, int root) {
    auto dfs = [&](auto&& self, int u, int p) -> uint64_t {
        uint64_t h = 1;
        for (int v : adj[u]) {
            if (v == p) continue;
            h += splitmix64(self(self, v, u) ^ SEED);
        }
        return h;
    };
    return dfs(dfs, root, 0);
}

bool trees_isomorphic(int n, const vector<vector<int>>& adj1, const vector<vector<int>>& adj2) {
    vector<int> c1 = find_centroids(n, adj1);
    vector<int> c2 = find_centroids(n, adj2);
    if (c1.size() != c2.size()) return false;
    uint64_t target = rooted_tree_hash(adj1, c1[0]);
    for (int root2 : c2) {
        if (rooted_tree_hash(adj2, root2) == target) return true;
    }
    return false;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<int>> adj1(n + 1), adj2(n + 1);
    for (int i = 0, u, v; i < n - 1; i++) {
        cin >> u >> v;
        adj1[u].push_back(v);
        adj1[v].push_back(u);
    }
    for (int i = 0, u, v; i < n - 1; i++) {
        cin >> u >> v;
        adj2[u].push_back(v);
        adj2[v].push_back(u);
    }
    cout << (trees_isomorphic(n, adj1, adj2) ? "YES" : "NO") << '\n';
}
```

Example input:

```text
5
1 2
1 3
2 4
2 5
1 2
1 3
3 4
3 5
```

Example output:

```text
YES
```

## 7. Common Pitfalls

- **Signed overflow instead of `uint64_t`:** Signed 64-bit integer overflow is undefined behavior in C++. Always use `uint64_t` (`unsigned long long`) for Zobrist XOR, additive multiset sums, and `splitmix64`.
- **Using `unordered_map<uint64_t, ...>` without a custom hash:** libstdc++ hashes integers by identity, which is trivially blown up to $O(N^2)$ on Codeforces. Prefer `std::map` (or `sort` on a `vector<uint64_t>`) unless you supply a custom `splitmix64` hash functor.
- **Using XOR on multisets:** Whenever duplicate counts matter, use additive `uint64_t` hashing, never XOR.
- **Checking only one centroid:** When a tree has two centroids, always compare `rooted_tree_hash(adj1, c1[0])` against **both** `c2[0]` and `c2[1]`.
- **Weak tree hash combiner:** Never omit `splitmix64` around `h[v]` when summing children—otherwise different tree shapes with identical depth histograms collide deterministically!

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Zobrist set toggle / prefix check | $O(1)$ | $O(N)$ |
| Additive multiset prefix build / query | $O(N)$ build, $O(1)$ query | $O(N)$ |
| Randomized rooted tree hash | $O(N)$ | $O(N)$ |
| Deterministic AHU canonical IDs | $O(N \log N)$ | $O(N)$ |
| Unrooted tree isomorphism via centroids | $O(N)$ | $O(N)$ |
