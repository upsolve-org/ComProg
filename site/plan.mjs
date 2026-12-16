// The training plan: which lessons to take in which order, and what each quiz question checks.
// Notes are named as in the Python course; `cppNotes` gives the C++ file where it differs.
// A lesson's drills come from assessments.mjs and its problems from recommended.mjs.

export const cppNotes = { python_cp_guide: 'cpp_cp_guide', ordered_set_python: 'ordered_set_pbds' }

export const stages = [
  {
    title: 'First accepted solutions', from: 0, aim: '800 to 1200',
    goal: 'Read input fast, estimate the cost of an idea, and solve problems A and B of a Div. 3 or Div. 4 round.',
    notes: ['python_cp_guide', 'codeforces_platform_guide', 'contest_strategy_and_debugging', 'fast_io_and_templates', 'prefix_sums_and_diff_arrays',
      'sorting_and_custom_keys', 'greedy_templates', 'two_pointers_templates']
  },
  {
    title: 'Core patterns', from: 1200, aim: '1200 to 1500',
    goal: 'See the pattern behind a problem: search on the answer, a moving window, a graph walk, a little number theory.',
    notes: ['binary_search_templates', 'sliding_window_templates', 'complete_search_and_backtracking', 'gcd_extended_euclidean', 'primes_and_sieve',
      'bitwise_operations', 'graph_traversal_bfs_dfs', 'dsu_disjoint_set_union', 'constructive_algorithms']
  },
  {
    title: 'Thinking in states', from: 1400, aim: '1400 to 1700',
    goal: 'Find the state of a dynamic program, work on trees, and count under a modulus.',
    notes: ['01_knapsack_and_subsets', 'grid_and_paths_dp', 'lis_and_lcs', 'topological_sort', 'tree_basics_and_euler_tour',
      'modular_arithmetic_and_combinatorics', 'divisor_block_sums', 'ternary_search', 'game_theory_nim']
  },
  {
    title: 'Heavier tools', from: 1600, aim: '1600 to 1900',
    goal: 'Answer many queries quickly, find shortest paths, and compare strings in linear time.',
    notes: ['fenwick_tree', 'segment_tree', 'monotonic_stack_and_queue', 'shortest_path_dijkstra', 'minimum_spanning_tree',
      'polynomial_rolling_hash', 'kmp_prefix_function', 'ordered_set_python', 'sparse_table', 'bitmask_dp',
      'matrix_exponentiation', 'strongly_connected_components']
  },
  {
    title: 'Expert topics', from: 1900, aim: '1900 and up',
    goal: 'Combine two ideas in one solution, and know the special tool when nothing simpler fits.',
    notes: ['interval_and_range_dp', 'tree_dp', 'binary_lifting_lca', 'shortest_path_bellman_floyd',
      'bridges_and_articulation_points', 'z_algorithm', 'trie_prefix_tree', 'mo_algorithm_and_sqrt_decomp',
      'digit_dp', 'geometry_basics', 'sprague_grundy', 'chinese_remainder_and_lucas', 'lazy_segment_tree', 'euler_paths',
      'max_flow_and_matching']
  },
  {
    title: 'Olympiad finals', from: 2200, aim: '2200 and up',
    goal: 'The advanced NOI.PH topics: query paths in a tree, keep old versions of a structure, and speed up a slow DP.',
    notes: ['heavy_light_decomposition', 'centroid_decomposition', 'set_and_tree_hashing', 'dp_optimizations',
      'persistent_segment_tree', 'treap', 'offline_dynamic_connectivity', 'floating_point_and_randomness']
  }
]

