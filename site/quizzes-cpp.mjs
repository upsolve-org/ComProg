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
    ),
    q(
      'In a Codeforces open-hacking round, why does `unordered_map<int, int>` often receive Time Limit Exceeded on hacked tests even at N = 200,000?',
      [
        'GNU libstdc++ hashes integers with the identity function into fixed prime bucket sizes, letting hackers craft colliding keys that degrade O(N) into O(N²).',
        'Because `unordered_map` uses a balanced red-black tree with a 10x larger constant than `std::map`.',
        'Because `unordered_map` allocates O(N²) memory whenever keys exceed 10^6.',
        'Because C++20 disables hash table rehashing once `size()` passes 100,000.'
      ],
      0,
      'libstdc++’s default `std::hash<int>` is the identity, and its bucket counts are known primes (like 107,897 or 126,271). Multiples of that prime collide into one chain; use `std::map` or a `steady_clock`-seeded `splitmix64` custom hash.'
    ),
    q(
      'During a regular Codeforces round, your solution passes pretests, and 20 minutes later you find an `n = 1` edge-case bug before locking the problem. What is the right action?',
      [
        'Do nothing, because passing pretests guarantees your submission will pass system tests.',
        'Resubmit the fixed solution: it replaces your active submission for system tests at a small 50-point resubmission penalty instead of losing all points on system tests or a hack.',
        'Lock the problem first so no one can hack you while you rewrite it.',
        'Wait until system tests finish and then submit the fix during the hacking phase.'
      ],
      1,
      'Before locking, resubmitting replaces your scored submission at a 50-point penalty (plus time decay), saving the bulk of the problem’s points from a certain system-test failure or hack.'
    ),
    q(
      'Why should you compile locally with `-fsanitize=address,undefined` (ASan + UBSan) when a C++20 solution passes samples locally yet gets Wrong Answer or Runtime Error on the judge?',
      [
        'Because `-fsanitize=address,undefined` automatically fixes signed integer overflows at runtime.',
        'Because Codeforces compiles all submissions with `-fsanitize=address,undefined` by default.',
        'Out-of-bounds `vector` indexing, signed overflow, and uninitialized reads are Undefined Behavior that can look harmless locally; ASan and UBSan trap them immediately with the exact failing line.',
        'Because ASan speeds up `std::sort` and `vector::push_back` by 2x during stress testing.'
      ],
      2,
      'Undefined Behavior often produces seemingly valid answers on one machine and crashes or corrupts memory on the judge. Compiling local stress tests with ASan and UBSan catches memory and overflow bugs on the first failing run.'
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
    ),
    q(
      'In C++20, a loop appends N = 200,000 elements to `vector<int> v` without `v.reserve(n)` versus calling `v.reserve(n)` upfront. What is true about their complexity and behavior?',
      [
        'Without `reserve(n)`, `push_back` runs in O(N²) total time.',
        'Both run in O(N) amortized time due to geometric growth, but `reserve(n)` eliminates repeated reallocations, element moves, and pointer/iterator invalidations.',
        '`reserve(n)` initializes all `n` elements to `0` so you can immediately write `v[i] = x`.',
        '`reserve(n)` caps the vector so pushing a `(n + 1)`-th element throws `std::out_of_range`.'
      ],
      1,
      '`vector` doubles capacity on growth, keeping `N` pushes O(N) amortized. Calling `reserve(n)` avoids multiple heap copies and keeps references valid up to `n` pushes (without changing `v.size()`, unlike `resize(n)`).'
    ),
    q(
      'A C++20 complete-search solver enumerates all permutations of a vector `p` with `do { ... } while (next_permutation(p.begin(), p.end()));`. What bug occurs if you forget `sort(p.begin(), p.end())` beforehand?',
      [
        '`next_permutation` enters an infinite loop on unsorted input.',
        '`next_permutation` only advances lexicographically toward the descending order, so starting unsorted silently skips every permutation lexicographically smaller than the initial `p`.',
        '`next_permutation` refuses to compile unless `p` is already sorted.',
        'It visits duplicate permutations twice even when all elements are distinct.'
      ],
      1,
      '`std::next_permutation` transforms `p` into the next greater lexicographical permutation and returns `false` once `p` is descending. Sorting `p` ascending first guarantees every distinct permutation is visited.'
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
    ),
    q(
      'When maximizing a strictly unimodal discrete function `f(x)` over integers `[lo, hi]` in C++20, why is binary searching the smallest `x` with `f(x) >= f(x + 1)` often cleaner and faster than 3-way ternary search?',
      [
        'Comparing adjacent values `f(mid) >= f(mid + 1)` halves the interval each step (2 evaluations per halving instead of shrinking by 2/3) and avoids `hi - lo <= 2` probe collisions.',
        'Because C++20 forbids dividing `(hi - lo)` by `3` inside a `while` loop.',
        'Because adjacent-slope binary search still works on arbitrary non-unimodal functions with multiple peaks.',
        'Because `f(mid) >= f(mid + 1)` requires only one evaluation of `f` per iteration.'
      ],
      0,
      'For discrete unimodal functions, the discrete derivative `f(x + 1) - f(x)` is monotonic (`> 0` before the peak, `<= 0` at/after the peak). Binary searching that threshold halves `[lo, hi]` cleanly with fewer total `f` calls.'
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
    ),
    q(
      'To count pairs `(i, j)` with `i < j` and `a[i] + a[j] <= S` in a sorted `vector<long long> a`, when `a[l] + a[r] <= S` holds, why do we add `r - l` to `ans` and increment `l++` instead of adding `1`?',
      [
        'Because `a` is sorted, `a[l] + a[r] <= S` implies `a[l] + a[k] <= S` for EVERY `k` in `[l + 1 .. r]`, counting all `r - l` valid pairs with left endpoint `l` in O(1) before advancing `l`.',
        'Because `r - l` counts all pairs strictly between `l` and `r`, excluding `(l, r)` itself.',
        'Adding `1` and incrementing `l++` gives the exact same total when `a` has distinct values.',
        'Because `r` is never decremented after `a[l] + a[r] <= S` holds once.'
      ],
      0,
      'Since `a[l + 1] <= ... <= a[r]`, once `a[l] + a[r] <= S`, every index `k` from `l + 1` to `r` also pairs validly with `l`. Adding `r - l` counts all of them at once and moves `l` forward in O(n) total time.'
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
    ),
    q(
      'Each job `i` takes 1 unit of time, must finish by deadline `d_i`, and pays profit `p_i`. Why does sorting jobs by ascending `d_i`, pushing `p_i` into a min-heap `priority_queue<int, vector<int>, greater<int>>`, and popping whenever `(int)pq.size() > d_i` maximize total profit?',
      [
        'Whenever more than `d_i` jobs are chosen by deadline `d_i`, popping the minimum profit performs an optimal greedy exchange, retaining the highest-profit feasible subset at every prefix.',
        'Because a min-heap always executes the job with the smallest profit first.',
        'Because sorting by ascending `d_i` guarantees `(int)pq.size()` can never exceed `d_i` by more than 2.',
        'Using a max-heap instead of a min-heap produces the exact same subset of jobs.'
      ],
      0,
      'At most `d_i` unit-time jobs can be scheduled by time `d_i`. Adding each job’s profit and evicting the least profitable job whenever capacity `d_i` is exceeded maintains the optimal profit matroid basis in O(n log n).'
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
    ),
    q(
      'In a C++20 DSU that stores negative component sizes at roots (`vector<int> parent(n, -1)`), what happens if `unite(int a, int b)` omits `if (a == b) return false;` after `a = find(a); b = find(b);`?',
      [
        'Nothing breaks because merging a component with itself leaves `parent[a]` unchanged.',
        '`parent[a] += parent[b]` doubles the stored negative size and `parent[b] = a` overwrites `parent[a]` with `a >= 0`, creating a self-loop that makes the next `find(a)` infinite-loop.',
        'It only fails when `a == 0` because `-0` equals `0`.',
        'It causes a compile-time error because `a` and `b` alias the same index.'
      ],
      1,
      'When `a == b`, executing `parent[b] = a` replaces the negative root marker with the non-negative index `a`. The next `while (parent[x] >= 0) x = parent[x]` loops forever on `x = a`.'
    ),
    q(
      'In a bipartite-checking DSU storing `parity[x]` (XOR distance from `x` to `parent[x]`), how must path compression inside `find(x)` update `parity[x]`?',
      [
        'Set `parity[x] = 0` whenever `parent[x]` is updated to the root.',
        'Recursively compress `int p = parent[x]; int r = find(p);` then update `parity[x] ^= parity[p]; parent[x] = r;` so `parity[x]` stays the exact XOR distance to root `r`.',
        'Add `parity[p]` modulo 3 before setting `parent[x] = r`.',
        'Path compression cannot be used with parity DSU because XOR is not associative.'
      ],
      1,
      'Before re-attaching `x` directly to `r`, `parity[p]` already holds the XOR distance from `p` to `r`. XORing `parity[x] ^= parity[p]` preserves the exact edge-parity path from `x` to `r` in O(alpha(n)).'
    ),
    q(
      'Why must a recursive C++20 Segment Tree over `n` elements allocate `vector<long long> tree(4 * n)` instead of `2 * n` when `n` is not a power of two?',
      [
        'Splitting `[lo, hi)` at `(lo + hi) / 2` can place leaves at depth `ceil(log₂ n) + 1`; with `P = 2^ceil(log₂ n) < 2n`, the largest node index `2v + 1` can reach nearly `4n`, causing out-of-bounds writes in a `2 * n` array.',
        'Because `std::vector` wastes half its elements when indexed from `1` instead of `0`.',
        'Because every internal node in a recursive Segment Tree has four children.',
        'A `2 * n` vector is safe for recursive trees as long as `n` is even.'
      ],
      0,
      'Unlike an iterative `2 * n` tree that packs leaves contiguously at `[n, 2n)`, a top-down recursive tree leaves gaps in its heap numbering when `n` is not a power of 2. Sizing to `4 * n` guarantees every `2v + 1` stays in bounds.'
    ),
    q(
      'In a C++20 iterative Segment Tree for Maximum Subarray Sum (`struct Node { long long sum, pref, suff, best; }`), why does clamping `make_leaf(x)` with `max(0LL, x)` and using identity `{0, 0, 0, 0}` fail when the problem requires a NON-EMPTY subarray?',
      [
        'Because `max(0LL, x)` overflows `long long` when `x` is negative.',
        'On an all-negative range like `[-5, -2, -8]`, clamping at `0` returns `0` (the empty subarray) instead of `-2`; non-empty queries must keep `x` in leaves and use `-INF` (or an empty flag) for the identity.',
        'Because `merge_node` becomes commutative when leaves are negative.',
        'It only fails when the query range `[l, r)` has length 1.'
      ],
      1,
      'Allowing `0` in `make_leaf` implicitly allows choosing an empty subarray. When non-empty subarrays are mandatory, leaf values stay `{x, x, x, x}` and the neutral identity must not clamp negative best answers to `0`.'
    ),
    q(
      'In C++20, you maintain a monotonic decreasing `deque<int> dq` of indices to find the maximum of every length-`k` window ending at index `i`. Which front-eviction condition is exact before reading `a[dq.front()]`?',
      [
        '`while (!dq.empty() && dq.front() < i - k) dq.pop_front();`',
        '`while (!dq.empty() && dq.front() <= i - k) dq.pop_front();`',
        '`while (!dq.empty() && dq.front() <= i - k + 1) dq.pop_front();`',
        '`if (dq.size() > k) dq.pop_front();`'
      ],
      1,
      'The length-`k` window ending at `i` is `[i - k + 1 .. i]`, so index `i - k` has just fallen out of the window. Using `<= i - k` evicts it cleanly, whereas `< i - k` keeps a `k + 1`-element window and `dq.size() > k` fails when elements were popped from the back.'
    ),
    q(
      'To sum `min(a[l..r])` over all subarrays of `vector<long long> a` (which may have duplicates) using monotonic stacks for previous and next smaller elements, why must one side use strict `<` and the other use non-strict `<=`?',
      [
        'Using `<` on both sides double-counts subarrays containing duplicate minimums, while using `<=` on both skips them; asymmetric `<` on the left and `<=` on the right assigns every subarray a unique leftmost minimum.',
        'Because C++20 `std::stack` cannot compare equal integers with `<` twice.',
        'Using `<` on both sides only causes overflow when `n > 100,000`.',
        'Both sides must use strict `<` so duplicate elements contribute equally.'
      ],
      0,
      'If `a = [2, 2]`, symmetric strict `<` lets both indices claim the subarray `[0..1]` (double-counting it), while symmetric `<=` lets neither claim it. Breaking ties by leftmost index (`<` left, `<=` right) partitions all subarrays cleanly.'
    ),
    q(
      'Why does replacing `less<int>` with `less_equal<int>` in GNU PBDS `__gnu_pbds::tree` to allow duplicates silently break `s.erase(x)` and `s.find(x)`?',
      [
        'A balanced BST treats keys as equivalent iff `!cmp(a, b) && !cmp(b, a)`. With `less_equal`, `cmp(x, x)` is `true`, violating strict weak ordering so `find(x)` always returns `end()` and `erase(x)` does nothing.',
        'Because `less_equal<int>` causes a compilation error inside `tree_order_statistics_node_update`.',
        'Because `less_equal<int>` sorts elements in descending order and reverses `find_by_order`.',
        'It only fails when inserting negative numbers into the PBDS tree.'
      ],
      0,
      'Strict weak ordering requires irreflexivity (`cmp(x, x) == false`). Using `less_equal` breaks key equivalence and swaps `lower_bound`/`upper_bound`; store `pair<long long, int>` with a unique `uid++` and strict `less<>` instead.'
    ),
    q(
      'When building a C++20 Sparse Table for `n = 200,000`, why is laying out dimensions as `st[k][i]` (level first, array index second) noticeably faster than `st[i][k]`?',
      [
        'Each build level scans `i = 0 .. n - (1 << k)` linearly, so `st[k][i]` accesses contiguous cache lines, whereas `st[i][k]` strides across separate rows and triggers heavy cache misses.',
        'Because `st[i][k]` allocates twice as many bytes as `st[k][i]`.',
        'Because `__lg(r - l)` only indexes the first dimension of a 2D `std::vector`.',
        'Because `st[i][k]` changes the build complexity from O(n log n) to O(n²).'
      ],
      0,
      'Row-major memory layout makes the innermost index contiguous. Since building level `k` reads `st[k - 1][i]` and `st[k - 1][i + half]` across increasing `i`, placing `i` second maximizes CPU cache locality.'
    ),
    q(
      'In a C++20 lazy segment tree for range-add and range-sum with `n = 200,000` and updates up to `10^9`, what bug hides in `tree[node] += (r - l) * delta;` when `l`, `r`, and `delta` are `int`?',
      [
        'Nothing fails because `tree[node]` is `long long`, so C++ widens `(r - l) * delta` before multiplying.',
        '`(r - l) * delta` is computed in 32-bit signed `int` BEFORE converting to `long long`, overflowing `INT_MAX` whenever `(r - l) * delta > 2.14 · 10^9` (Undefined Behavior).',
        'It only fails when `delta` is negative.',
        'The compiler rejects adding an `int` product to a `long long` vector element.'
      ],
      1,
      'C++ evaluates `(r - l) * delta` using the types of its operands (`int * int -> int`) before widening for `+=`. Cast `1LL * (r - l) * delta` or type `delta` as `long long` so the multiplication stays 64-bit.'
    ),
    q(
      'A C++20 persistent segment tree handles `n = 200,000` elements and `q = 200,000` point updates. Roughly how many nodes are created in total, and why does `nodes.reserve(...)` matter?',
      [
        'Only `2 * n = 400,000` nodes are created, so memory is negligible.',
        'Build allocates `~2n` nodes and each update allocates `ceil(log₂ n) + 1 ≈ 19` nodes along one path (~4.2M nodes total); reserving upfront prevents `vector` doubling from spiking peak RAM past a 256 MB limit.',
        'Each update copies all `4 * n` nodes, creating `8 · 10^10` nodes.',
        'Reserving is only needed to avoid `std::out_of_range` exceptions.'
      ],
      1,
      'Path copying creates `~2n + q * (ceil(log₂ n) + 1)` nodes (~4.2 million structs, ~50–65 MB). Without `reserve`, `vector` capacity doubling can momentarily request 2x–3x peak memory during reallocation and cause MLE.'
    ),
    q(
      'In a C++20 treap, why does assigning random priorities with `rand()` instead of `mt19937` cause silent performance degradation on Windows/MinGW judges?',
      [
        'On Windows/MinGW, `RAND_MAX` is only `32767` (15 bits), producing massive priority collisions across 200,000 nodes that hurt balance; `mt19937` supplies full 32-bit uniform priorities.',
        'Because `rand()` returns negative numbers on 64-bit compilers.',
        'Because `rand()` runs in O(log n) time per call.',
        'Because C++20 removed `rand()` from `<bits/stdc++.h>`.'
      ],
      0,
      'With only 32,768 distinct `rand()` values, a 200,000-node treap suffers heavy priority ties and skewed heap comparisons. `mt19937` (or `mt19937_64`) gives clean 32/64-bit uniform priorities across every platform.'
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
    ),
    q(
      'In C++20 Subset Sum with `N <= 1000` weights summing to `S <= 200,000`, why does `bitset<200001> dp; dp[0] = 1; for (int w : a) dp |= (dp << w);` run in ~1 ms instead of TLE?',
      [
        '`std::bitset` packs 64 booleans per 64-bit CPU word and shifts/ORs whole words at once in O(N · S / 64) instructions, cutting 2 · 10^8 scalar iterations down to ~3 · 10^6 word ops.',
        'Because `std::bitset` compresses consecutive `1` bits using run-length encoding.',
        'Because `dp << w` runs in O(1) independent of the bitset size.',
        'Because `bitset<200001>` executes across multiple CPU threads automatically.'
      ],
      0,
      'Packing 64 reachable-sum flags into each `uint64_t` word turns the inner loop over `S` into tight word-level bitwise shifts and ORs, giving a massive ~64x constant-factor speedup over `vector<char>`.'
    ),
    q(
      'On an `H × W` grid with possibly negative cell weights, you want the MAXIMUM-sum right/down path from `(0, 0)` to `(H - 1, W - 1)`. Why does initializing `vector<vector<long long>> dp(H, vector<long long>(W, 0))` give Wrong Answer?',
      [
        'Unreachable states or empty transitions initialized to `0` beat negative path sums inside `max(...)`; initialize unreachable cells to `-INF` (e.g. `-4e18`) and set only `dp[0][0] = grid[0][0]`.',
        'Because `std::max` cannot compare two negative `long long` values.',
        'Because initializing to `0` causes `dp[0][0]` to overflow on negative grids.',
        'It only fails when `H != W`.'
      ],
      0,
      'Zero is larger than every negative path sum. If any unvisited or out-of-bounds cell holds `0`, `max` picks `0` over the real negative path; initializing the table to `-4e18` ensures only genuine paths from `(0, 0)` propagate.'
    ),
    q(
      'On a `1000 × 1000` grid counting paths modulo `MOD = 1\'000\'000\'007`, a learner writes `dp[r][c] = (dp[r - 1][c] + dp[r][c - 1]) % MOD;` using `vector<vector<int>> dp`. Does `dp[r - 1][c] + dp[r][c - 1]` overflow 32-bit `int`?',
      [
        'Yes, because `1000 × 1000` paths exceed `INT_MAX` immediately.',
        'No: both terms lie in `[0, MOD - 1]`, so their sum is at most `2 · 10^9 + 12 < INT_MAX` (`2.147 · 10^9`), though summing 3+ residues or multiplying would overflow `int`.',
        'Yes, because `MOD` itself does not fit in a signed 32-bit `int`.',
        'No, because C++20 automatically widens `int + int` to `long long` before `%`.'
      ],
      1,
      'Two residues modulo `10^9 + 7` sum to at most `2,000,000,012`, safely below `2,147,483,647`. However, adding three residues at once or multiplying two residues immediately overflows `int`.'
    ),
    q(
      'In C++20 O(N log N) LIS using `vector<int> tails`, what changes when you replace `lower_bound(tails.begin(), tails.end(), x)` with `upper_bound(tails.begin(), tails.end(), x)`?',
      [
        '`lower_bound` finds the first element `>= x` (Strictly Increasing Subsequence), whereas `upper_bound` finds the first element `> x` (Longest Non-Decreasing Subsequence allowing equal elements).',
        '`upper_bound` computes the Longest Strictly Decreasing Subsequence instead.',
        '`upper_bound` breaks the O(N log N) time bound and becomes O(N²).',
        'Both return the exact same iterator unless the array contains negative values.'
      ],
      0,
      'With `lower_bound`, an equal value `x` overwrites the existing `x` in `tails` so equal elements cannot chain. With `upper_bound`, `x` is placed strictly past existing `x`s, allowing equal values in the subsequence.'
    ),
    q(
      'Why does the `tails` vector in C++20 O(N log N) LIS NOT necessarily contain a valid LIS at the end, and how do you reconstruct an actual LIS?',
      [
        'Later smaller values overwrite earlier positions in `tails` out of index order; store element indices in `tailIdx[len]` and record `prev[i] = tailIdx[pos - 1]`, then backtrack from `tailIdx.back()`.',
        'Because `tails` stores values in descending order and only needs `reverse(tails.begin(), tails.end())`.',
        'Because `tails.size()` can be smaller than the true LIS length.',
        'Reconstructing an actual LIS is impossible in O(N log N) and requires O(N²) DP.'
      ],
      0,
      'On `[10, 20, 5]`, `tails` ends as `[5, 20]`, which is not a valid subsequence because `5` appeared after `20`. Storing each tail’s original index and a `prev[]` parent pointer reconstructs a true LIS cleanly in O(N).'
    ),
    q(
      'In C++20 Interval DP (`dp[l][r] = min(dp[l][r], dp[l][k] + dp[k + 1][r] + cost)`), what goes wrong if you iterate `for (int l = 0; l < n; ++l) for (int r = l + 1; r < n; ++r)` instead of ascending length (or descending `l`)?',
      [
        'Computing `dp[l][r]` reads `dp[k + 1][r]` with `k + 1 > l`, which has NOT been computed yet in an ascending-`l` loop, reading uninitialized `0` or `INF` values.',
        'It visits every interval twice and doubles the answer.',
        'It goes out of bounds at `r = n`.',
        'It computes the exact same table, just with worse cache locality.'
      ],
      0,
      'Sub-interval `[k + 1, r]` has strictly larger left endpoint `k + 1 > l` and strictly smaller length than `[l, r]`. Iterating `len` ascending (or `l` descending from `n - 1` down to `0`) ensures every dependency is finalized first.'
    ),
    q(
      'In a C++20 minimization Interval DP (`dp[l][r] = min(dp[l][r], dp[l][k] + dp[k + 1][r] + cost)`), why is `const long long INF = LLONG_MAX;` a dangerous sentinel?',
      [
        'Because `LLONG_MAX` cannot be stored inside `vector<vector<long long>>`.',
        'Adding `dp[l][k] + dp[k + 1][r]` when either state is `LLONG_MAX` overflows signed `long long` into a huge negative value (UB), which `min` then wrongly picks; use `4e18` (or `1e18`) instead.',
        'Because `std::min` ignores `LLONG_MAX` values.',
        'It only fails when `cost` is `0`.'
      ],
      1,
      'With `INF = LLONG_MAX`, adding even `1` wraps around via signed overflow (Undefined Behavior). Choosing `const long long INF = 4e18` leaves room to add two `INF` values safely below `9.22 · 10^18`.'
    ),
    q(
      'In C++20 Tree DP for Maximum Independent Set (`dp[u][0]` = `u` not picked, `dp[u][1]` = `u` picked), why does `dp[u][0]` accumulate `max(dp[v][0], dp[v][1])` over children `v` while `dp[u][1]` accumulates only `dp[v][0]`?',
      [
        'If `u` is picked, no adjacent child `v` can be picked (forcing `dp[v][0]`); if `u` is not picked, every child `v` is free to choose its own optimum `max(dp[v][0], dp[v][1])`.',
        'Because picking `u` forces all children `v` to be picked as well.',
        'Because `dp[u][0]` and `dp[u][1]` must always sum to `n`.',
        'Because `dp[v][1]` is always strictly smaller than `dp[v][0]`.'
      ],
      0,
      'In an independent set, no edge may have both endpoints selected. Including `u` forbids selecting any child `v`, while excluding `u` decouples every child subtree so each contributes `max(dp[v][0], dp[v][1])`.'
    ),
    q(
      'In C++20 Bitmask DP iterating over all submasks of `mask`, why does `for (int sub = mask; sub >= 0; sub = (sub - 1) & mask)` cause an infinite loop?',
      [
        'Because `(sub - 1) & mask` skips odd submasks and stalls at `sub = 1`.',
        'When `sub == 0`, `(0 - 1) & mask` evaluates to `(-1) & mask == mask` (which is `>= 0`), resetting `sub` back to `mask` forever; stop at `sub > 0` and handle `0` separately if needed.',
        'Because bitwise `&` has lower precedence than `=` in C++20.',
        'Because `sub` overflows `int` when `mask == 0`.'
      ],
      1,
      'In two’s complement, `-1` has all bits set, so `(-1) & mask == mask >= 0`. That makes the loop condition `sub >= 0` stay true forever; loop `for (int sub = mask; sub > 0; sub = (sub - 1) & mask)` instead.'
    ),
    q(
      'When computing `long long ans = (countUpTo(R) - countUpTo(L - 1)) % MOD;` in C++20 Digit DP where `countUpTo` returns values in `[0, MOD - 1]`, what bug occurs when `countUpTo(R) < countUpTo(L - 1)`?',
      [
        'C++ `%` preserves the negative sign of the dividend, returning a negative answer in `[-(MOD - 1), -1]`; always normalize via `((countUpTo(R) - countUpTo(L - 1)) % MOD + MOD) % MOD`.',
        'C++20 automatically wraps negative `% MOD` results into `[0, MOD - 1]`.',
        'It throws a runtime exception because `R >= L - 1` implies `countUpTo(R) >= countUpTo(L - 1)` even after `% MOD`.',
        'It always produces `0` whenever `countUpTo(R) < countUpTo(L - 1)`.'
      ],
      0,
      'Even though the true count up to `R` is `>=` the count up to `L - 1`, reducing both modulo `MOD` can make `countUpTo(R) < countUpTo(L - 1)`. Because C++ `%` keeps negative signs, adding `MOD` before `% MOD` is mandatory.'
    ),
    q(
      'In C++20 binary matrix exponentiation `matPow(Matrix A, long long e)`, what MUST the accumulator matrix `res` be initialized to before the exponentiation loop?',
      [
        'The all-zeros matrix so `res = res * A` starts cleanly.',
        'The all-ones matrix because `1` is the scalar multiplicative identity.',
        'The `k × k` identity matrix (`res[i][i] = 1`, off-diagonals `0`), so `matPow(A, 0) == I` and `I * A == A`.',
        'A copy of `A` itself, even when `e == 0`.'
      ],
      2,
      'For matrix multiplication, only the identity matrix `I` satisfies `I * A = A * I = A`. Initializing `res` to all-zeros leaves every power zero, and initializing to all-ones multiplies rows by sums instead of preserving `A`.'
    ),
    q(
      'In C++20 Divide-and-Conquer DP (`solve(l, r, optL, optR)`), why does scanning `k` across `[optL, min(mid - 1, optR)]` for each `mid = (l + r) / 2` run in O(N log N) per layer rather than O(N²)?',
      [
        'Because `optR - optL` is always at most `2` at every recursion level.',
        'Across all sibling calls at any single recursion depth, the intervals `[optL, optR]` partition `[0, N - 1]` with only single-endpoint overlap `opt`, so each depth does O(N) total work over O(log N) depths.',
        'Because `solve` caches `dp[mid]` in a hash table so each `k` is evaluated once globally.',
        'Because `min(mid - 1, optR)` forces the loop to execute at most `log₂ N` iterations.'
      ],
      1,
      'Splitting `[optL, optR]` at `opt` into `[optL, opt]` and `[opt, optR]` means the sum of `(optR - optL + 1)` across an entire recursion depth is at most `N + 2^depth = O(N)`, yielding `O(N log N)` per DP layer.'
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
    ),
    q(
      'In C++20 multi-source BFS on an `H × W` grid (finding each cell’s distance to the nearest of `k` exits), why push ALL `k` exits with `dist = 0` into one `queue` upfront instead of running `k` separate BFS calls?',
      [
        'Seeding all `k` exits at distance `0` visits every cell at most once in O(H · W) total time, whereas `k` separate BFS traversals take O(k · H · W) and TLE when `k = O(H · W)`.',
        'Because running `k` separate BFS calls cannot compute the minimum distance across exits.',
        'Because `std::queue` requires at least `k` initial elements to stay O(1) per push.',
        'Because multi-source BFS reduces memory from O(H · W) to O(k).'
      ],
      0,
      'With all `k` sources pushed at layer `0`, the queue expands simultaneously in non-decreasing distance waves, guaranteeing the first time any cell is reached gives its exact distance to the nearest exit in O(H · W).'
    ),
    q(
      'In C++20 0-1 BFS with `deque<int> dq`, why must you guard edge relaxations with `if (dist[u] + w < dist[v])` instead of a simple `vector<bool> visited` array?',
      [
        'A vertex `v` can first be reached via a weight-1 edge (pushed to the back) and later reached via a weight-0 edge with strictly smaller distance (pushed to the front); `visited` would wrongly reject the shorter path.',
        'Because `vector<bool>` cannot be resized dynamically inside BFS.',
        'Because 0-1 BFS allows negative edge weights.',
        'Because `deque::push_front` does not work when a `visited` array is present.'
      ],
      0,
      'Unlike unweighted BFS where the first discovery is always optimal, in 0-1 BFS a node pushed to the back via weight `1` can be improved before it is popped by a zero-weight path. Checking `dist[u] + w < dist[v]` allows that improvement.'
    ),
    q(
      'In C++20 DAG longest-path DP computed via Kahn’s topological sort from source `S`, what bug happens if you only push `S` into the initial queue instead of pushing ALL vertices with `indeg[v] == 0`?',
      [
        'Nothing breaks because vertices unreachable from `S` cannot affect paths starting at `S`.',
        'Unreachable zero-indegree vertices with edges into `S`’s descendants never get popped, so those descendants’ `indeg` never drops to `0` and they are never visited; push ALL `indeg == 0` nodes and mark `dp[S] = 0`, others `-INF`.',
        'Pushing only `S` causes `indeg[S]` to become negative.',
        'It only fails when `S` has out-degree `0`.'
      ],
      1,
      'A vertex reachable from `S` may also have incoming edges from vertices unreachable from `S`. Pushing every `indeg[v] == 0` node clears all incoming dependencies while initializing `dp` to `-INF` (except `dp[S] = 0`) ensures only paths from `S` propagate.'
    ),
    q(
      'In C++20 Bellman–Ford with `vector<long long> dist(n, INF)`, why is checking `if (dist[u] != INF && dist[u] + w < dist[v])` essential when negative edges exist?',
      [
        'Without `dist[u] != INF`, an unreachable vertex `u` with `dist[u] == INF` relaxes a negative edge `w = -5` to `INF - 5`, corrupting unreachable distances and even triggering false negative-cycle detections.',
        'Because comparing `INF + w < INF` causes a compiler warning.',
        'Because `dist[u] == INF` only happens for the source vertex `S`.',
        'Checking `dist[u] != INF` is only needed on the final `n`-th iteration.'
      ],
      0,
      'If `u` is unreachable from `S` (`dist[u] == INF`) and edge `(u, v)` has `w < 0`, then `INF + w < INF` evaluates to `true`, letting unreachable negative edges relax endlessly and masquerade as reachable negative cycles.'
    ),
    q(
      'In C++20 Floyd–Warshall with `dist[i][j] = INF` for missing edges, why should you guard the inner update with `if (dist[i][k] < INF && dist[k][j] < INF)` before writing `dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])`?',
      [
        'It prevents `INF + INF` from overflowing signed `long long` and stops unreachable `INF + (negative weight)` paths from falsely relaxing into `INF - c`.',
        'Because `std::min` is undefined when both arguments equal `INF`.',
        'Because skipping the check changes Floyd–Warshall from O(V³) to O(V⁴).',
        'Only to avoid relaxing self-loops `dist[i][i]`.'
      ],
      0,
      'Guarding both subpaths guarantees you only combine genuine reachable paths, preventing both `INF + INF` signed overflow and unreachable pairs dropping below `INF` via negative weights.'
    ),
    q(
      'In C++20 Kruskal’s algorithm for Minimum Spanning Tree, why must the total weight use `long long` and why check `used == n - 1` at the end?',
      [
        'Up to `n - 1` edges of weight `10^9` sum to `10^14` (overflowing `int`), and `used == n - 1` verifies the graph is connected so a spanning tree actually exists.',
        'Because `std::sort` only works on edges whose weights are `long long`.',
        'Because a spanning tree of `n` vertices can sometimes have `n` edges.',
        'Checking `used == n - 1` is unnecessary because DSU automatically throws on disconnected graphs.'
      ],
      0,
      'At `n = 200,000` and `w <= 10^9`, the MST weight reaches `2 · 10^14`, far past 32-bit `int`. Counting accepted merges and checking `used == n - 1` also catches disconnected inputs cleanly.'
    ),
    q(
      'In C++20 Kruskal’s algorithm over `struct Edge { int u, v; long long w; };`, why must the sort comparator return `a.w < b.w` rather than `a.w <= b.w`?',
      [
        'Returning `a.w <= b.w` only slows `std::sort` down slightly without affecting correctness.',
        'Returning `a.w <= b.w` violates strict weak ordering (claiming equal-weight edges both precede each other), which causes Undefined Behavior and out-of-bounds crashes in `std::sort`.',
        'Returning `a.w < b.w` ensures the MST is always unique even when edge weights tie.',
        'C++20 forbids `<=` inside lambda comparators passed to `std::sort`.'
      ],
      1,
      '`std::sort` requires a strict weak ordering (`cmp(x, x) == false`). Using `<=` breaks introsort’s partition loop invariants on equal edge weights and can walk off the end of the `vector` and segfault.'
    ),
    q(
      'In C++20 Tarjan’s bridge finder on an undirected multigraph (allowing parallel edges between `u` and `v`), why does `if (v == parent) continue;` produce Wrong Answer?',
      [
        'When two parallel edges connect `u` and `v`, the second copy provides a cycle so neither edge is a bridge; filtering by vertex `v == parent` skips BOTH copies and falsely marks the edge as a bridge. Filter by `edgeId == parentEdgeId` instead.',
        'Because parallel edges are never stored in C++ adjacency lists.',
        'Because `if (v == parent) continue;` only fails on directed graphs.',
        'Because filtering by `v == parent` causes an infinite DFS loop.'
      ],
      0,
      'Only the exact incoming tree edge should be ignored when walking back to `parent`. Tracking `(neighbor, edgeId)` and skipping `edgeId == parentEdgeId` lets any parallel edge update `low[u] = min(low[u], tin[v])` properly.'
    ),
    q(
      'In C++20 Tarjan’s DFS for articulation points and bridges, why must a back-edge `(u, v)` to an already-visited ancestor update `low[u] = min(low[u], tin[v])` instead of `low[u] = min(low[u], low[v])`?',
      [
        'Because `low[v]` is not initialized until after `dfs(v)` finishes.',
        'While `low[v]` happens to work for bridges, for articulation points it can pull `low[u]` past an ancestor cut vertex via an unrelated cycle, breaking `low[child] >= tin[v]`; `tin[v]` stays exact for both.',
        'Because `tin[v]` is always strictly smaller than `low[v]`.',
        'Both `tin[v]` and `low[v]` give identical articulation points on every undirected graph.'
      ],
      1,
      'The formal definition of `low[u]` allows climbing at most ONE back-edge from `u`’s subtree, which lands at `tin[v]`. Using `low[v]` lets `u` piggyback on a second back-edge leaving ancestor `v`, falsely hiding cut vertex `v`.'
    ),
    q(
      'In C++20 Tarjan’s single-pass SCC algorithm, why MUST you check `if (onStack[v])` before executing `low[u] = min(low[u], tin[v])` on an already-visited neighbor `v`?',
      [
        'A visited vertex `v` that is NOT on the stack belongs to an already-popped SCC (a cross-edge); relaxing `low[u]` with `tin[v]` leaks `u` into that finished SCC and corrupts component boundaries.',
        'Because `tin[v]` is reset to `-1` as soon as `v` leaves the stack.',
        'Because `onStack[v]` is only `false` for vertices that have not been visited yet.',
        'Without `onStack[v]`, Tarjan’s algorithm fails to terminate on DAGs.'
      ],
      0,
      'In a directed graph, an edge `(u, v)` to a visited vertex `v` outside the current stack cannot return to `u` (since `v`’s SCC is already closed). Ignoring off-stack cross-edges preserves exact SCC detection.'
    ),
    q(
      'In C++20 Hierholzer’s algorithm, after the iterative DFS stack pushes each vertex onto `answer` once it runs out of unused edges, why must you call `reverse(answer.begin(), answer.end())` before outputting a directed Eulerian path?',
      [
        'Hierholzer’s algorithm appends vertices in post-order (from the final sink backward to the starting vertex), so reversing `answer` restores the exact forward traversal order of directed edges.',
        'Because `std::stack` cannot store vertices in forward order.',
        'Reversing is only needed when the graph has self-loops.',
        'Because `answer` starts with the highest-numbered vertex instead of vertex `1`.'
      ],
      0,
      'The first vertex to run out of outgoing edges is the end of the Eulerian trail, so `answer` records vertices from sink back to source. Calling `reverse` restores the valid forward directed trail.'
    ),
    q(
      'After C++20 Dinic’s algorithm finishes with no augmenting path from `S` to `T`, how do you recover the vertices on the `S`-side of a minimum `S–T` cut in O(V + E)?',
      [
        'Take all vertices with `level[v] != -1` from the final BFS: they are exactly the vertices reachable from `S` via edges with positive residual capacity, and original edges leaving this set form a minimum cut.',
        'Take all vertices with `at[v] == 0`.',
        'Take all vertices whose original capacity into `T` is `0`.',
        'Run Kruskal’s MST on the residual graph after Dinic terminates.'
      ],
      0,
      'By the Max-Flow Min-Cut Theorem, when Dinic’s final BFS cannot reach `T`, the reachable set `{v : level[v] != -1}` has every outgoing original edge saturated and every incoming reverse edge empty, forming an exact minimum cut.'
    ),
    q(
      'In C++20 offline dynamic connectivity where edges arrive as `+ u v` and leave as `- u v`, why should you store normalized keys `minmax(u, v)` in `map<pair<int, int>, int> since`?',
      [
        'An undirected edge added as `+ 3 7` may be removed as `- 7 3`; normalizing to `{min(u, v), max(u, v)}` guarantees the removal matches the open entry in `since` instead of leaving a ghost edge active.',
        'Because `std::map<pair<int, int>, int>` refuses to insert pairs where `first > second`.',
        'Because `minmax(u, v)` reduces `std::map` lookup from O(log Q) to O(1).',
        'Normalizing is only required when `u == v`.'
      ],
      0,
      'Without canonicalizing undirected pairs with `minmax(u, v)`, `{3, 7}` and `{7, 3}` are distinct map keys, causing `- 7 3` to miss `{3, 7}` and corrupting edge lifetimes in the time segment tree.'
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
    ),
    q(
      'In C++20 Binary Lifting (`up[k][u]` = `2^k`-th ancestor of `u`), why must `k` be the outer loop (`for (int k = 1; k < LOG; ++k) for (int u = 0; u < n; ++u)`) instead of `u` as the outer loop?',
      [
        '`up[k][u] = up[k - 1][up[k - 1][u]]` reads `up[k - 1]` for an arbitrary ancestor vertex that may have index `> u`, so level `k - 1` must be completely filled for ALL vertices before computing level `k`.',
        'Because putting `u` outside causes signed overflow in `1 << k`.',
        'Both loop orders produce the exact same table, but `k` outside is slightly faster.',
        'Because `up[0][u]` is only computed after `k = 1` finishes.'
      ],
      0,
      'Vertex numbering in a general tree does not guarantee `parent[u] < u`. Filling level `k - 1` across every vertex `0..n-1` first guarantees `up[k - 1][up[k - 1][u]]` is already computed for any ancestor index.'
    ),
    q(
      'In a C++20 Heavy-Light Decomposition where the second DFS visits `heavy[u]` BEFORE all light children, what dual invariant holds for the assigned Euler positions `pos[]`?',
      [
        'Every heavy chain occupies one contiguous interval `[pos[top[u]], pos[u]]` AND every subtree of `u` still occupies one contiguous interval `[pos[u], pos[u] + sz[u] - 1]`.',
        'Every light edge connects adjacent indices `pos[u]` and `pos[u] + 1`.',
        'Vertices are sorted in strictly increasing order of `depth[u]`.',
        'Subtree queries stop working once heavy children are visited first.'
      ],
      0,
      'Visiting `heavy[u]` first is still a valid DFS preorder traversal, so every subtree remains contiguous while every heavy chain becomes a consecutive run of `pos` indices—letting one Segment Tree answer both path and subtree queries.'
    ),
    q(
      'In C++20 Centroid Decomposition, why must you recompute `sz[v]` inside the current unremoved component (`!removed[v]`) before walking into any child with `sz[v] > compSize / 2`?',
      [
        'Subtree sizes from the original full tree become stale once earlier centroids split the tree; fresh sizes in the current component guarantee walking into `sz[v] > compSize / 2` stops at a true centroid whose branches are all `<= compSize / 2`.',
        'Because `sz[v]` is overwritten with `-1` when `v` is visited.',
        'Because C++20 requires recomputing `sz[v]` to avoid integer overflow.',
        'You only need to compute `sz[v]` once at the start of `main()` for the whole decomposition.'
      ],
      0,
      'Deleting previous centroids breaks the tree into smaller disconnected components. Recomputing `sz` over the live component ensures `compSize = sz[entry]` and every branch comparison `sz[v] > compSize / 2` reflect the actual remaining subtree.'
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
    ),
    q(
      'In C++20, why is `long long lcm = a / std::gcd(a, b) * b;` strictly safer than `a * b / std::gcd(a, b)` when `a, b <= 10^12` and the true LCM fits in `10^18`?',
      [
        'Multiplying `a * b` first reaches `10^24`, overflowing signed `long long` (`9.22 · 10^18`) into Undefined Behavior before dividing; dividing `a / gcd(a, b)` first is exact and stays within `long long`.',
        'Because `a / std::gcd(a, b)` rounds down while `a * b / std::gcd(a, b)` rounds up.',
        'Because `std::gcd(a, b)` returns `double` in C++20.',
        'Both expressions produce identical results because the compiler reorders division before multiplication.'
      ],
      0,
      'Since `gcd(a, b)` always divides `a` evenly, `a / gcd(a, b)` is exact with no remainder and dramatically shrinks the intermediate operand before multiplying by `b`, preventing overflow whenever `lcm(a, b)` fits in 64 bits.'
    ),
    q(
      'When finding a modular inverse of `a` modulo `m` via Extended Euclidean Algorithm `extgcd(a, m, x, y)` in C++20, `x` can come back negative. How must you normalize `x` into `[0, m - 1]`?',
      [
        '`x % m`, because C++20 `%` always returns a non-negative integer.',
        '`(x % m + m) % m`, because C++ `%` preserves negative signs and adding `m` then reducing `% m` maps any integer into `[0, m - 1]`.',
        '`abs(x) % m`, because `-x` and `x` have the same modular inverse.',
        '`m - x`, because `x` is always strictly between `-m` and `0`.'
      ],
      1,
      'In C++, `(-3) % 7` evaluates to `-3` rather than `4`, and `abs(x)` changes the residue class (`3 != 4 mod 7`). Computing `(x % m + m) % m` always yields the canonical inverse in `[0, m - 1]`.'
    ),
    q(
      'In a C++20 Segmented Sieve counting primes in `[L, R]` (`R <= 10^12`, `R - L <= 10^6`), you cross out multiples of each prime `p <= sqrt(R)` starting at `max(p * p, ((L + p - 1) / p) * p)`. What bug occurs when `L == 1`?',
      [
        'Division by zero occurs when computing `(L + p - 1) / p`.',
        'Index `0` (representing `1`) is never crossed out because `p * p >= 4`, so `isPrime[0]` stays `true` and wrongly counts `1` as prime unless you explicitly set `if (L == 1) isPrime[0] = false;`.',
        'The prime `2` gets crossed out by mistake when `L == 1`.',
        'Nothing fails because `1` is automatically crossed out by `p = 2`.'
      ],
      1,
      'Every prime `p >= 2` starts marking at `>= max(p * p, L) >= 4`, leaving `1` untouched when `L == 1`. Explicitly marking `1` (and `0` if `L == 0`) as non-prime prevents an off-by-one prime count.'
    ),
    q(
      'What is the classic C++20 operator-precedence bug in `if (mask & (1 << i) == 0)`?',
      [
        '`==` binds tighter than bitwise `&`, so it parses as `mask & ((1 << i) == 0)`, which is always `mask & 0 == 0` (`false`); write `if ((mask & (1 << i)) == 0)` or `if (((mask >> i) & 1) == 0)`.',
        '`<<` binds looser than `==`, so it parses as `(mask & 1) << (i == 0)`.',
        'C++20 refuses to compile bitwise `&` inside an `if` condition.',
        'It only fails when `i == 0`.'
      ],
      0,
      'In C/C++ precedence, relational `==` and `!=` have higher priority than bitwise `&`, `^`, and `|`. Because `(1 << i) == 0` is always `false` (`0`), the condition silently evaluates to `false` for every `mask` and `i`.'
    ),
    q(
      'Why does `__builtin_popcount(x)` return the wrong bit count in C++20 when `x` is a `long long` with bits set at position 32 or above?',
      [
        '`__builtin_popcount` accepts a 32-bit `unsigned int`, silently truncating the upper 32 bits of `x`; use `__builtin_popcountll(x)` or C++20 `std::popcount((unsigned long long)x)`.',
        'Because `__builtin_popcount` counts zero bits instead of one bits on `long long`.',
        'Because `__builtin_popcount` throws an exception on 64-bit integers.',
        'It returns the exact count on 64-bit Linux judges and only fails on 32-bit systems.'
      ],
      0,
      'Even on 64-bit platforms, `unsigned int` is 32 bits wide, so calling `__builtin_popcount` on a 64-bit `long long` drops bits `32..63`. Always use `__builtin_popcountll` or C++20 `<bit>` `std::popcount`.'
    ),
    q(
      'In C++20 quotient grouping over `1 <= i <= n` (`n <= 10^12`), what goes wrong if `left`, `right`, and `q` are declared as `int` instead of `long long`?',
      [
        'Nothing fails because there are at most `2 · 10^6` blocks, which fits in `int`.',
        'When `n > INT_MAX`, `q = n / left` and `right = n / q` overflow 32-bit `int` (truncating or going zero/negative), triggering division by zero or an infinite loop; all three must be `long long`.',
        'Only the final answer overflows; `left`, `right`, and `q` are always `<= sqrt(n)`.',
        'The compiler automatically promotes `left` and `right` to `long long`.'
      ],
      1,
      'Although the number of iterations is `<= 2 · 10^6`, the values of `left`, `right`, and `q` themselves reach `n <= 10^12`, far beyond `2.14 · 10^9`. Keeping all loop indices `long long` prevents truncation and SIGFPE.'
    ),
    q(
      'When merging two congruences in C++20 generalized CRT with moduli up to `10^9` (so `lcm(m1, m2)` reaches `10^18`), why cast intermediate modular multiplications to `__int128`?',
      [
        'Because `std::gcd` only accepts `__int128` arguments when `m1 > 10^9`.',
        'Multiplying two residues near `10^18` modulo `m2 / g` reaches `10^36`, overflowing signed `long long` (`9.22 · 10^18`); casting to `__int128` keeps the product exact before `%`.',
        'Because C++20 forbids taking `%` on `long long` values above `10^12`.',
        'Using `unsigned long long` instead of `__int128` prevents overflow up to `10^36`.'
      ],
      1,
      'Even when both moduli fit in `long long` and their `lcm` fits in `10^18`, multiplying `(r2 - r1) / g` by the modular inverse can reach `10^18 · 10^9 = 10^27`, overflowing 64-bit integers. `__int128` holds up to `1.7 · 10^38` cleanly.'
    ),
    q(
      'When sorting 2D points around the origin by polar angle in C++20, why does passing `[](Point a, Point b) { return cross(a, b) > 0; }` directly to `std::sort` break when points span all 360 degrees?',
      [
        '`cross(a, b) > 0` is non-transitive around a full circle (you can have `A < B < C < A`), violating strict weak ordering and causing wrong order or crashes in `std::sort`; separate upper vs lower half-plane first, then compare `cross(a, b) > 0`.',
        'Because `cross(a, b)` cannot distinguish points in the first quadrant from the second quadrant.',
        'Because `std::sort` requires floating-point `atan2` values for angular sorting.',
        'It only fails when two points lie on the positive x-axis.'
      ],
      0,
      'Counterclockwise angle `cross(a, b) > 0` is cyclic across 360 degrees (`0° < 120° < 240° < 0°`), breaking transitivity. Assigning each point a half-plane key `half(p) = (p.y < 0 || (p.y == 0 && p.x < 0))` first makes the order a valid strict weak order.'
    ),
    q(
      'In C++20 geometry, why prefer checking `dx * dx + dy * dy <= r * r` in `long long` (or `__int128`) over `hypot(dx, dy) <= r` or `sqrt(dx * dx + dy * dy) <= r`?',
      [
        'IEEE-754 `double` only has 53 bits of significand (~9 · 10^15), so `sqrt` can round boundary distances wrongly; integer squared-distance comparison is 100% exact and avoids slow floating-point `sqrt`.',
        'Because `sqrt` does not compile for `long long` arguments in C++20.',
        'Because `hypot` always rounds upward to the nearest integer.',
        'Because `double` cannot represent distances larger than `10^9`.'
      ],
      0,
      'For coordinates up to `10^9`, `dx² + dy²` reaches `2 · 10^18` — exceeding `double`’s exact 53-bit integer range (`9 · 10^15`) — so `sqrt` can turn a point on the boundary into `inside` or `outside`. Exact integer comparisons have zero rounding error.'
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
    ),
    q(
      'In C++20 polynomial rolling hashing over lowercase letters `\'a\'..\'z\'`, why must you map character `c` to `(c - \'a\' + 1)` instead of `(c - \'a\')`?',
      [
        'Because `c - \'a\'` can be negative for lowercase ASCII letters.',
        'Mapping `\'a\'` to `0` gives `"a"`, `"aa"`, and `"aaa"` the identical hash `0` (and strips leading `\'a\'`s from every string), creating instant collisions; shifting to `1..26` makes every distinct string length hash differently.',
        'Because C++20 `unsigned long long` cannot multiply by `0`.',
        'It only matters when the hash base `B` is even.'
      ],
      1,
      'If `val(\'a\') == 0`, then `0 * B + 0 == 0` so `"a"`, `"aa"`, and `""` all collide at `0`, and `"ab"` collides with `"aab"`. Mapping `\'a\' -> 1` ensures leading characters always contribute a nonzero power of `B`.'
    ),
    q(
      'Given a string `s` of length `n` and its KMP prefix function `pi`, when is `p = n - pi[n - 1]` the exact length of the smallest repeating period that tiles `s` completely?',
      [
        'Always, for every string `s` regardless of `n % p`.',
        'Whenever `n % p == 0`: since `pi[n - 1]` is the longest proper border, `s` repeats `s[0..p-1]` evenly iff `p` divides `n`; otherwise the smallest exact period is `n` itself.',
        'Whenever `pi[n - 1] == 0`.',
        'Whenever `p` is a prime number.'
      ],
      1,
      'A border of length `n - p` forces `s[i] == s[i + p]` for all `0 <= i < n - p`. For `"ababa"`, `n = 5, pi[4] = 3, p = 2`, which tiles partially; `s` is an exact whole repetition of `s[0..p-1]` iff `n % p == 0`.'
    ),
    q(
      'In C++20 Z-algorithm, what happens if you forget to update the rightmost Z-box (`if (i + z[i] - 1 > r) { l = i; r = i + z[i] - 1; }`)?',
      [
        'The computed `z` values become wrong on periodic strings.',
        '`r` stays `0`, so `i <= r` never triggers and every index scans from `z[i] = 0`, degrading runtime from O(n) to O(n²) on inputs like `string(200000, \'a\')`.',
        'The `while` loop reads past `s[n]` and triggers a segfault.',
        'Nothing changes because `z[i - l]` is only an optional micro-optimization.'
      ],
      1,
      'The `z` values stay correct, but without advancing `[l, r]` the algorithm never reuses prior matches and performs `n(n - 1) / 2` character comparisons on `"aaaa...a"`, causing TLE.'
    ),
    q(
      'When matching pattern `P` inside text `T` via `string s = P + \'#\' + T;` in C++20 Z-algorithm, what bug strikes if `\'#\'` can actually appear inside `P` or `T`?',
      [
        '`std::string` refuses to concatenate `\'#\'` twice.',
        'Matches can bleed past the sentinel boundary so `z[i]` exceeds `P.size()` or misaligns; use a sentinel outside the alphabet (such as `\'\\0\'` or an `int` vector with `-1`) whenever the input alphabet is arbitrary ASCII.',
        'The Z-algorithm runs in O(n²) whenever `\'#\'` appears twice.',
        'Nothing fails because `z[i] == P.size()` still holds iff `P` matches at `i`.'
      ],
      1,
      'If `P = "a#a"`, then `P + \'#\' + T` lets `z[i]` match across the separator and exceed `P.size()`, missing matches when checking `z[i] == P.size()`. Using a guaranteed out-of-alphabet sentinel avoids boundary bleed completely.'
    ),
    q(
      'When supporting BOTH insertions and deletions in a C++20 Binary XOR Trie over 30-bit integers, why decrement `cnt[node]` along the path instead of setting `child[parent][bit] = 0`?',
      [
        'Other integers still present in the trie may share prefix nodes along the path; decrementing `cnt[node]` and checking `cnt[next] > 0` during queries hides empty branches in O(30) without destroying shared prefixes.',
        'Because `vector<array<int, 2>>` elements are `const` once allocated.',
        'Because zeroing `child[parent][bit]` leaks memory inside the `std::vector`.',
        'Decrementing `cnt[node]` is only needed when deleting `0`.'
      ],
      0,
      'Zeroing a child link blindly deletes every other stored integer sharing that prefix. Tracking subtree multiplicity `cnt[node]` and requiring `cnt[child] > 0` when taking a branch handles arbitrary multisets cleanly in O(30).'
    ),
    q(
      'In C++20 rooted tree isomorphism hashing, why does computing `h[u] = 1 + sum(h[v])` over all children `v` of `u` fail completely?',
      [
        'Because `1 + sum(h[v])` overflows `unsigned long long` at `n = 100,000`.',
        'Because `1 + sum(h[v])` simply computes the subtree size `sz[u]`, so ANY two trees with the same number of vertices hash to the exact same value regardless of shape; apply a non-linear mix like `splitmix64(h[v])` before summing.',
        'Because `sum(h[v])` depends on the order of children in `adj[u]`.',
        'Because leaf nodes would all have hash `0`.'
      ],
      1,
      'An unmixed additive recurrence `1 + sum(h[v])` collapses completely into subtree size—making a chain of 5 nodes collide with a star of 5 nodes! Passing each child hash through a seeded `splitmix64` mix before summing preserves child-order symmetry while distinguishing structure.'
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
    ),
    q(
      'A constructive problem asks for a permutation of `1..n` where no two adjacent elements differ by `1`. For `n = 4`, why does outputting evens then odds (`2 4 1 3`) succeed while odds then evens (`1 3 2 4`) fails?',
      [
        'In `1 3 2 4`, the boundary pair `(3, 2)` differs by `1`, whereas `2 4 1 3` places `4` next to `1` (gap `3`), and `evens + odds` generalizes cleanly to every `n >= 4` (with no solution for `n = 2, 3`).',
        'Printing odds then evens works for `n = 4` and only fails for odd `n >= 5`.',
        'Neither ordering works for `n = 4`; a valid permutation first exists at `n = 5`.',
        'Any permutation works as long as `1` is not the first element.'
      ],
      0,
      'Inside the even block and inside the odd block every consecutive gap is `2`. Placing evens before odds makes the boundary pair `(2 * (n / 2), 1)`, whose gap is `>= 3` for all `n >= 4`, whereas `1 3 2 4` collides at `(3, 2)`.'
    ),
    q(
      'In C++20 Mo’s algorithm at `N = 200,000` and `Q = 200,000`, why does using `unordered_map<int, int> freq` inside `add()`/`remove()` typically TLE while coordinate-compressing into `vector<int> freq(n)` passes easily?',
      [
        'Mo’s algorithm calls `add()`/`remove()` roughly `2 · N · sqrt(Q) ≈ 1.8 · 10^8` times; hash-table probing (and hack risk) destroys the constant factor, whereas `++freq[id]` is a single array access.',
        'Because `unordered_map` cannot decrement values inside `remove()`.',
        'Because `unordered_map` changes Mo’s pointer movement count from O(N sqrt(Q)) to O(N · Q).',
        'Because coordinate compression reduces the number of queries `Q` to `sqrt(Q)`.'
      ],
      0,
      'With `~10^8` inner updates, `add()` and `remove()` must be a handful of CPU instructions. Mapping values to dense IDs `0..U-1` upfront turns every pointer step into a cache-friendly `++freq[id]` / `--freq[id]`.'
    ),
    q(
      'In C++20, a game consists of `N` independent heaps where a move on a single heap `a[i]` can remove stones and optionally split it into two smaller heaps `(x, y)`. Why does `int total = 0; for (int a : heaps) total ^= g[a];` still decide the exact winner?',
      [
        'Only when no move splits a heap; splitting moves must be summed with `+` instead of `^`.',
        'By the Sprague–Grundy theorem, every finite impartial subgame is equivalent to a Nim heap of size `g[a]` (computing splitting moves via `g[x] ^ g[y]` inside `mex`), and independent heaps combine via bitwise XOR.',
        'Because `g[a]` is always equal to `a % 2`, so `total` only checks the parity of `N`.',
        'Only when all heaps start with even sizes.'
      ],
      1,
      'Splitting moves are already folded into each single-heap Nimber `g[a]` by inserting `g[x] ^ g[y]` into the `mex` set. Once every heap has its Nimber `g[a]`, the combined game is won by the first player iff the XOR of all `g[a]` is nonzero.'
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
