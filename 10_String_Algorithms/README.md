# Module 10: String Algorithms (Python)

String problems in competitive programming reduce complex substring, pattern, and structural queries to linear or near-linear time. Naive slicing (`s[l:r]`) or repeated `.find()` degrades to $O(N^2)$ or $O(NM)$ and times out as soon as string lengths reach $10^5$. This chapter covers the five core string and structural hashing tools used from Codeforces Div. 2 C through NOI.PH and IOI Gold.

## Chapter Roadmap

| Lesson | Core Idea | Primary Use Cases | Time Complexity |
| :--- | :--- | :--- | :--- |
| [Polynomial Rolling Hash](polynomial_rolling_hash.md) | Prefix polynomial hashes with double randomized bases | $O(1)$ substring equality, palindrome checks, $O(\log N)$ LCP and lexicographical compare | $O(N)$ build, $O(1)$ or $O(\log N)$ query |
| [KMP Prefix Function](kmp_prefix_function.md) | Longest proper border $\pi[i]$ for every prefix | Overlapping pattern search, minimal periods, prefix frequency counting, string DP automata | $O(N + M)$ matching, $O(\Sigma M)$ automaton |
| [Z-Algorithm](z_algorithm.md) | Rightmost Z-box `[L, R]` computing LCP with prefix $S[0 \dots]$ | Clean pattern matching, cyclic shift checks, distinct substring counting, border problems | $O(N)$ |
| [Trie and Binary Trie](trie_prefix_tree.md) | Prefix tree over characters or fixed-width bits | Dictionary prefix queries, maximum XOR pair/subarray, counting pairs with XOR $< K$ | $O(\sum |S|)$ or $O(N \log V)$ |
| [Set and Tree Hashing](set_and_tree_hashing.md) | Randomized Zobrist XOR, additive multiset sums, and AHU/tree hashes | Subarray parity/multiset equality, rooted and unrooted tree isomorphism | $O(N)$ or $O(N \log N)$ |

## Choosing the Right Tool

Use this decision matrix during a contest to pick the cleanest tool first:

- **Exact single-pattern matching or period/border structure:** Use **KMP** or **Z-Algorithm**. Prefer **KMP** when you need to stream text character-by-character, build a transition automaton for DP, or aggregate counts along the border tree. Prefer **Z-Algorithm** when you directly need the longest common prefix between $S$ and $S[i \dots]$ at every position $i$.
- **Arbitrary substring equality, reverse/palindrome queries, or substring ordering:** Use **Double Randomized Rolling Hash**. It gives $O(1)$ substring equality and $O(\log N)$ LCP/lexicographical comparison without implementing Suffix Arrays.
- **Multiple dictionary strings or bitwise XOR optimization:** Use a **Character Trie** for prefix/dictionary queries and a **Binary Bitwise Trie** for max-XOR, min-XOR, or counting pairs with XOR below a threshold $K$.
- **Order-independent equality (sets, multisets, or tree shapes):** Rolling hashes depend on element order. Switch to **Zobrist XOR hashing** (sets / parity), **additive `splitmix64` hashing** (multisets), or **centroid-rooted tree hashing** (isomorphism).

## Core Invariants to Remember

1. **Never trust a single fixed-base hash on Codeforces.** By the birthday paradox, hashing $10^5$ substrings modulo $10^9 + 7$ collides with probability close to $1$, and fixed parameters are vulnerable to deterministic anti-hash tests. Always combine two moduli with runtime-randomized bases.
2. **Every linear string algorithm pays for work with a monotone potential.** In KMP, $\pi[i]$ rises by at most $1$ per step, bounding total fallbacks by $N$. In the Z-algorithm, the rightmost Z-box endpoint $R$ never moves left, bounding character comparisons by $2N$.
3. **Avoid quadratic string operations in Python.** Never build strings with `s += ch` inside a tight loop; collect into a `list` and call `"".join(parts)`. Never slice `s[l:r]` inside a loop to compare substrings—each slice copies $O(r - l)$ bytes.
4. **Avoid heavy Python objects inside Tries.** Creating a custom `class Node` per character allocates millions of dicts and hits MLE/TLE on $10^6$ characters. Use flat parallel lists (`nxt = [[-1]*26]`, `cnt = [0]`) or array-indexed binary tries (`ch0`, `ch1`).
5. **Distinguish sets from multisets in structural hashing.** XOR cancels duplicates ($x \oplus x = 0$), which is ideal for sets and even-frequency checks, whereas modular addition preserves exact multiplicities.

## Contest Checklist

- Did you map `'a'` to `1` (not `0`) in polynomial hashing so `"a"` and `"aa"` have distinct hashes?
- Did you check for empty pattern or empty range edge cases before indexing `s[0]` or `pi[k - 1]`?
- In KMP/Z concatenation `P + '#' + T`, is `'#'` guaranteed not to appear in `P` or `T`?
- When using Python `dict` or `set` with integer hashes, did you pack double hashes into one integer `(h1 << 31) | h2` instead of tuples `(h1, h2)` to cut memory and hashing overhead?
- For unrooted tree isomorphism, did you test **both** centroids when $N$ is even and the tree has two centroids?
