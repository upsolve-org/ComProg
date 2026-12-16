# Module 12: Reference Library and Contest Field Manual

This module is your Python 3 and PyPy 3 contest field manual: read constraints straight into target complexities, pick the right algorithm from the decision tree, triage judge verdicts in seconds, and budget memory before writing a line of code. For deep dives beyond the course notes, see [[12_Reference_and_Catalog/codeforces_catalog_full.md|Complete Codeforces Catalog (388+ Blogs)]] and [[12_Reference_and_Catalog/noi_training_map.md|NOI.PH Training Map]].

## Master Constraint-to-Algorithm Matrix (Python 3 / PyPy 3)

Under a standard 1.0 to 2.0 second time limit, **PyPy 3** executes roughly $3 \times 10^7$ to $10^8$ simple integer-loop operations per second, while **CPython 3** executes roughly $5 \times 10^6$ to $10^7$ pure-Python loop operations per second (and much more when work stays inside C built-ins like `sort`, `bisect`, `sum`, `math.gcd`, or `int` bitwise shifts).

| Max $N$ | Target Complexity | Worst-Case Ops | Python 3 / PyPy 3 Algorithms and Idioms | Course Reference |
|---|---|---|---|---|
| $N \le 10$ | $O(N!)$ or $O(N \cdot N!)$ | $\le 3.6 \times 10^6$ | `itertools.permutations`, pruned backtracking | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]] |
| $N \le 18$ | $O(N \cdot 2^N)$ | $\le 4.7 \times 10^6$ | Bitmask DP, Traveling Salesman, SOS subsets | [[06_Dynamic_Programming/bitmask_dp.md\|Bitmask DP]] |
| $N \le 22$ | $O(2^N)$ | $\le 4.2 \times 10^6$ | Bitmask enumeration, pruned branch-and-bound | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]] |
| $N \le 40$ | $O(N \cdot 2^{N/2})$ | $\le 4.2 \times 10^7$ | Meet-in-the-middle + `bisect_left` on sorted halves | [[01_Foundations_and_Complexity/complete_search_and_backtracking.md\|Complete Search]], [[02_Binary_and_Ternary_Search/binary_search_templates.md\|Binary Search]] |
| $N \le 100$ | $O(N^4)$ | $\le 10^8$ | 4D state DP, small flow networks, dense checks | [[06_Dynamic_Programming/interval_and_range_dp.md\|Interval DP]], [[07_Graph_Algorithms/max_flow_and_matching.md\|Max Flow]] |
| $N \le 400$ | $O(N^3)$ | $\le 6.4 \times 10^7$ | Floyd-Warshall, interval DP, Dinic on small graphs | [[07_Graph_Algorithms/shortest_path_bellman_floyd.md\|Bellman-Ford & Floyd]], [[06_Dynamic_Programming/interval_and_range_dp.md\|Interval DP]] |
| $N \le 2500$ | $O(N^2)$ | $\le 6.2 \times 10^6$ | Quadratic DP (LCS, knapsack), all-pairs checks, 2D grids | [[06_Dynamic_Programming/01_knapsack_and_subsets.md\|Knapsack DP]], [[06_Dynamic_Programming/lis_and_lcs.md\|LIS & LCS]] |
| $N \le 5 \times 10^4$ | $O(N \sqrt{N})$ | $\le 1.1 \times 10^7$ | Mo's algorithm, block decomposition, light/heavy split | [[11_Advanced_and_Niche_Techniques/mo_algorithm_and_sqrt_decomp.md\|Mo & Sqrt Decomp]] |
| $N \le 2 \times 10^5$ | $O(N \log N)$ | $\le 3.6 \times 10^6$ | Sorting, greedy, Fenwick, iterative segment tree, Dijkstra, HLD | [[04_Sorting_and_Greedy/sorting_and_custom_keys.md\|Sorting]], [[05_Data_Structures/segment_tree.md\|Segment Tree]], [[07_Graph_Algorithms/shortest_path_dijkstra.md\|Dijkstra]] |
| $N \le 10^6$ | $O(N)$ | $\le 10^6$ | Prefix/diff arrays, two pointers, monotonic deque, KMP/Z, BFS | [[01_Foundations_and_Complexity/prefix_sums_and_diff_arrays.md\|Prefix Sums]], [[03_Two_Pointers_and_Sliding_Window/two_pointers_templates.md\|Two Pointers]], [[10_String_Algorithms/kmp_prefix_function.md\|KMP]] |
| $N \le 10^7$ | $O(N)$ (flat array) | $\le 10^7$ | `bytearray` sieve, linear SPF, single-pass scan (PyPy 3) | [[09_Mathematics_and_Number_Theory/primes_and_sieve.md\|Primes & Sieve]] |
| $N \le 10^{12}$ | $O(\sqrt{N})$ | $\le 10^6$ | Trial division, divisor enumeration, divisor block sums | [[09_Mathematics_and_Number_Theory/divisor_block_sums.md\|Divisor Block Sums]] |
| $N \le 10^{18}$ | $O(\log N)$ or $O(1)$ | $\le 60$ | Binary search on answer, `pow(a, b, mod)`, matrix exp, digit DP | [[02_Binary_and_Ternary_Search/binary_search_templates.md\|Binary Search]], [[06_Dynamic_Programming/matrix_exponentiation.md\|Matrix Exp]], [[06_Dynamic_Programming/digit_dp.md\|Digit DP]] |

