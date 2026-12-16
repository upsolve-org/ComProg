# Module 10: String Algorithms (C++20)

String algorithms in C++20 run at memory-bandwidth speed when written with contiguous arrays and linear invariants. The main performance traps are hidden quadratics—such as `s = s + c` inside a loop, repeated `std::string::find`, or heap-allocating `new Node()` per Trie character. This module covers all five Gold-tier string and structural hashing tools in clean, idiomatic C++20.

## Chapter Roadmap

| Lesson | Core Idea | Primary Use Cases | Time Complexity |
| :--- | :--- | :--- | :--- |
| [Polynomial Rolling Hash](polynomial_rolling_hash.md) | Double randomized-base prefix hashes (`uint64_t` packed) | $O(1)$ substring equality, palindrome checks, $O(\log N)$ LCP and lexicographical compare | $O(N)$ build, $O(1)$ or $O(\log N)$ query |
| [KMP Prefix Function](kmp_prefix_function.md) | Longest proper border $\pi[i]$ for every prefix | Overlapping pattern search, minimal periods, prefix frequency counting, $O(26 M)$ DP automata | $O(N + M)$ matching, $O(\Sigma M)$ automaton |
| [Z-Algorithm](z_algorithm.md) | Rightmost Z-box `[L, R]` computing LCP with $S[0 \dots]$ | Pattern matching, cyclic shift matching, distinct substrings, direct prefix-suffix LCP | $O(N)$ |
| [Trie and Binary Trie](trie_prefix_tree.md) | Flat `vector<array<int, 26>>` and `vector<array<int, 2>>` tries | Dictionary prefix counts, deletion via refcounts, max XOR pair/subarray, count XOR $< K$ | $O(\sum |S|)$ or $O(N \log V)$ |
| [Set and Tree Hashing](set_and_tree_hashing.md) | Zobrist XOR, additive `splitmix64` multiset sums, centroid tree hashing | Subarray parity/anagram checks, rooted AHU/random hashes, unrooted tree isomorphism | $O(N)$ or $O(N \log N)$ |

## Choosing the Right Tool

- **Exact single-pattern matching, borders, or DP transitions:** Use **KMP** when you need streaming matches, minimal periods, prefix counts, or an $O(26 M)$ state transition automaton. Use the **Z-Algorithm** when you directly want the LCP between $S$ and $S[i \dots]$ at every index $i$.
- **Arbitrary substring equality, palindromes, or lexicographical substring comparison:** Use **Double Random-Base Rolling Hash**. With packed 64-bit `(h1 << 32) | h2` keys, equality is one integer comparison and LCP takes $O(\log N)$ binary search.
- **Prefix dictionaries or bitwise XOR queries:** Use an array-backed **Character Trie** (`vector<array<int, 26>>`) or **Binary Bitwise Trie** (`vector<array<int, 2>>`). Never allocate Trie nodes with `new` or `unique_ptr`.
- **Unordered sets, multisets, or tree shapes:** Rolling hashes are order-sensitive. Switch to **Zobrist XOR** for sets/parity, **additive `uint64_t` `splitmix64` weights** for multisets, and **centroid-rooted tree hashing** for unrooted tree isomorphism.

## C++20 Engineering Invariants

1. **Avoid hidden $O(N^2)$ string building:** Always use `s.push_back(c)` or `s += c` (which amortizes to $O(1)$) instead of `s = s + c` (which copies the entire string on every step). Call `s.reserve(n)` when the final size is known.
2. **Defend against Codeforces anti-hash hacks:** Never use a single fixed-base hash modulo $10^9 + 7$, and never rely on natural `uint64_t` wraparound mod $2^{64}$ (broken by Thue-Morse for every odd base). Always seed `mt19937_64` from `chrono::steady_clock::now().time_since_epoch().count()`.
3. **Beware `std::unordered_map` blowup:** Standard libstdc++ `unordered_map<uint64_t, ...>` uses an identity hash on integers and is trivially hacked to $O(N^2)$ on Codeforces. Either use `std::map` / sorted `std::vector`, or attach a custom `splitmix64` hash functor.
4. **Unsigned modular subtraction:** When computing `(h[r] - h[l] * p[len]) % MOD` with `long long`, add `MOD` before taking `% MOD` (or compute `(h[r] + MOD - h[l] * p[len] % MOD) % MOD`) because C++ `%` keeps the sign of negative dividends.
5. **Pre-reserve flat Trie vectors:** Calling `nxt.reserve(max_nodes)` prevents repeated reallocations and keeps Trie traversal inside L2/L3 cache.

## Contest Checklist

- Did you check `m == 0` before indexing `pattern[0]` or `pi[m - 1]`?
- In KMP, did you reset `j = pi[j - 1]` (not `0`) after a full match so overlapping occurrences are counted?
- In Rolling Hash, did you map characters to positive values (`c - 'a' + 1` or `unsigned char(c)`) so `'a'` is never `0`?
- In Binary Trie with deletions, did you check `v != -1 && cnt[v] > 0` rather than only `v != -1`?
- For unrooted tree isomorphism, did you test against **both** centroids when the tree has two centroids?
