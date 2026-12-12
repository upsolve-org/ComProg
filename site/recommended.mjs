// Curated Codeforces training problems per chapter, enriched at build time
// with exact titles, ratings, tags, and solved counts from codeforces-problems.json.

export const recommendedByChapter = {
  '00_General_Advice_and_Practice': {
    cfTag: 'implementation',
    subtitle: 'Build fast-I/O fluency and bug-free submission habits on classic Division 2 A problems.',
    problems: [
      { id: '4A', note: 'python_cp_guide', topic: 'Conditionals & parity', tier: 'Foundation', why: 'Classic warm-up testing edge cases like n = 2.' },
      { id: '71A', note: 'python_cp_guide', topic: 'String formatting & loops', tier: 'Foundation', why: 'Practice reading T test cases and formatting output cleanly.' },
      { id: '231A', note: 'python_cp_guide', topic: 'Counting & multi-line input', tier: 'Foundation', why: 'Fast row-by-row integer parsing and summation.' },
      { id: '282A', note: 'python_cp_guide', topic: 'String inspection', tier: 'Foundation', why: 'Simple state simulation across operations.' },
      { id: '158A', note: 'codeforces_platform_guide', topic: 'Threshold filtering', tier: 'Core', why: 'Combines 1-indexed array lookup with a positivity guard.' },
      { id: '1A', note: 'contest_strategy_and_debugging', topic: 'Ceiling division and overflow', tier: 'Foundation', why: 'The answer does not fit in 32 bits. Check the largest input before you submit.' },
      { id: '50A', note: 'contest_strategy_and_debugging', topic: 'Find the formula first', tier: 'Foundation', why: 'Work small boards out on paper, then write one line.' },
      { id: '119A', note: 'contest_strategy_and_debugging', topic: 'Careful simulation', tier: 'Foundation', why: 'Follow the rules exactly and decide who cannot make the last move.' },
      { id: '1335A', note: 'contest_strategy_and_debugging', topic: 'Small cases', tier: 'Foundation', why: 'List the answers for small n and the edge cases become clear.' },
      { id: '118A', note: 'contest_strategy_and_debugging', topic: 'Reading the statement', tier: 'Foundation', why: 'The list of vowels in the statement is longer than you expect.' }
    ]
  },
  '01_Foundations_and_Complexity': {
    cfTag: 'implementation',
    subtitle: 'Master O(1) prefix-sum queries, difference arrays, and hash-map prefix counting.',
    problems: [
      { id: '1742A', note: 'fast_io_and_templates', topic: 'Reading many tests', tier: 'Foundation', why: 'Read T tests fast and print one answer per line.' },
      { id: '363B', note: 'prefix_sums_and_diff_arrays', topic: 'Prefix sums / fixed window', tier: 'Foundation', why: 'Direct application of O(n) cumulative sums to find the minimum k-span.' },
      { id: '433B', note: 'prefix_sums_and_diff_arrays', topic: 'Static range sum queries', tier: 'Foundation', why: 'Build two prefix-sum arrays (original and sorted) to answer 10⁵ queries.' },
      { id: '295A', note: 'prefix_sums_and_diff_arrays', topic: 'Difference arrays (nested)', tier: 'Core', why: 'Apply a difference array to operations, then a second difference array to the elements.' },
      { id: '816B', note: 'prefix_sums_and_diff_arrays', topic: 'Difference array + prefix sum', tier: 'Core', why: 'Convert range increments into admissibility counts in O(N + Q).' },
      { id: '1398C', note: 'prefix_sums_and_diff_arrays', topic: 'Prefix sum + hash map', tier: 'Challenge', why: 'Rewrite sum(l..r) = r - l + 1 into P[r] - r = P[l-1] - (l-1).' },
      { id: '431B', note: 'complete_search_and_backtracking', topic: 'All orders', tier: 'Foundation', why: 'Only 120 orders exist, so score every one.' },
      { id: '1097B', note: 'complete_search_and_backtracking', topic: 'All sign choices', tier: 'Foundation', why: 'Turn each angle left or right and check the total modulo 360.' },
      { id: '550B', note: 'complete_search_and_backtracking', topic: 'All subsets', tier: 'Core', why: 'Try every set of problems and test its sum and its spread.' },
      { id: '244B', note: 'complete_search_and_backtracking', topic: 'Recursive generation', tier: 'Challenge', why: 'Build only the numbers that use two digits instead of testing every number.' }
    ]
  },
  '02_Binary_and_Ternary_Search': {
    cfTag: 'binary search',
    subtitle: 'Progress from bisect lookups to binary search on the answer and unimodal ternary search.',
    problems: [
      { id: '706B', note: 'binary_search_templates', topic: 'Upper bound (bisect_right)', tier: 'Foundation', why: 'Sort prices and count affordable shops per query in O(log n).' },
      { id: '474B', note: 'binary_search_templates', topic: 'Prefix sums + lower bound', tier: 'Foundation', why: 'Locate which pile contains worm q using bisect_left on cumulative totals.' },
      { id: '1613C', note: 'binary_search_templates', topic: 'Binary search on the answer', tier: 'Core', why: 'Monotonic damage check: find the smallest poison duration k.' },
      { id: '1201C', note: 'binary_search_templates', topic: 'Binary search on median', tier: 'Core', why: 'Check whether raising all right-half elements to target M fits within k operations.' },
      { id: '1355E', note: 'ternary_search', topic: 'Ternary search on convex cost', tier: 'Challenge', why: 'Minimize convex brick-moving cost over target height H using ternary search.' },
      { id: '439D', note: 'ternary_search', topic: 'Ternary search on integers', tier: 'Core', why: 'The total cost falls and then rises as the target level moves.' }
    ]
  },
  '03_Two_Pointers_and_Sliding_Window': {
    cfTag: 'two pointers',
    subtitle: 'Practice opposite-end convergence, variable-length sliding windows, and frequency windows.',
    problems: [
      { id: '381A', note: 'two_pointers_templates', topic: 'Opposite-end two pointers', tier: 'Foundation', why: 'Maintain left and right pointers greedily picking the larger exposed card.' },
      { id: '6C', note: 'two_pointers_templates', topic: 'Two pointers from both ends', tier: 'Foundation', why: 'Advance whichever side is behind in time until the pointers meet.' },
      { id: '1341B', note: 'sliding_window_templates', topic: 'Fixed-size sliding window', tier: 'Foundation', why: 'Slide a k-window counting strictly interior peaks in O(n).' },
      { id: '279B', note: 'sliding_window_templates', topic: 'Variable sliding window', tier: 'Core', why: 'Classic longest subarray with sum ≤ t using monotonic L and R.' },
      { id: '676C', note: 'sliding_window_templates', topic: 'Sliding window with budget k', tier: 'Core', why: 'Find the longest substring with at most k mismatched characters.' },
      { id: '701C', note: 'sliding_window_templates', topic: 'Minimum covering window', tier: 'Challenge', why: 'Shrink L whenever the window contains every distinct character type.' }
    ]
  },
  '04_Sorting_and_Greedy': {
    cfTag: 'greedy',
    subtitle: 'Train custom sort keys, interval sweeps, exchange arguments, and regret greedy with heaps.',
    problems: [
      { id: '160A', note: 'greedy_templates', topic: 'Sorting + greedy prefix', tier: 'Foundation', why: 'Sort descending and take the fewest coins exceeding half the total.' },
      { id: '230A', note: 'sorting_and_custom_keys', topic: 'Custom key sorting', tier: 'Foundation', why: 'Sort dragons by strength ascending so bonus power accumulates early.' },
      { id: '492B', note: 'sorting_and_custom_keys', topic: 'Gap sweep after sorting', tier: 'Core', why: 'Compute maximum interior half-gap plus boundary distances.' },
      { id: '1343C', note: 'greedy_templates', topic: 'Greedy block partitioning', tier: 'Core', why: 'Pick the maximum element from every maximal same-sign contiguous block.' },
      { id: '1526C2', note: 'greedy_templates', topic: 'Regret greedy with min-heap', tier: 'Challenge', why: 'Take every potion and pop the most negative one from a min-heap whenever health < 0.' }
    ]
  },
  '05_Data_Structures': {
    cfTag: 'data structures',
    subtitle: 'Apply DSU, Segment Trees, Fenwick Trees (BIT), and Monotonic Stacks to real contest tasks.',
    problems: [
      { id: '1167C', note: 'dsu_disjoint_set_union', topic: 'DSU component sizes', tier: 'Foundation', why: 'Union members of each group and report sz[find(i)] in O(α(n)).' },
      { id: '339D', note: 'segment_tree', topic: 'Segment tree point update', tier: 'Core', why: 'Alternating OR / XOR merge up a binary segment tree.' },
      { id: '25D', note: 'dsu_disjoint_set_union', topic: 'DSU cycle & bridge wiring', tier: 'Core', why: 'Collect redundant cycle edges with DSU and reconnect components.' },
      { id: '61E', note: 'fenwick_tree', topic: 'Fenwick tree inversion triples', tier: 'Challenge', why: 'Coordinate-compress values and count greater-left × smaller-right with two BITs.' },
      { id: '1042D', note: 'ordered_set_python', topic: 'Order statistics on prefix sums', tier: 'Challenge', why: 'Count earlier prefix sums above P[r] − t while inserting new ones.' },
      { id: '1679C', note: 'fenwick_tree', topic: 'Counts with a Fenwick tree', tier: 'Core', why: 'Keep a count per row and column, and ask whether a whole range is covered.' },
      { id: '547B', note: 'monotonic_stack_and_queue', topic: 'Monotonic stack / DSU spans', tier: 'Challenge', why: 'Find each element’s maximal minimum-value span using nearest smaller neighbors.' },
      { id: '1547F', note: 'sparse_table', topic: 'Range GCD', tier: 'Core', why: 'Binary search the window length and ask for the GCD of each window.' },
      { id: '514D', note: 'sparse_table', topic: 'Range maximum', tier: 'Core', why: 'Extend a window while the sum of its maximums stays within the budget.' },
      { id: '359D', note: 'sparse_table', topic: 'Minimum equals GCD', tier: 'Core', why: 'One element divides the whole range exactly when the minimum equals the GCD.' },
      { id: '475D', note: 'sparse_table', topic: 'How range GCDs change', tier: 'Challenge', why: 'With a fixed left end, the GCD takes only a few different values.' },
      { id: '242E', note: 'lazy_segment_tree', topic: 'Range XOR and sum', tier: 'Core', why: 'Keep one tree per bit. A flip turns a count c into length − c.' },
      { id: '52C', note: 'lazy_segment_tree', topic: 'Range add and minimum', tier: 'Core', why: 'Split a circular range into two ordinary ones.' },
      { id: '558E', note: 'lazy_segment_tree', topic: 'Sorting a range', tier: 'Challenge', why: 'Keep one tree per letter and sort with range assignments.' },
      { id: '813E', note: 'persistent_segment_tree', topic: 'Online range counting', tier: 'Core', why: 'Count positions in a range whose k-th previous equal type lies before l.' },
      { id: '840D', note: 'persistent_segment_tree', topic: 'Frequent values in a range', tier: 'Challenge', why: 'Subtract two versions and go down only into children with enough elements.' },
      { id: '1422F', note: 'persistent_segment_tree', topic: 'Range LCM online', tier: 'Challenge', why: 'Store a version per left or right end and multiply only the new prime powers.' },
      { id: '863D', note: 'treap', topic: 'Reverse and shift a range', tier: 'Foundation', why: 'A direct use of split and merge. Walking backward from each query also works.' },
      { id: '847D', note: 'treap', topic: 'A changing ordered set', tier: 'Core', why: 'As the end point moves right, drop the bowls that no longer fit in the time.' },
      { id: '702F', note: 'treap', topic: 'Lazy updates on a treap', tier: 'Challenge', why: 'Split by money, subtract the price, and reinsert the few buyers that overlap.' }
    ]
  },
  '06_Dynamic_Programming': {
    cfTag: 'dp',
    subtitle: 'Build mastery across 1D transitions, knapsack, grid/state DP, interval DP, and SOS/bitmask DP.',
    problems: [
      { id: '189A', note: '01_knapsack_and_subsets', topic: 'Unbounded 1D knapsack', tier: 'Foundation', why: 'Maximize pieces of lengths a, b, c summing to exactly n.' },
      { id: '1195C', note: 'grid_and_paths_dp', topic: '2-row state machine DP', tier: 'Core', why: 'Track best total ending in row 0, row 1, or skipping column i.' },
      { id: '429B', note: 'grid_and_paths_dp', topic: 'Grid DP from four corners', tier: 'Core', why: 'Build four path tables, then try every meeting cell.' },
      { id: '455A', note: '01_knapsack_and_subsets', topic: 'Frequency house-robber DP', tier: 'Core', why: 'Aggregate counts by value and choose take(v) vs skip(v).' },
      { id: '4D', note: 'lis_and_lcs', topic: 'Longest chain of envelopes', tier: 'Core', why: 'An increasing subsequence on pairs, with the chain printed.' },
      { id: '607B', note: 'interval_and_range_dp', topic: 'Interval DP on palindromes', tier: 'Challenge', why: 'Merge matching endpoints s[l] == s[r] or split at every k ∈ [l, r).' },
      { id: '1092F', note: 'tree_dp', topic: 'Rerooting', tier: 'Challenge', why: 'Compute the weighted distance sum for one root, then move the root along each edge.' },
      { id: '165E', note: 'bitmask_dp', topic: 'Bitmask / SOS DP', tier: 'Challenge', why: 'Propagate submask witnesses across 22-bit masks in O(B · 2ᴮ).' },
      { id: '580D', note: 'bitmask_dp', topic: 'Subset and last item', tier: 'Core', why: 'dp[set][last] with a bonus for certain neighboring pairs.' },
      { id: '1036C', note: 'digit_dp', topic: 'At most three nonzero digits', tier: 'Foundation', why: 'The state is the position, the count so far and the tight flag.' },
      { id: '628D', note: 'digit_dp', topic: 'Remainder as state', tier: 'Core', why: 'Keep the remainder modulo m and fix the digit at every even position.' },
      { id: '1073E', note: 'digit_dp', topic: 'Sum, not only count', tier: 'Core', why: 'Return both how many numbers there are and their total.' },
      { id: '55D', note: 'digit_dp', topic: 'Shrinking the state', tier: 'Challenge', why: 'Keep the number modulo 2520 and the LCM of its digits.' },
      { id: '185A', note: 'matrix_exponentiation', topic: 'A two-state recurrence', tier: 'Foundation', why: 'Count the triangles that point up and down after n years.' },
      { id: '222E', note: 'matrix_exponentiation', topic: 'Paths of fixed length', tier: 'Core', why: 'Allowed pairs form a matrix. Its power counts the strings.' },
      { id: '1117D', note: 'matrix_exponentiation', topic: 'Linear recurrence', tier: 'Core', why: 'f(n) = f(n − 1) + f(n − m) with m up to 100.' },
      { id: '954F', note: 'matrix_exponentiation', topic: 'A matrix per segment', tier: 'Challenge', why: 'The blocked rows change only at a few places, so use one power between each.' },
      { id: '319C', note: 'dp_optimizations', topic: 'Convex hull trick', tier: 'Core', why: 'The slopes are already sorted, so keep the lines in a deque.' },
      { id: '1083E', note: 'dp_optimizations', topic: 'Sort, then lines', tier: 'Core', why: 'Nested rectangles are excluded, so sorting by x also sorts y.' },
      { id: '868F', note: 'dp_optimizations', topic: 'Divide and conquer DP', tier: 'Challenge', why: 'Move two pointers to keep the cost of the current segment.' },
      { id: '321E', note: 'dp_optimizations', topic: 'Monotone split points', tier: 'Challenge', why: 'The best split never moves left as the prefix grows.' }
    ]
  },
  '07_Graph_Algorithms': {
    cfTag: 'graphs',
    subtitle: 'Practice BFS state graphs, Kahn’s topological sort, Dijkstra, MST, and Tarjan bridges.',
    problems: [
      { id: '520B', note: 'graph_traversal_bfs_dfs', topic: 'BFS shortest path on states', tier: 'Foundation', why: 'Model ×2 and −1 operations as unweighted directed edges.' },
      { id: '1829E', note: 'graph_traversal_bfs_dfs', topic: 'Flood fill on a grid', tier: 'Foundation', why: 'Visit each connected lake once and add up its depths.' },
      { id: '510C', note: 'topological_sort', topic: 'Topological sort (Kahn’s)', tier: 'Core', why: 'Extract character ordering constraints from adjacent words and detect cycles.' },
      { id: '295B', note: 'shortest_path_bellman_floyd', topic: 'Floyd–Warshall in reverse', tier: 'Challenge', why: 'Add deleted vertices back one at a time and use each as the middle vertex.' },
      { id: '20C', note: 'shortest_path_dijkstra', topic: 'Dijkstra + path reconstruction', tier: 'Core', why: 'Standard priority-queue Dijkstra with parent pointers on 10⁵ vertices.' },
      { id: '1245D', note: 'minimum_spanning_tree', topic: 'MST with super-source node', tier: 'Challenge', why: 'Model power stations as edges from virtual node 0 and run Kruskal/Prim.' },
      { id: '118E', note: 'bridges_and_articulation_points', topic: 'Bridges & DFS tree orientation', tier: 'Challenge', why: 'A connected graph has a strongly connected orientation iff it has zero bridges.' },
      { id: '427C', note: 'strongly_connected_components', topic: 'One value per component', tier: 'Foundation', why: 'Pay the cheapest cost in each component and multiply the number of ways.' },
      { id: '999E', note: 'strongly_connected_components', topic: 'The component graph', tier: 'Core', why: 'Count components with no incoming edge, apart from the capital.' },
      { id: '1213F', note: 'strongly_connected_components', topic: 'Equal groups', tier: 'Core', why: 'Positions in one component must share a letter. The order of components gives the rest.' },
      { id: '22E', note: 'strongly_connected_components', topic: 'Make it strongly connected', tier: 'Challenge', why: 'Join the ends and starts of components with the fewest new edges.' },
      { id: '267B', note: 'euler_paths', topic: 'Euler path', tier: 'Core', why: 'Numbers are vertices and dominoes are edges.' },
      { id: '723E', note: 'euler_paths', topic: 'Fixing odd degrees', tier: 'Core', why: 'Join odd vertices to a helper vertex, then direct edges along circuits.' },
      { id: '508D', note: 'euler_paths', topic: 'Directed Euler path', tier: 'Challenge', why: 'Each three-letter piece is an edge between two pairs of letters.' },
      { id: '1361C', note: 'euler_paths', topic: 'Euler circuit on low bits', tier: 'Challenge', why: 'Try each k and build a graph on the last k bits.' },
      { id: '546E', note: 'max_flow_and_matching', topic: 'Flow with supplies', tier: 'Core', why: 'Split each city into a before and an after vertex.' },
      { id: '498C', note: 'max_flow_and_matching', topic: 'Flow per prime', tier: 'Core', why: 'Pairs always join an odd and an even index, so the graph is bipartite.' },
      { id: '387D', note: 'max_flow_and_matching', topic: 'Matching', tier: 'Core', why: 'Try every centre and find the largest matching among the other vertices.' },
      { id: '653D', note: 'max_flow_and_matching', topic: 'Flow and binary search', tier: 'Challenge', why: 'Search on the weight of one bear. Each road then carries a whole number of bears.' },
      { id: '1082G', note: 'max_flow_and_matching', topic: 'Minimum cut', tier: 'Challenge', why: 'Choosing an edge forces its two vertices, which is a closure problem.' },
      { id: '813F', note: 'offline_dynamic_connectivity', topic: 'DSU with parity', tier: 'Core', why: 'Store the colour relative to the parent and undo unions when you leave a node.' },
      { id: '1140F', note: 'offline_dynamic_connectivity', topic: 'Rows and columns', tier: 'Challenge', why: 'Each component contributes its rows times its columns.' },
      { id: '576E', note: 'offline_dynamic_connectivity', topic: 'One DSU per colour', tier: 'Challenge', why: 'Decide each query at its leaf, then add the edge for the time that follows.' }
    ]
  },
  '08_Trees_and_LCA': {
    cfTag: 'trees',
    subtitle: 'Combine DFS subtree aggregation, Euler tour flattening, and binary lifting LCA.',
    problems: [
      { id: '580C', note: 'tree_basics_and_euler_tour', topic: 'Rooted tree DFS', tier: 'Foundation', why: 'Pass consecutive-obstacle count down from root to leaves.' },
      { id: '1676G', note: 'tree_basics_and_euler_tour', topic: 'Subtree totals', tier: 'Foundation', why: 'Add up black and white vertices from the leaves to the root.' },
      { id: '1336A', note: 'tree_basics_and_euler_tour', topic: 'Subtree size & depth greedy', tier: 'Core', why: 'Compute depth[u] − (subtree[u] − 1) in one post-order DFS.' },
      { id: '191C', note: 'binary_lifting_lca', topic: 'LCA + tree difference array', tier: 'Challenge', why: 'Add +1 at u, +1 at v, −2 at LCA(u, v) and accumulate bottom-up.' },
      { id: '383C', note: 'tree_basics_and_euler_tour', topic: 'Euler tour + Fenwick tree', tier: 'Challenge', why: 'Flatten subtrees to [tin[u], tout[u]] for alternating-sign range updates.' },
      { id: '1304E', note: 'binary_lifting_lca', topic: 'LCA tree path distances', tier: 'Challenge', why: 'Check parity and shortest distances with and without an added shortcut edge.' },
      { id: '343D', note: 'heavy_light_decomposition', topic: 'Subtree and path updates', tier: 'Core', why: 'Fill a subtree as one range and empty a path as several.' },
      { id: '165D', note: 'heavy_light_decomposition', topic: 'Sums on paths', tier: 'Core', why: 'Store each edge at its lower vertex and count the white ones on the path.' },
      { id: '161D', note: 'centroid_decomposition', topic: 'Pairs at distance k', tier: 'Foundation', why: 'Count pairs through each centroid by their depths.' },
      { id: '321C', note: 'centroid_decomposition', topic: 'Centroid depth', tier: 'Core', why: 'The rank of a city is its level in the centroid tree.' },
      { id: '342E', note: 'centroid_decomposition', topic: 'Nearest marked vertex', tier: 'Challenge', why: 'Keep the best distance at every centroid ancestor.' }
    ]
  },
  '09_Mathematics_and_Number_Theory': {
    cfTag: 'number theory',
    subtitle: 'Sharpen GCD bounds, Sieve of Eratosthenes, SPF factorization, combinatorics, and bitmasks.',
    problems: [
      { id: '1370A', note: 'gcd_extended_euclidean', topic: 'GCD observation', tier: 'Foundation', why: 'Prove the maximum pairwise GCD in [1..n] is always floor(n / 2).' },
      { id: '1420B', note: 'bitwise_operations', topic: 'Bitwise MSB grouping', tier: 'Foundation', why: 'Two numbers satisfy (a & b) ≥ (a ^ b) iff they share the same highest set bit.' },
      { id: '230B', note: 'primes_and_sieve', topic: 'Sieve of Eratosthenes', tier: 'Core', why: 'A number has exactly 3 divisors iff it is the square of a prime.' },
      { id: '154B', note: 'primes_and_sieve', topic: 'SPF prime factorization', tier: 'Challenge', why: 'Track active prime factors in O(log n) per activation/deactivation.' },
      { id: '300C', note: 'modular_arithmetic_and_combinatorics', topic: 'Modular factorials & nCr', tier: 'Challenge', why: 'Precompute fact[] and inv_fact[] mod 10⁹+7 to sum valid digit counts.' },
      { id: '1056B', note: 'divisor_block_sums', topic: 'Counting by remainder', tier: 'Foundation', why: 'Only the remainders modulo m matter, so count pairs of them.' },
      { id: '1485C', note: 'divisor_block_sums', topic: 'Square-root argument', tier: 'Core', why: 'The quotient k satisfies k² < x, so try every k.' },
      { id: '616E', note: 'divisor_block_sums', topic: 'Blocks of equal quotient', tier: 'Core', why: 'Write n mod i as n − i · ⌊n / i⌋ and sum each block at once.' },
      { id: '687B', note: 'chinese_remainder_and_lucas', topic: 'When remainders are enough', tier: 'Foundation', why: 'You can find x mod k exactly when k divides the LCM of the given moduli.' },
      { id: '1500B', note: 'chinese_remainder_and_lucas', topic: 'Two cycles', tier: 'Core', why: 'Find each day on which the colours match, then search on the day.' },
      { id: '338D', note: 'chinese_remainder_and_lucas', topic: 'Combine congruences', tier: 'Challenge', why: 'The row is an LCM and the column solves a system of congruences.' },
      { id: '659D', note: 'geometry_basics', topic: 'Turn direction', tier: 'Foundation', why: 'The sign of the cross product tells a left turn from a right one.' },
      { id: '166B', note: 'geometry_basics', topic: 'Point in convex polygon', tier: 'Core', why: 'Binary search the wedge, then compare with one edge.' },
      { id: '598C', note: 'geometry_basics', topic: 'Sorting by angle', tier: 'Core', why: 'Sort with integers. Doubles need care when two angles are almost equal.' },
      { id: '1284E', note: 'geometry_basics', topic: 'Angular sweep', tier: 'Challenge', why: 'Around each point, count the groups that lie in one half-plane.' },
      { id: '1523D', note: 'floating_point_and_randomness', topic: 'Pick a random person', tier: 'Core', why: 'A random person is in the answer group with probability at least 1/2.' },
      { id: '1746F', note: 'floating_point_and_randomness', topic: 'Random subsets of values', tier: 'Challenge', why: 'Count a random half of the values. A wrong range fails about half the checks.' },
      { id: '364D', note: 'floating_point_and_randomness', topic: 'Pick a random element', tier: 'Challenge', why: 'With probability 1/2 the answer divides the element you picked.' }
    ]
  },
  '10_String_Algorithms': {
    cfTag: 'strings',
    subtitle: 'Master KMP prefix borders, Z-algorithm, double rolling hashes, and binary XOR tries.',
    problems: [
      { id: '126B', note: 'kmp_prefix_function', topic: 'KMP / Z-function borders', tier: 'Core', why: 'Find the longest prefix that is also a suffix and appears in the middle.' },
      { id: '271D', note: 'polynomial_rolling_hash', topic: 'Double rolling hash', tier: 'Core', why: 'Hash all valid substrings with ≤ k bad characters into a set.' },
      { id: '471D', note: 'kmp_prefix_function', topic: 'KMP on difference arrays', tier: 'Core', why: 'Run linear-time KMP on adjacent height differences.' },
      { id: '706D', note: 'trie_prefix_tree', topic: 'Binary XOR Trie', tier: 'Challenge', why: 'Maintain a 30-bit Trie supporting insert, delete, and max-XOR queries.' },
      { id: '432D', note: 'z_algorithm', topic: 'Z-function + prefix counts', tier: 'Challenge', why: 'Count occurrences of every prefix-suffix border in O(n).' },
      { id: '1800G', note: 'set_and_tree_hashing', topic: 'Hash of a subtree', tier: 'Core', why: 'Two subtrees are equal when their child hashes match as multisets.' },
      { id: '1418G', note: 'set_and_tree_hashing', topic: 'Counts modulo 3', tier: 'Challenge', why: 'Give each value a random number and compare prefix hashes of the counts.' },
      { id: '1175F', note: 'set_and_tree_hashing', topic: 'XOR hash of a permutation', tier: 'Challenge', why: 'Compare a range XOR with the XOR of the hashes of 1 to its length.' }
    ]
  },
  '11_Advanced_and_Niche_Techniques': {
    cfTag: 'games',
    subtitle: 'Tackle constructive permutations, Mo’s offline square-root queries, and Nim/Grundy games.',
    problems: [
      { id: '1382B', note: 'game_theory_nim', topic: 'Game theory / Nim prefix', tier: 'Foundation', why: 'Analyze forced 1-stone moves before the first pile with > 1 stone.' },
      { id: '1352G', note: 'constructive_algorithms', topic: 'Constructive parity zigzag', tier: 'Core', why: 'Interleave odd ascending and even descending with a 2-element swap.' },
      { id: '1194D', note: 'game_theory_nim', topic: 'Grundy period analysis', tier: 'Core', why: 'Discover the periodic P/N-state pattern modulo k + 1.' },
      { id: '86D', note: 'mo_algorithm_and_sqrt_decomp', topic: 'Mo’s algorithm (O(1) add/rem)', tier: 'Challenge', why: 'Maintain sum(cnt[x]² · x) across 2·10⁵ offline range queries.' },
      { id: '617E', note: 'mo_algorithm_and_sqrt_decomp', topic: 'Mo’s algorithm + prefix XOR', tier: 'Challenge', why: 'Count pairs with P[r] ^ P[l-1] = k inside the sliding Mo window.' },
      { id: '87C', note: 'sprague_grundy', topic: 'Splitting a pile', tier: 'Foundation', why: 'The Grundy number of a move is the XOR of the new piles.' },
      { id: '768E', note: 'sprague_grundy', topic: 'A pattern from brute force', tier: 'Core', why: 'Compute small Grundy numbers with bitmasks, then read off the rule.' },
      { id: '850C', note: 'sprague_grundy', topic: 'One game per prime', tier: 'Core', why: 'Keep the exponents of each prime as a bitmask and solve it by recursion.' },
      { id: '603C', note: 'sprague_grundy', topic: 'Large piles', tier: 'Challenge', why: 'The Grundy numbers repeat after a few values, so large ones follow a rule.' }
    ]
  }
}