**Multi-testcase invariant:** When a problem states $T \le 10^5$ and $\sum N \le 2 \times 10^5$, your per-case work must depend only on that case's $N$ (never allocate a global `MAX_N` list per test case), keeping total work $O(\sum N)$.

## Problem-Type Decision Tree

Use the structure of the queries and transitions to jump straight to the right family of techniques:

- **Array Range Queries**
  - Static array, invertible op (sum, XOR) -> 1D/2D prefix sums in $O(1)$ per query: [[01_Foundations_and_Complexity/prefix_sums_and_diff_arrays.md|Prefix Sums and Diff Arrays]].
  - Static array, idempotent op (min, max, gcd) -> Sparse table in $O(1)$ per query: [[05_Data_Structures/sparse_table.md|Sparse Table]].
  - Point updates + prefix/range sum -> Fenwick tree (lowest constant factor in Python): [[05_Data_Structures/fenwick_tree.md|Fenwick Tree]].
  - Point updates + general associative merge -> Bottom-up iterative segment tree: [[05_Data_Structures/segment_tree.md|Segment Tree]].
  - Range updates + range queries -> Lazy segment tree (iterative or flat-array): [[05_Data_Structures/lazy_segment_tree.md|Lazy Segment Tree]].
  - Historical versions or $k$-th smallest in subarray -> Persistent segment tree: [[05_Data_Structures/persistent_segment_tree.md|Persistent Segment Tree]].
  - Dynamic order statistics ($k$-th element, rank) -> Coordinate-compressed Fenwick or sorted buckets / treap: [[05_Data_Structures/ordered_set_python.md|Ordered Set in Python]], [[05_Data_Structures/treap.md|Treap]].
  - Offline static queries without easy merge (distinct count, frequency powers) -> Mo's algorithm: [[11_Advanced_and_Niche_Techniques/mo_algorithm_and_sqrt_decomp.md|Mo's Algorithm and Sqrt Decomp]].
  - Sliding-window min/max or next greater element -> Monotonic stack/deque in $O(N)$: [[05_Data_Structures/monotonic_stack_and_queue.md|Monotonic Stack and Queue]], [[03_Two_Pointers_and_Sliding_Window/sliding_window_templates.md|Sliding Window]].

- **Shortest Paths and Graph Connectivity**
  - Unweighted graph -> BFS; weights in $\{0, 1\}$ -> 0-1 BFS with `collections.deque`: [[07_Graph_Algorithms/graph_traversal_bfs_dfs.md|BFS and DFS]].
  - Non-negative weights -> Dijkstra with `heapq` (store packed `dist * n + u` ints on PyPy 3): [[07_Graph_Algorithms/shortest_path_dijkstra.md|Dijkstra]].
  - Negative edges or negative-cycle detection -> Bellman-Ford; all-pairs with $V \le 400$ -> Floyd-Warshall: [[07_Graph_Algorithms/shortest_path_bellman_floyd.md|Bellman-Ford and Floyd-Warshall]].
  - Dependencies / DAG longest path / ordering -> Kahn's topological sort: [[07_Graph_Algorithms/topological_sort.md|Topological Sort]].
  - Dynamic undirected connectivity or MST -> DSU + Kruskal (offline edge deletions -> divide-and-conquer rollback DSU): [[05_Data_Structures/dsu_disjoint_set_union.md|DSU]], [[07_Graph_Algorithms/minimum_spanning_tree.md|MST]], [[07_Graph_Algorithms/offline_dynamic_connectivity.md|Offline Dynamic Connectivity]].
  - Critical edges/nodes or directed cycles -> Bridges, articulation points, Tarjan/Kosaraju SCC: [[07_Graph_Algorithms/bridges_and_articulation_points.md|Bridges and Articulation Points]], [[07_Graph_Algorithms/strongly_connected_components.md|Strongly Connected Components]].
  - Visit every edge once -> Hierholzer's Euler tour; bipartite matching or min-cut -> Dinic: [[07_Graph_Algorithms/euler_paths.md|Euler Paths]], [[07_Graph_Algorithms/max_flow_and_matching.md|Max Flow and Matching]].

