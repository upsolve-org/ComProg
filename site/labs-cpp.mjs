// Phase 5a: C++20 assignments. Cases live here and reach the judge, which also
// stacks the shared private cases from judge-cases.mjs on top.
const lab = (title, task, cases, hints, starter) => ({ title, task, cases, hints, starter, language: 'cpp' })

export const cppLabs = [
  lab(
    'Sum two 64-bit integers',
    'Read one line containing two whitespace-separated signed integers a and b (−10⁹ ≤ a, b ≤ 10⁹). Print a single line with their exact sum a + b (negative results and sums up to ±2 × 10⁹ must be printed cleanly with no extra text).',
    [['7 -2', '5'], ['0 0', '0'], ['-1000000000 -1000000000', '-2000000000']],
    [
      'When you read with `cin >> a >> b`, how does C++ split the input tokens, and why does the declared variable type decide the exact range you can hold?',
      'Reading two integers, adding them, and printing the result takes O(1) time and O(1) space using standard `cin` and `cout`.',
      'Declare `long long a, b;`, read both values with `cin >> a >> b;`, and write `cout << (a + b) << \'\\n\';`.',
      'Watch integer width: here each input reaches `±10⁹`, so the sum reaches `±2 × 10⁹`. While `2 × 10⁹` barely fits in 32-bit `int` (`2,147,483,647`), using 64-bit `long long` prevents signed overflow whenever sums exceed `2 × 10⁹` and handles negative signs cleanly.',
      'Sample walkthrough on `7 -2`: `cin >> a >> b` stores `a = 7` and `b = -2`, `a + b` evaluates to `5`, and `cout` prints `5`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b;
    cin >> a >> b;
    // Print the sum a + b.
}
`
  ),
  lab(
    'Maximum subarray sum (Kadane)',
    'Read an integer n (1 ≤ n ≤ 10⁶) on the first line, then n space-separated signed integers in [−10⁹, 10⁹] on the second line. Print a single integer: the maximum sum over all non-empty contiguous subarrays (when every element is negative, you must still pick at least one element). Aim for O(n) time.',
    [['9\n-2 1 -3 4 -1 2 1 -5 4', '6'], ['5\n-1 -2 -3 -4 -5', '-1'], ['3\n-5 -2 -3', '-2'], ['3\n2 -1 2', '3'],
      ['4\n1000000000 1000000000 1000000000 1000000000', '4000000000'], ['1\n-8', '-8'], ['3\n0 0 0', '0']],
    [
      'Every non-empty contiguous subarray ends at some index `i`. If you know the maximum sum of a subarray ending at `i − 1`, when is extending it better than starting fresh at `a[i]`?',
      'Checking all O(n²) subarrays times out for `n ≤ 10⁶`. Kadane’s algorithm scans once in O(n) time and O(1) extra space while maintaining just two running values.',
      'Initialize `long long cur = a[0], best = a[0];`. For each subsequent element `a[i]` (`i = 1..n-1`), update `cur = max(a[i], cur + a[i]);` and `best = max(best, cur);`.',
      'Watch two classic C++ traps: never initialize `cur` or `best` to `0` (that fails all-negative arrays like `[-1, -2, -3]`, which must output `-1`), and store inputs and accumulators in 64-bit `long long` because even four copies of `10⁹` sum to `4,000,000,000` and overflow 32-bit `int`.',
      'Sample walkthrough on `9` values `[-2, 1, -3, 4, -1, 2, 1, -5, 4]`: `(cur, best)` goes `(-2,-2) -> (1,1) -> (-2,1) -> (4,4) -> (3,4) -> (5,5) -> (6,6) -> (1,6) -> (5,6)`, giving `6`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
    }
    // Compute and print the maximum non-empty subarray sum.
}
`
  ),
  lab(
    'First value at least x',
    'Read n and q (1 ≤ n, q ≤ 200,000) on the first line, n integers sorted in non-decreasing order (duplicates and negatives allowed) on the second line, and q query integers on the third line. For each query x, print the 0-based index of the leftmost element with value ≥ x, or −1 if every element is strictly less than x, one answer per line. Aim for O(log n) per query after reading.',
    [['5 3\n1 4 4 6 8\n4 5 0', '1\n3\n0'], ['1 2\n3\n3 4', '0\n-1'], ['3 1\n1 2 4\n5', '-1']],
    [
      'Because the array is sorted in non-decreasing order, `a[i] >= x` flips from `false` to `true` at most once as `i` increases. Which boundary index must you return when multiple elements equal `x`?',
      'A linear scan per query takes O(n × q) and times out for `n, q ≤ 200,000`. Binary search (or `std::lower_bound`) answers each query in O(log n) time.',
      'Use half-open `[lo, hi) = [0, n)` with `mid = lo + (hi - lo) / 2`: if `a[mid] >= x`, set `hi = mid`; else set `lo = mid + 1`. Equivalently, `auto it = lower_bound(a.begin(), a.end(), x);` yields index `it - a.begin()` when `it != a.end()`.',
      'Always check `it == a.end()` (or `lo == n`) before dereferencing and print `-1` when no element is `>= x`. Print `\'\\n\'` instead of `endl` inside the query loop to avoid 200,000 buffer flushes, and store array values and `x` in `long long`.',
      'Sample walkthrough on `a = [1, 4, 4, 6, 8]` with queries `4, 5, 0`: `lower_bound` for `4` lands at index `1` (first `4`); for `5` it lands at index `3` (`6`); for `0` it lands at index `0` (`1`). Output lines: `1`, `3`, `0`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
    }
    for (int i = 0; i < q; ++i) {
        long long x;
        cin >> x;
        // Print the 0-based index of the first element >= x, or -1.
    }
}
`
  ),
  lab(
    'Best fixed window',
    'Read n and k (1 ≤ k ≤ n ≤ 200,000) on the first line, then n space-separated signed integers on the second line. Print a single integer: the maximum sum of any contiguous block of length exactly k (all-negative arrays and k = n must be handled). Aim for O(n) time.',
    [['5 3\n2 -1 4 3 -2', '6'], ['3 2\n-5 -2 -1', '-3'], ['2 2\n7 -4', '3']],
    [
      'Two adjacent length-`k` windows share `k − 1` elements. How can you obtain the next window’s sum from the current sum in O(1) without re-adding all `k` elements?',
      'Re-summing every window costs O(n × k) and times out when `n = 200,000, k = 100,000`. A fixed-length sliding window runs in O(n) time.',
      'Sum the first `k` elements into `long long window_sum`, set `long long best = window_sum;`, then for `int i = k; i < n; ++i`, update `window_sum += a[i] - a[i - k];` and `best = max(best, window_sum);`.',
      'Use `long long` for `a`, `window_sum`, and `best` so sums of up to `200,000` integers never overflow 32-bit `int`. Initialize `best = window_sum` (not `0`) so all-negative arrays like `[-5, -2, -1]` return `-3`, and confirm `k == n` works when the shift loop runs zero times.',
      'Sample walkthrough on `n = 5, k = 3`, `a = [2, -1, 4, 3, -2]`: initial `[2, -1, 4]` gives `window_sum = 5, best = 5`; at `i = 3`, `5 + 3 - 2 = 6` (`best = 6`); at `i = 4`, `6 + (-2) - (-1) = 5` (`best = 6`). Output: `6`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
    }
    // Compute and print the maximum sum of any contiguous window of length k.
}
`
  ),
  lab(
    'Attend the most events',
    'Read an integer n (1 ≤ n ≤ 200,000) on the first line, then n lines each with two signed integers start and end (start < end; timestamps may be negative and unsorted). Print the maximum number of non-overlapping events one person can attend. An event may start at the exact time the previous attended event ends (next start ≥ previous end). Aim for O(n log n) time.',
    [['4\n1 5\n2 3\n3 4\n4 6', '3'], ['3\n1 5\n2 5\n3 5', '1'], ['3\n4 6\n1 2\n2 4', '3']],
    [
      'Draw a long event starting before two short events. Why does picking the compatible event that finishes earliest always leave at least as many remaining options open as any other choice?',
      'Interval scheduling is solved optimally by sorting all `n ≤ 200,000` events by finish time and sweeping once in O(n log n) time.',
      'Store each event as `{end, start}` in `vector<pair<long long, long long>>` and call `sort(events.begin(), events.end())`. Track `long long last_end = LLONG_MIN;` and `int count = 0;`; whenever `start >= last_end`, do `++count; last_end = end;`.',
      'Watch two C++ pitfalls: use `start >= last_end` (inclusive) so touching events like `[2, 3]` and `[3, 4]` both count, and initialize `last_end = LLONG_MIN` rather than `0` because event timestamps can be negative.',
      'Sample walkthrough on `(1,5), (2,3), (3,4), (4,6)`: sorted by end time they are `(2,3), (3,4), (1,5), (4,6)`. Pick `(2,3)` (`last_end=3, count=1`); `3 >= 3` -> pick `(3,4)` (`last_end=4, count=2`); skip `(1,5)` (`1 < 4`); `4 >= 4` -> pick `(4,6)` (`last_end=6, count=3`). Output: `3`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> events(n);
    for (int i = 0; i < n; ++i) {
        long long start, end;
        cin >> start >> end;
        events[i] = {end, start};
    }
    // Sort by end time and print the maximum number of non-overlapping events.
}
`
  ),
  lab(
    'Track connected groups with DSU',
    'Read n and q (1 ≤ n, q ≤ 200,000) on the first line, then q lines each containing two 1-based person IDs u and v (1 ≤ u, v ≤ n) to connect (self-loops u = v and already-connected pairs may appear). After each connection, print the current number of connected groups, one integer per line. Aim for near-linear total time.',
    [['4 4\n1 2\n3 4\n2 3\n1 4', '3\n2\n1\n1'], ['1 2\n1 1\n1 1', '1\n1'], ['3 2\n2 3\n3 2', '2\n2']],
    [
      'You start with `n` separate groups of size 1. When a connection `(u, v)` arrives, under what exact condition does the group count decrease by 1, and when does it stay unchanged?',
      'Searching the graph on every query costs O(q × n). A Disjoint Set Union (DSU) with path compression and union by size handles all `q ≤ 200,000` merges in O((n + q) α(n)) total time.',
      'Keep `parent(n + 1)` initialized with `iota`, `sz(n + 1, 1)`, and `int groups = n`. In `find(x)`, compress `parent[x] = find(parent[x])` (or halve iteratively); in `unite(u, v)`, merge roots `a != b` by attaching the smaller `sz` root under the larger and decrementing `--groups`.',
      'Vertices are 1-based (`1..n`), so allocate size `n + 1` to prevent out-of-bounds access at index `n`. Self-loops (`1 1`) and redundant edges naturally yield `a == b` and leave `groups` unchanged; print `groups << \'\\n\'` (not `endl`) across 200,000 queries.',
      'Sample walkthrough on `n = 4, q = 4` with `(1,2), (3,4), (2,3), (1,4)`: initially `groups = 4`. `(1,2)` merges -> `3`; `(3,4)` merges -> `2`; `(2,3)` merges -> `1`; `(1,4)` already has `find(1) == find(4)` -> `1`. Output lines: `3`, `2`, `1`, `1`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> parent(n + 1), sz(n + 1, 1);
    iota(parent.begin(), parent.end(), 0);
    for (int i = 0; i < q; ++i) {
        int u, v;
        cin >> u >> v;
        // Merge u and v, then print the remaining number of groups.
    }
}
`
  ),
  lab(
    'Count open grid paths',
    'Read h and w (1 ≤ h, w ≤ 100) on the first line, then h lines each containing w characters: `.` for an open cell and `#` for a wall. Count valid paths from top-left (0, 0) to bottom-right (h − 1, w − 1) moving only right or down through `.` cells (if either endpoint is `#`, the count is 0). Print the count modulo 1,000,000,007. Aim for O(h × w) time.',
    [['3 3\n...\n.#.\n...', '2'], ['1 1\n.', '1'], ['1 2\n#.', '0'], ['2 2\n..\n.#', '0']],
    [
      'Because you can only move right or down, any valid path entering open cell `(r, c)` must arrive from `(r − 1, c)` or `(r, c − 1)`. Why can you fill the grid strictly row by row without cycles?',
      'Recursive DFS branches exponentially (roughly `2 × 10⁵⁸` paths on an open `100 × 100` grid). Tabulated 2D (or rolling 1D) DP computes all cells in O(h × w) time.',
      'Let `const int MOD = 1\'000\'000\'007;`. If `grid[r][c] == \'#\'`, set `dp[r][c] = 0`; else if `r == 0 && c == 0`, set `dp[0][0] = 1`; else `dp[r][c] = ((r ? dp[r - 1][c] : 0) + (c ? dp[r][c - 1] : 0)) % MOD;`.',
      'Apply `% MOD` at every single cell addition—two values below `10⁹ + 7` sum to at most `2 × 10⁹ + 12`, which fits safely in `int` (or `long long`), whereas delaying `% MOD` overflows even 64-bit `long long`. Guard blocked start `(0, 0)` and finish `(h - 1, w - 1)` cells so they yield `0`.',
      'Sample walkthrough on `3 × 3` grid `... / .#. / ...`: row 0 -> `[1, 1, 1]`; row 1 -> `[1, 0, 1]` (center `#` contributes `0`); row 2 -> `[1, 1, 2]`. Output: `dp[2][2] = 2`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int h, w;
    cin >> h >> w;
    vector<string> grid(h);
    for (int r = 0; r < h; ++r) {
        cin >> grid[r];
    }
    // Count right/down open paths from (0, 0) to (h - 1, w - 1) modulo 1,000,000,007.
}
`
  ),
  lab(
    'Shortest route',
    'Read n and m (1 ≤ n ≤ 200,000, 0 ≤ m ≤ 200,000) on the first line, then m lines each with two 1-based vertex IDs u and v forming an undirected edge (cycles and parallel edges may appear). Print the minimum number of edges on a path from vertex 1 to vertex n, or −1 if n is unreachable from 1 (when n = 1, print 0). Aim for O(n + m) time.',
    [['5 5\n1 2\n2 3\n3 5\n1 4\n4 5', '2'], ['4 1\n1 2', '-1'], ['1 0', '0']],
    [
      'Every edge has unit weight 1. If you expand the graph layer by layer from vertex `1`, why is the very first discovery of vertex `n` guaranteed to have minimum edge count?',
      'Store the graph as `vector<vector<int>> adj(n + 1)` and run Breadth-First Search with `std::queue<int>` for O(n + m) time and memory on `n, m ≤ 200,000`.',
      'Allocate `vector<int> dist(n + 1, -1); dist[1] = 0;` and push `1`. While `!q.empty()`, pop `u`; for each `int v : adj[u]`, if `dist[v] == -1`, set `dist[v] = dist[u] + 1;` and `q.push(v);`. Finally print `dist[n]`.',
      'Mark `dist[v]` immediately when pushing `v` into `q` (never when popping) so cycles and parallel edges cannot enqueue `v` repeatedly. Vertices are 1-indexed (`1..n`), undirected edges push both directions, and `dist` initialized to `-1` handles both `n = 1, m = 0` (`dist[1] = 0`) and unreachable `n` (`-1`).',
      'Sample walkthrough on `n = 5, m = 5` with `(1,2),(2,3),(3,5),(1,4),(4,5)`: `dist[1] = 0`; pop `1` -> `dist[2] = 1, dist[4] = 1`; pop `2` -> `dist[3] = 2`; pop `4` -> `dist[5] = 2`; pop `3` (skips visited `5`), pop `5`. Output: `2`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    // Run BFS from vertex 1 and print the shortest distance to n, or -1.
}
`
  ),
  lab(
    'Count descendants',
    'Read n (1 ≤ n ≤ 200,000) on the first line. If n > 1, read n − 1 space-separated integers on the second line giving the parent of vertices 2 through n in order (the root is vertex 1; a child may have a smaller label than its parent). If n = 1, there is no second line. Print n space-separated integers: the number of proper descendants of vertices 1 through n in order (leaves print 0). Aim for O(n) time.',
    [['5\n1 1 3 3', '4 0 2 0 0'], ['1', '0'], ['4\n4 1 1', '3 0 0 1']],
    [
      'A leaf has 0 proper descendants, and each child `c` contributes itself plus all of its own proper descendants (`desc[c] + 1`) to its parent `u`.',
      'Never assume `parent[i] < i`—sample 3 (`4\\n4 1 1`) places child `2` under parent `4`. Build a children adjacency list, collect a top-down BFS `order` from root `1`, and accumulate bottom-up in reverse `order` in O(n) time.',
      'Push `1` into `order` and walk `for (int i = 0; i < n; ++i)` appending all `c` in `children[order[i]]`. Then loop `i` from `n - 1` down to `1`: let `u = order[i]` and execute `desc[parent[u]] += desc[u] + 1;`.',
      'Prefer this iterative BFS + reverse pass over recursive DFS because a `200,000`-deep chain can overflow the default call stack. Reading parents with `for (int i = 2; i <= n; ++i)` automatically handles `n = 1` with no second line and prints `0`.',
      'Sample walkthrough on `n = 5`, `parent[2..5] = [1, 1, 3, 3]`: `order = [1, 2, 3, 4, 5]`, `desc = {0..0}`. Reverse pass: `5 -> desc[3] = 1`; `4 -> desc[3] = 2`; `3 -> desc[1] = 3`; `2 -> desc[1] = 4`. Output: `4 0 2 0 0`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> parent(n + 1, 0);
    vector<vector<int>> children(n + 1);
    for (int i = 2; i <= n; ++i) {
        cin >> parent[i];
        children[parent[i]].push_back(i);
    }
    // Compute and print the number of proper descendants for vertices 1..n.
}
`
  ),
  lab(
    'Count coprime values',
    'Read n and k (1 ≤ n ≤ 200,000, 1 ≤ k ≤ 10⁹) on the first line, then n positive integers in [1, 10⁹] on the second line. Print a single integer: how many of the n integers satisfy gcd(x, k) = 1. Aim for O(n log(max(x, k))) time.',
    [['5 12\n1 5 6 7 18', '3'], ['3 1\n1 4 10', '3'], ['3 30\n2 3 5', '0']],
    [
      'Two positive integers `x` and `k` are coprime iff they share no common prime factor, i.e., `gcd(x, k) == 1`. By Euclid’s identity `gcd(a, b) == gcd(b, a % b)`, why do you never need to scan all divisors up to `k`?',
      'Computing `std::gcd(x, k)` for each of the `n ≤ 200,000` elements takes O(log(min(x, k))) steps (~30 mod operations for `10⁹`) for O(n log(10⁹)) total time.',
      'Initialize `int ans = 0;` and loop over every element `x` in `a`: `if (std::gcd(x, k) == 1) ++ans;`. Print `ans`.',
      'Both `k` and `a[i]` are in `[1, 10⁹]`, so either `int` or `long long` works safely with C++17/20 `std::gcd` (from `<numeric>`, already in `<bits/stdc++.h>`). Note `k == 1` makes every positive integer coprime (`ans == n`), while `x == k > 1` has `gcd(k, k) == k != 1`.',
      'Sample walkthrough on `n = 5, k = 12`, `a = [1, 5, 6, 7, 18]`: `gcd(1,12)=1` (+1), `gcd(5,12)=1` (+1), `gcd(6,12)=6`, `gcd(7,12)=1` (+1), `gcd(18,12)=6`. Output: `3`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
    }
    // Count how many elements satisfy std::gcd(a[i], k) == 1.
}
`
  ),
  lab(
    'Find pattern occurrences',
    'Read two non-empty lines of lowercase English letters: the text T on the first line and the pattern P on the second line (1 ≤ |T|, |P| ≤ 200,000). Print a single integer: the total number of occurrences of P in T, counting overlapping occurrences (print 0 if |P| > |T| or P does not appear). Aim for O(|T| + |P|) time.',
    [['aaaa\naa', '3'], ['banana\nana', '2'], ['ab\nabc', '0'], ['xyz\nxyz', '1']],
    [
      'When a mismatch occurs after matching `j` characters of `P`, you already know the last `j` characters of `T` match `P[0..j-1]`. Which shorter prefix of `P` is already matched at the current position?',
      'Naive substring checks (`T.substr(i, m) == P` or repeated `T.find`) degrade to O(|T| × |P|) on repetitive strings (`200,000` `"a"`s vs `"a"...b`). KMP (or Z-algorithm on `P + "#" + T`) runs in strict O(|T| + |P|) time.',
      'Build `vector<int> pi(m, 0)` where `pi[i]` is the longest proper border of `P[0..i]`. Then scan each `char c : text`: `while (j > 0 && c != pattern[j]) j = pi[j - 1]; if (c == pattern[j]) ++j;`, and whenever `j == m`, do `++ans; j = pi[j - 1];`.',
      'After a full match (`j == m`), fall back to `j = pi[j - 1]`—never reset `j = 0`—so overlapping matches like `"aa"` in `"aaaa"` (indices `0, 1, 2`) are all counted. Also check `|P| > |T|` (KMP safely prints `0` without out-of-bounds access since `j < m` before reading `pattern[j]`).',
      'Sample walkthrough on `T = "aaaa"`, `P = "aa"`: `pi = [0, 1]`. `i = 0 -> j = 1`; `i = 1 -> j = 2` (`ans = 1, j = pi[1] = 1`); `i = 2 -> j = 2` (`ans = 2, j = 1`); `i = 3 -> j = 2` (`ans = 3, j = 1`). Output: `3`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    string text, pattern;
    cin >> text >> pattern;
    // Count all occurrences of pattern in text (including overlaps) in O(|text| + |pattern|).
}
`
  ),
  lab(
    'Decide a Nim game',
    'Read n (1 ≤ n ≤ 200,000) on the first line, then n non-negative integers in [0, 10⁹] on the second line giving the initial stone counts of n piles (empty piles of size 0 may appear). Players alternate removing any positive number of stones from one pile; a player unable to move loses. Print First if the first player can force a win under optimal play, or Second otherwise (exact capitalization). Aim for O(n) time.',
    [['3\n1 2 3', 'Second'], ['2\n2 3', 'First'], ['1\n0', 'Second'], ['2\n7 7', 'Second']],
    [
      'With two equal piles `(7, 7)`, the second player mirrors every move and wins. Write several small pile configurations in binary—what parity invariant across every bit column generalizes equal pairs?',
      'Exploring game states explodes exponentially for `n ≤ 200,000` and piles up to `10⁹`. By Bouton’s theorem, one O(n) bitwise XOR fold decides normal-play Nim in O(1) extra space.',
      'Initialize `long long nim = 0;` and fold `nim ^= piles[i];` across all `n` piles. Print `"First\\n"` if `nim != 0`, otherwise `"Second\\n"`.',
      'In C++, `^` is bitwise XOR (not exponentiation) and has lower precedence than `==`/`!=`, so parenthesize if combining them. Empty piles (`0`) are valid (`1\\n0` -> `nim == 0` -> `Second`), and the output strings `"First"` and `"Second"` are case-sensitive.',
      'Sample walkthrough on `n = 3`, piles `1 2 3`: `nim = 0`; `0 ^ 1 = 1` (`01₂`); `1 ^ 2 = 3` (`11₂`); `3 ^ 3 = 0` (`00₂`). Since `nim == 0`, print `Second`.'
    ],
    `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> piles(n);
    for (int i = 0; i < n; ++i) {
        cin >> piles[i];
    }
    // Compute the Nim-sum and print "First" or "Second".
}
`
  )
]
