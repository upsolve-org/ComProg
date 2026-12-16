# C++ Module 12: Reference Library and Contest Field Manual

This module is your plain NOI.PH C++20 contest field manual: map input constraints directly to target complexities, select the right data structure or graph/DP paradigm in seconds, triage verdicts cleanly, and audit memory and undefined behavior before submitting. Skim it alongside the 11 pocket cards below before a contest; see [[12_Reference_and_Catalog/codeforces_catalog_full.md|Complete Codeforces Catalog (388+ Blogs)]] and [[12_Reference_and_Catalog/noi_training_map.md|NOI.PH Training Map]] for external reading.

## Master Constraint-to-Algorithm Matrix (C++20 `-O2`)

Under `-O2`, a typical judging CPU executes roughly $10^8$ to $3 \times 10^8$ simple integer operations per second (up to $5 \times 10^8$ for flat cache-local scans without `%` or `/`, and closer to $3 \times 10^7$ for pointer-chasing trees like `std::set` or `std::map`).

| Max $N$ | Target Complexity | Worst-Case Ops | Plain C++20 Algorithms and STL Primitives | Course Reference |
|---|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | `next_permutation`, pruned backtracking | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]] |
| $N \le 20$ | $O(N \cdot 2^N)$ | $\le 2.1 \times 10^7$ | Bitmask DP, SOS DP, subset convolution | [[06_Dynamic_Programming/bitmask_dp.md\|Bitmask DP]] |
| $N \le 24$ | $O(2^N)$ | $\le 1.7 \times 10^7$ | Flat bitmask loop, pruned branch-and-bound | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]] |
| $N \le 42$ | $O(N \cdot 2^{N/2})$ | $\le 8.8 \times 10^7$ | Meet-in-the-middle + `ranges::sort` + `lower_bound` | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]], [[02_Binary_and_Ternary_Search/binary_search_templates.md\|Binary Search]] |
| $N \le 150$ | $O(N^4)$ | $\le 5 \times 10^8$ | Tight 4D DP, small Dinic flow networks | [[06_Dynamic_Programming/interval_and_range_dp.md\|Interval DP]], [[07_Graph_Algorithms/max_flow_and_matching.md\|Max Flow]] |
| $N \le 500$ | $O(N^3)$ | $\le 1.25 \times 10^8$ | Floyd-Warshall, interval DP, dense matrix DP | [[07_Graph_Algorithms/shortest_path_bellman_floyd.md\|Bellman-Ford & Floyd]], [[06_Dynamic_Programming/interval_and_range_dp.md\|Interval DP]] |
| $N \le 5000$ | $O(N^2)$ | $\le 2.5 \times 10^7$ | Quadratic DP, all-pairs checks, 2D prefix grids | [[06_Dynamic_Programming/01_knapsack_and_subsets.md\|Knapsack DP]], [[06_Dynamic_Programming/lis_and_lcs.md\|LIS & LCS]] |
| $N \le 10^5$ | $O(N \sqrt{N})$ or $O(N^2 / 64)$ | $\le 3.2 \times 10^7$ | Mo's algorithm, sqrt decomposition, `std::bitset<N>` | [[11_Advanced_and_Niche_Techniques/mo_algorithm_and_sqrt_decomp.md\|Mo & Sqrt Decomp]], [[09_Mathematics_and_Number_Theory/bitwise_operations.md\|Bitwise Ops]] |
| $N \le 5 \times 10^5$ | $O(N \log N)$ | $\le 9.5 \times 10^6$ | `ranges::sort`, Fenwick, segment tree, Dijkstra, HLD, PBDS | [[04_Sorting_and_Greedy/sorting_and_custom_keys.md\|Sorting]], [[05_Data_Structures/segment_tree.md\|Segment Tree]], [[07_Graph_Algorithms/shortest_path_dijkstra.md\|Dijkstra]] |
| $N \le 5 \times 10^6$ | $O(N)$ | $\le 5 \times 10^6$ | Prefix/diff arrays, two pointers, monotonic deque, KMP/Z, BFS | [[01_Foundations_and_Complexity/prefix_sums_and_diff_arrays.md\|Prefix Sums]], [[03_Two_Pointers_and_Sliding_Window/two_pointers_templates.md\|Two Pointers]], [[10_String_Algorithms/kmp_prefix_function.md\|KMP]] |
| $N \le 2 \times 10^7$ | $O(N)$ (flat buffer) | $\le 2 \times 10^7$ | Linear sieve, `vector<uint8_t>` / `bitset` passes | [[09_Mathematics_and_Number_Theory/primes_and_sieve.md\|Primes & Sieve]] |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Trial division, divisor enumeration, hyperbola block sums | [[09_Mathematics_and_Number_Theory/divisor_block_sums.md\|Divisor Block Sums]] |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, binary exp, matrix exp, digit DP | [[02_Binary_and_Ternary_Search/binary_search_templates.md\|Binary Search]], [[06_Dynamic_Programming/matrix_exponentiation.md\|Matrix Exp]], [[06_Dynamic_Programming/digit_dp.md\|Digit DP]] |