- **Tree Queries and Decompositions**
  - Subtree sums/updates -> Euler tour (`tin[u]..tout[u]`) + Fenwick/segment tree: [[08_Trees_and_LCA/tree_basics_and_euler_tour.md|Tree Basics and Euler Tour]].
  - Lowest common ancestor, $k$-th ancestor, path length -> Binary lifting: [[08_Trees_and_LCA/binary_lifting_lca.md|Binary Lifting LCA]].
  - Dynamic path updates and path aggregates -> Heavy-Light Decomposition: [[08_Trees_and_LCA/heavy_light_decomposition.md|Heavy-Light Decomposition]].
  - Counting or optimizing paths of length $k$ across the whole tree -> Centroid decomposition: [[08_Trees_and_LCA/centroid_decomposition.md|Centroid Decomposition]].
  - Optimal selection or rerooting over subtrees -> Iterative post-order Tree DP: [[06_Dynamic_Programming/tree_dp.md|Tree DP]].

- **Dynamic Programming Optimization Signals**
  - Choice/subset/grid/subsequence/range transitions -> Core DP families: [[06_Dynamic_Programming/01_knapsack_and_subsets.md|Knapsack]], [[06_Dynamic_Programming/grid_and_paths_dp.md|Grid DP]], [[06_Dynamic_Programming/lis_and_lcs.md|LIS and LCS]], [[06_Dynamic_Programming/interval_and_range_dp.md|Interval DP]].
  - Count numbers in $[L, R]$ matching digit rules -> Digit DP: [[06_Dynamic_Programming/digit_dp.md|Digit DP]].
  - Fixed linear recurrence over $N \le 10^{18}$ -> Matrix exponentiation in $O(K^3 \log N)$: [[06_Dynamic_Programming/matrix_exponentiation.md|Matrix Exponentiation]].
  - Recurrence has form $\min_j (dp[j] + b_j \cdot a_i)$ -> Convex Hull Trick; monotone split point -> Divide-and-Conquer DP; fixed window -> Monotone queue DP: [[06_Dynamic_Programming/dp_optimizations.md|DP Optimizations]].
  - Unimodal objective over reals or integers -> Ternary search or binary search on derivative: [[02_Binary_and_Ternary_Search/ternary_search.md|Ternary Search]].

- **Strings, Hashing, Games, and Mathematics**
  - Exact pattern matching / borders -> KMP prefix function or Z-algorithm: [[10_String_Algorithms/kmp_prefix_function.md|KMP]], [[10_String_Algorithms/z_algorithm.md|Z-Algorithm]].
  - Substring equality / binary search LCP / multiset or tree isomorphism -> Double rolling hash, XOR/sum set hashing: [[10_String_Algorithms/polynomial_rolling_hash.md|Rolling Hash]], [[10_String_Algorithms/set_and_tree_hashing.md|Set and Tree Hashing]].
  - Dictionary prefixes or maximum XOR pair -> Array-backed Trie: [[10_String_Algorithms/trie_prefix_tree.md|Trie]].
  - Impartial two-player games -> Nim XOR theorem and Sprague-Grundy mex values: [[11_Advanced_and_Niche_Techniques/game_theory_nim.md|Nim]], [[11_Advanced_and_Niche_Techniques/sprague_grundy.md|Sprague-Grundy]].
  - "Construct any valid object" -> Invariants, parity, extremal cases: [[11_Advanced_and_Niche_Techniques/constructive_algorithms.md|Constructive Algorithms]], [[04_Sorting_and_Greedy/greedy_templates.md|Greedy]].
  - Divisibility, primes, modular inverses, CRT, divisor sums, 2D cross products, precision -> [[09_Mathematics_and_Number_Theory/gcd_extended_euclidean.md|GCD & Extended Euclid]], [[09_Mathematics_and_Number_Theory/primes_and_sieve.md|Primes & Sieve]], [[09_Mathematics_and_Number_Theory/modular_arithmetic_and_combinatorics.md|Modular & Combinatorics]], [[09_Mathematics_and_Number_Theory/chinese_remainder_and_lucas.md|CRT & Lucas]], [[09_Mathematics_and_Number_Theory/divisor_block_sums.md|Divisor Block Sums]], [[09_Mathematics_and_Number_Theory/bitwise_operations.md|Bitwise Ops]], [[09_Mathematics_and_Number_Theory/geometry_basics.md|Geometry]], [[09_Mathematics_and_Number_Theory/floating_point_and_randomness.md|Floating Point & Randomness]].

