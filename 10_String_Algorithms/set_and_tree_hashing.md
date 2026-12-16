# Set and Tree Hashing

Polynomial rolling hashes depend strictly on sequence order: `"ab"` and `"ba"` must hash differently. Yet many NOI.PH and Codeforces problems ask whether two **sets**, **multisets**, or **trees** are identical regardless of element order or child ordering. By replacing ordered polynomial powers with commutative group operations over randomized 64-bit hashes, we get $O(1)$ set/multiset updates and linear-time tree isomorphism.

## 1. Zobrist XOR Hashing for Sets

Assign every distinct value $x$ an independent uniformly random 64-bit integer $r(x) \in [0, 2^{64} - 1]$ (generated on demand or via a keyed `splitmix64` hash). Define the hash of a set $A$ as:

$$H_{\oplus}(A) = \bigoplus_{x \in A} r(x)$$

Why this works:
- **Order-independent:** XOR is commutative and associative.
- **$O(1)$ insertion and deletion:** Both inserting and removing $x$ are the exact same operation: `h ^= r(x)`.
- **Prefix parity trick:** Let $P[i] = \bigoplus_{j=0}^{i-1} r(a_j)$. Then $P[l] = P[r]$ if and only if every element in subarray $a[l \dots r-1]$ appears an **even** number of times!
- **Collision probability:** For any two distinct sets $A \ne B$, their symmetric difference $A \triangle B$ is non-empty. Conditioning on all other values, the last element in $A \triangle B$ makes $H_{\oplus}(A) \oplus H_{\oplus}(B)$ uniform over $\{0, \dots, 2^{64}-1\}$, so:

$$\Pr\bigl[H_{\oplus}(A) = H_{\oplus}(B)\bigr] = 2^{-64}$$

With $Q$ queries compared against each other, the union/birthday collision probability is $O(Q^2 / 2^{64})$—around $5 \times 10^{-8}$ even for $Q = 10^6$.

## 2. Additive Random-Weight Hashing for Multisets

### Why Plain XOR Fails on Multisets

Because $r(x) \oplus r(x) = 0$, XOR destroys multiplicities:

$$H_{\oplus}(\{5, 5\}) = r(5) \oplus r(5) = 0 = H_{\oplus}(\emptyset), \qquad H_{\oplus}(\{2, 2, 7\}) = H_{\oplus}(\{7\})$$

If you need to test whether two subarrays are **permutations** of each other (identical multisets, including duplicates!), plain XOR fails completely.

### The Fix: Sum of Randomized Weights (`splitmix64`)

Instead of XOR, sum the random 64-bit weights modulo $2^{64}$ (or modulo a large prime like $2^{61} - 1$):

$$H_{+}(M) = \left(\sum_{x \in M} w(x)\right) \bmod 2^{64}, \qquad w(x) = \operatorname{splitmix64}(x \oplus \text{seed})$$

- **Adding $x$:** `h = (h + w(x)) & MASK64`.
- **Removing $x$:** `h = (h - w(x)) & MASK64`.
- **Prefix multiset check:** $H_+(a[l_1 \dots r_1]) = H_+(a[l_2 \dots r_2])$ iff `(pref[r1 + 1] - pref[l1]) & MASK64 == (pref[r2 + 1] - pref[l2]) & MASK64`!
- **Subarray is a permutation of $1 \dots L$:** Precompute `perm_hash[L] = sum(w(1..L))` and compare in $O(1)$!
- **Generalization to frequency mod $k$:** To check whether every element count in a subarray is a multiple of $k$, track each element's current count $c_x \bmod k$: when $x$ arrives and $c_x$ increases from $0 \to 1 \dots \to k - 1$, add $w(x)$; when $c_x$ wraps from $k - 1 \to 0$, subtract $(k - 1) \cdot w(x)$!

## 3. Rooted Tree Isomorphism Hashing

Two rooted trees $T_1, T_2$ are **isomorphic** if there is a bijection between their vertices mapping root to root and preserving parent-child relationships (child order does **not** matter).

### Method A: Randomized Nonlinear `splitmix64` Tree Hash ($O(N)$)

Compute bottom-up hashes $h(v)$ from leaves to root:

$$h(v) = 1 + \sum_{c \in \text{children}(v)} \operatorname{shift}(h(c)) \pmod{2^{64}}$$

where $\operatorname{shift}(x)$ is a strong nonlinear bijection such as `splitmix64(x ^ seed)` (with a runtime-random `seed`).