**Multi-testcase invariant:** Whenever $\sum N \le 2 \times 10^5$ across $T \le 10^5$ test cases, allocate fresh `vector`s sized to the current `n` (never `memset` a global `MAXN` array per test case), keeping total runtime $O(\sum N)$.

## Problem-Type Decision Tree

Match the problem's query and transition signature to the sharpest C++20 structure:

- **Array Range Queries**
  - Static array, invertible op (sum, XOR) -> 1D/2D prefix sums in $O(1)$: [[01_Foundations_and_Complexity/prefix_sums_and_diff_arrays.md|Prefix Sums and Diff Arrays]].
  - Static array, idempotent op (min, max, gcd) -> Sparse table using `bit_width` in $O(1)$: [[05_Data_Structures/sparse_table.md|Sparse Table]].
  - Point updates + prefix/range sum -> Fenwick tree (smallest code, lowest constant): [[05_Data_Structures/fenwick_tree.md|Fenwick Tree]].
  - Point updates + arbitrary associative combine -> Iterative or recursive segment tree: [[05_Data_Structures/segment_tree.md|Segment Tree]].
  - Range updates + range queries -> Lazy propagation segment tree: [[05_Data_Structures/lazy_segment_tree.md|Lazy Segment Tree]].
  - Historical versions or subarray $k$-th smallest -> Persistent segment tree: [[05_Data_Structures/persistent_segment_tree.md|Persistent Segment Tree]].
  - Dynamic rank / $k$-th element -> PBDS `tree` (`order_of_key`, `find_by_order`) or implicit treap: [[05_Data_Structures/ordered_set_pbds.md|Ordered Set (PBDS)]], [[05_Data_Structures/treap.md|Treap]].
  - Offline static range queries (distinct counts, frequency stats) -> Mo's algorithm with Hilbert/block sort: [[11_Advanced_and_Niche_Techniques/mo_algorithm_and_sqrt_decomp.md|Mo's Algorithm and Sqrt Decomp]].
  - Sliding-window extrema or nearest smaller element -> `deque` / `vector` monotonic stack: [[05_Data_Structures/monotonic_stack_and_queue.md|Monotonic Stack and Queue]], [[03_Two_Pointers_and_Sliding_Window/sliding_window_templates.md|Sliding Window]].

- **Shortest Paths and Graph Connectivity**
  - Unweighted -> `queue` BFS; weights in $\{0, 1\}$ -> `deque` 0-1 BFS: [[07_Graph_Algorithms/graph_traversal_bfs_dfs.md|BFS and DFS]].
  - Non-negative weights -> Dijkstra with min-heap `priority_queue<pair<long long, int>, vector<...>, greater<>>`: [[07_Graph_Algorithms/shortest_path_dijkstra.md|Dijkstra]].
  - Negative edges or negative cycles -> Bellman-Ford; all-pairs ($V \le 500$) -> Floyd-Warshall: [[07_Graph_Algorithms/shortest_path_bellman_floyd.md|Bellman-Ford and Floyd-Warshall]].
  - DAG ordering or DP -> Kahn's topological sort: [[07_Graph_Algorithms/topological_sort.md|Topological Sort]].
  - Dynamic components / MST -> DSU + Kruskal; offline edge deletions -> segment tree over time + rollback DSU: [[05_Data_Structures/dsu_disjoint_set_union.md|DSU]], [[07_Graph_Algorithms/minimum_spanning_tree.md|MST]], [[07_Graph_Algorithms/offline_dynamic_connectivity.md|Offline Dynamic Connectivity]].
  - Bridges, cut vertices, directed condensation -> Tarjan lowlink / Kosaraju SCC: [[07_Graph_Algorithms/bridges_and_articulation_points.md|Bridges and Articulation Points]], [[07_Graph_Algorithms/strongly_connected_components.md|Strongly Connected Components]].
  - Use every edge once -> Hierholzer's Euler tour; max flow / bipartite matching -> Dinic: [[07_Graph_Algorithms/euler_paths.md|Euler Paths]], [[07_Graph_Algorithms/max_flow_and_matching.md|Max Flow and Matching]].

