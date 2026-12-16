# Trie and Binary Bitwise Trie

A **Trie** (prefix tree) stores a dynamic multiset of strings or fixed-width binary integers by sharing common prefixes along root-to-node paths. In competitive programming, Tries appear in two high-value forms: **Character Tries** for prefix/dictionary queries, and **Binary Bitwise Tries** for greedy maximum-XOR and XOR-threshold counting queries.

## 1. Character Trie with Reference Counts

Each node represents a prefix of one or more inserted strings. Root node `0` represents the empty string `""`. For each node `u`, store:

- `nxt[u][c]`: index of the child along character `c` (`-1` if absent),
- `pass_cnt[u]`: how many currently active strings have `u` as a prefix,
- `end_cnt[u]`: how many currently active strings terminate exactly at `u`.

### Why Flat Array-Based Tries Beat Object Nodes

In Python, creating a `class TrieNode` object per node allocates a separate object header and attribute `__dict__` (~200+ bytes per node). Inserting $5 \times 10^5$ characters can exceed 256 MB RAM and trigger heavy GC pauses. Storing parallel flat lists (`nxt`, `pass_cnt`, `end_cnt`)—or for Binary Tries, two integer arrays `ch0` and `ch1`—cuts memory by 5x–10x and runs in linear time with low constant factor.

### Safe Deletion via Reference Counts

Never physically unlink or recycle nodes during a contest unless memory is tight; instead, decrement `pass_cnt[u]` along the root-to-leaf path and `end_cnt[leaf] -= 1`. Then treat an edge `v = nxt[u][c]` as **alive** if and only if:

$$v \ne -1 \quad \text{and} \quad \text{pass\_cnt}[v] > 0$$

This makes insertion and deletion symmetric $O(|S|)$ operations with zero pointer cleanup bugs.

## 2. Binary Bitwise Trie (XOR Powerhouse)

View every non-negative integer $x < 2^B$ (typically $B = 30$ for $x < 10^9$, or $B = 60$ for $x < 10^{18}$) as a $B$-bit binary string from the **most significant bit** $b = B - 1$ down to $0$.

### Application 1: Maximum XOR Pair and Maximum Subarray XOR

To maximize $x \oplus y$ over all $y$ currently in the Trie, walk greedily from bit $b = B - 1$ down to $0$:
- Let $\text{bit} = (x \gg b) \& 1$ and $\text{want} = \text{bit} \oplus 1$.
- Because $2^b > \sum_{j=0}^{b-1} 2^j$, taking branch `want` whenever it is alive (`child != -1` and `cnt[child] > 0`) is strictly optimal—it contributes $2^b$ to the XOR, which beats any possible gain from all lower bits combined.
- Otherwise, take branch `bit`.

**Maximum Subarray XOR:** Define prefix XORs $P[0] = 0$ and $P[i] = a_0 \oplus a_1 \oplus \dots \oplus a_{i-1}$. Every subarray $[l, r]$ has XOR $P[r + 1] \oplus P[l]$. Insert $P[0] = 0$ first, then for each $i = 1 \dots n$, query `max_xor(P[i])` and insert `P[i]`. Total time: $O(N \cdot B)$.

### Application 2: Count Elements $y$ with $(x \oplus y) < K$

Walk from $b = B - 1$ down to $0$, maintaining the current node `u` representing numbers $y$ whose XOR with $x$ has matched $K$ on all higher bits $> b$. Let $x_b = (x \gg b) \& 1$ and $k_b = (K \gg b) \& 1$:

- **If $k_b = 1$:**
  - Choosing the branch $y_b = x_b$ makes $(x \oplus y)_b = 0 < 1 = k_b$. Every single number in that child subtree is **strictly less than $K$** regardless of lower bits! Add `cnt[child(u, x_b)]` directly to the answer.
  - Then move to branch $y_b = x_b \oplus 1$ (where $(x \oplus y)_b = 1 = k_b$) to continue checking tighter matches.
- **If $k_b = 0$:**
  - Choosing $y_b = x_b \oplus 1$ gives $(x \oplus y)_b = 1 > 0 = k_b$, so that entire subtree fails.
  - Move only to branch $y_b = x_b$ (where $(x \oplus y)_b = 0 = k_b$).