**Why must $\operatorname{shift}$ be nonlinear?**
- If you used plain $h(v) = 1 + \sum h(c)$, then $h(v)$ would just be the subtree size!
- If you used linear $h(v) = 1 + \sum A \cdot h(c)$, then $h(v) = \sum_{u \in \text{sub}(v)} A^{\text{depth}(u) - \text{depth}(v)}$, which collides whenever two different trees have the same number of nodes at each depth!
- Applying `splitmix64(h(c) ^ seed)` breaks linearity at every level, mixing bits across all 64 positions before summing commutatively. Adding a depth-dependent salt or multiplying $\prod_c (\text{salt}_d + h(c)) \bmod M$ works equally well.

### Method B: Deterministic AHU Canonical IDs ($O(N \log N)$, Zero Collisions)

When deterministic zero-collision guarantees are required:
1. For each vertex $v$, recursively compute integer IDs `id(c)` of all children $c$.
2. Sort the list `sig = tuple(sorted(id(c) for c in children(v)))`.
3. Look up `sig` in a global dictionary `canon`; if unseen, assign `canon[sig] = len(canon) + 1`.

Two rooted trees are isomorphic if and only if their roots receive the exact same canonical ID! Because each edge enters one child list, sorting all child lists across the entire tree takes $O(N \log N)$ total.

## 4. Unrooted Tree Isomorphism via Centroids

For **unrooted** trees, we cannot just root arbitrarily at vertex `1` because vertex `1` in $T_1$ might correspond to vertex `7` in $T_2$. Instead, root at a canonical structural invariant: the **centroid**.

A **centroid** of an $N$-vertex tree is a vertex $c$ whose removal leaves every connected component of size at most $\lfloor N / 2 \rfloor$. Every tree has **either 1 or 2 centroids** (and if 2, they are adjacent).

Algorithm for unrooted isomorphism of $T_1$ and $T_2$:
1. If $|T_1| \ne |T_2|$, return `False`.
2. Find the centroid set $C_1$ of $T_1$ and $C_2$ of $T_2$ ($|C_1|, |C_2| \in \{1, 2\}$).
3. If $|C_1| \ne |C_2|$, return `False`.
4. Compute the rooted hash of $T_1$ rooted at $C_1[0]$, and compare it against the rooted hash of $T_2$ rooted at each $c \in C_2$ (at most 2 checks). They are isomorphic iff at least one matches!

## 5. Worked Dry Run

### Part A: XOR vs. Additive Hash on `a = [2, 5, 2, 5]`

Suppose $w(2) = 10$ and $w(5) = 23$ (toy weights instead of 64-bit numbers):

| Prefix $i$ | Element $a[i-1]$ | Prefix XOR $P_{\oplus}[i]$ | Prefix Sum $P_{+}[i]$ | Observation |
| :--- | :--- | :--- | :--- | :--- |
| $0$ | — | $0$ | $0$ | Empty prefix |
| $1$ | $2$ | $10$ | $10$ | `{2}` |
| $2$ | $5$ | $10 \oplus 23 = 29$ | $33$ | `{2, 5}` |
| $3$ | $2$ | $29 \oplus 10 = 23$ | $43$ | XOR equals `{5}`, Sum distinguishes `{2, 2, 5}`! |
| $4$ | $5$ | $23 \oplus 23 = 0$ | $66$ | $P_{\oplus}[4] = P_{\oplus}[0]$ $\implies$ all counts even in $[0, 4)$ |

Compare subarrays $a[0..1] = [2, 5]$ and $a[2..3] = [2, 5]$:
- $P_{+}[2] - P_{+}[0] = 33 - 0 = 33$, and $P_{+}[4] - P_{+}[2] = 66 - 33 = 33$ (same multiset!).
- Meanwhile $a[0..3]$ has $P_{+}[4] - P_{+}[0] = 66 \ne 0$, properly distinguishing `[2, 5, 2, 5]` from the empty subarray!

### Part B: Bottom-Up AHU Canonical IDs on Two Isomorphic 5-Node Trees

Tree $T_1$ (root `1`): edges `(1,2), (1,3), (2,4), (2,5)`.
Tree $T_2$ (root `1`): edges `(1,2), (1,3), (3,4), (3,5)`.

| Node | Children IDs (Sorted) | Assigned Canonical ID |
| :--- | :--- | :--- |
| Leaves `4, 5, 3` in $T_1$ and `4, 5, 2` in $T_2$ | `()` | `1` |
| Node `2` in $T_1$ and Node `3` in $T_2$ | `(1, 1)` | `2` |
| Root `1` in $T_1$ (`children 2, 3`) | `(1, 2)` | `3` |
| Root `1` in $T_2$ (`children 2, 3`) | `(1, 2)` | `3` (Match!) |

## 6. Implementation (Python 3 / PyPy3)