- **Tree Queries and Decompositions**
  - Subtree queries/updates -> Euler tour (`tin[u]..tout[u]`) + Fenwick/segment tree: [[08_Trees_and_LCA/tree_basics_and_euler_tour.md|Tree Basics and Euler Tour]].
  - LCA, $k$-th ancestor, tree distances -> Binary lifting (`up[k][u]`): [[08_Trees_and_LCA/binary_lifting_lca.md|Binary Lifting LCA]].
  - Dynamic path updates and queries -> Heavy-Light Decomposition: [[08_Trees_and_LCA/heavy_light_decomposition.md|Heavy-Light Decomposition]].
  - All-pairs path counting / distance queries -> Centroid decomposition: [[08_Trees_and_LCA/centroid_decomposition.md|Centroid Decomposition]].
  - Subtree/rerooting optimization -> Tree DP: [[06_Dynamic_Programming/tree_dp.md|Tree DP]].

- **Dynamic Programming Optimization Signals**
  - Standard DP states -> [[06_Dynamic_Programming/01_knapsack_and_subsets.md|Knapsack]], [[06_Dynamic_Programming/grid_and_paths_dp.md|Grid DP]], [[06_Dynamic_Programming/lis_and_lcs.md|LIS and LCS]], [[06_Dynamic_Programming/interval_and_range_dp.md|Interval DP]], [[06_Dynamic_Programming/digit_dp.md|Digit DP]].
  - Linear recurrence with $N \le 10^{18}$ -> Matrix exponentiation in $O(K^3 \log N)$: [[06_Dynamic_Programming/matrix_exponentiation.md|Matrix Exponentiation]].
  - Linear cost $\min_j (dp[j] + m_j x_i)$ -> Convex Hull Trick / Li Chao tree; monotone opt -> Divide-and-Conquer DP; bounded window -> Monotone queue DP: [[06_Dynamic_Programming/dp_optimizations.md|DP Optimizations]].
  - Unimodal objective -> Ternary search on continuous or integer domain: [[02_Binary_and_Ternary_Search/ternary_search.md|Ternary Search]].

- **Strings, Hashing, Games, and Mathematics**
  - Exact substring search / borders -> KMP or Z-algorithm: [[10_String_Algorithms/kmp_prefix_function.md|KMP]], [[10_String_Algorithms/z_algorithm.md|Z-Algorithm]].
  - Fast substring comparison / set & tree equality -> Double rolling hash, `SplitMix64` XOR/sum hashing: [[10_String_Algorithms/polynomial_rolling_hash.md|Rolling Hash]], [[10_String_Algorithms/set_and_tree_hashing.md|Set and Tree Hashing]].
  - Prefix dictionary or max XOR pair -> Flat-vector Trie: [[10_String_Algorithms/trie_prefix_tree.md|Trie]].
  - Combinatorial games & constructions -> [[11_Advanced_and_Niche_Techniques/game_theory_nim.md|Nim]], [[11_Advanced_and_Niche_Techniques/sprague_grundy.md|Sprague-Grundy]], [[11_Advanced_and_Niche_Techniques/constructive_algorithms.md|Constructive Algorithms]], [[04_Sorting_and_Greedy/greedy_templates.md|Greedy]].
  - Number theory, combinatorics, geometry, randomness -> [[09_Mathematics_and_Number_Theory/gcd_extended_euclidean.md|GCD & Extended Euclid]], [[09_Mathematics_and_Number_Theory/primes_and_sieve.md|Primes & Sieve]], [[09_Mathematics_and_Number_Theory/modular_arithmetic_and_combinatorics.md|Modular & Combinatorics]], [[09_Mathematics_and_Number_Theory/chinese_remainder_and_lucas.md|CRT & Lucas]], [[09_Mathematics_and_Number_Theory/divisor_block_sums.md|Divisor Block Sums]], [[09_Mathematics_and_Number_Theory/geometry_basics.md|Geometry]], [[09_Mathematics_and_Number_Theory/floating_point_and_randomness.md|Floating Point & Randomness]].

