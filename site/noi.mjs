// The NOI.PH training modules and the lessons that teach the same topics.
// Lessons are named as in plan.mjs. `beyond` lists what only the module covers.
export const noiModules = [
  { name: 'Technical Stuff 1 and 2', about: 'C++, recursion and the standard library',
    lessons: ['python_cp_guide', 'fast_io_and_templates', 'ordered_set_python'], beyond: 'the command line, pointers and classes' },
  { name: 'DIST', about: 'Debugging, implementation, strategy and tactics',
    lessons: ['contest_strategy_and_debugging', 'codeforces_platform_guide', 'constructive_algorithms'] },
  { name: 'Algorithms 1', about: 'Analysis, sorting, binary search, brute force and bits',
    lessons: ['fast_io_and_templates', 'sorting_and_custom_keys', 'two_pointers_templates', 'binary_search_templates', 'ternary_search', 'complete_search_and_backtracking', 'bitwise_operations'] },
  { name: 'Backtracking 1', about: 'Complete search', lessons: ['complete_search_and_backtracking'] },
  { name: 'Algorithms 2', about: 'Greedy algorithms and how to prove them', lessons: ['greedy_templates'] },
  { name: 'Algorithms 3', about: 'Floating point and randomized algorithms', lessons: ['floating_point_and_randomness'] },
  { name: 'Data Structures 1', about: 'Stacks, queues, prefix sums and range queries',
    lessons: ['prefix_sums_and_diff_arrays', 'sliding_window_templates', 'monotonic_stack_and_queue', 'fenwick_tree', 'segment_tree', 'sparse_table'], beyond: 'linked lists and hexagonal grids' },
  { name: 'Data Structures 2', about: 'Square-root methods, lazy updates, ancestors, tries and balanced trees',
    lessons: ['mo_algorithm_and_sqrt_decomp', 'lazy_segment_tree', 'binary_lifting_lca', 'trie_prefix_tree', 'treap'], beyond: 'AVL trees' },
  { name: 'Data Structures 3', about: 'Advanced data structures', lessons: ['persistent_segment_tree', 'treap'] },
  { name: 'Persistence', about: 'Persistent data structures', lessons: ['persistent_segment_tree'] },
  { name: 'DP 1', about: 'Introduction to dynamic programming',
    lessons: ['01_knapsack_and_subsets', 'grid_and_paths_dp', 'lis_and_lcs', 'interval_and_range_dp'] },
  { name: 'DP 2', about: 'DP over subsets, trees, graphs and digits',
    lessons: ['bitmask_dp', 'tree_dp', 'topological_sort', 'digit_dp'] },
  { name: 'DP 3', about: 'Harder DP patterns', lessons: ['lis_and_lcs', 'matrix_exponentiation', 'tree_dp'] },
  { name: 'DP 4', about: 'DP optimizations', lessons: ['dp_optimizations'] },
  { name: 'Graphs 1', about: 'Definitions and graph walks',
    lessons: ['graph_traversal_bfs_dfs', 'topological_sort', 'dsu_disjoint_set_union'] },
  { name: 'Graphs 2', about: 'Shortest paths, spanning trees and Euler paths',
    lessons: ['shortest_path_dijkstra', 'shortest_path_bellman_floyd', 'minimum_spanning_tree', 'euler_paths'], beyond: 'planar graphs' },
  { name: 'Spanning Trees', about: 'Minimum-cost spanning trees', lessons: ['dsu_disjoint_set_union', 'minimum_spanning_tree'] },
  { name: 'Graphs 3', about: 'Trees',
    lessons: ['tree_basics_and_euler_tour', 'binary_lifting_lca', 'heavy_light_decomposition', 'centroid_decomposition'], beyond: 'Cartesian trees' },
  { name: 'Graphs 4', about: 'Bridges, cut vertices and strong connectivity',
    lessons: ['bridges_and_articulation_points', 'strongly_connected_components'], beyond: 'cycle finding and block-cut trees' },
  { name: 'Graphs 5', about: 'Dynamic connectivity', lessons: ['offline_dynamic_connectivity'] },
  { name: 'Flow 1', about: 'Network flow', lessons: ['max_flow_and_matching'] },
  { name: 'Math 1', about: 'Divisibility and counting',
    lessons: ['gcd_extended_euclidean', 'primes_and_sieve', 'modular_arithmetic_and_combinatorics'] },
  { name: 'Math 2', about: 'More modular arithmetic and counting',
    lessons: ['modular_arithmetic_and_combinatorics', 'chinese_remainder_and_lucas', 'matrix_exponentiation'], beyond: 'Stirling, Eulerian and partition numbers' },
  { name: 'Geometry 1', about: 'Plane geometry', lessons: ['geometry_basics'] },
  { name: 'Circles and Lines', about: 'Geometry extra', lessons: ['geometry_basics'] },
  { name: 'Hyperbola Techniques', about: 'Number theory extra', lessons: ['divisor_block_sums'] },
  { name: 'Sums on a Triangle', about: 'Number theory extra', lessons: ['divisor_block_sums'] },
  { name: 'Hashing', about: 'Hashing strings, sets and trees', lessons: ['polynomial_rolling_hash', 'set_and_tree_hashing'] },
  { name: 'Game Theory', about: 'Combinatorial games', lessons: ['game_theory_nim', 'sprague_grundy'] }
]

// Lessons that no module covers; the handbook in the same training folder does.
export const outsideNoi = ['kmp_prefix_function', 'z_algorithm']

export const modulesFor = stem => noiModules.filter(module => module.lessons.includes(stem)).map(module => module.name)

// The reference page that lists every module. `find` gives a lesson's link target and title.
export function noiGuide(find) {
  const rows = noiModules.map(({ name, about, lessons, beyond }) =>
    `| **${name}**<br>${about} | ${lessons.map(stem => { const { path, title } = find(stem); return `[[${path}\\|${title}]]` }).join(', ')}${beyond ? `<br>Only in the module: ${beyond}` : ''} |`)
  return `This course covers the topics of the [NOI.PH](https://noi.ph) training modules. If you train with them, use this table to find the lesson that goes with each module.

The lessons here are our own, with their own examples. The modules belong to their authors at NOI.PH. Read them too, because they go deeper and have many exercises.

| Module | Lessons here |
|---|---|
${rows.join('\n')}
`
}