```python
import secrets
import sys

MASK64 = (1 << 64) - 1
SEED = secrets.randbits(64)


def splitmix64(x: int) -> int:
    x = (x + 0x9E3779B97F4A7C15) & MASK64
    x = ((x ^ (x >> 30)) * 0xBF58476D1CE4E5B9) & MASK64
    x = ((x ^ (x >> 27)) * 0x94D049BB133111EB) & MASK64
    return (x ^ (x >> 31)) & MASK64


def weight(x: int) -> int:
    return splitmix64((x ^ SEED) & MASK64)


def count_even_frequency_subarrays(arr: list[int]) -> int:
    """Count subarrays where every value appears an even number of times (Zobrist XOR)."""
    h = 0
    seen = {0: 1}
    ans = 0
    for x in arr:
        h ^= weight(x)
        c = seen.get(h, 0)
        ans += c
        seen[h] = c + 1
    return ans


def build_multiset_prefix(arr: list[int]) -> list[int]:
    """Prefix additive hashes mod 2^64 for O(1) subarray multiset equality."""
    pref = [0] * (len(arr) + 1)
    for i, x in enumerate(arr):
        pref[i + 1] = (pref[i] + weight(x)) & MASK64
    return pref


def find_centroids(n: int, adj: list[list[int]]) -> list[int]:
    """Iterative centroid finder (1-indexed vertices 1..n)."""
    parent = [0] * (n + 1)
    order = []
    stack = [1]
    parent[1] = -1
    while stack:
        u = stack.pop()
        order.append(u)
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                stack.append(v)
    sub = [1] * (n + 1)
    centroids = []
    for u in reversed(order):
        max_part = 0
        for v in adj[u]:
            if v != parent[u]:
                sub[u] += sub[v]
                if sub[v] > max_part:
                    max_part = sub[v]
        if n - sub[u] > max_part:
            max_part = n - sub[u]
        if max_part <= n // 2:
            centroids.append(u)
    return centroids


def rooted_tree_hash(n: int, adj: list[list[int]], root: int) -> int:
    """Iterative randomized nonlinear tree hash rooted at root."""
    parent = [0] * (n + 1)
    order = []
    stack = [root]
    parent[root] = -1
    while stack:
        u = stack.pop()
        order.append(u)
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                stack.append(v)
    h = [1] * (n + 1)
    for u in reversed(order):
        acc = 1
        for v in adj[u]:
            if v != parent[u]:
                acc = (acc + splitmix64(h[v] ^ SEED)) & MASK64
        h[u] = acc
    return h[root]


def trees_isomorphic(n: int, adj1: list[list[int]], adj2: list[list[int]]) -> bool:
    c1 = find_centroids(n, adj1)
    c2 = find_centroids(n, adj2)
    if len(c1) != len(c2):
        return False
    target = rooted_tree_hash(n, adj1, c1[0])
    return any(rooted_tree_hash(n, adj2, c) == target for c in c2)


def main():
    tokens = list(map(int, sys.stdin.read().split()))
    if not tokens:
        return
    n = tokens[0]
    adj1 = [[] for _ in range(n + 1)]
    adj2 = [[] for _ in range(n + 1)]
    idx = 1
    for _ in range(n - 1):
        u, v = tokens[idx], tokens[idx + 1]
        adj1[u].append(v)
        adj1[v].append(u)
        idx += 2
    for _ in range(n - 1):
        u, v = tokens[idx], tokens[idx + 1]
        adj2[u].append(v)
        adj2[v].append(u)
        idx += 2
    print("YES" if trees_isomorphic(n, adj1, adj2) else "NO")


if __name__ == "__main__":
    main()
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

- **Using XOR on multisets:** Whenever duplicate counts matter (e.g., checking whether two subarrays are anagrams or whether a subarray is a permutation of $1 \dots k$), use additive `splitmix64` hashing, never XOR.
- **Forgetting `& MASK64` in Python:** Python integers have arbitrary precision and do not overflow at 64 bits automatically. Without `& MASK64` inside `splitmix64`, numbers grow to thousands of bits and slow down dramatically!
- **Fixed seeds on Codeforces:** Never hardcode `SEED = 123456789` or skip salting `splitmix64`; always seed from OS entropy (`secrets.randbits(64)`).
- **Checking only one centroid:** When $N$ is even and a tree has two centroids, rooting $T_1$ at `c1[0]` and $T_2$ at only `c2[0]` will return a false negative half the time when the two halves of the tree are asymmetric. Always test `c1[0]` against **every** centroid in `c2`.
- **Recursion depth on path trees:** A tree with $N = 2 \times 10^5$ can be a single chain; always use an iterative DFS stack in Python.

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Zobrist set insert / delete / prefix query | $O(1)$ | $O(N)$ |
| Additive multiset prefix build / range query | $O(N)$ build, $O(1)$ query | $O(N)$ |
| Randomized rooted tree hash | $O(N)$ | $O(N)$ |
| Deterministic AHU canonical tree IDs | $O(N \log N)$ | $O(N)$ |
| Unrooted tree isomorphism via centroids | $O(N)$ | $O(N)$ |