## Pre-Submission 60-Second Checklist

Verify every item before submitting (detailed workflow in [[00_General_Advice_and_Practice/contest_strategy_and_debugging.md|Contest Strategy and Debugging]]):

1. **Integer width:** Every sum, product, difference, and `accumulate(..., 0LL)` uses `long long` (and `(__int128)` for products modulo $M > 2 \times 10^9$).
2. **Zero UB:** No signed overflow, no shift by $\ge 64$ or negative count, no out-of-bounds `v[i]` / `s[i]`, no dereferencing `end()` or calling `.front()`/`.back()`/`.top()` on an empty container.
3. **Strict weak ordering:** Every custom sort comparator returns strictly `a < b` (never `<=`), and ties are broken deterministically.
4. **Multi-test isolation:** All containers are declared inside `solve()` or resized to exact `n` per test case; arrays needing `r + 1` indexing are sized `n + 2`.
5. **Anti-hash and I/O:** Every `unordered_map`/`unordered_set` uses `SplitMix64` (see [[12_Reference_and_Catalog/session_card_fast_hash.md|Anti-Hash Hash Set]]), and output uses `'\n'` (never `endl`) unless interactive.
6. **Sanitizer clean:** Compile and run samples + stress tests locally with ASan/UBSan before the final `-O2` build:

```sh
g++ -std=gnu++20 -O2 -Wall -Wextra main.cpp -o main
g++ -std=gnu++20 -O1 -g -fsanitize=address,undefined main.cpp -o main_san
g++ -std=gnu++20 -O2 -D_GLIBCXX_DEBUG main.cpp -o main_debug
```

## Verdict Triage Table (C++20)

| Verdict | Most Likely C++20 Causes | Immediate Diagnostic and Fix |
|---|---|---|
| **WA** | 32-bit `int` overflow (`1LL * a * b` missing); uninitialized local variable; comparator using `<=`; wrong sentinel (`1e9` when answers exceed $10^{12}$); stale global array across test cases; `std::lower_bound` misuse. | Rebuild with `-fsanitize=address,undefined` and `-Wall -Wextra`; audit every `int` vs `long long`; stress-test against $O(N^3)$ brute force on $N \le 8$. |
| **TLE** | Wrong asymptotic complexity; `endl` flushing inside loop; default `unordered_map` hash collision attack; `std::lower_bound(s.begin(), s.end(), x)` on `std::set` ($O(N)$ instead of `s.lower_bound(x)` $O(\log N)$); passing `vector` by value instead of `const auto&`; `memset` of `MAXN` per test case. | Check I/O card; replace `unordered_map` with `SplitMix64` or sorted `vector`; check pass-by-reference; profile worst-case $N$ locally with `chrono::steady_clock`. |
| **MLE** | Huge 2D `vector` (`10000 x 10000` `long long` = 800 MB); `vector<vector<int>>` with $10^6$ tiny rows (24 B header each); `std::set`/`std::map` node overhead (~48 B/node); persistent segtree nodes allocated as `long long` instead of `int`. | Compute exact `sizeof` budget; flatten 2D tables; roll DP to 2 rows; replace `set` with sorted `vector`; use `int` / `int32_t` indices when values fit. |
| **RE** | Out-of-bounds `v[i]` or `a[-1]`; stack overflow on $N = 2 \times 10^5$ recursive DFS (8 MB stack); dereferencing `end()` or `.top()` on empty container; division/modulo by zero; `INT_MIN / -1`. | Run `main_san` and `main_debug` on small + max-depth line-tree input; convert deep recursion to explicit stack; guard empty containers and divisors. |
| **IDL** | Interactive query missing `cout << flush`; reading past judge EOF; continuing to query after judge returns `-1`. | Flush every query line with `cout << flush`; check for `-1` and `return 0;` immediately. |