// Titles shown in the course; the files keep their own headings for Obsidian.
export const noteTitles = {
  python_cp_guide: 'Python for contests',
  cpp_cp_guide: 'C++20 for contests',
  codeforces_platform_guide: 'How Codeforces works',
  fast_io_and_templates: 'Fast input and output',
  prefix_sums_and_diff_arrays: 'Prefix sums and difference arrays',
  binary_search_templates: 'Binary search',
  ternary_search: 'Ternary search',
  two_pointers_templates: 'Two pointers',
  sliding_window_templates: 'Sliding windows',
  sorting_and_custom_keys: 'Sorting with custom keys',
  greedy_templates: 'Greedy algorithms',
  dsu_disjoint_set_union: 'Disjoint set union',
  fenwick_tree: 'Fenwick tree',
  segment_tree: 'Segment tree',
  monotonic_stack_and_queue: 'Monotonic stack and queue',
  ordered_set_python: 'Ordered sets in Python',
  ordered_set_pbds: 'Ordered sets in C++',
  '01_knapsack_and_subsets': 'Knapsack and subset sums',
  grid_and_paths_dp: 'DP on grids',
  lis_and_lcs: 'LIS, LCS and edit distance',
  interval_and_range_dp: 'Interval DP',
  tree_dp: 'DP on trees',
  bitmask_dp: 'Bitmask DP',
  graph_traversal_bfs_dfs: 'BFS and DFS',
  topological_sort: 'Topological sort',
  shortest_path_dijkstra: 'Dijkstra',
  shortest_path_bellman_floyd: 'Bellman–Ford and Floyd–Warshall',
  minimum_spanning_tree: 'Minimum spanning trees',
  bridges_and_articulation_points: 'Bridges and cut vertices',
  tree_basics_and_euler_tour: 'Tree basics and Euler tours',
  binary_lifting_lca: 'Binary lifting and LCA',
  gcd_extended_euclidean: 'GCD and modular inverses',
  primes_and_sieve: 'Primes and sieves',
  modular_arithmetic_and_combinatorics: 'Modular arithmetic and counting',
  bitwise_operations: 'Bit operations and XOR',
  polynomial_rolling_hash: 'Rolling hashes',
  kmp_prefix_function: 'KMP prefix function',
  z_algorithm: 'Z-algorithm',
  trie_prefix_tree: 'Tries',
  constructive_algorithms: 'Constructive problems',
  mo_algorithm_and_sqrt_decomp: 'Mo’s algorithm and square-root blocks',
  game_theory_nim: 'Games and Nim',
  contest_strategy_and_debugging: 'Contest strategy and debugging',
  complete_search_and_backtracking: 'Complete search and backtracking',
  geometry_basics: 'Geometry with vectors',
  floating_point_and_randomness: 'Floating point and randomness',
  chinese_remainder_and_lucas: 'Chinese remainders and Lucas',
  divisor_block_sums: 'Sums over divisors and quotients',
  strongly_connected_components: 'Strongly connected components',
  euler_paths: 'Euler paths and circuits',
  max_flow_and_matching: 'Network flow and matching',
  offline_dynamic_connectivity: 'Connectivity when edges come and go',
  heavy_light_decomposition: 'Heavy-light decomposition',
  centroid_decomposition: 'Centroid decomposition',
  matrix_exponentiation: 'Matrix exponentiation',
  digit_dp: 'Digit DP',
  dp_optimizations: 'Faster DP transitions',
  sparse_table: 'Sparse tables',
  lazy_segment_tree: 'Segment tree with lazy updates',
  persistent_segment_tree: 'Persistent segment trees',
  treap: 'Treaps',
  sprague_grundy: 'Grundy numbers',
  set_and_tree_hashing: 'Hashing sets and trees',
  noi_training_map: 'NOI.PH training map',
  codeforces_catalog_full: 'Topic catalog',
  practice_examples: 'Worked examples',
  practice_problems: 'Worked problems'
}