## Pre-Submission 60-Second Checklist

Run through these checks before clicking Submit on every problem (see also [[00_General_Advice_and_Practice/contest_strategy_and_debugging.md|Contest Strategy and Debugging]]):

1. **Constraints and multi-test reset:** Did you test $N = 1$, $N = 2$, all-equal values, negatives, and maximum $N$? Is every container rebuilt per test case so no stale state leaks?
2. **Exact integer arithmetic:** Avoid `a / b` (converts to 53-bit IEEE-754 `float`, losing precision above $2^{53} \approx 9 \times 10^{15}$); use `a // b`, `math.isqrt(n)`, and integer cross-multiplication `a * d <= b * c`.
3. **Anti-hash protection:** On Codeforces with PyPy 3, integer `dict` and `set` keys can be hacked to $O(N^2)$ unless XORed with `RANDOM = random.getrandbits(30)` (or replaced with a sorted list).
4. **Recursion safety:** Never rely on recursive DFS for $N > 10^4$ in Python; use an explicit stack to avoid `RecursionError` and heavy frame memory overhead.
5. **Fast I/O and output formatting:** Read with `sys.stdin.buffer.read().split()`, collect outputs in a `list[str]`, and print once via `sys.stdout.write('\n'.join(out) + '\n')`. For interactive tasks, flush after every query with `sys.stdout.flush()`.
6. **Edge formatting:** Check exact case (`YES`/`NO` vs `Yes`/`No`), 0-based vs 1-based output indices, and whether an empty answer prints `0`, `-1`, or a blank line.

## Verdict Triage Table (Python 3 / PyPy 3)

| Verdict | Most Likely Python / PyPy 3 Causes | Immediate Diagnostic and Fix |
|---|---|---|
| **WA** | Precision loss via `/` or `** 0.5`; off-by-one slice or binary search bound; stale global state across test cases; wrong negative sentinel (`0` instead of `-10**18`); misread statement rule. | Re-read constraints and output spec; replace floats with `//` and `isqrt`; stress-test against brute force on $N \le 8$. |
| **TLE** | Wrong asymptotic complexity; CPython submitted instead of PyPy 3; `input()` / `print()` inside $10^5$ loop; integer `dict`/`set` anti-hash hack; string `+=` inside loop; tuple-heavy `heapq` or 2D list-of-lists cache misses. | Switch to PyPy 3; use `sys.stdin.buffer.read()`; XOR-mask integer dict keys; flatten 2D tables `i * m + j`; pack `(dist << 20) | u` in heaps. |
| **MLE** | Huge `list[list[int]]` (each Python `int` + pointer costs ~36 bytes); recursion stack frames on $N = 2 \times 10^5$; building full $O(N^2)$ table or storing all strings. | Flatten to 1D `list` or `array('q')` / `bytearray`; roll 2D DP to 1D; replace recursion with iterative stack; drop unused references. |
| **RE** | `RecursionError` on deep tree/graph; `IndexError` on $N = 1$ or empty stack/heap; `ValueError` on empty input line; `ZeroDivisionError`; `KeyError` on missing dict entry. | Convert DFS to iterative stack; guard `if not stack:` and `n == 1`; check modulo/divisor nonzero; use `d.get(k, 0)`. |
| **IDL** | Interactive problem forgot `sys.stdout.flush()` (or `print(..., flush=True)`); read more tokens than judge sends; waited for input after receiving `-1` termination signal. | Flush after every query; exit immediately on `-1`; do NOT call `sys.stdin.read()` in interactive problems (read line-by-line with `sys.stdin.readline()`). |