## Memory Budget and Constant-Factor Cheat Sheet

A **256 MB** ($\approx 2.68 \times 10^8$ bytes) limit holds roughly $6.4 \times 10^7$ `int`s or $3.2 \times 10^7$ `long long`s (leave ~20–30 MB headroom for runtime and stack). See [[00_General_Advice_and_Practice/cpp_cp_guide.md|C++ CP Guide]] and [[01_Foundations_and_Complexity/fast_io_and_templates.md|Fast I/O and Templates]].

| C++20 Type / Container | Exact `sizeof` / Per-Element Cost | Safe Count inside 256 MB | Contest Note |
|---|---|---|---|
| `uint8_t` / `char` | 1 byte | $\le 2 \times 10^8$ | Prefer `vector<uint8_t>` over `vector<bool>` for speed |
| `int` / `uint32_t` | 4 bytes | $\le 5.5 \times 10^7$ | Max signed value $2{,}147{,}483{,}647 \approx 2.14 \times 10^9$ |
| `long long` / `double` | 8 bytes | $\le 2.8 \times 10^7$ | Max signed value $\approx 9.22 \times 10^{18}$ |
| `pair<int, int>` | 8 bytes | $\le 2.8 \times 10^7$ | Contiguous in `vector<pair<int, int>>` |
| `vector<T>` header | 24 bytes (empty) | avoid $> 3 \times 10^6$ inner vectors | Use CSR / flat `head[]` + `next[]` if $V > 2 \times 10^6$ |
| `set<T>` / `map<K, V>` | ~48 bytes + payload per node | $\le 3 \times 10^6$ nodes | Red-black tree pointers hurt cache locality (~5–10x slower than sorted `vector`) |
| `bitset<N>` | $N / 8$ bytes | $N \le 10^9$ bits ($\approx 125$ MB) | 64-bit word ops give ~64x speedup on boolean DP/graphs |

**Constant-factor rules that cut C++20 runtime in half:**
- **Prefer flat contiguous memory:** `vector` (with `.reserve(n)` when pushing) beats `set`, `map`, `list`, and `unordered_map` by 4x–10x due to L1/L2 cache prefetching.
- **Avoid integer `%` and `/` in inner loops:** On x86-64, 64-bit division takes ~20–40 cycles versus 1 cycle for `+`, `-`, `&`, `>>`. Replace `a = (a + b) % MOD` with `a += b; if (a >= MOD) a -= MOD;`.
- **Keep `<bit>` and `<ranges>` cold:** `popcount`, `countr_zero`, `bit_width`, `bit_ceil`, `ranges::sort`, `ranges::lower_bound`, and `std::gcd` compile directly to single CPU instructions (`POPCNT`, `TZCNT`, `LZCNT`).

## Session Pocket Cards (Pre-Contest 15-Minute Review)

Each card distills one critical C++20 contest skill into a 1-page lookup table, copy-ready snippet, and Bug vs. Fix guide:

- **Core I/O, Output, and Numbers:** [[12_Reference_and_Catalog/session_card_io.md|Input Parsing]], [[12_Reference_and_Catalog/session_card_output.md|Output Formatting]], [[12_Reference_and_Catalog/session_card_numbers.md|Numbers and Overflow]]
- **STL and Data Structures:** [[12_Reference_and_Catalog/session_card_containers.md|Containers]], [[12_Reference_and_Catalog/session_card_algorithms.md|Algorithms]], [[12_Reference_and_Catalog/session_card_fast_hash.md|Anti-Hash Hash Set]], [[12_Reference_and_Catalog/session_card_recursion.md|Recursion and Explicit Stacks]]
- **Testing and Debugging:** [[12_Reference_and_Catalog/session_card_debugging.md|Debugging under Time Pressure]], [[12_Reference_and_Catalog/session_card_wa_causes.md|Common WA Causes]], [[12_Reference_and_Catalog/session_card_stress.md|Local Stress Testing]], [[12_Reference_and_Catalog/session_card_test_cases.md|Edge-Case Test Harness]]

## Included Source Files

- `codeforces_catalog_full.md` — Full archived index of 388+ Codeforces Catalog blog posts.
- `session_card_*.md` — Eleven one-page C++20 contest pocket cards.
