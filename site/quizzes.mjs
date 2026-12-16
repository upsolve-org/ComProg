const q = (question, options, answer, explanation) => ({ question, options, answer, explanation })

export const quizzes = [
  // 00_General_Advice_and_Practice
  [
    q(
      'Why does removing the first element of a Python list with pop(0) inside a loop over N elements cause Time Limit Exceeded?',
      [
        'It shifts all remaining N − 1 elements in memory, making the loop O(N²).',
        'Python lists store elements as a doubly linked list with slow pointer hops.',
        'Calling pop(0) triggers a full garbage collection pass on every call.',
        'List indexing in Python uses a hash table lookup.'
      ],
      0,
      'A Python list is a contiguous dynamic array. Removing index 0 shifts every subsequent element left by one slot in O(N) time; use collections.deque and popleft() for O(1) front removal.'
    ),
    q(
      'In a Codeforces round that uses pretests followed by system tests, what does "Pretests passed" guarantee?',
      [
        'Your solution passed the initial small test subset, but can still fail final system tests on edge cases or large inputs.',
        'Your solution is permanently Accepted and cannot be hacked or rejudged.',
        'Your solution passed every hidden maximum-constraint test case.',
        'Your solution used less than half of the memory limit.'
      ],
      0,
      'Pretests only check a partial test suite during the live round. Always test minimum boundaries, maximum constraints, and tricky counterexamples yourself before moving on.'
    ),
    q(
      'When should you prefer submitting under PyPy3 over CPython in a competitive programming contest?',
      [
        'When your solution executes tight pure-Python loops or heavy arithmetic iterations.',
        'When your solution spends 99% of its time inside a single C-extension call like str.split().',
        'When your recursive function needs unlimited stack depth without overhead.',
        'When the input size is N <= 10 and startup time is the only cost.'
      ],
      0,
      'PyPy3 uses a Just-In-Time (JIT) compiler that compiles hot Python loops into fast machine code, often running pure-Python loops 5x to 10x faster than CPython.'
    ),
    q(
      'When stress-testing a fast Python solution against a brute-force checker, why should you generate tiny random inputs (such as `n` in `1..8` and values in `-5..5`) first?',
      [
        'Python’s `random.randint` only produces uniform integers when the range width is at most 16.',
        'Tiny inputs trigger almost every boundary condition quickly and produce counterexamples small enough to trace by hand.',
        'Maximum-size random inputs always expose off-by-one bugs faster than small ones.',
        'A brute-force solver only runs reliably in Python when the input size is below 10.'
      ],
      1,
      'Small random cases run thousands of times per second against a simple brute force, surfacing edge-case bugs with tiny counterexamples you can trace on paper.'
    ),
    q(
      'During a Codeforces round with open hacking, why can an O(N) Python solution using `dict` or `set` on integer keys still be hacked to Time Limit Exceeded?',
      [
        'Python `dict` always falls back to linear scan once its length exceeds 65,536.',
        'Small integers hash to themselves (`hash(x) == x`), so a hacker can craft keys that collide modulo the power-of-two table size and force O(N²) probing.',
        'Codeforces disables hash randomization only for floating-point keys, never for integers.',
        'PyPy3 does not resize hash tables dynamically after 100,000 insertions.'
      ],
      1,
      'Because `hash(x) == x` for integers in CPython and PyPy3, adversarial inputs can pack keys into the same probing chain; XORing keys with a random `random.getrandbits(64)` mask defeats anti-hash hacks.'
    ),
    q(
      'When debugging a Wrong Answer with a Python stress tester, why should you explicitly test degenerate cases (`n = 1`, all-equal values, and extreme bounds) alongside random uniform arrays?',
      [
        'Random uniform arrays rarely hit tie-heavy or single-element boundaries where strict `<` vs `<=` and uninitialized accumulators break.',
        'Python’s `random.randint` skips duplicate values whenever `n` is greater than 4.',
        'Stress testers cannot compare brute-force output against fast output when `n = 1`.',
        'Degenerate cases only matter for C++ solutions because Python has arbitrary-precision integers.'
      ],
      0,
      'Uniform random draws almost never produce all-equal arrays, strictly sorted extremes, or `n = 1`, which are the exact edge cases that expose off-by-one bounds and tie-breaking bugs.'
    ),
    q(
      'Why does initializing a 2D DP table in Python with `dp = [[0] * m] * n` silently corrupt answers on grids with `n >= 2` rows?',
      [
        'Because `[[0] * m] * n` creates `n` references to the exact same inner row list, so writing `dp[0][c] = 1` mutates column `c` across every row simultaneously; use `[[0] * m for _ in range(n)]` instead.',
        'Because multiplying a list by `n` converts all inner elements into immutable tuples.',
        'Because Python caps list replication at `1,024` total elements before dropping trailing rows.',
        'Because `[[0] * m] * n` allocates rows lazily and only materializes row `0`.'
      ],
      0,
      'List repetition (`* n`) copies object references, not deep copies of mutable inner lists. Every row in `[[0] * m] * n` aliases the same list object, so any write to `dp[r][c]` overwrites column `c` in all `n` rows; a list comprehension constructs `n` independent rows.'
    ),
    q(
      'A multi-testcase Codeforces problem guarantees `T <= 10^5` and `sum(N) <= 2 * 10^5`. Why does resetting a global `visited = [False] * 200005` inside each test case get hacked to Time Limit Exceeded even though `sum(N)` is small?',
      [
        'Because Codeforces counts memory allocated across all `T` test cases cumulatively without garbage collection.',
        'Resetting a fixed-size `200,005`-element array per test case costs `O(T * N_max)` (~2e10 operations) when `T = 10^5` and each `N = 2`; allocate `[False] * (n + 1)` or clear only the `n` touched entries.',
        'Because `sum(N) <= 2 * 10^5` forces `T <= 100`, so the array is only allocated 100 times.',
        'Because `[False] * 200005` executes in `O(1)` time in PyPy3 using copy-on-write pages.'
      ],
      1,
      'A single test file with `T = 100,000` tiny cases of `N = 2` satisfies `sum(N) <= 2 * 10^5` while making any `O(N_max)` per-case initialization blow up to `O(T * N_max)`. Always bound per-test work strictly by `O(n)` or use a per-testcase timestamp array.'
    ),
    q(
      'When stress-testing a constructive or optimization problem that accepts ANY valid output achieving the optimal value, why does comparing `fast(inp) == brute(inp)` as raw strings produce false failure alerts?',
      [
        'Because Python’s `==` operator compares string memory addresses rather than character contents.',
        'Because `brute(inp)` always outputs elements in reverse lexicographical order.',
        'Two equally valid solutions can emit different legal constructions or tie-broken answers; the harness should validate `fast(inp)`’s constraints and compare its objective score against `brute(inp)`’s score.',
        'Because constructive problems cannot be tested on small inputs with `n <= 8`.'
      ],
      2,
      'Whenever multiple outputs are legal (such as any valid permutation, shortest path, or valid coloring), exact stdout matching flags valid fast solutions as bugs. Write a small `verify(inp, out)` checker and compare the achieved score against the brute-force optimum.'
    )
  ],
  // 01_Foundations_and_Complexity
  [
    q(
      'Given a 1-padded prefix sum array pref of length N + 1 where pref[k] = sum(A[0..k-1]), what is the sum of the 0-indexed subarray A[L..R] inclusive?',
      [
        'pref[R + 1] - pref[L]',
        'pref[R] - pref[L - 1]',
        'pref[R + 1] - pref[L + 1]',
        'pref[R] - pref[L]'
      ],
      0,
      'Because pref[R + 1] sums A[0..R] and pref[L] sums A[0..L-1], their difference pref[R + 1] - pref[L] isolates the exact contiguous range A[L..R] in O(1) time.'
    ),
    q(
      'To add v to every element in A[L..R] using a difference array diff before reconstructing A via prefix sums, which two updates are needed?',
      [
        'diff[L] += v and diff[R + 1] -= v',
        'diff[L - 1] += v and diff[R] -= v',
        'diff[L] += v and diff[R] -= v',
        'diff[L] -= v and diff[R + 1] += v'
      ],
      0,
      'Adding v at index L starts the +v offset from L onward in the prefix sum, and subtracting v at R + 1 cancels that offset immediately after index R.'
    ),
    q(
      'If a problem specifies N <= 200,000 and a 1.0-second time limit, which asymptotic time complexity is the safest target?',
      [
        'O(N) or O(N log N)',
        'O(N²)',
        'O(N² log N)',
        'O(2^N)'
      ],
      0,
      'At N = 200,000, O(N log N) performs roughly 3.6 million operations, fitting comfortably within 1 second in Python, whereas O(N²) requires 40 billion operations and will TLE.'
    ),
    q(
      'In N-Queens backtracking, why can diagonal attacks for cell `(row, col)` be checked in `O(1)` using `row - col + n` and `row + col`?',
      [
        'Because `row - col + n` and `row + col` uniquely identify every individual cell on the board.',
        'Because queens can only attack cells whose coordinates sum to an even number.',
        'Every cell on the same falling diagonal shares a constant `row - col`, and every cell on the same rising diagonal shares a constant `row + col`.',
        'Because Python lists automatically merge diagonal indices when sliced.'
      ],
      2,
      'Moving down-right increments both `row` and `col` so `row - col` stays fixed (shifted by `+ n` for non-negative indexing), while moving down-left keeps `row + col` fixed.'
    ),
    q(
      'Why does building output via `out = ""; for x in ans: out += str(x) + "\\n"` risk TLE for N = 200,000 in Python, whereas `sys.stdout.write("\\n".join(map(str, ans)))` runs in milliseconds?',
      [
        'Python strings are immutable, so repeated `+=` can copy the growing prefix in O(N²) characters, while `join` allocates the final buffer once in O(N).',
        'The `str()` constructor only works inside `map()` and cannot be JIT-compiled inside a `for` loop.',
        'Using `\\n` inside `+=` flushes `sys.stdout` on every iteration of the loop.',
        '`sys.stdout.write` executes in a separate background thread while the loop continues.'
      ],
      0,
      'Concatenating immutable strings in a loop can repeatedly copy the accumulated text (especially when referenced or under PyPy3), whereas collecting chunks and joining once runs strictly in O(N).'
    ),
    q(
      'When backtracking over subsets for N = 20 in Python, why is mutating one list with `path.append(x)` and `path.pop()` much faster than passing `path + [x]` into each recursive call?',
      [
        'Because `path + [x]` raises a `RecursionError` once `len(path)` exceeds 16.',
        'Because `path.append(x)` skips checking base cases at leaf nodes.',
        '`path + [x]` allocates and copies an O(N) list at every state, adding a factor of N time and heavy GC pressure, whereas `append`/`pop` is O(1) amortized.',
        'Because Python tuples are mutable while lists created with `+` are stored on disk.'
      ],
      2,
      'Creating a fresh `path + [x]` list at each of the O(2^N) search states multiplies work by O(N) and floods the garbage collector; push/pop mutates a single shared list in O(1) per transition.'
    ),
    q(
      'Why does using bulk `data = sys.stdin.read().split()` on an interactive Codeforces problem cause Idleness Limit Exceeded (ILE) before printing your very first query?',
      [
        'Because `sys.stdin.read()` is limited to 4,096 bytes per interactive round.',
        'Because `split()` strips newline characters that the interactor needs to parse your output.',
        'Because PyPy3 disables `sys.stdin` during interactive problems and only allows `input()`.',
        '`sys.stdin.read()` blocks until EOF, which the interactor never sends until your program finishes querying; interactive problems require line-by-line `sys.stdin.readline()` and `print(..., flush=True)`.'
      ],
      3,
      'Bulk `sys.stdin.read()` waits for end-of-file before returning, deadlocking with an interactor that is waiting for your first query. Read one response at a time with `sys.stdin.readline()` (or `input()`) and flush stdout after every query.'
    ),
    q(
      'Given a 1-padded 2D prefix sum table `P` where `P[r][c]` equals the sum of `grid[0..r-1][0..c-1]`, what is the exact O(1) sum of the inclusive subrectangle `(r1, c1)` to `(r2, c2)` (0-indexed)?',
      [
        '`P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1]`',
        '`P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] - P[r1][c1]`',
        '`P[r2][c2] - P[r1][c2] - P[r2][c1] + P[r1][c1]`',
        '`P[r2 + 1][c2 + 1] - P[r1 + 1][c2 + 1] - P[r2 + 1][c1 + 1] + P[r1][c1]`'
      ],
      0,
      'Subtracting the top strip `P[r1][c2 + 1]` and the left strip `P[r2 + 1][c1]` removes their shared top-left overlap `P[r1][c1]` twice, so inclusion-exclusion adds `+ P[r1][c1]` back to isolate `[r1..r2] x [c1..c2]`.'
    ),
    q(
      'A subset-sum problem has `N = 40` arbitrary integers up to `10^12` and asks if any subset sums to `T`. Pure `O(2^N)` backtracking TLEs; how does Meet-in-the-Middle solve it cleanly in Python?',
      [
        'Run 1D knapsack DP over sums `0..T`, which runs in `O(N * T)` regardless of `T <= 10^12`.',
        'Split the array into two halves of `N/2 = 20`, generate all `2^20` subset sums for each half, sort the right sums (or hash with a random XOR mask), and match each left sum `s` with `T - s` in `O(N * 2^(N/2))`.',
        'Enumerate only subsets of size at most `N / 2`, which reduces the search space to `O(2^(N/2))`.',
        'Sort the 40 integers and greedily subtract from `T` starting from the largest element.'
      ],
      1,
      'Splitting `N = 40` into two halves of 20 shrinks `2^40` (~10^12) down to `2 * 2^20` (~2 * 10^6) states. Sorting one half and binary searching `T - s` (or matching both sorted halves with two pointers) solves the problem in `O(N * 2^(N/2))`.'
    )
  ],
  // 02_Binary_and_Ternary_Search
  [
    q(
      'In a sorted list A = [1, 4, 4, 4, 7], what do bisect_left(A, 4) and bisect_right(A, 4) return?',
      [
        'bisect_left returns 1 and bisect_right returns 4',
        'bisect_left returns 1 and bisect_right returns 3',
        'bisect_left returns 0 and bisect_right returns 4',
        'bisect_left returns 2 and bisect_right returns 4'
      ],
      0,
      'bisect_left finds the first index where A[i] >= 4 (index 1), while bisect_right finds the first index where A[i] > 4 (index 4). Their difference 4 - 1 = 3 is the count of 4s.'
    ),
    q(
      'What property must the feasibility predicate check(x) satisfy to apply binary search on the answer space?',
      [
        'Monotonicity: check(x) transitions at most once between False and True across the search range.',
        'Convexity: check(x) decreases to a valley and then increases again.',
        'Linearity: check(x) must run in O(1) time for every candidate x.',
        'Periodicity: check(x) repeats its truth value every k steps.'
      ],
      0,
      'Binary search requires a monotonic boundary (all False followed by all True, or all True followed by all False) so each probe eliminates half of the remaining candidates.'
    ),
    q(
      'When minimizing a strictly unimodal function f(x) over [L, R] with ternary search, if f(m1) > f(m2) for m1 < m2, which sub-interval can be discarded?',
      [
        'The left third [L, m1], keeping [m1, R]',
        'The right third [m2, R], keeping [L, m2]',
        'The middle third [m1, m2], keeping only the outer ends',
        'Both [L, m1] and [m2, R] at once'
      ],
      0,
      'If f(m1) > f(m2) on a function that decreases to a single minimum and then increases, the minimum cannot lie to the left of m1, so we set L = m1.'
    ),
    q(
      'Why can discrete ternary search fail to find the true minimum of a function f(x) that has a flat constant plateau away from its minimum?',
      [
        'Because `f(m1) == f(m2)` on a plateau cannot distinguish whether the minimum lies left of `m1`, between `m1` and `m2`, or right of `m2`, so shrinking either outer third can discard the optimum.',
        'Because Python integer division `// 3` never terminates when `f(m1) == f(m2)`.',
        'Because ternary search only works on functions whose output values are all strictly negative.',
        'Because flat plateaus always imply the function has infinitely many local maxima.'
      ],
      0,
      'Ternary search requires strict unimodality (strictly decreasing then strictly increasing). On a flat region where `f(m1) == f(m2)`, both halves look identical and discarding either side can lose the global optimum.'
    ),
    q(
      'When binary searching for the MAXIMUM integer `x` in `[lo, hi]` with `check(x) == True` using `while lo < hi:`, why does writing `mid = (lo + hi) // 2` with `lo = mid` (if `check(mid)`) and `hi = mid - 1` (else) cause an infinite loop?',
      [
        'Because Python’s `//` operator rounds toward positive infinity when `lo + hi` is odd.',
        'Because setting `hi = mid - 1` always skips the true maximum when `check(mid)` is `False`.',
        'When `hi == lo + 1`, `(lo + hi) // 2` rounds down to `lo`; if `check(lo)` is `True`, setting `lo = mid` leaves `[lo, hi]` unchanged forever. Use upper-mid `mid = (lo + hi + 1) // 2`.',
        'Because `while lo < hi:` only terminates when searching for a minimum, never for a maximum.'
      ],
      2,
      'Whenever the true branch keeps `mid` on the left (`lo = mid`), `mid` must strictly exceed `lo` when `hi == lo + 1`. Computing `mid = (lo + hi + 1) // 2` rounds up to `hi`, guaranteeing the search interval shrinks on every iteration.'
    ),
    q(
      'In continuous ternary search over real `[lo, hi]` with coordinates up to `10^9`, why is running a fixed loop (e.g., `for _ in range(100):`) strictly safer than `while hi - lo > 1e-12:`?',
      [
        'Because Python `float` cannot compare `hi - lo > 1e-12` inside a `while` condition.',
        'Because 100 iterations is only enough when `hi - lo <= 1000`.',
        'Because `while hi - lo > 1e-12:` executes in `O(1 / eps)` linear time instead of logarithmic time.',
        'Near `10^9`, IEEE-754 64-bit `float` spacing (ULP) is `~1.2e-7 > 1e-12`, so `m1` and `m2` stop moving while `hi - lo > 1e-12` stays `True` (infinite loop / TLE); 100 iterations shrink the range by `(2/3)^100 < 2.5e-18` and always terminate.'
      ],
      3,
      'A 64-bit `float` has 53 bits of significand (~15 to 17 decimal digits), so near `10^9` adjacent representable floats differ by `~10^-7`. A `while hi - lo > 1e-12:` loop can freeze forever, whereas a fixed 80 to 100 iteration loop always hits machine precision in guaranteed `O(1)` steps.'
    )
  ],
  // 03_Two_Pointers_and_Sliding_Window
  [
    q(
      'Why does a variable-size sliding window with an outer for-loop on R and an inner while-loop advancing L run in O(N) total time?',
      [
        'Both L and R only move forward and each visits at most N positions across the entire algorithm.',
        'The inner while-loop never executes more than once per outer iteration.',
        'Python optimizes nested while-loops into vector instructions automatically.',
        'The window size R - L + 1 stays constant throughout the scan.'
      ],
      0,
      'By amortized analysis, each element enters the window once when R advances and leaves at most once when L advances, giving at most 2N pointer movements in total.'
    ),
    q(
      'When sliding a fixed-size window of length K from index i - 1 to index i (where i >= K), how do you update the window sum in O(1)?',
      [
        'window_sum += A[i] - A[i - K]',
        'window_sum += A[i] - A[i - K + 1]',
        'window_sum = sum(A[i - K : i])',
        'window_sum += A[i + 1] - A[i - K]'
      ],
      0,
      'The new window A[i - K + 1 .. i] gains element A[i] on the right and loses element A[i - K] on the left.'
    ),
    q(
      'If every subarray inside a currently valid window [L..R] is also valid, how many valid subarrays end at index R?',
      [
        'R - L + 1',
        'R - L',
        '(R - L + 1) * (R - L) // 2',
        'L + 1'
      ],
      0,
      'Any starting index from L to R inclusive forms a valid subarray ending at R, which gives exactly R - L + 1 subarrays.'
    ),
    q(
      'Why does the standard variable-size two-pointer scan for "longest subarray with sum <= K" break when the array can contain negative integers?',
      [
        'Because Python cannot add negative integers to a running window sum in O(1).',
        'Negative values break monotonicity: advancing `R` can decrease the sum and advancing `L` can increase it, so skipping an `L` once `sum > K` can miss a longer valid subarray ending further right.',
        'Because `L` can never exceed `R` when negative elements are present in the array.',
        'Because prefix sums cannot be defined for arrays containing negative integers.'
      ],
      1,
      'Two pointers rely on monotonicity: if `[L..R]` exceeds `K` with non-negative elements, no `[L..R\']` with `R\' > R` can be valid. Negative elements violate that invariant, requiring prefix sums with a monotonic deque or BST.'
    ),
    q(
      'In opposite-end Two-Sum on a sorted array `A` (`L = 0, R = N - 1`), when `A[L] + A[R] < target` we increment `L += 1` and permanently discard index `L`. Why can no valid pair involving `L` ever be missed?',
      [
        'Since `R` holds the largest remaining value, `A[L] + A[k] <= A[L] + A[R] < target` for every remaining `k` in `(L, R]`, so `L` cannot sum to `target` with any active partner.',
        'Because `A[L]` is always negative whenever `A[L] + A[R] < target`.',
        'Because incrementing `L` guarantees `A[L + 1] + A[R] == target` on the very next step.',
        'Because every element strictly to the right of `R` is smaller than `A[R]`.'
      ],
      0,
      'By induction, every index strictly right of `R` was already eliminated as too large for all remaining `L\' >= L`. Among all remaining partners `k <= R`, `A[R]` is the maximum, so if `A[L] + A[R] < target`, index `L` can never reach `target` with any active index.'
    ),
    q(
      'Why can you NOT directly count subarrays with EXACTLY `K` distinct elements in one standard variable sliding window, and how does the `at_most(K) - at_most(K - 1)` reduction solve it in O(N)?',
      [
        'Because Python `dict` cannot track frequencies of `K` distinct integers in O(1) per step.',
        'When `[L..R]` has `K` distinct values, shrinking `L` can stay at `K` distinct values across multiple valid starts (losing the range of valid starts), whereas `at_most(K)` is hereditary so `exact(K) = at_most(K) - at_most(K - 1)` runs two O(N) passes.',
        'Because `at_most(K)` counts only subarrays of fixed length `K`, while `at_most(K - 1)` removes duplicates.',
        'Because `exact(K)` is always equal to `at_most(K) // 2` when all elements are positive.'
      ],
      1,
      'A standard two-pointer window needs a prefix-closed predicate where shrinking a valid window stays valid. "Exactly K distinct" fails that (shrinking can drop to `K - 1`), whereas "at most K distinct" is hereditary, so subtracting `at_most(K - 1)` from `at_most(K)` isolates `exact(K)` in O(N).'
    )
  ],
  // 04_Sorting_and_Greedy
  [
    q(
      'To maximize the number of non-overlapping intervals you can attend, which greedy sorting order is provably optimal?',
      [
        'Sort intervals by earliest finish time (ascending end coordinate).',
        'Sort intervals by earliest start time (ascending start coordinate).',
        'Sort intervals by shortest duration (end - start).',
        'Sort intervals by fewest overlaps with other intervals.'
      ],
      0,
      'Choosing the compatible interval that finishes earliest leaves the maximum possible timeline free for all subsequent intervals.'
    ),
    q(
      'In Python, which key function sorts pairs (start, end) by ascending start time, breaking ties by descending end time?',
      [
        'key=lambda item: (item[0], -item[1])',
        'key=lambda item: (-item[0], item[1])',
        'key=lambda item: (item[1], -item[0])',
        'key=lambda item: item[0] - item[1]'
      ],
      0,
      'Python compares tuples lexicographically: item[0] sorts ascending by start, and -item[1] reverses numeric order for the tie-breaker.'
    ),
    q(
      'What is the purpose of coordinate compression on an array of N = 100,000 integers with values up to 10^9?',
      [
        'It maps the values to dense ranks in [0, N - 1] while preserving their relative order.',
        'It reduces the number of elements in the array to log2(N).',
        'It sorts the array in O(N) time without comparisons.',
        'It encrypts the coordinates to prevent hash collisions.'
      ],
      0,
      'Replacing sparse values up to 10^9 with their sorted unique indices in [0, U - 1] lets you index frequency tables, Fenwick trees, or segment trees directly.'
    ),
    q(
      'You must schedule N jobs with durations t_1, ..., t_N sequentially on one machine to minimize the sum of completion times. Why does sorting by ascending duration t_i provably work?',
      [
        'Because every job has the exact same contribution to the sum regardless of order, except the last job.',
        'Because ascending order minimizes the maximum single job duration.',
        'By an exchange argument, swapping any adjacent inversion `t_i > t_{i+1}` reduces the total completion sum by `t_i - t_{i+1} > 0` without affecting any other job.',
        'Because sorting by descending duration makes the first job finish earliest.'
      ],
      2,
      'Job `i` delays itself and all `N - i` jobs after it. Swapping two adjacent jobs with `t_i > t_{i+1}` strictly lowers the sum of completion times by `t_i - t_{i+1}`, proving ascending order is uniquely optimal.'
    ),
    q(
      'In a sweep-line algorithm finding the maximum number of overlapping CLOSED intervals `[l, r]` (where `[1, 4]` and `[4, 6]` overlap at `4`), how must start `(l, +1)` and end `(r, -1)` events be tie-broken at the same coordinate?',
      [
        'Process ends (`-1`) BEFORE starts (`+1`) at the same coordinate so `[1, 4]` closes before `[4, 6]` opens.',
        'Tie-breaking order at equal coordinates never changes the maximum overlap count.',
        'Process starts (`+1`) BEFORE ends (`-1`) at the same coordinate (e.g., sort by `(x, -delta)` or store `(r + 1, -1)`), whereas half-open `[l, r)` intervals process ends (`-1`) BEFORE starts (`+1`).',
        'Sort by descending coordinate `x` and alternate `+1` and `-1` arbitrarily.'
      ],
      2,
      'For closed intervals `[1, 4]` and `[4, 6]`, both are active at `x = 4` (overlap 2). Sorting `(x, delta)` ascending processes `-1` before `+1` and undercounts as 1; sorting `(x, -delta)` (or putting the end event at `r + 1`) counts the shared endpoint accurately.'
    ),
    q(
      'You walk past `N` potions in order `1..N`, each changing health by `a_i` (positive or negative), and want to drink as many potions as possible while keeping running health `>= 0` at every step. How does a Python `heapq` min-heap solve this in `O(N log N)`?',
      [
        'Sort all potions in descending order of `a_i` and drink prefixes until health drops below `0`.',
        'Push all potions onto a max-heap and undo the largest positive potion whenever health drops below `0`.',
        'Drink every potion greedily, push negative `a_i` onto a min-heap, and whenever health drops below `0`, pop the smallest (most negative) potion seen so far and undo it to restore health `>= 0`.',
        'Only drink non-negative potions because taking any negative potion can never improve the final count.'
      ],
      2,
      'Because every potion contributes `+1` to the count regardless of its penalty, undoing the single most negative potion already taken (`heapq.heappop(h)`) maximizes remaining health among all subsets of that size — a provable prefix-exchange (regret greedy) invariant.'
    )
  ],
  // 05_Data_Structures
  [
    q(
      'In a Fenwick Tree (Binary Indexed Tree), what does the bitwise expression i & -i compute for a 1-based index i?',
      [
        'The value of the lowest set bit of i (the largest power of 2 dividing i).',
        'The index of the highest set bit of i.',
        'The bitwise complement of i modulo N.',
        'The parent node index i // 2 in a binary heap.'
      ],
      0,
      'In two’s complement arithmetic, -i is (~i + 1), so i & -i isolates the lowest set bit, which determines the block length stored at index i.'
    ),
    q(
      'Why do we combine path compression with union by size/rank in a Disjoint Set Union (DSU)?',
      [
        'To keep trees flat so find and union run in nearly O(1) amortized time, O(alpha(N)).',
        'To keep the elements inside each set sorted in ascending order.',
        'To allow arbitrary edge deletions in O(1) online time.',
        'To reduce the parent array memory from O(N) to O(log N).'
      ],
      0,
      'Union by size bounds tree height by O(log N), and path compression relinks visited nodes directly to the root, achieving inverse-Ackermann amortized complexity.'
    ),
    q(
      'To find the minimum of every sliding window of size K in O(N) total time, how should a monotonic deque be maintained?',
      [
        'Keep indices in increasing order of their array values, popping larger elements from the back before pushing.',
        'Keep indices in decreasing order of their array values, popping smaller elements from the back.',
        'Sort the deque with timsort after every window shift.',
        'Push elements to a min-heap and clear the entire heap every K steps.'
      ],
      0,
      'Popping elements from the back that are >= the new element keeps the deque monotonic increasing from front to back, so the front always holds the window minimum.'
    ),
    q(
      'Why can a Sparse Table answer range minimum queries in `O(1)` using two overlapping power-of-two blocks, whereas range sum queries cannot use the same overlap trick?',
      [
        'Python’s `bit_length()` only works for minimum queries and not for sums.',
        'Two power-of-two blocks cannot cover an arbitrary interval `[l, r)` when summing numbers.',
        'Range sums cannot be precomputed in `O(n log n)` space.',
        'Minimum is idempotent (`min(x, x) == x`), so counting elements in the overlap twice does not change the answer, unlike addition.'
      ],
      3,
      'Overlap-based `O(1)` queries require an idempotent operation (`min`, `max`, `gcd`, bitwise AND/OR). For sums or XOR, overlapping blocks double-count the middle elements.'
    ),
    q(
      'In a lazy segment tree supporting range-add and range-sum queries, why must `push(node, l, mid, r)` be called inside `query` as well as inside `add`?',
      [
        'Descending into children without pushing leaves their stored `total` values stale, missing pending updates saved at `node`.',
        'Because `query` modifies the underlying array elements even when no update occurred.',
        'Without `push` in `query`, recursion depth exceeds `4 * n`.',
        'Pushing in `query` is only needed when the queried range covers the entire array `[0, n)`.'
      ],
      0,
      'A non-zero `pending[node]` means `node` itself is up to date, while its children have not yet received that deferred update. Pushing before recursing keeps child totals accurate.'
    ),
    q(
      'How does a persistent segment tree create a new version after a single point update in `O(log n)` time and memory instead of copying all `O(n)` nodes?',
      [
        'It stores the full array in a Python `tuple` and relies on slicing to share memory.',
        'It allocates new copies only for the `O(log n)` nodes along the root-to-leaf path and shares all unchanged child subtrees with the previous version.',
        'It keeps implicit heap indices `2 * i` and `2 * i + 1` in a single `4 * n` list.',
        'It rebuilds the entire tree lazily only when a query asks for version `0`.'
      ],
      1,
      'Path copying duplicates only the ancestor nodes on the updated path and points their untouched child links to existing nodes, keeping every earlier root intact.'
    ),
    q(
      'In an implicit treap that reverses ranges `[l, r]` via `split` and `merge`, why must `push(v)` execute before reading `size[left[v]]` inside `split`?',
      [
        'Because `push(v)` recalculates the random priority of node `v`.',
        'Because `size[0]` becomes negative whenever `flip[v]` is `True`.',
        'If `flip[v]` is set, `left[v]` and `right[v]` are still swapped, so `size[left[v]]` would count the wrong side of the sequence.',
        'Pushing is only needed during the final in-order traversal, never during `split`.'
      ],
      2,
      'An unpushed reversal flag means the logical left subtree is still stored at `right[v]`. Calling `push(v)` first swaps the children so `k <= size[left[v]]` splits at the true position.'
    ),
    q(
      'In Python DSU on N = 300,000 nodes, why is iterative path halving (`parent[x] = parent[parent[x]]` in a `while` loop) often preferred over recursive `find(x)`?',
      [
        'Recursive `find(x)` changes the connected component IDs on every call.',
        'Iterative path halving avoids Python function-call overhead and eliminates any risk of `RecursionError` while preserving the same O(alpha(N)) amortized complexity.',
        'Iterative path halving reduces DSU space complexity from O(N) to O(1).',
        'Recursive path compression only works when the graph is a tree.'
      ],
      1,
      'Path halving keeps the exact same inverse-Ackermann amortized bound as full recursive path compression, but runs in a tight Python `while` loop with zero call-frame overhead or recursion-depth limits.'
    ),
    q(
      'A Fenwick Tree answers range sums `[L, R]` in O(log N) via `prefix(R) - prefix(L - 1)`, yet cannot answer arbitrary range minimum queries `[L, R]` directly. Why?',
      [
        'Because `min` is not invertible, so you cannot undo `min(1..L-1)` from `min(1..R)` to recover `min(L..R)`.',
        'Because `min` is not associative over integers.',
        'Because Fenwick Trees only store boolean values in Python lists.',
        'Because `i & -i` fails when array elements are negative.'
      ],
      0,
      'Standard Fenwick range queries subtract two prefix aggregates, which requires an invertible group operation like `+` or `^`. Non-invertible operations like `min` and `gcd` need a Segment Tree or Sparse Table.'
    ),
    q(
      'Why must an iterative `2 * N` Segment Tree maintain separate `res_l` and `res_r` accumulators when merging a non-commutative monoid such as matrix multiplication or maximum subarray sum?',
      [
        'Because Python refuses to update a single variable twice inside a `while l < r` loop.',
        'Left-side nodes are visited left-to-right while right-side nodes are visited right-to-left, so keeping `res_l = merge(res_l, tree[l])` and `res_r = merge(tree[r], res_r)` preserves exact sequence order before `merge(res_l, res_r)`.',
        'Because `res_l` stores only leaf values and `res_r` stores only internal nodes.',
        'Keeping two accumulators is only necessary when N is a power of 2.'
      ],
      1,
      'For non-commutative operations `merge(A, B) != merge(B, A)`. Appending `tree[l]` onto the right of `res_l` and prepending `tree[r]` onto the left of `res_r` ensures every merged segment stays strictly left-to-right.'
    ),
    q(
      'How does walking down a recursive max-Segment Tree find the smallest index `i >= l` with `a[i] >= x` in O(log N) instead of O(log² N) binary search over range queries?',
      [
        'It binary searches `i` from `l` to `N - 1` and caches every `query_max` result in a dictionary.',
        'It inspects every leaf in `[l, N)` in linear order and breaks on the first match.',
        'It prunes nodes completely left of `l` or with `tree[node] < x` and checks the left child before the right; any fully contained node with `tree[node] >= x` descends straight to a leaf without backtracking.',
        'It requires sorting the underlying array inside every internal segment tree node.'
      ],
      2,
      'At most O(log N) nodes straddle `l`, and the very first node inside `[l, N)` whose maximum is `>= x` is guaranteed to contain a valid leaf along a single downward path, bounding total visited nodes by O(log N).'
    ),
    q(
      'When finding the largest rectangle in a histogram of N bars using a monotonic increasing stack of indices, why is the total runtime O(N) despite the inner `while` loop?',
      [
        'The inner `while` loop runs at most twice per bar.',
        'Each of the N bar indices is pushed onto the stack once and popped at most once across the entire scan, capping total stack operations at 2N.',
        'Python lists optimize `pop()` inside a `while` loop to run in O(1) total across all pops.',
        'The stack height never exceeds log₂(N) elements.'
      ],
      1,
      'Even if one short bar pops many taller bars in a single step, every popped bar is permanently removed and never pushed again, so amortized work per bar is strictly O(1).'
    ),
    q(
      'In an offline Python Ordered Set backed by Coordinate Compression and a Fenwick Tree of size U, how does `find_by_order(k)` locate the 0-indexed k-th smallest element in O(log U) rather than O(log² U)?',
      [
        'It performs binary lifting over bit steps `1 << (U.bit_length() - 1)` down to `1`, advancing `idx += step` whenever `cur + bit[idx + step] < k + 1` in O(1) per bit.',
        'It calls `bisect_left` on `bit` directly because `bit` is already sorted.',
        'It runs binary search on rank `mid` and calls `prefix_sum(mid)` at every step.',
        'It keeps a second Python `set` sorted by rank and indexes it directly.'
      ],
      0,
      'Because `bit[idx + step]` stores the exact sum of the next disjoint power-of-two block `(idx, idx + step]`, walking powers of two downward reads each needed sum in O(1) without calling `prefix_sum` again.'
    ),
    q(
      'Why does an online Sqrt-Decomposed Bucket `SortedList` in Python split a bucket in half whenever `len(bucket) > 2 * LOAD`?',
      [
        'Because Python lists cannot hold more than 2,000 integers at once.',
        'Without splitting, repeated insertions into one key range concentrate all N elements into a single bucket, degrading `list.insert` and `list.pop` from O(sqrt(N)) to O(N).',
        'Splitting ensures `bisect_left(maxes, x)` runs in O(1) instead of O(log(N / LOAD)).',
        'Because `SortedList` only splits buckets during `order_of_key` queries.'
      ],
      1,
      'Keeping every bucket size bounded by `2 * LOAD ≈ O(sqrt(N))` ensures intra-bucket `list.insert`/`list.pop` stays O(sqrt(N)) even under adversarial sorted insertions into the same range.'
    ),
    q(
      'Why can a Sparse Table NOT support dynamic point updates `a[i] = x` in O(log N) time?',
      [
        'Because `min` is not associative after an element changes.',
        'Because Python `bit_length()` only works on static arrays.',
        'Because a single index `i` is covered by O(N) precomputed power-of-two blocks across higher levels, so modifying `a[i]` invalidates O(N) table entries.',
        'Because Sparse Tables only store values at even indices.'
      ],
      2,
      'At level `k`, up to `2^k` overlapping blocks contain index `i`, summing to `1 + 2 + 4 + ... = O(N)` affected entries per point update. Use a Segment Tree whenever updates are required.'
    ),
    q(
      'In a lazy segment tree supporting BOTH range-multiply (`a[i] *= m`) and range-add (`a[i] += c`), how must an existing pending tag `(mul, add)` be updated when a new range-multiply by `m2` arrives?',
      [
        'Update only `mul = mul * m2`, leaving `add` unchanged.',
        'Set `mul = m2` and reset `add = 0`.',
        'Multiply BOTH `mul = mul * m2` and `add = add * m2` because `m2 * (mul * x + add) = (m2 * mul) * x + (m2 * add)`.',
        'Add `m2` to `add` and leave `mul` unchanged.'
      ],
      2,
      'A pending affine tag represents `x -> mul * x + add`. Applying a subsequent multiplication by `m2` distributes over the deferred addition too, so both `mul` and `add` must be scaled by `m2`.'
    ),
    q(
      'How do you answer "k-th smallest element in subarray `a[l..r]`" in O(log U) using a persistent segment tree over coordinate-compressed ranks?',
      [
        'Build prefix frequency versions `root[0..N]` and walk down `root[r]` and `root[l - 1]` together, using `cnt(left[r]) - cnt(left[l - 1])` to decide whether to go left or right.',
        'Merge `root[l]` and `root[r]` into a brand-new segment tree on every query.',
        'Query `root[r]` alone and subtract `l` from `k`.',
        'Sort `a[l..r]` lazily inside the persistent nodes on the first query.'
      ],
      0,
      'Each prefix tree `root[i]` stores value counts for `a[0..i-1]`. Subtracting `root[l - 1]` from `root[r]` at each step isolates the exact frequency counts inside `[l..r]` during a single O(log U) descent.'
    ),
    q(
      'Why does a treap assign each node a uniform random priority and enforce the heap property on priorities alongside the BST property on keys?',
      [
        'Random priorities ensure the tree has the same distribution as a BST built from a random insertion order, giving O(log N) expected height even on sorted adversarial inputs.',
        'Random priorities allow `split` and `merge` to run in O(1) worst-case time.',
        'Heap priorities guarantee that every leaf sits at the exact same depth.',
        'Random priorities eliminate the need to store subtree `size` values in an implicit treap.'
      ],
      0,
      'A treap’s shape is uniquely determined by sorting nodes by priority and inserting them into a BST. Uniform random priorities make the tree balanced with O(log N) expected depth regardless of input key order.'
    ),
    q(
      'In a weighted (potential) DSU in Python storing `diff[x] = val[x] - val[parent[x]]`, after `ra = find(a)` and `rb = find(b)` (so `diff[a] = val[a] - val[ra]` and `diff[b] = val[b] - val[rb]`), what must `diff[ra]` be set to when attaching `parent[ra] = rb` to enforce `val[a] - val[b] = w`?',
      [
        '`diff[ra] = w`, because `ra` and `rb` inherit the edge weight directly.',
        '`diff[ra] = w + diff[b] - diff[a]`, because `val[ra] - val[rb] = (val[a] - diff[a]) - (val[b] - diff[b])`.',
        '`diff[ra] = w + diff[a] - diff[b]`, reversing the root offset signs.',
        '`diff[ra] = diff[a] + diff[b]`, ignoring `w` until path compression runs.'
      ],
      1,
      'Substituting `val[ra] = val[a] - diff[a]` and `val[rb] = val[b] - diff[b]` gives `diff[ra] = w + diff[b] - diff[a]`. Setting `diff[ra] = w` fails because it relates roots directly and ignores the existing offsets `diff[a]` and `diff[b]`.'
    ),
    q(
      'How do two Fenwick Trees `B1` and `B2` support BOTH range-add (`A[L..R] += v`) and range-sum queries in O(log N), when a single difference-array Fenwick Tree only supports point queries?',
      [
        'Store odd indices in `B1` and even indices in `B2`, then add both prefix sums.',
        'Store prefix minimums in `B1` and prefix maximums in `B2`, then subtract them.',
        'Add `+v` at `L` and `-v` at `R + 1` in `B1`, and `+v * (L - 1)` at `L` and `-v * R` at `R + 1` in `B2`, so `sum(A[1..x]) = x * prefix(B1, x) - prefix(B2, x)`.',
        'Run `B1` left-to-right and `B2` right-to-left using only `+v` updates at `L`.'
      ],
      2,
      'For any `x` inside `[L, R]`, `x * v - v * (L - 1) = v * (x - L + 1)`, and for `x > R`, `0 - (v * (L - 1) - v * R) = v * (R - L + 1)`. A single difference Fenwick only reconstructs `A[x]`, not `sum(A[1..x])`.'
    ),
    q(
      'Why does a recursive Segment Tree range query over any interval `[ql, qr]` visit at most `4 * ceil(log₂ N)` nodes instead of O(N)?',
      [
        'Because every leaf node is skipped whenever `qr - ql >= 2`.',
        'Because the tree stops recursing after checking depth 4.',
        'At every depth, at most two nodes partially overlap `[ql, qr]` (straddling `ql` or `qr`), while any fully contained node between them returns in O(1) without recursing further.',
        'Because Python caches overlapping node segments in a dictionary automatically.'
      ],
      2,
      'Any node strictly inside `[ql, qr]` terminates immediately, leaving at most two partially overlapping boundary nodes per level (one at `ql`, one at `qr`), each spawning at most two children for `<= 4 log₂ N` visited nodes.'
    ),
    q(
      'When summing `min(A[L..R])` across all subarrays of an array that may contain duplicate values using monotonic stacks for Previous Smaller Element and Next Smaller Element, why must one side use strict `<` and the other non-strict `<=`?',
      [
        'Using `<` on both sides double-counts subarrays with duplicate minimums and using `<=` on both skips them; asymmetric `<` on one side and `<=` on the other assigns each subarray a unique tie-broken minimum.',
        'Because Python’s `list.pop()` fails if two equal values stay on the stack.',
        'Because strict `<` on both sides changes the time complexity from O(N) to O(N²).',
        'Asymmetric comparisons are only needed when `A` contains negative numbers.'
      ],
      0,
      'On `A = [3, 3]`, symmetric strict `<` lets both `3`s claim `[0..1]` (double-counting it), while symmetric `<=` lets neither claim `[0..1]`. Using `<` left and `<=` right assigns every subarray uniquely to its leftmost minimum.'
    ),
    q(
      'When deleting elements from a Python Sqrt-Decomposed Bucket `SortedList` (`lists` and `maxes`), why must you remove a bucket from both `lists` and `maxes` as soon as it becomes empty (and refresh `maxes[b]` if its last element was popped)?',
      [
        'Because Python lists forbid nesting an empty list inside another list.',
        'Keeping empty buckets lets repeated insert/delete cycles accumulate O(Q) empty buckets (degrading queries to O(Q)), and stale `maxes[b]` values break `bisect_left(maxes, x)` routing.',
        'Because deleting the last element of a bucket automatically re-sorts all other buckets.',
        'Removing empty buckets is only needed to save 8 bytes per bucket; lookup correctness is unaffected.'
      ],
      1,
      'An empty bucket has no `bucket[-1]` maximum and leaves a dead slot in `maxes`, letting adversarial insert/delete loops bloat `len(lists)` to O(Q) and corrupting `bisect_left(maxes, x)` binary searches.'
    ),
    q(
      'Can a standard `O(N log N)` Sparse Table still answer static range SUM queries (a non-idempotent associative operation), and if so, at what query cost?',
      [
        'No: Sparse Tables can strictly only answer idempotent queries like `min`, `max`, and `gcd`.',
        'Yes, in `O(1)` time by overlapping two power-of-two blocks and subtracting the overlap.',
        'Yes, in `O(log N)` time by decomposing the range length `r - l` into disjoint powers of two and summing at most `⌊log₂ N⌋ + 1` non-overlapping blocks.',
        'Yes, in `O(sqrt(N))` time by scanning only even-numbered levels.'
      ],
      2,
      'Because addition is associative though not idempotent, overlapping blocks would double-count elements. Stepping `l += 1 << k` for each set bit `k` of `r - l` partitions `[l, r)` into disjoint precomputed blocks in `O(log N)`.'
    ),
    q(
      'In a lazy segment tree supporting BOTH range-assign (`a[i] = v`) and range-add (`a[i] += d`), how must pending tags `(has_set, set_val, add_val)` compose when a new update arrives at a node?',
      [
        'A new range-assign wipes any prior pending add (`has_set = True, set_val = v, add_val = 0`), while a new range-add increments `set_val += d` if `has_set` is true (else `add_val += d`).',
        'Always accumulate `add_val += d` and apply `add_val` BEFORE `set_val` during `push`.',
        'A new range-assign adds `v` onto `set_val` and keeps `add_val` untouched.',
        'Range-assign and range-add commute, so the order of applying `set_val` and `add_val` never matters.'
      ],
      0,
      'Assigning `v` overwrites all previous values and deferred additions on that segment, whereas adding `d` after an assign simply shifts the assigned constant to `v + d`. Applying `add` after a newer `set` or commuting them yields wrong sums.'
    ),
    q(
      'In Python/PyPy3, why should a persistent segment tree handling `N = 200,000` and `Q = 200,000` point updates store nodes in flat parallel lists (`lc`, `rc`, `val`) rather than `class Node` objects, and roughly how many nodes are created?',
      [
        'Only `4 * N` nodes are created, so `class Node` uses less memory than parallel lists.',
        'Flat lists reduce the node count per point update from `O(log N)` to `O(1)`.',
        'Because Python `class Node` instances cannot share child references across versions.',
        'Build plus `Q` path copies allocate `~2N + Q * (ceil(log₂ N) + 1) ≈ 4.2M` nodes; custom Python objects add ~150+ bytes of per-object header and GC overhead each (causing MLE/TLE), whereas flat integer arrays stay compact.'
      ],
      3,
      'At `~4.2 million` nodes, per-instance `__dict__` headers and GC tracking for Python objects blow past 256–512 MB limits and stall PyPy/CPython. Flat parallel integer lists (or `array(\'i\')`) cut memory by >5x and avoid GC pauses.'
    ),
    q(
      'In a 0-indexed implicit treap, how do you cut subarray `[l, r]` (inclusive) and move it to the front of the sequence in O(log N) expected time?',
      [
        'Split `a, bc = split(root, l)`, then `b, c = split(bc, r + 1)`, and set `root = merge(merge(b, a), c)`.',
        'Split `a, bc = split(root, l)`, then `b, c = split(bc, r - l + 1)`, and set `root = merge(merge(b, a), c)`.',
        'Split `a, bc = split(root, l + 1)`, then `b, c = split(bc, r - l)`, and set `root = merge(merge(a, c), b)`.',
        'Reverse `[0, r]` once using a lazy flip tag, which places `[l, r]` at the front in original order.'
      ],
      1,
      'After removing the first `l` elements into `a`, the remaining treap `bc` starts at original index `l`, so subarray `[l, r]` is its first `r - l + 1` elements. Splitting `bc` at `r + 1` overshoots by `l` elements and grabs the wrong suffix.'
    )
  ],
  // 06_Dynamic_Programming
  [
    q(
      'When implementing 0/1 Knapsack with a 1D array dp[0..W], why must the inner capacity loop run backward from W down to weight?',
      [
        'So each transition reads dp[w - weight] from the previous item’s state without using the same item multiple times.',
        'Because Python range loops execute faster when stepping by -1.',
        'To ensure smaller capacities are never updated.',
        'Because unbounded knapsack requires a backward loop while 0/1 knapsack requires a forward loop.'
      ],
      0,
      'Iterating w downward guarantees dp[w - weight] has not yet been updated during the current item’s pass, enforcing the 0/1 single-use constraint.'
    ),
    q(
      'What does tails[k] store in the O(N log N) Longest Increasing Subsequence (LIS) algorithm?',
      [
        'The smallest possible ending value of an increasing subsequence of length k + 1 seen so far.',
        'The number of increasing subsequences of length k + 1.',
        'The starting index of the longest increasing subsequence ending at index k.',
        'The maximum value among the first k + 1 elements.'
      ],
      0,
      'Keeping the smallest tail for each subsequence length makes tails monotonically increasing, allowing bisect_left to place each new element in O(log N) time.'
    ),
    q(
      'In Interval DP where dp[L][R] depends on narrower sub-intervals dp[L][k] and dp[k + 1][R], what must the outermost loop iterate over?',
      [
        'The interval length len from smallest to largest.',
        'The left endpoint L from 0 to N - 1.',
        'The split point k from 0 to N - 1.',
        'The right endpoint R from N - 1 down to 0.'
      ],
      0,
      'Because computing dp[L][R] of length len requires shorter intervals of length < len to be ready, iterating in increasing order of interval length satisfies all dependencies.'
    ),
    q(
      'In Digit DP with memoization across multiple queries `count_up_to(X)`, why should you only cache states where `tight` is `False`?',
      [
        'Because Python dictionaries cannot hash booleans when `tight` is `True`.',
        'Because `tight` states are visited more frequently than non-tight states.',
        'Caching `tight` states causes leading zeros to be counted twice.',
        'Non-tight states allow free digits `0..9` independent of `X`, whereas tight states depend on the specific upper-bound digits of `X`.'
      ],
      3,
      'Once a prefix is strictly smaller than `X`, all remaining positions allow digits `0..9` regardless of `X`, so non-tight DP results can be reused safely across every query.'
    ),
    q(
      'When computing the `n`-th term of a `k`-term linear recurrence via matrix exponentiation, what is the complexity, and how can you speed up many queries sharing the same matrix `A`?',
      [
        'Each power takes `O(k³ log n)`; precomputing `A^(2^j)` lets each query multiply a vector by selected powers in `O(k² log n)`.',
        'Each power takes `O(k² log n)`; precomputing `A^(2^j)` reduces each query to `O(1)`.',
        'Each power takes `O(k log n)`; storing `A` as a sparse dict removes matrix multiplication.',
        'Each power takes `O(k³ n)`; using `zip(*b)` reduces it to `O(k² n)`.'
      ],
      0,
      'Multiplying two `k × k` matrices costs `O(k³)`, so binary exponentiation takes `O(k³ log n)`. For many queries on the same `A`, multiplying precomputed `A^(2^j)` into a length-`k` vector costs `O(k²)` per bit.'
    ),
    q(
      'In the monotonic Convex Hull Trick using `collections.deque` (with decreasing slopes and increasing query points `p`), why can we safely `popleft()` the front line once the second line is `<=` it at `p`?',
      [
        'Because the deque can hold at most two lines at any point in the algorithm.',
        'Because query points `p` only increase and the second line has a smaller slope, so the front line can never become lower again for any future `p`.',
        'Because `popleft()` sorts the remaining lines by intercept in `O(1)`.',
        'Because lines with equal slopes always intersect at `p = 0`.'
      ],
      1,
      'With decreasing slopes, once a steeper-downward line overtakes the front line at `p`, it stays better for every later `p\' >= p`, so popping from the front preserves optimality in amortized `O(1)`.'
    ),
    q(
      'For Subset Sum ("is sum S <= 10^5 reachable from N <= 1000 positive integers?") in Python, why is bitset DP (`bits |= bits << w`) dramatically faster than a nested Python `for` loop over `dp[0..S]`?',
      [
        'Because Python integers automatically memoize all previous shifts in a cache.',
        'Python big-integer shifts and bitwise OR process 30–64 bits per C word instruction, turning O(N · S) Python bytecode iterations into O(N · S / W) native C operations.',
        'Because `bits |= bits << w` reduces the asymptotic worst-case complexity to O(N log S).',
        'Because a Python `int` can only store bits up to index 1000.'
      ],
      1,
      'Bitset DP packs every reachable sum `0..S` into one Python big integer. Shifting and ORing executes inside tight C word loops, slashing constant factors by ~50x–100x compared to a Python `for` loop.'
    ),
    q(
      'On an H × W grid counting right/down paths with blocked cells (`\'#\'`), what must `dp[r][c]` be whenever cell `(r, c)` is blocked — including `(0, 0)`?',
      [
        'Set `dp[r][c] = 0` for every blocked cell, including `(0, 0)`, before propagating transitions.',
        'Always initialize `dp[0][0] = 1` even if `(0, 0)` is blocked, then zero only cells with `r + c > 0`.',
        'Set `dp[r][c] = -1` so later additions subtract blocked paths automatically.',
        'Copy `dp[r - 1][c]` into blocked cells so horizontal paths are preserved.'
      ],
      0,
      'No valid path may stand on an obstacle, so every blocked cell carries `0` paths. Checking `(0, 0)` before setting `dp[0][0] = 1` prevents falsely counting paths when the start cell itself is blocked.'
    ),
    q(
      'When compressing an H × W right/down grid DP into a single 1D row `dp[0..W-1]` updated left-to-right via `dp[c] = (dp[c] + dp[c - 1]) % MOD`, why does this match the 2D recurrence?',
      [
        'Because `dp[c]` is overwritten before `dp[c - 1]` is computed.',
        'At column `c`, `dp[c]` still holds row `r - 1` (from above) while `dp[c - 1]` already holds row `r` (from the left), matching both 2D dependencies exactly.',
        'Because right-to-left and left-to-right updates produce identical results for grid path counting.',
        'Only when the grid is square (`H == W`).'
      ],
      1,
      'Scanning `c` from `0` to `W - 1` reads the old `dp[c]` (row `r - 1`, col `c`) and the freshly updated `dp[c - 1]` (row `r`, col `c - 1`), reproducing the full 2D DP in O(W) memory.'
    ),
    q(
      'How do you adapt the O(N log N) `tails` LIS algorithm in Python to compute the Longest Non-Decreasing Subsequence (allowing equal values `a[i] <= a[j]`)?',
      [
        'Replace `bisect_left(tails, x)` with `bisect_right(tails, x)` so equal values append after existing copies rather than overwriting the first copy.',
        'Sort the input array before running `bisect_left(tails, x)`.',
        'Negate every element `x` and keep `bisect_left(tails, -x)`.',
        'Keep `bisect_left(tails, x)` and add the number of duplicate values at the end.'
      ],
      0,
      '`bisect_left` replaces the first element `>= x` (enforcing strict `<`), whereas `bisect_right` replaces the first element `> x`, letting equal values extend the non-decreasing subsequence.'
    ),
    q(
      'In classic Interval DP (`dp[l][r] = min_{l <= k < r} (dp[l][k] + dp[k + 1][r] + cost(l, r))`) over N elements, what is the asymptotic time complexity and why?',
      [
        'O(N²), because there are O(N²) intervals and each takes O(1) time.',
        'O(N² log N), because binary search finds the split point `k` in O(log N) for every interval.',
        'O(N³), because there are O(N²) intervals `[l, r]` and each tries up to O(N) split points `k` between `l` and `r - 1`.',
        'O(2^N), because every element can independently be chosen as a split point.'
      ],
      2,
      'Across all `O(N²)` subarrays `[l, r]`, iterating over every valid split `l <= k < r` performs `sum_{len=2}^{N} (N - len + 1)(len - 1) = N(N² - 1)/6 = O(N³)` transitions.'
    ),
    q(
      'Why is computing a BFS/DFS preorder list `order` and iterating `for u in reversed(order):` strongly preferred over recursive Tree DP in Python when N = 200,000?',
      [
        'Reversing a preorder traversal visits every child strictly before its parent iteratively, avoiding Python recursion overhead and `RecursionError` on deep trees.',
        'Because recursive DFS cannot track parent pointers in an unrooted tree.',
        'Because reversing `order` sorts vertices by subtree size automatically.',
        'Because iterative post-order reduces Tree DP time complexity from O(N log N) to O(N).'
      ],
      0,
      'On a skewed path tree of 200,000 nodes, recursive Python DFS risks stack overflow and heavy frame allocation. Iterating `reversed(order)` processes all children before their parent in a flat O(N) loop.'
    ),
    q(
      'In a Rerooting Tree DP that computes the sum of distances `ans[u]` from every node `u` to all N nodes, how does `ans[v]` change when shifting the root across an edge from parent `u` to child `v` (with subtree size `sub[v]`)?',
      [
        '`ans[v] = ans[u] + sub[v] - (N - sub[v])`',
        '`ans[v] = ans[u] - sub[v] + (N - sub[v])`',
        '`ans[v] = ans[u] - 1`',
        '`ans[v] = ans[u] + N - 2`'
      ],
      1,
      'Moving the root from `u` to `v` brings all `sub[v]` vertices inside `v`’s subtree 1 edge closer (`-sub[v]`) and pushes all `N - sub[v]` vertices outside `v`’s subtree 1 edge farther (`+(N - sub[v])`).'
    ),
    q(
      'In Traveling Salesperson Bitmask DP `dp[mask][u]`, why is iterating `mask` in increasing integer order from `1` to `(1 << N) - 1` a valid topological DP order?',
      [
        'Because every transition adds an unvisited city `v` via `next_mask = mask | (1 << v)`, which strictly increases the integer value of `mask`.',
        'Because smaller integers always have more set bits than larger integers.',
        'Because `dp[mask][u]` only depends on `dp[mask - 1][u]`.',
        'Because bitmask transitions only move between masks with the same popcount.'
      ],
      0,
      'Setting an unset bit `v` always produces `mask | (1 << v) > mask`, so when the loop reaches `next_mask`, every predecessor state `mask` has already been completely finalized.'
    ),
    q(
      'When a Bitmask DP iterates over all masks `0..(1 << N) - 1` and for each mask loops over all its submasks via `sub = (sub - 1) & mask`, what is the total number of `(mask, sub)` pairs visited?',
      [
        'O(N · 2^N)',
        'O(4^N)',
        'O(3^N), because each of the N bit positions independently takes one of 3 valid states: (0, 0), (1, 0), or (1, 1).',
        'O(2^N), because each mask has at most 2 submasks.'
      ],
      2,
      'A submask cannot have bit `i = 1` when `mask` has bit `i = 0`, leaving exactly 3 choices per bit across `N` bits (`sum_{k=0}^{N} C(N, k) 2^k = 3^N`), making `N <= 15` fast.'
    ),
    q(
      'Why do Digit DP problems like "count integers in `[L, R]` with no two adjacent equal digits" need a `started` (leading-zero) boolean flag in the DP state?',
      [
        'Because Python `str(X)` prepends a leading `\'0\'` to every integer.',
        'Because without `started`, padding leading zeros before the first nonzero digit would be falsely treated as adjacent `0` digits, rejecting numbers like `5` or `42`.',
        'Because `started` replaces the `tight` flag whenever `L > 0`.',
        'Because Digit DP cannot count single-digit integers without multiplying the answer by 10.'
      ],
      1,
      'Leading zeros are empty placeholders, not actual digits of the number. Tracking `started` lets zeros pass freely until the first nonzero digit is placed, preventing false adjacency violations.'
    ),
    q(
      'Given the adjacency matrix `A` of a directed graph (`A[u][v]` = number of directed edges from `u` to `v`), what does entry `(A^k)[u][v]` represent?',
      [
        'The length of the shortest simple path from `u` to `v` using at most `k` edges.',
        'The number of simple paths (without repeated vertices) of length `k` from `u` to `v`.',
        'The exact number of directed walks of length `k` from `u` to `v` (allowing repeated vertices and edges).',
        'Whether `u` and `v` belong to the same Strongly Connected Component.'
      ],
      2,
      'Matrix multiplication sums `A^(k-1)[u][w] * A[w][v]` over all intermediate vertices `w`, which inductively counts every directed walk of exact length `k` from `u` to `v` in O(V³ log k) time.'
    ),
    q(
      'To apply Divide-and-Conquer DP optimization (reducing O(K N²) to O(K N log N)), which structural property must the optimal split index `opt(i, j)` satisfy?',
      [
        'Monotonicity across `j`: `opt(i, j) <= opt(i, j + 1)` for every layer `i` and index `j`.',
        'The transition cost `C(a, b)` must be a linear function of `b - a`.',
        'The optimal split must always equal `j // 2`.',
        'The DP table must depend on at least three previous layers at once.'
      ],
      0,
      'When `opt(i, j)` is non-decreasing in `j` (commonly proven via the quadrangle inequality), finding `opt(i, mid)` splits the valid `k`-search window into `[optL, opt]` for the left half and `[opt, optR]` for the right half.'
    ),
    q(
      'In Bounded Knapsack where an item of weight `w` and value `v` has quantity limit `c <= 10^5`, how does binary splitting reduce O(N · W · C) to O(N · W · log C) using standard 0/1 Knapsack?',
      [
        'Bundle copies into sizes `1, 2, 4, ..., 2^(k-1)` plus the remainder `c - (2^k - 1)`, then run backward 0/1 Knapsack on each of the `O(log c)` bundles.',
        'Run a forward unbounded-knapsack loop and stop once `w * c > W`.',
        'Create bundles of sizes `1, 2, 4, ..., 2^ceil(log₂ c)` without subtracting a remainder.',
        'Keep only one bundle of size `c` so the item is taken either `0` times or all `c` times.'
      ],
      0,
      'Every integer count in `[0, c]` is expressible as a subset sum of `{1, 2, ..., 2^(k-1), rem}` and their total equals exactly `c`. Using powers up to `2^ceil(log₂ c)` overshoots `c`, illegally letting you take more than `c` copies.'
    ),
    q(
      'Why can you NOT solve "minimum-cost path on an H × W grid with positive cell costs where you can move up, down, left, AND right" using standard row-by-row Grid DP?',
      [
        'Because 2D Python lists cannot be indexed by `r - 1` and `r + 1` in the same loop.',
        'Standard Grid DP works as long as you run one forward pass and one backward pass.',
        'Because row-by-row DP only works when cell costs can be negative.',
        'Four-directional edges create cycles in the cell state graph, so no topological ordering exists where all four neighbors are finalized before `(r, c)`; use Dijkstra (or BFS/0-1 BFS) instead.'
      ],
      3,
      'DP requires a DAG of state transitions. With 4-way movement, optimal paths can wind up and left around obstacles arbitrarily many times (so even two sweeps fail); Dijkstra resolves cyclic shortest paths in `O(HW log(HW))`.'
    ),
    q(
      'Given two permutations `A` and `B` of `1..N` with `N = 200,000`, how do you compute their Longest Common Subsequence (`LCS(A, B)`) in `O(N log N)` instead of `O(N²)`?',
      [
        'Sort both permutations and count how many indices match.',
        'Map each value `x` to its index `pos[x]` in `A`, transform `B` into `[pos[x] for x in B]`, and run `O(N log N)` LIS on the transformed array.',
        'Run KMP prefix function on `A + B` to find the longest shared border.',
        'Run standard LCS DP using a 1D rolling row of length `N`.'
      ],
      1,
      'Because every element appears once in each permutation, a subsequence of `B` appears in the same relative order in `A` iff its mapped indices `pos[B[i]]` are strictly increasing. A 1D LCS table only saves space, still taking `O(N²)` time.'
    ),
    q(
      'How do you adapt linear Interval DP to solve a circular problem over `N` elements (such as merging `N` piles of stones arranged in a ring) without complex modular wrap-around indexing?',
      [
        'Run linear Interval DP on `A` and take `dp[0][N - 1]`.',
        'Duplicate the array to `A = A + A` (length `2N`), run linear Interval DP for lengths `<= N`, and take `min(dp[i][i + N - 1] for i in range(N))`.',
        'Duplicate to `A = A + A` and return `dp[0][2 * N - 1] // 2`.',
        'Sort `A` in ascending order first so the circular cut always falls at index `0`.'
      ],
      1,
      'Every circular merging sequence leaves one untouched boundary between two adjacent piles, corresponding to a linear interval `[i, i + N - 1]` inside `A + A`. Returning `dp[0][2N - 1] // 2` merges `2N` piles instead of `N` and is wrong.'
    ),
    q(
      'In Tree Knapsack DP where vertex `u` merges child `v`’s table of size `sz[v]` into `u`’s current table of size `sz[u]` (`for a in range(sz[u]): for b in range(sz[v]): ...`) and then sets `sz[u] += sz[v]`, why is the total runtime across the whole tree `O(N²)` instead of `O(N³)`?',
      [
        'Because every vertex in a tree has degree at most `2`.',
        'Because `sz[u]` is capped at `sqrt(N)` at every internal node.',
        'Every unordered pair of vertices `(x, y)` in the tree contributes to the inner loop exactly once — at their unique Lowest Common Ancestor `LCA(x, y)` — bounding total inner iterations by `N(N - 1) / 2 = O(N²)`.',
        'Because Python skips empty slices automatically during nested loops.'
      ],
      2,
      'When subtree `v` merges into the already-processed part of `u`, the `sz[u] * sz[v]` inner iterations match each vertex in `v` with each vertex already merged into `u`, pairing them at their unique LCA once globally.'
    ),
    q(
      'In Sum over Subsets (SOS) DP (`for i in range(N): for mask in range(1 << N): if mask & (1 << i): F[mask] += F[mask ^ (1 << i)]`), why MUST bit `i` be the outer loop rather than `mask` outer and `i` inner?',
      [
        'Having `i` outer considers bits `0..N-1` in a fixed canonical order so each submask reaches `mask` via one unique path; putting `mask` outer lets a submask differing in 2+ bits be accumulated along multiple bit-flip orders (double-counting).',
        'Putting `mask` outer raises a `MemoryError` in Python.',
        'Both loop orders produce identical subset sums, but `i` outer is slightly faster.',
        'Putting `i` outer reduces complexity from `O(N · 2^N)` to `O(2^N)`.'
      ],
      0,
      'With `i` outer, stage `i` holds sums over submasks differing only in bits `0..i`, so adding `F[mask ^ (1 << i)]` counts each submask exactly once. With `mask` outer, `00` reaches `11` via both `01` and `10`, counting `A[00]` twice.'
    ),
    q(
      'In Python Digit DP for a huge range `[L, R]` where `L` and `R` are given as 1,000-digit strings, how do you avoid manually decrementing the string `L` by 1 while still keeping exact bounds?',
      [
        'Compute `count_up_to(R) - count_up_to(L)` directly; the single integer `L` never affects the count.',
        'Compute `count_up_to(R) - count_up_to(L) + is_valid(L)` (or track both `tight_low` and `tight_high` simultaneously after zero-padding `L` to `len(R)`).',
        'Convert `L` to a `float`, subtract `1.0`, and format it back to a string.',
        'Drop the last digit of `L` before calling `count_up_to(L)`.'
      ],
      1,
      '`count_up_to(R) - count_up_to(L)` counts integers in `(L, R]`, excluding `L` itself when `L` is valid. Checking `is_valid(L)` in `O(|L|)` restores `[L, R]` cleanly, whereas `float` loses all precision beyond 15 digits.'
    ),
    q(
      'To find the minimum-weight directed walk of EXACT length `k` between all pairs of vertices via tropical `(min, +)` matrix exponentiation (`C[i][j] = min_t(A[i][t] + B[t][j])`), how MUST the identity matrix `I` be initialized?',
      [
        '`I[i][i] = 1` on the diagonal and `I[i][j] = 0` off-diagonal, just like standard multiplication.',
        '`I[i][i] = 0` on the diagonal and `I[i][j] = +inf` off-diagonal, because `0` is the additive identity (`0 + w = w`) and `+inf` is the `min` identity (`min(inf, w) = w`).',
        'All entries initialized to `0`, so every walk starts with cost `0`.',
        '`I[i][i] = +inf` on the diagonal and `I[i][j] = 0` off-diagonal.'
      ],
      1,
      'In the `(min, +)` semiring, `0` acts as multiplicative identity (`0 + x = x`) and `+inf` acts as additive zero (`min(inf, x) = x`). Putting `0` off-diagonal invents fake zero-weight edges between every pair of vertices.'
    ),
    q(
      'When inserting a new line `y = m * x + b` into a monotonic min-Convex Hull Trick deque where equal slopes (`m == m_prev`) can occur, what breaks if you pass both lines straight into the standard intersection test `bad(a, b, c)`?',
      [
        'Parallel lines have `m_prev - m == 0` (zero denominator / degenerate `0 <= 0` cross-product), corrupting the hull; first handle `m == m_prev` by keeping only the line with the smaller intercept `b`.',
        'Nothing breaks because parallel lines intersect at `x = 0` in integer cross-multiplication.',
        'Equal slopes automatically trigger a Python `ZeroDivisionError` even when cross-multiplying.',
        'You must keep both parallel lines in the deque so future queries can average them.'
      ],
      0,
      'With equal slopes, one line is strictly dominated everywhere by the lower intercept. Feeding equal slopes into cross-multiplication yields `0 <= 0` regardless of intercepts, potentially popping the better line or leaving a dominated line on the hull.'
    )
  ],
  // 07_Graph_Algorithms
  [
    q(
      'In Breadth-First Search (BFS), why should you mark a neighbor vertex as visited at the moment it is enqueued rather than when it is dequeued?',
      [
        'To prevent the same vertex from being pushed into the queue multiple times by different neighbors in the same layer.',
        'Because collections.deque does not allow duplicate integers.',
        'To make BFS traverse the graph in depth-first order.',
        'Because dequeueing a vertex takes O(V) time.'
      ],
      0,
      'Marking on enqueue ensures each vertex enters the queue at most once, keeping total time and queue size strictly O(V + E).'
    ),
    q(
      'Why does Dijkstra’s algorithm fail on graphs with negative-weight edges?',
      [
        'It assumes popping the smallest distance in the priority queue finalizes that node, which a later negative edge could undercut.',
        'Python heapq raises an exception when tuple distances are negative.',
        'Negative weights always create an infinite cycle in every directed graph.',
        'Adjacency lists cannot store negative numbers.'
      ],
      0,
      'Dijkstra’s greedy invariant relies on non-negative weights so path distances never decrease as edges are added; use Bellman-Ford when negative weights exist.'
    ),
    q(
      'In Tarjan’s DFS on an undirected graph, when is a tree edge (u, v) from parent u to child v a bridge?',
      [
        'When low[v] > tin[u] (strictly greater).',
        'When low[v] >= tin[u] (greater than or equal).',
        'When low[v] == tin[v].',
        'When tin[u] > low[u].'
      ],
      0,
      'low[v] > tin[u] means no node in v’s subtree has a back-edge reaching u or any ancestor of u, so removing edge (u, v) disconnects v’s subtree.'
    ),
    q(
      'In Kosaraju’s algorithm, why do we run the second DFS on the reversed graph in reverse finish order of the first DFS?',
      [
        'Reversing the graph turns every directed cycle into a tree.',
        'Processing vertices in reverse finish order guarantees shortest paths inside each component.',
        'The vertex that finished last belongs to a source SCC (no incoming edges in the original graph), so searching from it in the reversed graph cannot escape into other SCCs.',
        'The reversed graph always has half as many edges as the original graph.'
      ],
      2,
      'In the condensation DAG, the highest finish time lies in a source component. Reversing all edges turns that source into a sink, so a search from it collects exactly that SCC and stops.'
    ),
    q(
      'In Hierholzer’s algorithm for an undirected graph, why must you pop edges off `adj[u]` as you inspect them instead of looping over `adj[u]` from index `0` each time?',
      [
        'Python lists cannot iterate over `(v, i)` tuples more than once.',
        'Popping edges is what distinguishes a directed graph from an undirected one.',
        'Without popping, `len(answer)` is always `m + 2` instead of `m + 1`.',
        'Re-scanning already-used edges whenever `u` is revisited degrades a high-degree vertex to `O(m²)` instead of `O(n + m)`.'
      ],
      3,
      'When a high-degree vertex is revisited many times, scanning from index `0` repeats dead checks quadratically. Popping each adjacency entry as it is inspected guarantees `O(n + m)` total time.'
    ),
    q(
      'In Dinic’s algorithm, why do we store each directed edge and its reverse residual edge at adjacent indices `2k` and `2k + 1` and keep a current-arc pointer `at[u]` per BFS phase?',
      [
        'Index `i ^ 1` locates the reverse edge in `O(1)`, and `at[u]` skips dead edges so each blocking-flow phase avoids retrying exhausted arcs.',
        'Index `i ^ 1` guarantees every edge has capacity `1`, and `at[u]` eliminates the need for BFS level graphs.',
        'Pairing edges at `i ^ 1` automatically converts maximum flow into a shortest path.',
        'Because `collections.deque` requires an even number of entries in `adj[u]`.'
      ],
      0,
      'Storing forward/reverse pairs at `i` and `i ^ 1` makes residual updates `O(1)`, and advancing `at[u]` past saturated or dead-end edges preserves Dinic’s polynomial blocking-flow bound.'
    ),
    q(
      'Why must a rollback DSU used inside a time-segment tree for offline dynamic connectivity omit path compression?',
      [
        'Path compression makes union by size return the wrong connected component count.',
        'Path compression mutates many `parent` pointers during `find`, which cannot be undone in `O(1)` per union, whereas union by size alone keeps `find` `O(log n)` with one stack entry per merge.',
        'Python cannot run path compression inside a segment tree traversal.',
        'Without path compression, `find` runs in `O(1)` worst-case time.'
      ],
      1,
      'Rollback DSU pops `(child, parent)` changes from a history stack on leaving a time node. Union by size keeps tree depth `O(log n)` while touching only one `parent` and one `size` entry per merge.'
    ),
    q(
      'On a graph whose edge weights are exclusively `0` or `1`, why does 0-1 BFS with `collections.deque` find shortest paths in O(V + E) instead of Dijkstra’s O((V + E) log V)?',
      [
        'Pushing 0-weight relaxations with `appendleft` and 1-weight relaxations with `append` keeps the deque ordered by distance without needing a logarithmic heap.',
        'Because 0-weight edges can be deleted from the graph before running standard BFS.',
        'Because `collections.deque` automatically sorts its elements in O(1) on every push.',
        'Because 0-1 BFS never relaxes any vertex more than once.'
      ],
      0,
      'At any instant, the deque contains vertices at distance `d` in front followed by vertices at distance `d + 1` in back. Pushing `d + 0` to the front and `d + 1` to the back preserves monotonic pop order in O(1).'
    ),
    q(
      'In Kahn’s BFS topological sort on a directed graph with N vertices, how do you verify in O(1) after the queue empties whether the graph contains a directed cycle?',
      [
        'Check if the last popped vertex has `out_degree == 0`.',
        'Check if `len(topo_order) < N`: vertices left with positive in-degree exist if and only if the graph contains a directed cycle.',
        'Check if the initial queue contained more than one vertex.',
        'Check if the number of edges `M` is greater than or equal to `N`.'
      ],
      1,
      'Every vertex in a DAG eventually reaches `in_degree == 0` and enters `topo_order`. Any directed cycle keeps every cycle vertex at `in_degree >= 1`, so `len(topo_order) < N` is an exact cycle detector.'
    ),
    q(
      'How do you compute the lexicographically smallest topological ordering of a DAG in O((V + E) log V) in Python?',
      [
        'Sort every adjacency list `adj[u]` and run standard BFS with `collections.deque`.',
        'Run DFS from vertex 1 to N and reverse the finish order.',
        'Replace the FIFO queue in Kahn’s algorithm with a min-heap (`heapq`) so you always pop the smallest available zero-in-degree vertex next.',
        'Sort the output of any valid topological sort in ascending order.'
      ],
      2,
      'At each step, the set of vertices that can legally appear next is exactly the set of remaining zero-in-degree vertices. Using `heapq` greedily picks the minimum index among them at every position.'
    ),
    q(
      'In Python Dijkstra using `heapq`, why is checking `if d > dist[u]: continue` right after `d, u = heapq.heappop(pq)` critical for preventing TLE?',
      [
        'Because `heapq` returns tuples in descending order unless stale entries are skipped.',
        'Because `heapq` lacks `decrease-key`, pushing improved distances leaves stale copies in the heap; skipping them prevents re-scanning `adj[u]` repeatedly and degrading to O(E²).',
        'Because without that check, `dist[u]` can become negative on non-negative graphs.',
        'Because `heapq.heappop` does not remove the popped element unless `d == dist[u]`.'
      ],
      1,
      'A vertex whose distance improves `k` times sits in the heap `k` times. Without `if d > dist[u]: continue`, every outdated pop loops over all outgoing edges of `u`, blowing up runtime on dense relaxations.'
    ),
    q(
      'In Floyd–Warshall, why MUST the intermediate vertex `k` be the outermost loop (`for k ... for i ... for j ...`) instead of the innermost loop?',
      [
        'Putting `k` outermost preserves the DP invariant that `dist[i][j]` already stores the shortest path using intermediates `{0..k-1}` before considering paths through `k`; putting `k` innermost misses multi-hop updates.',
        'Putting `k` innermost causes an `IndexError` on `dist[k][j]`.',
        'Both loop orders compute the exact same distances, but `k` outermost is faster in Python.',
        'Putting `k` outermost is only needed when the graph has negative-weight edges.'
      ],
      0,
      'Floyd–Warshall builds `dp[k][i][j]` from `dp[k-1][i][k] + dp[k-1][k][j]`. Moving `k` inside tests only 1-intermediate detours before `dist[i][k]` and `dist[k][j]` have been relaxed through earlier intermediates.'
    ),
    q(
      'In Bellman–Ford from source S on an N-vertex graph, if an edge `(u, v, w)` still relaxes on the N-th pass, what does that prove — and why is `dist[T]` NOT automatically `-infinity`?',
      [
        'It proves the graph is disconnected from S.',
        'It proves a negative cycle is reachable from S, but `dist[T]` is `-infinity` only if target T is also reachable from that negative cycle.',
        'It proves every vertex in the graph lies on a negative cycle.',
        'It proves the shortest path from S to T uses exactly N edges.'
      ],
      1,
      'A relaxation on pass N certifies a negative cycle reachable from S, yet that cycle may sit in a dead-end branch that has no path to T. Run BFS/DFS from all N-th-pass relaxed nodes to mark which targets reach `-infinity`.'
    ),
    q(
      'Why does the Cut Property guarantee that the lightest edge `e` crossing any partition `(S, V \\ S)` of a connected weighted graph belongs to some Minimum Spanning Tree?',
      [
        'Because `e` is always the lightest edge in the entire graph.',
        'By an exchange argument, if an MST omits `e`, adding `e` forms a cycle containing another crossing edge `e\'` with `w(e\') >= w(e)`; replacing `e\'` with `e` keeps a spanning tree of no greater weight.',
        'Because every spanning tree can only contain one edge crossing any cut.',
        'Because removing `e` always disconnects the graph into two equal halves.'
      ],
      1,
      'Any spanning tree must cross the cut `(S, V \\ S)` at least once. Swapping a heavier crossing edge on the cycle created by `e` for `e` yields a valid spanning tree with weight `<=` the original, proving `e` is safe.'
    ),
    q(
      'On a complete graph with V = 2,000 vertices (E ≈ 2 × 10^6 edges) in Python, why is unheaped O(V²) Prim’s algorithm faster and much lighter on memory than Kruskal’s O(E log E)?',
      [
        'Kruskal cannot run on complete graphs because every vertex has degree V - 1.',
        'Kruskal must materialize and sort ~2 × 10^6 edge tuples in O(E log E) time and memory, whereas unheaped Prim does ~4 × 10^6 scans and computes edge weights on the fly in O(V) memory.',
        'Unheaped Prim uses a Fenwick tree internally to avoid scanning vertices.',
        'Kruskal requires `V²` union-find calls on a complete graph.'
      ],
      1,
      'When `E = Θ(V²)`, storing and sorting millions of Python edge tuples triggers heavy memory and sort overhead. Dense Prim maintains only `min_edge[0..V-1]` in O(V) space and runs in `O(V²)`.'
    ),
    q(
      'In Tarjan’s DFS for articulation points (cut vertices), why does the DFS root use the rule `dfs_children >= 2` instead of the non-root condition `low[v] >= tin[u]`?',
      [
        'Because the DFS root has no `low` value defined.',
        'Because `tin[root] == 0` makes `low[v] >= tin[root]` trivially true for EVERY child `v`, even if the root has only one DFS child and is not a cut vertex.',
        'Because a DFS root can never be an articulation point.',
        'Because non-root vertices only need `low[v] > tin[u]`.'
      ],
      1,
      'No back-edge can reach a timestamp smaller than `tin[root]`, so `low[v] >= tin[root]` holds automatically for every child of the root. Removing the root disconnects its children iff it has at least two separate DFS subtrees.'
    ),
    q(
      'After contracting every Strongly Connected Component (SCC) of a directed graph into a single super-node, what property MUST the resulting condensation graph satisfy?',
      [
        'It is always a tree with `SCC_count - 1` edges.',
        'It is always a Directed Acyclic Graph (DAG): any cycle among distinct SCCs would make all their vertices mutually reachable, contradicting maximality of SCCs.',
        'Every super-node has equal in-degree and out-degree.',
        'It always has at most one source SCC and one sink SCC.'
      ],
      1,
      'If two or more distinct SCCs formed a directed cycle in the condensation graph, every vertex in those SCCs could reach every other vertex in the cycle, meaning they would have merged into a single SCC.'
    ),
    q(
      'Assuming all edges of a directed graph lie in a single weakly connected component, what are the exact degree conditions for an Eulerian path (not a circuit) from `s` to `t` (`s != t`)?',
      [
        'Every vertex satisfies `in[v] == out[v]`.',
        '`out[s] - in[s] == 1`, `in[t] - out[t] == 1`, and `in[v] == out[v]` for every other vertex `v`.',
        'Exactly two vertices have odd total degree `in[v] + out[v]`.',
        '`in[s] == 0` and `out[t] == 0`, with arbitrary degrees elsewhere.'
      ],
      1,
      'Every intermediate vertex must be entered and exited equally often (`in[v] == out[v]`). The path leaves `s` one extra time (`out[s] = in[s] + 1`) and finishes at `t` one extra time (`in[t] = out[t] + 1`).'
    ),
    q(
      'When solving maximum bipartite matching via Dinic’s algorithm on a unit-capacity flow network, what is Dinic’s worst-case time complexity?',
      [
        'O(V² E), the same bound as arbitrary integer capacities.',
        'O(E sqrt(V)), because unit vertex capacities bound the number of BFS blocking-flow phases by O(sqrt(V)).',
        'O(V + E), because one BFS phase finds the entire maximum matching.',
        'O(E log V), because each augmenting path halves the residual graph.'
      ],
      1,
      'In unit-capacity networks (like Hopcroft–Karp / bipartite matching), after `sqrt(V)` BFS phases the shortest augmenting path has length `>= sqrt(V)`, so at most `sqrt(V)` vertex-disjoint paths remain, giving O(E sqrt(V)).'
    ),
    q(
      'In offline dynamic connectivity over Q queries using a time segment tree and rollback DSU, why is the total complexity O(Q log² Q) (assuming N = O(Q))?',
      [
        'Each edge’s active interval `[l, r)` splits into at most O(log Q) segment tree nodes, and each edge performs one O(log N) union-by-size merge plus one O(1) rollback during the DFS.',
        'Because rollback DSU runs `find` in O(1) and the segment tree has depth Q.',
        'Because every query rebuilds the entire DSU from scratch in O(log² Q).',
        'Because edges can only be inserted at leaves of the time segment tree.'
      ],
      0,
      'An interval `[l, r)` decomposes into at most `2 * ceil(log₂ Q)` canonical nodes in the time segment tree. Visiting the tree performs O(Q log Q) total merges, each costing O(log N) without path compression.'
    ),
    q(
      'When testing whether an undirected graph on `N` vertices is bipartite via BFS 2-coloring, why does launching a single BFS from vertex `0` often return Wrong Answer?',
      [
        'Because BFS can only color trees and fails on even-length cycles.',
        'Because the graph may be disconnected, hiding an odd cycle inside another component never reached from vertex `0`; you must start BFS from every uncolored vertex `0..N-1`.',
        'Because vertex `0` must always be colored `1` rather than `0`.',
        'Because DFS is required for bipartite checking while BFS only checks connectivity.'
      ],
      1,
      'A graph is bipartite iff EVERY connected component is 2-colorable (has no odd cycle). Looping `for s in range(N): if color[s] == -1: bfs(s)` visits every component in `O(V + E)` total time without missing isolated odd cycles.'
    ),
    q(
      'In DFS-based topological sort on a DAG, you append each vertex `u` to `order` only AFTER all outgoing edges from `u` finish (post-order). What happens if you forget to reverse `order`?',
      [
        'You get a reverse topological ordering where every directed edge `u -> v` has `v` appearing BEFORE `u` instead of `u` before `v`.',
        'The output is still a valid forward topological ordering because DFS visits sources first.',
        'The list `order` omits all vertices with in-degree `0`.',
        'Forgetting to reverse only matters when the DAG has multiple components.'
      ],
      0,
      'In a DAG, exploring `u -> v` finishes `v` strictly before `u` finishes, so post-order places sinks first and sources last. Reversing `order` ensures every directed edge goes left-to-right from `u` to `v`.'
    ),
    q(
      'A shortest-path problem lets you apply up to `K` discount coupons (each halving one edge’s weight along your route). Why does running plain Dijkstra once and halving the `K` heaviest edges on that path fail, and how do you solve it?',
      [
        'A route that is longer without coupons may contain a few huge edges that become cheapest once discounted; run layered Dijkstra on states `(u, used)` (`0 <= used <= K`) with `N * (K + 1)` nodes.',
        'Running plain Dijkstra once always works because coupons are monotonic across edge weights.',
        'Divide every edge weight in the graph by `2^K` first and then run standard Dijkstra.',
        'Run Bellman–Ford for `K` iterations instead of Dijkstra.'
      ],
      0,
      'For `K = 1`, a direct edge `[100]` drops to `50` and beats a path `[40, 40]` (which drops to `60`), even though `80 < 100` without coupons. Modeling `(u, used)` in Dijkstra finds the global optimum in `O((E · K) log(V · K))`.'
    ),
    q(
      'After running Floyd–Warshall on a weighted directed graph (initialized with `dist[i][i] = 0`), how do you check whether a specific pair `(u, v)` can achieve arbitrarily negative path weight (`-inf`)?',
      [
        'Check only whether `dist[u][v] < 0`.',
        'Check whether there exists any vertex `k` such that `dist[u][k] < INF`, `dist[k][v] < INF`, AND `dist[k][k] < 0`.',
        'Check whether `dist[u][u] < 0` and `dist[v][v] < 0` simultaneously.',
        'Floyd–Warshall cannot detect negative cycles at all; only Bellman–Ford can.'
      ],
      1,
      '`dist[k][k] < 0` proves vertex `k` lies on a negative cycle. A path from `u` to `v` can loop around that cycle infinitely often iff `u` can reach `k` and `k` can reach `v`; checking `dist[u][v] < 0` alone confuses finite negative paths with `-inf`.'
    ),
    q(
      'Why does the unique simple path between `u` and `v` inside ANY Minimum Spanning Tree also minimize the maximum edge weight (bottleneck) over all `u–v` paths in the graph?',
      [
        'Because an MST always minimizes the sum of edge weights on every pair’s path.',
        'By Kruskal’s algorithm / the Cycle Property, `u` and `v` first become connected in the MST at the exact smallest threshold `W` for which edges of weight `<= W` connect `u` and `v`.',
        'Because an MST contains only the `N - 1` lightest edges of the graph.',
        'Only when all edge weights in the graph are strictly positive and distinct.'
      ],
      1,
      'An MST does NOT minimize path sums (shortest paths differ from MST paths), yet adding edges in non-decreasing weight order connects `u` and `v` in the MST at the exact minimum possible bottleneck weight `W`, making every MST path minimax-optimal.'
    ),
    q(
      'When running Tarjan’s bridge-finding DFS on an undirected multigraph (which may contain parallel edges between `u` and `v`), why does `if v == parent: continue` produce Wrong Answer?',
      [
        'Because parallel edges are automatically merged by Python adjacency lists.',
        'Because parallel edges cause `tin[v]` to overflow `N`.',
        'Skipping by vertex `v == parent` ignores BOTH copies of a parallel edge, falsely reporting them as a bridge even though the second copy forms a cycle; filter by `edge_id == parent_edge_id` instead.',
        'Because `low[v] > tin[u]` becomes `low[v] >= tin[u]` on multigraphs.'
      ],
      2,
      'Two parallel edges between `u` and `v` form a 2-edge cycle, so removing either edge leaves `u` and `v` connected. Only the exact incoming tree edge should be skipped (`edge_id == parent_edge_id`) so the second copy updates `low[u] = min(low[u], tin[v])`.'
    ),
    q(
      'In 2-SAT solved via Strongly Connected Components, why must each clause `(A OR B)` add BOTH directed implication edges `(!A -> B)` AND `(!B -> A)` rather than only `(!A -> B)`?',
      [
        'Adding only one edge leaves the graph acyclic so Kosaraju finishes faster.',
        'Adding `(!B -> A)` is only required for Tarjan’s SCC and not for Kosaraju’s SCC.',
        'Both edges are only needed when `A` and `B` are the same variable.',
        'The clause `(A OR B)` is logically equivalent to both contrapositives; omitting `(!B -> A)` breaks skew-symmetry so forced chains from `!B` to `A` are missed, yielding invalid truth assignments or false satisfiability.'
      ],
      3,
      'If `B` is forced false by another clause, `(!B -> A)` is the exact edge that forces `A` true (and detects contradiction if `A` is also forced false). Skew-symmetry ensures every SCC has a dual negated SCC in reverse topological order.'
    ),
    q(
      'In Hierholzer’s algorithm for an Eulerian trail/circuit, why MUST you append vertex `u` to `path` in post-order (only after all outgoing edges from `u` are exhausted) and reverse at the end, instead of appending `u` in pre-order on entry?',
      [
        'Pre-order can walk down a dead-end trail to the sink before exploring a side cycle attached to `u`, making it impossible to splice the side cycle back at `u`; post-order unwinds dead ends first and splices cycles seamlessly before reversing.',
        'Pre-order produces the exact same trail in reverse order.',
        'Pre-order visits every edge twice and runs in `O(m²)` time.',
        'Post-order is only needed for undirected graphs, never for directed graphs.'
      ],
      0,
      'If `u` has both a cycle `u -> a -> u` and a final edge `u -> t`, entering `u -> t` first stalls at `t` with `u -> a -> u` unvisited. Post-order outputs `t`, backtracks to `u`, traverses `u -> a -> u`, outputs `a, u`, and reverses to `u -> a -> u -> t`.'
    ),
    q(
      'How do you model vertex capacities `cap(u)` (or vertex-disjoint `S–T` paths) in standard edge-capacitated Dinic’s Max Flow?',
      [
        'Cap every outgoing edge of `u` at `cap(u)` without changing the vertex set.',
        'Split each vertex `u` into `u_in` and `u_out` connected by one directed edge `u_in -> u_out` of capacity `cap(u)` (or `1` for vertex-disjoint paths), routing incoming edges to `u_in` and outgoing edges from `u_out`.',
        'Run Dinic’s algorithm twice and take the minimum of the two flows.',
        'Subtract `cap(u)` from the residual capacity of reverse edges after each BFS phase.'
      ],
      1,
      'Capping outgoing edges individually still lets `deg_out(u) * cap(u)` total flow pass through `u`. Splitting `u` into `u_in -> u_out` funnels all flow entering `u` through a single bottleneck arc of capacity `cap(u)`.'
    ),
    q(
      'In offline dynamic connectivity where the same undirected edge `(u, v)` can be added multiple times before being removed once (multigraph queries), why does a plain `since[(u, v)] = t` dict break and how do you fix it?',
      [
        'Overwriting `since[(u, v)]` loses the earlier active copy and the first removal deletes the edge prematurely while copies remain; maintain a multiplicity counter `active[(u, v)]` (opening on `0 -> 1` and closing only on `1 -> 0`).',
        'A plain `since` dict works automatically because DSU ignores parallel edges.',
        'Duplicate edge additions can simply be ignored without tracking removals.',
        'Store `(u, v)` in a Python `set` instead of a `dict` so duplicates are discarded.'
      ],
      0,
      'If `(1, 2)` is added at `t = 1` and `t = 2`, then removed once at `t = 3`, one copy is STILL active for `t >= 3`. Tracking reference count `active[(u, v)]` emits `[1, Q)` instead of wrongly disconnecting `(1, 2)` at `t = 3`.'
    )
  ],
  // 08_Trees_and_LCA
  [
    q(
      'What key property of an Euler tour (DFS entry and exit timestamps tin[u]..tout[u]) makes it useful for subtree queries?',
      [
        'Every vertex u’s entire subtree maps to a single contiguous range [tin[u], tout[u]] in the flattened array.',
        'Vertices are ordered by their distance from the root in ascending BFS order.',
        'It reduces the tree height to O(log N) without changing parent pointers.',
        'It sorts the children of every node by their degree.'
      ],
      0,
      'Because DFS explores all descendants of u before leaving u, the timestamps [tin[u], tout[u]] form a contiguous interval ideal for Fenwick or Segment Tree range queries.'
    ),
    q(
      'Once you compute w = LCA(u, v) in a rooted tree with node depths depth[], what is the number of edges on the simple path between u and v?',
      [
        'depth[u] + depth[v] - 2 * depth[w]',
        'depth[u] + depth[v] - depth[w]',
        'abs(depth[u] - depth[v])',
        'depth[u] + depth[v] + 2 * depth[w]'
      ],
      0,
      'The path climbs from u to w (depth[u] - depth[w] edges) and descends from w to v (depth[v] - depth[w] edges), summing to depth[u] + depth[v] - 2 * depth[w].'
    ),
    q(
      'In the two-BFS algorithm for tree diameter, what does the first BFS from an arbitrary node X find?',
      [
        'A farthest node A from X, which is guaranteed to be one of the endpoints of the tree’s diameter.',
        'The centroid of the tree where all branches have size <= N / 2.',
        'The exact diameter length directly without needing a second traversal.',
        'The Lowest Common Ancestor of the deepest leaves.'
      ],
      0,
      'In any tree, a vertex farthest from an arbitrary starting node is always a diameter endpoint; a second BFS from A finds the opposite endpoint B and the diameter.'
    ),
    q(
      'Why does any root-to-node path in a Heavy-Light Decomposition cross at most `O(log n)` heavy chains?',
      [
        'Because every heavy chain is forced to have length exactly `√n`.',
        'Because each node in a rooted tree has at most two children.',
        'Stepping down a light edge enters a child whose subtree has at most half the size of the parent’s subtree, which can happen at most `⌊log₂ n⌋` times.',
        'Because HLD re-roots the tree at the node with maximum degree.'
      ],
      2,
      'The heavy child has the largest subtree, so every light child has `size[v] <= size[parent] / 2`. Halving the subtree size on each light edge bounds the number of chain transitions by `log₂ n`.'
    ),
    q(
      'When counting paths of length `k` through a centroid `c` in Centroid Decomposition, why must you query `count[k - depth[v]]` for an entire child piece before adding that piece’s depths into `count`?',
      [
        'Because `count` must be cleared to `0` after every single vertex.',
        'Because Python cannot read and write `count` inside the same loop.',
        'Updating before querying would omit paths that end at the centroid `c` itself.',
        'Updating `count` mid-piece would pair two vertices from the same child branch, whose simple path does not pass through `c`.'
      ],
      3,
      'A path passes through `c` only when its endpoints lie in different branches of `c` (or one endpoint is `c` via `count[0] = 1`). Querying a whole branch before inserting it avoids same-branch false pairs.'
    ),
    q(
      'In Binary Lifting for LCA, why must you check `if u == v: return u` immediately after equalizing depths, BEFORE running the joint upward lifting loop?',
      [
        'Because `up[k][u]` is undefined when `u == v`.',
        'If one node is an ancestor of the other, lifting to equal depth already lands on the LCA (`u == v`); skipping the check falls through to `return up[0][u]`, wrongly returning the LCA’s parent.',
        'Because Python loops cannot run when `u == v`.',
        'Only when `u` and `v` are both leaves of the tree.'
      ],
      1,
      'The simultaneous lifting loop keeps `u != v` so they stop directly below their LCA and returns `up[0][u]`. When `u` already equals `v` after depth equalization, `u` itself is the LCA and returning `up[0][u]` overshoots by one edge.'
    ),
    q(
      'In Heavy-Light Decomposition storing each tree edge’s weight on its deeper endpoint, once `head[u] == head[v]` with `pos[u] <= pos[v]`, why does the final path query cover `[pos[u] + 1, pos[v]]` instead of `[pos[u], pos[v]]`?',
      [
        'Because `pos[u]` is always `0` and segment trees are 1-indexed.',
        'The entry at `pos[u]` (the LCA) stores the edge connecting `LCA` to `parent[LCA]`, which is NOT on the path between `u` and `v`; starting at `pos[u] + 1` excludes that external edge.',
        'Because `pos[u]` stores the weight of the edge incident to `v`.',
        'Skipping `pos[u]` is only needed when `u` is the root of the tree.'
      ],
      1,
      'Pushing edge weights down to child nodes maps every edge on the `u–v` path to a node strictly below `LCA(u, v)`. Excluding `pos[LCA]` via `pos[u] + 1` ensures the edge above the LCA is never included.'
    ),
    q(
      'Why is the recursion depth of Centroid Decomposition bounded by `⌊log₂ N⌋`, ensuring O(N log N) total vertex visits across all levels?',
      [
        'Because every centroid has degree at most 2.',
        'Removing a centroid splits a component of size S into pieces each of size at most `⌊S / 2⌋`, so component sizes halve at every recursion level.',
        'Because Centroid Decomposition converts the tree into a balanced binary heap in place.',
        'Because each vertex is visited at most twice during the entire algorithm.'
      ],
      1,
      'By definition of a centroid, every remaining connected component after deleting the centroid has size `<= S / 2`. Halving S at every level limits the centroid tree height to `⌊log₂ N⌋`, so each vertex participates in O(log N) centroid subproblems.'
    ),
    q(
      'Why does the classic two-BFS / two-DFS algorithm for tree diameter succeed for all non-negative edge weights yet FAIL if the tree can have negative edge weights?',
      [
        'Because BFS cannot traverse negative edges in a tree.',
        'With negative weights, the farthest vertex from an arbitrary start `X` need not be a diameter endpoint (a heavy negative edge can hide a large positive branch); use `O(N)` Tree DP tracking the two deepest downward paths at each node instead.',
        'Because a tree with negative edge weights always has a negative cycle.',
        'Two-BFS still works if you add `10^9` to every edge weight first.'
      ],
      1,
      'Adding a constant `C` biases longer paths (more edges) over shorter heavy paths, and a negative edge near `X` can make a leaf outside the true diameter look farthest from `X`. Tree DP checks every node’s top-two downward paths in `O(N)`.'
    ),
    q(
      'How does Binary Lifting answer static "maximum edge weight on the simple path between `u` and `v`" in `O(log N)` per query without building Heavy-Light Decomposition?',
      [
        'Store only `max_to_root[u]` and return `max(max_to_root[u], max_to_root[v])`.',
        'Alongside `up[k][u]`, precompute `mx[k][u] = max(mx[k - 1][u], mx[k - 1][up[k - 1][u]])`, and take the maximum over every jump taken while lifting `u` and `v` up to `LCA(u, v)`.',
        'Subtract `max_to_root[lca]` from `max_to_root[u] + max_to_root[v]`.',
        'Run Binary Lifting only from `u` to the root and ignore `v`.'
      ],
      1,
      'Because `max` is not invertible, `max_to_root` cannot cancel edges above `LCA(u, v)`. Pairing `up[k][u]` with `mx[k][u]` aggregates the exact `2^k`-edge segments climbed from `u` and `v` up to `LCA(u, v)` in `O(log N)`.'
    ),
    q(
      'When answering non-commutative directed path queries from `u` to `v` (such as matrix composition or string hashing) with Heavy-Light Decomposition, why can you NOT fold all climbed segments into a single accumulator?',
      [
        'Climbing from `u` to `LCA` traverses chains bottom-to-top (decreasing `pos`, needing reverse merges) while descending from `LCA` to `v` traverses top-to-bottom (increasing `pos`); you must keep separate `u`-side and `v`-side accumulators using both forward and reverse node aggregates.',
        'Because HLD cannot locate `LCA(u, v)` when operations are non-commutative.',
        'Because HLD chains reverse their `pos` indices automatically whenever `u > v`.',
        'Non-commutative path queries require Centroid Decomposition and are impossible on HLD.'
      ],
      0,
      'A heavy chain’s segment tree stores nodes top-to-bottom (`pos[head]` to `pos[tail]`). The `u -> LCA` leg walks upward (requiring reversed segment composition) and the `LCA -> v` leg walks downward, so both orientations must be tracked separately before merging.'
    ),
    q(
      'In Python Centroid Decomposition counting paths of length `k` using a global frequency list `cnt = [0] * (N + 1)`, why does resetting `cnt = [0] * (N + 1)` at every centroid cause TLE?',
      [
        'Because Python cannot allocate a list inside a recursive function.',
        'There are `N` centroids in total (most with tiny components), so an `O(N)` clear per centroid degrades total time from `O(N log N)` to `O(N²)`; reset only `cnt[1..max_depth]` (or a `touched` list) in `O(compSize)`.',
        'Because resetting `cnt` zeroes out `cnt[0]` permanently.',
        'It only causes MLE, while total time complexity remains `O(N log N)`.'
      ],
      1,
      'Centroid Decomposition achieves `O(N log N)` only when each centroid’s work is proportional to its current component size `S`. Clearing all `N` entries at all `N` centroids does `Θ(N²)` work regardless of how small the pieces become.'
    )
  ],
  // 09_Mathematics_and_Number_Theory
  [
    q(
      'Why does the inner loop of the Sieve of Eratosthenes start crossing out multiples of prime p at p * p instead of 2 * p?',
      [
        'Every composite multiple k * p with 2 <= k < p already has a prime factor smaller than p and was crossed out earlier.',
        'Numbers between 2 * p and p * p are always prime.',
        'Starting at 2 * p would cross out p itself.',
        'It reduces the space complexity of the sieve from O(N) to O(sqrt(N)).'
      ],
      0,
      'Any smaller multiple of p has a prime factor <= k < p, so p * p is the very first composite number whose smallest prime factor is p.'
    ),
    q(
      'When computing combinations nCr modulo a prime p = 1,000,000,007, how should you divide by (r! * (n - r)!) mod p?',
      [
        'Multiply by the modular inverse pow(fact[r] * fact[n - r], p - 2, p) modulo p.',
        'Use integer floor division (fact[n] % p) // ((fact[r] * fact[n - r]) % p).',
        'Use floating-point division and round to the nearest integer.',
        'Subtract fact[r] and fact[n - r] from fact[n] modulo p.'
      ],
      0,
      'Modular arithmetic does not distribute over floor division. By Fermat’s Little Theorem (or pow(x, -1, p)), division modulo prime p is multiplication by the modular inverse.'
    ),
    q(
      'What does Brian Kernighan’s bitwise operation x & (x - 1) do to a positive integer x?',
      [
        'It clears (sets to 0) the lowest set bit of x.',
        'It isolates the lowest set bit of x and clears all higher bits.',
        'It flips all bits of x up to the highest set bit.',
        'It multiplies x by 2 and subtracts 1.'
      ],
      0,
      'Subtracting 1 turns the lowest 1-bit into 0 and all lower 0-bits into 1s, so x & (x - 1) zeroes out that lowest set bit in O(1).'
    ),
    q(
      'In quotient grouping for `⌊n / i⌋` over `1 <= i <= n`, if a block starts at `left` with quotient `q = n // left`, what is the rightmost index `right` that shares the same quotient `q`?',
      [
        '`n // q`',
        '`left + q`',
        '`n // (q + 1)`',
        '`min(n, 2 * left)`'
      ],
      0,
      'All integers `i` with `⌊n / i⌋ == q` satisfy `n / (q + 1) < i <= n / q`, so the largest such integer is `n // q`, giving at most `2√n` distinct quotient blocks.'
    ),
    q(
      'When merging two congruences `x ≡ r₁ (mod m₁)` and `x ≡ r₂ (mod m₂)` where `m₁` and `m₂` are not necessarily coprime, when does a solution exist and what is the combined modulus?',
      [
        'A solution always exists, and it is unique modulo `m₁ * m₂`.',
        'A solution exists iff `gcd(m₁, m₂)` divides `r₂ - r₁`, and it is unique modulo `lcm(m₁, m₂)`.',
        'A solution exists iff `r₁ == r₂`, and it is unique modulo `gcd(m₁, m₂)`.',
        'A solution exists iff both `m₁` and `m₂` are prime, solved via Fermat’s inverse.'
      ],
      1,
      'Writing `x = r₁ + m₁ k` gives `m₁ k ≡ r₂ - r₁ (mod m₂)`, which is solvable iff `g = gcd(m₁, m₂)` divides `r₂ - r₁`. Dividing by `g` yields a unique solution modulo `lcm(m₁, m₂)` via `pow(m₁ // g, -1, m₂ // g)`.'
    ),
    q(
      'In Andrew’s monotone chain convex hull, what changes if you replace `cross(hull[-2], hull[-1], p) <= 0` with `cross(hull[-2], hull[-1], p) < 0`?',
      [
        'The hull switches from counterclockwise order to clockwise order.',
        'Interior points strictly inside the polygon are included on the hull.',
        'Collinear points lying along the boundary edges of the hull are kept instead of popped.',
        'Duplicate points no longer need to be removed before sorting.'
      ],
      2,
      'When `cross(hull[-2], hull[-1], p) == 0`, the three points are collinear. Using `<= 0` discards intermediate boundary points for minimal vertices, while `< 0` retains collinear boundary points.'
    ),
    q(
      'In Freivalds’ algorithm for checking `A × B == C` on `n × n` matrices, why do we evaluate `A(Br)` instead of `(AB)r`?',
      [
        'Because matrix multiplication is not associative over random binary vectors.',
        'Because `A(Br)` eliminates all false positives in a single round.',
        'Because Python’s `zip` only accepts vectors as its second argument.',
        'Computing `Br` then `A(Br)` takes two `O(n²)` matrix-vector multiplications, whereas `(AB)r` still pays `O(n³)` to form `AB`.'
      ],
      3,
      'Associativity guarantees `(AB)r == A(Br)`, but multiplying by the random vector `r` from right to left keeps every intermediate product a vector, cutting each round from `O(n³)` to `O(n²)`.'
    ),
    q(
      'When does a linear Diophantine equation `a * x + b * y = c` have an integer solution `(x, y)`, and how does the Extended Euclidean Algorithm construct one?',
      [
        'It has a solution iff `gcd(a, b) == 1`; otherwise no integer solution ever exists.',
        'It has a solution iff `g = gcd(a, b)` divides `c`; Extended GCD finds `(x0, y0)` with `a * x0 + b * y0 = g`, and scaling by `c // g` produces a solution.',
        'It always has a solution as long as `a` and `b` are positive.',
        'It has a solution iff `c` is divisible by `a * b`.'
      ],
      1,
      'By Bézout’s identity, every integer combination `a * x + b * y` is a multiple of `g = gcd(a, b)`, and `g` itself is achievable via Extended GCD. Multiplying `(x0, y0)` by `c // g` yields a valid integer solution whenever `c % g == 0`.'
    ),
    q(
      'Why does Python’s built-in `pow(a, -1, m)` find the modular inverse for ANY modulus `m` with `gcd(a, m) == 1` (including composite `m`), whereas `pow(a, m - 2, m)` fails when `m` is composite?',
      [
        '`pow(a, -1, m)` runs the Extended Euclidean Algorithm, which succeeds whenever `gcd(a, m) == 1`, while Fermat’s `a^(m - 2)` relies on `phi(m) == m - 1`, which holds only for prime `m`.',
        '`pow(a, m - 2, m)` overflows Python integers whenever `m` is composite.',
        '`pow(a, -1, m)` computes `1 / a` in floating point and rounds modulo `m`.',
        'Composite moduli never have modular inverses unless `a == 1`.'
      ],
      0,
      'Fermat’s Little Theorem requires a prime modulus `p` (`phi(p) = p - 1`). For composite `m` with `gcd(a, m) == 1`, Python 3.8+ `pow(a, -1, m)` solves `a * x + m * y = 1` via Extended GCD directly in O(log m).'
    ),
    q(
      'How does precomputing a Smallest Prime Factor (`spf`) sieve up to `M = 10^6` let you factorize Q = 200,000 numbers `x <= M` in O(Q log x) instead of O(Q sqrt(x))?',
      [
        'Repeatedly dividing `x //= spf[x]` until `x == 1` extracts one prime factor per step in at most `⌊log₂ x⌋ <= 20` iterations per query instead of trial division up to 1,000.',
        'Because `spf[x]` stores a precomputed Python list of all divisors of `x`.',
        'Because `spf` skips prime numbers completely during factorization.',
        'Because `x //= spf[x]` always finishes in at most 3 steps for `x <= 10^6`.'
      ],
      0,
      'Every division `x //= spf[x]` reduces `x` by at least a factor of `2`, bounding the factorization loop by `log₂(x)` iterations per query after a single O(M log log M) sieve.'
    ),
    q(
      'How can you precompute ALL inverse factorials `inv_fact[0..N]` modulo prime `p` in O(N + log p) instead of O(N log p)?',
      [
        'Compute `inv_fact[N] = pow(fact[N], -1, p)` once, then sweep backward with `inv_fact[i - 1] = inv_fact[i] * i % p`.',
        'Compute `inv_fact[i] = (p - fact[i]) % p` for each `i`.',
        'Compute `inv_fact[i] = pow(fact[i], -1, p)` only for prime indices `i`.',
        'Compute `inv_fact[0] = 1` and sweep forward using integer division `inv_fact[i] = inv_fact[i - 1] // i`.'
      ],
      0,
      'Since `((i - 1)!)^-1 ≡ (i!)^-1 * i (mod p)`, one modular exponentiation at `N` followed by a linear backward pass computes all `N + 1` inverse factorials in O(N + log p) total time.'
    ),
    q(
      'In an array where every integer appears twice except two distinct numbers `a` and `b` that appear once, how do you recover `a` and `b` in O(N) time and O(1) extra space?',
      [
        'Compute `xor_ab = XOR(all)`, isolate its lowest set bit `bit = xor_ab & -xor_ab`, and XOR the two partitions `(x & bit) == 0` and `(x & bit) != 0` separately.',
        'Compute the arithmetic sum and divide by 2.',
        'XOR all elements once and split the result into its upper and lower 16 bits.',
        'Sort the array in O(1) space and scan adjacent pairs.'
      ],
      0,
      'Because `a != b`, `xor_ab = a ^ b` is nonzero and any set bit `bit` separates `a` and `b` into opposite groups while keeping every duplicate pair together so duplicates cancel in each partition.'
    ),
    q(
      'Why does quotient grouping over `⌊n / i⌋` for `1 <= i <= n` take at most `2 * isqrt(n)` iterations?',
      [
        'Because `n // left` halves on every iteration of the loop.',
        'There are at most `sqrt(n)` indices `left <= sqrt(n)`, and for every `left > sqrt(n)` the quotient `q = n // left` is strictly below `sqrt(n)`, giving at most `sqrt(n)` distinct quotients.',
        'Because every quotient block has width at least `sqrt(n)`.',
        'Because `⌊n / i⌋` is only nonzero when `i` divides `n`.'
      ],
      1,
      'Splitting `[1, n]` at `sqrt(n)` bounds distinct `left` values below `sqrt(n)` by `sqrt(n)` and distinct quotient values `q = n // left` above `sqrt(n)` by `sqrt(n)`, totaling at most `2 * sqrt(n)` blocks.'
    ),
    q(
      'By Lucas’s Theorem for a prime `p`, when is the binomial coefficient `C(n, k)` divisible by `p` (i.e., `C(n, k) ≡ 0 (mod p)`)?',
      [
        'Whenever `n` is divisible by `p`, regardless of `k`.',
        'Whenever any base-`p` digit `k_i` of `k` exceeds the corresponding base-`p` digit `n_i` of `n` (which for `p = 2` means `(k & n) != k`).',
        'Only when `k > n / 2`.',
        'Whenever `k` is a multiple of `p`.'
      ],
      1,
      'Lucas’s Theorem states `C(n, k) ≡ prod C(n_i, k_i) (mod p)`. Since each `n_i < p`, a term `C(n_i, k_i)` vanishes modulo `p` iff `k_i > n_i`, giving an O(log_p n) divisibility test.'
    ),
    q(
      'Why should 2D orientation tests (`CCW`/`CW`/collinear) and polygon area (`2 * Area` via Shoelace) be computed with integer cross products instead of `math.atan2` or floating-point slopes?',
      [
        'Integer cross products `x1 * y2 - y1 * x2` are 100% exact, avoid division-by-zero on vertical lines, and suffer zero floating-point rounding error on nearly collinear points.',
        'Because `math.atan2` cannot handle negative coordinates in Python.',
        'Because integer cross products run in O(1) while `math.atan2` runs in O(N).',
        'Because the Shoelace formula only works for convex polygons when using floats.'
      ],
      0,
      'Python integers have exact arbitrary precision, so cross products never overflow or lose low-order bits when three points are nearly collinear, whereas floating-point slopes can flip orientation signs.'
    ),
    q(
      'In Freivalds’ algorithm for testing `A × B == C`, each independent random binary vector `r` has false-positive probability at most `1 / 2`. How many rounds reduce the false-positive probability below `10^-9`?',
      [
        '3 rounds, because `(1 / 2)^3` is smaller than `10^-9`.',
        '30 rounds, because `(1 / 2)^30 ≈ 9.3 × 10^-10 < 10^-9`.',
        '1,000,000 rounds, because error decays linearly as `1 / (2k)`.',
        'N rounds, because the error probability depends linearly on the matrix dimension N.'
      ],
      1,
      'Independent trials multiply failure probabilities exponentially: `2^-30 < 10^-9`, so 30 rounds of O(n²) matrix-vector checks verify `A × B == C` with virtually zero chance of error regardless of `n`.'
    ),
    q(
      'Given one integer solution `(x0, y0)` to `a * x + b * y = c` with `g = gcd(a, b)`, how are ALL integer solutions parameterized, and why does stepping by `(b, -a)` fail?',
      [
        '`(x0 + k * (b // g), y0 - k * (a // g))` for integer `k`; stepping by `(b, -a)` skips intermediate valid solutions whenever `g > 1`, potentially missing the smallest non-negative `x`.',
        '`(x0 + k * b, y0 - k * a)` for integer `k`; dividing by `g` creates non-integer solutions.',
        '`(x0 + k * g, y0 - k * g)` for integer `k`, because `g` divides both `a` and `b`.',
        'There is only one integer solution whenever `g > 1`.'
      ],
      0,
      'Dividing `a * dx + b * dy = 0` by `g = gcd(a, b)` gives `(a // g) * dx = -(b // g) * dy` with coprime factors, so the minimal primitive step is `(b // g, -a // g)`. Using `(b, -a)` misses `g - 1` out of every `g` solutions.'
    ),
    q(
      'Why does the Sieve of Eratosthenes up to `N` run in `O(N log log N)` time (instead of `O(N log N)`), and how does a Linear Sieve improve that to `O(N)`?',
      [
        'Eratosthenes does `N * sum_{p <= N} (1 / p) = O(N log log N)` markings by Mertens’ theorem; a Linear Sieve marks each composite `x = i * p` exactly once by breaking as soon as `i % p == 0`.',
        'Eratosthenes only loops up to `sqrt(N)` primes so it runs in `O(sqrt(N))`, while Linear Sieve runs in `O(N)`.',
        'Eratosthenes runs in `O(N log N)` because `sum(1 / p)` equals the full harmonic series `ln N`.',
        'Linear Sieve skips all odd composites and only marks multiples of `2` and `3`.'
      ],
      0,
      'Summing `1 / i` over all integers gives `O(log N)`, whereas summing `1 / p` only over primes grows far slower as `O(log log N)`. Breaking when `i % p == 0` ensures every composite is hit strictly by its smallest prime factor `p` once.'
    ),
    q(
      'To compute `a^(b^c) mod p` where `p = 10^9 + 7` is prime and `a` is not divisible by `p`, what modulus MUST you reduce `b^c` modulo before calling `pow(a, exp, p)`?',
      [
        'Reduce `b^c` modulo `p`, because the final answer is modulo `p`.',
        'Reduce `b^c` modulo `p - 1`, because by Fermat’s Little Theorem `a^(p - 1) ≡ 1 (mod p)` (and handle `a % p == 0` separately for `0^0 = 1` vs `0^(pos) = 0`).',
        'Reduce `b^c` modulo `p + 1` to avoid negative exponents.',
        'Reduce `b^c` modulo `2` because Fermat’s theorem depends only on parity.'
      ],
      1,
      'Exponents modulo a prime `p` cycle with period `phi(p) = p - 1`, NOT `p`. Reducing `b^c` modulo `p` shifts the exponent by `k` whenever `b^c >= p`, producing Wrong Answer; when `p | a`, check whether `b^c == 0` separately.'
    ),
    q(
      'Given `N = 200,000` integers up to `2^60 - 1`, how does an XOR Linear Basis `basis[0..59]` find the maximum XOR of any subset in `O(N · 60)`?',
      [
        'Reduce each `x` from bit `59` down to `0` (`if x & (1 << b): if basis[b]: x ^= basis[b] else: basis[b] = x; break`), then greedily scan `b` from `59` down to `0` taking `ans = max(ans, ans ^ basis[b])`.',
        'Sort the array descending and greedily XOR elements whenever the total increases.',
        'Take the bitwise OR of all `N` elements, because any bit set in some element can be achieved.',
        'Insert elements from bit `0` up to `59` and take `ans = max(ans, ans ^ basis[b])` ascending.'
      ],
      0,
      'Gaussian elimination over GF(2) leaves at most one basis vector per highest set bit `b`. Scanning MSB-to-LSB greedily maximizes `ans` because securing bit `b` (`2^b`) beats every possible combination of lower bits, whereas sorting descending fails on `[3, 5, 6]`.'
    ),
    q(
      'When evaluating the 2D quotient sum `sum_{i=1}^{min(n, m)} (n // i) * (m // i)` in `O(sqrt(n) + sqrt(m))` via quotient grouping, if a block starts at `left`, what is the rightmost index `right` where BOTH quotients stay constant?',
      [
        '`right = max(n // (n // left), m // (m // left))`',
        '`right = min(n // (n // left), m // (m // left))`',
        '`right = (n + m) // ((n + m) // left)`',
        '`right = min(n, m) // left`'
      ],
      1,
      'The quotient `n // i` stays constant through `n // (n // left)` and `m // i` stays constant through `m // (m // left)`. Both stay constant together only up to the smaller (`min`) endpoint; using `max` crosses a boundary where one quotient already changed.'
    ),
    q(
      'How do you compute `C(n, k) mod M` when `n <= 10^18` and `M = 210 = 2 * 3 * 5 * 7` is a square-free composite modulus?',
      [
        'Apply Lucas’s Theorem directly in base `M = 210`.',
        'Compute `C(n, k) mod p_i` independently for each prime factor `p_i in {2, 3, 5, 7}` using Lucas’s Theorem, then combine the four residues via the Chinese Remainder Theorem.',
        'Precompute `fact[0..209]` and compute `fact[n % 210] * pow(fact[k % 210] * fact[(n - k) % 210], -1, 210)`.',
        'Use Fermat’s Little Theorem `pow(denom, 208, 210)` because `210` is square-free.'
      ],
      1,
      'Lucas’s Theorem requires a prime modulus `p`, so applying it directly to `210` fails. Factoring square-free `M` into distinct primes lets Lucas solve each `mod p_i` in `O(log n)` and CRT reconstruct the unique residue modulo `210`.'
    ),
    q(
      'When testing whether two closed line segments `AB` and `CD` intersect using integer cross products, why is a 1D bounding-box overlap check on BOTH `x` and `y` required whenever all four orientations equal `0`?',
      [
        'Because collinear segments always have zero cross products even when completely disjoint along the line; checking both `x` and `y` intervals catches vertical, horizontal, and diagonal collinear overlap exactly.',
        'Because cross products are nonzero whenever two collinear segments overlap.',
        'Checking only `x`-interval overlap is always sufficient for every collinear segment pair.',
        'Bounding-box checks are only needed when segments intersect strictly at their interiors.'
      ],
      0,
      'Four collinear points satisfy `cross == 0` whether the segments overlap (`[0, 3]` and `[2, 5]`) or are disjoint (`[0, 1]` and `[2, 3]`). Checking `x` alone fails on vertical collinear segments (`x` equal, `y` disjoint), so both axes must overlap.'
    ),
    q(
      'In Python floating-point geometry or binary search on reals, why is `a == b` unreliable for computed `float` values and why prefer `abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))`?',
      [
        'Binary IEEE-754 floats round decimal fractions (so `0.1 + 0.2 != 0.3`) and lose low bits at large magnitudes; a combined absolute/relative tolerance handles both near-zero values and large coordinates safely.',
        'Because Python’s `==` operator compares only the integer parts of two `float` values.',
        'A pure absolute tolerance `abs(a - b) <= 1e-15` works at every magnitude including `10^9`.',
        'Because `float` subtraction in Python never suffers from rounding error.'
      ],
      0,
      'At magnitude `10^9`, adjacent 64-bit IEEE-754 floats are spaced by `~1.2e-7`, making `abs(a - b) <= 1e-15` impossible to satisfy for distinct floats. Scaling epsilon by `max(1.0, abs(a), abs(b))` behaves like absolute EPS near `0` and relative EPS at large scale.'
    )
  ],
  // 10_String_Algorithms
  [
    q(
      'What does the KMP prefix function value pi[i] represent for the prefix substring S[0..i]?',
      [
        'The length of the longest proper prefix of S[0..i] that is also a suffix of S[0..i].',
        'The length of the longest common prefix between S and the suffix S[i..N-1].',
        'The number of distinct characters in S[0..i].',
        'The length of the longest palindromic substring centered at i.'
      ],
      0,
      'pi[i] measures the longest proper border of S[0..i], enabling KMP to shift the pattern to the longest viable overlap on a mismatch without re-reading text characters.'
    ),
    q(
      'Why is a single 32-bit modulus (around 10^9 + 7) risky for polynomial rolling hashes when comparing all substrings of a string of length N = 100,000?',
      [
        'By the Birthday Paradox, collisions become likely once the number of distinct hashes approaches sqrt(M) ≈ 31,600.',
        'Python integers overflow at 2^31 - 1 and wrap around to negative values.',
        'Computing powers modulo 10^9 + 7 takes O(N²) time.',
        'A 32-bit modulus only works for binary strings of 0s and 1s.'
      ],
      0,
      'Comparing ~10^5 substrings against a 10^9 modulus has high collision probability via the Birthday Paradox; use double hashing or a 61-bit modulus with a random base.'
    ),
    q(
      'How do you find the maximum XOR pair x ^ y in an array using a Binary Trie of 30-bit integers?',
      [
        'Walk from the most significant bit (bit 29) down to bit 0, greedily taking the child branch opposite to the current bit of x whenever it exists.',
        'Walk from the least significant bit (bit 0) up to bit 29, taking matching bits.',
        'Perform a breadth-first search across all leaves and sort their depths.',
        'Count how many numbers share the same lowest set bit in the root.'
      ],
      0,
      'Because 2^k > 2^(k-1) + ... + 2^0, securing a 1 in a higher bit of the XOR result always beats any combination of lower bits.'
    ),
    q(
      'Why does Zobrist hashing with XOR fail to distinguish multisets like `{5, 5}` and `{}`, and how should you combine random 64-bit element hashes when multiplicities matter?',
      [
        'XOR cancels any value appearing twice (`h ^ h == 0`), so for multisets you add the random 64-bit hashes modulo `2⁶⁴` instead.',
        'XOR depends on element insertion order, so you must sort the multiset first.',
        'XOR only works for elements smaller than `64`, so you must multiply the hashes instead.',
        'XOR cannot be updated in `O(1)` when adding a new element to a prefix.'
      ],
      0,
      'XOR tracks each element’s count modulo 2 (parity), so `{5, 5}` hashes identically to `{}`. Summing random `random.getrandbits(64)` keys modulo `2⁶⁴` preserves exact element counts while staying order-independent.'
    ),
    q(
      'With prefix rolling hashes `H[i] = (H[i - 1] * B + ord(s[i - 1])) % M` and powers `P[k] = B^k % M`, what is the O(1) hash of substring `s[l..r-1]`?',
      [
        '`(H[r] - H[l] * P[r - l]) % M`',
        '`(H[r] - H[l]) % M`',
        '`(H[r] * P[l] - H[l]) % M`',
        '`(H[r - 1] - H[l] * P[r - l + 1]) % M`'
      ],
      0,
      'Multiplying `H[l]` by `B^(r - l)` shifts the prefix `s[0..l-1]` to the exact powers it holds inside `H[r]`, so subtracting and reducing `% M` cancels the prefix and leaves `s[l..r-1]`.'
    ),
    q(
      'Why does KMP’s `while j > 0 and s[i] != s[j]: j = pi[j - 1]` loop inside `for i in range(1, N)` run in O(N) total time instead of O(N²)?',
      [
        'Because `pi[j - 1]` is always at most `j // 2`, so the inner loop executes at most O(log N) times per `i`.',
        'Potential analysis: `j` increases by at most 1 per outer step (at most N total), and every inner iteration strictly decreases `j >= 0`, bounding total `while` steps by N.',
        'Because `j` can only fall back once per mismatch before resetting to 0.',
        'Because Python caches `pi[j - 1]` lookups in O(1).'
      ],
      1,
      'Track `j` as a potential function: `j` starts at `0`, never drops below `0`, increments at most once per `i` (total `<= N`), and strictly decreases on every `while` step, proving `<= 2N` total character comparisons.'
    ),
    q(
      'What does `Z[i]` compute in the Z-algorithm on string `S`, and how does building `Z` on `P + "#" + T` find all occurrences of pattern `P` in text `T`?',
      [
        '`Z[i]` is the longest common prefix of `S` and suffix `S[i..]`; with a separator `\'#\'` absent from `P` and `T`, every `i > len(P)` with `Z[i] == len(P)` is an exact match.',
        '`Z[i]` is the longest proper prefix of `S[0..i]` that is also a suffix; matches occur whenever `Z[i] == 0`.',
        '`Z[i]` counts how many times `S[i]` appeared earlier in `S`; matches occur whenever `Z[i] >= len(P)`.',
        '`Z[i]` is the length of the longest palindrome centered at `i`; matches occur when `Z[i] == len(P)`.'
      ],
      0,
      'Placing an unused separator `\'#\'` after `P` caps every `Z[i]` for `i > len(P)` at `len(P)`. Thus `Z[i] == len(P)` holds if and only if `T` starting at `i - len(P) - 1` matches all of `P`.'
    ),
    q(
      'Why does maintaining the rightmost matched Z-box `[L, R]` (`S[L..R] == S[0..R-L]`) keep the Z-algorithm strictly O(N)?',
      [
        'For `i <= R`, initializing `Z[i] = min(R - i + 1, Z[i - L])` reuses prior matches in O(1), and every successful character check in the extension `while` loop advances `R` strictly right (at most N times total).',
        'Because `[L, R]` always doubles in length whenever `R` updates.',
        'Because `Z[i - L]` is always equal to `Z[i]`, so the extension loop never executes for `i <= R`.',
        'Because `L` only ever takes values that are powers of two.'
      ],
      0,
      'Every match inside the extension `while` loop increments `R` past its previous maximum, and `R` never decreases and never exceeds `N - 1`. At most `N` successful extensions and `N` mismatches occur in total.'
    ),
    q(
      'Why is an integer-indexed flat list pool (`children = [[0] * 26]`, `cnt = [0]`) in Python much faster and lower-memory for a 500,000-node Trie than instantiating a `class TrieNode` per node?',
      [
        'Because Python classes cannot reference other instances of the same class.',
        'Each Python object carries a per-instance `__dict__` and GC header (~150+ bytes), blowing a 256 MB memory limit at 5 × 10^5 nodes and adding attribute-lookup overhead.',
        'Because a `class TrieNode` changes Trie insertion complexity from O(|S|) to O(|S|²).',
        'Because `children = [[0] * 26]` avoids needing a root node.'
      ],
      1,
      'Half a million custom Python objects easily exceed 100–250 MB and stall PyPy/CPython garbage collection. Integer node IDs indexing flat lists eliminate per-node object headers and speed up traversal dramatically.'
    ),
    q(
      'When hashing rooted trees bottom-up to test subtree isomorphism (ignoring child order) in O(N), why must you pass each child’s hash through a non-linear mix `f(h_child)` before summing over children?',
      [
        'Because Python cannot sum 64-bit integers without overflowing.',
        'Summing raw hashes without a non-linear mix allows linear cancellations and trivial collisions (e.g., `1 + sum(h_child)` merely equals subtree size), while `sum(f(h_child))` stays order-independent yet structure-sensitive.',
        'Because sorting children takes O(N²) time on a star tree.',
        'Because XORing raw hashes already distinguishes all non-isomorphic trees uniquely.'
      ],
      1,
      'Applying a random-seeded non-linear mixing function `f` (such as splitmix64/xorshift) to each child hash before summing keeps the parent hash symmetric across child permutations while breaking additive collisions.'
    ),
    q(
      'Using precomputed polynomial rolling hashes on a string `S` of length `N = 200,000`, how do you compare two arbitrary substrings `S[l1..r1]` and `S[l2..r2]` lexicographically in `O(log N)` per query?',
      [
        'Compare their integer hashes `hash(l1, r1) < hash(l2, r2)` directly in `O(1)`.',
        'Binary search the length `k` of their Longest Common Prefix using `O(1)` hash equality checks, then compare the single first differing character `S[l1 + k]` vs `S[l2 + k]` (or their lengths if one is a prefix).',
        'Slice both substrings `S[l1:r1+1] < S[l2:r2+1]`, which Python compares in `O(log N)`.',
        'Compute `H[r1] - H[l1]` and compare its sign against `H[r2] - H[l2]`.'
      ],
      1,
      'Modulo arithmetic destroys alphabetical ordering, so comparing raw hash values is meaningless. Binary searching the LCP length via `O(1)` prefix-hash equality locates the first mismatch in `O(log N)` without scanning `O(N)` characters.'
    ),
    q(
      'Given a string `S` of length `N` and its KMP prefix function `pi`, when is `S` an exact whole repetition of a shorter substring of length `p = N - pi[N - 1]`?',
      [
        'Always whenever `pi[N - 1] > 0`, regardless of whether `p` divides `N`.',
        'If and only if `N % p == 0` and `p < N`: a border of length `N - p` forces `S[i] == S[i + p]`, which tiles `S` cleanly with no leftover partial copy only when `p` divides `N`.',
        'If and only if `pi[N - 1] == N // 2`.',
        'If and only if `p` is a prime divisor of `N`.'
      ],
      1,
      'For `S = "ababa"`, `N = 5`, `pi[4] = 3`, and `p = 2` satisfies `S[i] == S[i + 2]`, yet `"ab"` does NOT repeat cleanly to form `"ababa"` because `5 % 2 != 0`. Exact periodicity requires `N % p == 0`.'
    ),
    q(
      'Inside the Z-algorithm when `i <= R` (inside the current Z-box `[L, R]`), what breaks if you initialize `Z[i] = Z[i - L]` without capping it as `min(R - i + 1, Z[i - L])`?',
      [
        'Nothing breaks because `S[i..]` and `S[i - L..]` match past `R` automatically.',
        'The Z-box `[L, R]` only guarantees `S[L..R] == S[0..R - L]`; if `Z[i - L] > R - i + 1`, skipping the `min` assumes unchecked characters past `R` match and over-reports `Z[i]`.',
        'Skipping `min` only slows the algorithm down to `O(N²)` while keeping values exact.',
        'It causes an `IndexError` only when `i == L`.'
      ],
      1,
      'Everything beyond index `R` has never been compared with the prefix yet. Capping `Z[i]` at `R - i + 1` reuses only the proven prefix inside `[L, R]`, then lets the `while` loop verify any further characters past `R`.'
    ),
    q(
      'When finding the subarray `A[l..r]` with maximum XOR sum in `O(N · 30)` using prefix XORs `pref` and a Binary Trie, what critical step MUST happen before processing `A[0]`?',
      [
        'Insert `0` (representing the empty prefix `pref[0] = 0`) into the Binary Trie so subarrays starting at index `0` (`A[0..r] = pref[r] ^ 0`) can be queried.',
        'Insert `(1 << 30) - 1` into the Binary Trie as a sentinel maximum.',
        'Sort `A` in ascending order before computing prefix XORs.',
        'Insert all `N` elements of `A` into the Trie before computing any prefix XORs.'
      ],
      0,
      'Every subarray XOR equals `pref[r] ^ pref[l - 1]`. Without `0` already in the Trie, querying `pref[r]` can only pair with earlier non-empty prefixes `pref[l - 1]` (`l >= 1`), completely missing any optimal subarray that starts at index `0`.'
    ),
    q(
      'Rooted tree hashing compares two trees from fixed roots. How do you test whether two UNROOTED trees `T1` and `T2` are isomorphic in `O(N)`?',
      [
        'Root both trees at vertex `0` and compare their bottom-up rooted hashes.',
        'Compare only their degree sequences sorted in ascending order.',
        'Find the centroids of `T1` and `T2` (each tree has at most `2` centroids, which are isomorphism invariants), root `T1` at one centroid, and check if its hash matches `T2` rooted at either of `T2`’s centroids.',
        'Run rooted tree hashing from all `N` vertices of `T1` and `T2` in `O(N²)`.'
      ],
      2,
      'Arbitrary vertex labels can be permuted, so vertex `0` need not correspond between `T1` and `T2`, and non-isomorphic trees can share identical degree sequences. Centroids are canonical structural invariants (at most 2 per tree), giving an exact `O(N)` test.'
    )
  ],
  // 11_Advanced_and_Niche_Techniques
  [
    q(
      'According to Bouton’s Theorem, when does the first player have a forced win in standard normal-play Nim with pile sizes A_1, A_2, ..., A_n?',
      [
        'When the bitwise XOR sum A_1 ^ A_2 ^ ... ^ A_n is non-zero.',
        'When the arithmetic sum A_1 + A_2 + ... + A_n is an odd number.',
        'When the number of non-empty piles n is odd.',
        'When the maximum pile size is strictly greater than the sum of the others.'
      ],
      0,
      'A Nim state is losing (P-position) if and only if the XOR sum is 0. From any non-zero XOR sum, there is always a move that reduces one pile to make the new XOR sum 0.'
    ),
    q(
      'In Mo’s algorithm with block size B ≈ sqrt(N), how should offline queries (L, R) be sorted to guarantee O((N + Q) sqrt(N)) pointer steps?',
      [
        'Sort primarily by left block L // B, and secondarily by R (alternating ascending/descending R on odd/even blocks).',
        'Sort queries by their interval length R - L in ascending order.',
        'Sort queries by (L + R) // 2 and binary search each block.',
        'Sort queries strictly by R first and then by L.'
      ],
      0,
      'Grouping by L // B restricts L to moving at most B steps per query, while sorting R monotonically within each block restricts R to sweeping the array once per block.'
    ),
    q(
      'When solving a constructive problem that asks for a permutation of 1..N with large adjacent differences, which canonical pattern is most effective?',
      [
        'Interleave extremes: [1, N, 2, N - 1, 3, N - 2, ...].',
        'Output the identity permutation [1, 2, 3, ..., N].',
        'Cyclic shift by one: [2, 3, ..., N, 1].',
        'Group all even numbers followed by all odd numbers in ascending order.'
      ],
      0,
      'Interleaving low and high extremes alternates steps of size N - 1, N - 2, N - 3, ..., producing every distinct difference from 1 to N - 1.'
    ),
    q(
      'In an impartial game solved with the Sprague–Grundy theorem, if a single move splits one heap of size `n` into two independent heaps of sizes `a` and `b`, what value does that move contribute to the `mex` set for `g(n)`?',
      [
        '`g(a) + g(b)` (the sum of the two subgame Grundy numbers).',
        '`g(a) ^ g(b)` (the bitwise XOR of the two subgame Grundy numbers).',
        '`max(g(a), g(b))` (the larger of the two subgame Grundy numbers).',
        '`min(g(a), g(b))` (the smaller of the two subgame Grundy numbers).'
      ],
      1,
      'Splitting one heap into two independent heaps yields a disjunctive sum of two subgames, whose combined Grundy number is `g(a) ^ g(b)` before taking `mex` over all moves from `n`.'
    ),
    q(
      'When tackling a constructive problem ("output any array/graph with property X, or `-1`"), why should you first derive necessary invariants (such as sum parity, degree sum, or extremal bounds) before coding?',
      [
        'Necessary invariants immediately characterize impossible (`-1`) cases and constrain what any valid solution must look like, often exposing a clean direct construction.',
        'Because constructive problems always have a unique valid answer.',
        'Because invariants eliminate the need to check small base cases like `n = 1` or `n = 2`.',
        'Because Python cannot verify a constructive answer in O(N) time.'
      ],
      0,
      'Starting from invariants (e.g., total sum parity or handshaking lemma `sum(deg) == 2E`) separates impossible inputs immediately and narrows the design space to the exact structure a construction must satisfy.'
    ),
    q(
      'In Mo’s algorithm, why MUST you expand the current window (`L -= 1`, `R += 1` adding elements) BEFORE shrinking it (`L += 1`, `R -= 1` removing elements) between queries?',
      [
        'Shrinking first can temporarily invert the window (`L > R`), removing elements that are not currently inside the window and corrupting frequency counts or active totals.',
        'Because shrinking before expanding doubles the total number of pointer moves.',
        'Because Python lists raise an error when `L` is incremented before `R`.',
        'Expanding first is only needed when queries are not sorted by block.'
      ],
      0,
      'If the previous window `[L, R]` and next query `[ql, qr]` are disjoint, shrinking `L` past `R` deletes elements that were never inserted, driving counts negative. Expanding first guarantees `L <= R` throughout.'
    ),
    q(
      'In normal-play Nim starting at `[3, 5, 6]` (XOR sum `0`), suppose a variant also lets a player ADD stones to a pile (up to a finite cap). Why does the first player STILL lose?',
      [
        'Because adding stones always leaves the XOR sum equal to `0`.',
        'Whenever the first player adds `k` stones to any pile, the second player immediately removes those exact `k` stones on the next turn (Tweedledum–Tweedledee reversal), restoring the zero-XOR losing state.',
        'Because adding stones is equivalent to splitting a pile in half.',
        'Actually the first player wins by adding `1` stone to the smallest pile.'
      ],
      1,
      'Because additions are reversible by immediately removing the same `k` stones, the second player mirrors every addition and plays standard Nim against every removal, preserving the winning zero-XOR strategy.'
    ),
    q(
      'In a single-heap impartial game where each move removes `1`, `3`, or `4` stones, what is the Grundy value `g(2)` and what does it mean?',
      [
        '`g(2) = 2`, because there are 2 stones in the heap.',
        '`g(2) = 1`, because removing 1 stone reaches `g(1) = 0`.',
        '`g(2) = 0`: the only legal move reaches `1` (where `g(1) = mex({g(0)}) = 1`), so `g(2) = mex({1}) = 0`, meaning `2` is a losing P-position.',
        '`g(2) = 3`, because `3` and `4` cannot be removed from `2`.'
      ],
      2,
      'Starting from `g(0) = 0`, `1` can only move to `0` so `g(1) = mex({0}) = 1`. From `2`, the only legal move is `-1` to `1`, giving `g(2) = mex({g(1)}) = mex({1}) = 0`, a losing state.'
    ),
    q(
      'A constructive problem asks you to build a simple undirected graph on `N` vertices with given degrees `d_1, ..., d_N`. Which two immediate necessary invariants eliminate impossible inputs before running Havel–Hakimi?',
      [
        '`sum(d)` must be odd and every `d_i >= 1`.',
        '`sum(d)` must be even (Handshaking Lemma: `sum(d) == 2E`) and every `0 <= d_i <= N - 1` (no self-loops or parallel edges in a simple graph).',
        '`max(d) <= N // 2` and all degrees must be distinct.',
        'Every `d_i` must be even, regardless of `N`.'
      ],
      1,
      'Every undirected edge raises total degree by `2`, so an odd degree sum is impossible. In a simple graph, a vertex can connect to at most the other `N - 1` vertices (whereas distinct degrees are impossible on any non-empty simple graph by Pigeonhole!).'
    ),
    q(
      'In Mo’s algorithm with `N = 200,000` elements and `Q = 5,000` queries (`N >> Q`), why is block size `B ≈ N / sqrt(Q)` noticeably faster than the default `B ≈ sqrt(N)`?',
      [
        'Total pointer moves scale as `O(Q · B + N² / B)`; by AM-GM, balancing `Q · B = N² / B` yields `B = N / sqrt(Q)` and optimal total work `O(N · sqrt(Q))` instead of `O(N · sqrt(N))`.',
        'Because `B = N / sqrt(Q)` reduces the number of queries from `Q` to `sqrt(Q)`.',
        'Because `B = sqrt(N)` produces incorrect answers whenever `Q < N`.',
        'Because a larger block size guarantees `R` never moves backward.'
      ],
      0,
      'Left pointer `L` moves at most `B` per query (`Q · B` total) while right pointer `R` sweeps `N` across `N / B` blocks (`N² / B` total). Minimizing `Q · B + N² / B` gives `B = max(1, int(N / sqrt(Q)))`, slashing work when `Q << N`.'
    ),
    q(
      'In Misère Nim (where the player forced to take the LAST stone LOSES), how does the first player’s winning condition compare to normal-play Nim?',
      [
        'It always flips: the first player wins iff the XOR sum of all piles is `0`.',
        'If every pile has size `<= 1`, the rule flips (first player wins iff the number of 1-piles is EVEN); if at least one pile has size `>= 2`, the rule is identical to normal Nim (first player wins iff XOR sum `!= 0`).',
        'It flips whenever the number of piles `N` is odd, regardless of pile sizes.',
        'Misère Nim has the exact same winning condition as normal Nim for every starting position.'
      ],
      1,
      'When all piles have size `1`, no strategy exists and parity decides (even count of 1s means first player forces second player to take the last stone). With any pile `>= 2`, the normal-Nim winner can adjust the final big pile to either `0` or `1` to force an odd number of 1-piles.'
    ),
    q(
      'In a single-heap subtraction game where every move removes an amount from a finite set `S` of size `m` (`max(S) = D`), why MUST the Grundy sequence `g(0), g(1), g(2), ...` eventually become periodic?',
      [
        'Because every subtraction game always has period `max(S) + 1`.',
        'Each state has at most `m` moves so `0 <= g(n) <= m`, meaning the sliding window of `D` prior values `(g(n - D), ..., g(n - 1))` has at most `(m + 1)^D` finite states and must repeat by the Pigeonhole Principle.',
        'Because `g(n)` is strictly increasing until `n == m`, after which it resets to `0`.',
        'Because `mex` can only return `0` or `1` when `S` is finite.'
      ],
      1,
      'Because `g(n)` depends solely on the previous `D` Grundy values and every `g(i) in [0, m]`, the tuple of `D` consecutive values must repeat within `(m + 1)^D` steps, locking the sequence into a cycle (not necessarily of length `D + 1`).'
    )
  ],
  // 12_Reference_and_Catalog
  [
    q(
      'Which combination of two techniques transforms "sum or update values in the subtree of node u" into a standard 1D range query?',
      [
        'Euler Tour (DFS entry/exit timestamps) + Fenwick Tree or Segment Tree.',
        'Binary Lifting + Kruskal’s Minimum Spanning Tree.',
        'Topological Sort + Polynomial Rolling Hash.',
        'Ternary Search + Monotonic Stack.'
      ],
      0,
      'An Euler tour maps each subtree to a contiguous range [tin[u], tout[u]], allowing a Fenwick Tree or Segment Tree to handle subtree updates and queries in O(log N).'
    ),
    q(
      'When an optimization problem asks to "minimize the maximum weight/capacity needed to satisfy a condition", which paradigm should you check first?',
      [
        'Binary Search on the Answer combined with a greedy, two-pointer, or BFS/DFS feasibility check.',
        'Sprague-Grundy theorem with mex values.',
        'Extended Euclidean Algorithm with Chinese Remainder Theorem.',
        'KMP prefix function on the input array.'
      ],
      0,
      'Minimax / bottleneck thresholds almost always have a monotonic feasibility predicate: if threshold X works, any threshold > X also works.'
    ),
    q(
      'What is the fastest way to isolate a hidden edge-case bug when your contest submission fails on Test 42?',
      [
        'Write a small random test generator and stress-test your fast solution against a simple brute-force solver on tiny inputs (N <= 8).',
        'Submit random +/- 1 changes to your loop bounds until it passes.',
        'Rewrite the same algorithm from scratch without changing the logic.',
        'Only test the sample input from the problem statement again.'
      ],
      0,
      'Stress-testing against an obviously correct brute-force solver on thousands of small random inputs finds a minimal 5-element counterexample in seconds.'
    )
  ]
]