## Memory Budget and Constant-Factor Cheat Sheet

Standard online judge memory limit is **256 MB** ($\approx 2.68 \times 10^8$ bytes). Python objects carry metadata overhead, so budget explicitly (details in [[00_General_Advice_and_Practice/python_cp_guide.md|Python CP Guide]] and [[01_Foundations_and_Complexity/fast_io_and_templates.md|Fast I/O and Templates]]):

| Python Structure | Approx. Memory per Element | Safe Count inside 256 MB | Contest Tip |
|---|---|---|---|
| `bytearray(N)` | 1 byte | $\le 1.5 \times 10^8$ | Best container for sieve flags and visited markers |
| `array('i', ...)` / `array('q', ...)` | 4 B / 8 B | $\le 3 \times 10^7$ / $1.5 \times 10^7$ | Dense numeric buffers with zero object boxing |
| `list[int]` (PyPy 3 unboxed int list) | 8 bytes | $\le 1.5 \times 10^7$ | PyPy 3 specializes homogeneous `list[int]` automatically |
| `list[int]` (CPython 3: ptr + `PyLong`) | ~36 bytes | $\le 3 \times 10^6$ | Avoid $2000 \times 2000$ nested lists on CPython |
| `dict` / `set` of `int` | ~64 – 96 bytes | $\le 1.5 \times 10^6$ | XOR keys with random mask; prefer sorted list + `bisect` |
| `list[tuple[int, int]]` | ~96 – 120 bytes | $\le 10^6$ | Replace with parallel `list[int]` or bit-packed ints |

**Constant-factor rules that double PyPy 3 speed:**
- **Keep code inside `def solve():`:** Local variable lookups (`LOAD_FAST`) are dramatically faster than module globals (`LOAD_GLOBAL`).
- **Keep lists homogeneous:** Putting `None` or a `float` into a `list[int]` forces PyPy 3 to de-specialize the entire list into boxed objects. Use integer sentinels like `INF = 10**18` or `-1`.
- **Flatten 2D arrays:** `dp[i * m + j]` avoids $N$ inner list headers and boosts cache locality by 2x to 4x.
- **Choose PyPy 3 vs CPython 3 intentionally:** PyPy 3 wins on almost all pure-Python loops; CPython 3 can beat PyPy 3 only when runtime is dominated by massive big-integer arithmetic (`int` with thousands of digits) or short C-builtin calls where JIT warmup dominates.

## Curated Codeforces Catalog Must-Read Roadmap

When you want deeper theory or practice advice beyond the course chapters, read these landmark articles from [[12_Reference_and_Catalog/codeforces_catalog_full.md|Complete Codeforces Catalog (388+ Blogs)]] (and see [[00_General_Advice_and_Practice/codeforces_platform_guide.md|Codeforces Platform Guide]]):

- **Practice and Contest Craft:** [How to use Codeforces [GUIDE]](https://codeforces.com/blog/entry/99660) (*SlavicG*), [How to read problem statements](https://codeforces.com/blog/entry/62730) (*Um_nik*), [A way to Practice Competitive Programming: From 1000 to 2400+](https://codeforces.com/blog/entry/66909) (*E869120*), [My opinion on how to practice](https://codeforces.com/blog/entry/91114) (*Radewoosh*).
- **Problem-Solving Intuition:** [How to come up with the solutions: techniques](https://codeforces.com/blog/entry/20548) (*MikeMirzayanov*), [Characteristics of the optimal solution](https://codeforces.com/blog/entry/99291) (*Proofy*), [On "is this greedy or DP", forcing and rubber bands](https://codeforces.com/blog/entry/106346) (*-is-this-fft-*).
- **Classic Algorithm Deep Dives:** [EDU: Binary Search](https://codeforces.com/blog/entry/67568) (*pashka*), [EDU: Two Pointers](https://codeforces.com/blog/entry/78586) (*pashka*), [EDU: Disjoint Set Union](https://codeforces.com/blog/entry/75428) (*Aksenov239*), [EDU: Segment Tree, Part 1](https://codeforces.com/blog/entry/78762) (*pashka*), [DP on Trees](https://codeforces.com/blog/entry/63257) (*AghaTizi*).

## Included Source Files

- `codeforces_catalog_full.md` — Full archived index of 388+ Codeforces Catalog blog posts by topic.
