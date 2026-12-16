const lab = (title, task, cases, hints, starter) => ({ title, task, cases, hints, starter })

export const labs = [
  lab(
    'Add two integers',
    'Read one line containing two whitespace-separated signed integers a and b (−10⁹ ≤ a, b ≤ 10⁹). Print a single line with their exact sum a + b (negative results and sums up to ±2 × 10⁹ must be printed cleanly with no extra text).',
    [['7 -2', '5'], ['0 0', '0'], ['-1000000000 -1000000000', '-2000000000']],
    [
      'What type does `input()` return in Python, and what happens if you apply `+` to two strings instead of two numbers?',
      'Splitting the line on whitespace and converting two tokens takes O(1) time and O(1) space. How many values should `input().split()` produce?',
      'Parse both tokens into integers (for example with `a, b = map(int, input().split())`), compute `a + b`, and print only the integer result.',
      'Check edge cases: `int()` parses negative signs (`-1000000000`) and zeros (`0 0`) directly, and Python arbitrary-precision integers never overflow on `±2 × 10⁹`. Never pass a prompt string into `input()`.',
      'Sample walkthrough on `7 -2`: splitting gives `["7", "-2"]`, converting gives `a = 7` and `b = -2`, and `7 + (-2) = 5`, so print `5`.'
    ],
    `a, b = map(int, input().split())
# Print a + b
`
  ),
  lab(
    'Maximum subarray sum',
    'Read an integer n (1 ≤ n ≤ 10⁶) on the first line, then n space-separated signed integers in [−10⁹, 10⁹] on the second line. Print a single integer: the maximum sum over all non-empty contiguous subarrays (when every element is negative, you must still pick at least one element). Aim for O(n) time.',
    [['9\n-2 1 -3 4 -1 2 1 -5 4', '6'], ['5\n-1 -2 -3 -4 -5', '-1'], ['3\n-5 -2 -3', '-2'], ['3\n2 -1 2', '3'], ['4\n1000000000 1000000000 1000000000 1000000000', '4000000000'], ['1\n-8', '-8'], ['3\n0 0 0', '0']],
    [
      'Every non-empty subarray ends at some index i. Rather than checking all O(n²) pairs (l, r), how does knowing only the best non-empty subarray ending at i − 1 let you compute the best subarray ending at i in O(1) time (Kadane’s O(n) scan)?',
      'At each value x after a[0], either extend the previous suffix or start fresh: `cur = max(x, cur + x)`, then `best = max(best, cur)`. Initialize both `cur` and `best` to `a[0]` (never 0) so all-negative inputs like `[-1, -2, -3]` return `-1`, and read `n ≤ 10⁶` with `sys.stdin.readline` while Python big integers keep sums up to `10¹⁵` exact.',
      'Sample walkthrough on `[-2, 1, -3, 4, -1, 2, 1, -5, 4]`: `(cur, best)` starts at `(-2, -2)`, then `(1, 1)`, `(-2, 1)`, `(4, 4)`, `(3, 4)`, `(5, 5)`, `(6, 6)`, `(1, 6)`, and `(5, 6)`, yielding `6` from `[4, -1, 2, 1]`.'
    ],
    `import sys
input = sys.stdin.readline

n = int(input())
a = list(map(int, input().split()))
# Compute and print the maximum non-empty subarray sum
`
  ),
  lab(
    'First at least x',
    'Read n and q (1 ≤ n, q ≤ 200,000) on the first line, n integers sorted in non-decreasing order (duplicates and negatives allowed) on the second line, and q query integers on the third line. For each query x, print the 0-based index of the leftmost element with value ≥ x, or −1 if every element is strictly less than x, one answer per line. Aim for O(log n) per query after reading.',
    [['5 3\n1 4 4 6 8\n4 5 0', '1\n3\n0'], ['1 2\n3\n3 4', '0\n-1'], ['3 1\n1 2 4\n5', '-1']],
    [
      'Because the array is sorted in non-decreasing order, the truth value of `a[i] >= x` switches from `False` to `True` at most once as i moves right. Which exact boundary index do you need when duplicates equal to x exist?',
      'Scanning linearly per query costs O(n × q) and times out for `n, q ≤ 200,000`. Binary search (or `bisect.bisect_left`) finds the first valid index in O(log n) time per query.',
      'Maintain half-open bounds `[lo, hi)` starting at `lo = 0, hi = n`. At `mid = (lo + hi) // 2`, if `a[mid] >= x` shrink right with `hi = mid`; otherwise advance `lo = mid + 1`. When `lo == hi`, the answer is `lo` if `lo < n`, else `-1`.',
      'Watch edge cases in Python: check `lo == n` (when x exceeds `a[-1]`) to output `-1`, verify single-element arrays (`n = 1`) and negative values, and collect all `q ≤ 200,000` answers in a list before printing once with `"\\n".join(out)` to avoid 200,000 `print()` calls.',
      'Sample walkthrough on `a = [1, 4, 4, 6, 8]` with queries `[4, 5, 0]`: for `x = 4`, `[0,5) -> [0,2) -> [0,1) -> [1,1)` gives `1` (the first `4`); for `x = 5`, `lo` stops at `3` (`a[3] = 6`); for `x = 0`, `lo` stops at `0` (`a[0] = 1`). Output lines: `1`, `3`, `0`.'
    ],
    `import sys
input = sys.stdin.readline

n, q = map(int, input().split())
a = list(map(int, input().split()))
queries = list(map(int, input().split()))
# For each query x, print the 0-based index of the first value >= x, or -1
`
  ),
  lab(
    'Best fixed window',
    'Read n and k (1 ≤ k ≤ n ≤ 200,000) on the first line, then n space-separated signed integers on the second line. Print a single integer: the maximum sum of any contiguous block of length exactly k (all-negative arrays and k = n must be handled). Aim for O(n) time.',
    [['5 3\n2 -1 4 3 -2', '6'], ['3 2\n-5 -2 -1', '-3'], ['2 2\n7 -4', '3']],
    [
      'Two adjacent windows of length k share k − 1 elements. When the window slides one position to the right, which single element enters and which single element leaves?',
      'Re-summing every window costs O(n × k) (up to `10¹⁰` operations when `k = n // 2`). A fixed-length sliding window updates the sum in O(1) per shift for O(n) total time.',
      'Compute `window_sum = sum(a[:k])` and set `best = window_sum`. Then for each index `i` from `k` to `n - 1`, update `window_sum += a[i] - a[i - k]` and `best = max(best, window_sum)`.',
      'Never initialize `best = 0`: on all-negative inputs like `[-5, -2, -1]` with `k = 2`, the true answer is `-3`. Check `k == n` (the shift loop runs zero times and returns `window_sum`) and `k == 1`, and use `sys.stdin.readline` for `n ≤ 200,000`.',
      'Sample walkthrough on `n = 5, k = 3`, `a = [2, -1, 4, 3, -2]`: initial `[2, -1, 4]` gives `window_sum = 5, best = 5`; at `i = 3`, `5 + 3 - 2 = 6` (`best = 6`, window `[-1, 4, 3]`); at `i = 4`, `6 + (-2) - (-1) = 5` (`best = 6`, window `[4, 3, -2]`). Answer: `6`.'
    ],
    `import sys
input = sys.stdin.readline

n, k = map(int, input().split())
a = list(map(int, input().split()))
# Compute and print the maximum sum of any contiguous subarray of length k
`
  ),
  lab(
    'Attend the most events',
    'Read an integer n (1 ≤ n ≤ 200,000) on the first line, then n lines each with two signed integers start and end (start < end; timestamps may be negative and unsorted). Print the maximum number of non-overlapping events one person can attend. An event may start at the exact time the previous attended event ends (next start ≥ previous end). Aim for O(n log n) time.',
    [['4\n1 5\n2 3\n3 4\n4 6', '3'], ['3\n1 5\n2 5\n3 5', '1'], ['3\n4 6\n1 2\n2 4', '3']],
    [
      'Imagine a long event that starts early and covers two shorter events. Between two feasible next choices, why does picking the one that finishes earliest always leave at least as many future options open?',
      'This is classic unweighted interval scheduling: sort the `n ≤ 200,000` events by finish time and make a single greedy pass in O(n log n) time.',
      'Sort events by end time (storing `(end, start)` tuples avoids a Python key lambda). Maintain `last_end = -10**18` and `count = 0`; for each event, if `start >= last_end`, increment `count` and set `last_end = end`.',
      'Check two traps: use `start >= last_end` (not `>`) because touching endpoints like `[2, 3]` and `[3, 4]` are compatible, and initialize `last_end` to `-math.inf` or `-10**18` (not `0`) because timestamps can be negative. Read all `n` lines via `sys.stdin.readline`.',
      'Sample walkthrough on `(1,5), (2,3), (3,4), (4,6)`: sorted by end time they become `(2,3), (3,4), (1,5), (4,6)`. Pick `(2,3)` (`last_end=3, count=1`); `3 >= 3` so pick `(3,4)` (`last_end=4, count=2`); skip `(1,5)` since `1 < 4`; `4 >= 4` so pick `(4,6)` (`last_end=6, count=3`). Answer: `3`.'
    ],
    `import sys
input = sys.stdin.readline

n = int(input())
events = [tuple(map(int, input().split())) for _ in range(n)]
# Print the maximum number of non-overlapping events one person can attend
`
  ),
  lab(
    'Track connected groups',
    'Read n and q (1 ≤ n, q ≤ 200,000) on the first line, then q lines each containing two 1-based person IDs u and v (1 ≤ u, v ≤ n) to connect (self-loops u = v and already-connected pairs may appear). After each connection, print the current number of connected groups, one integer per line. Aim for near-linear total time.',
    [['4 4\n1 2\n3 4\n2 3\n1 4', '3\n2\n1\n1'], ['1 2\n1 1\n1 1', '1\n1'], ['3 2\n2 3\n3 2', '2\n2']],
    [
      'You begin with `n` separate groups before any connection arrives. When a new edge `(u, v)` is processed, under what exact condition does the group count drop by 1 instead of staying unchanged?',
      'Re-running BFS/DFS per edge takes O(q(n + q)) and times out for `n, q ≤ 200,000`. A Disjoint Set Union (Union-Find) tracks component representatives in near-constant O(α(n)) amortized time per query.',
      'Maintain `parent = list(range(n + 1))`, `size = [1] * (n + 1)`, and `groups = n`. For each `(u, v)`, find roots `ru = find(u)` and `rv = find(v)`; only when `ru != rv`, attach the smaller tree under the larger, update `size`, and decrement `groups -= 1`.',
      'In Python, implement `find` iteratively with path halving (`while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]`) to avoid `RecursionError` and call overhead on `n = 200,000`. People are 1-indexed (`1..n`), self-loops/duplicate edges leave `groups` unchanged, and buffer outputs for one `"\\n".join(out)` print.',
      'Sample walkthrough on `n = 4, q = 4` with `(1,2), (3,4), (2,3), (1,4)`: start `groups = 4`. `(1,2)` merges `{1},{2}` -> `3`; `(3,4)` merges `{3},{4}` -> `2`; `(2,3)` merges `{1,2},{3,4}` -> `1`; `(1,4)` shares root -> stays `1`. Output lines: `3`, `2`, `1`, `1`.'
    ],
    `import sys
input = sys.stdin.readline

n, q = map(int, input().split())
parent = list(range(n + 1))
size = [1] * (n + 1)
for _ in range(q):
    u, v = map(int, input().split())
    # Merge u and v, then record the current number of connected groups
`
  ),
  lab(
    'Count open grid paths',
    'Read h and w (1 ≤ h, w ≤ 100) on the first line, then h lines each containing w characters: `.` for an open cell and `#` for a wall. Count valid paths from top-left (0, 0) to bottom-right (h − 1, w − 1) moving only right or down through `.` cells (if either endpoint is `#`, the count is 0). Print the count modulo 1,000,000,007. Aim for O(h × w) time.',
    [['3 3\n...\n.#.\n...', '2'], ['1 1\n.', '1'], ['1 2\n#.', '0'], ['2 2\n..\n.#', '0']],
    [
      'Because every move goes strictly right or strictly down, which two cells can immediately precede an open cell `(r, c)`, and why can no path ever revisit a cell?',
      'Direct recursion explores exponentially many paths (up to `C(198, 99)` on a `100 × 100` grid). Tabulated dynamic programming visits every cell once in O(h × w) time and space (or O(w) space).',
      'Let `dp[r][c]` be the number of open paths to `(r, c)` mod `10**9 + 7`. If `grid[r][c] == "#"`, set `dp[r][c] = 0`; else if `(r, c) == (0, 0)`, set `dp[0][0] = 1`; otherwise `dp[r][c] = ((dp[r - 1][c] if r else 0) + (dp[r][c - 1] if c else 0)) % MOD`.',
      'Check edge cases: if the start `(0, 0)` or destination `(h - 1, w - 1)` is `#`, the answer must be `0`, and on a `1 × 1` open grid the answer is `1`. Strip trailing newlines with `.strip()` on each row and reduce modulo `10**9 + 7` at every cell so integers stay small.',
      'Sample walkthrough on `3 × 3` grid `... / .#. / ...`: row 0 is `[1, 1, 1]`; row 1 is `[1, 0, 1]` (wall at `(1, 1)` contributes `0`); row 2 is `[1, 0 + 1 = 1, 1 + 1 = 2]`. Output: `2`.'
    ],
    `import sys
input = sys.stdin.readline

MOD = 10**9 + 7
h, w = map(int, input().split())
grid = [input().strip() for _ in range(h)]
# Count right/down open paths from (0, 0) to (h - 1, w - 1) modulo MOD
`
  ),
  lab(
    'Shortest route',
    'Read n and m (1 ≤ n ≤ 200,000, 0 ≤ m ≤ 200,000) on the first line, then m lines each with two 1-based vertex IDs u and v forming an undirected edge (cycles and parallel edges may appear). Print the minimum number of edges on a path from vertex 1 to vertex n, or −1 if n is unreachable from 1 (when n = 1, print 0). Aim for O(n + m) time.',
    [['5 5\n1 2\n2 3\n3 5\n1 4\n4 5', '2'], ['4 1\n1 2', '-1'], ['1 0', '0']],
    [
      'Every edge has equal length 1. If you explore vertices by increasing distance layer (distance 0, then 1, then 2, ...), why is the first visit to vertex `n` guaranteed to be optimal?',
      'An adjacency matrix takes O(n²) memory and DFS does not guarantee shortest paths. Breadth-First Search (BFS) over adjacency lists with `collections.deque` runs in O(n + m) time and space.',
      'Initialize `dist = [-1] * (n + 1)` with `dist[1] = 0` and `q = deque([1])`. Repeatedly pop `u = q.popleft()`; for each neighbor `v` in `adj[u]`, if `dist[v] == -1`, set `dist[v] = dist[u] + 1` and `q.append(v)`. Print `dist[n]`.',
      'Mark `dist[v] = dist[u] + 1` when pushing `v`—never wait until popping—or parallel edges and cycles will enqueue vertices multiple times. Use `deque.popleft()` (O(1)), not `list.pop(0)` (O(n)), add both undirected edge directions, and note `dist[1] = 0` automatically handles `n = 1, m = 0`.',
      'Sample walkthrough on `n = 5, m = 5` with `(1,2),(2,3),(3,5),(1,4),(4,5)`: `dist[1] = 0`, `q = [1]`; pop `1` -> `dist[2] = 1, dist[4] = 1`, `q = [2, 4]`; pop `2` -> `dist[3] = 2`, `q = [4, 3]`; pop `4` -> `dist[5] = 2`, `q = [3, 5]`; pop `3` (neighbor `5` already visited), pop `5`. Answer: `2`.'
    ],
    `from collections import deque
import sys
input = sys.stdin.readline

n, m = map(int, input().split())
adj = [[] for _ in range(n + 1)]
for _ in range(m):
    u, v = map(int, input().split())
    adj[u].append(v)
    adj[v].append(u)
# Run BFS from vertex 1 and print the shortest distance to n, or -1
`
  ),
  lab(
    'Count descendants',
    'Read n (1 ≤ n ≤ 200,000) on the first line. If n > 1, read n − 1 space-separated integers on the second line giving the parent of vertices 2 through n in order (the root is vertex 1; a child may have a smaller label than its parent). If n = 1, there is no second line. Print n space-separated integers: the number of proper descendants of vertices 1 through n in order (leaves print 0). Aim for O(n) time.',
    [['5\n1 1 3 3', '4 0 2 0 0'], ['1', '0'], ['4\n4 1 1', '3 0 0 1']],
    [
      'A leaf has 0 proper descendants. If you already know the number of proper descendants `desc[c]` of each child `c` of vertex `u`, how many proper descendants does child `c` contribute to `u`?',
      'A child can have a smaller ID than its parent (for instance vertex `2` under parent `4`), so scanning `n` down to `2` fails! Build a children adjacency list, compute a BFS traversal order from root `1`, and accumulate bottom-up in reverse order in O(n) time.',
      'Build `order = [1]` by walking `for u in order: order.extend(children[u])`. Then iterate `for u in reversed(order)` (excluding root `1` when adding into `parent[u]`, or computing `desc[u] = sum(desc[c] + 1 for c in children[u])`).',
      'A chain of `n = 200,000` vertices blows past Python’s default recursion depth (`1000`), so keep the traversal iterative. Also guard reading the second line when `n == 1` (`parents = list(map(int, input().split())) if n > 1 else []`) so `n = 1` prints `0` without crashing.',
      'Sample walkthrough on `n = 5`, parents `[1, 1, 3, 3]` for vertices `2..5`: `children[1] = [2, 3]`, `children[3] = [4, 5]`, `order = [1, 2, 3, 4, 5]`. Bottom-up: `desc[5] = 0`, `desc[4] = 0`, `desc[3] = (0+1)+(0+1) = 2`, `desc[2] = 0`, `desc[1] = (0+1)+(2+1) = 4`. Output: `4 0 2 0 0`.'
    ],
    `import sys
input = sys.stdin.readline

n = int(input())
parents = list(map(int, input().split())) if n > 1 else []
children = [[] for _ in range(n + 1)]
for vertex, p in enumerate(parents, start=2):
    children[p].append(vertex)
# Compute and print the number of proper descendants for vertices 1..n
`
  ),
  lab(
    'Count coprime values',
    'Read n and k (1 ≤ n ≤ 200,000, 1 ≤ k ≤ 10⁹) on the first line, then n positive integers in [1, 10⁹] on the second line. Print a single integer: how many of the n integers satisfy gcd(x, k) = 1. Aim for O(n log(max(x, k))) time.',
    [['5 12\n1 5 6 7 18', '3'], ['3 1\n1 4 10', '3'], ['3 30\n2 3 5', '0']],
    [
      'Two positive integers `x` and `k` are coprime precisely when they share no common prime factor—equivalently `gcd(x, k) == 1`. Why does checking divisors up to `k` time out when `k` is a large prime like `999,999,937`?',
      'Euclid’s algorithm relies on `gcd(a, b) = gcd(b, a % b)` and finishes in O(log(min(a, b))) steps per element—at most ~30 steps for `10⁹`—giving O(n log(10⁹)) total time.',
      'Import `from math import gcd` (C-accelerated in Python) and count `sum(1 for x in a if gcd(x, k) == 1)`—or compute `while b: a, b = b, a % b` directly.',
      'Edge cases: when `k == 1`, every positive integer has `gcd(x, 1) == 1`, so all `n` numbers count; when `x == k > 1`, `gcd(k, k) == k != 1`. Bind `gcd` locally and read the `n ≤ 200,000` integers via `sys.stdin.readline` so the loop stays fast.',
      'Sample walkthrough on `n = 5, k = 12`, `a = [1, 5, 6, 7, 18]`: `gcd(1,12) = 1` (yes), `gcd(5,12) = 1` (yes), `gcd(6,12) = 6` (no), `gcd(7,12) = 1` (yes), `gcd(18,12) = 6` (no). Count: `3`.'
    ],
    `from math import gcd
import sys
input = sys.stdin.readline

n, k = map(int, input().split())
a = list(map(int, input().split()))
# Print how many values in a are coprime to k
`
  ),
  lab(
    'Find pattern occurrences',
    'Read two non-empty lines of lowercase English letters: the text T on the first line and the pattern P on the second line (1 ≤ |T|, |P| ≤ 200,000). Print a single integer: the total number of occurrences of P in T, counting overlapping occurrences (print 0 if |P| > |T| or P does not appear). Aim for O(|T| + |P|) time.',
    [['aaaa\naa', '3'], ['banana\nana', '2'], ['ab\nabc', '0'], ['xyz\nxyz', '1']],
    [
      'After matching `j` characters of pattern `P` and hitting a mismatch (or finishing a match), you already know the last `j` characters of `T` equal `P[:j]`. Which longest proper prefix of `P[:j]` is also its suffix so you never move backward in `T`?',
      'Naive slicing `T[i:i+m] == P` takes O(|T| × |P|) and times out on repetitive strings (`"a"*200000` vs `"a"*99999 + "b"`), while `T.count(P)` skips overlaps. Use the Knuth–Morris–Pratt (KMP) prefix function (or Z-algorithm) for O(|T| + |P|) time.',
      'Build `pi` of length `m = len(P)` where `pi[i]` is the longest proper border of `P[:i+1]`. Scan `ch` in `T`: `while j > 0 and ch != P[j]: j = pi[j - 1]`, `if ch == P[j]: j += 1`, and whenever `j == m`, increment `ans += 1` and fall back with `j = pi[j - 1]`.',
      'Do NOT use `text.count(pattern)` in Python—on `"aaaa"` and `"aa"` it returns `2` instead of `3` because it ignores overlaps. Strip newlines with `.strip()`, and note `j = pi[j - 1]` after a match also works cleanly when `|P| == 1` (`pi[0] = 0`) and when `|P| > |T|` (`0` matches).',
      'Sample walkthrough on `T = "aaaa"`, `P = "aa"`: `pi = [0, 1]`. `i = 0 ("a") -> j = 1`; `i = 1 ("a") -> j = 2` (match #1, reset `j = pi[1] = 1`); `i = 2 ("a") -> j = 2` (match #2, `j = 1`); `i = 3 ("a") -> j = 2` (match #3, `j = 1`). Output: `3`.'
    ],
    `import sys
input = sys.stdin.readline

text = input().strip()
pattern = input().strip()
# Print the number of occurrences of pattern in text (counting overlaps)
`
  ),
  lab(
    'Decide a Nim game',
    'Read n (1 ≤ n ≤ 200,000) on the first line, then n non-negative integers in [0, 10⁹] on the second line giving the initial stone counts of n piles (empty piles of size 0 may appear). Players alternate removing any positive number of stones from one pile; a player unable to move loses. Print First if the first player can force a win under optimal play, or Second otherwise (exact capitalization). Aim for O(n) time.',
    [['3\n1 2 3', 'Second'], ['2\n2 3', 'First'], ['1\n0', 'Second'], ['2\n7 7', 'Second']],
    [
      'If two piles have equal size (such as `7` and `7`), the second player can mirror every move and always win. Write three small pile sizes in binary—what parity condition across each bit column generalizes equal pairs?',
      'Searching game states explodes exponentially for `n ≤ 200,000`. By Bouton’s theorem for normal-play Nim, a single O(n) bitwise XOR scan decides the winner in O(1) extra space.',
      'Compute the Nim-sum `xor_sum = 0`, updating `xor_sum ^= x` for every pile size `x`. Every state with `xor_sum != 0` has a winning move to `0` (`First`), whereas every move from `xor_sum == 0` leaves a non-zero XOR (`Second`).',
      'Check edge cases: piles of size `0` are valid (`1\\n0` gives `xor_sum = 0`, so `Second`) and leave XOR unchanged; match the exact case-sensitive output strings `"First"` and `"Second"`; read large inputs with `sys.stdin.readline`.',
      'Sample walkthrough on `n = 3`, piles `[1, 2, 3]` (binary `01, 10, 11`): `xor_sum` starts at `0`; `0 ^ 1 = 1` (`01`); `1 ^ 2 = 3` (`11`); `3 ^ 3 = 0` (`00`). Because the final Nim-sum is `0`, print `Second`.'
    ],
    `import sys
input = sys.stdin.readline

n = int(input())
piles = list(map(int, input().split()))
# Compute the bitwise XOR (Nim-sum) and print "First" or "Second"
`
  )
]
