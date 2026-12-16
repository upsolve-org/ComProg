// Multiple structured coding assessments per chapter, placed directly after
// each topic lesson in the learning flow, each with 6-8 comprehensive test cases
// (basic, edge, boundary, negative/zero, and multi-query cases).

const pyBase = '# Read from standard input and print your result.\nimport sys\ninput = sys.stdin.readline\n\n'
const cppBase = `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution here.
    return 0;
}
`

const tc = (label, input, expected) => ({ label, input, expected: String(expected) })

export const chapterAssessments = {
  '00_General_Advice_and_Practice': [
    {
      id: '00-sum',
      afterNote: 'python_cp_guide.md',
      afterNoteCpp: 'cpp_cp_guide.md',
      title: 'Drill 1: 64-Bit Integer Sum',
      difficulty: 'Warmup',
      labIndex: 0,
      task: 'Read two signed integers a and b on one line (−10⁹ ≤ a, b ≤ 10⁹) and print a + b. Make sure your code handles 64-bit sums and negative values cleanly.',
      cases: [
        tc('Basic positive & negative', '7 -2', '5'),
        tc('Both zero', '0 0', '0'),
        tc('Large negative sum', '-1000000000 -1000000000', '-2000000000'),
        tc('Largest sum', '1000000000 1000000000', '2000000000'),
        tc('Opposite cancellation', '999999999 -999999999', '0'),
        tc('Single negative offset', '-43 42', '-1')
      ],
      hints: [
        'Parse both integers from the same line (split() in Python, long long a, b; cin >> a >> b; in C++).',
        'In C++, prefer long long for sums: int stops just above 2 × 10⁹.',
        'Check negative + negative and zero + zero.'
      ],
      pythonStarter: 'a, b = map(int, input().split())\n# Print a + b\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b;
    cin >> a >> b;
    // Print a + b
}
`
    },
    {
      id: '00-multi-test',
      afterNote: 'codeforces_platform_guide.md',
      title: 'Drill 2: Multi-Test Parity Check',
      difficulty: 'Warmup',
      task: 'Read an integer t (1 ≤ t ≤ 1000), followed by t lines each containing a single integer n (1 ≤ n ≤ 10⁹). For each test case, print YES if n can be split into two positive even integers (like Codeforces 4A), or NO otherwise.',
      cases: [
        tc('Mixed small cases', '4\n8\n2\n3\n4', 'YES\nNO\nNO\nYES'),
        tc('Edge n = 1 and n = 2', '2\n1\n2', 'NO\nNO'),
        tc('Large even and odd', '2\n1000000000\n999999999', 'YES\nNO'),
        tc('Single valid case', '1\n6', 'YES'),
        tc('All odd numbers', '3\n5\n7\n9', 'NO\nNO\nNO'),
        tc('Smallest valid even (4)', '1\n4', 'YES')
      ],
      hints: [
        'Two positive even numbers are each at least 2, so their sum must be at least 4.',
        'Any even number n ≥ 4 can be split as 2 + (n - 2).',
        'Don’t forget n = 2 is even, yet 2 = 1 + 1 is NOT two even numbers!'
      ],
      pythonStarter: pyBase + 't = int(input())\nfor _ in range(t):\n    n = int(input())\n    # Print YES or NO\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long n;
        cin >> n;
        // Print YES or NO
    }
}
`
    },
    {
      id: '00-debug',
      afterNote: 'contest_strategy_and_debugging.md',
      title: 'Drill 3: First Failing Test Case',
      difficulty: 'Warmup',
      task: 'Read t (1 ≤ t ≤ 1000) test cases. Each test case has an integer n (1 ≤ n ≤ 100,000, total ∑n ≤ 200,000) followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹). A buggy Maximum Subarray Sum solution initializes cur = 0, best = 0 and runs cur = max(0, cur + x); best = max(best, cur), which allows the empty subarray. Find the first 1-based test case where this buggy code disagrees with the true non-empty maximum subarray sum and print "<index> <true_sum>", or print "ALL PASS" if every test case agrees.',
      cases: [
        tc('Second case is all negative', '3\n4\n1 -2 3 2\n3\n-5 -2 -8\n2\n-1 -4', '2 -2'),
        tc('Zero element prevents failure', '2\n3\n-5 0 -3\n2\n4 -1', 'ALL PASS'),
        tc('Single negative 10^9', '1\n1\n-1000000000', '1 -1000000000'),
        tc('Large 64-bit sum then failing case', '2\n2\n1000000000 1000000000\n3\n-10 -1 -5', '2 -1'),
        tc('Failure on last test case', '3\n1\n0\n2\n-3 1\n1\n-7', '3 -7'),
        tc('Failure on first test case', '2\n4\n-1 -2 -3 -4\n2\n-9 -8', '1 -1')
      ],
      hints: [
        'Reset all per-test-case variables cleanly inside the loop over t test cases.',
        'Compute the true non-empty maximum subarray sum with Kadane initialized to cur = best = a[0] (in 64-bit integers).',
        'The buggy version returns max(0, true_sum), so the two answers differ exactly when true_sum < 0.'
      ],
      pythonStarter: pyBase + 't = int(input())\nfor case in range(1, t + 1):\n    n = int(input())\n    a = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    for (int tc = 1; tc <= t; tc++) {
        int n;
        cin >> n;
        vector<long long> a(n);
        for (auto& x : a) cin >> x;
    }
}
`
    },
    {
      id: '00-interval-merge',
      afterNote: 'contest_strategy_and_debugging.md',
      title: 'Drill 4: Total Covered Length of Intervals',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n lines each containing two integers lᵢ and rᵢ (−10¹⁵ ≤ lᵢ ≤ rᵢ ≤ 10¹⁵) representing the interval [lᵢ, rᵢ] of length rᵢ − lᵢ. Intervals may be unsorted, overlapping, nested, touching, or degenerate (lᵢ = rᵢ). Print the total covered length of their union in 64-bit integer arithmetic.',
      cases: [
        tc('Overlapping and disjoint intervals', '4\n1 5\n2 6\n8 10\n9 12', '9'),
        tc('Fully nested intervals', '3\n1 10\n2 5\n3 7', '9'),
        tc('Touching and zero-length intervals', '4\n1 3\n3 5\n5 5\n8 8', '4'),
        tc('Negative coordinates crossing zero', '3\n-10 -2\n-5 4\n4 7', '17'),
        tc('64-bit coordinates up to 10^15', '3\n0 1000000000000000\n500000000000000 1000000000000000\n-1000000000000000 -500000000000000', '1500000000000000'),
        tc('Single degenerate point interval', '1\n42 42', '0'),
        tc('Duplicate identical intervals', '3\n2 9\n2 9\n2 9', '7')
      ],
      hints: [
        'Sort all intervals by left endpoint lᵢ ascending (and rᵢ ascending on ties).',
        'Maintain the current merged span [curL, curR]. When the next interval has l ≤ curR, extend curR = max(curR, r) — never overwrite curR unconditionally, or nested intervals will shrink it!',
        'When l > curR, add (curR - curL) to the total, start a new span [l, r], and use 64-bit integers (long long in C++) everywhere.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nintervals = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> iv(n);
    for (int i = 0; i < n; i++) cin >> iv[i].first >> iv[i].second;
}
`
    }
  ],

  '01_Foundations_and_Complexity': [
    {
      id: '01-fast-io',
      afterNote: 'fast_io_and_templates.md',
      title: 'Drill 1: Fast Running Sum & Hash',
      difficulty: 'Warmup',
      task: 'Read n (1 ≤ n ≤ 200,000), followed by n lines each containing two signed integers aᵢ and bᵢ (−10⁹ ≤ aᵢ, bᵢ ≤ 10⁹). Starting from sum = 0 and h = 0, process each line in order: add (aᵢ + bᵢ) to sum (exact 64-bit signed sum), and update h = (h × 131 + ((aᵢ − bᵢ) mod M)) mod M, where M = 1,000,000,007 and (x mod M) is always in [0, M − 1]. Print sum and h separated by a space.',
      cases: [
        tc('Basic pairs', '3\n5 2\n10 4\n1 1', '23 52269'),
        tc('Negative difference modulo', '2\n1 5\n0 3', '9 999999480'),
        tc('Single pair', '1\n42 -8', '34 50'),
        tc('All zeros', '4\n0 0\n0 0\n0 0\n0 0', '0 0'),
        tc('64-bit signed sum & 10^9 diff', '3\n1000000000 -1000000000\n1000000000 1000000000\n1000000000 1000000000', '4000000000 999759753'),
        tc('Large negative sum', '2\n-1000000000 -1000000000\n-1000000000 -1000000000', '-4000000000 0'),
        tc('Alternating sign cancellations', '4\n7 -3\n-3 7\n-7 3\n3 -7', '0 22308000')
      ],
      hints: [
        'Use fast input reading (sys.stdin.readline or sys.stdin.buffer.read().split() in Python) so 200,000 lines parse quickly.',
        'Use 64-bit integers (long long in C++) for both sum and aᵢ − bᵢ, since 10⁹ − (−10⁹) = 2 × 10⁹ and sums reach 4 × 10¹⁴.',
        'In C++, normalize negative remainders with ((a - b) % M + M) % M so every term added into h is in [0, M − 1].'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nn = int(input())\nfor _ in range(n):\n    a, b = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int n;
    cin >> n;
    long long sum = 0, h = 0;
    for (int i = 0; i < n; i++) {
        long long a, b;
        cin >> a >> b;
        // Update sum and h using MOD
    }
    cout << sum << " " << (h % MOD) << "\\n";
}
`
    },
    {
      id: '01-prefix-queries',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Drill 2: Static Range Sum Queries',
      difficulty: 'Warmup',
      task: 'Read n and q (1 ≤ n, q ≤ 200,000), then n integers a₁..aₙ in [−10⁹, 10⁹], then q lines each containing 1-based indices l and r (1 ≤ l ≤ r ≤ n). Print the sum aₗ + ... + aᵣ for each query in O(1) per query using a prefix sum array.',
      cases: [
        tc('Basic range queries', '5 3\n2 4 -1 5 3\n1 3\n2 5\n4 4', '5\n11\n5'),
        tc('Full array & single ends', '4 3\n10 20 30 40\n1 4\n1 1\n4 4', '100\n10\n40'),
        tc('All negative numbers', '3 2\n-5 -2 -8\n1 3\n2 3', '-15\n-10'),
        tc('64-bit sums', '3 1\n1000000000 1000000000 1000000000\n1 3', '3000000000'),
        tc('Zero-sum cancellation', '4 2\n5 -5 5 -5\n1 4\n2 3', '0\n0'),
        tc('Single element array', '1 2\n42\n1 1\n1 1', '42\n42')
      ],
      hints: [
        'Build pref of size n + 1 with pref[0] = 0 and pref[i] = pref[i - 1] + a[i - 1].',
        'The 1-based inclusive sum from l to r is simply pref[r] - pref[l - 1].',
        'Use 64-bit integers (long long in C++) for the prefix array.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;

    while (q--) {
        int l, r;
        cin >> l >> r;
    }
}
`
    },
    {
      id: '01-diff-array',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Drill 3: Range Add via Difference Array',
      difficulty: 'Core',
      task: 'Start with an array of n zeros (1 ≤ n ≤ 200,000). Read n and q (1 ≤ q ≤ 200,000), followed by q updates (l, r, v) adding v to every index in [l, r] (1-based). Print the final array separated by spaces in O(n + q) time.',
      cases: [
        tc('Overlapping range adds', '5 3\n1 3 2\n2 5 3\n3 3 -1', '2 5 4 3 3'),
        tc('Full range update', '4 1\n1 4 7', '7 7 7 7'),
        tc('Zero updates', '3 0', '0 0 0'),
        tc('Cancelling updates', '4 2\n1 4 5\n1 4 -5', '0 0 0 0'),
        tc('Point updates at boundaries', '4 2\n1 1 9\n4 4 -4', '9 0 0 -4'),
        tc('Single element multiple adds', '1 3\n1 1 10\n1 1 -3\n1 1 5', '12')
      ],
      hints: [
        'Create diff of size n + 2 initialized to 0.',
        'For each update (l, r, v), do diff[l] += v and diff[r + 1] -= v.',
        'Take a running prefix sum of diff[1..n] to reconstruct the final array.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\ndiff = [0] * (n + 2)\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> diff(n + 2, 0);

    while (q--) {
        int l, r, v;
        cin >> l >> r >> v;
    }
}
`
    },
    {
      id: '01-kadane',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Capstone: Maximum Subarray Sum',
      difficulty: 'Core',
      labIndex: 1,
      task: 'Read n (1 ≤ n ≤ 10⁶), then n integers in [−10⁹, 10⁹] on the next line. Print the largest sum of any non-empty contiguous subarray in O(n) time.',
      cases: [
        tc('Classic mixed array', '9\n-2 1 -3 4 -1 2 1 -5 4', '6'),
        tc('All negative values', '5\n-1 -2 -3 -4 -5', '-1'),
        tc('Negative with middle peak', '3\n-5 -2 -3', '-2'),
        tc('Bridge across negative dip', '3\n2 -1 2', '3'),
        tc('64-bit overflow check', '4\n1000000000 1000000000 1000000000 1000000000', '4000000000'),
        tc('Single negative element', '1\n-8', '-8'),
        tc('All zeros', '3\n0 0 0', '0')
      ],
      hints: [
        'Maintain cur = max(x, cur + x) and best = max(best, cur).',
        'Initialize cur and best to the first element (not 0!) so all-negative arrays work.',
        'Use long long in C++.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '01-2d-prefix',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Drill 5: 2D Submatrix Sum Queries',
      difficulty: 'Challenge',
      task: 'Read three integers R, C, and Q (1 ≤ R, C; R · C ≤ 100,000; 1 ≤ Q ≤ 50,000), followed by an R × C matrix of integers aᵢ,ⱼ (−10⁹ ≤ aᵢ,ⱼ ≤ 10⁹), then Q lines each containing four 1-based integers r₁ c₁ r₂ c₂ (1 ≤ r₁ ≤ r₂ ≤ R, 1 ≤ c₁ ≤ c₂ ≤ C). For each query, print the sum of all cells aᵢ,ⱼ with r₁ ≤ i ≤ r₂ and c₁ ≤ j ≤ c₂.',
      cases: [
        tc('Standard 3x4 grid queries', '3 4 3\n1 2 3 4\n5 6 7 8\n9 10 11 12\n1 1 2 2\n2 2 3 4\n1 1 3 4', '14\n54\n78'),
        tc('Corners and single cells', '2 2 4\n10 -3\n4 7\n1 1 1 1\n1 2 1 2\n2 1 2 1\n2 2 2 2', '10\n-3\n4\n7'),
        tc('Single row grid (R = 1)', '1 5 2\n3 -1 4 -1 5\n1 2 1 4\n1 1 1 5', '2\n10'),
        tc('Single column grid (C = 1)', '4 1 2\n5\n-2\n8\n-3\n2 1 4 1\n1 1 3 1', '3\n11'),
        tc('All negative and zero cancellation', '2 3 2\n-5 -2 -3\n5 2 3\n1 1 1 3\n1 1 2 3', '-10\n0'),
        tc('64-bit sums with 10^9 cells', '2 2 2\n1000000000 1000000000\n1000000000 1000000000\n1 1 2 2\n1 2 2 2', '4000000000\n2000000000'),
        tc('Single 1x1 cell', '1 1 1\n-42\n1 1 1 1', '-42')
      ],
      hints: [
        'Allocate a 1-based prefix matrix pref of size (R + 1) × (C + 1) initialized to 0 so row 0 and column 0 act as zero borders.',
        'Build pref[i][j] = grid[i][j] + pref[i - 1][j] + pref[i][j - 1] - pref[i - 1][j - 1] in O(R · C) time.',
        'Answer each query (r1, c1, r2, c2) in O(1) via inclusion-exclusion: pref[r2][c2] - pref[r1 - 1][c2] - pref[r2][c1 - 1] + pref[r1 - 1][c1 - 1].'
      ],
      pythonStarter: pyBase + 'r, c, q = map(int, input().split())\ngrid = [list(map(int, input().split())) for _ in range(r)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c, q;
    cin >> r >> c >> q;
    vector<vector<long long>> grid(r + 1, vector<long long>(c + 1, 0));
    for (int i = 1; i <= r; i++) {
        for (int j = 1; j <= c; j++) cin >> grid[i][j];
    }

    while (q--) {
        int r1, c1, r2, c2;
        cin >> r1 >> c1 >> r2 >> c2;
    }
}
`
    },
    {
      id: '01-subarray-sum-k',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Drill 6: Count Subarrays with Target Sum K',
      difficulty: 'Core',
      task: 'Read n and k (1 ≤ n ≤ 100,000, −10¹⁴ ≤ k ≤ 10¹⁴), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹, which may be negative or zero). Print the number of contiguous subarrays [l, r] (1 ≤ l ≤ r ≤ n) whose element sum equals k. Use 64-bit integers for both prefix sums and the total count.',
      cases: [
        tc('Mixed positive and negative values', '5 5\n1 2 3 -1 1', '3'),
        tc('All zeros with k = 0', '4 0\n0 0 0 0', '10'),
        tc('Zero sum with cancellations', '6 0\n3 -3 2 -2 0 5', '6'),
        tc('Negative target sum k', '5 -3\n-1 -2 3 -3 -3', '5'),
        tc('No matching subarray', '4 10\n1 2 3 2', '0'),
        tc('64-bit prefix sum target', '3 2000000000\n1000000000 1000000000 -1000000000', '1'),
        tc('Single matching element', '1 -5\n-5', '1')
      ],
      hints: [
        'Let pref[i] = a[1] + ... + a[i] with pref[0] = 0. A subarray (l, r] sums to k iff pref[r] - pref[l] = k, i.e. pref[l] = pref[r] - k.',
        'Maintain a hash map counting how many times each prefix sum value has occurred so far, initialized with count[0] = 1 for the empty prefix.',
        'At each step, add count[pref - k] to the 64-bit answer before incrementing count[pref]. Note that sliding window fails because negative numbers break monotonicity!'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '01-2d-diff',
      afterNote: 'prefix_sums_and_diff_arrays.md',
      title: 'Drill 7: 2D Difference Array Offline Rectangle Additions',
      difficulty: 'Challenge',
      task: 'Start with an R × C grid of zeros (1 ≤ R, C, R · C ≤ 100,000). Read R, C, and Q (0 ≤ Q ≤ 50,000), followed by Q lines each containing five 1-based integers r₁ c₁ r₂ c₂ v (1 ≤ r₁ ≤ r₂ ≤ R, 1 ≤ c₁ ≤ c₂ ≤ C, −10⁷ ≤ v ≤ 10⁷), adding v to every cell (r, c) with r₁ ≤ r ≤ r₂ and c₁ ≤ c ≤ c₂. After all updates, print two space-separated 64-bit integers: the maximum cell value in the grid and the sum of all R · C cells.',
      cases: [
        tc('Overlapping rectangle updates', '3 4 2\n1 1 2 3 5\n2 2 3 4 -2', '5 18'),
        tc('Zero updates leaves all zeros', '2 3 0', '0 0'),
        tc('All-negative final grid', '2 2 2\n1 1 2 2 -5\n2 2 2 2 -3', '-5 -23'),
        tc('Single-cell point updates', '3 3 3\n1 1 1 1 7\n3 3 3 3 7\n2 2 2 2 -4', '7 10'),
        tc('Full-grid cancellation', '2 4 2\n1 1 2 4 10000000\n1 1 2 4 -10000000', '0 0'),
        tc('1 x N thin strip with 64-bit values', '1 4 3\n1 1 1 4 10000000\n1 2 1 3 10000000\n1 2 1 2 10000000', '30000000 70000000'),
        tc('1 x 1 single cell grid', '1 1 2\n1 1 1 1 10000000\n1 1 1 1 -3', '9999997 9999997')
      ],
      hints: [
        'Allocate a (R + 2) × (C + 2) difference grid initialized to 0 (dynamically sized for R and C, since R or C can be up to 100,000 when the other is 1).',
        'For each update (r₁, c₁, r₂, c₂, v), apply four O(1) corners: diff[r₁][c₁] += v, diff[r₁][c₂ + 1] -= v, diff[r₂ + 1][c₁] -= v, and diff[r₂ + 1][c₂ + 1] += v.',
        'Reconstruct every cell via 2D prefix sums diff[r][c] += diff[r - 1][c] + diff[r][c - 1] - diff[r - 1][c - 1], initializing the maximum to cell (1, 1) (not 0, since every cell can be negative) and accumulating the total sum in 64-bit integers.'
      ],
      pythonStarter: pyBase + 'R, C, Q = map(int, input().split())\ndiff = [[0] * (C + 2) for _ in range(R + 2)]\nfor _ in range(Q):\n    r1, c1, r2, c2, v = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int R, C, Q;
    cin >> R >> C >> Q;
    vector<vector<long long>> diff(R + 2, vector<long long>(C + 2, 0));
    for (int i = 0; i < Q; i++) {
        int r1, c1, r2, c2;
        long long v;
        cin >> r1 >> c1 >> r2 >> c2 >> v;
        diff[r1][c1] += v;
    }
}
`
    },
    {
      id: '01-backtrack',
      afterNote: 'complete_search_and_backtracking.md',
      title: 'Drill 4: Blocked N-Queens Count',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 12), followed by an n × n board of "." (open) and "*" (blocked). Print the number of ways to place n queens on open cells so that no two queens share a row, column, or diagonal.',
      cases: [
        tc('Single open cell', '1\n.', '1'),
        tc('Single blocked cell', '1\n*', '0'),
        tc('Classic 4-queens open', '4\n....\n....\n....\n....', '2'),
        tc('4-queens with one block', '4\n.*..\n....\n....\n....', '1'),
        tc('No solution for n = 3', '3\n...\n...\n...', '0'),
        tc('Classic 8-queens open', '8\n........\n........\n........\n........\n........\n........\n........\n........', '92'),
        tc('8-queens with blocked squares', '8\n........\n........\n..*.....\n........\n........\n.....**.\n...*....\n........', '65')
      ],
      hints: [
        'Place exactly one queen per row, recursing from row 0 to row n.',
        'Track occupied columns, falling diagonals (row - col + n), and rising diagonals (row + col) in O(1) arrays or bitmasks.',
        'Skip blocked cells ("*") and always undo every mark right after the recursive call returns.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nboard = [input().strip() for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<string> board(n);
    for (auto& row : board) cin >> row;
}
`
    }
  ],

  '02_Binary_and_Ternary_Search': [
    {
      id: '02-lower-bound',
      afterNote: 'binary_search_templates.md',
      title: 'Drill 1: First Element At Least X',
      difficulty: 'Warmup',
      labIndex: 2,
      task: 'Read n and q (1 ≤ n, q ≤ 200,000), followed by n sorted integers and q query values. For each query x, print the zero-based index of the first value ≥ x, or −1 if none exists (one per line).',
      cases: [
        tc('Duplicates & bounds', '5 3\n1 4 4 6 8\n4 5 0', '1\n3\n0'),
        tc('Single element hit & miss', '1 2\n3\n3 4', '0\n-1'),
        tc('Query above maximum', '3 1\n1 2 4\n5', '-1'),
        tc('Negative sorted values', '4 5\n-2 -2 0 7\n-3 -2 -1 7 8', '0\n0\n2\n3\n-1'),
        tc('All identical values', '4 3\n5 5 5 5\n4 5 6', '0\n0\n-1'),
        tc('Exact last element', '4 1\n2 4 6 8\n8', '3')
      ],
      hints: [
        'Search over [0, n) with invariant: answer is in [lo, hi].',
        'If a[mid] >= x, set hi = mid; otherwise set lo = mid + 1.',
        'If lo == n at the end, print -1.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\nqueries = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;

    while (q--) {
        long long x;
        cin >> x;
    }
}
`
    },
    {
      id: '02-bs-answer',
      afterNote: 'binary_search_templates.md',
      title: 'Drill 2: Binary Search on the Answer (Cutting Ribbons)',
      difficulty: 'Core',
      task: 'Read n and k (1 ≤ n ≤ 10⁵, 1 ≤ k ≤ 10⁹), then n integer wood lengths aᵢ (1 ≤ aᵢ ≤ 10⁹). Find the maximum integer length L ≥ 0 such that you can cut at least k pieces of length L from the planks.',
      cases: [
        tc('Standard cut', '4 7\n8 5 7 9', '3'),
        tc('Exact single plank', '1 3\n10', '3'),
        tc('Not enough total wood (L = 0)', '2 10\n3 4', '0'),
        tc('Large lengths', '3 5\n1000000000 1000000000 1000000000', '500000000'),
        tc('k equals sum of all lengths', '3 6\n2 2 2', '1'),
        tc('Single huge piece needed', '4 1\n3 9 2 7', '9')
      ],
      hints: [
        'For a candidate length L > 0, the number of pieces is sum(x // L for x in a).',
        'If pieces(L) >= k is True, any smaller length is also True — binary search for the last True!',
        'Handle L = 0 cleanly by setting lo = 0, hi = max(a) and checking mid = (lo + hi + 1) // 2.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '02-kth-pair-sum',
      afterNote: 'binary_search_templates.md',
      title: 'Drill 4: K-th Smallest Pair Sum',
      difficulty: 'Challenge',
      task: 'Read n and k (1 ≤ n ≤ 40,000, 1 ≤ k ≤ n²), followed by two lines containing n integers A₁..Aₙ and B₁..Bₙ (−10⁹ ≤ Aᵢ, Bᵢ ≤ 10⁹, not necessarily sorted). Consider all n² pair sums Aᵢ + Bⱼ (1 ≤ i, j ≤ n) sorted in non-decreasing order. Print the 1-based k-th smallest pair sum.',
      cases: [
        tc('Unsorted arrays middle k', '3 5\n7 1 4\n6 2 5', '9'),
        tc('Minimum pair sum (k = 1)', '3 1\n5 -3 2\n10 4 -7', '-10'),
        tc('Maximum pair sum (k = n^2)', '3 9\n5 -3 2\n10 4 -7', '15'),
        tc('Duplicate sums and negatives', '3 4\n-1 0 1\n-1 0 1', '0'),
        tc('All identical values', '4 10\n5 5 5 5\n-2 -2 -2 -2', '3'),
        tc('Extreme 10^9 values (64-bit sums)', '2 4\n1000000000 -1000000000\n1000000000 -1000000000', '2000000000'),
        tc('Single element arrays', '1 1\n-1000000000\n-1000000000', '-2000000000')
      ],
      hints: [
        'Sort both A and B in ascending order first so the pair-sum matrix A[i] + B[j] is monotone along every row and column.',
        'For any candidate threshold X, count how many pairs satisfy A[i] + B[j] <= X in O(n) using two pointers: as i increases from 0 to n - 1, decrement j while j >= 0 and A[i] + B[j] > X, then add j + 1.',
        'Binary search for the smallest X in [A[0] + B[0], A[n - 1] + B[n - 1]] whose pair count is >= k. Use 64-bit integers and floor division for negative midpoints!'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\nb = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    for (int i = 0; i < n; i++) cin >> b[i];
}
`
    },
    {
      id: '02-min-max-partition',
      afterNote: 'binary_search_templates.md',
      title: 'Drill 5: Minimize Maximum Subarray Sum in K Partitions',
      difficulty: 'Core',
      task: 'Read n and k (1 ≤ k ≤ n ≤ 100,000), followed by n positive integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁹). Split the array into exactly k non-empty contiguous subarrays so that the largest sum among the k subarrays is as small as possible, and print that minimum possible maximum sum.',
      cases: [
        tc('Classic 5-element split into 3', '5 3\n2 4 7 3 5', '8'),
        tc('Single partition (k = 1)', '4 1\n10 20 30 40', '100'),
        tc('One element per partition (k = n)', '4 4\n5 12 3 9', '12'),
        tc('Dominated by a single large element', '5 3\n1 1 100 1 1', '100'),
        tc('Equal elements uneven split', '5 2\n6 6 6 6 6', '18'),
        tc('64-bit sums with 10^9 values', '5 2\n1000000000 1000000000 1000000000 1000000000 1000000000', '3000000000'),
        tc('Single element (n = 1, k = 1)', '1 1\n42', '42')
      ],
      hints: [
        'For any candidate cap X ≥ max(a), greedily pack elements left-to-right into the current subarray and start a new subarray only when adding a[i] would exceed X.',
        'Because all elements are positive, a valid split into ≤ k subarrays with cap X can always be refined into exactly k non-empty subarrays without increasing the maximum sum.',
        'Binary search for the smallest X in [max(a), sum(a)] where the greedy partition uses at most k subarrays. Use 64-bit integers since sum(a) can reach 10¹⁴.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '02-max-min-dist',
      afterNote: 'binary_search_templates.md',
      title: 'Drill 6: Maximize Minimum Distance Between K Points',
      difficulty: 'Core',
      task: 'Read n and k (2 ≤ k ≤ n ≤ 100,000), followed by n integer coordinates x₁..xₙ (0 ≤ xᵢ ≤ 10¹², unsorted, duplicates allowed). Select k of the n positions so that the minimum distance between any two selected positions is as large as possible, and print that maximum possible minimum distance.',
      cases: [
        tc('Classic Aggressive Cows example', '5 3\n1 2 8 4 9', '3'),
        tc('Place at extreme ends (k = 2)', '4 2\n10 1 100 50', '99'),
        tc('Place all points (k = n)', '4 4\n2 10 5 20', '3'),
        tc('Duplicate coordinates force distance 0', '4 4\n7 7 10 20', '0'),
        tc('All coordinates identical', '3 2\n5 5 5', '0'),
        tc('64-bit coordinates up to 10^12', '4 3\n0 1000000000000 400000000000 900000000000', '400000000000'),
        tc('Evenly spaced points', '6 3\n0 10 20 30 40 50', '20')
      ],
      hints: [
        'Sort the coordinates x ascending first. For a fixed candidate minimum distance D, check feasibility greedily: always place the first point at x[0], and place each subsequent point at the earliest x[i] with x[i] - last >= D.',
        'Feasibility is monotonic: if D is achievable, every smaller distance is also achievable. Binary search for the largest feasible D in [0, x[n - 1] - x[0]].',
        'Use the upper-mid formula mid = lo + (hi - lo + 1) / 2 (with 64-bit long long in C++) so the loop never stalls when hi == lo + 1.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\nx = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> x(n);
    for (int i = 0; i < n; i++) cin >> x[i];
}
`
    },
    {
      id: '02-ternary-peak',
      afterNote: 'ternary_search.md',
      title: 'Drill 3: Unimodal Peak Index',
      difficulty: 'Core',
      task: 'Read n (3 ≤ n ≤ 200,000), then a strictly unimodal array a₀..aₙ₋₁ (strictly increasing up to a unique peak, then strictly decreasing). Print the 0-based index of the peak in O(log n) time.',
      cases: [
        tc('Peak in the middle', '5\n1 3 7 5 2', '2'),
        tc('Peak near left', '4\n1 9 6 2', '1'),
        tc('Peak near right', '4\n-5 -2 4 1', '2'),
        tc('Minimum length 3', '3\n0 10 0', '1'),
        tc('Negative unimodal values', '5\n-100 -50 -10 -20 -80', '2'),
        tc('Longer mountain', '7\n2 4 8 15 23 19 3', '4')
      ],
      hints: [
        'Compare a[m1] and a[m2] with m1 = lo + (hi - lo) // 3 and m2 = hi - (hi - lo) // 3 (or compare a[mid] vs a[mid + 1]).',
        'When a[m1] < a[m2], the peak cannot be in [lo, m1], so set lo = m1 + 1.',
        'Shrink until hi - lo <= 2, then take the argmax of the remaining 2–3 indices.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    }
  ],

  '03_Two_Pointers_and_Sliding_Window': [
    {
      id: '03-two-sum-sorted',
      afterNote: 'two_pointers_templates.md',
      title: 'Drill 1: Two-Sum on a Sorted Array',
      difficulty: 'Warmup',
      task: 'Read n and target (2 ≤ n ≤ 200,000), then n sorted integers a₁..aₙ. Find if two distinct indices i < j satisfy aᵢ + aⱼ = target. Print "i j" (1-based; smallest i, then smallest j if multiple pairs exist) or "-1" if no pair exists.',
      cases: [
        tc('Standard pair found', '5 9\n1 2 4 7 11', '2 4'),
        tc('No pair exists', '4 10\n1 2 3 5', '-1'),
        tc('Duplicate values forming target', '4 8\n2 4 4 9', '2 3'),
        tc('Negative & positive cancellation', '5 0\n-7 -3 1 3 8', '2 4'),
        tc('Ends of array', '3 10\n1 5 9', '1 3'),
        tc('Two elements only', '2 5\n2 3', '1 2')
      ],
      hints: [
        'Place L = 0 and R = n - 1.',
        'If a[L] + a[R] < target, increment L; if > target, decrement R.',
        'When a[L] + a[R] == target, step R left while R - 1 > L and a[R - 1] == a[R] (for duplicate values), then print L + 1 and R + 1.'
      ],
      pythonStarter: pyBase + 'n, target = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '03-fixed-window',
      afterNote: 'sliding_window_templates.md',
      title: 'Drill 2: Best Fixed-Length Window',
      difficulty: 'Core',
      labIndex: 3,
      task: 'Read n and k (1 ≤ k ≤ n ≤ 200,000), then n signed integers. Print the maximum sum of any contiguous window of length exactly k in O(n) time.',
      cases: [
        tc('Standard mixed array', '5 3\n2 -1 4 3 -2', '6'),
        tc('All negative values', '3 2\n-5 -2 -1', '-3'),
        tc('Window equals full array', '2 2\n7 -4', '3'),
        tc('Window of size 1', '5 1\n-5 8 3 8 -5', '8'),
        tc('Best window at the end', '4 3\n-2 -3 -4 1', '-6'),
        tc('64-bit sums', '4 2\n1000000000 1000000000 -5 1000000000', '2000000000')
      ],
      hints: [
        'Compute the sum of the first k elements.',
        'For i from k to n - 1, add a[i] and subtract a[i - k].',
        'Track the maximum window sum across all positions.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '03-var-window',
      afterNote: 'sliding_window_templates.md',
      title: 'Capstone: Longest Subarray Within Budget',
      difficulty: 'Core',
      task: 'Read n and budget T (1 ≤ n ≤ 200,000, 0 ≤ T ≤ 10¹²), then n non-negative integers aᵢ. Print the length of the longest contiguous subarray whose sum is ≤ T.',
      cases: [
        tc('Standard books example', '4 5\n3 1 2 1', '3'),
        tc('Every element exceeds budget', '3 2\n5 6 7', '0'),
        tc('Entire array fits', '4 20\n4 3 5 2', '4'),
        tc('Zero budget with zeros in array', '5 0\n1 0 0 2 0', '2'),
        tc('Single element fits', '3 4\n5 4 5', '1'),
        tc('Best window at the very end', '6 6\n5 5 2 2 1 1', '4')
      ],
      hints: [
        'Because all elements are non-negative, expanding R increases the sum and advancing L decreases it.',
        'For each R, add a[R], then while cur > T subtract a[L] and increment L.',
        'Update ans = max(ans, R - L + 1).'
      ],
      pythonStarter: pyBase + 'n, T = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long T;
    cin >> n >> T;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '03-exact-k-distinct',
      afterNote: 'sliding_window_templates.md',
      title: 'Drill 3: Subarrays with Exactly K Distinct Values',
      difficulty: 'Challenge',
      task: 'Read n and k (1 ≤ k ≤ n ≤ 100,000), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹). Print the total number of contiguous subarrays that contain exactly k distinct values.',
      cases: [
        tc('Classic k = 2 example', '5 2\n1 2 1 2 3', '7'),
        tc('Duplicate runs with k = 1', '5 1\n3 3 2 3 3', '7'),
        tc('Fewer than k distinct values', '4 3\n5 5 2 5', '0'),
        tc('All distinct values', '5 3\n10 20 30 40 50', '3'),
        tc('k equals n', '4 4\n-1000000000 0 1000000000 42', '1'),
        tc('Negative and 10^9 values', '6 2\n-1000000000 1000000000 -1000000000 1000000000 0 0', '8'),
        tc('Single element array', '1 1\n7', '1')
      ],
      hints: [
        'Use the classic sliding-window reduction: exactly(k) = atMost(k) - atMost(k - 1).',
        'To compute atMost(m), expand right pointer r, maintain a frequency map/array and current distinct count, shrink left pointer l while distinct > m, and add (r - l + 1) to the total.',
        'Coordinate-compress values (or use a hash map) and store the total in a 64-bit integer, since answers can reach n(n + 1) / 2 ≈ 5 × 10⁹.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '03-sliding-window-max',
      afterNote: 'sliding_window_templates.md',
      title: 'Drill 4: Sliding Window Maximum',
      difficulty: 'Core',
      task: 'Read n and k (1 ≤ k ≤ n ≤ 100,000), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹). For every contiguous window of length k from left to right, find its maximum element and print all n − k + 1 maxima separated by single spaces.',
      cases: [
        tc('Standard sliding window', '8 3\n1 3 -1 -3 5 3 6 7', '3 3 5 5 6 7'),
        tc('Window size k = 1', '4 1\n5 -2 9 0', '5 -2 9 0'),
        tc('Full-array window k = n', '5 5\n-10 -3 -7 -2 -9', '-2'),
        tc('Strictly decreasing array', '5 3\n9 7 5 3 1', '9 7 5'),
        tc('Strictly increasing array', '5 3\n1 3 5 7 9', '5 7 9'),
        tc('Duplicate maxima leaving window', '6 2\n4 4 4 1 4 4', '4 4 4 4 4'),
        tc('Extreme ±10^9 values', '4 2\n-1000000000 1000000000 -1000000000 -999999999', '1000000000 1000000000 -999999999')
      ],
      hints: [
        'Store indices (not just values) inside a deque so you can evict expired elements whose index is ≤ i - k from the front.',
        'Before pushing index i at the back, pop all back indices j with a[j] ≤ a[i] — they are both older and no larger than a[i], so they can never be a future window maximum.',
        'The deque stays strictly decreasing in value, so a[dq.front()] is the window maximum in O(1) amortized time per step (O(n) overall).'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '03-shortest-cover',
      afterNote: 'sliding_window_templates.md',
      title: 'Drill 5: Shortest Subarray Containing All Distinct Elements',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹). Let D be the total number of distinct values appearing in the array. Find and print the minimum length of a contiguous subarray aₗ..aᵣ (1 ≤ l ≤ r ≤ n) that contains all D distinct values at least once.',
      cases: [
        tc('Shorter cover appears near the end', '7\n1 2 2 3 1 4 2', '4'),
        tc('All elements identical (D = 1)', '5\n9 9 9 9 9', '1'),
        tc('All elements distinct (D = n)', '5\n10 20 30 40 50', '5'),
        tc('Single element array', '1\n-42', '1'),
        tc('Tight cover in the middle', '8\n3 1 2 1 3 2 1 1', '3'),
        tc('Negative and 10^9 values', '6\n-1000000000 0 1000000000 0 -1000000000 1000000000', '3'),
        tc('Rare value only at both ends', '6\n5 1 2 2 1 3', '6')
      ],
      hints: [
        'First compute D, the number of distinct values across the whole array (e.g., via a set or coordinate compression).',
        'Maintain a variable-size window [l, r] with a frequency map and a counter have of distinct values currently inside [l, r]. Expand r one step at a time, incrementing have whenever freq[a[r]] transitions from 0 to 1.',
        'Whenever have == D, update ans = min(ans, r - l + 1) and shrink from the left (l++) while have stays equal to D. Each pointer moves at most n times.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    }
  ],

  '04_Sorting_and_Greedy': [
    {
      id: '04-coord-compress',
      afterNote: 'sorting_and_custom_keys.md',
      title: 'Drill 1: Coordinate Compression Ranks',
      difficulty: 'Warmup',
      task: 'Read n (1 ≤ n ≤ 200,000), then n integers (possibly huge or negative). Replace each element with its 0-based rank among the sorted distinct values and print the result separated by spaces.',
      cases: [
        tc('Sparse positive values', '5\n10 1000000000 42 1000000000 5', '1 3 2 3 0'),
        tc('Negative & positive', '4\n-100 0 -100 50', '0 1 0 2'),
        tc('All equal elements', '3\n7 7 7', '0 0 0'),
        tc('Already sorted distinct', '4\n1 2 3 4', '0 1 2 3'),
        tc('Reverse sorted', '4\n9 6 3 1', '3 2 1 0'),
        tc('Single element', '1\n-999999999', '0')
      ],
      hints: [
        'Extract sorted unique values: uniq = sorted(set(a)).',
        'Map each unique value to its index: rank = {v: i for i, v in enumerate(uniq)}.',
        'In C++, use sort + unique + lower_bound.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '04-smith-schedule',
      afterNote: 'sorting_and_custom_keys.md',
      title: 'Drill 2: Minimum Weighted Completion Time (Smith’s Rule)',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n lines each containing two positive integers dᵢ and wᵢ (1 ≤ dᵢ, wᵢ ≤ 10,000) — the processing duration and importance weight of job i. All n jobs must be executed sequentially on one machine starting at time 0 without idle gaps. If job i finishes at completion time Cᵢ (the sum of durations of all jobs processed up to and including job i), print the minimum possible total weighted completion time ∑ wᵢ · Cᵢ.',
      cases: [
        tc('Classic 3-job reorder', '3\n3 1\n1 2\n2 2', '14'),
        tc('Equal duration-to-weight ratios', '3\n2 1\n4 2\n6 3', '50'),
        tc('Beats naive duration and weight sorts', '2\n10 100\n2 5', '1060'),
        tc('Single job', '1\n7 9', '63'),
        tc('Reverse optimal order', '4\n10 1\n5 2\n3 4\n1 8', '61'),
        tc('64-bit weighted completion sum', '10\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000\n10000 10000', '5500000000')
      ],
      hints: [
        'Apply the exchange argument to two adjacent jobs i and j: putting i before j saves cost iff dᵢ / wᵢ < dⱼ / wⱼ.',
        'Avoid floating-point division precision bugs by sorting with the exact integer cross-multiplication comparator dᵢ · wⱼ < dⱼ · wᵢ.',
        'Accumulate both running completion time C and total weighted sum ∑ wᵢ · Cᵢ in 64-bit integers (long long in C++).'
      ],
      pythonStarter: pyBase + 'from functools import cmp_to_key\nn = int(input())\njobs = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> jobs(n);
    for (int i = 0; i < n; i++) cin >> jobs[i].first >> jobs[i].second;
}
`
    },
    {
      id: '04-events',
      afterNote: 'greedy_templates.md',
      title: 'Capstone: Attend the Most Events',
      difficulty: 'Core',
      labIndex: 4,
      task: 'Read n (1 ≤ n ≤ 200,000), then n lines with start and end times (start < end). Print the maximum number of non-overlapping events one person can attend. An event may start when the previous one ends.',
      cases: [
        tc('Standard greedy choice', '4\n1 5\n2 3\n3 4\n4 6', '3'),
        tc('All share same finish', '3\n1 5\n2 5\n3 5', '1'),
        tc('Unsorted touching intervals', '3\n4 6\n1 2\n2 4', '3'),
        tc('Long span wrapping three short ones', '4\n0 7\n1 2\n2 3\n3 4', '3'),
        tc('Negative timestamps', '3\n-5 -2\n-3 0\n0 1', '2'),
        tc('Single event', '1\n10 20', '1')
      ],
      hints: [
        'Sort intervals by end time ascending.',
        'Track last_end = -infinity; whenever start >= last_end, attend the event and set last_end = end.',
        'By the exchange argument, finishing earlier never reduces future options.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nevents = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> events(n);
    for (auto& [s, e] : events) cin >> s >> e;
}
`
    },
    {
      id: '04-regret-greedy',
      afterNote: 'greedy_templates.md',
      title: 'Drill 3: Maximum Items with Non-Negative Prefix Sum (Regret Greedy)',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹). Starting from running sum 0, scan the items from left to right. At each item you may either take it (adding aᵢ to your running sum) or skip it, subject to the rule that your running sum must stay ≥ 0 at every point. Print the maximum number of items you can take.',
      cases: [
        tc('Classic regret swap', '6\n4 -4 1 -3 1 -3', '5'),
        tc('All negative values', '4\n-1 -2 -3 -4', '0'),
        tc('All non-negative with zeros', '5\n0 0 3 0 2', '5'),
        tc('Swap heavy negative for two lighter ones', '5\n-5 5 -4 -2 -2', '3'),
        tc('64-bit prefix sum balance', '4\n1000000000 1000000000 -1000000000 -1000000000', '4'),
        tc('Single zero item', '1\n0', '1'),
        tc('Multi-swap regret chain', '7\n10 -9 -8 5 -3 -3 -3', '5')
      ],
      hints: [
        'Process items left to right, greedily taking every item: add aᵢ to your running sum and push aᵢ onto a min-heap of taken items.',
        'Whenever the running sum drops below 0, regret your worst past choice by popping the smallest (most negative) element from the min-heap and subtracting it from the running sum.',
        'At the end, the size of the min-heap is the exact maximum number of items you can take. Track the running sum in a 64-bit integer.'
      ],
      pythonStarter: pyBase + 'import heapq\nn = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '04-min-rooms',
      afterNote: 'greedy_templates.md',
      title: 'Drill 4: Minimum Concurrent Meeting Rooms',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n lines each containing two integers lᵢ and rᵢ (−10⁹ ≤ lᵢ < rᵢ ≤ 10⁹), representing a meeting that occupies the half-open time interval [lᵢ, rᵢ). If one meeting ends at time t and another starts at time t, they can share the same room. Print the minimum number of meeting rooms needed so that no two meetings in the same room overlap.',
      cases: [
        tc('Overlapping and back-to-back meetings', '4\n1 5\n2 6\n5 8\n7 9', '2'),
        tc('Touching chain needs one room', '4\n1 3\n3 5\n5 7\n7 9', '1'),
        tc('All nested meetings concurrent', '4\n1 10\n2 9\n3 8\n4 7', '4'),
        tc('Duplicate identical meetings', '3\n5 10\n5 10\n5 10', '3'),
        tc('Boundary tie-breaking burst at t = 5', '5\n0 5\n0 5\n5 10\n5 10\n5 10', '3'),
        tc('Negative and ±10^9 timestamps', '3\n-1000000000 0\n0 1000000000\n-500000000 500000000', '2'),
        tc('Single meeting', '1\n-7 7', '1')
      ],
      hints: [
        'By Dilworth’s theorem on interval graphs, the minimum number of rooms equals the maximum number of meetings active at the same moment.',
        'Turn each half-open interval [l, r) into two sweep-line events: (l, +1) for arriving and (r, -1) for leaving.',
        'Sort events by (time ascending, delta ascending) so departures (-1) are processed strictly before arrivals (+1) at equal timestamps, then take the maximum prefix sum.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nmeetings = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> meetings(n);
    for (int i = 0; i < n; i++) cin >> meetings[i].first >> meetings[i].second;
}
`
    }
  ],

  '05_Data_Structures': [
    {
      id: '05-dsu-groups',
      afterNote: 'dsu_disjoint_set_union.md',
      title: 'Drill 1: Track Connected Groups (DSU)',
      difficulty: 'Core',
      labIndex: 5,
      task: 'Read n and q (1 ≤ n, q ≤ 200,000), then q lines with two people u and v (1..n) to connect. Print the number of connected groups after each connection, one per line.',
      cases: [
        tc('Gradual full merge', '4 4\n1 2\n3 4\n2 3\n1 4', '3\n2\n1\n1'),
        tc('Self loops on n = 1', '1 2\n1 1\n1 1', '1\n1'),
        tc('Repeated edge', '3 2\n2 3\n3 2', '2\n2'),
        tc('Redundant & self loops', '4 5\n1 1\n2 1\n1 2\n3 4\n2 4', '4\n3\n3\n2\n1'),
        tc('Star graph', '5 4\n1 2\n1 3\n1 4\n1 5', '4\n3\n2\n1'),
        tc('No merges decrease below 2', '4 2\n1 2\n3 4', '3\n2')
      ],
      hints: [
        'Initialize parent[i] = i, size[i] = 1, components = n.',
        'Use path compression in find(x) and union by size.',
        'Only decrement components when find(u) != find(v).'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;

    while (q--) {
        int u, v;
        cin >> u >> v;
    }
}
`
    },
    {
      id: '05-bit-sum',
      afterNote: 'fenwick_tree.md',
      title: 'Drill 2: Dynamic Point Update & Range Sum (BIT)',
      difficulty: 'Core',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n integers a₁..aₙ, followed by q queries: "1 i v" adds v to aᵢ; "2 l r" prints the sum of a[l..r] (1-based). Aim for O(log n) per query.',
      cases: [
        tc('Updates and range queries', '5 4\n1 2 3 4 5\n2 1 5\n1 3 10\n2 2 4\n2 1 5', '15\n19\n25'),
        tc('Negative delta updates', '3 3\n5 5 5\n1 2 -10\n2 1 3\n2 2 2', '5\n-5'),
        tc('Single element updates', '1 3\n4\n2 1 1\n1 1 6\n2 1 1', '4\n10'),
        tc('64-bit sums', '2 2\n1000000000 1000000000\n1 1 1000000000\n2 1 2', '3000000000'),
        tc('Multiple updates before query', '4 4\n0 0 0 0\n1 1 3\n1 4 7\n2 1 4\n2 2 3', '10\n0'),
        tc('Boundary indices', '4 2\n1 2 3 4\n2 1 1\n2 4 4', '1\n4')
      ],
      hints: [
        'Use a 1-indexed Fenwick Tree (BIT): update climbs with i += i & -i, query descends with i -= i & -i.',
        'Range sum [l, r] is query(r) - query(l - 1).',
        'Initialize the BIT by adding each initial a[i] at index i.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];

    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i;
            long long v;
            cin >> i >> v;
        } else {
            int l, r;
            cin >> l >> r;
        }
    }
}
`
    },
    {
      id: '05-inversions',
      afterNote: 'fenwick_tree.md',
      title: 'Drill 11: Count Array Inversions',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹, duplicates allowed). Print the number of inversion pairs (i, j) with 1 ≤ i < j ≤ n and aᵢ > aⱼ in 64-bit integer arithmetic.',
      cases: [
        tc('Standard permutation', '5\n2 4 1 3 5', '3'),
        tc('Strictly decreasing (max inversions)', '5\n5 4 3 2 1', '10'),
        tc('Already sorted with negatives', '5\n-10 -3 0 4 9', '0'),
        tc('Duplicates (equal elements are not inversions)', '6\n3 1 3 2 3 1', '7'),
        tc('All equal values', '4\n7 7 7 7', '0'),
        tc('Extreme ±10^9 values with duplicates', '4\n1000000000 -1000000000 0 -1000000000', '4'),
        tc('Single element', '1\n-1000000000', '0')
      ],
      hints: [
        'Coordinate-compress the array values into 1-based ranks 1..m so they can index a Fenwick Tree (Binary Indexed Tree) of size m.',
        'Scan left to right: after processing i previous elements, query(rank[i]) counts how many previous elements satisfy a[k] ≤ a[i], so i - query(rank[i]) is the number of earlier elements strictly greater than a[i].',
        'Add that count to a 64-bit accumulator (up to n(n - 1)/2 ≈ 5 × 10⁹), then update the Fenwick Tree at rank[i] by +1.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '05-segtree',
      afterNote: 'segment_tree.md',
      title: 'Drill 3: Point Set & Range Minimum Count (Segment Tree)',
      difficulty: 'Core',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹), followed by q queries: "1 i x" sets aᵢ = x (1 ≤ i ≤ n, −10⁹ ≤ x ≤ 10⁹); "2 l r" prints two space-separated integers m and c, where m = min(aₗ..aᵣ) and c is the number of indices in [l, r] equal to m (1-based).',
      cases: [
        tc('Point updates and ties', '5 5\n3 4 3 5 2\n2 1 3\n2 1 5\n1 5 3\n2 1 5\n2 2 4', '3 2\n2 1\n3 3\n3 1'),
        tc('All identical values', '4 3\n7 7 7 7\n2 1 4\n1 2 7\n2 2 4', '7 4\n7 3'),
        tc('Single element array', '1 3\n-5\n2 1 1\n1 1 10\n2 1 1', '-5 1\n10 1'),
        tc('Negative values & new minimum', '5 4\n-1 -5 -5 0 -2\n2 1 5\n1 4 -5\n2 1 5\n2 3 5', '-5 2\n-5 3\n-5 2'),
        tc('Raising the unique minimum', '4 3\n1 2 2 3\n2 1 4\n1 1 5\n2 1 4', '1 1\n2 2'),
        tc('Extreme 10^9 bounds', '3 3\n1000000000 -1000000000 -1000000000\n2 1 3\n1 2 1000000000\n2 1 2', '-1000000000 2\n1000000000 2')
      ],
      hints: [
        'Store a pair (min_val, count) at every segment tree node; each leaf holds (a[i], 1).',
        'Merge two nodes (m1, c1) and (m2, c2) by picking the smaller min, or returning (m1, c1 + c2) when m1 == m2.',
        'Use an identity element of (+infinity, 0) for range queries and update in O(log n) from the leaf up to the root.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];

    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i;
            long long x;
            cin >> i >> x;
        } else {
            int l, r;
            cin >> l >> r;
        }
    }
}
`
    },
    {
      id: '05-segtree-gcd',
      afterNote: 'segment_tree.md',
      title: 'Drill 12: Point Update & Range GCD Queries (Segment Tree)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n positive 64-bit integers a₁..aₙ (1 ≤ aᵢ ≤ 10¹⁸), followed by q queries: "1 i x" sets aᵢ = x (1 ≤ i ≤ n, 1 ≤ x ≤ 10¹⁸); "2 l r" prints gcd(aₗ, aₗ₊₁, ..., aᵣ) (1 ≤ l ≤ r ≤ n, 1-based).',
      cases: [
        tc('Basic range GCDs and updates', '5 5\n12 18 24 30 6\n2 1 3\n2 2 4\n1 3 9\n2 1 3\n2 1 5', '6\n6\n3\n3'),
        tc('Coprime element drops range GCD to 1', '4 3\n10 20 30 40\n2 1 4\n1 2 7\n2 1 4', '10\n1'),
        tc('Single-element array and update', '1 3\n42\n2 1 1\n1 1 99\n2 1 1', '42\n99'),
        tc('64-bit multiples up to 10^18', '3 4\n600000000000000000 900000000000000000 1000000000000000000\n2 1 2\n2 1 3\n1 3 300000000000000000\n2 1 3', '300000000000000000\n100000000000000000\n300000000000000000'),
        tc('Replacing element restores large GCD', '4 3\n15 7 30 45\n2 1 4\n1 2 60\n2 1 4', '1\n15'),
        tc('Single-index queries across array', '4 4\n14 21 28 35\n2 1 1\n2 2 3\n1 3 42\n2 2 3', '14\n7\n21'),
        tc('Large coprime 64-bit primes', '2 3\n999999999999999989 999999999999999989\n2 1 2\n1 2 999999999999999967\n2 1 2', '999999999999999989\n1')
      ],
      hints: [
        'GCD is associative and commutative with identity element 0 (since gcd(x, 0) = x), making it a clean monoid for a segment tree.',
        'Build an iterative segment tree of size 2 · N storing 64-bit integers (long long in C++): each parent holds std::gcd(tree[2 * p], tree[2 * p + 1]) (or math.gcd in Python).',
        'A point update climbs O(log n) ancestors and a range query merges O(log n) disjoint segments; with 64-bit values, each operation runs in O(log n + log max(a)) amortized time.'
      ],
      pythonStarter: pyBase + 'import math\nn, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    for (int qi = 0; qi < q; qi++) {
        int type;
        cin >> type;
        if (type == 1) {
            int i;
            long long x;
            cin >> i >> x;
        } else {
            int l, r;
            cin >> l >> r;
        }
    }
}
`
    },
    {
      id: '05-mono-nge',
      afterNote: 'monotonic_stack_and_queue.md',
      title: 'Drill 4: Next Greater Element (Monotonic Stack)',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 200,000), then n integers a₀..aₙ₋₁ in [−10⁹, 10⁹]. For each index i, print the first value strictly greater than aᵢ to its right, or −1 if none exists. Print n space-separated answers.',
      cases: [
        tc('Standard mixed array', '5\n2 1 5 3 6', '5 5 6 6 -1'),
        tc('Strictly decreasing', '4\n9 7 4 1', '-1 -1 -1 -1'),
        tc('Strictly increasing', '4\n1 2 3 4', '2 3 4 -1'),
        tc('Duplicates require strictly greater', '4\n3 3 3 4', '4 4 4 -1'),
        tc('Single element', '1\n42', '-1'),
        tc('Negative values', '4\n-5 -2 -8 -1', '-2 -1 -1 -1')
      ],
      hints: [
        'Maintain a stack of indices whose next greater element has not been found yet (values stay decreasing).',
        'When a[i] > a[stack[-1]], pop idx and set ans[idx] = a[i].',
        'Every index is pushed once and popped at most once -> O(n).'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '05-hist-rect',
      afterNote: 'monotonic_stack_and_queue.md',
      title: 'Drill 10: Largest Rectangle in a Histogram',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n non-negative integers h₁..hₙ (0 ≤ hᵢ ≤ 10⁹) representing the heights of n consecutive histogram bars, each of width 1. Print the maximum area of an axis-aligned rectangle contained inside the histogram (use 64-bit integers).',
      cases: [
        tc('Classic histogram', '6\n2 1 5 6 2 3', '10'),
        tc('Zero-height dividers', '7\n4 4 0 3 3 3 0', '9'),
        tc('All zero heights', '4\n0 0 0 0', '0'),
        tc('Strictly increasing heights', '5\n1 2 3 4 5', '9'),
        tc('Strictly decreasing heights', '5\n5 4 3 2 1', '9'),
        tc('64-bit area with 10^9 bars', '5\n1000000000 1000000000 1000000000 1000000000 1000000000', '5000000000'),
        tc('Single tall bar', '1\n1000000000', '1000000000')
      ],
      hints: [
        'An optimal rectangle always has height equal to some bar h[k], extending left to the nearest strictly shorter bar L[k] and right to the nearest strictly shorter bar R[k].',
        'Maintain a monotonically increasing stack of bar indices and append a sentinel bar of height 0 at index n to flush remaining bars cleanly.',
        'When bar i has height ≤ h[stack.top()], pop idx: its right boundary is i, its left boundary is the new stack.top() (or -1 if empty), so its maximal width is i - left - 1. Multiply height * width in 64-bit arithmetic!'
      ],
      pythonStarter: pyBase + 'n = int(input())\nh = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> h(n);
    for (int i = 0; i < n; i++) cin >> h[i];
}
`
    },
    {
      id: '05-ordered-set',
      afterNote: 'ordered_set_python.md',
      afterNoteCpp: 'ordered_set_pbds.md',
      title: 'Drill 5: Dynamic Order Statistics (Ordered Set)',
      difficulty: 'Core',
      task: 'Maintain an initially empty set of distinct integers. Read q (1 ≤ q ≤ 50,000), followed by q operations: "1 x" inserts x (−10⁹ ≤ x ≤ 10⁹, ignored if already present); "2 x" deletes x (ignored if absent); "3 k" prints the 1-based k-th smallest element (k ≥ 1) or "INVALID" if the set has fewer than k elements; "4 x" prints the count of elements in the set strictly less than x.',
      cases: [
        tc('Insert, k-th, count less, delete', '8\n1 10\n1 20\n1 15\n3 2\n4 16\n2 15\n3 2\n4 16', '15\n2\n20\n1'),
        tc('Duplicate inserts & missing deletes', '7\n1 5\n1 5\n2 9\n3 1\n3 2\n2 5\n3 1', '5\nINVALID\nINVALID'),
        tc('Empty set queries', '3\n3 1\n4 0\n2 42', 'INVALID\n0'),
        tc('Negative and 10^9 values', '7\n1 -1000000000\n1 1000000000\n1 0\n4 0\n4 1000000000\n3 1\n3 3', '1\n2\n-1000000000\n1000000000'),
        tc('Strict less-than boundary', '6\n1 3\n1 6\n1 9\n4 3\n4 6\n4 10', '0\n1\n3'),
        tc('Re-insert deleted element', '7\n1 4\n1 8\n2 4\n3 1\n1 4\n3 1\n4 8', '8\n4\n1')
      ],
      hints: [
        'In C++20, GNU PBDS tree<long long, null_type, less<long long>, rb_tree_tag, tree_order_statistics_node_update> supports find_by_order(k - 1) and order_of_key(x) in O(log n).',
        'In Python (or without PBDS), coordinate-compress all inserted values offline and maintain presence counts in a Fenwick Tree (BIT) with binary lifting for k-th smallest.',
        'Track whether each value is currently present so duplicate inserts and deletions of absent elements are no-ops, and check k > current_size before querying k-th.'
      ],
      pythonStarter: pyBase + 'q = int(input())\nops = [tuple(map(int, input().split())) for _ in range(q)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int q;
    cin >> q;
    while (q--) {
        int type;
        long long x;
        cin >> type >> x;
    }
}
`
    },
    {
      id: '05-sparse',
      afterNote: 'sparse_table.md',
      title: 'Drill 6: Static Range Minimum Queries (Sparse Table)',
      difficulty: 'Core',
      task: 'Read n and q (1 ≤ n, q ≤ 200,000), then n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹), then q lines of 1-based ranges l r (1 ≤ l ≤ r ≤ n). Print min(aₗ, ..., aᵣ) for each query on its own line in O(1) per query using a sparse table.',
      cases: [
        tc('Standard RMQ queries', '6 3\n5 2 8 1 9 3\n1 3\n3 5\n5 6', '2\n1\n3'),
        tc('Single element array', '1 2\n-42\n1 1\n1 1', '-42\n-42'),
        tc('Power-of-two ranges', '4 3\n7 3 9 2\n1 2\n1 4\n3 4', '3\n2\n2'),
        tc('All negative values', '5 3\n-10 -20 -5 -30 -15\n1 3\n2 4\n4 5', '-20\n-30\n-30'),
        tc('All identical values', '4 2\n5 5 5 5\n1 4\n2 3', '5\n5'),
        tc('Extreme 10^9 bounds', '3 2\n1000000000 -1000000000 0\n1 2\n2 3', '-1000000000\n-1000000000')
      ],
      hints: [
        'Precompute st[j][i] = min over the 2^j elements starting at index i using st[j][i] = min(st[j-1][i], st[j-1][i + (1 << (j-1))]).',
        'Convert each 1-based query [l, r] to 0-based indices (l--, r-- to match a[0..n-1]), then let j = floor(log2(r - l + 1)).',
        'Answer with min(st[j][l], st[j][r - (1 << j) + 1]); overlapping blocks do not affect min.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& x : a) cin >> x;

    while (q--) {
        int l, r;
        cin >> l >> r;
    }
}
`
    },
    {
      id: '05-lazy',
      afterNote: 'lazy_segment_tree.md',
      title: 'Drill 7: Range Add & Range Sum (Lazy Segment Tree)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹), followed by q queries: "1 l r x" adds x (−10⁶ ≤ x ≤ 10⁶) to every element in [l, r] (1-based); "2 l r" prints the sum of a[l..r].',
      cases: [
        tc('Range add then split sums', '5 4\n1 2 3 4 5\n2 1 5\n1 2 4 10\n2 1 3\n2 4 5', '15\n26\n19'),
        tc('Negative range updates', '4 4\n5 5 5 5\n1 1 4 -5\n2 1 4\n1 2 3 -10\n2 1 4', '0\n-20'),
        tc('Single element', '1 3\n7\n2 1 1\n1 1 1 -10\n2 1 1', '7\n-3'),
        tc('Overlapping updates', '4 4\n0 0 0 0\n1 1 3 5\n1 2 4 3\n1 2 2 -2\n2 1 4', '22'),
        tc('64-bit sums', '3 3\n1000000000 1000000000 1000000000\n1 1 3 1000000\n2 1 3\n2 2 2', '3003000000\n1001000000'),
        tc('Boundary single-point ranges', '5 4\n-1 2 -3 4 -5\n1 1 1 10\n1 5 5 10\n2 1 1\n2 1 5', '9\n17')
      ],
      hints: [
        'Store both the current subtree sum and a pending lazy add tag at every segment tree node.',
        'When a node is fully covered by an update +x, add x * length to its sum and x to its lazy tag, then return.',
        'Always push the lazy tag down to both children before descending into either child during an update or query.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 1) {
            long long x;
            cin >> x;
        }
    }
}
`
    },
    {
      id: '05-persist',
      afterNote: 'persistent_segment_tree.md',
      title: 'Drill 8: Range K-th Smallest (Persistent Segment Tree)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n integers a₁..aₙ (−10⁹ ≤ aᵢ ≤ 10⁹), then q queries "l r k" (1 ≤ l ≤ r ≤ n, 1 ≤ k ≤ r − l + 1). For each query, print the k-th smallest value in the subarray a[l..r].',
      cases: [
        tc('Distinct values', '7 3\n1 5 2 6 3 7 4\n2 5 3\n4 4 1\n1 7 3', '5\n6\n3'),
        tc('Duplicate values', '5 3\n4 2 2 4 2\n1 5 3\n1 5 4\n2 4 2', '2\n4\n2'),
        tc('Negative values', '4 3\n-10 5 -100 0\n1 4 1\n1 4 4\n2 4 2', '-100\n5\n0'),
        tc('Single element', '1 1\n1000000000\n1 1 1', '1000000000'),
        tc('All identical values', '4 2\n7 7 7 7\n1 4 2\n3 4 1', '7\n7'),
        tc('Reverse sorted array', '5 3\n50 40 30 20 10\n1 3 1\n2 5 4\n1 5 5', '30\n40\n50')
      ],
      hints: [
        'Coordinate-compress the array values to 0..m-1 first.',
        'Build n + 1 versions of a frequency segment tree: version i copies only the O(log m) nodes on the root-to-leaf path from version i - 1.',
        'To answer (l, r, k), walk down roots[l - 1] and roots[r] simultaneously using left_count = count[left[r]] - count[left[l]].'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& x : a) cin >> x;

    while (q--) {
        int l, r, k;
        cin >> l >> r >> k;
    }
}
`
    },
    {
      id: '05-treap',
      afterNote: 'treap.md',
      title: 'Drill 9: Subarray Reversals (Implicit Treap)',
      difficulty: 'Challenge',
      task: 'Start with the sequence 1, 2, ..., n (1 ≤ n ≤ 100,000). Read n and q (0 ≤ q ≤ 100,000), followed by q lines "l r" (1 ≤ l ≤ r ≤ n), each reversing the contiguous block from position l to position r (1-based). Print the final sequence separated by spaces.',
      cases: [
        tc('Overlapping reversals', '5 2\n2 4\n1 3', '3 4 1 2 5'),
        tc('Two full reversals cancel', '4 2\n1 4\n1 4', '1 2 3 4'),
        tc('Length-1 no-op reversals', '4 2\n2 2\n4 4', '1 2 3 4'),
        tc('Zero queries', '3 0', '1 2 3'),
        tc('Single element', '1 2\n1 1\n1 1', '1'),
        tc('Chain of adjacent swaps', '5 4\n1 2\n2 3\n3 4\n4 5', '2 3 4 5 1')
      ],
      hints: [
        'Use an implicit treap keyed by subtree size, with a lazy boolean flip flag on each node.',
        'To reverse [l, r], split into [1..l-1], [l..r], [r+1..n], toggle flip on the middle root, and merge back.',
        'Push the flip flag down (swapping children and toggling their flip flags) before reading children in split, merge, and the final inorder traversal.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\nops = [tuple(map(int, input().split())) for _ in range(q)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<pair<int, int>> ops(q);
    for (auto& [l, r] : ops) cin >> l >> r;
}
`
    }
  ],

  '06_Dynamic_Programming': [
    {
      id: '06-knapsack',
      afterNote: '01_knapsack_and_subsets.md',
      title: 'Drill 1: 0/1 Knapsack Maximum Value',
      difficulty: 'Core',
      task: 'Read n items and capacity W (1 ≤ n ≤ 100, 1 ≤ W ≤ 10,000), followed by n lines with weight wᵢ and value vᵢ. Each item can be chosen at most once. Print the maximum total value fitting in capacity W.',
      cases: [
        tc('Classic 3 items', '3 8\n3 30\n4 50\n5 60', '90'),
        tc('No item fits', '2 3\n4 10\n5 20', '0'),
        tc('All items fit', '3 10\n2 5\n3 7\n4 8', '20'),
        tc('Exact capacity trade-off', '4 7\n1 1\n3 4\n4 5\n5 7', '9'),
        tc('Single item fits', '1 5\n5 42', '42'),
        tc('Duplicate weights', '3 4\n2 10\n2 15\n2 20', '35')
      ],
      hints: [
        'Use a 1D array dp[0..W] initialized to 0.',
        'For each item (w, v), iterate cap from W DOWN to w so each item is used at most once.',
        'Transition: dp[cap] = max(dp[cap], dp[cap - w] + v).'
      ],
      pythonStarter: pyBase + 'n, W = map(int, input().split())\nitems = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, W;
    cin >> n >> W;
    vector<pair<int, int>> items(n);
    for (auto& [w, v] : items) cin >> w >> v;
}
`
    },
    {
      id: '06-coin-ways',
      afterNote: '01_knapsack_and_subsets.md',
      title: 'Drill 10: Unbounded Coin Combinations',
      difficulty: 'Core',
      task: 'Read n and x (1 ≤ n ≤ 100, 0 ≤ x ≤ 50,000), followed by n distinct positive coin values c₁..cₙ (1 ≤ cᵢ ≤ 50,000). With an unlimited supply of each coin, print the number of order-independent combinations (multisets) of coins that sum to x, modulo 1,000,000,007. (For example, 2 + 3 and 3 + 2 count as one combination; for x = 0, the answer is 1.)',
      cases: [
        tc('Classic 3 coins summing to 9', '3 9\n2 3 5', '3'),
        tc('Unordered vs ordered check', '2 5\n1 2', '3'),
        tc('Impossible odd target from even coins', '3 7\n2 4 6', '0'),
        tc('Zero target sum (empty multiset)', '3 0\n5 10 25', '1'),
        tc('All coins exceed target', '3 4\n5 10 20', '0'),
        tc('Unsorted denominations', '4 10\n10 5 2 1', '11'),
        tc('Four denominations to 20', '4 20\n1 2 5 10', '40')
      ],
      hints: [
        'Let dp[s] be the number of unordered ways to make sum s, initialized with dp[0] = 1 and dp[1..x] = 0.',
        'Loop over coins in the OUTER loop and sums s from c up to x in the INNER loop (forward): dp[s] = (dp[s] + dp[s - c]) % MOD.',
        'Putting coins on the outside prevents counting permutations like 2 + 3 and 3 + 2 separately, while going forward lets each coin be reused arbitrarily many times.'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nn, x = map(int, input().split())\ncoins = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, x;
    cin >> n >> x;
    vector<int> coins(n);
    for (int i = 0; i < n; i++) cin >> coins[i];
}
`
    },
    {
      id: '06-knapsack-large-w',
      afterNote: '01_knapsack_and_subsets.md',
      title: 'Drill 13: 0/1 Knapsack with Huge Capacity (Value-Indexed DP)',
      difficulty: 'Challenge',
      task: 'Read n and W (1 ≤ n ≤ 100, 1 ≤ W ≤ 10⁹), followed by n lines each containing two integers wᵢ and vᵢ (1 ≤ wᵢ ≤ 10⁹, 1 ≤ vᵢ ≤ 1,000) — the weight and value of item i. Select a subset of items with total weight at most W to maximize total value, and print that maximum value.',
      cases: [
        tc('Classic AtCoder Knapsack 2 example', '3 8\n3 30\n4 50\n5 60', '90'),
        tc('Huge capacity W = 10^9', '3 1000000000\n600000000 500\n500000000 400\n400000000 350', '850'),
        tc('Every item exceeds capacity W', '3 10\n11 100\n50 200\n1000000000 1000', '0'),
        tc('All items fit within W', '4 1000000000\n200000000 100\n200000000 200\n200000000 300\n200000000 400', '1000'),
        tc('Greedy value-to-weight ratio trap', '3 100\n60 65\n50 50\n50 50', '100'),
        tc('Single item exact capacity fit', '1 1000000000\n1000000000 777', '777'),
        tc('Tight subset combination', '5 15\n12 4\n2 2\n1 2\n1 1\n4 10', '15')
      ],
      hints: [
        'Indexing DP by weight dp[w] is impossible when W ≤ 10⁹, but the total value V = ∑ vᵢ is at most 100 × 1,000 = 100,000.',
        'Invert the state: let dp[val] = minimum total weight needed to achieve total value exactly val, initialized to INF (> W) with dp[0] = 0.',
        'For each item (w, v), iterate val backwards from V down to v and set dp[val] = min(dp[val], dp[val - v] + w) using 64-bit weights. The answer is the largest val with dp[val] ≤ W.'
      ],
      pythonStarter: pyBase + 'n, W = map(int, input().split())\nitems = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long W;
    cin >> n >> W;
    vector<long long> w(n);
    vector<int> v(n);
    for (int i = 0; i < n; i++) cin >> w[i] >> v[i];
}
`
    },
    {
      id: '06-grid-paths',
      afterNote: 'grid_and_paths_dp.md',
      title: 'Drill 2: Count Open Grid Paths',
      difficulty: 'Core',
      labIndex: 6,
      task: 'Read h and w (1 ≤ h, w ≤ 100), then h rows of "." (open) and "#" (wall). Count paths from top-left to bottom-right moving only right or down, modulo 1,000,000,007.',
      cases: [
        tc('Center wall', '3 3\n...\n.#.\n...', '2'),
        tc('Single open cell', '1 1\n.', '1'),
        tc('Blocked start', '1 2\n#.', '0'),
        tc('Blocked finish', '2 2\n..\n.#', '0'),
        tc('Wall barrier splits grid', '3 3\n.#.\n###\n.#.', '0'),
        tc('Open 3x4 grid', '3 4\n....\n....\n....', '10')
      ],
      hints: [
        'If grid[0][0] == "#", answer is 0 immediately.',
        'For each open cell (r, c), dp[r][c] = (dp[r-1][c] + dp[r][c-1]) % MOD.',
        'Set dp[r][c] = 0 whenever grid[r][c] == "#".'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nh, w = map(int, input().split())\ngrid = [input().strip() for _ in range(h)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int h, w;
    cin >> h >> w;
    vector<string> grid(h);
    for (string &row : grid) cin >> row;
}
`
    },
    {
      id: '06-lis',
      afterNote: 'lis_and_lcs.md',
      title: 'Drill 3: Longest Strictly Increasing Subsequence (O(n log n))',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 200,000), then n integers. Print the length of the longest strictly increasing subsequence.',
      cases: [
        tc('Classic LIS', '8\n10 9 2 5 3 7 101 18', '4'),
        tc('Strictly decreasing', '5\n5 4 3 2 1', '1'),
        tc('All equal (strictly increasing!)', '4\n7 7 7 7', '1'),
        tc('Already increasing', '5\n1 2 3 4 5', '5'),
        tc('Negative & positive', '6\n-5 -2 -3 0 4 2', '4'),
        tc('Single element', '1\n99', '1')
      ],
      hints: [
        'Maintain tails where tails[k] is the smallest ending value of an increasing subsequence of length k + 1.',
        'For each x, find idx = bisect_left(tails, x) (lower_bound in C++).',
        'If idx == len(tails), append x; else set tails[idx] = x.'
      ],
      pythonStarter: pyBase + 'from bisect import bisect_left\nn = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '06-edit-distance',
      afterNote: 'lis_and_lcs.md',
      title: 'Drill 11: Minimum Edit Distance (Levenshtein)',
      difficulty: 'Core',
      task: 'Read two non-empty lowercase English strings s and t on separate lines (1 ≤ |s|, |t| ≤ 1,000). In one operation (cost 1), you can insert a character, delete a character, or replace a character in s. Print the minimum number of operations required to transform s into t.',
      cases: [
        tc('Classic love -> movie', 'love\nmovie', '2'),
        tc('Textbook kitten -> sitting', 'kitten\nsitting', '3'),
        tc('Identical strings', 'algorithm\nalgorithm', '0'),
        tc('Disjoint strings of different lengths', 'abc\ndefgh', '5'),
        tc('Pure insertions', 'cat\ncaterpillar', '8'),
        tc('Pure deletions', 'abracadabra\nabra', '7'),
        tc('Single character substitution', 'a\nz', '1')
      ],
      hints: [
        'Let dp[i][j] be the minimum edit distance between prefix s[0..i-1] and prefix t[0..j-1], with base cases dp[i][0] = i and dp[0][j] = j.',
        'For i, j ≥ 1: dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (s[i - 1] != t[j - 1])).',
        'You only need the previous and current rows (O(|t|) memory) to keep the O(|s| · |t|) DP cache-friendly and fast.'
      ],
      pythonStarter: pyBase + 's = input().strip()\nt = input().strip()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s, t;
    cin >> s >> t;
}
`
    },
    {
      id: '06-interval-dp',
      afterNote: 'interval_and_range_dp.md',
      title: 'Drill 4: Minimum Cost Stone Merging (Interval DP)',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 200), then n positive integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁶) representing a row of stone piles. Repeatedly merge two adjacent piles of sizes x and y into one pile of size x + y at cost x + y until a single pile remains. Print the minimum total merging cost (0 if n = 1).',
      cases: [
        tc('Classic 4 piles', '4\n1 2 3 4', '19'),
        tc('Single pile costs zero', '1\n100', '0'),
        tc('Two piles', '2\n7 9', '16'),
        tc('Equal piles', '4\n5 5 5 5', '40'),
        tc('Greedy adjacent fails', '5\n4 1 2 3 5', '33'),
        tc('Large 64-bit pile values', '3\n1000000 1000000 1000000', '5000000'),
        tc('Asymmetric big ends', '4\n10 1 1 10', '36')
      ],
      hints: [
        'Let dp[l][r] be the minimum cost to merge piles l..r into a single pile, with base case dp[i][i] = 0.',
        'Precompute prefix sums pref so the final merge of interval [l, r] always costs pref[r + 1] - pref[l], regardless of split point.',
        'Iterate interval length len from 2 to n: dp[l][r] = min_{l <= m < r}(dp[l][m] + dp[m + 1][r]) + sum(l..r).'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '06-tree-dp',
      afterNote: 'tree_dp.md',
      title: 'Drill 5: Maximum Weight Independent Set on a Tree',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), then n positive weights w₁..wₙ (1 ≤ wᵢ ≤ 10⁹), followed by n − 1 undirected tree edges u v (1 ≤ u, v ≤ n). Choose a subset of vertices such that no two chosen vertices share an edge, maximizing the sum of chosen weights. Print the maximum total weight.',
      cases: [
        tc('Star tree prefers leaves', '5\n10 4 4 4 4\n1 2\n1 3\n1 4\n1 5', '16'),
        tc('Star tree prefers center', '5\n20 4 4 4 4\n1 2\n1 3\n1 4\n1 5', '20'),
        tc('Single vertex', '1\n42', '42'),
        tc('Path skips two consecutive nodes', '4\n10 1 1 10\n1 2\n2 3\n3 4', '20'),
        tc('Branching tree', '6\n3 5 4 2 6 1\n1 2\n1 3\n2 4\n2 5\n3 6', '12'),
        tc('64-bit weights', '3\n1000000000 1 1000000000\n1 2\n2 3', '2000000000')
      ],
      hints: [
        'Root the tree at vertex 1 and maintain two states per node: dp[u][1] (u is taken) and dp[u][0] (u is skipped).',
        'For each child v of u: dp[u][1] += dp[v][0] and dp[u][0] += max(dp[v][0], dp[v][1]), starting from dp[u][1] = w[u], dp[u][0] = 0.',
        'Compute a BFS/DFS visit order from 1 and process nodes in reverse order so long chains of 100,000 vertices never overflow recursion depth.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nw = [0] + list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; i++) cin >> w[i];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
}
`
    },
    {
      id: '06-reroot-dist',
      afterNote: 'tree_dp.md',
      title: 'Drill 12: Tree Distance Sums (Rerooting DP)',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n − 1 lines each containing two integers u and v (1 ≤ u, v ≤ n) describing an unweighted undirected tree. For each vertex r, let D(r) be the sum of edge distances from r to all n vertices in the tree. Print two 64-bit integers separated by a space: min D(r) and max D(r) over all 1 ≤ r ≤ n.',
      cases: [
        tc('5-node asymmetric tree', '5\n1 2\n1 3\n3 4\n3 5', '5 9'),
        tc('Star graph on 5 nodes', '5\n1 2\n1 3\n1 4\n1 5', '4 7'),
        tc('Path graph on 4 nodes', '4\n1 2\n2 3\n3 4', '4 6'),
        tc('Single vertex tree', '1', '0 0'),
        tc('Two vertices', '2\n1 2', '1 1'),
        tc('Broom tree (7 nodes)', '7\n1 2\n2 3\n3 4\n4 5\n5 6\n5 7', '11 20'),
        tc('Balanced binary tree (7 nodes)', '7\n1 2\n1 3\n2 4\n2 5\n3 6\n3 7', '10 16')
      ],
      hints: [
        'Root the tree at vertex 1 and compute BFS/DFS order, parent[u], depth[u], and subtree sizes sub[u] in a bottom-up pass; then D(1) = sum of depth[u] over all u.',
        'When moving the root from parent p to child u, the sub[u] vertices inside u’s subtree get 1 step closer while the remaining (n - sub[u]) vertices get 1 step farther: D(u) = D(p) + n - 2 * sub[u].',
        'Run the top-down rerooting pass iteratively (avoiding deep recursion on a 100,000-node path!) and use 64-bit integers since max D(r) can reach n(n - 1)/2 ≈ 5 × 10⁹.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nadj = [[] for _ in range(n + 1)]\nfor _ in range(n - 1):\n    u, v = map(int, input().split())\n    adj[u].append(v)\n    adj[v].append(u)\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
}
`
    },
    {
      id: '06-bitmask-dp',
      afterNote: 'bitmask_dp.md',
      title: 'Drill 6: Minimum Cost Assignment (Bitmask DP)',
      difficulty: 'Challenge',
      task: 'Read n (1 ≤ n ≤ 16), followed by an n × n matrix of non-negative integers c[i][j] (0 ≤ c[i][j] ≤ 10⁹), where c[i][j] is the cost of assigning worker i to job j. Assign each worker to a distinct job so that the total cost is minimized, and print that minimum cost.',
      cases: [
        tc('3x3 classic assignment', '3\n9 2 7\n6 4 3\n5 8 1', '9'),
        tc('Single worker', '1\n42', '42'),
        tc('Greedy row minimum fails', '2\n1 2\n1 100', '3'),
        tc('All zero costs', '3\n0 0 0\n0 0 0\n0 0 0', '0'),
        tc('64-bit total cost', '3\n1000000000 1000000000 1000000000\n1000000000 1000000000 1000000000\n1000000000 1000000000 1000000000', '3000000000'),
        tc('4x4 shifted diagonal', '4\n10 1 10 10\n10 10 1 10\n10 10 10 1\n1 10 10 10', '4')
      ],
      hints: [
        'Let dp[mask] be the minimum cost to assign the first popcount(mask) workers to the subset of jobs represented by mask.',
        'Initialize dp[0] = 0 and all other states to +infinity; for each mask, let worker = popcount(mask) and try every unset bit j.',
        'Transition: dp[mask | (1 << j)] = min(dp[mask | (1 << j)], dp[mask] + c[worker][j]), running in O(n · 2ⁿ).'
      ],
      pythonStarter: pyBase + 'n = int(input())\ncost = [list(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<long long>> cost(n, vector<long long>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) cin >> cost[i][j];
    }
}
`
    },
    {
      id: '06-sos-dp',
      afterNote: 'bitmask_dp.md',
      title: 'Drill 14: Sum Over Subsets (SOS DP)',
      difficulty: 'Challenge',
      task: 'Read B and Q (1 ≤ B ≤ 18, 1 ≤ Q ≤ 50,000), followed by 2^B integers a₀, a₁, ..., a_{2^B − 1} (−10⁹ ≤ aₘ ≤ 10⁹), followed by Q lines each containing a mask qᵢ (0 ≤ qᵢ < 2^B). Define F[m] = ∑_{s ⊆ m} aₛ (sum over all masks s with (s & m) = s). For each query qᵢ, print F[qᵢ] on its own line in 64-bit arithmetic.',
      cases: [
        tc('B = 2 all four masks', '2 4\n1 2 3 4\n0\n1\n2\n3', '1\n3\n4\n10'),
        tc('B = 3 mixed subset queries', '3 5\n5 -2 4 1 10 -3 2 7\n0\n3\n5\n6\n7', '5\n8\n10\n21\n24'),
        tc('B = 1 smallest bit width', '1 2\n100 -40\n0\n1', '100\n60'),
        tc('Negative values and cancellations', '2 3\n10 -10 -10 10\n1\n2\n3', '0\n0\n0'),
        tc('64-bit sums with ±10^9 entries', '3 2\n1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000\n7\n5', '8000000000\n4000000000'),
        tc('Sparse non-zero masks', '3 4\n0 0 0 0 9 0 0 0\n3\n4\n5\n7', '0\n9\n9\n9')
      ],
      hints: [
        'Iterating over all submasks of every mask takes O(3^B), which is ~3.9 × 10⁸ for B = 18 — too slow. SOS DP computes all F[m] in O(B · 2^B) time.',
        'Start with F[m] = a[m] for all 0 ≤ m < 2^B. Process bit positions b = 0, 1, ..., B − 1 one by one so that after stage b, F[m] sums all submasks differing from m only in bits 0..b.',
        'In stage b, for every mask m with bit b set (m & (1 << b)), do F[m] += F[m ^ (1 << b)] using 64-bit integers. Then answer each query qᵢ in O(1) as F[qᵢ].'
      ],
      pythonStarter: pyBase + 'B, Q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int B, Q;
    cin >> B >> Q;
    int sz = 1 << B;
    vector<long long> f(sz);
    for (int i = 0; i < sz; i++) cin >> f[i];
    for (int i = 0; i < Q; i++) {
        int q;
        cin >> q;
    }
}
`
    },
    {
      id: '06-digit',
      afterNote: 'digit_dp.md',
      title: 'Drill 7: Numbers With Divisible Digit Sum (Digit DP)',
      difficulty: 'Challenge',
      task: 'Read three integers L, R, and k (0 ≤ L ≤ R ≤ 10¹⁸, 1 ≤ k ≤ 100). Print how many integers x with L ≤ x ≤ R have a decimal digit sum divisible by k.',
      cases: [
        tc('Standard range 1..100', '1 100 5', '19'),
        tc('Includes zero', '0 10 3', '4'),
        tc('Single matching value', '123 123 6', '1'),
        tc('Single non-matching value', '123 123 5', '0'),
        tc('k = 1 over 10^18 range', '0 1000000000000000000 1', '1000000000000000001'),
        tc('Only zero', '0 0 97', '1')
      ],
      hints: [
        'Write F(X) = count of valid integers in [0, X], and answer F(R) - F(L - 1) (with F(-1) = 0).',
        'Process the decimal digits of X from most significant to least, tracking the current digit sum modulo k and whether the prefix is still tight to X.',
        'Use 64-bit integers in C++; the answer can be up to 10¹⁸ + 1.'
      ],
      pythonStarter: pyBase + 'L, R, k = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long L, R;
    int k;
    cin >> L >> R >> k;
}
`
    },
    {
      id: '06-matpow',
      afterNote: 'matrix_exponentiation.md',
      title: 'Drill 8: Linear Recurrence N-th Term (Matrix Exponentiation)',
      difficulty: 'Challenge',
      task: 'Read k and n (1 ≤ k ≤ 20, 0 ≤ n ≤ 10¹⁸), then k coefficients c₁..cₖ, then k initial terms f(0)..f(k-1) (all in [0, 10⁹ + 6]). For m ≥ k, f(m) = (c₁f(m-1) + c₂f(m-2) + ... + cₖf(m-k)) mod 1,000,000,007. Print f(n) mod 1,000,000,007.',
      cases: [
        tc('Fibonacci f(10)', '2 10\n1 1\n0 1', '55'),
        tc('Base case n < k', '3 1\n1 1 1\n7 42 99', '42'),
        tc('Order-1 geometric recurrence', '1 10\n2\n3', '3072'),
        tc('Tribonacci f(6)', '3 6\n1 1 1\n0 1 1', '13'),
        tc('n = 0 initial term', '2 0\n5 7\n123 456', '123'),
        tc('Zero coefficients at 10^18', '2 1000000000000000000\n0 0\n5 9', '0')
      ],
      hints: [
        'Handle n < k immediately by printing f[n] % MOD.',
        'Build the k × k companion matrix whose first row is [c₁, ..., cₖ] and whose subdiagonal entries M[i][i - 1] = 1 shift previous terms down.',
        'Raise the matrix to the power (n - k + 1) by binary exponentiation and dot its first row with [f(k-1), ..., f(0)].'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nk, n = map(int, input().split())\nc = list(map(int, input().split()))\nf = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int k;
    long long n;
    cin >> k >> n;
    vector<long long> c(k), f(k);
    for (auto& x : c) cin >> x;
    for (auto& x : f) cin >> x;
}
`
    },
    {
      id: '06-dp-opt',
      afterNote: 'dp_optimizations.md',
      title: 'Drill 9: Minimum Cost Partition (Convex Hull Trick)',
      difficulty: 'Challenge',
      task: 'Read n and C (1 ≤ n ≤ 100,000, 0 ≤ C ≤ 10¹²), then n positive integers s₁..sₙ (1 ≤ sᵢ ≤ 1000). Partition the sequence into one or more contiguous groups; a group with element sum S costs S² + C. Print the minimum total cost.',
      cases: [
        tc('Standard partition trade-off', '4 5\n1 2 3 4', '49'),
        tc('Single item', '1 10\n7', '59'),
        tc('Zero fixed cost splits every item', '4 0\n2 3 4 5', '54'),
        tc('Huge fixed cost merges all items', '3 1000\n2 3 5', '1100'),
        tc('Two groups beat one and three', '3 20\n3 3 6', '112'),
        tc('Equal elements', '5 9\n2 2 2 2 2', '63')
      ],
      hints: [
        'Let p[i] be the prefix sum of the first i items. Expanding (p[i] - p[j])² + C gives dp[i] = p[i]² + C + min_{j < i}((-2 p[j]) * p[i] + (dp[j] + p[j]²)).',
        'Because sᵢ > 0, slopes -2 p[j] strictly decrease and query points p[i] strictly increase — maintain the lower convex hull in a deque in O(n).',
        'In C++, use __int128 when cross-multiplying line intersections so products never overflow 64 bits.'
      ],
      pythonStarter: pyBase + 'n, C = map(int, input().split())\ns = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long C;
    cin >> n >> C;
    vector<long long> s(n);
    for (auto& x : s) cin >> x;
}
`
    }
  ],

  '07_Graph_Algorithms': [
    {
      id: '07-bfs-shortest',
      afterNote: 'graph_traversal_bfs_dfs.md',
      title: 'Drill 1: Shortest Unweighted Route (BFS)',
      difficulty: 'Core',
      labIndex: 7,
      task: 'Read n and m (1 ≤ n ≤ 200,000, 0 ≤ m ≤ 200,000), then m undirected edges between vertices 1..n. Print the minimum number of edges from 1 to n, or −1 if unreachable.',
      cases: [
        tc('Two routes, pick shorter', '5 5\n1 2\n2 3\n3 5\n1 4\n4 5', '2'),
        tc('Disconnected target', '4 1\n1 2', '-1'),
        tc('Trivial n = 1', '1 0', '0'),
        tc('Cycle without path to n', '5 5\n1 2\n2 3\n3 1\n4 5\n1 2', '-1'),
        tc('Direct edge 1-n', '4 2\n1 4\n2 3', '1'),
        tc('Linear chain', '4 3\n1 2\n2 3\n3 4', '3')
      ],
      hints: [
        'Use a FIFO queue (collections.deque in Python, std::queue in C++).',
        'Initialize dist[1] = 0 and all others to -1; mark dist[v] = dist[u] + 1 BEFORE pushing v.',
        'Print dist[n].'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);

    while (m--) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
}
`
    },
    {
      id: '07-01-bfs',
      afterNote: 'graph_traversal_bfs_dfs.md',
      title: 'Drill 11: 0-1 BFS Shortest Path',
      difficulty: 'Challenge',
      task: 'Read n and m (1 ≤ n ≤ 100,000, 0 ≤ m ≤ 200,000), followed by m lines each containing three integers u v w (1 ≤ u, v ≤ n, w ∈ {0, 1}), representing a directed edge from u to v of weight w (parallel edges and self-loops may appear). Print the minimum total weight of a path from vertex 1 to vertex n, or -1 if vertex n is unreachable.',
      cases: [
        tc('Zero-weight detour beats direct weight-1 edge', '4 4\n1 4 1\n1 2 0\n2 3 0\n3 4 0', '0'),
        tc('Mixed 0 and 1 shortest path', '5 6\n1 2 1\n1 3 0\n3 4 1\n4 2 0\n2 5 0\n3 5 1', '1'),
        tc('Disconnected target', '4 2\n1 2 0\n3 4 0', '-1'),
        tc('Direction matters (reverse edge only)', '3 2\n1 2 0\n3 2 0', '-1'),
        tc('Parallel edges and self-loop', '2 3\n1 2 1\n1 2 0\n1 1 0', '0'),
        tc('Single vertex (n = 1, m = 0)', '1 0', '0'),
        tc('All weight-1 chain', '5 4\n1 2 1\n2 3 1\n3 4 1\n4 5 1', '4')
      ],
      hints: [
        'Use a deque instead of a priority queue: initialize dist[1] = 0, dist[2..n] = INF, and push vertex 1 into the deque.',
        'When relaxing an edge (u -> v, w) with dist[u] + w < dist[v], update dist[v] and push v to the FRONT if w == 0, or to the BACK if w == 1.',
        'Skip stale deque entries (or mark vertices processed on first pop) so every edge is examined at most once in O(n + m) time.'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, m = map(int, input().split())\nadj = [[] for _ in range(n + 1)]\nfor _ in range(m):\n    u, v, w = map(int, input().split())\n    adj[u].append((v, w))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
}
`
    },
    {
      id: '07-bipartite',
      afterNote: 'graph_traversal_bfs_dfs.md',
      title: 'Drill 12: Bipartite Check & Max Independent Side',
      difficulty: 'Core',
      task: 'Read n and m (1 ≤ n ≤ 100,000, 0 ≤ m ≤ 200,000), followed by m lines each containing two integers u and v (1 ≤ u, v ≤ n) representing an undirected graph (which may be disconnected and may contain parallel edges or self-loops). If the graph is not bipartite, print -1. Otherwise, print the maximum number of vertices that can be assigned color 0 across all connected components (i.e. ∑ max(|A_c|, |B_c|)).',
      cases: [
        tc('Disconnected bipartite (star + edge + isolated)', '7 4\n1 2\n1 3\n1 4\n5 6', '5'),
        tc('Odd cycle triangle', '3 3\n1 2\n2 3\n3 1', '-1'),
        tc('Even cycle C4', '4 4\n1 2\n2 3\n3 4\n4 1', '2'),
        tc('Odd cycle C5 in second component', '7 6\n1 2\n3 4\n4 5\n5 6\n6 7\n7 3', '-1'),
        tc('Self-loop is not bipartite', '3 2\n1 2\n3 3', '-1'),
        tc('Empty graph (all isolated vertices)', '5 0', '5'),
        tc('Parallel edges on bipartite path', '4 4\n1 2\n2 1\n2 3\n3 4', '2')
      ],
      hints: [
        'Initialize color[1..n] = -1 and loop over every vertex s from 1 to n so disconnected components and isolated vertices are all visited.',
        'Run BFS from each uncolored vertex s with color[s] = 0, coloring each unvisited neighbor with color[u] ^ 1 and counting c0 and c1 in that component.',
        'If any edge (u, v) satisfies color[u] == color[v] (including a self-loop u == v), print -1 immediately; otherwise add max(c0, c1) for each component.'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, m = map(int, input().split())\nadj = [[] for _ in range(n + 1)]\nfor _ in range(m):\n    u, v = map(int, input().split())\n    adj[u].append(v)\n    adj[v].append(u)\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
}
`
    },
    {
      id: '07-topo-sort',
      afterNote: 'topological_sort.md',
      title: 'Drill 2: Lexicographically Smallest Topological Order',
      difficulty: 'Core',
      task: 'Read n and m (1 ≤ n, m ≤ 100,000), then m directed edges u → v (1..n). Print the lexicographically smallest topological ordering separated by spaces, or "-1" if the graph contains a cycle.',
      cases: [
        tc('DAG with tie-breaking', '4 2\n4 2\n3 1', '3 1 4 2'),
        tc('Simple directed cycle', '3 3\n1 2\n2 3\n3 1', '-1'),
        tc('No edges (sorted 1..n)', '4 0', '1 2 3 4'),
        tc('Chain reversed', '3 2\n3 2\n2 1', '3 2 1'),
        tc('Diamond DAG', '4 4\n1 3\n1 2\n2 4\n3 4', '1 2 3 4'),
        tc('Self loop cycle', '2 1\n1 1', '-1')
      ],
      hints: [
        'Compute indegree[v] for every vertex and push all 0-indegree vertices into a min-heap (heapq / priority_queue with greater<>).',
        'Pop the smallest vertex, append to order, and decrement indegree of its neighbors.',
        'If len(order) < n at the end, there is a cycle -> print -1.'
      ],
      pythonStarter: pyBase + 'import heapq\nn, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    vector<int> indegree(n + 1, 0);

    while (m--) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        indegree[v]++;
    }
}
`
    },
    {
      id: '07-dijkstra',
      afterNote: 'shortest_path_dijkstra.md',
      title: 'Drill 3: Weighted Shortest Path (Dijkstra)',
      difficulty: 'Challenge',
      task: 'Read n and m (1 ≤ n, m ≤ 100,000), then m directed weighted edges (u, v, w) with 1 ≤ w ≤ 10⁹. Print the minimum total weight from vertex 1 to vertex n, or −1 if unreachable.',
      cases: [
        tc('Classic relaxation', '5 6\n1 2 2\n1 3 5\n2 3 1\n2 4 4\n3 5 2\n4 5 1', '5'),
        tc('Unreachable target', '3 1\n1 2 10', '-1'),
        tc('64-bit path weights', '3 2\n1 2 1000000000\n2 3 1000000000', '2000000000'),
        tc('Multiple edges between same pair', '2 3\n1 2 10\n1 2 3\n1 2 7', '3'),
        tc('Single node', '1 0', '0'),
        tc('Longer hop count but lighter weight', '4 4\n1 4 100\n1 2 1\n2 3 1\n3 4 1', '3')
      ],
      hints: [
        'Push (0, 1) into a min-heap; skip popped entries with d > dist[u].',
        'Relax each outgoing edge (v, w): if d + w < dist[v], update dist[v] and push (dist[v], v).',
        'Use 64-bit INF (e.g. 10**18) for distances.'
      ],
      pythonStarter: pyBase + 'import heapq\nn, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, long long>>> adj(n + 1);

    while (m--) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
}
`
    },
    {
      id: '07-bellman-floyd',
      afterNote: 'shortest_path_bellman_floyd.md',
      title: 'Drill 4: Shortest Path with Negative Edges (Bellman-Ford)',
      difficulty: 'Challenge',
      task: 'Read n and m (1 ≤ n ≤ 1,000, 0 ≤ m ≤ 2,000), followed by m directed weighted edges (u, v, w) with 1 ≤ u, v ≤ n and −10⁹ ≤ w ≤ 10⁹. Find the shortest path weight from vertex 1 to vertex n: print "UNREACHABLE" if n cannot be reached from 1, "NEGATIVE CYCLE" if a negative-weight cycle lies on some walk from 1 to n, or the minimum path weight otherwise.',
      cases: [
        tc('Negative edge improves path', '4 4\n1 2 5\n1 3 10\n2 3 -8\n3 4 2', '-1'),
        tc('Negative cycle on path to n', '3 3\n1 2 1\n2 3 1\n3 2 -5', 'NEGATIVE CYCLE'),
        tc('Negative cycle unreachable from 1', '4 4\n1 4 7\n2 3 -1\n3 2 -1\n2 4 1', '7'),
        tc('Negative cycle cannot reach n', '4 4\n1 4 10\n1 2 1\n2 3 -5\n3 2 1', '10'),
        tc('Unreachable target', '3 1\n1 2 -10', 'UNREACHABLE'),
        tc('Single vertex no edges', '1 0', '0'),
        tc('Single vertex negative self-loop', '1 1\n1 1 -3', 'NEGATIVE CYCLE')
      ],
      hints: [
        'Run n − 1 rounds of Bellman-Ford relaxing only edges (u, v, w) where dist[u] < INF; if dist[n] == INF afterward, print UNREACHABLE.',
        'Run one more pass over all edges and collect every vertex v whose distance still decreases — those vertices are reachable from 1 via a negative cycle.',
        'BFS/DFS forward from those relaxed vertices along directed edges: print NEGATIVE CYCLE iff vertex n is reached, otherwise print dist[n].'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, m = map(int, input().split())\nedges = [tuple(map(int, input().split())) for _ in range(m)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<tuple<int, int, long long>> edges(m);
    for (auto& [u, v, w] : edges) cin >> u >> v >> w;
}
`
    },
    {
      id: '07-floyd-apsp',
      afterNote: 'shortest_path_bellman_floyd.md',
      title: 'Drill 13: All-Pairs Shortest Paths (Floyd-Warshall)',
      difficulty: 'Core',
      task: 'Read n, m, and q (1 ≤ n ≤ 250, 0 ≤ m ≤ 50,000, 1 ≤ q ≤ 50,000), followed by m undirected weighted edges (u, v, w) with 1 ≤ u, v ≤ n and 1 ≤ w ≤ 10⁹ (parallel edges and self-loops may appear), followed by q lines each containing a query pair (u, v). For each query, print the shortest distance between u and v in 64-bit arithmetic, or −1 if no path connects them.',
      cases: [
        tc('Basic undirected shortest paths', '4 4 4\n1 2 5\n2 3 3\n1 3 10\n3 4 2\n1 3\n1 4\n2 4\n2 2', '8\n10\n5\n0'),
        tc('Parallel edges and self-loop', '3 5 3\n1 2 10\n1 2 3\n2 3 4\n1 1 5\n2 3 9\n1 3\n1 1\n3 1', '7\n0\n7'),
        tc('Disconnected components', '4 2 4\n1 2 7\n3 4 9\n1 2\n1 3\n3 4\n4 2', '7\n-1\n9\n-1'),
        tc('64-bit chain exceeding 32-bit int', '4 3 2\n1 2 1000000000\n2 3 1000000000\n3 4 1000000000\n1 4\n2 4', '3000000000\n2000000000'),
        tc('Single vertex with zero edges', '1 0 1\n1 1', '0'),
        tc('Multi-hop shortcut beats direct edge', '4 5 2\n1 4 100\n1 2 1\n2 3 1\n3 4 1\n1 3 50\n1 4\n1 3', '3\n2')
      ],
      hints: [
        'Initialize dist[i][j] = INF (e.g., 10¹⁸) for i != j and dist[i][i] = 0. When reading each undirected edge (u, v, w), use min(dist[u][v], w) and min(dist[v][u], w) so heavier parallel edges or self-loops never overwrite a shorter distance.',
        'Place the intermediate vertex k in the OUTERMOST loop: for k in 1..n, for i in 1..n, for j in 1..n, relax dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]).',
        'After the O(n³) precomputation, answer each of the q queries in O(1), printing -1 whenever dist[u][v] == INF.'
      ],
      pythonStarter: pyBase + 'n, m, q = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    const long long INF = (long long)4e18;
    vector<vector<long long>> dist(n + 1, vector<long long>(n + 1, INF));
    for (int i = 1; i <= n; i++) dist[i][i] = 0;
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        dist[u][v] = min(dist[u][v], w);
        dist[v][u] = min(dist[v][u], w);
    }
    for (int i = 0; i < q; i++) {
        int u, v;
        cin >> u >> v;
    }
}
`
    },
    {
      id: '07-mst',
      afterNote: 'minimum_spanning_tree.md',
      title: 'Drill 5: Minimum Spanning Tree Weight (Kruskal)',
      difficulty: 'Core',
      task: 'Read n and m (1 ≤ n ≤ 100,000, 0 ≤ m ≤ 200,000), followed by m undirected weighted edges (u, v, w) with 1 ≤ u, v ≤ n and 1 ≤ w ≤ 10⁹ (parallel edges and self-loops may appear). Print the minimum total weight of a spanning tree connecting all n vertices, or "IMPOSSIBLE" if the graph is disconnected.',
      cases: [
        tc('Standard connected graph', '4 5\n1 2 3\n1 3 5\n2 3 1\n2 4 4\n3 4 2', '6'),
        tc('Disconnected graph', '4 2\n1 2 1\n3 4 2', 'IMPOSSIBLE'),
        tc('Single vertex', '1 0', '0'),
        tc('Parallel edges and self-loop', '3 5\n1 1 1\n1 2 10\n1 2 2\n2 3 5\n2 3 3', '5'),
        tc('64-bit total weight', '4 3\n1 2 1000000000\n2 3 1000000000\n3 4 1000000000', '3000000000'),
        tc('All equal weights', '5 6\n1 2 7\n2 3 7\n3 4 7\n4 5 7\n1 5 7\n2 4 7', '28')
      ],
      hints: [
        'Sort all edges in ascending order of weight w.',
        'Iterate through the sorted edges with a Disjoint Set Union (DSU): whenever find(u) != find(v), merge them, add w to total, and increment chosen edges.',
        'If chosen == n − 1, print total (using 64-bit integers); otherwise print IMPOSSIBLE.'
      ],
      pythonStarter: pyBase + 'n, m = map(int, input().split())\nedges = [tuple(map(int, input().split())) for _ in range(m)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<tuple<long long, int, int>> edges(m);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        edges[i] = {w, u, v};
    }
}
`
    },
    {
      id: '07-bridges',
      afterNote: 'bridges_and_articulation_points.md',
      title: 'Drill 6: Count Bridges & Articulation Points (Tarjan)',
      difficulty: 'Challenge',
      task: 'Read n and m (1 ≤ n ≤ 100,000, 0 ≤ m ≤ 200,000), followed by m undirected edges u v (1 ≤ u, v ≤ n). The graph may be disconnected and may contain parallel edges or self-loops. Print two space-separated integers: the number of bridges and the number of articulation points.',
      cases: [
        tc('Two triangles joined by a bridge', '6 7\n1 2\n2 3\n3 1\n3 4\n4 5\n5 6\n6 4', '1 2'),
        tc('Pure path graph', '4 3\n1 2\n2 3\n3 4', '3 2'),
        tc('Simple cycle has none', '4 4\n1 2\n2 3\n3 4\n4 1', '0 0'),
        tc('Parallel edge cancels bridge', '3 3\n1 2\n1 2\n2 3', '1 1'),
        tc('Disconnected graph with self-loop', '5 4\n1 2\n2 2\n3 4\n4 5', '3 1'),
        tc('Isolated vertices only', '3 0', '0 0'),
        tc('Star graph root articulation', '5 4\n1 2\n1 3\n1 4\n1 5', '4 1')
      ],
      hints: [
        'Run Tarjan’s low-link DFS from every unvisited vertex, storing each edge with a unique edge ID so skipping the incoming tree edge handles parallel edges accurately.',
        'A tree edge (u -> v) is a bridge iff low[v] > tin[u]; a non-root vertex u is an articulation point iff some child v has low[v] >= tin[u] (and a DFS root iff it has ≥ 2 tree children).',
        'Ignore self-loops (u == v), mark articulation points in a boolean array so no vertex is counted twice, and use iterative DFS in Python to avoid recursion limits.'
      ],
      pythonStarter: pyBase + 'n, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int id = 0; id < m; id++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back({v, id});
        adj[v].push_back({u, id});
    }
}
`
    },
    {
      id: '07-scc',
      afterNote: 'strongly_connected_components.md',
      title: 'Drill 7: Strongly Connected Components (Kosaraju)',
      difficulty: 'Core',
      task: 'Read n and m (1 ≤ n ≤ 100,000, 0 ≤ m ≤ 200,000), then m directed edges u v (1 ≤ u, v ≤ n). Print the number of strongly connected components on line 1, and on line 2 print n space-separated integers where the i-th integer is the smallest vertex number in vertex i’s strongly connected component.',
      cases: [
        tc('Two linked cycles', '5 6\n1 2\n2 3\n3 1\n3 4\n4 5\n5 4', '2\n1 1 1 4 4'),
        tc('Pure DAG', '4 3\n1 2\n2 3\n3 4', '4\n1 2 3 4'),
        tc('Single full cycle', '4 4\n4 2\n2 1\n1 3\n3 4', '1\n1 1 1 1'),
        tc('Single isolated vertex', '1 0', '1\n1'),
        tc('Disconnected & self-loop', '5 4\n2 5\n5 2\n3 3\n1 4', '4\n1 2 3 4 2'),
        tc('Three components with non-monotonic IDs', '6 7\n6 3\n3 6\n6 5\n5 2\n2 4\n4 5\n1 6', '3\n1 2 3 2 2 3')
      ],
      hints: [
        'Run Kosaraju’s two-pass DFS (or Tarjan’s algorithm): first collect vertices in post-order on the original graph, then DFS in reverse post-order on the reversed graph.',
        'Use an explicit stack (iterative DFS) in Python so long chains up to 100,000 vertices do not hit the recursion limit.',
        'For each discovered component, compute its minimum vertex label and assign that label to every vertex in the component.'
      ],
      pythonStarter: pyBase + 'n, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1), rev(n + 1);

    while (m--) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        rev[v].push_back(u);
    }
}
`
    },
    {
      id: '07-euler',
      afterNote: 'euler_paths.md',
      title: 'Drill 8: Lexicographically Smallest Euler Path',
      difficulty: 'Challenge',
      task: 'Read n and m (2 ≤ n ≤ 100,000, 1 ≤ m ≤ 200,000), then m directed edges u v (1 ≤ u, v ≤ n). Find the lexicographically smallest directed Euler path that starts at vertex 1, ends at vertex n, and uses every edge exactly once. Print the m + 1 vertices separated by spaces, or "-1" if none exists.',
      cases: [
        tc('Simple directed path', '3 2\n1 2\n2 3', '1 2 3'),
        tc('Lexicographically smallest cycle order', '4 6\n1 3\n3 1\n1 2\n2 1\n1 4\n4 4', '1 2 1 3 1 4 4'),
        tc('Euler circuit fails 1-to-n degrees', '3 3\n1 2\n2 3\n3 1', '-1'),
        tc('Disconnected cycle is unreachable', '4 4\n1 4\n2 3\n3 2\n1 1', '-1'),
        tc('Parallel edges and self-loop', '2 4\n1 2\n2 1\n1 2\n1 1', '1 1 2 1 2'),
        tc('Detour forced before sink', '5 6\n1 2\n1 5\n2 5\n2 4\n4 1\n5 2', '1 2 4 1 5 2 5')
      ],
      hints: [
        'First check degrees: out[1] == in[1] + 1, in[n] == out[n] + 1, and out[v] == in[v] for all other vertices v.',
        'Sort each vertex’s outgoing neighbors in descending order so popping from the back always takes the smallest neighbor next.',
        'Run iterative Hierholzer from 1, reverse the collected vertices, and verify the path has length m + 1 (if not, some edges were disconnected -> print -1).'
      ],
      pythonStarter: pyBase + 'n, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    vector<int> indeg(n + 1, 0), outdeg(n + 1, 0);

    while (m--) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        outdeg[u]++;
        indeg[v]++;
    }
}
`
    },
    {
      id: '07-flow',
      afterNote: 'max_flow_and_matching.md',
      title: 'Drill 9: Maximum Network Flow (Dinic)',
      difficulty: 'Challenge',
      task: 'Read n and m (2 ≤ n ≤ 500, 0 ≤ m ≤ 2,000), followed by m directed edges (u, v, c) with 1 ≤ u, v ≤ n and 1 ≤ c ≤ 10⁹. Print the maximum flow from source vertex 1 to sink vertex n.',
      cases: [
        tc('Standard flow network', '4 5\n1 2 3\n1 3 2\n2 3 5\n2 4 2\n3 4 3', '5'),
        tc('Disconnected sink', '3 1\n1 2 100', '0'),
        tc('Backward residual push needed', '4 5\n1 2 1\n1 3 1\n2 3 1\n2 4 1\n3 4 1', '2'),
        tc('Parallel edges & 64-bit total', '2 3\n1 2 1000000000\n1 2 1000000000\n1 2 1000000000', '3000000000'),
        tc('Middle bottleneck', '4 3\n1 2 100\n2 3 5\n3 4 100', '5'),
        tc('No edges at all', '2 0', '0')
      ],
      hints: [
        'Store each edge alongside its reverse residual edge (initially capacity 0) at index i ^ 1.',
        'Repeatedly build a level graph with BFS from 1, then send blocking flows along level-increasing edges using DFS with a current-arc pointer.',
        'Accumulate total flow in a 64-bit integer (long long in C++).'
      ],
      pythonStarter: pyBase + 'from collections import deque\nn, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        long long c;
        cin >> u >> v >> c;
    }
}
`
    },
    {
      id: '07-dyncon',
      afterNote: 'offline_dynamic_connectivity.md',
      title: 'Drill 10: Offline Dynamic Connectivity',
      difficulty: 'Challenge',
      task: 'Start with n isolated vertices (1 ≤ n ≤ 100,000). Read n and q (1 ≤ q ≤ 100,000), followed by q operations: "+ u v" adds undirected edge (u, v) (not currently present, u ≠ v), "- u v" removes currently present edge (u, v), and "?" asks for the current number of connected components. Print the answer to each "?" on its own line.',
      cases: [
        tc('Add, query, remove, reconnect', '4 8\n?\n+ 1 2\n+ 2 3\n?\n- 1 2\n?\n+ 3 4\n?', '4\n2\n3\n2'),
        tc('Removing a cycle edge keeps component intact', '3 6\n+ 1 2\n+ 2 3\n+ 1 3\n?\n- 1 3\n?', '1\n1'),
        tc('Re-adding the same edge', '2 6\n+ 1 2\n?\n- 1 2\n?\n+ 1 2\n?', '1\n2\n1'),
        tc('Single vertex queries', '1 2\n?\n?', '1\n1'),
        tc('All edges removed', '3 5\n+ 1 2\n+ 2 3\n- 2 3\n- 1 2\n?', '3'),
        tc('Multiple separate components', '5 6\n+ 1 2\n+ 3 4\n?\n+ 2 5\n- 3 4\n?', '3\n3')
      ],
      hints: [
        'Pair each "+ u v" with its matching "- u v" (or end of time q if never removed) to get each edge’s active time interval [l, r).',
        'Insert each edge into the O(log q) nodes of a segment tree over time [0, q).',
        'DFS the time tree with a rollback DSU (union by size, NO path compression): apply node edges on entry, answer "?" at leaves, and undo on exit.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\nops = [input().split() for _ in range(q)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    for (int i = 0; i < q; i++) {
        char op;
        cin >> op;
        if (op != '?') {
            int u, v;
            cin >> u >> v;
        }
    }
}
`
    }
  ],

  '08_Trees_and_LCA': [
    {
      id: '08-descendants',
      afterNote: 'tree_basics_and_euler_tour.md',
      title: 'Drill 1: Count Subtree Descendants',
      difficulty: 'Core',
      labIndex: 8,
      task: 'Read n (1 ≤ n ≤ 200,000), then the parent of each vertex 2..n in order (root is 1). Print the number of proper descendants of each vertex 1..n separated by spaces.',
      cases: [
        tc('Branching tree', '5\n1 1 3 3', '4 0 2 0 0'),
        tc('Single root', '1', '0'),
        tc('Child label smaller than parent', '4\n4 1 1', '3 0 0 1'),
        tc('Non-monotonic labels', '6\n1 5 5 2 2', '5 4 0 0 2 0'),
        tc('Line chain', '4\n1 2 3', '3 2 1 0'),
        tc('Star tree', '5\n1 1 1 1', '4 0 0 0 0')
      ],
      hints: [
        'Build an adjacency list of children for each node (a child can have a smaller ID than its parent!).',
        'Run an iterative BFS/DFS from root 1 to record visit order, then accumulate sub[parent] += sub[u] + 1 in reverse order.',
        'Iterative traversal avoids recursion-depth errors on chains of length 200,000.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nparents = list(map(int, input().split())) if n > 1 else []\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> parents;
    for (int i = 2; i <= n; i++) {
        int p;
        cin >> p;
        parents.push_back(p);
    }
}
`
    },
    {
      id: '08-subtree-sum-euler',
      afterNote: 'tree_basics_and_euler_tour.md',
      title: 'Drill 5: Dynamic Point Update & Subtree Sum Queries',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n initial vertex values v₁..vₙ (−10⁹ ≤ vᵢ ≤ 10⁹), then n − 1 undirected tree edges (the tree is rooted at vertex 1), followed by q queries: "1 u x" sets vertex u’s value to x (−10⁹ ≤ x ≤ 10⁹); "2 u" prints the sum of values of all vertices in the subtree of u (including u itself).',
      cases: [
        tc('Branching tree with point updates', '5 4\n4 2 5 2 1\n1 2\n1 3\n3 4\n3 5\n2 3\n1 5 10\n2 3\n2 1', '8\n17\n23'),
        tc('Single vertex tree', '1 3\n-5\n2 1\n1 1 12\n2 1', '-5\n12'),
        tc('Unordered edge orientation & negatives', '4 3\n-1 -2 -3 -4\n4 2\n3 1\n2 1\n2 2\n1 4 10\n2 1', '-6\n4'),
        tc('Star tree rooted at 1', '5 3\n1 2 3 4 5\n1 2\n1 3\n1 4\n1 5\n2 1\n1 1 -10\n2 1', '15\n4'),
        tc('Chain tree leaf and root updates', '4 4\n10 20 30 40\n1 2\n2 3\n3 4\n2 2\n1 4 0\n2 2\n2 4', '90\n50\n0'),
        tc('64-bit subtree sums', '4 2\n1000000000 1000000000 1000000000 1000000000\n1 2\n1 3\n2 4\n2 1\n2 2', '4000000000\n2000000000')
      ],
      hints: [
        'Run an iterative Euler tour DFS from root 1 to record entry time tin[u] and exit time tout[u] (1-based) so every subtree corresponds to the contiguous range [tin[u], tout[u]].',
        'Store vertex values in a Fenwick Tree (BIT) indexed by tin[u]. On update "1 u x", compute delta = x - val[u], update val[u] = x, and add delta at tin[u].',
        'Answer subtree query "2 u" in O(log n) as bit.sum(tout[u]) - bit.sum(tin[u] - 1) using 64-bit integers.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\nval = [0] + list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> val(n + 1);
    for (int i = 1; i <= n; i++) cin >> val[i];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    while (q--) {
        int type, u;
        cin >> type >> u;
        if (type == 1) {
            long long x;
            cin >> x;
        }
    }
}
`
    },
    {
      id: '08-tree-diameter',
      afterNote: 'tree_basics_and_euler_tour.md',
      title: 'Drill 7: Weighted Tree Diameter',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000), followed by n − 1 lines each containing three integers u, v, w (1 ≤ u, v ≤ n, 1 ≤ w ≤ 10⁹), describing an undirected weighted tree. Print the diameter of the tree — the maximum total weight of a simple path between any two vertices (for n = 1, print 0).',
      cases: [
        tc('Branching weighted tree', '5\n1 2 3\n1 3 4\n3 4 2\n3 5 6', '13'),
        tc('Single vertex tree', '1', '0'),
        tc('Two vertices single edge', '2\n1 2 1000000000', '1000000000'),
        tc('Diameter does not pass through vertex 1', '6\n1 2 1\n2 3 10\n2 4 10\n3 5 5\n4 6 7', '32'),
        tc('Star tree picks two heaviest arms', '5\n1 2 5\n1 3 12\n1 4 8\n1 5 20', '32'),
        tc('64-bit chain exceeding 32-bit int', '4\n1 2 1000000000\n2 3 1000000000\n3 4 1000000000', '3000000000'),
        tc('Unordered edge endpoints', '5\n5 3 9\n4 2 7\n2 1 3\n3 2 4', '20')
      ],
      hints: [
        'Because every edge weight is positive, the classic two-pass theorem holds: run BFS/DFS from any vertex (say 1) to find a farthest vertex A — A is guaranteed to be one endpoint of a diameter.',
        'Run a second BFS/DFS starting from A and take the maximum distance from A to any vertex B; that distance is the exact tree diameter.',
        'Use 64-bit integers (long long in C++) since paths can sum to nearly 10¹⁴, and use iterative BFS/DFS in Python so a chain of 100,000 vertices never hits the recursion limit.'
      ],
      pythonStarter: pyBase + 'n = int(input())\nadj = [[] for _ in range(n + 1)]\nfor _ in range(n - 1):\n    u, v, w = map(int, input().split())\n    adj[u].append((v, w))\n    adj[v].append((u, w))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
}
`
    },
    {
      id: '08-kth-ancestor',
      afterNote: 'binary_lifting_lca.md',
      title: 'Drill 2: K-th Ancestor Queries (Binary Lifting)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then the parent of each vertex 2..n (root is 1, and every parent has a smaller number), followed by q lines of (u, k) with 0 ≤ k ≤ 10⁹. For each query, print the k-th ancestor of u, or −1 if u has fewer than k ancestors.',
      cases: [
        tc('Basic lifting jumps', '5 4\n1 2 3 4\n5 2\n5 4\n5 5\n3 1', '3\n1\n-1\n2'),
        tc('k = 0 returns self', '3 2\n1 1\n2 0\n1 0', '2\n1'),
        tc('Root has no ancestors', '3 2\n1 2\n1 1\n3 2', '-1\n1'),
        tc('Branching tree', '6 3\n1 1 2 2 3\n5 2\n6 2\n4 3', '1\n1\n-1'),
        tc('Single node', '1 2\n1 0\n1 1', '1\n-1'),
        tc('Power-of-two jump (k=4)', '6 1\n1 2 3 4 5\n6 4', '2')
      ],
      hints: [
        'Precompute up[j][u] = 2^j-th ancestor of u using up[j][u] = up[j-1][up[j-1][u]] (0 when none).',
        'For query (u, k), iterate bits j: if (k >> j) & 1, set u = up[j][u].',
        'If u becomes 0, return -1.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\nparents = list(map(int, input().split())) if n > 1 else []\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> parents;
    for (int i = 2; i <= n; i++) {
        int p;
        cin >> p;
        parents.push_back(p);
    }

    while (q--) {
        int u, k;
        cin >> u >> k;
    }
}
`
    },
    {
      id: '08-lca-dist',
      afterNote: 'binary_lifting_lca.md',
      title: 'Drill 6: Tree Path Distance Queries (Binary Lifting LCA)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), followed by n − 1 undirected tree edges connecting vertices 1..n, then q lines each containing two vertices u and v (1 ≤ u, v ≤ n). For each query, print the distance dist(u, v) — the number of edges on the unique simple path between u and v.',
      cases: [
        tc('Branching tree queries', '5 4\n1 2\n1 3\n3 4\n3 5\n1 5\n4 5\n2 4\n3 3', '2\n2\n3\n0'),
        tc('Single vertex tree', '1 1\n1 1', '0'),
        tc('Line chain endpoints', '5 3\n1 2\n2 3\n3 4\n4 5\n1 5\n2 4\n5 1', '4\n2\n4'),
        tc('Star tree distances', '5 3\n1 2\n1 3\n1 4\n1 5\n2 5\n1 4\n3 3', '2\n1\n0'),
        tc('Unordered vertex labels', '6 4\n4 2\n2 6\n6 1\n1 5\n5 3\n4 3\n6 5\n4 1\n2 3', '5\n2\n3\n4'),
        tc('Balanced binary tree', '7 4\n1 2\n1 3\n2 4\n2 5\n3 6\n3 7\n4 7\n4 5\n5 6\n2 3', '4\n2\n4\n2')
      ],
      hints: [
        'Root the tree at vertex 1 with an iterative BFS/DFS to compute depth[v] and immediate parent up[0][v] (with up[0][1] = 1 or 0).',
        'Precompute the binary lifting table up[j][v] = up[j - 1][up[j - 1][v]] for j = 1..17 so any lowest common ancestor lca(u, v) runs in O(log n).',
        'Lift the deeper node to match depths, then jump both nodes together while up[j][u] != up[j][v]. Finally, dist(u, v) = depth[u] + depth[v] - 2 * depth[lca(u, v)].'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    while (q--) {
        int u, v;
        cin >> u >> v;
    }
}
`
    },
    {
      id: '08-hld',
      afterNote: 'heavy_light_decomposition.md',
      title: 'Drill 3: Tree Path Maximum Queries (HLD)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n initial vertex values v₁..vₙ (−10⁹ ≤ vᵢ ≤ 10⁹), then n − 1 undirected tree edges, then q queries: "1 u x" sets vertex u’s value to x (−10⁹ ≤ x ≤ 10⁹); "2 u v" prints the maximum vertex value on the simple path between u and v.',
      cases: [
        tc('Branching tree with updates', '5 5\n2 4 1 3 5\n1 2\n1 3\n2 4\n2 5\n2 4 5\n2 3 5\n1 2 10\n2 4 3\n2 3 3', '5\n5\n10\n1'),
        tc('Single vertex tree', '1 3\n-5\n2 1 1\n1 1 -10\n2 1 1', '-5\n-10'),
        tc('All negative values', '4 4\n-10 -20 -30 -5\n1 2\n2 3\n3 4\n2 1 3\n2 2 4\n1 2 -1\n2 1 3', '-10\n-5\n-1'),
        tc('Star tree through root', '5 3\n1 9 2 8 3\n1 2\n1 3\n1 4\n1 5\n2 3 5\n1 1 7\n2 3 5', '3\n7'),
        tc('Chain tree update on endpoint', '4 3\n10 20 30 40\n1 2\n2 3\n3 4\n2 1 4\n1 4 5\n2 1 4', '40\n30'),
        tc('Extreme 10^9 values', '3 2\n-1000000000 1000000000 -1000000000\n1 2\n2 3\n2 1 3\n2 1 1', '1000000000\n-1000000000')
      ],
      hints: [
        'Root the tree at 1, compute subtree sizes, and pick the largest-subtree child of each node as its heavy child.',
        'Assign flat positions pos[v] visiting each heavy chain contiguously, and build a point-update range-max segment tree over those positions.',
        'To query path (u, v), repeatedly advance the endpoint whose chain head is deeper up to parent[head], querying [pos[head], pos[cur]], until both lie on the same chain.'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\nval = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> val(n + 1);
    for (int i = 1; i <= n; i++) cin >> val[i];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
    }
}
`
    },
    {
      id: '08-centroid',
      afterNote: 'centroid_decomposition.md',
      title: 'Drill 4: Count Tree Paths of Length K (Centroid Decomposition)',
      difficulty: 'Challenge',
      task: 'Read n and k (1 ≤ n ≤ 100,000, 1 ≤ k ≤ n), followed by n − 1 undirected tree edges. Print the number of unordered pairs of distinct vertices {u, v} at distance exactly k in the tree.',
      cases: [
        tc('Path graph k = 2', '5 2\n1 2\n2 3\n3 4\n4 5', '3'),
        tc('Star graph k = 2', '5 2\n1 2\n1 3\n1 4\n1 5', '6'),
        tc('Single vertex', '1 1', '0'),
        tc('k = 1 counts all edges', '6 1\n1 2\n1 3\n2 4\n2 5\n3 6', '5'),
        tc('k exceeds diameter', '4 4\n1 2\n2 3\n3 4', '0'),
        tc('Branching tree k = 3', '6 3\n1 2\n1 3\n2 4\n2 5\n3 6', '3')
      ],
      hints: [
        'Find a centroid c of the current component (a vertex whose removal leaves every remaining component of size ≤ total / 2).',
        'Process each child subtree of c one at a time: first add count[k - depth[v]] to the answer for all v in the subtree, then increment count[depth[v]] so same-subtree pairs are never counted.',
        'Reset only the touched entries of count (up to the maximum depth seen) instead of clearing an O(n) array, then remove c and recurse on each remaining component.'
      ],
      pythonStarter: pyBase + 'n, k = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
}
`
    }
  ],

  '09_Mathematics_and_Number_Theory': [
    {
      id: '09-coprime',
      afterNote: 'gcd_extended_euclidean.md',
      title: 'Drill 1: Count Coprime Values (GCD)',
      difficulty: 'Warmup',
      labIndex: 9,
      task: 'Read n and k (1 ≤ n ≤ 200,000, 1 ≤ k ≤ 10⁹), then n integers in [1, 10⁹]. Print how many of them satisfy gcd(aᵢ, k) = 1.',
      cases: [
        tc('Standard mix', '5 12\n1 5 6 7 18', '3'),
        tc('k = 1 (all coprime)', '3 1\n1 4 10', '3'),
        tc('None coprime', '3 30\n2 3 5', '0'),
        tc('Composite k', '4 18\n1 9 25 35', '3'),
        tc('Large primes', '3 996983051\n999983 997 2', '1'),
        tc('Single element equal to k', '1 7\n7', '0')
      ],
      hints: [
        'Use math.gcd in Python or std::gcd in C++ (<numeric>).',
        'Count elements where gcd(x, k) == 1.',
        'gcd(1, k) is always 1.'
      ],
      pythonStarter: pyBase + 'from math import gcd\nn, k = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> a(n);
    for (long long &x : a) cin >> x;
}
`
    },
    {
      id: '09-linear-congruence',
      afterNote: 'gcd_extended_euclidean.md',
      title: 'Drill 11: Batch Linear Congruences',
      difficulty: 'Challenge',
      task: 'Read t (1 ≤ t ≤ 50,000), followed by t lines each containing three integers a, b, and m (1 ≤ m ≤ 10⁹, 0 ≤ a, b < m). For each query, print the smallest non-negative integer x (0 ≤ x < m) satisfying a · x ≡ b (mod m), or print -1 if no solution exists.',
      cases: [
        tc('Coprime moduli', '3\n3 2 7\n5 1 11\n4 3 9', '3\n9\n3'),
        tc('Non-coprime solvable (gcd > 1)', '3\n6 4 10\n12 6 18\n4 2 6', '4\n2\n2'),
        tc('Unsolvable congruences', '3\n6 5 10\n4 1 8\n0 3 7', '-1\n-1\n-1'),
        tc('Zero coefficients (a = 0 or b = 0)', '4\n0 0 1\n0 0 1000000000\n7 0 15\n0 1 2', '0\n0\n0\n-1'),
        tc('Large 10^9 moduli (64-bit products)', '3\n999999936 1 999999937\n999999936 999999935 999999937\n3 1 1000000000', '999999936\n2\n666666667'),
        tc('Identity a = 1 and m = 1', '3\n1 0 5\n1 999999999 1000000000\n0 0 1', '0\n999999999\n0'),
        tc('Smallest non-negative solution mod m/g', '3\n8 4 12\n9 6 15\n10 5 25', '2\n4\n3')
      ],
      hints: [
        'Run the Extended Euclidean Algorithm on (a, m) to find g = gcd(a, m) and integers x₀, y₀ with a·x₀ + m·y₀ = g.',
        'A solution exists iff g divides b (note: when a = 0, g = m, so only b = 0 has a solution, namely x = 0).',
        'Divide through by g: let m′ = m / g and b′ = b / g. Then the smallest non-negative solution is x = ((x₀ % m′ + m′) % m′) * b′ % m′ — compute the product in 64-bit arithmetic!'
      ],
      pythonStarter: pyBase + 't = int(input())\nfor _ in range(t):\n    a, b, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long a, b, m;
        cin >> a >> b >> m;
    }
}
`
    },
    {
      id: '09-sieve',
      afterNote: 'primes_and_sieve.md',
      title: 'Drill 2: Count Primes Up To N (Sieve)',
      difficulty: 'Core',
      task: 'Read an integer n (1 ≤ n ≤ 1,000,000). Print the number of prime numbers p with 2 ≤ p ≤ n using the Sieve of Eratosthenes.',
      cases: [
        tc('n = 10 (2, 3, 5, 7)', '10', '4'),
        tc('n = 1 (no primes)', '1', '0'),
        tc('n = 2 (first prime)', '2', '1'),
        tc('n = 100', '100', '25'),
        tc('n = 1000', '1000', '168'),
        tc('n = 100000', '100000', '9592')
      ],
      hints: [
        'Create a boolean array is_prime of size n + 1 initialized to True; mark 0 and 1 False.',
        'For p from 2 up to int(n ** 0.5), if is_prime[p], mark multiples starting from p * p.',
        'Sum is_prime.'
      ],
      pythonStarter: pyBase + 'n = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
}
`
    },
    {
      id: '09-totient-sum',
      afterNote: 'primes_and_sieve.md',
      title: 'Drill 10: Sum of Euler’s Totient',
      difficulty: 'Challenge',
      task: 'Read a single integer n (1 ≤ n ≤ 1,000,000). Compute and print ∑_{i=1}^{n} φ(i), where φ(i) is Euler’s totient function (the count of integers k in [1, i] with gcd(k, i) = 1). Use an O(n) linear sieve and 64-bit arithmetic.',
      cases: [
        tc('n = 1', '1', '1'),
        tc('n = 2', '2', '2'),
        tc('n = 6', '6', '12'),
        tc('n = 10', '10', '32'),
        tc('n = 100', '100', '3044'),
        tc('n = 1000', '1000', '304192'),
        tc('n = 100000 (exceeds 32-bit signed int)', '100000', '3039650754')
      ],
      hints: [
        'Use a linear sieve (Euler sieve) where every composite number v = i · p is visited exactly once by its smallest prime factor p.',
        'Initialize phi[1] = 1. When i is prime, phi[i] = i - 1. For each prime p in the list with i · p ≤ n: if p divides i, set phi[i · p] = phi[i] * p and break; otherwise set phi[i · p] = phi[i] * (p - 1).',
        'Sum phi[1..n] into a 64-bit integer (for n = 10⁶, the sum is ~3.04 × 10¹¹, which overflows 32-bit int).'
      ],
      pythonStarter: pyBase + 'n = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
}
`
    },
    {
      id: '09-primality-64',
      afterNote: 'primes_and_sieve.md',
      title: 'Drill 12: Deterministic 64-Bit Primality Testing (Miller-Rabin)',
      difficulty: 'Challenge',
      task: 'Read T (1 ≤ T ≤ 2,000), followed by T lines each containing an integer n (1 ≤ n ≤ 10¹⁸). For each integer n, print "YES" if n is prime, or "NO" otherwise.',
      cases: [
        tc('Small primes and composites', '6\n1\n2\n3\n4\n17\n25', 'NO\nYES\nYES\nNO\nYES\nNO'),
        tc('Carmichael numbers defeat Fermat test', '4\n561\n1105\n1729\n2821', 'NO\nNO\nNO\nNO'),
        tc('Strong pseudoprimes to small bases', '3\n2047\n3215031751\n341550071728321', 'NO\nNO\nNO'),
        tc('Large 64-bit primes near 10^18', '3\n1000000007\n999999999999999989\n999999999999999967', 'YES\nYES\nYES'),
        tc('64-bit semiprimes near 10^18', '3\n999999874000003969\n999999999999999999\n1000000000000000000', 'NO\nNO\nNO'),
        tc('Mersenne primes and composites', '4\n31\n127\n8191\n2047', 'YES\nYES\nYES\nNO'),
        tc('Single prime 2^31 - 1', '1\n2147483647', 'YES')
      ],
      hints: [
        'Write n − 1 = d · 2^s with d odd. For a witness base a, compute x = a^d mod n; if x == 1 or x == n − 1, n passes base a. Otherwise square x up to s − 1 times and check if x ever hits n − 1.',
        'For all 64-bit integers (< 2⁶⁴), testing the 7 bases {2, 325, 9375, 28178, 450775, 9780504, 1795265022} — or the 12 prime bases {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37} — is 100% deterministic (skip any base with a % n == 0).',
        'In C++, compute (a * b) % n using __int128_t (or unsigned __int128) so 64-bit modular multiplication never overflows; in Python, pow(a, d, n) handles arbitrary precision natively.'
      ],
      pythonStarter: pyBase + 't = int(input())\nfor _ in range(t):\n    n = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    for (int i = 0; i < t; i++) {
        long long n;
        cin >> n;
    }
}
`
    },
    {
      id: '09-modpow',
      afterNote: 'modular_arithmetic_and_combinatorics.md',
      title: 'Drill 3: Fast Modular Exponentiation',
      difficulty: 'Core',
      task: 'Read t (1 ≤ t ≤ 10,000), followed by t lines of (a, b) with 0 ≤ a, b ≤ 10¹⁸. Print aᵇ mod 1,000,000,007 for each query (define 0⁰ = 1).',
      cases: [
        tc('Standard powers', '3\n2 10\n3 4\n5 0', '1024\n81\n1'),
        tc('Zero base cases', '2\n0 0\n0 5', '1\n0'),
        tc('Large exponent mod reduction', '2\n2 1000000006\n1000000000 1000000000', '1\n312556845'),
        tc('Base larger than MOD', '1\n1000000008 1000000000000', '1'),
        tc('Single power of 1', '1\n1 999999999999', '1'),
        tc('Mod boundary', '1\n1000000007 5', '0')
      ],
      hints: [
        'Binary exponentiation squares the base and multiplies into res whenever b & 1.',
        'Reduce base %= MOD before looping (especially in C++ where a * a overflows long long if a >= MOD!).',
        'Python’s built-in pow(a, b, MOD) implements binary exponentiation natively in C.'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nt = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int t;
    cin >> t;

    while (t--) {
        long long a, b;
        cin >> a >> b;
    }
}
`
    },
    {
      id: '09-ncr-mod',
      afterNote: 'modular_arithmetic_and_combinatorics.md',
      title: 'Drill 9: Batch Binomial Coefficients mod 10^9 + 7',
      difficulty: 'Core',
      task: 'Read q (1 ≤ q ≤ 100,000), followed by q lines each containing two integers n and r (0 ≤ r ≤ n ≤ 200,000). For each query, print the binomial coefficient C(n, r) modulo 1,000,000,007.',
      cases: [
        tc('Small Pascal triangle values', '5\n5 2\n6 3\n4 0\n4 4\n10 5', '10\n20\n1\n1\n252'),
        tc('Zero and unit edge cases', '4\n0 0\n1 0\n1 1\n100 1', '1\n1\n1\n100'),
        tc('Symmetry C(n, r) == C(n, n - r)', '2\n20 7\n20 13', '77520\n77520'),
        tc('Modular reduction above 10^9 + 7', '2\n35 17\n50 25', '537567622\n605552882'),
        tc('Maximum n = 200,000 queries', '3\n200000 0\n200000 100000\n200000 200000', '1\n879467333\n1'),
        tc('Mid-scale single query', '1\n1000 500', '159835829')
      ],
      hints: [
        'Precompute fact[i] = i! mod M up to MAXN = 200,000 in O(MAXN) time.',
        'Compute only ONE modular inverse via Fermat’s Little Theorem: invFact[MAXN] = pow(fact[MAXN], M - 2, M), then fill backwards with invFact[i - 1] = invFact[i] * i % M.',
        'Answer every query in O(1): fact[n] * invFact[r] % M * invFact[n - r] % M.'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nq = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

int main() {
    int q;
    cin >> q;
    while (q--) {
        int n, r;
        cin >> n >> r;
    }
}
`
    },
    {
      id: '09-bitwise',
      afterNote: 'bitwise_operations.md',
      title: 'Drill 4: Maximum Pairwise Bitwise AND',
      difficulty: 'Core',
      task: 'Read n (2 ≤ n ≤ 100,000), then n non-negative integers a₁..aₙ (0 ≤ aᵢ ≤ 10⁹). Print the maximum value of aᵢ & aⱼ (bitwise AND) over all pairs of distinct indices 1 ≤ i < j ≤ n.',
      cases: [
        tc('Classic bitmask pair', '4\n4 8 12 16', '8'),
        tc('Greedy MSB elimination', '4\n16 15 14 13', '14'),
        tc('Disjoint powers of two', '4\n1 2 4 8', '0'),
        tc('Duplicate large values', '3\n1000000000 5 1000000000', '1000000000'),
        tc('All zeros', '3\n0 0 0', '0'),
        tc('Two elements only', '2\n29 23', '21')
      ],
      hints: [
        'Build the answer bit by bit from the most significant bit (bit 29) down to bit 0.',
        'At bit b, test candidate = ans | (1 << b) and count how many elements x satisfy (x & candidate) == candidate.',
        'If at least 2 elements match candidate, commit ans = candidate; otherwise bit b must remain 0. Total time is O(30 · n).'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int &x : a) cin >> x;
}
`
    },
    {
      id: '09-divsum',
      afterNote: 'divisor_block_sums.md',
      title: 'Drill 5: Sum of Remainders (Divisor Block Sums)',
      difficulty: 'Core',
      task: 'Read two integers n and m (1 ≤ n, m ≤ 10¹²). Print ∑_{i=1}^{m} (n mod i) modulo 1,000,000,007 in O(√n) time.',
      cases: [
        tc('Standard case m > n', '7 9', '22'),
        tc('Single divisor m = 1', '1000000000000 1', '0'),
        tc('n = 1 with many larger divisors', '1 10', '9'),
        tc('Equal n = m = 10', '10 10', '13'),
        tc('m smaller than n', '10 4', '3'),
        tc('Full 10^12 modulo check', '1000000000000 1000000000000', '902537645')
      ],
      hints: [
        'Rewrite n mod i = n - i * floor(n / i), so the sum is n * m - sum_{i=1}^{min(n, m)} i * floor(n / i).',
        'Group consecutive i that share the same quotient q = floor(n / l): the block ends at r = min(floor(n / q), m).',
        'Sum each block with the arithmetic series (l + r) * (r - l + 1) / 2 (divide by 2 before reducing modulo 10⁹ + 7, and use __int128 in C++).'
      ],
      pythonStarter: pyBase + 'MOD = 10**9 + 7\nn, m = map(int, input().split())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    long long n, m;
    cin >> n >> m;
}
`
    },
    {
      id: '09-crt',
      afterNote: 'chinese_remainder_and_lucas.md',
      title: 'Drill 6: Generalized Chinese Remainder Theorem',
      difficulty: 'Core',
      task: 'Read t (1 ≤ t ≤ 1000) test cases. Each test case has n (1 ≤ n ≤ 20) congruences x ≡ rᵢ (mod mᵢ) with 0 ≤ rᵢ < mᵢ ≤ 10⁹ (moduli need not be coprime; the combined LCM fits in 10¹⁸). For each test case, print "x M" where M = lcm(m₁..mₙ) and 0 ≤ x < M is the smallest non-negative solution, or "-1" if no solution exists.',
      cases: [
        tc('Coprime system and impossible system', '2\n3\n2 3\n3 5\n2 7\n2\n1 4\n2 6', '23 105\n-1'),
        tc('Non-coprime compatible moduli', '1\n2\n2 4\n4 6', '10 12'),
        tc('Single congruence', '1\n1\n0 7', '0 7'),
        tc('Modulus 1 constraint', '1\n2\n0 1\n3 5', '3 5'),
        tc('All zero remainders', '1\n3\n0 6\n0 10\n0 15', '0 30'),
        tc('Large 64-bit LCM', '1\n2\n999999936 999999937\n999999928 999999929', '999999866000004472 999999866000004473')
      ],
      hints: [
        'Merge congruences one by one starting from x ≡ 0 (mod 1).',
        'To merge (r, m) with (r2, m2), compute g = gcd(m, m2); if (r2 - r) % g != 0, no solution exists.',
        'Otherwise solve (m / g) * k ≡ (r2 - r) / g (mod m2 / g) via extended Euclidean algorithm (or pow(m // g, -1, m2 // g) in Python) and use __int128 in C++ for intermediate products.'
      ],
      pythonStarter: pyBase + 'from math import gcd\nt = int(input())\nfor _ in range(t):\n    n = int(input())\n    eqs = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<pair<long long, long long>> eqs(n);
        for (auto& [r, m] : eqs) cin >> r >> m;
    }
}
`
    },
    {
      id: '09-geom',
      afterNote: 'geometry_basics.md',
      title: 'Drill 7: Convex Hull Vertices & Doubled Area',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 200,000), followed by n integer points (xᵢ, yᵢ) with −10⁸ ≤ xᵢ, yᵢ ≤ 10⁸. Build the strict convex hull (removing duplicates and points strictly inside hull edges) and print two integers: the number of hull vertices and twice the area of the hull (exact integer).',
      cases: [
        tc('Square with interior & edge points', '6\n0 0\n4 0\n4 4\n0 4\n2 2\n2 0', '4 32'),
        tc('Single point', '1\n5 -7', '1 0'),
        tc('All duplicate points', '3\n2 2\n2 2\n2 2', '1 0'),
        tc('Collinear points', '4\n0 0\n2 2\n5 5\n1 1', '2 0'),
        tc('Right triangle', '3\n0 0\n3 0\n0 4', '3 12'),
        tc('Large 64-bit doubled area', '4\n-100000000 -100000000\n100000000 -100000000\n100000000 100000000\n-100000000 100000000', '4 80000000000000000')
      ],
      hints: [
        'Sort and deduplicate the points by (x, y); if fewer than 3 distinct points remain, the hull is those points and doubled area is 0.',
        'Run Andrew’s monotone chain: pop while cross(hull[-2], hull[-1], p) <= 0 on both the lower and upper passes.',
        'Compute twice the area with the shoelace formula: |∑ (xᵢ yᵢ₊₁ − yᵢ xᵢ₊₁)| using 64-bit integers.'
      ],
      pythonStarter: pyBase + 'n = int(input())\npts = [tuple(map(int, input().split())) for _ in range(n)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> pts(n);
    for (auto& [x, y] : pts) cin >> x >> y;
}
`
    },
    {
      id: '09-rand',
      afterNote: 'floating_point_and_randomness.md',
      title: 'Drill 8: Range Majority Element Queries',
      difficulty: 'Core',
      task: 'Read n and q (1 ≤ n, q ≤ 100,000), then n integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁹), then q lines of 1-based ranges l r (1 ≤ l ≤ r ≤ n). For each query, print the value that occurs strictly more than (r − l + 1) / 2 times in a[l..r], or −1 if no strict majority exists.',
      cases: [
        tc('Mixed majority and ties', '6 4\n1 2 1 1 3 2\n1 4\n1 6\n2 6\n3 4', '1\n-1\n-1\n1'),
        tc('Single-element ranges', '3 3\n5 2 5\n1 1\n2 2\n1 3', '5\n2\n5'),
        tc('Exact half is not a majority', '4 2\n1 2 1 2\n1 4\n1 3', '-1\n1'),
        tc('All distinct values', '4 2\n4 3 2 1\n1 4\n2 3', '-1\n-1'),
        tc('All identical values', '5 2\n7 7 7 7 7\n1 5\n2 4', '7\n7'),
        tc('Single element array', '1 1\n1\n1 1', '1')
      ],
      hints: [
        'Store the sorted list of indices where each value occurs so you can count any candidate in [l, r] in O(log n) using binary search.',
        'If a strict majority exists, a uniformly random index in [l, r] hits it with probability > 1/2 — trying 40 random samples misses it with probability < 2⁻⁴⁰.',
        'Alternatively, a Boyer–Moore majority segment tree finds the single possible candidate deterministically in O(log n) before verifying its count.'
      ],
      pythonStarter: pyBase + 'import random\nfrom bisect import bisect_left, bisect_right\nn, q = map(int, input().split())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];

    while (q--) {
        int l, r;
        cin >> l >> r;
    }
}
`
    }
  ],

  '10_String_Algorithms': [
    {
      id: '10-rolling-hash',
      afterNote: 'polynomial_rolling_hash.md',
      title: 'Drill 1: Substring Equality Queries (Rolling Hash)',
      difficulty: 'Core',
      task: 'Read a non-empty lowercase string S (1 ≤ |S| ≤ 100,000) and an integer q (1 ≤ q ≤ 100,000), followed by q lines each containing four 1-based integers l₁ r₁ l₂ r₂ (1 ≤ l₁ ≤ r₁ ≤ |S|, 1 ≤ l₂ ≤ r₂ ≤ |S|). For each query, print "YES" if substring S[l₁..r₁] equals S[l₂..r₂], or "NO" otherwise.',
      cases: [
        tc('Matching and differing substrings', 'abacaba\n4\n1 3 5 7\n1 2 5 6\n1 3 2 4\n4 4 4 4', 'YES\nYES\nNO\nYES'),
        tc('Different lengths are always NO', 'aaaa\n2\n1 2 1 3\n1 2 3 4', 'NO\nYES'),
        tc('Single character string', 'z\n1\n1 1 1 1', 'YES'),
        tc('Overlapping equal substrings', 'ababab\n3\n1 4 3 6\n1 5 2 6\n2 4 4 6', 'YES\nNO\nYES'),
        tc('Differ by last character only', 'abcabd\n2\n1 3 4 6\n1 2 4 5', 'NO\nYES'),
        tc('All distinct characters', 'xyz\n3\n1 1 2 2\n2 2 3 3\n1 3 1 3', 'NO\nNO\nYES')
      ],
      hints: [
        'Immediately answer NO whenever r₁ − l₁ != r₂ − l₂.',
        'Precompute prefix polynomial hashes pref[i] = (pref[i - 1] * B + code(S[i - 1])) % M and powers powB[i] = B^i % M so any substring hash is (pref[r] - pref[l - 1] * powB[r - l + 1]) % M in O(1).',
        'Use double hashing (two distinct large primes such as 10⁹ + 7 and 10⁹ + 9) to eliminate hash collision risk.'
      ],
      pythonStarter: pyBase + 's = input().strip()\nq = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    int q;
    cin >> s >> q;
    while (q--) {
        int l1, r1, l2, r2;
        cin >> l1 >> r1 >> l2 >> r2;
    }
}
`
    },
    {
      id: '10-longest-palindrome',
      afterNote: 'polynomial_rolling_hash.md',
      title: 'Drill 8: Longest Palindromic Substring Length',
      difficulty: 'Challenge',
      task: 'Read a non-empty lowercase English string S (1 ≤ |S| ≤ 100,000). Print the length of the longest palindromic substring of S.',
      cases: [
        tc('Odd-length palindrome inside string', 'babad', '3'),
        tc('Even-length palindrome inside string', 'cbbd', '2'),
        tc('Whole string is a palindrome', 'racecar', '7'),
        tc('Single character string', 'z', '1'),
        tc('All distinct characters', 'abcdefg', '1'),
        tc('All identical characters', 'aaaaaaaaaa', '10'),
        tc('Longer even palindrome beats odd one', 'abacdfgdcabaabbaab', '8')
      ],
      hints: [
        'A palindrome of length L ≥ 3 contains a palindrome of length L − 2, so odd lengths and even lengths are each monotonic. With forward and reverse rolling hashes, you can test any candidate length L in O(n) and binary search separately on odd and even lengths in O(n log n).',
        'Alternatively, Manacher’s algorithm runs in O(n): insert "#" separators between characters (and distinct sentinels "^" and "$" at the ends) so every odd and even palindrome becomes odd-centered.',
        'In Manacher, maintain the rightmost palindrome [c - r, c + r]: initialize p[i] = min(r - i, p[2*c - i]) when i < r, expand around i, update (c, r), and take max(p[i]).'
      ],
      pythonStarter: pyBase + 's = input().strip()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
}
`
    },
    {
      id: '10-kmp-count',
      afterNote: 'kmp_prefix_function.md',
      title: 'Drill 2: Count Pattern Occurrences (KMP)',
      difficulty: 'Core',
      labIndex: 10,
      task: 'Read text T and pattern P on two non-empty lines of lowercase letters (length ≤ 200,000). Print how many times P occurs in T, including overlapping occurrences, in O(|T| + |P|) time.',
      cases: [
        tc('Overlapping matches', 'aaaa\naa', '3'),
        tc('Banana overlap', 'banana\nana', '2'),
        tc('Pattern longer than text', 'ab\nabc', '0'),
        tc('Exact full match', 'xyz\nxyz', '1'),
        tc('Periodic overlap', 'abababab\nabab', '3'),
        tc('No match at all', 'abcdef\nghi', '0')
      ],
      hints: [
        'Compute the KMP prefix function pi on P + "#" + T.',
        'Every position where pi[i] == len(P) is an occurrence of P.',
        'Because "#" never appears in lowercase letters, pi[i] never exceeds len(P).'
      ],
      pythonStarter: pyBase + 'text = input().strip()\npattern = input().strip()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string text, pattern;
    cin >> text >> pattern;
}
`
    },
    {
      id: '10-kmp-prefix-counts',
      afterNote: 'kmp_prefix_function.md',
      title: 'Drill 6: Sum of Prefix Occurrence Counts & Minimal Period',
      difficulty: 'Challenge',
      task: 'Read a non-empty lowercase string S of length n (1 ≤ n ≤ 200,000). Print two space-separated integers: (1) the minimal period length p = n − π[n − 1] (the smallest positive integer p such that S[i] = S[i − p] for all p ≤ i < n), and (2) the total number of occurrences across all non-empty prefixes of S inside S (counting overlapping matches).',
      cases: [
        tc('Periodic overlap string', 'ababa', '2 9'),
        tc('Nested border string', 'abacaba', '4 12'),
        tc('All identical characters', 'aaaa', '1 10'),
        tc('All distinct characters', 'abcdef', '6 6'),
        tc('Single character', 'a', '1 1'),
        tc('Asymmetric prefix repeats', 'aabaaab', '4 14'),
        tc('Even periodic string', 'abababab', '2 20')
      ],
      hints: [
        'Compute the KMP prefix function pi[0..n - 1] in O(n). The minimal period length is immediately n - pi[n - 1].',
        'To count how many times each prefix length 1..n occurs in S, start with cnt[pi[i]] += 1 for all i = 0..n - 1, then propagate counts backwards for len = n - 1 down to 1 via cnt[pi[len - 1]] += cnt[len].',
        'Finally add 1 to cnt[len] for every len = 1..n (each prefix occurs trivially at index 0) and sum cnt[1..n] in a 64-bit integer.'
      ],
      pythonStarter: pyBase + 's = input().strip()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
}
`
    },
    {
      id: '10-z-borders',
      afterNote: 'z_algorithm.md',
      title: 'Drill 3: Longest Proper Prefix-Suffix Border',
      difficulty: 'Core',
      task: 'Read a non-empty lowercase string s (length ≤ 200,000). Print the length of the longest proper prefix of s that is also a suffix of s (or 0 if none exists).',
      cases: [
        tc('Classic border', 'abacaba', '3'),
        tc('Periodic string', 'ababab', '4'),
        tc('No border', 'abcdef', '0'),
        tc('All identical', 'aaaaa', '4'),
        tc('Single character', 'z', '0'),
        tc('Two equal halves', 'abcabc', '3')
      ],
      hints: [
        'This is literally pi[n - 1] from the KMP prefix function — or the largest Z[i] with i + Z[i] == n!',
        'Make sure the prefix is PROPER (length < n).',
        'Both KMP and Z-algorithm run in O(n).'
      ],
      pythonStarter: pyBase + 's = input().strip()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
}
`
    },
    {
      id: '10-trie',
      afterNote: 'trie_prefix_tree.md',
      title: 'Drill 4: Prefix Frequency Queries (Trie)',
      difficulty: 'Core',
      task: 'Maintain an initially empty multiset of lowercase strings. Read q (1 ≤ q ≤ 100,000), followed by q operations: "1 s" inserts the non-empty lowercase string s (duplicates allowed); "2 p" prints how many inserted strings start with the non-empty lowercase prefix p. Total characters across all operations will not exceed 200,000.',
      cases: [
        tc('Shared prefixes & duplicates', '8\n1 apple\n1 app\n1 apply\n2 app\n1 app\n2 app\n2 appl\n2 b', '3\n4\n2\n0'),
        tc('Query on empty trie', '2\n2 a\n2 abc', '0\n0'),
        tc('Prefix longer than stored words', '3\n1 cat\n2 cat\n2 cats', '1\n0'),
        tc('Single-character words', '5\n1 a\n1 a\n1 b\n2 a\n2 b', '2\n1'),
        tc('Deep chain prefixes', '6\n1 a\n1 ab\n1 abc\n2 a\n2 ab\n2 abc', '3\n2\n1'),
        tc('Disjoint branches', '5\n1 alpha\n1 beta\n1 gamma\n2 al\n2 z', '1\n0')
      ],
      hints: [
        'Represent the trie with an array of nodes, each storing 26 child pointers (or a dict) and a pass_count integer.',
        'On "1 s", walk character by character from root 0, creating missing children and incrementing pass_count at every visited child.',
        'On "2 p", walk along p from root 0; if any transition is missing print 0, otherwise print pass_count at the final node.'
      ],
      pythonStarter: pyBase + 'q = int(input())\nfor _ in range(q):\n    op, word = input().split()\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int q;
    cin >> q;
    while (q--) {
        int type;
        string word;
        cin >> type >> word;
    }
}
`
    },
    {
      id: '10-max-xor-pair',
      afterNote: 'trie_prefix_tree.md',
      title: 'Drill 7: Maximum Pairwise XOR (Bitwise Trie)',
      difficulty: 'Challenge',
      task: 'Read n (2 ≤ n ≤ 100,000), followed by n integers a₁..aₙ (0 ≤ aᵢ < 2³⁰). Print the maximum value of aᵢ ⊕ aⱼ (bitwise XOR) over all pairs of indices 1 ≤ i < j ≤ n.',
      cases: [
        tc('Classic 6-element array', '6\n3 10 5 25 2 8', '28'),
        tc('All equal values (distinct indices yield 0)', '4\n7 7 7 7', '0'),
        tc('Zero and powers of two', '5\n0 1 2 4 8', '12'),
        tc('Full 30-bit complementary pair', '4\n0 1073741823 536870911 536870912', '1073741823'),
        tc('Minimum size n = 2', '2\n13 27', '22'),
        tc('Shared high bits differ only in low bits', '4\n1000000 1000001 1000002 1000003', '3'),
        tc('Duplicates with distinct optimal pair', '5\n14 14 70 53 70', '115')
      ],
      hints: [
        'Insert each number’s 30-bit binary representation from the most significant bit (bit 29) down to bit 0 into a binary trie.',
        'To find the best XOR partner for x among previously inserted numbers, greedily follow the opposite bit (1 - bit) whenever that child exists; otherwise take the matching bit.',
        'Insert a[0] first, then for each i from 1 to n - 1 query x = a[i] before inserting it so you only pair distinct indices i != j in O(30 · n) time.'
      ],
      pythonStarter: pyBase + 'n = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
}
`
    },
    {
      id: '10-sethash',
      afterNote: 'set_and_tree_hashing.md',
      title: 'Drill 5: Even-Frequency Subarrays (Zobrist Hashing)',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 200,000), then n integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁹). Print the number of non-empty contiguous subarrays in which every value appears an even number of times.',
      cases: [
        tc('Lesson example', '6\n1 2 1 2 2 2', '4'),
        tc('All equal values', '4\n5 5 5 5', '4'),
        tc('All distinct values', '4\n1 2 3 4', '0'),
        tc('Single element', '1\n9', '0'),
        tc('Nested pairs', '4\n1 2 2 1', '2'),
        tc('Large 10^9 values', '4\n1000000000 1000000000 999999999 999999999', '3')
      ],
      hints: [
        'Assign each distinct value an independent random 64-bit integer code[x] (Zobrist hashing).',
        'Let pref[i] be the XOR of code[a[1]] .. code[a[i]] (with pref[0] = 0); a subarray (l, r] has all even frequencies iff pref[l] == pref[r].',
        'Count matching prefix hashes with a hash map (or sort the prefix hashes) and accumulate the answer in a 64-bit integer.'
      ],
      pythonStarter: pyBase + 'import random\nn = int(input())\na = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a) cin >> x;
}
`
    }
  ],

  '11_Advanced_and_Niche_Techniques': [
    {
      id: '11-constructive',
      afterNote: 'constructive_algorithms.md',
      title: 'Drill 1: No-Adjacent-Difference-1 Permutation',
      difficulty: 'Core',
      task: 'Read n (1 ≤ n ≤ 100,000). Print any permutation of 1..n where no two adjacent elements differ by 1, OR print "NO SOLUTION" if impossible. (For deterministic testing, print all even numbers ascending followed by all odd numbers ascending.)',
      cases: [
        tc('n = 5 (evens then odds)', '5', '2 4 1 3 5'),
        tc('n = 4 (evens then odds)', '4', '2 4 1 3'),
        tc('n = 1 (trivial)', '1', '1'),
        tc('n = 2 (impossible)', '2', 'NO SOLUTION'),
        tc('n = 3 (impossible)', '3', 'NO SOLUTION'),
        tc('n = 6 (evens then odds)', '6', '2 4 6 1 3 5'),
        tc('n = 7 (evens then odds)', '7', '2 4 6 1 3 5 7'),
        tc('n = 8 (evens then odds)', '8', '2 4 6 8 1 3 5 7')
      ],
      hints: [
        'For n = 2 or n = 3, no valid permutation exists.',
        'For n = 1, print 1.',
        'For n >= 4, printing 2, 4, ..., then 1, 3, ... guarantees every adjacent gap is ≥ 2!'
      ],
      pythonStarter: pyBase + 'n = int(input())\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
}
`
    },
    {
      id: '11-mo-sqrt',
      afterNote: 'mo_algorithm_and_sqrt_decomp.md',
      title: 'Drill 2: Offline Range Distinct Count (Mo’s Algorithm)',
      difficulty: 'Challenge',
      task: 'Read n and q (1 ≤ n, q ≤ 50,000), then n integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁹), followed by q lines each containing a 1-based range l r (1 ≤ l ≤ r ≤ n). For each query, print the number of distinct values in the subarray a[l..r].',
      cases: [
        tc('Mixed duplicates and ranges', '6 4\n1 2 1 3 2 1\n1 3\n2 5\n1 6\n4 4', '2\n3\n3\n1'),
        tc('All identical values', '5 3\n7 7 7 7 7\n1 5\n2 4\n3 3', '1\n1\n1'),
        tc('All distinct values', '5 3\n10 20 30 40 50\n1 5\n2 4\n1 2', '5\n3\n2'),
        tc('Single element array', '1 1\n1000000000\n1 1', '1'),
        tc('Large 10^9 values', '4 3\n1000000000 999999999 1000000000 1\n1 3\n2 4\n1 4', '2\n3\n3'),
        tc('Unsorted overlapping queries', '5 4\n3 1 4 1 5\n3 5\n1 2\n2 4\n1 5', '3\n2\n2\n4')
      ],
      hints: [
        'Coordinate-compress a₁..aₙ to 0..m−1 first so frequency counting uses a plain integer array instead of a hash map.',
        'Sort queries offline by (l // B, r) with block size B ≈ √n (or zig-zag r by block parity), then slide [curL, curR] while updating freq[x] and distinct count in O(1) per step.',
        'Alternatively, sort queries by right endpoint r and maintain a Fenwick Tree marking only the latest occurrence of each value in O((n + q) log n).'
      ],
      pythonStarter: pyBase + 'n, q = map(int, input().split())\na = list(map(int, input().split()))\nqueries = [tuple(map(int, input().split())) for _ in range(q)]\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (int &x : a) cin >> x;
    vector<pair<int, int>> queries(q);
    for (auto& [l, r] : queries) cin >> l >> r;
}
`
    },
    {
      id: '11-nim',
      afterNote: 'game_theory_nim.md',
      title: 'Capstone: Decide a Nim Game',
      difficulty: 'Core',
      labIndex: 11,
      task: 'Read n (1 ≤ n ≤ 200,000), then n pile sizes in [0, 10⁹]. Players alternate removing a positive number of stones from one pile. Print First if the first player can force a win, or Second otherwise.',
      cases: [
        tc('XOR = 0 (1^2^3 = 0)', '3\n1 2 3', 'Second'),
        tc('XOR != 0 (2^3 = 1)', '2\n2 3', 'First'),
        tc('Single empty pile', '1\n0', 'Second'),
        tc('Symmetric twin piles', '2\n7 7', 'Second'),
        tc('Four-pile P-state', '4\n0 8 9 1', 'Second'),
        tc('Single non-empty pile', '3\n0 0 4', 'First')
      ],
      hints: [
        'Compute xor_sum = a[0] ^ a[1] ^ ... ^ a[n-1].',
        'By the Bouton / Sprague-Grundy theorem, First wins iff xor_sum != 0.',
        'Zero piles do not affect the XOR sum.'
      ],
      pythonStarter: pyBase + 'n = int(input())\npiles = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> piles(n);
    for (long long &x : piles) cin >> x;
}
`
    },
    {
      id: '11-misere-nim',
      afterNote: 'game_theory_nim.md',
      title: 'Drill 4: Misère Nim Winner',
      difficulty: 'Core',
      task: 'Read t (1 ≤ t ≤ 1,000) test cases. Each test case has an integer n (1 ≤ n ≤ 100,000, total ∑n ≤ 100,000) followed by n positive integers a₁..aₙ (1 ≤ aᵢ ≤ 10⁹), the sizes of n stone piles. On each turn a player removes at least 1 stone from a single pile. Under Misère play, the player who takes the last stone LOSES. For each test case, print FIRST if the first player wins with optimal play, or SECOND otherwise.',
      cases: [
        tc('Basic small games', '4\n1\n1\n2\n1 1\n1\n5\n2\n2 2', 'SECOND\nFIRST\nFIRST\nSECOND'),
        tc('All-ones parity endgame', '4\n3\n1 1 1\n4\n1 1 1 1\n5\n1 1 1 1 1\n6\n1 1 1 1 1 1', 'SECOND\nFIRST\nSECOND\nFIRST'),
        tc('Single pile >= 2 with ones', '3\n3\n1 1 2\n4\n1 1 1 2\n2\n1 2', 'FIRST\nFIRST\nFIRST'),
        tc('Zero-XOR losing states with piles >= 2', '3\n3\n1 2 3\n4\n2 2 5 5\n3\n4 5 1', 'SECOND\nSECOND\nSECOND'),
        tc('Large 10^9 piles', '2\n2\n1000000000 1000000000\n3\n1000000000 1000000000 1', 'SECOND\nFIRST'),
        tc('Single pile of 2 vs three piles of 3', '2\n1\n2\n3\n3 3 3', 'FIRST\nFIRST'),
        tc('Misère trap: [1, 1] vs [1, 1, 3]', '2\n2\n1 1\n3\n1 1 3', 'FIRST\nFIRST')
      ],
      hints: [
        'Check whether every pile has size 1 (all piles ≤ 1). In that endgame, moves are forced: FIRST wins iff the count of 1-piles is even.',
        'If at least one pile has size ≥ 2, Misère Nim has the exact same winning condition as normal Nim: FIRST wins iff the bitwise XOR of all pile sizes is non-zero.',
        'Why? Whenever a winning player is about to reduce the last pile of size ≥ 2, they can choose to reduce it to either 0 or 1 to force an odd number of 1-piles onto the opponent!'
      ],
      pythonStarter: pyBase + 't = int(input())\nfor _ in range(t):\n    n = int(input())\n    a = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<long long> a(n);
        for (int i = 0; i < n; i++) cin >> a[i];
    }
}
`
    },
    {
      id: '11-grundy',
      afterNote: 'sprague_grundy.md',
      title: 'Drill 3: Restricted Take-Away Game (Sprague-Grundy)',
      difficulty: 'Challenge',
      task: 'Read m and n (1 ≤ m ≤ 100, 1 ≤ n ≤ 100,000), then m distinct allowed move sizes s₁..sₘ (1 ≤ sᵢ ≤ 10,000), then n pile sizes h₁..hₙ (0 ≤ hᵢ ≤ 10,000). On each turn a player removes sᵢ stones from one pile (if sᵢ ≤ pile size); whoever cannot move loses. Print "First" if the first player wins with optimal play, or "Second" otherwise.',
      cases: [
        tc('Lesson example', '3 2\n1 3 4\n5 6', 'First'),
        tc('Identical twin piles cancel', '3 2\n1 3 4\n7 7', 'Second'),
        tc('All empty piles', '2 3\n1 2\n0 0 0', 'Second'),
        tc('No legal move on any pile', '2 3\n5 7\n1 3 4', 'Second'),
        tc('Single move = 1 parity game', '1 3\n1\n3 4 2', 'First'),
        tc('Single losing pile', '3 1\n1 3 4\n2', 'Second')
      ],
      hints: [
        'Precompute Grundy numbers g[0..H] where H = max(h): g[0] = 0, and g[x] = mex({g[x - s] : s in moves, s <= x}).',
        'Since each state has at most m transitions, g[x] <= m, so you can compute mex in O(m) with a small timestamp array instead of reallocating sets.',
        'By Sprague–Grundy, First wins iff the XOR of g[hᵢ] across all n piles is non-zero.'
      ],
      pythonStarter: pyBase + 'm, n = map(int, input().split())\nmoves = list(map(int, input().split()))\nheaps = list(map(int, input().split()))\n',
      cppStarter: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int m, n;
    cin >> m >> n;
    vector<int> moves(m), heaps(n);
    for (auto& s : moves) cin >> s;
    for (auto& h : heaps) cin >> h;
}
`
    }
  ]
}