If at any step the next node does not exist (or has `cnt == 0`), break immediately. Because we only count pairs strictly `< K`, reaching the bottom without breaking (meaning $x \oplus y = K$) adds nothing.

## 3. Worked Dry Run (Binary Bitwise Trie)

Suppose the 5-bit Binary Trie ($B = 5$, bits $4 \dots 0$) contains `{3, 10, 5, 25, 2, 8}`:
- `3  = 00011`, `10 = 01010`, `5  = 00101`, `25 = 11001`, `2  = 00010`, `8  = 01000`.

Trace `max_xor(x = 5)` where `5 = 00101`:

| Bit $b$ | $x_b$ | Desired `want` $= x_b \oplus 1$ | Alive Children of Current Node | Branch Taken | Resulting XOR Bit | Remaining Candidates |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| $4$ | $0$ | $1$ | `0` (5 nums), `1` (1 num: `25`) | `1` | $1$ ($+16$) | `{25}` |
| $3$ | $0$ | $1$ | `1` (`25`) | `1` | $1$ ($+8$) | `{25}` |
| $2$ | $1$ | $0$ | `0` (`25`) | `0` | $1$ ($+4$) | `{25}` |
| $1$ | $0$ | $1$ | `0` (`25`) | `0` (forced) | $0$ ($+0$) | `{25}` |
| $0$ | $1$ | $0$ | `1` (`25`) | `1` (forced) | $0$ ($+0$) | `{25}` |

Total answer: $16 + 8 + 4 = 28 = 5 \oplus 25$.

Now trace `count_less(x = 5, K = 10)` (`x = 00101`, `K = 01010`):
- $b = 4$: $k_4 = 0, x_4 = 0 \implies$ go to branch $0$ (`{2, 3, 5, 8, 10}`).
- $b = 3$: $k_3 = 1, x_3 = 0 \implies$ add entire branch $0$ (`{2, 3, 5}`, count $+3$!), then descend to branch $1$ (`{8, 10}`).
- $b = 2$: $k_2 = 0, x_2 = 1 \implies$ go to branch $1$. No child `1` under `01*` (`8=01000, 10=01010` both have bit 2 = 0). Break!
- Total elements with `5 ^ y < 10`: $3$ (`5^2=7, 5^3=6, 5^5=0`; indeed `5^8=13, 5^10=15, 5^25=28` are all $\ge 10$).

## 4. Implementation (Python 3 / PyPy3)

