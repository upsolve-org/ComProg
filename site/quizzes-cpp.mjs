// C++20 pitfalls: every question targets a mistake that compiles cleanly and then misbehaves.
const q = (question, options, answer, explanation) => ({ question, options, answer, explanation })

export const cppQuizzes = [
  // 00_General_Advice_and_Practice
  [
    q(
      'A learner writes `long long best = 0; long long run = 0;` and adds `best = max(best, run)` after `run += x`. On the all-negative sample `3 / -5 -2 -3` it prints what?',
      [
        '`-1`: `max` keeps the first `run` value.',
        '`0`: `best` started at 0 and no negative run exceeded it.',
        '`-10`: it sums everything.',
        'It does not compile without including `<algorithm>`.'
      ],
      1,
      'Starting `best` and `run` at 0 assumes an empty subarray is allowed. The statement needs a non-empty one, so `best` must start at `LLONG_MIN` (or at the first value) for all-negative input.'
    ),
    q(
      'A learner writes `for (int i = 0; i < v.size() - 1; ++i)`. When is the loop unsafe?',
      [
        'When `v` is empty: `v.size() - 1` wraps to a huge unsigned value.',
        'Never, because `size_t` handles it.',
        'Only when the vector holds more than 2³¹ elements.',
        'Only when signed `i` is converted to `size_t` inside the comparison.'
      ],
      0,
      '`v.size()` is `size_t` (unsigned), so the subtraction stays unsigned and `0 - 1` wraps to `SIZE_MAX`. The loop then reads far past the end.'
    ),
    q(
      'A program prints 2·10⁵ lines. Why is `\'\\n\'` better than `endl`?',
      [
        '`endl` changes the printed precision of the values.',
        '`endl` also flushes the output on every line, and `\'\\n\'` does not.',
        '`endl` prints two characters, so the answer is wrong.',
        'There is no difference at all.'
      ],
      1,
      'Both end the line. `endl` also forces a flush each time, which means 2·10⁵ separate writes instead of a few large ones.'
    ),
    q(
      'A C++ stress tester declares `mt19937 rng(1);` inside the `for (int t = 1; t <= 500; t++)` loop body. What happens?',
      [
        'Each iteration reseeds `rng` to `1`, so it tests the exact same random array 500 times.',
        'It advances the Mersenne Twister state automatically across loop iterations.',
        'It fails to compile because `mt19937` cannot take a literal integer seed.',
        'It produces cryptographically independent arrays on every test case.'
      ],
      0,
      'Constructing `mt19937 rng(1)` inside the loop resets the generator state on every iteration. Declare `rng` once before the loop so each test gets fresh data.'
    )
  ],

  // 01_Foundations_and_Complexity
  [
    q(
      'A prefix-sum table is built as `vector<int> pre(n + 1)`. With n = 2·10⁵ and values up to 10⁹, what happens?',
      [
        'It is correct: sums only grow to 2·10⁹, which still fits int.',
        'It compiles to `long long` automatically.',
        'The prefixes reach 2·10¹⁴ and overflow, silently or under UBSan.',
        'Only the final element overflows, so the difference trick still works.'
      ],
      2,
      '2·10⁵ values of 10⁹ sum to 2·10¹⁴, far past 2³¹−1. Use `vector<long long>`: every later difference on an overflowed prefix is wrong.'
    ),
    q(
      'A program reads a query and prints its answer, 2·10⁵ times. What does adding `cin.tie(nullptr)` change?',
      [
        '`cin` no longer flushes `cout` before every read.',
        '`cin` starts to read numbers in parallel.',
        '`cout` stops rounding decimal numbers.',
        '`cin` skips lines that are empty.'
      ],
      0,
      '`cin` is tied to `cout` by default, so each read first writes out any waiting output. Untying them saves up to 2·10⁵ small writes. Most problems are fine without it.'
    ),
    q(
      'A difference array applies `diff[l] += v; diff[r + 1] -= v;` with queries up to `r = n`. Why is it sized `n + 2`?',
      [
        'The update writes index `n + 1` for `r = n`.',
        'Indexing at `n + 1` is faster than at `n`.',
        'The final prefix pass reads one past the end.',
        'Over-allocating by one stops the vector reallocating.'
      ],
      0,
      '`r + 1` is one past the last element when `r = n`, so the write needs a cell there. Any shorter vector gets an out-of-bounds write.'
    ),
    q(
      'In C++ backtracking with global arrays `usedCol`, `falling`, and `rising`, what goes wrong if you omit the undo lines after `place(row + 1);`?',
      [
        'The arrays reset automatically when `place(row + 1)` returns because they are `vector<bool>`.',
        'Earlier choices leave columns and diagonals permanently marked, so later branches skip valid placements.',
        'The compiler inserts matching undo writes at the end of the `for` loop.',
        'It causes infinite recursion because `row` never reaches `n`.'
      ],
      1,
      'Shared arrays persist across recursive calls. Every state change made before `place(row + 1)` must be undone afterward so sibling branches see a clean board.'
    )
  ],

  // 02_Binary_and_Ternary_Search
  [
    q(
      'Why can `int mid = (lo + hi) / 2;` fail near LLONG_MAX?',
      [
        'It truncates the fraction instead of rounding.',
        '`lo + hi` overflows before the division.',
        'The division of two `long long` is undefined.',
        'It rounds differently on Windows.'
      ],
      1,
      'The addition happens first and can pass LLONG_MAX. `mid = lo + (hi - lo) / 2` never leaves the interval.'
    ),
    q(
      'What is wrong with `auto it = std::lower_bound(s.begin(), s.end(), x);` when `s` is a `std::set<int>`?',
      [
        'It is correct, so nothing.',
        'It does not compile because lower_bound needs random access.',
        'It compiles but walks O(n) elements and loses the tree’s O(log n) bound.',
        'It returns a different element than `s.lower_bound(x)`.'
      ],
      2,
      '`std::lower_bound` advances iterators with `++`, so a bidirectional set iterator makes it linear. `s.lower_bound(x)` uses the tree directly in O(log n).'
    ),
    q(
      'A ternary search uses `m1 = lo + (hi - lo) / 3`, `m2 = hi - (hi - lo) / 3` while `hi - lo > 2`. Trace `lo = 0, hi = 3`.',
      [
        'm1 = 1, m2 = 2: two distinct probes, fine.',
        'm1 = m2 = 1: the comparison never holds and the search drifts left.',
        'It underflows because hi - lo could be unsigned.',
        'm1 = 0, m2 = 3: the interval never shrinks.'
      ],
      1,
      'With `hi - lo = 3` the third is 1, so both probes land on 1. Equal probes make `f(m1) < f(m2)` false and shrink the wrong side; scanning a small tail avoids the case.'
    )
  ],

  // 03_Two_Pointers_and_Sliding_Window
  [
    q(
      'In a converging two-pointer loop over sorted data, why must exactly one pointer move per comparison?',
      [
        'Otherwise `lo` can stall on the same index forever.',
        'Both must move to keep the loop symmetric.',
        'Only to prevent signed overflow of the sum.',
        'It is a style choice, either variant is fine.'
      ],
      0,
      'The loop ends when the pointers meet, so both must strictly progress toward each other. Moving neither (or reusing an index) never terminates.'
    ),
    q(
      'A window loop runs `while (sum > limit) sum -= a[l++];` with non-negative values. Can `l` move past `r`, and is that a problem?',
      [
        'Yes, to `r + 1`: the window is then empty, its sum is 0, and the loop stops.',
        'No, `l` always stays at or below `r`, so no check is ever needed.',
        'Yes, and it then reads `a[n]`, which is undefined behavior.',
        'Yes, so the loop has to restart from `l = 0`.'
      ],
      0,
      'When a single element is larger than the limit, the loop removes it too and leaves `l = r + 1` with sum 0. Since 0 is not above a non-negative limit, the loop stops there.'
    ),
    q(
      'You count subarrays with `ans += r - l + 1` for n = 200,000. Which type must `ans` have?',
      [
        '`int`, because every added term is at most n.',
        '`unsigned int`, because the count is never negative.',
        '`long long`, because the total can reach about 2·10¹⁰.',
        '`double`, because the total may not be exact.'
      ],
      2,
      'There can be n(n + 1) / 2, about 2·10¹⁰, valid subarrays. That is about ten times the largest `int` and five times the largest `unsigned int`.'
    )
  ],

  // 04_Sorting_and_Greedy
  [
    q(
      'What does a comparator returning `a.x <= b.x` cause?',
      [
        'It is correct: the `=` makes ties stable.',
        'It sorts descending on ties.',
        'It can make introsort move elements outside the range and corrupt memory or crash.',
        'It silently switches the sort to insertion order.'
      ],
      2,
      'A comparator must be a strict weak order. With `<=`, equal elements claim to precede each other both ways, which violates the ordering and lets introsort walk out of bounds.'
    ),
    q(
      'A greedy picks the longest event first instead of the one with the earliest end. Which input shows the flaw?',
      [
        'Two identical events.',
        'One long event [1, 10] plus unit events [2, 3], [4, 5], [6, 7].',
        'Ten events that all end at different times.',
        'Events given in reverse input order.'
      ],
      1,
      'The long event overlaps all three short ones: longest-first takes 1, earliest-finish takes 3. The exchange argument only holds for the earliest end.'
    ),
    q(
      'You call `sort(v.begin(), v.end())` on `vector<pair<int,int>>`. Which order do you get?',
      [
        'By the second value only.',
        'By the first value, and equal first values by the second value.',
        'By the first value, keeping the original order of equal ones.',
        'It does not compile without a comparator.'
      ],
      1,
      'Pairs compare by the first value and then by the second. `sort` does not promise to keep the original order of equal elements; `stable_sort` does.'
    )
  ],

  // 05_Data_Structures
  [
    q(
      'What does `x & -x` do on an `unsigned long long`?',
      [
        'Isolates the lowest set bit: unsigned negation is `~x + 1` modulo 2⁶⁴.',
        'Clears the lowest set bit.',
        'Needs two’s complement hardware that C++ does not require.',
        'Reverses the bit order.'
      ],
      0,
      'Unsigned negation is defined modulo 2⁶⁴, so the AND leaves exactly the lowest set bit. Clearing it instead is `x &= x - 1`.'
    ),
    q(
      '`#include <ext/pb_ds/assoc_container.hpp>` fails to build. Which cause is correct?',
      [
        'It must come before `<bits/stdc++.h>`.',
        'PBDS only exists in C++14 mode.',
        'It is libstdc++-only and unavailable under libc++ and MSVC.',
        'It needs `using namespace std::tr1;` first.'
      ],
      2,
      'Policy-based data structures ship with GNU libstdc++ — what Codeforces uses. Other standard libraries do not have them; the extension headers go after `<bits/stdc++.h>`.'
    ),
    q(
      'A Fenwick update reads `for (; i <= n; i += i & -i) bit[i] += x;`. What breaks with `i += 1` instead?',
      [
        'Nothing: `i += 1` visits a superset of the cells.',
        'Some prefix queries come out too small because covering cells are skipped.',
        'The loop overflows and never ends.',
        'Only the build is affected, not the queries.'
      ],
      1,
      'The O(log n) update relies on jumping to the next cell that covers `i`. Walking one by one misses long-range cells, so prefix aggregates come out low.'
    ),
    q(
      'In a 0-indexed half-open Sparse Table query over `[l, r)`, why does `int j = __lg(r - l);` combine `table[j][l]` and `table[j][r - (1 << j)]`?',
      [
        'The two blocks are always disjoint and split `[l, r)` into exact halves.',
        'Because `__lg(r - l)` returns the smallest `j` with `(1 << j) >= r - l`.',
        'Both blocks have length `1 << j`, starting at `l` and ending at `r - 1`, so together they cover `[l, r)` without reading past `r - 1`.',
        'Using `r - (1 << j) + 1` is required because `[l, r)` includes index `r`.'
      ],
      2,
      '`__lg(len)` (or `bit_width(unsigned(len)) - 1`) gives the largest `j` with `2^j <= len`. The second block covers `[r - 2^j, r)`, meeting or overlapping `[l, l + 2^j)`.'
    ),
    q(
      'A C++ lazy segment tree supports range-assign ("set every element in `[l, r)` to `x`") and treats `pending[node] == 0` as "no pending update". When does this fail?',
      [
        'Only when `n` is not a power of two.',
        'When `pending` is `vector<long long>` instead of `vector<int>`.',
        'Never, because assigning `0` leaves every child sum unchanged.',
        'When an update assigns `0` to a range, `push` mistakes the pending assignment for "no update" and never clears the children.'
      ],
      3,
      'A sentinel value must not collide with any legal update. For range-assign where `0` is valid, track a separate `vector<bool> hasPending` flag or use an out-of-range sentinel.'
    ),
    q(
      'In a C++ persistent segment tree, `int insert(int old, ...)` copies `Node copy = nodes[old];` and appends to global `vector<Node> nodes`. Why is `Node& copy = nodes[old];` followed by recursive `insert(...)` a bug?',
      [
        'Recursive `nodes.push_back(...)` can reallocate the vector, invalidating the reference `copy` and causing undefined behavior, while also mutating the old version.',
        'C++ forbids binding a non-const reference to a struct stored inside `std::vector`.',
        'It only breaks persistence because `old` is passed by value.',
        'It is completely safe as long as `old` is never `0`.'
      ],
      0,
      'Holding a reference into `nodes` across recursive `push_back` calls risks dangling references on reallocation, and writing through it would overwrite the old version.'
    ),
    q(
      'In a C++ implicit treap, `struct Node { int value, size = 1, left = 0, right = 0; ... };` and `vector<Node> t(1);` reserves node `0` as the empty tree. What breaks if you forget `t[0].size = 0;`?',
      [
        'Nothing breaks because `t[0]` is never read inside `update(v)`.',
        'Every empty child reports size `1`, inflating leaf sizes to `3` and causing `split(v, k)` to cut at the wrong positions.',
        'The compiler resets `t[0].size` to `0` automatically when constructing `vector<Node> t(1)`.',
        'Only the priority comparison in `merge` is affected.'
      ],
      1,
      'Because `Node::size` defaults to `1`, `t[0].size` starts as `1`. Every `update(v)` computes `t[t[v].left].size + 1 + t[t[v].right].size`, so leaving `t[0].size` nonzero corrupts every subtree size.'
    )
  ],

  // 06_Dynamic_Programming
  [
    q(
      'In a 0/1 knapsack over capacity, why is the capacity loop descending?',
      [
        'Descending has better cache locality.',
        'Ascending re-reads the just-written `c - w` cell and reuses the same item.',
        'Descending lets the answer be read from `best[0]`.',
        'It keeps modulo arithmetic consistent.'
      ],
      1,
      'Ascending writes `best[c - w]` earlier in the same item pass, so the item can be taken repeatedly. Descending makes the source cell come from before this item.'
    ),
    q(
      'Why is `1 << n` wrong for `n = 31` in a bitmask DP?',
      [
        'The left operand is `int`: bit 31 sets the sign and larger n is undefined.',
        'It is fine up to n = 63 on a 64-bit machine.',
        'It produces a negative value but still indexes correctly.',
        'It only needs extra parentheses.'
      ],
      0,
      'A shift of 31 produces `INT_MIN`. For n = 31 and beyond use `1LL << n`, or store bits as `1 << k` on an `unsigned` mask.'
    ),
    q(
      'A tree DP recurses on a path of 200,000 vertices. What is the realistic failure?',
      [
        'The compiler stack runs out while compiling.',
        'The answer overflows.',
        'The frames exceed the 8 MB stack and the program crashes.',
        'The recursion is ten times slower than an explicit stack.'
      ],
      2,
      'Each frame is tens of bytes and 200,000 of them pass 8 MB. Convert to an explicit stack with a BFS or post-order, or raise the stack limit locally.'
    ),
    q(
      'A C++ Digit DP answers `[L, R]` with `countUpTo(R) - countUpTo(L - 1)` where `L` can be `0`. What breaks if `countUpTo` omits `if (x < 0) return 0;` and converts `x` via `to_string(x)`?',
      [
        'It returns `0` automatically because `-1` has no valid digits.',
        'It throws `std::invalid_argument` inside `to_string`.',
        '`to_string(-1)` starts with `\'-\'`, so `ch - \'0\'` yields `-3` and corrupts the digit transitions.',
        'It silently wraps `-1` to `LLONG_MAX`.'
      ],
      2,
      '`to_string(-1)` produces `"-1"`, whose first character `\'-\'` (ASCII 45) yields `-3` when subtracting `\'0\'`. Guarding `if (x < 0) return 0;` handles the `L == 0` boundary cleanly.'
    ),
    q(
      'In C++ matrix exponentiation modulo `MOD = 1\'000\'000\'007`, a learner writes `res[i][j] += a[i][k] * b[k][j];` using `vector<vector<int>>` before taking `% MOD` after the `k`-loop. What fails first?',
      [
        'Nothing fails as long as `k <= 100`.',
        'Only `res[i][j]` overflows after the `k`-loop finishes; `a[i][k] * b[k][j]` fits in `int`.',
        'C++20 promotes `int * int` to `long long` automatically.',
        'Even a single product `a[i][k] * b[k][j]` reaches `10¹⁸` and overflows 32-bit signed `int` immediately.'
      ],
      3,
      'Two residues near `10⁹` multiply to `10¹⁸`, far beyond `INT_MAX`. Store matrices in `long long` (or cast `1LL * a[i][k] * b[k][j]`) and reduce modulo `MOD` before the sum overflows.'
    ),
    q(
      'In C++ Convex Hull Trick, `useless(a, b, c)` compares `(c.height - a.height) * (a.slope - b.slope)` against `(b.height - a.height) * (a.slope - c.slope)`. Why cast to `__int128`?',
      [
        'Heights can reach `10¹²` and slopes `10⁹`, so their product exceeds `LLONG_MAX` (`9.2·10¹⁸`) and overflows signed `long long`.',
        'Because `long long` cannot store negative slopes.',
        'Because `deque<Line>` requires `__int128` comparison operators in C++20.',
        'To perform exact floating-point division without rounding.'
      ],
      0,
      'Cross-multiplying avoids floating-point error, but `(height diff) × (slope diff)` easily passes `9.2·10¹⁸`. Casting one factor to `__int128` keeps the integer test free of signed overflow.'
    )
  ],

  // 07_Graph_Algorithms
  [
    q(
      'Which weight condition makes Dijkstra correct?',
      [
        'No self-loops.',
        'All weights non-negative.',
        'The graph is connected.',
        'The number of edges is small.'
      ],
      1,
      'Dijkstra finalises a vertex on its first pop. A later negative edge can improve an already-final vertex, which Dijkstra never revisits.'
    ),
    q(
      'What do the stale-entry checks `if (d != distance[u]) continue;` in a lazy Dijkstra heap do?',
      [
        'They skip heap copies whose distance was improved later, so only the current one relaxes.',
        'They only save time; the answer is identical without them.',
        'They keep the heap below n entries.',
        'They are what make `greater<>` a min-heap.'
      ],
      0,
      'A vertex can sit in the heap several times with different distances. Relaxing from an outdated copy uses the wrong base distance and can corrupt the result.'
    ),
    q(
      'A directed cycle test stores only `visited` and no second `in-progress` state. Which wrong verdict does a valid 3-cycle get?',
      [
        'It is reported as a DAG, or the DFS recurses until overflow.',
        'Nothing: `visited` alone detects the cycle.',
        'It compiles but skips the cycle.',
        'It is always RE.'
      ],
      0,
      'The visit check sees the cycle edge back to a visited vertex and simply returns, so the cycle is never announced. Only an in-progress state turns the back edge into a detection.'
    ),
    q(
      'Using Kosaraju’s topological SCC numbering (`comp[u]`), how do you check satisfiability and assign truth values in 2-SAT for variable `x` and its negation `not_x`?',
      [
        'Unsatisfiable if `comp[x] > comp[not_x]`; otherwise set `x` to `true` when `comp[x] == comp[not_x]`.',
        'Unsatisfiable if `comp[x] == comp[not_x]`; otherwise set `x` to `true` when `comp[x] > comp[not_x]`.',
        'Unsatisfiable if `comp[x] != comp[not_x]`; otherwise set `x` to `true` when `comp[x] < comp[not_x]`.',
        'Always satisfiable as long as every clause adds only one directed implication edge.'
      ],
      1,
      'If `x` and `not_x` share an SCC they imply each other, which is impossible. Otherwise choosing the literal whose SCC comes later in topological order guarantees `true` never implies `false`.'
    ),
    q(
      'In C++ Hierholzer’s algorithm on an undirected graph, why is checking `answer.size() != m + 1` at the end still required after verifying at most two vertices have odd degree?',
      [
        'Self-loops increase `answer.size()` to `m + 2`.',
        'Because `vector::pop_back()` skips the final vertex of the stack.',
        'The graph can still have edges in another disconnected component that the walk from `start` never visits.',
        'Parallel edges are not counted in `m`.'
      ],
      2,
      'Degree parity alone allows multiple disconnected edge components (such as two disjoint triangles). Requiring `answer.size() == m + 1` verifies every edge was traversed in one connected piece.'
    ),
    q(
      'In C++ Dinic’s algorithm, a learner writes `for (int i = at[u]; i < (int)adj[u].size(); i++)` instead of `for (int& i = at[u]; i < (int)adj[u].size(); i++)`. What goes wrong?',
      [
        'The code fails to compile because `at[u]` cannot bind to `int&`.',
        'It computes the wrong maximum flow because reverse edges are skipped.',
        'It pushes negative flow along saturated edges.',
        'The local copy `i` never updates `at[u]`, disabling the current-arc optimization and risking TLE on dense level graphs.'
      ],
      3,
      'Without the reference `int& i = at[u]`, exhausted edges are never skipped permanently within the DFS phase, so repeated calls from `u` rescan dead neighbors and lose the polynomial blocking-flow bound.'
    ),
    q(
      'In C++ offline dynamic connectivity, an edge `+ u v` is added at query `i` and never removed before query `q`. What happens if you forget to flush the remaining entries of `since` into `[start, q)`?',
      [
        'Those permanent edges are never inserted into the time segment tree, so later `?` queries undercount connectivity.',
        'They are inserted automatically at leaf `q - 1`.',
        'The `walk` function crashes with an out-of-bounds read on `tree[4 * q]`.',
        'Only the very first `?` query is affected.'
      ],
      0,
      'Edges are inserted into the segment tree when their matching `- u v` arrives. Any edge still open in `since` at the end has lifetime `[start, q)` and must be flushed before `walk` runs.'
    )
  ],

  // 08_Trees_and_LCA
  [
    q(
      'A tree DFS filters the parent by vertex (`v != parent[u]`) instead of by edge id. When does it break?',
      [
        'When a parallel edge joins the same two vertices: the second copy is not filtered and the DFS walks back up.',
        'When vertex labels are not a permutation.',
        'When the tree is a star.',
        'Never: parents are unique in a tree.'
      ],
      0,
      'The second copy to the parent is not the parent vertex’s own edge, but the vertex test skips it anyway, corrupting depth and traversal order. Track the edge id.'
    ),
    q(
      '`const int LOG = 32 - __builtin_clz(n);` gives 32 for `n = 0`, but here n ≥ 1. For `n = 1` the lift loop `for (int k = LOG; k--;)` reads which index with LOG = 1?',
      [
        '`up[1]`, one past a table of size 1.',
        'Only `up[0]`, which is fine because `k--` is post-decrement in the body.',
        'It is fine because the body is skipped.',
        '`up[-1]` when the loop starts.'
      ],
      0,
      '`k--` evaluates k = 1 first, so `up[1]` is read and only `up[0]` exists. Use `bit_width(n) + 1` levels to cover the pad level.'
    ),
    q(
      'The subtree count loop sweeps the input backwards with `for (int i = n - 1; i > 0; --i)`. Why does it produce correct counts?',
      [
        'The parent of v is always smaller than v, so the reverse order is a valid post-order: children already hold their final counts.',
        'Reversing makes the array cache-friendly.',
        'It avoids recursion so it cannot overflow.',
        'It keeps the counts inside `int`.'
      ],
      0,
      'The input format guarantees a parent label below every child, so a reverse sweep accumulates to fully settled children before it touches a parent.'
    ),
    q(
      'In a C++ HLD path query loop `while (top[u] != top[v])`, which vertex must jump up via `u = parent[top[u]]` next?',
      [
        'The vertex with the larger `depth[u]`, regardless of `depth[top[u]]`.',
        'The vertex whose chain head has the larger depth (`depth[top[u]] > depth[top[v]]`), not merely the larger `depth[u]`.',
        'The vertex with the smaller `pos[u]`.',
        'Either vertex arbitrarily, as long as both jump once per iteration.'
      ],
      1,
      'Comparing `depth[u]` instead of `depth[top[u]]` can jump the node on the shallower chain past the LCA of `u` and `v`. Always advance the endpoint whose chain top `top[...]` sits deeper.'
    ),
    q(
      'In C++ Centroid Decomposition, why does `fill(count.begin(), count.end(), 0);` after each centroid turn an `O(n log n)` solution into `O(n²)`?',
      [
        'Because `std::fill` runs in `O(n log n)` per call.',
        'Because zeroing `count[0]` breaks the next centroid.',
        'There are `n` centroids in total, so zeroing all `n` entries for every centroid does `Θ(n²)` work even when pieces have depth `1`.',
        'It only slows down the first centroid and remains `O(n log n)` overall.'
      ],
      2,
      'Centroid decomposition stays `O(n log n)` only if work at each centroid is proportional to its component size. Reset only `0..deepest` (or the indices actually touched) after each centroid.'
    )
  ],

  // 09_Mathematics_and_Number_Theory
  [
    q(
      'What does `for (int multiple = i * i; multiple <= n; multiple += i)` break at around i = 46,341?',
      [
        '`i * i` overflows signed int and starts the loop from a negative or wrong value.',
        'The step `i` overflows.',
        '`multiple` overflows first, at the loop body.',
        'The comparison to `n` wraps.'
      ],
      0,
      '2³¹−1 ≈ 46,341². Past that the product is UB and usually negative, so the loop never runs. `1LL * i * i` keeps it right.'
    ),
    q(
      'What does `power(a, b, 1)` return when the accumulator starts at `1 % mod`?',
      [
        '0, because every residue is 0 mod 1.',
        '1, because the accumulator starts at 1.',
        'Undefined: the modulus must exceed 1.',
        '`a`, untouched by the modulus.'
      ],
      0,
      '`1 % 1` is 0, and `base %= mod` is 0 too, so every multiplication stays 0. Starting at a bare `1` would wrongly return 1 for every call.'
    ),
    q(
      'A factorial table is precomputed to `n = 2·10⁶` modulo `10⁹+7`. Which part actually fails?',
      [
        'Nothing here: 2·10⁶ is below the modulus, so Fermat works.',
        'The products overflow `long long` before the modulo.',
        'Fermat requires the exponent to be composite.',
        'The table must start at 0 and skips index 1.'
      ],
      0,
      'Fermat’s inverse needs `a` coprime to `p`, i.e. `a < p`. With `n < MOD` every factorial value is coprime, so the scheme holds.'
    ),
    q(
      'In C++ quotient grouping modulo `MOD = 1\'000\'000\'007`, you need `(left + right) * (right - left + 1) / 2 % MOD` for `n <= 10¹²`. What fails if you compute `((left + right) % MOD) * ((right - left + 1) % MOD) % MOD / 2`?',
      [
        'It overflows `long long` on `(left + right) % MOD`.',
        'It only fails when `left == right`.',
        'Nothing fails because `MOD` is odd.',
        'Taking `% MOD` before dividing by `2` destroys parity and replaces modular division by `2` with integer floor division.'
      ],
      3,
      'Modulo does not commute with `/ 2`. Halve whichever of `left + right` or `right - left + 1` is even before taking `% MOD`, or multiply by the modular inverse `(MOD + 1) / 2`.'
    ),
    q(
      'Why does Lucas’s Theorem compute `C(n, k) mod p` for a small prime `p` (such as `1009`) when `n = 10¹⁸`, whereas precomputed factorials `fact[n]` fail?',
      [
        'For `n >= p`, `n! ≡ 0 (mod p)` has no inverse and the table would not fit in memory; Lucas’s theorem multiplies `C(nᵢ, kᵢ) mod p` over base-`p` digits using factorials only up to `p - 1`.',
        'Because `long long` cannot store `n` modulo `p` when `n >= p`.',
        'Lucas’s theorem works directly for any composite modulus `p` without factoring it.',
        'Because `C(n, k) mod p` is always `0` whenever `n >= p`.'
      ],
      0,
      'Once `n >= p`, `p` divides `n!`, making `fact[n] % p == 0`. Writing `n` and `k` in base `p` reduces `C(n, k) mod p` to the product of small `C(nᵢ, kᵢ) mod p` with `nᵢ, kᵢ < p`.'
    ),
    q(
      'In C++ integer geometry with coordinates in `[-10⁹, 10⁹]`, `long long cross(Point p, Point q, Point r)` returns `(q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)`. When can signed 64-bit overflow strike?',
      [
        'Never, because `10⁹ × 10⁹ = 10¹⁸` fits safely in `long long` for any polygon area sum.',
        'Coordinate differences reach `2·10⁹`, so each cross product can approach `8·10¹⁸`, and summing several cross products for polygon area overflows `LLONG_MAX` (`9.2·10¹⁸`).',
        'Only when all three points are collinear and the cross product is `0`.',
        'Only when `Point` uses `double` instead of `long long`.'
      ],
      1,
      'Differences in `[-10⁹, 10⁹]` reach `2·10⁹`, making each term up to `4·10¹⁸` and their difference up to `8·10¹⁸`. Accumulating polygon areas over many edges easily passes `LLONG_MAX`; use `__int128` for wide sums.'
    ),
    q(
      'Why does a C++ binary search over `double` prefer a fixed loop (`for (int it = 0; it < 100; ++it)`) over `while (hi - lo > 1e-12)`?',
      [
        'Because `double` cannot compare values using `>` in C++20.',
        'Because 100 iterations is always faster than 10 iterations of a `while` loop.',
        'When `lo` and `hi` are large (e.g. `10⁹`), adjacent `double` values are spaced farther apart than `1e-12`, so `mid` equals `lo` or `hi` and the `while` loop never terminates.',
        'Because `hi - lo` overflows `double` whenever `lo` is negative.'
      ],
      2,
      'A 64-bit IEEE `double` has 53 bits of significand (~15–17 digits). At magnitude `10⁹`, the spacing between representable doubles exceeds `1e-12`, causing `while (hi - lo > 1e-12)` to infinite-loop.'
    )
  ],

  // 10_String_Algorithms
  [
    q(
      'A rolling hash keeps `long long h` with a modulus of 0 and relies on wrap-around. What appears?',
      [
        'A negative value whenever the product passes 2⁶³−1 (signed overflow is UB).',
        'Correct results, the wrap is guaranteed.',
        'Nothing until n exceeds LLONG_MAX.',
        'A float conversion error.'
      ],
      0,
      'Unsigned overflow is defined modulo 2⁶⁴; signed overflow is UB and the optimiser may fold it wrongly. Hash accumulators stay `unsigned long long`.'
    ),
    q(
      'Why does a KMP search fall back with `k = pi[k - 1]` after a full match instead of `k = 0`?',
      [
        '`k = 0` skips all overlapping occurrences.',
        'It prevents an out-of-bounds read of `pattern[k]`.',
        'It is the fastest possible assignment.',
        'It is only needed when the pattern is periodic.'
      ],
      0,
      'The following text can still overlap with a proper prefix of the pattern. The failure value keeps exactly that overlap; zeroing the state drops every overlapping occurrence.'
    ),
    q(
      'Inserting into `vector<array<int,26>>` while holding `int &next = children[node][c - \'a\']` across a `push_back`: what is the risk?',
      [
        'The outer vector may reallocate and leave `next` dangling.',
        'The 104-byte array is copied and breaks the neighbours.',
        'Nothing: only the inner arrays move.',
        'The reference is rebound to the new node automatically.'
      ],
      0,
      '`push_back` can free the old buffer and move everything. Re-index `children[node][c - \'a\']` after the push, or `reserve` the expected node count.'
    ),
    q(
      'In C++ Zobrist or multiset hashing, why seed `mt19937_64` with `chrono::steady_clock::now().time_since_epoch().count()` instead of a fixed seed like `mt19937_64 rng(42);` on Codeforces?',
      [
        'A fixed seed forces `mt19937_64` to output 32-bit values instead of 64-bit values.',
        'C++20 forbids constructing `mt19937_64` with an integer literal.',
        'Because `mt19937_64 rng(42)` returns `0` on its first call.',
        'With a fixed seed, hackers can precompute colliding inputs against your known hash keys; a time-based 64-bit seed prevents deterministic anti-hash hacks.'
      ],
      3,
      'In open-hacking contests, anyone can read your fixed PRNG seed and craft inputs whose XOR or sum hashes collide. Seeding `mt19937_64` from `steady_clock` randomizes hash keys per run.'
    )
  ],

  // 11_Advanced_and_Niche_Techniques
  [
    q(
      'A Mo’s ordering sorts by block of `l` but never reverses on odd blocks. What is the cost?',
      [
        'The `r` end resets to the start of every block, roughly doubling the moves.',
        'The aggregate stops matching the window.',
        'The block size stops affecting the bound.',
        'Only readability suffers; the complexity is unchanged.'
      ],
      0,
      'Without the snake order, `r` sweeps back across the array for every new block. The reversal lets it continue from the previous block’s end.'
    ),
    q(
      'Why does the Nim winner come from the XOR of all pile sizes?',
      [
        'A non-zero XOR can always be zeroed by reducing one pile; a zero XOR cannot be zeroed at all.',
        'The XOR is the sum modulo 2 of the sizes.',
        'The maximum pile alone is not enough.',
        'Every pile is a power of two.'
      ],
      0,
      'From non-zero XOR, the pile owning the highest XOR bit can be reduced to restore zero; from zero every move creates a non-zero XOR. Zero is exactly the losing position.'
    ),
    q(
      'Misère Nim lets the last mover lose. Which condition flips the verdict compared to normal Nim?',
      [
        'Every pile has size 1: the all-ones parity decides.',
        'The XOR is a power of two.',
        'There are three piles.',
        'No condition: the XOR decides both versions.'
      ],
      0,
      'With all piles at 1 only single stones move, so the side facing an even count wins. Mixed sizes keep the normal-play XOR rule.'
    ),
    q(
      'A constructive task asks for n distinct even-sum integers. Which class of answer trivially satisfies it?',
      [
        'The integers 1..n with any single value nudged by +1.',
        'All values equal to n.',
        'A random permutation of 1..n.',
        'The integers 1..n alone: they already are distinct.'
      ],
      0,
      'Distinctness comes from 1..n and one +1 fixes the sum’s parity, apart from the n = 1 edge. Equal values or a random permutation control neither property.'
    ),
    q(
      'When computing `g(h) = mex(...)` for heaps `0..H` with `m` possible moves in C++, why does allocating `vector<bool> seen(H + 1)` inside the outer loop cause TLE, whereas `seen(m + 1)` stays `O(H · m)`?',
      [
        'At most `m` reachable states exist from `h`, so `mex` is always `<= m`; sizing `seen` to `m + 1` makes each step `O(m)` instead of `O(H)`.',
        'Because `vector<bool>` cannot exceed size `m + 1` in C++20.',
        'Because Grundy numbers are always strictly less than `H / 2`.',
        'Sizing `seen` to `H + 1` skips values greater than `m` and produces wrong answers.'
      ],
      0,
      'A set of at most `m` non-negative integers has `mex <= m`. Ignoring reachable Grundy values `> m` and using a `seen` array of size `m + 1` keeps total time strictly `O(H · m)` instead of `O(H²)`.'
    )
  ],

  // 12_Reference_and_Catalog
  [
    q(
      'Why can a `cerr` debug print be left in a submission that writes to `cout`?',
      [
        'Judges compare `stdout` only; `cerr` is separate.',
        'It interleaves cleanly with `cout` in every checker.',
        'It is always free, so nothing must be removed.',
        'It slows the program by less than 1 ms in total.'
      ],
      0,
      '`cerr` is unbuffered and separate from the compared `stdout`. A few lines are harmless; tight loops should buffer it or remove it.'
    ),
    q(
      'Which expression is the standard bit trick for the next power of two at or above x?',
      [
        '`x |= x >> 1; x |= x >> 2; x |= x >> 4; ... ; x + 1`',
        '`1 << countr_zero(x)`',
        '`-x & x`',
        '`x << 1`'
      ],
      0,
      'The shifts spread every set bit to the right; adding 1 carries out to the next power of two. C++20 wraps the same idea as `bit_ceil(x)`.'
    ),
    q(
      'Which of these is UB that a fast-I/O skeleton does not address?',
      [
        'Multiplying two values of 10⁹ into an `int` accumulator.',
        'Reading stdin with `cin` after `tie(nullptr)`.',
        'Writing `\'\\n\'` to `cout`.',
        'Calling `size()` on an empty vector.'
      ],
      0,
      'Signed overflow past 2³¹−1 is UB and may be optimised wrongly. Reading, newline output, and `size()` on an empty vector are all safe.'
    ),
    q(
      'What is `v[x]` after `int x; cin >> x;` when the read fails (empty input)?',
      [
        'Undefined: the input-failure branch leaves `x` uninitialised.',
        'Zero, because `int` is value-initialised.',
        'A compilation error for an unused variable.',
        'A thrown exception from `operator>>`.'
      ],
      0,
      'A bare `int x;` in a function body is uninitialised. A failed extraction writes nothing, so `v[x]` indexes garbage; initialise or check the stream.'
    ),
    q(
      'Why is `strlen(s.c_str())` avoided inside a tight character loop?',
      [
        '`s.size()` is stored and O(1), while `strlen` rescans until the NUL.',
        '`strlen` needs a trailing NUL that `std::string` no longer keeps.',
        'The two return different types and need a cast.',
        '`strlen` modifies its argument.'
      ],
      0,
      '`s.size()` is a field read; `strlen` walks the string each call, and a scan inside an O(n) loop is O(n²) overall.'
    )
  ]
]