// Quiz question -> the lesson it checks, per chapter, in the order of quizzes.mjs and quizzes-cpp.mjs.
export const quizNotes = {
  python: [
    ['python_cp_guide', 'codeforces_platform_guide', 'python_cp_guide', 'contest_strategy_and_debugging', 'codeforces_platform_guide', 'contest_strategy_and_debugging', 'python_cp_guide', 'codeforces_platform_guide', 'contest_strategy_and_debugging'],
    ['prefix_sums_and_diff_arrays', 'prefix_sums_and_diff_arrays', 'fast_io_and_templates', 'complete_search_and_backtracking', 'fast_io_and_templates', 'complete_search_and_backtracking', 'fast_io_and_templates', 'prefix_sums_and_diff_arrays', 'complete_search_and_backtracking'],
    ['binary_search_templates', 'binary_search_templates', 'ternary_search', 'ternary_search', 'binary_search_templates', 'ternary_search'],
    ['sliding_window_templates', 'sliding_window_templates', 'two_pointers_templates', 'two_pointers_templates', 'two_pointers_templates', 'sliding_window_templates'],
    ['greedy_templates', 'sorting_and_custom_keys', 'sorting_and_custom_keys', 'greedy_templates', 'sorting_and_custom_keys', 'greedy_templates'],
    ['fenwick_tree', 'dsu_disjoint_set_union', 'monotonic_stack_and_queue', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap', 'dsu_disjoint_set_union', 'fenwick_tree', 'segment_tree', 'segment_tree', 'monotonic_stack_and_queue', 'ordered_set_python', 'ordered_set_python', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap', 'dsu_disjoint_set_union', 'fenwick_tree', 'segment_tree', 'monotonic_stack_and_queue', 'ordered_set_python', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap'],
    ['01_knapsack_and_subsets', 'lis_and_lcs', 'interval_and_range_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations', '01_knapsack_and_subsets', 'grid_and_paths_dp', 'grid_and_paths_dp', 'lis_and_lcs', 'interval_and_range_dp', 'tree_dp', 'tree_dp', 'bitmask_dp', 'bitmask_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations', '01_knapsack_and_subsets', 'grid_and_paths_dp', 'lis_and_lcs', 'interval_and_range_dp', 'tree_dp', 'bitmask_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations'],
    ['graph_traversal_bfs_dfs', 'shortest_path_dijkstra', 'bridges_and_articulation_points', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity', 'graph_traversal_bfs_dfs', 'topological_sort', 'topological_sort', 'shortest_path_dijkstra', 'shortest_path_bellman_floyd', 'shortest_path_bellman_floyd', 'minimum_spanning_tree', 'minimum_spanning_tree', 'bridges_and_articulation_points', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity', 'graph_traversal_bfs_dfs', 'topological_sort', 'shortest_path_dijkstra', 'shortest_path_bellman_floyd', 'minimum_spanning_tree', 'bridges_and_articulation_points', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity'],
    ['tree_basics_and_euler_tour', 'binary_lifting_lca', 'tree_basics_and_euler_tour', 'heavy_light_decomposition', 'centroid_decomposition', 'binary_lifting_lca', 'heavy_light_decomposition', 'centroid_decomposition', 'tree_basics_and_euler_tour', 'binary_lifting_lca', 'heavy_light_decomposition', 'centroid_decomposition'],
    ['primes_and_sieve', 'modular_arithmetic_and_combinatorics', 'bitwise_operations', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness', 'gcd_extended_euclidean', 'gcd_extended_euclidean', 'primes_and_sieve', 'modular_arithmetic_and_combinatorics', 'bitwise_operations', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness', 'gcd_extended_euclidean', 'primes_and_sieve', 'modular_arithmetic_and_combinatorics', 'bitwise_operations', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness'],
    ['kmp_prefix_function', 'polynomial_rolling_hash', 'trie_prefix_tree', 'set_and_tree_hashing', 'polynomial_rolling_hash', 'kmp_prefix_function', 'z_algorithm', 'z_algorithm', 'trie_prefix_tree', 'set_and_tree_hashing', 'polynomial_rolling_hash', 'kmp_prefix_function', 'z_algorithm', 'trie_prefix_tree', 'set_and_tree_hashing'],
    ['game_theory_nim', 'mo_algorithm_and_sqrt_decomp', 'constructive_algorithms', 'sprague_grundy', 'constructive_algorithms', 'mo_algorithm_and_sqrt_decomp', 'game_theory_nim', 'sprague_grundy', 'constructive_algorithms', 'mo_algorithm_and_sqrt_decomp', 'game_theory_nim', 'sprague_grundy'],
    ['codeforces_catalog_full', 'codeforces_catalog_full', 'codeforces_catalog_full']
  ],
  cpp: [
    ['cpp_cp_guide', 'cpp_cp_guide', 'cpp_cp_guide', 'contest_strategy_and_debugging', 'codeforces_platform_guide', 'codeforces_platform_guide', 'contest_strategy_and_debugging', 'codeforces_platform_guide', 'contest_strategy_and_debugging'],
    ['prefix_sums_and_diff_arrays', 'fast_io_and_templates', 'prefix_sums_and_diff_arrays', 'complete_search_and_backtracking', 'fast_io_and_templates', 'complete_search_and_backtracking', 'fast_io_and_templates', 'prefix_sums_and_diff_arrays', 'complete_search_and_backtracking'],
    ['binary_search_templates', 'binary_search_templates', 'ternary_search', 'ternary_search', 'binary_search_templates', 'ternary_search'],
    ['two_pointers_templates', 'sliding_window_templates', 'sliding_window_templates', 'two_pointers_templates', 'two_pointers_templates', 'sliding_window_templates'],
    ['sorting_and_custom_keys', 'greedy_templates', 'sorting_and_custom_keys', 'greedy_templates', 'sorting_and_custom_keys', 'greedy_templates'],
    ['fenwick_tree', 'ordered_set_pbds', 'fenwick_tree', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap', 'dsu_disjoint_set_union', 'dsu_disjoint_set_union', 'segment_tree', 'segment_tree', 'monotonic_stack_and_queue', 'monotonic_stack_and_queue', 'ordered_set_pbds', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap', 'dsu_disjoint_set_union', 'fenwick_tree', 'segment_tree', 'monotonic_stack_and_queue', 'ordered_set_pbds', 'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap'],
    ['01_knapsack_and_subsets', 'bitmask_dp', 'tree_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations', '01_knapsack_and_subsets', 'grid_and_paths_dp', 'grid_and_paths_dp', 'lis_and_lcs', 'lis_and_lcs', 'interval_and_range_dp', 'interval_and_range_dp', 'tree_dp', 'bitmask_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations', '01_knapsack_and_subsets', 'grid_and_paths_dp', 'lis_and_lcs', 'interval_and_range_dp', 'tree_dp', 'bitmask_dp', 'digit_dp', 'matrix_exponentiation', 'dp_optimizations'],
    ['shortest_path_dijkstra', 'shortest_path_dijkstra', 'topological_sort', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity', 'graph_traversal_bfs_dfs', 'graph_traversal_bfs_dfs', 'topological_sort', 'shortest_path_bellman_floyd', 'shortest_path_bellman_floyd', 'minimum_spanning_tree', 'minimum_spanning_tree', 'bridges_and_articulation_points', 'bridges_and_articulation_points', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity', 'graph_traversal_bfs_dfs', 'topological_sort', 'shortest_path_dijkstra', 'shortest_path_bellman_floyd', 'minimum_spanning_tree', 'bridges_and_articulation_points', 'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity'],
    ['tree_basics_and_euler_tour', 'binary_lifting_lca', 'tree_basics_and_euler_tour', 'heavy_light_decomposition', 'centroid_decomposition', 'binary_lifting_lca', 'heavy_light_decomposition', 'centroid_decomposition', 'tree_basics_and_euler_tour', 'binary_lifting_lca', 'heavy_light_decomposition', 'centroid_decomposition'],
    ['primes_and_sieve', 'modular_arithmetic_and_combinatorics', 'modular_arithmetic_and_combinatorics', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness', 'gcd_extended_euclidean', 'gcd_extended_euclidean', 'primes_and_sieve', 'bitwise_operations', 'bitwise_operations', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness', 'gcd_extended_euclidean', 'primes_and_sieve', 'modular_arithmetic_and_combinatorics', 'bitwise_operations', 'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness'],
    ['polynomial_rolling_hash', 'kmp_prefix_function', 'trie_prefix_tree', 'set_and_tree_hashing', 'polynomial_rolling_hash', 'kmp_prefix_function', 'z_algorithm', 'z_algorithm', 'trie_prefix_tree', 'set_and_tree_hashing', 'polynomial_rolling_hash', 'kmp_prefix_function', 'z_algorithm', 'trie_prefix_tree', 'set_and_tree_hashing'],
    ['mo_algorithm_and_sqrt_decomp', 'game_theory_nim', 'game_theory_nim', 'constructive_algorithms', 'sprague_grundy', 'constructive_algorithms', 'mo_algorithm_and_sqrt_decomp', 'sprague_grundy', 'constructive_algorithms', 'mo_algorithm_and_sqrt_decomp', 'game_theory_nim', 'sprague_grundy'],
    ['codeforces_catalog_full', 'codeforces_catalog_full', 'codeforces_catalog_full', 'codeforces_catalog_full', 'codeforces_catalog_full']
  ]
}

// A fixed shuffle per question, so the right answer is not always the first option
// and the order stays the same between visits. Returns the original option indexes.
export function optionOrder(question, count) {
  let seed = 2166136261
  for (const ch of question) seed = Math.imul(seed ^ ch.codePointAt(0), 16777619) >>> 0
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor(seed / 4294967296 * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

// What is left to do for one lesson. `has` answers questions about the learner's progress.
export function topicState(topic, has) {
  const drills = topic.drills.filter(drill => has.drill(drill)).length
  const solved = topic.problems.filter(problem => has.problem(problem.id)).length
  const wanted = Math.min(2, topic.problems.length)
  const seen = has.lesson(topic.note)
  const done = drills === topic.drills.length && solved >= wanted && (seen || topic.drills.length + wanted > 0)
  const drill = topic.drills.find(item => !has.drill(item))
  const problem = topic.problems.find(item => !has.problem(item.id))
  const next = done ? null
    : !seen && !drills && !solved ? { kind: 'lesson' }
      : drill ? { kind: 'drill', drill }
        : { kind: 'problem', problem }
  return { seen, drills, solved, wanted, done, started: seen || drills + solved > 0, next }
}

// The stage that fits a Codeforces rating; without a rating, the first one.
export function stageFor(rating) {
  return Math.max(0, stages.findLastIndex(stage => (rating ?? 0) >= stage.from))
}