```python
import sys


class CharTrie:
    """Array-backed lowercase English Trie with prefix/end counts and deletion."""

    def __init__(self):
        self.nxt = [[-1] * 26]
        self.pass_cnt = [0]
        self.end_cnt = [0]

    def insert(self, word: str) -> None:
        u = 0
        self.pass_cnt[u] += 1
        for ch in word:
            c = ord(ch) - 97
            v = self.nxt[u][c]
            if v == -1:
                v = len(self.nxt)
                self.nxt[u][c] = v
                self.nxt.append([-1] * 26)
                self.pass_cnt.append(0)
                self.end_cnt.append(0)
            u = v
            self.pass_cnt[u] += 1
        self.end_cnt[u] += 1

    def remove(self, word: str) -> bool:
        """Remove one occurrence of word if present."""
        if self.count_equal(word) == 0:
            return False
        u = 0
        self.pass_cnt[u] -= 1
        for ch in word:
            u = self.nxt[u][ord(ch) - 97]
            self.pass_cnt[u] -= 1
        self.end_cnt[u] -= 1
        return True

    def count_equal(self, word: str) -> int:
        u = 0
        for ch in word:
            u = self.nxt[u][ord(ch) - 97]
            if u == -1 or self.pass_cnt[u] == 0:
                return 0
        return self.end_cnt[u]

    def count_prefix(self, prefix: str) -> int:
        u = 0
        for ch in prefix:
            u = self.nxt[u][ord(ch) - 97]
            if u == -1 or self.pass_cnt[u] == 0:
                return 0
        return self.pass_cnt[u]


class BinaryTrie:
    """Flat-array Binary Bitwise Trie supporting insert, delete, max XOR, and XOR < K."""

    def __init__(self, bits: int = 30):
        self.bits = bits
        self.ch0 = [-1]
        self.ch1 = [-1]
        self.cnt = [0]

    def add(self, x: int, delta: int = 1) -> None:
        """Insert (delta=+1) or delete (delta=-1, assuming x is present)."""
        u = 0
        self.cnt[u] += delta
        ch0, ch1, cnt = self.ch0, self.ch1, self.cnt
        for b in range(self.bits - 1, -1, -1):
            if (x >> b) & 1:
                v = ch1[u]
                if v == -1:
                    v = len(cnt)
                    ch1[u] = v
                    ch0.append(-1)
                    ch1.append(-1)
                    cnt.append(0)
            else:
                v = ch0[u]
                if v == -1:
                    v = len(cnt)
                    ch0[u] = v
                    ch0.append(-1)
                    ch1.append(-1)
                    cnt.append(0)
            u = v
            cnt[u] += delta

    def max_xor(self, x: int) -> int:
        if self.cnt[0] == 0:
            return 0
        u = 0
        ans = 0
        ch0, ch1, cnt = self.ch0, self.ch1, self.cnt
        for b in range(self.bits - 1, -1, -1):
            bit = (x >> b) & 1
            want = ch0[u] if bit else ch1[u]
            if want != -1 and cnt[want] > 0:
                ans |= 1 << b
                u = want
            else:
                u = ch1[u] if bit else ch0[u]
        return ans

    def count_xor_less(self, x: int, k: int) -> int:
        """Count stored elements y such that (x ^ y) < k."""
        if k <= 0 or self.cnt[0] == 0:
            return 0
        u = 0
        total = 0
        ch0, ch1, cnt = self.ch0, self.ch1, self.cnt
        for b in range(self.bits - 1, -1, -1):
            xb = (x >> b) & 1
            kb = (k >> b) & 1
            same = ch1[u] if xb else ch0[u]
            diff = ch0[u] if xb else ch1[u]
            if kb:
                if same != -1:
                    total += cnt[same]
                u = diff
            else:
                u = same
            if u == -1 or cnt[u] == 0:
                break
        return total


def max_subarray_xor(arr: list[int]) -> int:
    trie = BinaryTrie(bits=30)
    trie.add(0, 1)
    pref = 0
    best = 0
    for val in arr:
        pref ^= val
        best = max(best, trie.max_xor(pref))
        trie.add(pref, 1)
    return best


def main():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n, k = data[0], data[1]
    arr = data[2:2 + n]
    trie = BinaryTrie(bits=30)
    pairs_less = 0
    for val in arr:
        pairs_less += trie.count_xor_less(val, k)
        trie.add(val, 1)
    print(max_subarray_xor(arr), pairs_less)


if __name__ == "__main__":
    main()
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

- **Forgetting to insert `0` for maximum subarray XOR:** Without `P[0] = 0` in the Trie, subarrays starting at index `0` (whose XOR is simply `P[r + 1]`) will never be considered.
- **Checking only `child != -1` after deletions:** When elements are removed via reference counts, an allocated child node remains at index `v != -1` with `cnt[v] == 0`. Always test `v != -1 and cnt[v] > 0`.
- **Insufficient bit width $B$:** For values up to $10^9 < 2^{30}$, use `bits = 30` (bits `29..0`). For values up to $2^{30}$ or $10^{18}$, increase `bits` to `31` or `60`—and remember memory grows as $O(N \cdot B)$!
- **Pre-allocating `[-1] * 26` on large alphabets:** If alphabet size $\Sigma$ is large (e.g., Unicode or integer keys), replace the fixed 26-element list with a sparse `dict` per node.

## 6. Complexity Summary

| Structure / Operation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Character Trie insert / remove / query | $O(|S|)$ | $O(\Sigma \cdot \sum |S|)$ |
| Binary Trie insert / remove | $O(B)$ | $O(N \cdot B)$ nodes |
| Maximum XOR pair / subarray XOR | $O(N \cdot B)$ | $O(N \cdot B)$ |
| Count pairs with $(a_i \oplus a_j) < K$ | $O(N \cdot B)$ | $O(N \cdot B)$ |
