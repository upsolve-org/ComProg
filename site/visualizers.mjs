// Single source of truth for the UPsolve palette used by the SVG visualizers.
export const SVG_NS = 'http://www.w3.org/2000/svg'

// Deterministic recorder: every generator pushes a frame; playback time is separate.
export class Frames {
  constructor() { this.list = [] }
  push(frame) {
    this.list.push({ vars: {}, explain: '', ...frame })
    return this.list.length - 1
  }
  get length() { return this.list.length }
}

export function splitNumbers(text) {
  return String(text ?? '').trim().split(/[\s,]+/).filter(Boolean).map(Number)
}

export function clampPreset(list, index) {
  if (!list?.length) return 0
  return Math.min(Math.max(0, Number.isInteger(index) ? index : 0), list.length - 1)
}

export function formatVars(vars) {
  return Object.entries(vars || {})
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => key + '=' + (Array.isArray(value) ? '[' + value.join(', ') + ']' : String(value)))
}

// Playback intervals per speed preset. 0.5x, 1x, 2x as required.
export const SPEEDS = [
  { id: '0.5', label: '0.5×', ms: 1600 },
  { id: '1', label: '1×', ms: 800 },
  { id: '2', label: '2×', ms: 400 }
]

export function speedOf(id) {
  return (SPEEDS.find(speed => speed.id === String(id)) ?? SPEEDS[1]).ms
}

export function svg(tag, attrs = {}, text) {
  const element = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(String(key), String(value))
  if (text !== undefined) element.textContent = text
  return element
}

// Rectangle-with-centred-text primitive used by arrays, grids and trees.
export function cell(g, x, y, w, h, text, className) {
  const group = svg('g', { class: 'viz-cell' + (className ? ' ' + className : '') })
  group.append(
    svg('rect', { x, y, width: w, height: h, class: 'viz-rect' }),
    svg('text', { x: x + w / 2, y: y + h / 2, class: 'viz-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(text))
  )
  g.append(group)
}

export function label(g, x, y, text, className) {
  g.append(svg('text', { x, y, class: 'viz-label' + (className ? ' ' + className : ''), 'text-anchor': 'middle' }, String(text)))
}

// A frame's view: cell specs plus optional side data, read by the renderer.
export function viewFrame(view, frame) {
  return { specs: view, ...frame }
}

// Draw cell specs shared by most visualizers. `specs` entries are `{ v, i }`.
export function drawArray(g, specs, frame, { predicate = false, stride = 38, top = 22, height = 38, gap = 6 } = {}) {
  const live = frame.live
  specs.forEach((spec, index) => {
    let cls = 'viz-cell'
    if (frame.discarded?.includes(index)) cls += ' is-dim'
    if (live && live.l !== undefined && live.r !== undefined && index >= live.l && index <= live.r) cls += ' is-window'
    if (live && live.lo !== undefined && live.hi !== undefined && (index < live.lo || index > live.hi)) cls += ' is-dim'
    if (frame.found === index) cls += ' is-good'
    if (frame.active === index) cls += ' is-active'
    if (frame.dropped === index) cls += ' is-bad'
    cell(g, index * stride, top, stride - gap, height, spec.v, cls)
    if (predicate) label(g, index * stride + (stride - gap) / 2, top + height + 20, (frame.belief ?? [])[index] ?? '', (frame.belief ?? [])[index] === 'T' ? 'is-good' : 'is-bad')
    else label(g, index * stride + (stride - gap) / 2, top + height + 20, spec.i, 'is-muted')
  })
  if (live) {
    const totalW = specs.length * stride
    const minX = 12
    const maxX = Math.max(minX, totalW - 12)
    const placed = []
    for (const [name, index] of [['lo', live.lo], ['mid', live.mid], ['hi', live.hi]]) {
      if (index === undefined) continue
      const rawX = index * stride + (stride - gap) / 2
      const x = Math.min(maxX, Math.max(minX, rawX))
      let row = 0
      while (placed.some(p => p.row === row && Math.abs(p.x - x) < 20)) row++
      placed.push({ x, row })
      label(g, x, top + height + 36 + row * 12, name, 'is-bright')
    }
  }
}

export const PRESETS = {
  range: [
    { text: '3 1 4 1 5', queries: [[0, 2], [1, 3], [2, 4]] },
    { text: '2 -1 4 -3', queries: [[0, 3], [2, 3], [1, 2]] }
  ],
  binary: [{ kind: 'first' }, { kind: 'any' }, { kind: 'none' }, { kind: 'all' }],
  window: [{ budget: 5 }, { budget: 8 }],
  greedy: [
    { events: [{ name: 'A', s: 1, e: 6 }, { name: 'B', s: 2, e: 3 }, { name: 'C', s: 3, e: 5 }, { name: 'D', s: 5, e: 7 }, { name: 'E', s: 7, e: 9 }] },
    { events: [{ name: 'A', s: 0, e: 9 }, { name: 'B', s: 1, e: 2 }, { name: 'C', s: 2, e: 4 }, { name: 'D', s: 4, e: 6 }, { name: 'E', s: 6, e: 7 }] }
  ],
  dsu: [{ n: 6 }, { n: 9, pairs: [[2, 3], [3, 4], [1, 2], [5, 6], [6, 7], [1, 8]] }],
  knapsack: [
    { weights: [2, 3, 4, 5], values: [3, 4, 5, 7], capacity: 5 },
    { weights: [1, 3, 4, 5], values: [1, 4, 5, 7], capacity: 7 }
  ],
  grid: [{ grid: [[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0]] }, { grid: Array.from({ length: 4 }, () => [0, 0, 0, 0]) }],
  graphs: [{ mode: 'dijkstra' }, { mode: 'bfs' }],
  tree: [{ parents: [1, 1, 2, 2, 3, 3] }, { parents: [1, 2, 3, 4, 5, 6] }],
  sieve: [{ n: 30 }, { n: 45 }],
  kmp: [{ text: 'ababaca' }, { text: 'aabaabaaa' }],
  nim: [{ piles: [1, 2, 3] }, { piles: [2, 3, 5] }, { piles: [3, 3, 5, 5] }],
  parallel: [
    { agents: [4, 6], evidence: [5, 3], b: 2 },
    { agents: [5, 8, 8], evidence: [2], b: 3 }
  ],
  segment_tree: [
    { values: [2, 5, 1, 4, 9, 3], query: [1, 4] },
    { values: [3, 1, 4, 1, 5, 9, 2, 6], query: [2, 6] },
    { values: [4, -2, 7, 3, -1, 6], query: [0, 3] }
  ],
  topological_sort: [
    { n: 6, edges: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]] },
    { n: 7, edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6]] },
    { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 1], [2, 4]] }
  ],
  sparse_table: [
    { values: [4, 2, 7, 1, 5, 3, 6, 2], query: [1, 6] },
    { values: [8, 5, 3, 9, 2, 6, 4], query: [0, 5] },
    { values: [6, 9, 4, 7, 3, 8], query: [1, 3] }
  ],
  strongly_connected_components: [
    { n: 6, edges: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 3], [4, 5]] },
    { n: 7, edges: [[0, 1], [1, 0], [1, 2], [2, 3], [3, 4], [4, 2], [3, 5], [4, 6], [5, 6]] },
    { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]] }
  ],
  geometry_basics: [
    { points: [[1, 1], [2, 5], [3, 3], [5, 3], [3, 2], [6, 1], [4, 4]] },
    { points: [[0, 3], [2, 1], [3, 3], [4, 0], [5, 2], [7, 3], [4, 6], [2, 4]] },
    { points: [[1, 1], [3, 1], [5, 1], [5, 5], [3, 5], [1, 5]] }
  ],
  fenwick_tree: [
    { values: [3, 2, 1, 5, 4, 2, 6, 1], update: [3, 4], query: 7 },
    { values: [1, 4, 2, 3, 5, 1, 2, 8], update: [1, 5], query: 8 },
    { values: [2, 6, 3, 1, 4, 5], update: [5, -2], query: 6 }
  ],
  monotonic_stack_and_queue: [
    { values: [4, 2, 6, 3, 5, 1, 7] },
    { values: [8, 6, 6, 4, 2, 1] },
    { values: [3, 3, 5, 2, 2, 6, 4] }
  ],
  lazy_segment_tree: [
    { values: [2, 1, 4, 3, 5, 2], update: [0, 4, 3], query: [1, 3] },
    { values: [1, 3, 2, 5, 4, 6, 2, 1], update: [0, 3, 5], query: [2, 6] },
    { values: [4, 2, 1, 5, 3, 2], update: [3, 5, -2], query: [1, 4] }
  ],
  binary_lifting_lca: [
    { parent: [-1, 0, 1, 1, 2, 3, 4, 5, 6], query: [8, 7] },
    { parent: [-1, 0, 1, 1, 2, 3, 4, 5, 6], query: [8, 2] },
    { parent: [-1, 0, 0, 1, 1, 2, 2, 3, 4], query: [7, 6] }
  ],
  bitmask_dp: [
    { cost: [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]] },
    { cost: [[0, 4, 8, 2], [4, 0, 3, 7], [8, 3, 0, 5], [2, 7, 5, 0]] },
    { cost: [[0, 2, 9, 6], [2, 0, 7, 8], [9, 7, 0, 3], [6, 8, 3, 0]] }
  ],
  trie_prefix_tree: [
    { words: ['cat', 'car', 'cart', 'dog'], prefix: 'ca' },
    { words: ['app', 'ape', 'bat', 'bar'], prefix: 'az' },
    { words: ['to', 'tea', 'ted', 'ten', 'in'], prefix: 'te' }
  ],
  z_algorithm: [
    { text: 'aba#abacaba' },
    { text: 'abacaba' },
    { text: 'aaaaaa' }
  ],
  max_flow_and_matching: [
    { n: 6, source: 0, sink: 5, edges: [[0, 1, 10], [0, 2, 10], [1, 2, 2], [1, 3, 4], [1, 4, 8], [2, 4, 9], [3, 5, 10], [4, 3, 6], [4, 5, 10]] },
    { n: 8, source: 0, sink: 7, edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1], [2, 4, 1], [3, 5, 1], [3, 6, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1]] },
    { n: 4, source: 0, sink: 3, edges: [[0, 1, 5], [0, 2, 4], [1, 2, 3], [1, 3, 4], [2, 3, 6]] }
  ],
  prefix_sums_and_diff_arrays: [
    { values: [2, 1, 3, 0, 2, 1], updates: [[1, 4, 3], [0, 2, 2], [3, 5, -1]], query: [1, 4] },
    { values: [0, 0, 0, 0, 0, 0], updates: [[0, 3, 4], [2, 5, 2], [1, 4, -3]], query: [2, 5] },
    { values: [5, 2, 4, 1, 3], updates: [[0, 1, 3], [2, 4, -2]], query: [0, 3] }
  ],
  complete_search_and_backtracking: [
    { n: 4 },
    { n: 5 }
  ],
  ternary_search: [
    { values: [18, 13, 9, 6, 4, 3, 5, 8, 12, 17, 22], kind: 'discrete' },
    { values: [25, 16, 9, 4, 1, 0, 1, 4, 9, 16], kind: 'quadratic' },
    { values: [24, 19, 15, 11, 8, 5, 3, 2, 6, 14], kind: 'valley' }
  ],
  two_pointers_templates: [
    { values: [1, 3, 4, 6, 8, 10, 14], target: 14 },
    { values: [2, 5, 7, 11, 15, 20], target: 19 },
    { values: [-6, -2, 1, 3, 5, 8, 11], target: 6 }
  ],
  lis_and_lcs: [
    { values: [10, 9, 2, 5, 3, 7, 101, 18] },
    { values: [3, 1, 5, 2, 6, 4, 9] },
    { values: [4, 1, 2, 6, 3, 5, 7, 2] }
  ],
  interval_and_range_dp: [
    { piles: [4, 1, 3, 2] },
    { piles: [3, 2, 4, 1, 5] },
    { piles: [5, 1, 2, 6] }
  ],
  heavy_light_decomposition: [
    { parent: [-1, 0, 0, 1, 1, 3, 2], values: [4, 2, 5, 3, 7, 6, 1], query: [5, 6] },
    { parent: [-1, 0, 0, 1, 1, 3, 2], values: [4, 2, 5, 3, 7, 6, 1], query: [4, 6] },
    { parent: [-1, 0, 0, 1, 2, 2, 4], values: [3, 5, 2, 8, 4, 1, 6], query: [3, 6] }
  ],
  mo_algorithm_and_sqrt_decomp: [
    { values: [1, 2, 1, 3, 2, 4, 2, 3, 1], queries: [[0, 4], [2, 7], [1, 5], [4, 8]] },
    { values: [5, 1, 5, 2, 5, 3, 2, 1], queries: [[3, 7], [0, 2], [1, 6], [0, 7]] },
    { values: [2, 2, 2, 3, 1, 3, 1, 2, 4], queries: [[0, 2], [2, 6], [4, 8], [1, 4]] }
  ],
  dsu_disjoint_set_union: [
    { n: 8, ops: [['U', 0, 1], ['U', 2, 3], ['U', 0, 2], ['U', 4, 5], ['U', 6, 7], ['U', 4, 6], ['U', 0, 4], ['F', 7]] },
    { n: 6, ops: [['U', 1, 2], ['U', 0, 1], ['U', 3, 4], ['U', 4, 5], ['U', 2, 5], ['U', 0, 3], ['F', 5]] },
    { n: 7, ops: [['U', 0, 1], ['U', 2, 3], ['U', 4, 5], ['U', 1, 2], ['U', 5, 6], ['F', 3]] }
  ],
  shortest_path_dijkstra: [
    { n: 6, source: 0, edges: [[0, 1, 7], [0, 2, 2], [2, 1, 3], [1, 3, 2], [2, 4, 8], [3, 4, 1], [3, 5, 6], [4, 5, 2]] },
    { n: 5, source: 0, edges: [[0, 1, 10], [0, 2, 3], [2, 1, 4], [1, 3, 2], [2, 3, 8], [2, 4, 9], [3, 4, 1]] },
    { n: 5, source: 0, edges: [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 3], [2, 3, 7]] }
  ],
  minimum_spanning_tree: [
    { n: 6, edges: [[0, 1, 4], [0, 2, 2], [1, 2, 1], [1, 3, 5], [2, 3, 8], [2, 4, 10], [3, 4, 2], [3, 5, 6], [4, 5, 3]] },
    { n: 5, edges: [[0, 1, 2], [1, 2, 3], [0, 2, 4], [2, 3, 1], [3, 4, 5], [2, 4, 6], [1, 4, 7]] },
    { n: 6, edges: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [0, 3, 3], [0, 2, 2], [3, 4, 1], [4, 5, 4], [2, 5, 5]] }
  ],
  bridges_and_articulation_points: [
    { n: 7, edges: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 3], [3, 6]] },
    { n: 5, edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]] },
    { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2], [4, 5]] }
  ],
  kmp_prefix_function: [
    { text: 'ababaab' },
    { text: 'aabaabaaa' },
    { text: 'abcabyabc' }
  ],
  centroid_decomposition: [
    { parent: [-1, 0, 0, 1, 1, 2, 2, 3, 6] },
    { parent: [-1, 0, 1, 2, 3, 4, 5] },
    { parent: [-1, 0, 0, 0, 1, 1, 2, 4] }
  ],
  persistent_segment_tree: [
    { values: [3, 1, 4, 2], updates: [[1, 5], [3, 7]] },
    { values: [2, 6, 1, 5], updates: [[0, 8], [2, 4]] },
    { values: [5, 2, 8, 3], updates: [[2, 1], [0, 9]] }
  ],
  treap: [
    { items: [[10, 62], [20, 88], [30, 45], [40, 74], [50, 31]], splitKey: 25, insertItem: [25, 95] },
    { items: [[5, 70], [15, 90], [25, 55], [35, 80], [45, 40]], splitKey: 20, insertItem: [20, 65] },
    { items: [[8, 50], [16, 85], [24, 60], [32, 75]], splitKey: 20, insertItem: [20, 30] }
  ],
  digit_dp: [
    { n: 25, target: 5 },
    { n: 42, target: 6 },
    { n: 123, target: 4 }
  ],
  matrix_exponentiation: [
    { k: 10 },
    { k: 13 },
    { k: 20 }
  ],
  dp_optimizations: [
    { lines: [[3, 0], [1, 3], [0, 2], [-1, 5]], queryX: 2 },
    { lines: [[2, 1], [1, 4], [-1, 5], [-2, 9]], queryX: 5 },
    { lines: [[4, -1], [2, 3], [1, 4], [-1, 6]], queryX: 2 }
  ],
  euler_paths: [
    { n: 5, edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] },
    { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 1], [1, 4], [4, 2]] },
    { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 1]] }
  ],
  offline_dynamic_connectivity: [
    { n: 4, q: 4, edges: [[0, 1, 0, 3], [1, 2, 0, 1], [2, 3, 1, 3], [0, 3, 2, 2]] },
    { n: 5, q: 4, edges: [[0, 1, 0, 2], [2, 3, 0, 3], [1, 2, 1, 2], [3, 4, 2, 3], [0, 4, 0, 1]] },
    { n: 4, q: 4, edges: [[0, 1, 0, 1], [1, 2, 0, 1], [0, 2, 1, 1], [2, 3, 2, 3]] }
  ],
  divisor_block_sums: [
    { n: 12 },
    { n: 20 },
    { n: 30 }
  ],
  sprague_grundy: [
    { n: 9, moves: [1, 3, 4], piles: [5, 7, 9] },
    { n: 9, moves: [1, 2, 5], piles: [4, 7, 9] },
    { n: 8, moves: [1, 3, 4], piles: [4, 6, 7] }
  ],
  set_and_tree_hashing: [
    { t1: [-1, 0, 0, 1, 1, 2], t2: [-1, 0, 0, 1, 2, 2] },
    { t1: [-1, 0, 0, 1, 1, 2], t2: [-1, 0, 0, 0, 1, 1] },
    { t1: [-1, 0, 0, 1, 1, 2, 5], t2: [-1, 0, 0, 1, 2, 3, 2] }
  ],
  binary_search_templates: [
    { values: [2, 4, 7, 9, 12, 15, 19, 24], target: 10 },
    { values: [3, 6, 8, 11, 14, 18, 22], target: 6 },
    { values: [1, 3, 5, 7, 9, 11], target: 15 }
  ],
  sliding_window_templates: [
    { values: [2, 1, 5, 1, 3, 2, 1], budget: 7 },
    { values: [4, 2, 2, 1, 6, 1, 1, 2], budget: 6 },
    { values: [3, 4, 8, 2, 1, 2], budget: 5 }
  ],
  sorting_and_custom_keys: [
    { values: [1000, 42, 1000, 99999, 42] },
    { values: [-500, 2500, 0, -500, 10000, 0] },
    { values: [700, 100, 500, 300, 500, 900] }
  ],
  greedy_templates: [
    { intervals: [[1, 4], [2, 3], [3, 6], [5, 7], [6, 9], [8, 10]] },
    { intervals: [[0, 8], [1, 3], [3, 5], [4, 7], [5, 8], [8, 10]] },
    { intervals: [[1, 5], [2, 6], [4, 8], [6, 9], [8, 10]] }
  ],
  ordered_set_python: [
    { ops: [['I', 30], ['I', 10], ['I', 50], ['I', 20], ['O', 25], ['F', 2], ['I', 40], ['O', 40], ['F', 3]] },
    { ops: [['I', 15], ['I', 5], ['I', 25], ['I', 10], ['O', 12], ['E', 10], ['O', 12], ['F', 1]] },
    { ops: [['I', 8], ['I', 3], ['I', 12], ['I', 6], ['F', 0], ['F', 3], ['O', 100], ['O', 1]] }
  ],
  '01_knapsack_and_subsets': [
    { capacity: 7, items: [[3, 4], [4, 5], [2, 3], [5, 7]] },
    { capacity: 6, items: [[2, 3], [3, 5], [4, 6]] },
    { capacity: 8, items: [[3, 5], [4, 6], [5, 8], [2, 3]] }
  ],
  grid_and_paths_dp: [
    { grid: [[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0]] },
    { grid: [[0, 0, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 0]] },
    { grid: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }
  ],
  tree_dp: [
    { parent: [-1, 0, 0, 1, 1, 2, 2], weights: [5, 10, 4, 3, 4, 6, 5] },
    { parent: [-1, 0, 0, 1, 2, 3], weights: [4, 9, 8, 6, 3, 7] },
    { parent: [-1, 0, 1, 2, 3, 4], weights: [6, 10, 4, 9, 5, 8] }
  ],
  graph_traversal_bfs_dfs: [
    { n: 7, start: 0, edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [4, 6], [5, 6]] },
    { n: 6, start: 0, edges: [[0, 1], [0, 3], [1, 2], [2, 5], [3, 4], [4, 5], [1, 4]] },
    { n: 6, start: 0, edges: [[0, 1], [1, 2], [2, 3], [0, 3], [4, 5]] }
  ],
  shortest_path_bellman_floyd: [
    { n: 5, start: 0, edges: [[0, 1, 6], [0, 2, 7], [1, 2, 8], [1, 3, -4], [2, 3, 9], [2, 4, -3], [3, 4, 7], [4, 1, -2]] },
    { n: 4, start: 0, edges: [[0, 1, 5], [0, 2, 4], [2, 1, -3], [1, 3, 2], [2, 3, 6]] },
    { n: 4, start: 0, edges: [[0, 1, 2], [1, 2, 3], [2, 3, -7], [3, 1, 2]] }
  ],
  tree_basics_and_euler_tour: [
    { parent: [-1, 0, 0, 1, 1, 2, 2], query: 1 },
    { parent: [-1, 0, 0, 1, 3, 3, 2], query: 3 },
    { parent: [-1, 0, 1, 1, 2, 4, 0], query: 2 }
  ],
  gcd_extended_euclidean: [
    { a: 30, b: 18 },
    { a: 35, b: 15 },
    { a: 17, b: 5 }
  ],
  primes_and_sieve: [
    { n: 25 },
    { n: 30 },
    { n: 20 }
  ],
  modular_arithmetic_and_combinatorics: [
    { a: 3, b: 13, m: 100 },
    { a: 2, b: 10, m: 1000 },
    { a: 7, b: 11, m: 13 }
  ],
  bitwise_operations: [
    { mask: 21 },
    { mask: 26 },
    { mask: 11 }
  ],
  chinese_remainder_and_lucas: [
    { r1: 2, m1: 3, r2: 3, m2: 5 },
    { r1: 1, m1: 4, r2: 3, m2: 6 },
    { r1: 1, m1: 4, r2: 2, m2: 6 }
  ],
  floating_point_and_randomness: [
    {
      A: [[1, 2, 0], [0, 1, 3], [2, 0, 1]],
      B: [[2, 1, 0], [1, 0, 2], [0, 3, 1]],
      C: [[4, 1, 4], [1, 8, 5], [4, 5, 1]],
      r: [1, 1, 0],
      corrupt: [1, 1]
    },
    {
      A: [[1, 2, 1], [0, 1, 2], [2, 1, 0]],
      B: [[1, 0, 2], [2, 1, 0], [0, 1, 1]],
      C: [[5, 3, 3], [2, 3, 2], [4, 1, 4]],
      r: [1, 0, 1],
      corrupt: null
    },
    {
      A: [[2, 1, 0], [1, 0, 1], [0, 2, 1]],
      B: [[1, 2, 1], [0, 1, 2], [2, 0, 1]],
      C: [[2, 5, 4], [3, 2, 2], [2, 2, 6]],
      r: [0, 1, 1],
      corrupt: [2, 2]
    }
  ],
  polynomial_rolling_hash: [
    { text: 'abracadabra', q1: [0, 3], q2: [7, 10], base: 31, mod: 1009 },
    { text: 'abacabad', q1: [0, 2], q2: [4, 6], base: 31, mod: 1009 },
    { text: 'algorithm', q1: [0, 2], q2: [4, 6], base: 31, mod: 1009 }
  ],
  constructive_algorithms: [
    { n: 5 },
    { n: 3 },
    { n: 6 }
  ],
  game_theory_nim: [
    { piles: [3, 4, 5] },
    { piles: [5, 7, 9] },
    { piles: [3, 5, 6] }
  ]
}

export const presetLabels = {
  range: preset => preset.text,
  binary: (_, index) => ['first ≥ 5', 'find a 4', 'none ≥ 10', 'all ≤ 9'][index],
  window: preset => 'sum ≤ ' + preset.budget,
  greedy: (_, index) => (index ? 'long first event' : 'overlapping events'),
  dsu: preset => 'n = ' + preset.n,
  knapsack: preset => 'W = ' + preset.capacity,
  grid: (_, index) => (index ? 'open grid' : 'wall in the middle'),
  graphs: preset => (preset.mode === 'bfs' ? 'BFS layers' : 'Dijkstra'),
  tree: (_, index) => (index ? 'chain tree' : 'branching tree'),
  sieve: preset => 'n = ' + preset.n,
  kmp: preset => '"' + preset.text + '"',
  nim: preset => preset.piles.join(' '),
  parallel: preset => preset.agents.length + ' detective(s)',
  segment_tree: preset => '[' + preset.values.join(', ') + '] sum [' + preset.query[0] + '..' + preset.query[1] + ']',
  topological_sort: (_, index) => ['6-node diamond DAG', '7-node layered DAG', '5-node graph with cycle'][index] ?? 'DAG',
  sparse_table: preset => '[' + preset.values.join(', ') + '] min [' + preset.query[0] + '..' + preset.query[1] + ']',
  strongly_connected_components: (_, index) => ['6 nodes · 3 SCCs', '7 nodes · 4 SCCs', '5 nodes · 2 SCCs'][index] ?? 'Directed graph',
  geometry_basics: (_, index) => ['7 points with interior', '8-point diamond hull', 'collinear edges pruned'][index] ?? '2D points',
  fenwick_tree: preset => 'upd a[' + preset.update[0] + ']' + (preset.update[1] >= 0 ? '+' : '') + preset.update[1] + ' · pref(' + preset.query + ')',
  monotonic_stack_and_queue: (_, index) => ['mixed peaks', 'decreasing plateau', 'plateaus then peak'][index] ?? 'Array',
  lazy_segment_tree: preset => '[' + preset.update[0] + '..' + preset.update[1] + ']' + (preset.update[2] >= 0 ? '+' : '') + preset.update[2] + ' · sum[' + preset.query[0] + '..' + preset.query[1] + ']',
  binary_lifting_lca: (preset, index) => ['distinct branches lca(8,7)', 'ancestor-descendant lca(8,2)', 'balanced tree lca(7,6)'][index] ?? 'lca(' + preset.query[0] + ',' + preset.query[1] + ')',
  bitmask_dp: (_, index) => ['classic 4-node TSP', 'shortcut beats greedy', 'cross-edge 4-node graph'][index] ?? '4-node graph',
  trie_prefix_tree: preset => preset.words.join(', ') + ' | "' + preset.prefix + '"',
  z_algorithm: preset => '"' + preset.text + '"',
  max_flow_and_matching: (_, index) => ['6-node multi-phase network', 'bipartite matching (3×3)', '4-node diamond network'][index] ?? 'Flow network',
  prefix_sums_and_diff_arrays: (preset, index) => ['3 updates · sum[' + preset.query[0] + '..' + preset.query[1] + ']', 'zero base · 3 updates', '5 elems · 2 updates'][index] ?? 'sum[' + preset.query[0] + '..' + preset.query[1] + ']',
  complete_search_and_backtracking: preset => preset.n + '-Queens (first solution)',
  ternary_search: (_, index) => ['discrete unimodal array', 'quadratic valley (x−5)²', 'asymmetric V-curve'][index] ?? 'Unimodal curve',
  two_pointers_templates: (preset, index) => ['target ' + preset.target + ' (match found)', 'target ' + preset.target + ' (no pair)', 'negatives · target ' + preset.target][index] ?? 'target ' + preset.target,
  lis_and_lcs: preset => '[' + preset.values.join(', ') + ']',
  interval_and_range_dp: preset => preset.piles.length + ' piles: [' + preset.piles.join(', ') + ']',
  heavy_light_decomposition: (preset, index) => ['7-node tree · path(5, 6)', '7-node tree · path(4, 6)', 'right-heavy tree · path(3, 6)'][index] ?? 'path(' + preset.query[0] + ', ' + preset.query[1] + ')',
  mo_algorithm_and_sqrt_decomp: (preset, index) => ['n=9 (B=3) · 4 distinct queries', 'n=8 (B=2) · 4 distinct queries', 'clustered repeats · 4 queries'][index] ?? preset.queries.length + ' distinct queries',
  dsu_disjoint_set_union: (preset, index) => ['8 nodes · depth-3 compression', '6 nodes · size merge & cycle', '7 nodes · 2 components'][index] ?? 'n=' + preset.n + ' · ' + preset.ops.length + ' ops',
  shortest_path_dijkstra: (_, index) => ['6 nodes · 3 stale heap pops', '5 nodes · diamond shortcut', '5 nodes · unreachable vertex'][index] ?? 'Weighted graph',
  minimum_spanning_tree: (_, index) => ['6 nodes · MST weight 13', '5 nodes · bridge & cycles', '6 nodes · equal-weight ties'][index] ?? 'Undirected weighted graph',
  bridges_and_articulation_points: (_, index) => ['7 nodes · 2 bridges, 2 APs', '5 nodes · root AP (0 bridges)', '6 nodes · tail & cycle'][index] ?? 'Undirected graph',
  kmp_prefix_function: preset => '"' + preset.text + '"',
  centroid_decomposition: (_, index) => ['9-node branched tree', '7-node path graph', '8-node star-branched tree'][index] ?? 'Tree',
  persistent_segment_tree: preset => '[' + preset.values.join(', ') + '] · ' + preset.updates.length + ' version(s)',
  treap: (preset, index) => ['insert (25, 95) becomes root', 'insert (20, 65) mid-priority', 'insert (20, 30) sinks to leaf'][index] ?? 'split ' + preset.splitKey + ' + insert ' + preset.insertItem[0],
  digit_dp: preset => 'N = ' + preset.n + ', digit sum S = ' + preset.target,
  matrix_exponentiation: preset => 'F(' + preset.k + ') · k = ' + preset.k + ' (' + preset.k.toString(2) + '₂)',
  dp_optimizations: (preset, index) => ['4 lines · 1 pop · x=' + preset.queryX, '4 lines · pop + right ray · x=' + preset.queryX, '4 lines · double pop · x=' + preset.queryX][index] ?? preset.lines.length + ' lines · x=' + preset.queryX,
  euler_paths: (_, index) => ['5-node bowtie Euler circuit', '5-node Euler trail (2 odd)', '6-node spliced Euler circuit'][index] ?? 'Eulerian graph',
  offline_dynamic_connectivity: (_, index) => ['4 nodes · 4 edge lifetimes', '5 nodes · 5 lifetimes', '4 nodes · redundant cycle edge'][index] ?? 'Dynamic connectivity',
  divisor_block_sums: preset => 'n = ' + preset.n + ' · O(√n) blocks',
  sprague_grundy: (preset, index) => ['moves {1,3,4} · piles [5,7,9] (1st)', 'moves {1,2,5} · piles [4,7,9] (2nd)', 'moves {1,3,4} · piles [4,6,7] (2nd)'][index] ?? 'moves {' + preset.moves.join(',') + '}',
  set_and_tree_hashing: (_, index) => ['6 nodes · isomorphic (swapped)', '6 nodes · non-isomorphic', '7 nodes · depth-3 isomorphic'][index] ?? 'Two rooted trees',
  binary_search_templates: (preset, index) => ['first x ≥ ' + preset.target + ' (index 4)', 'first x ≥ ' + preset.target + ' (index 1)', 'all False (target ' + preset.target + ')'][index] ?? 'x ≥ ' + preset.target,
  sliding_window_templates: (preset, index) => ['sum ≤ ' + preset.budget + ' (best len 4)', 'sum ≤ ' + preset.budget + ' (two ties)', 'single element > ' + preset.budget][index] ?? 'sum ≤ ' + preset.budget,
  sorting_and_custom_keys: (_, index) => ['5 sparse coords (3 unique)', '6 coords with negatives', '6 distinct/repeated values'][index] ?? 'Raw coordinates',
  greedy_templates: (_, index) => ['6 overlapping intervals', 'long first interval rejected', '5 dense conflicts'][index] ?? 'Intervals',
  ordered_set_python: (_, index) => ['inserts + order_of_key + find_by_order', 'insert, erase & rank shift', 'boundary queries (min/max/out)'][index] ?? 'Order-statistic ops',
  '01_knapsack_and_subsets': preset => 'W = ' + preset.capacity + ' · ' + preset.items.length + ' items',
  grid_and_paths_dp: (preset, index) => ['4×4 grid · 2 walls', '3×5 grid · center wall', '3×3 open grid'][index] ?? preset.grid.length + '×' + preset.grid[0].length + ' grid',
  tree_dp: (_, index) => ['7-node binary tree (MWIS)', '6-node branched tree', '6-node weighted path'][index] ?? 'Weighted tree',
  graph_traversal_bfs_dfs: (_, index) => ['7 nodes · 4 BFS waves', '6 nodes · cross-edge skip', '6 nodes · disconnected pair'][index] ?? 'Unweighted graph',
  shortest_path_bellman_floyd: (_, index) => ['5 nodes · negative edges (CLRS)', '4 nodes · early convergence', '4 nodes · negative cycle!'][index] ?? 'Directed weighted graph',
  tree_basics_and_euler_tour: (preset, index) => ['7-node binary tree · subtree(1)', '7-node branched · subtree(3)', '7-node deep branch · subtree(2)'][index] ?? 'n=' + preset.parent.length + ' · subtree(' + preset.query + ')',
  gcd_extended_euclidean: preset => 'gcd(' + preset.a + ', ' + preset.b + ') · Bezout',
  primes_and_sieve: preset => 'primes up to N = ' + preset.n,
  modular_arithmetic_and_combinatorics: preset => preset.a + '^' + preset.b + ' mod ' + preset.m,
  bitwise_operations: preset => 'mask = ' + preset.mask + ' (' + preset.mask.toString(2) + '₂)',
  chinese_remainder_and_lucas: (preset, index) => ['coprime: x≡2(3), x≡3(5)', 'non-coprime valid: mod 4 & 6', 'incompatible: mod 4 & 6 (no sol)'][index] ?? 'x≡' + preset.r1 + '(' + preset.m1 + '), ' + preset.r2 + '(' + preset.m2 + ')',
  floating_point_and_randomness: (_, index) => ['corrupted C[1][1] caught', 'exact AB = C verified', 'corrupted C[2][2] caught'][index] ?? '3×3 Freivalds check',
  polynomial_rolling_hash: (preset, index) => ['"abracadabra": "abra" == "abra"', '"abacabad": "aba" == "aba"', '"algorithm": "alg" != "rit"'][index] ?? '"' + preset.text + '"',
  constructive_algorithms: (preset, index) => ['n = 5 (evens then odds)', 'n = 3 (impossible!)', 'n = 6 (evens then odds)'][index] ?? 'n = ' + preset.n,
  game_theory_nim: (preset, index) => ['piles [3, 4, 5] (XOR=2, win)', 'piles [5, 7, 9] (XOR=11, win)', 'piles [3, 5, 6] (XOR=0, lose)'][index] ?? 'piles [' + preset.piles.join(', ') + ']'
}

export default { SVG_NS, Frames, splitNumbers, clampPreset, formatVars, SPEEDS, speedOf, svg, cell, label, viewFrame, drawArray, PRESETS, presetLabels }

// ---- 01 prefix sums ----

// Half-open windows (at most 6 values, each 0..3) so the pair queries always stay in range.
export function parseRange(text) {
  const raw = splitNumbers(text)
  if (!raw.length || raw.length > 6 || raw.some(value => value < 0 || value > 3)) return undefined
  const queries = []
  for (let index = 0; index + 1 < raw.length && queries.length < 3; index += 2) {
    queries.push([raw[index], Math.min(raw.length - 1, raw[index + 1])])
  }
  return { text: raw.join(' '), queries }
}

export function buildRange(preset) {
  const frames = new Frames()
  const values = preset.text.split(/\s+/).filter(Boolean).map(Number)
  const view = { values }
  frames.push({ view, explain: 'Start from the array; a separate prefix table will answer every range sum.' })
  const base = values.map((v, i) => ({ v, i }))
  const pref = new Array(values.length + 1).fill(0)
  for (let i = 0; i < values.length; i++) {
    pref[i + 1] = pref[i] + values[i]
    frames.push({ view, explain: 'pref[' + (i + 1) + '] = pref[' + i + '] + ' + values[i] + ' = ' + pref[i + 1] + '.', pref: pref.slice(), at: i })
  }
  for (const [lo, hi] of preset.queries) {
    frames.push({ view, pref: pref.slice(), query: [lo, hi], explain: 'Range [' + lo + ', ' + hi + '] = pref[' + (hi + 1) + '] − pref[' + lo + ']: subtract the prefix before L from the prefix through R.' })
    frames.push({ view, pref: pref.slice(), query: [lo, hi], answer: pref[hi + 1] - pref[lo], explain: 'Two lookups give ' + pref[hi + 1] + ' − ' + pref[lo] + ' = ' + (pref[hi + 1] - pref[lo]) + '.' })
  }
  void base
  return { frames: frames.list, summary: 'Each query cost two lookups.' }
}

export function renderRange(g, frame) {
  const values = frame.view.values
  const stride = 40
  const pref = frame.pref
  values.forEach((value, index) => {
    let cls = ''
    if (frame.at === index) cls = 'is-active'
    if (frame.query && index >= frame.query[0] && index <= frame.query[1]) cls = 'is-window'
    cell(g, index * stride, 22, stride - 6, 36, value, cls)
    label(g, index * stride + (stride - 6) / 2, 72, index, 'is-muted')
  })
  if (pref) {
    pref.forEach((value, index) => cell(g, index * stride, 96, stride - 6, 34, value, 'is-alt'))
    label(g, 2, 88, 'pref', 'is-left is-muted')
  }
  if (frame.query) {
    const [lo, hi] = frame.query
    g.append(svg('rect', { x: lo * stride - 2, y: 92, width: (hi - lo) * stride + stride + 2, height: 42, class: 'viz-outline' }))
    label(g, (lo * stride + (hi + 1) * stride) / 2, 152, frame.answer === undefined ? 'L … R' : '= ' + frame.answer, frame.answer === undefined ? 'is-muted' : 'is-bright')
  }
  return { width: (values.length + 1) * stride, height: 164 }
}

// ---- 01b difference array ----
export function buildDiff(preset) {
  const start = preset.text.split(/\s+/).filter(Boolean).map(Number)
  const frames = new Frames()
  const view = { start }
  const diff = new Array(start.length + 1).fill(0)
  frames.push({ view, diff: diff.slice(), explain: 'A difference array records only where values change.' })
  for (const [lo, hi, amount] of preset.queries.map(([lo, hi]) => [lo, hi, 1 + lo])) {
    diff[lo] += amount
    frames.push({ view, diff: diff.slice(), edge: lo, explain: 'Range add at ' + lo + ': +' + amount + ' — the start of every position in [L, R] rises.' })
    diff[hi + 1] -= amount
    frames.push({ view, diff: diff.slice(), edge: hi + 1, explain: 'Cancel after R: diff[' + (hi + 1) + '] -= ' + amount + '. Each update is two writes.' })
  }
  const result = []
  let running = 0
  for (let index = 0; index < start.length; index++) {
    running += diff[index]
    result.push(start[index] + running)
    frames.push({ view, diff: diff.slice(), running: running.slice ? running : running, sweep: index, result: result.slice(), explain: 'Sweep: running Δ = ' + running + ', so position ' + index + ' = ' + result[index] + '.' })
  }
  return { frames: frames.list, summary: 'final ' + result.join(' ') }
}

export function renderDiff(g, frame) {
  const values = frame.view.start
  const stride = 40
  values.forEach((value, index) => cell(g, index * stride, 22, stride - 6, 36, value, frame.sweep >= index ? 'is-good' : ''))
  frame.diff.forEach((value, index) => {
    if (index >= values.length) return
    cell(g, index * stride, 84, stride - 6, 32, value, frame.edge === index ? 'is-active' : 'is-alt')
  })
  if (frame.result) frame.result.forEach((value, index) => label(g, index * stride + (stride - 6) / 2, 140, value, 'is-bright'))
  label(g, 2, 76, 'diff', 'is-left is-muted')
  return { width: (values.length + 1) * stride, height: 150 }
}

// ---- 02 binary search ----
const BINARY_TEXT = Array.from({ length: 10 }, (_, i) => (1 + i) * 7)

// The array is constant; only what the predicate checks changes with the preset.
const BINARY_VALUES = BINARY_TEXT.map((value, index) => ({ v: value, i: index }))

export function binaryBelief(kind) {
  return BINARY_VALUES.map(({ i }) => (kind === 'none' ? 'F' : kind === 'all' ? 'T' : i >= 5 ? 'T' : 'F'))
}

export function buildBinary(preset) {
  const frames = new Frames()
  const view = { values: BINARY_VALUES, belief: binaryBelief(preset.kind) }
  const pred = index => preset.kind === 'none' ? false : preset.kind === 'all' ? true : index >= 5
  let lo = 0
  let hi = BINARY_TEXT.length - 1
  frames.push({ view, live: { lo, hi }, explain: 'Predicate ' + binaryBelief(preset.kind).join(' ') + '. Each probe halves the live window.' })
  for (let spins = 0; spins < 12 && lo <= hi; spins++) {
    const mid = (lo + hi) >> 1
    frames.push({ view, live: { lo, hi }, mid, active: mid, explain: 'mid = ' + mid + ' between lo = ' + lo + ' and hi = ' + hi + '.' })
    const truth = pred(mid)
    // For 'all' the boundary sits before index 0; for 'none' it sits past the end.
    const goLeft = preset.kind === 'all' ? true : preset.kind === 'none' ? false : truth
    if (goLeft) {
      frames.push({ view, live: { lo, hi }, mid, active: mid, discarded: Array.from({ length: hi - mid + 1 }, (_, i) => mid + i), explain: (truth ? 'pass' : 'fail') + ': the answer is at ' + mid + ' or to its left, so hi = ' + (mid - 1) + '.' })
      hi = mid - 1
    } else {
      frames.push({ view, live: { lo, hi }, mid, active: mid, discarded: Array.from({ length: mid - lo + 1 }, (_, i) => lo + i), explain: 'fail: the answer is right of ' + mid + ', so lo = ' + (mid + 1) + '.' })
      lo = mid + 1
    }
  }
  const found = lo < BINARY_TEXT.length && pred(lo) ? lo : undefined
  frames.push({ view, live: { lo, hi }, found, explain: found === undefined ? 'lo passed hi, so no value meets the predicate.' : 'lo = hi + 1 = ' + found + ': the first true index, found in ⌈log₂ 10⌉ probes.' })
  return { frames: frames.list, summary: found === undefined ? 'answer: none' : 'answer: index ' + found }
}

export function renderBinary(g, frame) {
  const stride = Math.max(22, Math.min(38, Math.floor(430 / BINARY_TEXT.length)))
  drawArray(g, frame.view.values, frame, { predicate: true, stride, belief: frame.view.belief })
  return { width: BINARY_TEXT.length * stride, height: 118 }
}

// ---- 03 sliding window ----
const WINDOW_VALUES = [2, 1, 3, 2, 4, 1, 3]

// A budget followed by up to 9 values (each 1..9); the first number is the budget.
export function parseWindow(text) {
  const raw = splitNumbers(text)
  if (raw.length < 3 || raw.length > 10) return undefined
  const budget = raw[0]
  if (!(budget > 0) || raw.slice(1).some(value => value < 1 || value > 9)) return undefined
  return { budget, values: raw.slice(1) }
}

export function buildWindow(preset) {
  const frames = new Frames()
  const values = preset.values ?? WINDOW_VALUES
  const view = { values }
  let l = 0
  let sum = 0
  let best = 0
  frames.push({ view, live: { l, r: 0 }, vars: { L: 0, R: 0, sum: 0, best: 0 }, explain: 'Find the longest window whose sum stays ≤ ' + preset.budget + '.' })
  for (let r = 0; r < values.length; r++) {
    sum += values[r]
    frames.push({ view, live: { l, r }, vars: { L: l, R: r, sum, best }, explain: 'Expand R to ' + r + ': add ' + values[r] + ', window sum = ' + sum + '.' })
    while (sum > preset.budget && l <= r) {
      const dropped = values[l]
      sum -= dropped
      frames.push({ view, live: { l, r }, dropped: l, vars: { L: l, R: r, sum, best }, explain: sum > preset.budget ? 'Sum ' + (sum + dropped) + ' exceeds ' + preset.budget + ': drop ' + dropped + ' and advance L.' : 'Shrink from the left until the sum fits.' })
      l++
    }
    if (r - l + 1 > best) {
      best = r - l + 1
      frames.push({ view, live: { l, r }, vars: { L: l, R: r, sum, best }, explain: 'Window [' + l + ', ' + r + '] fits; best length rises to ' + best + '.' })
    }
  }
  frames.push({ view, live: { l, r: values.length - 1 }, vars: { L: l, R: values.length - 1, sum, best }, explain: 'L and R each advanced at most n times, so the scan is O(n).' })
  return { frames: frames.list, summary: 'best length ' + best }
}

export function renderWindow(g, frame) {
  const values = frame.view.values
  const stride = Math.max(30, Math.min(42, Math.floor(420 / Math.max(1, values.length))))
  drawArray(g, values.map((v, i) => ({ v, i })), frame, { stride, top: 24 })
  return { width: values.length * stride, height: 112 }
}

// ---- 04 interval scheduling ----
export function buildGreedy(preset) {
  const frames = new Frames()
  const events = preset.events
  const view = { events }
  const accepted = []
  const rejected = []
  let last = -1
  frames.push({ view, explain: 'Sort by finish time so each pick frees the most room afterwards.' })
  for (const event of events) {
    if (event.s >= last) {
      accepted.push(event.name)
      last = event.e
      frames.push({ view, accepted: accepted.slice(), rejected: rejected.slice(), explain: event.name + ' starts at ' + event.s + ', ≥ the last finish ' + (last === event.e ? event.s : last) + ': accept it.' })
    } else {
      rejected.push(event.name)
      frames.push({ view, accepted: accepted.slice(), rejected: rejected.slice(), explain: event.name + ' starts at ' + event.s + ', before the last finish ' + last + ': it overlaps, so reject it.' })
    }
  }
  frames.push({ view, accepted: accepted.slice(), rejected: rejected.slice(), explain: 'Done: ' + accepted.length + ' compatible events, more than any other first pick allows.' })
  return { frames: frames.list, summary: accepted.length + ' accepted' }
}

// Events are sorted by finish time in the preset, so the display stays stable.
// One event per line: `name start end` (sorted by end, then start).
export function parseGreedy(text) {
  const events = String(text ?? '').split(/\n|;/).map((line, index) => {
    const [name, start, end] = line.trim().split(/[\s,]+/)
    if (start === undefined || end === undefined) return undefined
    const s = Number(start)
    const e = Number(end)
    if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return undefined
    return { name: (name || String.fromCharCode(65 + index)).slice(0, 4), s, e }
  }).filter(Boolean).slice(0, 6)
  if (events.length < 2) return undefined
  return { events: events.sort((a, b) => a.e - b.e || a.s - b.s) }
}

export function renderGreedy(g, frame) {
  const events = frame.view.events
  const row = 44
  const maxEnd = Math.max(...events.map(event => event.e)) + 1
  const trackLength = 420
  events.forEach((event, index) => {
    const y = index * row + 10
    const ok = frame.accepted?.includes(event.name)
    const bad = frame.rejected?.includes(event.name)
    cell(g, 0, y, 26, 26, event.name, ok ? 'is-good' : bad ? 'is-bad' : '')
    const x1 = 44 + (event.s / maxEnd) * trackLength
    const x2 = 44 + (event.e / maxEnd) * trackLength
    g.append(svg('rect', { x: x1, y: y + 6, width: Math.max(3, x2 - x1), height: 14, class: 'viz-bar' + (ok ? ' is-good' : bad ? ' is-bad' : '') }))
    label(g, 36, y + 18, event.s, 'is-muted is-right')
    label(g, x2 + 8, y + 18, 'end ' + event.e, 'is-muted is-left')
  })
  return { width: 44 + trackLength + 70, height: events.length * row + 12 }
}

// ---- 05 union-find ----
// Reads `n: a,b c,d ...`; unions are ignored when they name a vertex above n.
export function parseDsu(text) {
  const [n, ...rest] = String(text ?? '').match(/\d+/g)?.map(Number) ?? []
  if (!n || n < 2 || n > 12) return undefined
  const pairs = []
  for (let index = 0; index + 1 < rest.length; index += 2) {
    if (rest[index] >= 1 && rest[index] <= n && rest[index + 1] >= 1 && rest[index + 1] <= n) pairs.push([rest[index], rest[index + 1]])
  }
  return { n, pairs }
}

export function buildDsu(preset) {
  const n = preset.n
  const frames = new Frames()
  const parent = Array.from({ length: n + 1 }, (_, i) => i)
  const size = new Array(n + 1).fill(1)
  const view = { nodes: Array.from({ length: n }, (_, i) => i + 1) }
  const pairs = preset.pairs ?? [[2, 3], [3, 4], [1, 2], [5, 6]]
  frames.push({ view, parent: parent.slice(), size: size.slice(), explain: 'Every element is its own root; size tracks set membership.' })
  const find = start => {
    let x = start
    while (parent[x] !== x) {
      frames.push({ view, parent: parent.slice(), size: size.slice(), at: x, explain: 'parent[' + x + '] = ' + parent[x] + ', so climb from ' + x + '.' })
      x = parent[x]
    }
    let y = start
    while (parent[y] !== y) {
      const next = parent[y]
      parent[y] = x
      frames.push({ view, parent: parent.slice(), size: size.slice(), compress: y, root: x, explain: 'Path compression points ' + y + ' directly at root ' + x + '.' })
      y = next
    }
    return x
  }
  for (const [a, b] of pairs) {
    frames.push({ view, parent: parent.slice(), size: size.slice(), link: [a, b], explain: 'union(' + a + ', ' + b + '): find both roots first.' })
    const ra = find(a)
    const rb = find(b)
    if (ra === rb) {
      frames.push({ view, parent: parent.slice(), size: size.slice(), root: ra, explain: a + ' and ' + b + ' already share root ' + ra + '.' })
      continue
    }
    const [small, big] = size[ra] <= size[rb] ? [ra, rb] : [rb, ra]
    parent[small] = big
    size[big] += size[small]
    frames.push({ view, parent: parent.slice(), size: size.slice(), root: big, at: small, explain: 'Union by size: hang the smaller root ' + small + ' under ' + big + ' (size ' + size[big] + ').' })
  }
  frames.push({ view, parent: parent.slice(), size: size.slice(), explain: 'Compressed trees make later finds near constant: O(α(n)) amortised.' })
  const roots = new Set(Array.from({ length: n }, (_, i) => find(i + 1)))
  return { frames: frames.list, summary: roots.size + ' component(s)' }
}

export function renderDsu(g, frame) {
  const nodes = frame.view.nodes
  const stride = Math.min(46, Math.floor(420 / nodes.length))
  nodes.forEach((node, index) => {
    const root = frame.parent?.[node] === node
    let cls = root ? 'is-good' : ''
    if (frame.at === node) cls += ' is-active'
    if (frame.compress === node) cls += ' is-bright'
    cell(g, index * stride, 20, stride - 6, 32, node, cls)
    label(g, index * stride + (stride - 6) / 2, 70, 'p=' + (frame.parent?.[node] ?? node), 'is-muted')
  })
  return { width: nodes.length * stride, height: 84 }
}

// ---- 06 0/1 knapsack ----
// The first line is `values: ...`, the second `weights: ...`; the maximum weight acts as the capacity.
export function parseKnapsack(text) {
  const pick = key => String(text ?? '').match(new RegExp(key + '\\s*:\\s*([\\d\\s,]+)', 'i'))?.[1]
  const values = splitNumbers(pick('values'))
  const weights = splitNumbers(pick('weights'))
  if (values.length < 2 || weights.length < 2 || values.length > 5 || weights.length > 5) return undefined
  const count = Math.min(values.length, weights.length)
  const capacity = Math.max(...weights.slice(0, count))
  return { weights: weights.slice(0, count), values: values.slice(0, count), capacity }
}

export function buildKnapsack(preset) {
  const { weights, values, capacity } = preset
  const frames = new Frames()
  const view = { weights, values, capacity }
  const reachable = []
  let best = 0
  frames.push({ view, reachable: [], item: -1, explain: 'Sweep weights backwards so each item is used at most once.' })
  for (let item = 0; item < weights.length; item++) {
    for (let w = capacity; w >= weights[item]; w--) {
      const before = w === weights[item] ? 0 : (reachable[w - weights[item]] ?? -1)
      const take = before >= 0 ? before + values[item] : -1
      const keep = reachable[w] ?? -1
      if (take > keep) {
        reachable[w] = take
        best = Math.max(best, take)
        frames.push({ view, reachable: reachable.slice(), item, at: w, from: w - weights[item], explain: 'Item ' + (item + 1) + ' (w ' + weights[item] + ', v ' + values[item] + ') improves dp[' + w + '] to ' + take + '.' })
      } else {
        frames.push({ view, reachable: reachable.slice(), item, at: w, from: w - weights[item], skip: true, explain: 'Taking item ' + (item + 1) + ' at ' + w + ' gives ' + take + ', no better than ' + (keep < 0 ? 'empty' : keep) + '; keep it.' })
      }
    }
  }
  frames.push({ view, reachable: reachable.slice(), item: weights.length, explain: 'Backward sweeps keep dp 1D: best value ' + best + '.' })
  return { frames: frames.list, summary: 'best value ' + best }
}

export function renderKnapsack(g, frame) {
  const { weights, values, capacity } = frame.view
  const padL = 28
  const stride = Math.min(48, Math.floor(400 / (capacity + 1)))
  for (let w = 0; w <= capacity; w++) {
    let cls = ''
    if (frame.at === w) cls += ' is-active'
    if (frame.from === w) cls += ' is-bright'
    cell(g, padL + w * stride, 34, stride - 6, 32, frame.reachable?.[w] ?? (frame.reachable ? '·' : ''), cls)
    label(g, padL + w * stride + (stride - 6) / 2, 24, w, 'is-muted')
  }
  label(g, 4, 24, 'i', 'is-muted is-left')
  label(g, 4, 54, 'dp', 'is-muted is-left')
  const itemStride = 98
  weights.forEach((weight, index) => label(g, 10 + index * itemStride, 86, 'item ' + (index + 1) + ': w' + weight + ' v' + values[index], 'is-muted is-left'))
  const items = 10 + weights.length * itemStride + 8
  return { width: Math.max(padL + (capacity + 1) * stride + 10, items), height: 96 }
}

// ---- 06b grid DP paths ----
export function buildGrid(preset) {
  const grid = preset.grid
  const rows = grid.length
  const cols = grid[0].length
  const frames = new Frames()
  const view = { grid }
  const dp = Array.from({ length: rows }, () => new Array(cols).fill(0))
  frames.push({ view, dp: dp.map(row => row.slice()), cell: null, explain: 'Count paths right/down; each open cell adds the cell above and to its left.' })
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c]) {
        frames.push({ view, dp: dp.map(row => row.slice()), cell: [r, c], explain: '(' + r + ', ' + c + ') is a wall: dp stays 0.' })
        continue
      }
      const up = r > 0 ? dp[r - 1][c] : 0
      const left = c > 0 ? dp[r][c - 1] : 0
      dp[r][c] = r === 0 && c === 0 ? 1 : up + left
      frames.push({ view, dp: dp.map(row => row.slice()), cell: [r, c], parents: [...(r > 0 ? [[r - 1, c]] : []), ...(c > 0 ? [[r, c - 1]] : [])], explain: r === 0 && c === 0 ? 'Start cell: one path to stand here.' : 'Above (' + up + ') + left (' + left + ') = ' + dp[r][c] + ' paths into (' + r + ', ' + c + ').' })
    }
  }
  frames.push({ view, dp: dp.map(row => row.slice()), cell: null, explain: 'Bottom-right holds ' + dp[rows - 1][cols - 1] + ' paths.' })
  return { frames: frames.list, summary: dp[rows - 1][cols - 1] + ' paths' }
}

export function renderGrid(g, frame) {
  const grid = frame.view.grid
  const size = Math.min(54, Math.floor(300 / grid[0].length))
  grid.forEach((row, r) => row.forEach((wall, c) => {
    const cls = wall ? 'is-wall' : frame.cell?.[0] === r && frame.cell?.[1] === c ? 'is-active' : frame.parents?.some(([pr, pc]) => pr === r && pc === c) ? 'is-bright' : ''
    cell(g, c * size, r * size, size - 5, size - 5, wall ? '#' : frame.dp?.[r]?.[c] ?? '', cls)
  }))
  return { width: grid[0].length * size, height: grid.length * size }
}

// ---- 07 graph traversal ----
const GRAPH = {
  nodes: [[40, 40], [150, 22], [150, 92], [262, 52], [262, 120], [360, 80]],
  edges: [[0, 1, 4], [0, 2, 2], [1, 3, 5], [2, 3, 8], [2, 4, 3], [3, 5, 2], [4, 5, 6], [3, 4, 1]]
}
const INF = '∞'

function relaxable(edge, dist) {
  const [a, b, weight] = edge
  return dist[a] + weight < dist[b]
}

export function buildGraph(mode) {
  const frames = new Frames()
  const n = GRAPH.nodes.length
  const dist = new Array(n).fill(Infinity)
  const parent = new Array(n).fill(-1)
  dist[0] = 0
  frames.push({ explain: mode === 'bfs' ? 'BFS walks one layer at a time; every edge costs 1.' : 'Dijkstra finalises the closest unsettled node, then relaxes its edges.', vars: { source: 0 }, dist: dist.map(d => (d === Infinity ? INF : d)) })
  const settled = new Set()
  const queue = [0]
  while (queue.length) {
    if (mode === 'dijkstra') queue.sort((a, b) => dist[a] - dist[b])
    const current = queue.shift()
    if (settled.has(current)) continue
    settled.add(current)
    frames.push({ explain: mode === 'bfs' ? 'Dequeue ' + current + ': the next vertex in its layer.' : 'Pop the minimum from the priority queue: ' + current + ' has the smallest tentative distance, so it is final.', at: current, settled: [...settled], dist: dist.map(d => (d === Infinity ? INF : d)) })
    for (const [a, b, weight] of GRAPH.edges) {
      const other = a === current ? b : b === current ? a : -1
      if (other < 0) continue
      const cost = mode === 'bfs' ? 1 : weight
      if (settled.has(other)) {
        frames.push({ explain: 'Edge ' + current + '–' + other + ': ' + other + ' is already final.', at: current, edge: [current, other], settled: [...settled], dist: dist.map(d => (d === Infinity ? INF : d)) })
        continue
      }
      const candidate = dist[current] + cost
      if (candidate < dist[other]) {
        dist[other] = candidate
        parent[other] = current
        if (!queue.includes(other)) queue.push(other)
        frames.push({ explain: 'Relax ' + current + '–' + other + (mode === 'dijkstra' ? ' (weight ' + weight + ')' : '') + ': dist[' + other + '] = ' + candidate + '.' , at: other, edge: [current, other], settled: [...settled], dist: dist.map(d => (d === Infinity ? INF : d)) })
      } else {
        frames.push({ explain: 'Edge ' + current + '–' + other + ' gives ' + candidate + ', not better than ' + (dist[other] === Infinity ? INF : dist[other]) + '.', edge: [current, other], settled: [...settled], dist: dist.map(d => (d === Infinity ? INF : d)) })
      }
    }
  }
  frames.push({ explain: 'All reachable vertices settled; dist from source is final.', dist: dist.map(d => (d === Infinity ? INF : d)), settled: [...settled] })
  return { frames: frames.list, summary: 'every vertex reached' }
}

export function renderGraph(g, frame) {
  for (const [a, b] of frame.pendingEdges ?? []) void a
  for (const [a, b, weight] of GRAPH.edges) {
    const active = frame.edge && ((frame.edge[0] === a && frame.edge[1] === b) || (frame.edge[0] === b && frame.edge[1] === a))
    const [x1, y1] = GRAPH.nodes[a]
    const [x2, y2] = GRAPH.nodes[b]
    g.append(svg('line', { x1, y1, x2, y2, class: 'viz-edge' + (active ? ' is-active' : ''), 'stroke-width': active ? 3 : 1.5 }))
    const isVertical = Math.abs(x2 - x1) < 12
    const lx = (x1 + x2) / 2 + (isVertical ? 14 : 0)
    const ly = (y1 + y2) / 2 + (isVertical ? 4 : -4)
    label(g, lx, ly, weight, 'is-muted')
  }
  GRAPH.nodes.forEach(([x, y], index) => {
    const cls = frame.at === index ? 'is-active' : frame.settled?.includes(index) ? 'is-good' : ''
    g.append(svg('circle', { cx: x, cy: y, r: 15, class: 'viz-node' + (cls ? ' ' + cls : '') }))
    label(g, x, y + 4, index, cls === 'is-active' ? 'is-bright' : '')
    label(g, x, y + 30, frame.dist?.[index] ?? '', 'is-muted')
  })
  return { width: 400, height: 150 }
}

// ---- 08 Euler tour ----
const TREE_LAYOUT = {
  branch: { parent: [-1, 0, 0, 1, 1, 2, 2], pos: [[200, 20], [110, 66], [290, 66], [62, 112], [158, 112], [242, 112], [338, 112]] },
  chain: { parent: [-1, 0, 1, 2, 3, 4, 5], pos: [[40, 24], [92, 24], [144, 24], [196, 24], [248, 24], [300, 24], [352, 24]] }
}

// Parent lists up to 7 nodes, one 1-based index per node (node 0 is the root).
// A leading -1 is accepted, and a list starting at 0 already means "parent of node 1 is node 0".
export function parseTree(text) {
  const raw = String(text ?? '').trim().split(/[\s,]+/).filter(Boolean).map(value => Number(value === '-' ? -1 : value))
  if (raw.length < 3 || raw.length > 7 || raw.some(value => Number.isNaN(value))) return undefined
  const parent = (raw[0] === -1 ? raw : [-1, ...raw]).map(index => (index > 0 ? index - 1 : index))
  if (parent.some((p, node) => p < -1 || p === node || (p === -1 && node !== 0))) return undefined
  const depth = []
  parent.forEach((p, node) => depth.push(p < 0 ? 0 : depth[p] + 1))
  // Children sit in a slot of their own, so siblings never overlap; parents centre over them.
  const children = parent.map(() => [])
  parent.forEach((p, node) => { if (p >= 0) children[p].push(node) })
  const slot = []
  let leaves = 0
  const place = node => {
    if (!children[node].length) {
      slot[node] = leaves++
      return slot[node]
    }
    const mine = children[node].map(place)
    slot[node] = (mine[0] + mine.at(-1)) / 2
    return slot[node]
  }
  place(0)
  const pos = slot.map((value, node) => [28 + value * 56, 24 + depth[node] * 46])
  return { parent, pos, width: Math.max(140, leaves * 56 + 28) }
}

export function buildTree(preset) {
  const { parent, pos, width } = parseTree((preset.parents ?? preset.parent).join(' '))
  const frames = new Frames()
  const view = { pos, parent, width }
  const children = parent.map(() => [])
  parent.forEach((p, node) => { if (p >= 0) children[p].push(node) })
  const tin = new Array(parent.length).fill(-1)
  const tout = new Array(parent.length).fill(-1)
  let clock = 0
  const order = []
  const visit = node => {
    tin[node] = clock++
    order.push(node)
    frames.push({ view, tin: tin.slice(), tout: tout.slice(), order: order.slice(), at: node, explain: 'Enter ' + node + ': tin[' + node + '] = ' + tin[node] + '; timestamps march forward.' })
    for (const child of children[node]) visit(child)
    tout[node] = clock++
    frames.push({ view, tin: tin.slice(), tout: tout.slice(), order: order.slice(), at: node, explain: 'Leave ' + node + ': tout[' + node + '] = ' + tout[node] + '; its whole subtree sits between tin and tout.' })
  }
  visit(0)
  frames.push({ view, tin: tin.slice(), tout: tout.slice(), order: order.slice(), explain: 'Subtree of node 0 covers slots [tin 0, tout ' + tout[0] + ']; every subtree is one contiguous slice.' })
  return { frames: frames.list, summary: 'tout − tin encodes subtree size' }
}

export function renderTree(g, frame) {
  const { pos, parent } = frame.view
  parent.forEach((p, node) => {
    if (p < 0) return
    g.append(svg('line', { x1: pos[p][0], y1: pos[p][1], x2: pos[node][0], y2: pos[node][1], class: 'viz-edge', 'stroke-width': 1.5 }))
  })
  pos.forEach(([x, y], node) => {
    const cls = frame.at === node ? 'is-active' : frame.tout?.[node] !== undefined && frame.tout[node] >= 0 ? 'is-good' : ''
    g.append(svg('circle', { cx: x, cy: y, r: 14, class: 'viz-node' + (cls ? ' ' + cls : '') }))
    label(g, x, y + 4, node, 'is-bright')
    if (frame.tin?.[node] >= 0) label(g, x, y + 28, frame.tin[node] + '·' + (frame.tout[node] >= 0 ? frame.tout[node] : '…'), 'is-muted')
  })
  return { width: frame.view.width ?? 400, height: Math.max(...pos.map(([, y]) => y)) + 44 }
}

// The flattening is easier to read as the 1D slot array the tour writes.
export function renderTourSlots(g, frame) {
  const stride = 34
  frame.order.forEach((node, slot) => {
    const cls = frame.at === node && frame.tout[node] < 0 ? 'is-active' : frame.tout[node] >= 0 ? 'is-good' : 'is-alt'
    cell(g, slot * stride, 6, stride - 5, 30, node, cls)
    label(g, slot * stride + (stride - 5) / 2, 48, slot, 'is-muted')
  })
  return { width: Math.max(frame.order.length, 6) * stride, height: 56 }
}

// ---- 09 sieve ----
// A single limit from 6 to 60 keeps the grid readable.
export function parseSieve(text) {
  const n = parseInt(splitNumbers(text).at(-1), 10)
  return n >= 6 && n <= 60 ? { n } : undefined
}

export function buildSieve(preset) {
  const n = preset.n
  const frames = new Frames()
  const composite = new Array(n + 1).fill(false)
  frames.push({ n, composite: composite.slice(), explain: 'Cross out everything from p² upward; smaller multiples already have smaller prime factors.' })
  for (let p = 2; p * p <= n; p++) {
    if (composite[p]) {
      frames.push({ n, p, composite: composite.slice(), explain: p + ' is already crossed out, so skip it.' })
      continue
    }
    frames.push({ n, p, composite: composite.slice(), explain: p + ' is prime: start crossing at p² = ' + p * p + '.' })
    for (let multiple = p * p; multiple <= n; multiple += p) {
      composite[multiple] = true
      frames.push({ n, p, at: multiple, composite: composite.slice(), explain: 'Cross out ' + multiple + ' (' + p + ' × ' + multiple / p + ').' })
    }
  }
  const primes = []
  for (let value = 2; value <= n; value++) if (!composite[value]) primes.push(value)
  frames.push({ n, composite: composite.slice(), explain: primes.length + ' primes survive: the rest are composites.' })
  return { frames: frames.list, summary: primes.length + ' primes ≤ ' + n, primes }
}

export function renderSieve(g, frame) {
  const n = frame.n
  const columns = 10
  const size = Math.min(40, Math.floor(330 / columns))
  for (let value = 2; value <= n; value++) {
    const slot = value - 2
    const cls = frame.at === value ? 'is-active' : frame.composite[value] ? 'is-dim' : frame.p !== undefined ? 'is-good' : ''
    cell(g, (slot % columns) * size, Math.floor(slot / columns) * size, size - 5, size - 5, value, cls)
  }
  return { width: columns * size, height: Math.ceil((n - 1) / columns) * size }
}

// ---- 10 KMP prefix function ----
// Letters only, 2 to 12 characters.
export function parseKmp(text) {
  const value = String(text ?? '').toLowerCase().replace(/[^a-z]/g, '')
  return value.length >= 2 && value.length <= 12 ? { text: value } : undefined
}

export function buildKmp(preset) {
  const text = preset.text
  const n = text.length
  const frames = new Frames()
  const pi = new Array(n).fill(0)
  const view = { text }
  frames.push({ view, pi: pi.slice(), i: 0, explain: 'pi[i] = longest proper prefix of text[0..i] that is also its suffix.' })
  let k = 0
  for (let i = 1; i < n; i++) {
    frames.push({ view, pi: pi.slice(), i, k, explain: 'Compare text[' + i + '] = “' + text[i] + '” with text[' + k + '] = “' + text[k] + '”.' })
    while (k > 0 && text[i] !== text[k]) {
      frames.push({ view, pi: pi.slice(), i, k, fallback: k, explain: 'Mismatch: fall back to k = pi[' + (k - 1) + '] = ' + pi[k - 1] + '.' })
      k = pi[k - 1]
    }
    if (text[i] === text[k]) k++
    pi[i] = k
    frames.push({ view, pi: pi.slice(), i, k, explain: 'They match, so pi[' + i + '] = ' + k + '.' })
  }
  return { frames: frames.list, summary: 'no index revisits twice: O(n)' }
}

export function renderKmp(g, frame) {
  const text = frame.view.text
  const stride = Math.min(40, Math.floor(390 / text.length))
  text.split('').forEach((char, index) => {
    let cls = ''
    if (frame.i === index) cls = 'is-active'
    else if (frame.fallback !== undefined && index < frame.fallback) cls = 'is-bad'
    else if (index < frame.k) cls = 'is-good'
    cell(g, index * stride, 18, stride - 5, 34, char, cls)
    label(g, index * stride + (stride - 5) / 2, 68, frame.pi?.[index] ?? '', 'is-muted')
    label(g, index * stride + (stride - 5) / 2, 84, index, 'is-muted')
  })
  return { width: text.length * stride, height: 96 }
}

// ---- 11 Nim xor columns ----
// Up to six pile sizes, each 0 to 15; a zero pile is already an empty column and is kept.
// `agents: ...` and `evidence: ...`; the second line may be shorter and is reused cyclically.
export function parseParallel(text) {
  const pick = key => String(text ?? '').match(new RegExp(key + '\\s*:\\s*([\\d\\s,]+)', 'i'))?.[1]
  const agents = splitNumbers(pick('agents'))
  const evidence = splitNumbers(pick('evidence'))
  if (agents.length < 1 || agents.length > 4 || evidence.length < 1) return undefined
  if (agents.some(a => !(a > 0 && a <= 99)) || evidence.some(e => !(e > 0 && e <= 9))) return undefined
  return { agents, evidence, b: agents.length }
}

// A piece that takes `e` cycles finishes at multiples of `e`, so by time `t` piece `i` is done
// floor(t / e_i) times. Real pieces cap that repeating calendar, so each detective stops at `|evidence|`.
export function piecesDone(agents, evidence, t) {
  return agents.reduce((sum, _, index) =>
    sum + Math.min(Math.floor(t / evidence[index % evidence.length]), evidence.length), 0)
}

// Smallest time at which all pieces are done. Monotone in `t`, which is exactly why binary search works.
export function earliestFinish(agents, evidence) {
  let t = 0
  while (piecesDone(agents, evidence, t) < agents.length && t < 100000) t += 1
  return t
}

export function buildParallel(preset) {
  const { agents, evidence, b } = preset
  const frames = new Frames()
  const finish = earliestFinish(agents, evidence)
  frames.push({ view: { agents, evidence, t: 0 }, vars: { t: 0, found: 0, need: b }, explain: 'Time 0: every detective starts its first piece at once.' })
  for (let time = 1; time <= finish; time++) {
    const done = Math.min(piecesDone(agents, evidence, time), b)
    frames.push({ view: { agents, evidence, t: time }, vars: { t: time, found: done, need: b }, explain: 'Time ' + time + ': ' + done + ' of ' + b + ' pieces found.' })
  }
  frames.push({ view: { agents, evidence, t: finish }, vars: { t: finish, found: b, need: b }, explain: 'Time ' + finish + ' finishes the last piece: the "done by t" check only flips once, so binary search finds ' + finish + ' in a few probes.' })
  return { frames: frames.list, summary: 'finish at minute ' + finish }
}

export function renderParallel(g, frame) {
  const { agents, evidence, t } = frame.view
  const stride = 40
  agents.forEach((_, a) => {
    label(g, 30, a * 48 + 32, 'C' + (a + 1), 'is-muted is-right')
    for (let k = 0; k < 4; k++) {
      const need = evidence[k % evidence.length]
      const found = Math.min(3, Math.floor(t / need))
      cell(g, 40 + k * (stride * 3), a * 48 + 14, stride * 3 - 8, 32,
        (k < evidence.length ? '' : '↺ ') + (k + 1) + ': ' + Math.min(found, k < evidence.length ? 3 : 1) + ' · ' + need + 'u',
        found >= (k < evidence.length ? 3 : 1) ? 'is-good' : found > 0 ? 'is-alt' : '')
    }
  })
  return { width: 40 + 4 * stride * 3, height: agents.length * 48 + 6 }
}

export function parseNim(text) {
  const piles = splitNumbers(text).slice(0, 6)
  if (!piles.length || piles.some(pile => !(pile >= 0 && pile <= 15))) return undefined
  return { piles }
}

export function buildNim(preset) {
  const piles = preset.piles
  const frames = new Frames()
  const bits = Math.max(...piles).toString(2).length || 1
  const columns = Array.from({ length: bits }, (_, bit) => piles.map(pile => (pile >> bit) & 1))
  const xor = columns.reduce((total, column) => total + (column.reduce((sum, bit) => sum + bit, 0) % 2), 0)
  frames.push({ piles, bits, column: bits - 1, explain: 'Write the piles in binary and cancel pairs of 1s in each column.' })
  for (let bit = bits - 1; bit >= 0; bit--) {
    const ones = columns[bit].reduce((sum, value) => sum + value, 0)
    frames.push({ piles, bits, column: bit, odd: ones % 2 === 1, explain: 'Bit ' + bit + ': ' + ones + ' pile(s) have it set, so this column is ' + (ones % 2 ? 'odd (1)' : 'even (0)') + '.' })
  }
  const winning = piles.reduce((a, b) => a ^ b, 0) !== 0
  frames.push({ piles, bits, column: -1, winning, explain: winning ? 'XOR sum ≠ 0: the first player can win with a winning move.' : 'XOR sum = 0: every move breaks it, so the second player wins.' })
  return { frames: frames.list, summary: 'XOR ' + piles.map(pile => pile.toString(2)).join(' ⊕ ') + ' → ' + (winning ? 'First' : 'Second') }
}

export function renderNim(g, frame) {
  const stride = 34
  frame.piles.forEach((pile, row) => {
    const bits = Math.max(1, Math.ceil(frame.bits))
    for (let bit = bits - 1; bit >= 0; bit--) {
      const on = (pile >> bit) & 1
      const x = (bits - 1 - bit) * stride
      const col = frame.column === bit ? (on ? ' is-active' : ' is-dim') : ''
      cell(g, x, row * 30, stride - 5, 26, on, on ? 'is-one' + col : 'is-zero' + col)
    }
    label(g, bits * stride + 14, row * 30 + 18, '= ' + pile, 'is-muted is-left')
  })
  return { width: (Math.max(1, Math.ceil(frame.bits)) * stride) + 56, height: frame.piles.length * 30 + 12 }
}

// ---- advanced lesson visualizers ----

function parseArrayAndQuery(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const validVal = v => Number.isInteger(v) && v >= -99 && v <= 99
  if (/[|;]/.test(trimmed)) {
    const [arrPart, queryPart] = trimmed.split(/[|;](.*)/s)
    const values = splitNumbers(arrPart)
    const query = splitNumbers(queryPart)
    if (values.length < 2 || values.length > 8 || values.some(v => !validVal(v))) return undefined
    if (query.length !== 2 || query.some(v => !Number.isInteger(v))) return undefined
    const [ql, qr] = query
    if (ql < 0 || qr >= values.length || ql > qr) return undefined
    return { values, query: [ql, qr] }
  }
  const values = splitNumbers(trimmed)
  if (values.length < 2 || values.length > 8 || values.some(v => !validVal(v))) return undefined
  const ql = values.length > 2 ? 1 : 0
  const qr = values.length > 3 ? values.length - 2 : values.length - 1
  return { values, query: [ql, qr] }
}

function parseDirectedGraph(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  let n
  let tokens
  if (trimmed.includes(':')) {
    const [head, body] = trimmed.split(/:(.*)/s)
    n = Number(head.trim())
    tokens = String(body ?? '').replace(/->/g, ' ').trim().split(/[\s,;]+/).filter(Boolean).map(Number)
  } else {
    const all = trimmed.replace(/->/g, ' ').split(/[\s,;]+/).filter(Boolean).map(Number)
    n = all[0]
    tokens = all.slice(1)
  }
  if (!Number.isInteger(n) || n < 2 || n > 8) return undefined
  if (tokens.length < 2 || tokens.length % 2 !== 0 || tokens.some(v => !Number.isInteger(v))) return undefined
  const seen = new Set()
  const edges = []
  for (let i = 0; i < tokens.length; i += 2) {
    const u = tokens[i]
    const v = tokens[i + 1]
    if (u < 0 || u >= n || v < 0 || v >= n || u === v) return undefined
    const key = u + '->' + v
    if (seen.has(key)) continue
    seen.add(key)
    edges.push([u, v])
  }
  if (!edges.length || edges.length > 20) return undefined
  return { n, edges }
}

function drawDirectedEdge(g, x1, y1, x2, y2, radius, { active = false, dim = false, offset = 0, stroke = null } = {}) {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy)
  if (dist < 1) return
  const ux = dx / dist
  const uy = dy / dist
  const px = -uy * offset
  const py = ux * offset
  const sx = x1 + ux * radius + px
  const sy = y1 + uy * radius + py
  const ex = x2 - ux * (radius + 3) + px
  const ey = y2 - uy * (radius + 3) + py
  const lineAttrs = {
    x1: sx.toFixed(1),
    y1: sy.toFixed(1),
    x2: ex.toFixed(1),
    y2: ey.toFixed(1),
    class: 'viz-edge' + (active ? ' is-active' : ''),
    'stroke-width': active ? 2.5 : 1.5
  }
  if (dim) lineAttrs.opacity = '0.28'
  if (stroke) lineAttrs.stroke = stroke
  g.append(svg('line', lineAttrs))
  const headLen = 7
  const headWidth = 3.5
  const bx = ex - ux * headLen
  const by = ey - uy * headLen
  const p1x = bx - uy * headWidth
  const p1y = by + ux * headWidth
  const p2x = bx + uy * headWidth
  const p2y = by - ux * headWidth
  const arrowAttrs = {
    points: `${ex.toFixed(1)},${ey.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
    fill: stroke ?? (active ? '#4ade80' : '#6b7280')
  }
  if (dim) arrowAttrs.opacity = '0.28'
  g.append(svg('polygon', arrowAttrs))
}

// ---- lesson: segment_tree ----
export function parseSegmentTree(text) {
  return parseArrayAndQuery(text)
}

export function buildSegmentTree(preset) {
  const values = preset.values.slice()
  const n = values.length
  const [ql, qr] = preset.query
  const frames = new Frames()
  const nodes = []
  const byId = new Map()
  let maxDepth = 0

  const layout = (id, l, r, depth) => {
    maxDepth = Math.max(maxDepth, depth)
    if (l === r) {
      const node = { id, l, r, depth, slot: l, leftId: null, rightId: null }
      nodes.push(node)
      byId.set(id, node)
      return node.slot
    }
    const mid = (l + r) >> 1
    const leftSlot = layout(id * 2, l, mid, depth + 1)
    const rightSlot = layout(id * 2 + 1, mid + 1, r, depth + 1)
    const node = { id, l, r, depth, slot: (leftSlot + rightSlot) / 2, leftId: id * 2, rightId: id * 2 + 1 }
    nodes.push(node)
    byId.set(id, node)
    return node.slot
  }
  layout(1, 0, n - 1, 0)
  nodes.sort((a, b) => a.depth - b.depth || a.l - b.l)

  const tree = {}
  const view = { values, nodes, maxDepth, query: [ql, qr] }
  frames.push({
    view,
    tree: { ...tree },
    phase: 'build',
    vars: { phase: 'build', n, query: `[${ql}..${qr}]` },
    explain: 'Build the segment tree bottom-up over [' + 0 + '..' + (n - 1) + '], then fold O(log n) nodes for sum([' + ql + '..' + qr + ']).'
  })

  const buildRec = (id, l, r) => {
    if (l === r) {
      tree[id] = values[l]
      frames.push({
        view,
        tree: { ...tree },
        phase: 'build',
        active: id,
        vars: { phase: 'build', node: id, range: `[${l}..${r}]`, sum: tree[id] },
        explain: 'Leaf node ' + id + ' covers [' + l + '..' + r + '] and stores a[' + l + '] = ' + values[l] + '.'
      })
      return tree[id]
    }
    const mid = (l + r) >> 1
    const leftSum = buildRec(id * 2, l, mid)
    const rightSum = buildRec(id * 2 + 1, mid + 1, r)
    tree[id] = leftSum + rightSum
    frames.push({
      view,
      tree: { ...tree },
      phase: 'build',
      active: id,
      contributors: [id * 2, id * 2 + 1],
      vars: { phase: 'build', node: id, range: `[${l}..${r}]`, sum: tree[id] },
      explain: 'Merge children into node ' + id + ' [' + l + '..' + r + ']: ' + leftSum + ' + ' + rightSum + ' = ' + tree[id] + '.'
    })
    return tree[id]
  }
  buildRec(1, 0, n - 1)

  const visited = []
  const taken = []
  const skipped = []
  let runningSum = 0

  frames.push({
    view,
    tree: { ...tree },
    phase: 'query',
    visited: [],
    taken: [],
    skipped: [],
    vars: { phase: 'query', query: `[${ql}..${qr}]`, sum: 0, folded: 0 },
    explain: 'Tree built. Now answer range sum query [' + ql + '..' + qr + '] starting at root node 1.'
  })

  const queryRec = (id, l, r) => {
    visited.push(id)
    if (r < ql || l > qr) {
      skipped.push(id)
      frames.push({
        view,
        tree: { ...tree },
        phase: 'query',
        active: id,
        visited: visited.slice(),
        taken: taken.slice(),
        skipped: skipped.slice(),
        vars: { phase: 'query', node: id, range: `[${l}..${r}]`, sum: runningSum, folded: taken.length },
        explain: 'Node ' + id + ' [' + l + '..' + r + '] is disjoint from [' + ql + '..' + qr + ']: prune and return 0.'
      })
      return 0
    }
    if (ql <= l && r <= qr) {
      taken.push(id)
      runningSum += tree[id]
      frames.push({
        view,
        tree: { ...tree },
        phase: 'query',
        active: id,
        visited: visited.slice(),
        taken: taken.slice(),
        skipped: skipped.slice(),
        vars: { phase: 'query', node: id, range: `[${l}..${r}]`, sum: runningSum, folded: taken.length },
        explain: 'Node ' + id + ' [' + l + '..' + r + '] lies inside [' + ql + '..' + qr + ']: fold ' + tree[id] + ' directly (running sum = ' + runningSum + ').'
      })
      return tree[id]
    }
    frames.push({
      view,
      tree: { ...tree },
      phase: 'query',
      active: id,
      visited: visited.slice(),
      taken: taken.slice(),
      skipped: skipped.slice(),
      vars: { phase: 'query', node: id, range: `[${l}..${r}]`, sum: runningSum, folded: taken.length },
      explain: 'Node ' + id + ' [' + l + '..' + r + '] partially overlaps [' + ql + '..' + qr + ']: descend into both halves.'
    })
    const mid = (l + r) >> 1
    return queryRec(id * 2, l, mid) + queryRec(id * 2 + 1, mid + 1, r)
  }

  const answer = queryRec(1, 0, n - 1)
  frames.push({
    view,
    tree: { ...tree },
    phase: 'done',
    visited: visited.slice(),
    taken: taken.slice(),
    skipped: skipped.slice(),
    answer,
    vars: { phase: 'done', query: `[${ql}..${qr}]`, answer, folded: taken.length, visited: visited.length },
    explain: 'Query [' + ql + '..' + qr + '] = ' + answer + ' by folding ' + taken.length + ' tree node(s) out of ' + nodes.length + '.'
  })

  return {
    frames: frames.list,
    summary: 'sum[' + ql + '..' + qr + '] = ' + answer + ' (' + taken.length + ' nodes)',
    answer,
    taken: taken.slice()
  }
}

export function renderSegmentTree(g, frame) {
  const { values, nodes, maxDepth, query } = frame.view
  const n = values.length
  const stride = Math.max(48, Math.min(62, Math.floor(420 / n)))
  const boxW = Math.min(44, stride - 6)
  const boxH = 26
  const rowGap = 50
  const padX = 28
  const topY = 14
  const byId = new Map(nodes.map(node => [node.id, node]))
  const posOf = node => [padX + node.slot * stride, topY + node.depth * rowGap]

  for (const node of nodes) {
    const [px, py] = posOf(node)
    for (const childId of [node.leftId, node.rightId]) {
      if (!childId) continue
      const child = byId.get(childId)
      const [cx, cy] = posOf(child)
      const edgeActive =
        (frame.active === node.id && frame.contributors?.includes(childId)) ||
        frame.taken?.includes(childId) ||
        frame.active === childId
      g.append(svg('line', {
        x1: px,
        y1: py + boxH,
        x2: cx,
        y2: cy,
        class: 'viz-edge' + (edgeActive ? ' is-active' : ''),
        'stroke-width': edgeActive ? 2.2 : 1.3
      }))
    }
  }

  for (const node of nodes) {
    const [cx, cy] = posOf(node)
    const val = frame.tree?.[node.id]
    let cls = val === undefined ? 'is-dim' : 'is-alt'
    if (frame.contributors?.includes(node.id)) cls = 'is-window'
    if (frame.visited?.includes(node.id)) cls = 'is-window'
    if (frame.skipped?.includes(node.id)) cls = 'is-dim'
    if (frame.taken?.includes(node.id)) cls = 'is-good'
    if (frame.active === node.id) cls = 'is-active'
    cell(g, cx - boxW / 2, cy, boxW, boxH, val === undefined ? '·' : val, cls)
    label(g, cx, cy + boxH + 11, node.l === node.r ? '[' + node.l + ']' : '[' + node.l + '..' + node.r + ']', frame.taken?.includes(node.id) ? 'is-good' : 'is-muted')
  }

  const baseY = topY + (maxDepth + 1) * rowGap + 14
  const [ql, qr] = query
  values.forEach((v, i) => {
    const cx = padX + i * stride
    const inQ = frame.phase !== 'build' && i >= ql && i <= qr
    cell(g, cx - boxW / 2, baseY, boxW, 24, v, inQ ? 'is-window' : '')
    label(g, cx, baseY + 36, i, 'is-muted')
  })
  if (frame.phase !== 'build') {
    const x1 = padX + ql * stride - boxW / 2 - 3
    const x2 = padX + qr * stride + boxW / 2 + 3
    g.append(svg('rect', { x: x1, y: baseY - 3, width: x2 - x1, height: 30, class: 'viz-outline' }))
  }
  const width = Math.max(260, padX * 2 + (n - 1) * stride + boxW / 2 + 8)
  return { width, height: baseY + 46 }
}

// ---- lesson: topological_sort (Kahn's Algorithm) ----
export function parseTopoSort(text) {
  return parseDirectedGraph(text)
}

function layoutDag(n, edges) {
  const adj = Array.from({ length: n }, () => [])
  const indeg = new Array(n).fill(0)
  for (const [u, v] of edges) {
    adj[u].push(v)
    indeg[v]++
  }
  const layer = new Array(n).fill(-1)
  const queue = []
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) {
      layer[i] = 0
      queue.push(i)
    }
  }
  const rem = indeg.slice()
  let maxLayer = 0
  while (queue.length) {
    const u = queue.shift()
    maxLayer = Math.max(maxLayer, layer[u])
    for (const v of adj[u]) {
      rem[v]--
      if (rem[v] === 0) {
        layer[v] = layer[u] + 1
        queue.push(v)
      }
    }
  }
  let cycleCol = maxLayer + 1
  for (let i = 0; i < n; i++) {
    if (layer[i] === -1) {
      layer[i] = cycleCol
      cycleCol++
    }
  }
  const groups = new Map()
  for (let i = 0; i < n; i++) {
    const col = layer[i]
    if (!groups.has(col)) groups.set(col, [])
    groups.get(col).push(i)
  }
  const cols = [...groups.keys()].sort((a, b) => a - b)
  const maxRows = Math.max(...cols.map(c => groups.get(c).length))
  const colGap = cols.length > 1 ? Math.min(92, Math.floor(330 / (cols.length - 1))) : 0
  const rowGap = 56
  const graphH = Math.max(110, (maxRows - 1) * rowGap + 72)
  const pos = new Array(n)
  cols.forEach((col, ci) => {
    const items = groups.get(col)
    const span = (items.length - 1) * rowGap
    const startY = (graphH - span) / 2
    items.forEach((node, ri) => {
      pos[node] = [44 + ci * colGap, startY + ri * rowGap]
    })
  })
  const width = Math.max(360, 88 + Math.max(0, cols.length - 1) * colGap)
  return { pos, width, graphH }
}

export function buildTopoSort(preset) {
  const { n, edges } = preset
  const adj = Array.from({ length: n }, () => [])
  const indeg = new Array(n).fill(0)
  for (const [u, v] of edges) {
    adj[u].push(v)
    indeg[v]++
  }
  adj.forEach(list => list.sort((a, b) => a - b))
  const { pos, width, graphH } = layoutDag(n, edges)
  const view = { n, edges, pos, width, graphH }
  const frames = new Frames()

  const queue = []
  for (let v = 0; v < n; v++) if (indeg[v] === 0) queue.push(v)
  const order = []
  const removedEdges = new Set()

  frames.push({
    view,
    indeg: indeg.slice(),
    queue: queue.slice(),
    order: [],
    removed: [],
    vars: { queue: queue.slice(), order: [], remaining: n },
    explain: queue.length
      ? 'Start Kahn’s algorithm: vertices ' + queue.join(', ') + ' have indegree 0 and enter the queue.'
      : 'Start Kahn’s algorithm: no vertex has indegree 0, so every vertex is blocked by a cycle.'
  })

  while (queue.length) {
    const u = queue.shift()
    order.push(u)
    frames.push({
      view,
      indeg: indeg.slice(),
      queue: queue.slice(),
      order: order.slice(),
      removed: [...removedEdges],
      active: u,
      vars: { active: u, queue: queue.slice(), order: order.slice(), remaining: n - order.length },
      explain: 'Dequeue vertex ' + u + ' (indegree 0) and append it to the topological order.'
    })
    for (const v of adj[u]) {
      removedEdges.add(u + '->' + v)
      indeg[v]--
      const becameReady = indeg[v] === 0
      if (becameReady) queue.push(v)
      frames.push({
        view,
        indeg: indeg.slice(),
        queue: queue.slice(),
        order: order.slice(),
        removed: [...removedEdges],
        active: u,
        edge: [u, v],
        relaxed: v,
        vars: { edge: `${u}→${v}`, [`in[${v}]`]: indeg[v], queue: queue.slice(), order: order.slice() },
        explain: becameReady
          ? 'Remove edge ' + u + ' → ' + v + ': indeg[' + v + '] drops to 0, so enqueue ' + v + '.'
          : 'Remove edge ' + u + ' → ' + v + ': indeg[' + v + '] drops to ' + indeg[v] + '.'
      })
    }
  }

  const hasCycle = order.length < n
  const blocked = []
  for (let v = 0; v < n; v++) if (!order.includes(v)) blocked.push(v)
  frames.push({
    view,
    indeg: indeg.slice(),
    queue: [],
    order: order.slice(),
    removed: [...removedEdges],
    blocked,
    done: true,
    vars: { order: order.slice(), ordered: order.length, total: n, cycle: hasCycle ? 'yes' : 'no' },
    explain: hasCycle
      ? 'Queue empty with ' + blocked.length + ' vertex(es) still having indegree > 0 (' + blocked.join(', ') + '): directed cycle detected.'
      : 'All ' + n + ' vertices ordered: ' + order.join(' → ') + '. Every edge points forward.'
  })

  return {
    frames: frames.list,
    summary: hasCycle ? 'cycle detected (' + blocked.length + ' stuck)' : 'order: ' + order.join(' → '),
    order: order.slice(),
    hasCycle
  }
}

export function renderTopoSort(g, frame) {
  const { n, edges, pos, width, graphH } = frame.view
  const edgeSet = new Set(edges.map(([u, v]) => u + '->' + v))
  const removed = new Set(frame.removed ?? [])
  const radius = 15

  for (const [u, v] of edges) {
    const key = u + '->' + v
    const active = frame.edge && frame.edge[0] === u && frame.edge[1] === v
    const dim = removed.has(key) && !active
    const offset = edgeSet.has(v + '->' + u) ? 5 : 0
    drawDirectedEdge(g, pos[u][0], pos[u][1], pos[v][0], pos[v][1], radius, { active, dim, offset })
  }

  for (let v = 0; v < n; v++) {
    const [x, y] = pos[v]
    const inOrder = frame.order?.includes(v)
    const inQueue = frame.queue?.includes(v)
    const isBlocked = frame.blocked?.includes(v)
    const isActive = frame.active === v
    let cls = ''
    if (isActive) cls = ' is-active'
    else if (inOrder) cls = ' is-good'
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (isBlocked) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f87171'
      attrs['stroke-width'] = 2
    } else if (inQueue && !isActive) {
      attrs.fill = '#1d2c1e'
      attrs.stroke = '#4ade80'
      attrs['stroke-dasharray'] = '3 2'
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, v, isActive || inOrder ? 'is-bright' : '')
    const deg = frame.indeg?.[v] ?? 0
    const degCls = isBlocked ? 'is-bad' : inQueue ? 'is-good' : 'is-muted'
    label(g, x, y + 28, 'in=' + deg, degCls)
  }

  const stripY1 = graphH + 14
  label(g, 8, stripY1 + 16, 'Queue', 'is-left is-muted')
  if (frame.queue?.length) {
    frame.queue.forEach((v, idx) => cell(g, 58 + idx * 32, stripY1, 28, 24, v, 'is-window'))
  } else {
    label(g, 64, stripY1 + 16, 'empty', 'is-left is-muted')
  }

  const stripY2 = graphH + 48
  label(g, 8, stripY2 + 16, 'Order', 'is-left is-muted')
  if (frame.order?.length) {
    frame.order.forEach((v, idx) => cell(g, 58 + idx * 32, stripY2, 28, 24, v, 'is-good'))
  } else {
    label(g, 64, stripY2 + 16, '—', 'is-left is-muted')
  }

  const stripW = 64 + Math.max(n, 4) * 32
  return { width: Math.max(width, stripW), height: stripY2 + 34 }
}

// ---- lesson: sparse_table (RMQ) ----
export function parseSparseTable(text) {
  return parseArrayAndQuery(text)
}

export function buildSparseTable(preset) {
  const values = preset.values.slice()
  const n = values.length
  const [ql, qr] = preset.query
  const levels = Math.floor(Math.log2(n)) + 1
  const st = Array.from({ length: levels }, () => new Array(n).fill(null))
  const frames = new Frames()
  const view = { values, levels, query: [ql, qr] }
  const snap = () => st.map(row => row.slice())

  frames.push({
    view,
    st: snap(),
    phase: 'build',
    vars: { phase: 'build', n, levels, query: `[${ql}..${qr}]` },
    explain: 'Build sparse table st[k][i] = min over 2^k elements starting at i, then answer RMQ([' + ql + '..' + qr + ']) in O(1).'
  })

  for (let i = 0; i < n; i++) st[0][i] = values[i]
  frames.push({
    view,
    st: snap(),
    phase: 'build',
    rowActive: 0,
    vars: { phase: 'build', k: 0, span: 1 },
    explain: 'Base level k = 0 (length 2⁰ = 1): copy st[0][i] = a[i] for every index.'
  })

  for (let k = 1; k < levels; k++) {
    const half = 1 << (k - 1)
    const span = 1 << k
    for (let i = 0; i + span <= n; i++) {
      const left = st[k - 1][i]
      const right = st[k - 1][i + half]
      st[k][i] = Math.min(left, right)
      frames.push({
        view,
        st: snap(),
        phase: 'build',
        active: [k, i],
        sources: [[k - 1, i], [k - 1, i + half]],
        vars: { phase: 'build', k, i, span, left, right, min: st[k][i] },
        explain: 'st[' + k + '][' + i + '] = min(st[' + (k - 1) + '][' + i + ']=' + left + ', st[' + (k - 1) + '][' + (i + half) + ']=' + right + ') = ' + st[k][i] + '.'
      })
    }
  }

  const len = qr - ql + 1
  const k = Math.floor(Math.log2(len))
  const span = 1 << k
  const i1 = ql
  const i2 = qr - span + 1
  const v1 = st[k][i1]
  const v2 = st[k][i2]
  const answer = Math.min(v1, v2)

  frames.push({
    view,
    st: snap(),
    phase: 'query',
    queryBlocks: { k, span, i1, i2 },
    vars: { phase: 'query', query: `[${ql}..${qr}]`, len, k, span },
    explain: 'Query [' + ql + '..' + qr + '] has length ' + len + ': pick k = ⌊log₂(' + len + ')⌋ = ' + k + ' (block length 2^' + k + ' = ' + span + ').'
  })

  frames.push({
    view,
    st: snap(),
    phase: 'done',
    queryBlocks: { k, span, i1, i2 },
    picks: [[k, i1], [k, i2]],
    answer,
    vars: { phase: 'done', query: `[${ql}..${qr}]`, k, left: v1, right: v2, answer },
    explain: 'Overlap [' + i1 + '..' + (i1 + span - 1) + '] and [' + i2 + '..' + qr + ']: min(st[' + k + '][' + i1 + ']=' + v1 + ', st[' + k + '][' + i2 + ']=' + v2 + ') = ' + answer + '.'
  })

  return {
    frames: frames.list,
    summary: 'min[' + ql + '..' + qr + '] = ' + answer + ' (k=' + k + ')',
    answer,
    table: snap(),
    queryInfo: { ql, qr, k, i1, i2 }
  }
}

export function renderSparseTable(g, frame) {
  const { values, levels, query } = frame.view
  const n = values.length
  const labelW = 68
  const stride = Math.max(36, Math.min(44, Math.floor(350 / n)))
  const cellW = stride - 6
  const cellH = 26
  const rowGap = 32
  const [ql, qr] = query

  label(g, labelW - 8, 28, 'a[i]', 'is-right is-muted')
  values.forEach((v, i) => {
    const inQ = frame.phase !== 'build' && i >= ql && i <= qr
    cell(g, labelW + i * stride, 10, cellW, cellH, v, inQ ? 'is-window' : '')
    label(g, labelW + i * stride + cellW / 2, 48, i, 'is-muted')
  })

  const tableTop = 62
  for (let k = 0; k < levels; k++) {
    const span = 1 << k
    const y = tableTop + k * rowGap
    label(g, labelW - 8, y + 17, 'k=' + k + ' (' + span + ')', 'is-right is-muted')
    for (let i = 0; i < n; i++) {
      const valid = i + span <= n
      const val = frame.st?.[k]?.[i]
      let cls = !valid ? 'is-dim' : val === null || val === undefined ? 'is-alt' : ''
      if (frame.rowActive === k && valid) cls = 'is-good'
      if (frame.sources?.some(([sk, si]) => sk === k && si === i)) cls = 'is-window'
      if (frame.picks?.some(([pk, pi]) => pk === k && pi === i)) cls = 'is-good'
      if (frame.active?.[0] === k && frame.active?.[1] === i) cls = 'is-active'
      cell(g, labelW + i * stride, y, cellW, cellH, !valid ? '·' : val ?? '', cls)
    }
  }

  let height = tableTop + levels * rowGap + 12
  if (frame.queryBlocks) {
    const { span, i1, i2 } = frame.queryBlocks
    const barY = tableTop + levels * rowGap + 6
    const x1 = labelW + i1 * stride
    const w = span * stride - 6
    const x2 = labelW + i2 * stride
    g.append(svg('rect', { x: x1, y: barY, width: w, height: 10, class: 'viz-bar is-good' }))
    g.append(svg('rect', { x: x2, y: barY + 14, width: w, height: 10, class: 'viz-bar is-good', opacity: '0.78' }))
    label(g, labelW - 8, barY + 9, 'L-blk', 'is-right is-good')
    label(g, labelW - 8, barY + 23, 'R-blk', 'is-right is-good')
    if (frame.answer !== undefined) {
      label(g, labelW + (n * stride) / 2, barY + 42, 'O(1) min = ' + frame.answer, 'is-bright')
      height = barY + 52
    } else {
      height = barY + 32
    }
  }
  return { width: labelW + n * stride + 12, height }
}

// ---- lesson: strongly_connected_components (Kosaraju) ----
export function parseScc(text) {
  return parseDirectedGraph(text)
}

const SCC_COLORS = [
  { fill: '#1b3320', stroke: '#4ade80' },
  { fill: '#1b2838', stroke: '#60a5fa' },
  { fill: '#332417', stroke: '#fbbf24' },
  { fill: '#2e1d36', stroke: '#c084fc' },
  { fill: '#183330', stroke: '#2dd4bf' },
  { fill: '#361d29', stroke: '#f472b6' },
  { fill: '#2a2d1b', stroke: '#a3e635' },
  { fill: '#331a17', stroke: '#f87171' }
]

export function buildScc(preset) {
  const { n, edges } = preset
  const adj = Array.from({ length: n }, () => [])
  const radj = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    radj[v].push(u)
  }
  adj.forEach(list => list.sort((a, b) => a - b))
  radj.forEach(list => list.sort((a, b) => a - b))

  const cx = 195
  const cy = 92
  const rx = n <= 4 ? 105 : 132
  const ry = n <= 4 ? 54 : 62
  const pos = Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI * 0.75 + (2 * Math.PI * i) / n
    return [Math.round(cx + rx * Math.cos(angle)), Math.round(cy + ry * Math.sin(angle))]
  })
  const view = { n, edges, pos }
  const frames = new Frames()

  const vis1 = new Array(n).fill(false)
  const stack = []

  frames.push({
    view,
    phase: 'pass1',
    reversed: false,
    visited: [],
    stack: [],
    compId: new Array(n).fill(-1),
    sccs: [],
    vars: { phase: 'pass1', stack: [], sccs: 0 },
    explain: 'Kosaraju Pass 1: run DFS on G and push each vertex to the stack when its search finishes.'
  })

  const dfs1 = (u, parentEdge) => {
    vis1[u] = true
    frames.push({
      view,
      phase: 'pass1',
      reversed: false,
      active: u,
      edge: parentEdge,
      visited: vis1.map((v, i) => (v ? i : -1)).filter(i => i >= 0),
      stack: stack.slice(),
      compId: new Array(n).fill(-1),
      sccs: [],
      vars: { phase: 'pass1', visit: u, stack: stack.slice() },
      explain: 'Pass 1 DFS enters vertex ' + u + ' and explores its outgoing edges in G.'
    })
    for (const v of adj[u]) {
      if (!vis1[v]) dfs1(v, [u, v])
    }
    stack.push(u)
    frames.push({
      view,
      phase: 'pass1',
      reversed: false,
      active: u,
      finished: u,
      visited: vis1.map((v, i) => (v ? i : -1)).filter(i => i >= 0),
      stack: stack.slice(),
      compId: new Array(n).fill(-1),
      sccs: [],
      vars: { phase: 'pass1', finished: u, stack: stack.slice() },
      explain: 'Finish vertex ' + u + ': push ' + u + ' onto the finish-time stack.'
    })
  }

  for (let u = 0; u < n; u++) {
    if (!vis1[u]) dfs1(u, null)
  }

  const remainingStack = stack.slice()
  const compId = new Array(n).fill(-1)
  const sccs = []

  frames.push({
    view,
    phase: 'reverse',
    reversed: true,
    visited: [],
    stack: remainingStack.slice(),
    compId: compId.slice(),
    sccs: [],
    vars: { phase: 'pass2', stack: remainingStack.slice(), sccs: 0 },
    explain: 'Reverse every edge to form Gᵀ, then pop vertices from the finish-time stack to peel off SCCs.'
  })

  const dfs2 = (u, cid, members, parentEdge) => {
    compId[u] = cid
    members.push(u)
    frames.push({
      view,
      phase: 'pass2',
      reversed: true,
      active: u,
      edge: parentEdge,
      stack: remainingStack.slice(),
      compId: compId.slice(),
      sccs: sccs.map(c => c.slice()).concat([members.slice()]),
      vars: { phase: 'pass2', active: u, component: 'C' + cid, members: members.slice(), stack: remainingStack.slice() },
      explain: 'Pass 2 on Gᵀ reaches vertex ' + u + ' and assigns it to SCC C' + cid + '.'
    })
    for (const v of radj[u]) {
      if (compId[v] === -1) dfs2(v, cid, members, [u, v])
    }
  }

  while (remainingStack.length) {
    const u = remainingStack.pop()
    if (compId[u] !== -1) continue
    const cid = sccs.length
    const members = []
    dfs2(u, cid, members, null)
    members.sort((a, b) => a - b)
    sccs.push(members)
    frames.push({
      view,
      phase: 'pass2',
      reversed: true,
      stack: remainingStack.slice(),
      compId: compId.slice(),
      sccs: sccs.map(c => c.slice()),
      vars: { phase: 'pass2', component: 'C' + cid, members: members.slice(), sccs: sccs.length },
      explain: 'Completed SCC C' + cid + ' = {' + members.join(', ') + '} — no further vertices are reachable in Gᵀ.'
    })
  }

  const dagEdges = new Set()
  for (const [u, v] of edges) {
    if (compId[u] !== compId[v]) dagEdges.add(compId[u] + '→' + compId[v])
  }

  frames.push({
    view,
    phase: 'done',
    reversed: false,
    stack: [],
    compId: compId.slice(),
    sccs: sccs.map(c => c.slice()),
    dagEdges: [...dagEdges],
    vars: { phase: 'done', sccs: sccs.length, condensationEdges: dagEdges.size },
    explain: 'Found ' + sccs.length + ' strongly connected component(s): ' + sccs.map((c, i) => 'C' + i + '={' + c.join(',') + '}').join(' ') + '.'
  })

  return {
    frames: frames.list,
    summary: sccs.length + ' SCC(s)',
    sccs: sccs.map(c => c.slice()),
    compId: compId.slice()
  }
}

export function renderScc(g, frame) {
  const { n, edges, pos } = frame.view
  const directed = frame.reversed ? edges.map(([u, v]) => [v, u]) : edges
  const edgeSet = new Set(directed.map(([u, v]) => u + '->' + v))
  const radius = 15

  const titleText =
    frame.phase === 'pass1' ? 'Pass 1 · Original graph G'
      : frame.phase === 'done' ? 'Condensed SCCs on G'
        : 'Pass 2 · Reversed graph Gᵀ'
  label(g, 195, 14, titleText, frame.phase === 'done' ? 'is-bright' : 'is-muted')

  for (const [u, v] of directed) {
    const active = frame.edge && frame.edge[0] === u && frame.edge[1] === v
    const offset = edgeSet.has(v + '->' + u) ? 5 : 0
    const sameScc = frame.phase === 'done' && frame.compId?.[u] >= 0 && frame.compId[u] === frame.compId[v]
    const stroke = sameScc ? SCC_COLORS[frame.compId[u] % SCC_COLORS.length].stroke : null
    drawDirectedEdge(g, pos[u][0], pos[u][1], pos[v][0], pos[v][1], radius, { active, offset, stroke })
  }

  for (let v = 0; v < n; v++) {
    const [x, y] = pos[v]
    const cid = frame.compId?.[v] ?? -1
    const isActive = frame.active === v
    const isVisited = frame.visited?.includes(v)
    const inStack = frame.phase === 'pass1' && frame.stack?.includes(v)
    let cls = isActive ? ' is-active' : inStack ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (cid >= 0 && !isActive) {
      const palette = SCC_COLORS[cid % SCC_COLORS.length]
      attrs.fill = palette.fill
      attrs.stroke = palette.stroke
      attrs['stroke-width'] = 2
    } else if (isVisited && !inStack && !isActive) {
      attrs.stroke = '#4ade80'
      attrs['stroke-dasharray'] = '3 2'
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, v, isActive || cid >= 0 ? 'is-bright' : '')
    if (cid >= 0) label(g, x, y + 27, 'C' + cid, 'is-good')
  }

  const stackY = 186
  label(g, 8, stackY + 16, 'Stack', 'is-left is-muted')
  if (frame.stack?.length) {
    frame.stack.forEach((v, idx) => cell(g, 58 + idx * 32, stackY, 28, 24, v, idx === frame.stack.length - 1 ? 'is-window' : 'is-alt'))
  } else {
    label(g, 64, stackY + 16, frame.phase === 'done' ? 'done' : 'empty', 'is-left is-muted')
  }

  const sccY = 220
  label(g, 8, sccY + 16, 'SCCs', 'is-left is-muted')
  let xCursor = 58
  if (frame.sccs?.length) {
    frame.sccs.forEach((members, idx) => {
      const text = 'C' + idx + ':{' + members.join(',') + '}'
      const w = Math.max(46, text.length * 7 + 12)
      cell(g, xCursor, sccY, w, 24, text, 'is-good')
      xCursor += w + 6
    })
  } else {
    label(g, 64, sccY + 16, '—', 'is-left is-muted')
  }

  const width = Math.max(390, xCursor + 10, 64 + Math.max(n, 4) * 32)
  return { width, height: sccY + 34 }
}

// ---- lesson: geometry_basics (Andrew's Monotone Chain Convex Hull) ----
export function cross2D(o, a, b) {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
}

export function parseConvexHull(text) {
  const cleaned = String(text ?? '').replace(/[()]/g, ' ').trim()
  if (!cleaned) return undefined
  const nums = cleaned.split(/[\s,;]+/).filter(Boolean).map(Number)
  if (nums.length < 6 || nums.length > 24 || nums.length % 2 !== 0) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < -20 || v > 20)) return undefined
  const seen = new Set()
  const points = []
  for (let i = 0; i < nums.length; i += 2) {
    const key = nums[i] + ',' + nums[i + 1]
    if (seen.has(key)) continue
    seen.add(key)
    points.push([nums[i], nums[i + 1]])
  }
  return points.length >= 3 ? { points } : undefined
}

export function buildConvexHull(preset) {
  const dedup = new Map()
  for (const pt of preset.points) dedup.set(pt[0] + ',' + pt[1], [pt[0], pt[1]])
  const pts = [...dedup.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const view = { points: pts }
  const frames = new Frames()
  const ptStr = p => '(' + p[0] + ',' + p[1] + ')'

  frames.push({
    view,
    phase: 'sort',
    lower: [],
    upper: [],
    vars: { phase: 'sort', points: pts.length },
    explain: 'Sort all ' + pts.length + ' points lexicographically by (x, y) before building lower and upper chains.'
  })

  const buildChain = (indices, chainName, fixedLower) => {
    const chain = []
    for (const idx of indices) {
      const p = pts[idx]
      while (chain.length >= 2) {
        const o = chain[chain.length - 2]
        const a = chain[chain.length - 1]
        const c = cross2D(o, a, p)
        if (c <= 0) {
          const turn = c < 0 ? 'CW' : 'collinear'
          frames.push({
            view,
            phase: chainName,
            lower: fixedLower ? fixedLower.slice() : chain.slice(),
            upper: fixedLower ? chain.slice() : [],
            active: p,
            test: [o, a, p],
            popped: a,
            cross: c,
            turn,
            vars: { phase: chainName, candidate: ptStr(p), cross: c, turn, action: 'pop ' + ptStr(a) },
            explain: 'Cross(' + ptStr(o) + ', ' + ptStr(a) + ', ' + ptStr(p) + ') = ' + c + ' (' + turn + '): pop ' + ptStr(a) + ' from the ' + chainName + ' hull.'
          })
          chain.pop()
        } else {
          frames.push({
            view,
            phase: chainName,
            lower: fixedLower ? fixedLower.slice() : chain.slice(),
            upper: fixedLower ? chain.slice() : [],
            active: p,
            test: [o, a, p],
            cross: c,
            turn: 'CCW',
            vars: { phase: chainName, candidate: ptStr(p), cross: c, turn: 'CCW', action: 'keep' },
            explain: 'Cross(' + ptStr(o) + ', ' + ptStr(a) + ', ' + ptStr(p) + ') = ' + c + ' (CCW left turn): keep ' + ptStr(a) + '.'
          })
          break
        }
      }
      chain.push(p)
      frames.push({
        view,
        phase: chainName,
        lower: fixedLower ? fixedLower.slice() : chain.slice(),
        upper: fixedLower ? chain.slice() : [],
        active: p,
        vars: { phase: chainName, added: ptStr(p), chainSize: chain.length },
        explain: 'Append ' + ptStr(p) + ' to the ' + chainName + ' hull chain (' + chain.length + ' vertex(es)).'
      })
    }
    return chain
  }

  const forward = pts.map((_, i) => i)
  const backward = forward.slice().reverse()
  const lower = buildChain(forward, 'lower', null)
  const upper = buildChain(backward, 'upper', lower)

  const samePoint = (a, b) => a[0] === b[0] && a[1] === b[1]
  const hull =
    lower.length === 2 && upper.length === 2 && samePoint(lower[0], upper[1]) && samePoint(lower[1], upper[0])
      ? [lower[0], lower[1]]
      : lower.slice(0, -1).concat(upper.slice(0, -1))

  frames.push({
    view,
    phase: 'done',
    lower: lower.slice(),
    upper: upper.slice(),
    hull: hull.slice(),
    vars: { phase: 'done', hullVertices: hull.length, totalPoints: pts.length },
    explain: 'Join lower and upper chains into the CCW convex hull of ' + hull.length + ' vertices: ' + hull.map(ptStr).join(' → ') + '.'
  })

  return {
    frames: frames.list,
    summary: hull.length + ' hull vertices',
    hull: hull.slice(),
    points: pts.slice()
  }
}

export function renderConvexHull(g, frame) {
  const pts = frame.view.points
  const width = 420
  const height = 236
  const padL = 36
  const padR = 32
  const padT = 24
  const padB = 30
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const xs = pts.map(p => p[0])
  const ys = pts.map(p => p[1])
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  if (minX === maxX) { minX -= 1; maxX += 1 }
  if (minY === maxY) { minY -= 1; maxY += 1 }

  const mapX = x => padL + ((x - minX) / (maxX - minX)) * plotW
  const mapY = y => padT + plotH - ((y - minY) / (maxY - minY)) * plotH

  for (let t = 0; t <= 4; t++) {
    const gx = padL + (plotW * t) / 4
    const gy = padT + (plotH * t) / 4
    g.append(svg('line', { x1: gx.toFixed(1), y1: padT, x2: gx.toFixed(1), y2: padT + plotH, stroke: '#27272d', 'stroke-width': 1 }))
    g.append(svg('line', { x1: padL, y1: gy.toFixed(1), x2: padL + plotW, y2: gy.toFixed(1), stroke: '#27272d', 'stroke-width': 1 }))
  }
  label(g, padL, height - 10, 'x=' + minX, 'is-muted')
  label(g, padL + plotW, height - 10, 'x=' + maxX, 'is-muted')
  label(g, 16, padT + plotH, 'y=' + minY, 'is-muted')
  label(g, 16, padT + 6, 'y=' + maxY, 'is-muted')

  const polyPoints = list => list.map(p => mapX(p[0]).toFixed(1) + ',' + mapY(p[1]).toFixed(1)).join(' ')

  if (frame.hull?.length >= 3) {
    g.append(svg('polygon', {
      points: polyPoints(frame.hull),
      fill: '#1b3320',
      'fill-opacity': '0.45',
      stroke: '#4ade80',
      'stroke-width': 2.2
    }))
  } else {
    if (frame.lower?.length >= 2) {
      g.append(svg('polyline', { points: polyPoints(frame.lower), fill: 'none', stroke: '#4ade80', 'stroke-width': 2 }))
    }
    if (frame.upper?.length >= 2) {
      g.append(svg('polyline', { points: polyPoints(frame.upper), fill: 'none', stroke: '#60a5fa', 'stroke-width': 2 }))
    }
  }

  if (frame.test) {
    const [o, a, p] = frame.test
    const isPop = frame.cross <= 0
    g.append(svg('line', {
      x1: mapX(o[0]).toFixed(1),
      y1: mapY(o[1]).toFixed(1),
      x2: mapX(a[0]).toFixed(1),
      y2: mapY(a[1]).toFixed(1),
      stroke: isPop ? '#f87171' : '#4ade80',
      'stroke-width': 2.5
    }))
    g.append(svg('line', {
      x1: mapX(a[0]).toFixed(1),
      y1: mapY(a[1]).toFixed(1),
      x2: mapX(p[0]).toFixed(1),
      y2: mapY(p[1]).toFixed(1),
      stroke: isPop ? '#f87171' : '#4ade80',
      'stroke-width': 2,
      'stroke-dasharray': isPop ? '4 3' : ''
    }))
  }

  const keyOf = p => p[0] + ',' + p[1]
  const hullSet = new Set((frame.hull ?? [...(frame.lower ?? []), ...(frame.upper ?? [])]).map(keyOf))
  const activeKey = frame.active ? keyOf(frame.active) : ''
  const poppedKey = frame.popped ? keyOf(frame.popped) : ''

  for (const p of pts) {
    const k = keyOf(p)
    const cx = mapX(p[0])
    const cy = mapY(p[1])
    const isActive = k === activeKey
    const isPopped = k === poppedKey
    const onHull = hullSet.has(k)
    const cls = isActive ? ' is-active' : onHull ? ' is-good' : ''
    const attrs = { cx: cx.toFixed(1), cy: cy.toFixed(1), r: isActive || isPopped ? 6.5 : 5, class: 'viz-node' + cls }
    if (isPopped) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f87171'
      attrs['stroke-width'] = 2.2
    }
    g.append(svg('circle', attrs))
    const dy = cy < padT + 20 ? 15 : -9
    label(g, cx, cy + dy, '(' + p[0] + ',' + p[1] + ')', isPopped ? 'is-bad' : isActive || onHull ? 'is-bright' : 'is-muted')
  }

  return { width, height }
}

function drawJumpArc(g, x1, y1, x2, y2, bulge, { stroke = '#46c94c', width = 1.8, dash = '', opacity = null, arrow = true, text = '', textCls = 'is-good', trimStart = 0, trimEnd = 0, labelDx = 0, labelDy = 0 } = {}) {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy)
  if (dist < 1) return
  const nx = -dy / dist
  const ny = dx / dist
  const cx = (x1 + x2) / 2 + nx * bulge
  const cy = (y1 + y2) / 2 + ny * bulge

  const sdx = cx - x1
  const sdy = cy - y1
  const slen = Math.hypot(sdx, sdy) || 1
  const sx = x1 + (sdx / slen) * trimStart
  const sy = y1 + (sdy / slen) * trimStart

  const edx = x2 - cx
  const edy = y2 - cy
  const elen = Math.hypot(edx, edy) || 1
  const ex = x2 - (edx / elen) * trimEnd
  const ey = y2 - (edy / elen) * trimEnd

  const pathAttrs = {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    fill: 'none',
    stroke,
    'stroke-width': width
  }
  if (dash) pathAttrs['stroke-dasharray'] = dash
  if (opacity !== null) pathAttrs.opacity = String(opacity)
  g.append(svg('path', pathAttrs))

  if (arrow) {
    const ux = edx / elen
    const uy = edy / elen
    const headLen = 6
    const headW = 3
    const bx = ex - ux * headLen
    const by = ey - uy * headLen
    const p1x = bx - uy * headW
    const p1y = by + ux * headW
    const p2x = bx + uy * headW
    const p2y = by - ux * headW
    const polyAttrs = {
      points: `${ex.toFixed(1)},${ey.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
      fill: stroke
    }
    if (opacity !== null) polyAttrs.opacity = String(opacity)
    g.append(svg('polygon', polyAttrs))
  }

  if (text) {
    const lx = 0.25 * sx + 0.5 * cx + 0.25 * ex + labelDx
    const ly = 0.25 * sy + 0.5 * cy + 0.25 * ey - 4 + labelDy
    label(g, lx, ly, text, textCls)
  }
}

// ---- lesson: fenwick_tree (Binary Indexed Tree) ----
export function parseFenwick(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const validVal = v => Number.isInteger(v) && v >= -99 && v <= 99
  const parts = trimmed.split(/[|;]/).map(part => part.trim()).filter(Boolean)
  if (!parts.length || parts.length > 3) return undefined
  const values = splitNumbers(parts[0])
  if (values.length < 2 || values.length > 8 || values.some(v => !validVal(v))) return undefined
  const n = values.length
  let updIdx = Math.min(2, n)
  let delta = 3
  let query = n
  if (parts.length >= 2) {
    const upd = splitNumbers(parts[1])
    if (upd.length === 2) {
      ;[updIdx, delta] = upd
      if (!Number.isInteger(updIdx) || updIdx < 1 || updIdx > n) return undefined
      if (!Number.isInteger(delta) || delta === 0 || delta < -50 || delta > 50) return undefined
    } else if (upd.length === 1 && parts.length === 2) {
      query = upd[0]
      if (!Number.isInteger(query) || query < 1 || query > n) return undefined
    } else {
      return undefined
    }
  }
  if (parts.length === 3) {
    const qNums = splitNumbers(parts[2])
    if (qNums.length !== 1 || !Number.isInteger(qNums[0]) || qNums[0] < 1 || qNums[0] > n) return undefined
    query = qNums[0]
  }
  return { values, update: [updIdx, delta], query }
}

export function buildFenwick(preset) {
  const values = preset.values.slice()
  const n = values.length
  const [updIdx, delta] = preset.update
  const q = preset.query
  const arr = [0, ...values]
  const bit = new Array(n + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    for (let j = i; j <= n; j += j & -j) bit[j] += arr[i]
  }
  const view = { n, update: [updIdx, delta], query: q }
  const frames = new Frames()
  const deltaStr = (delta >= 0 ? '+' : '') + delta

  frames.push({
    view,
    phase: 'init',
    arr: arr.slice(),
    bit: bit.slice(),
    updateVisited: [],
    updateJumps: [],
    queryVisited: [],
    queryJumps: [],
    vars: { phase: 'init', n, update: `a[${updIdx}] ${deltaStr}`, query: `prefix(${q})` },
    explain: '1-indexed Fenwick tree: each bit[i] stores the sum of [i − lsb(i) + 1 .. i]. Next: point update a[' + updIdx + '] ' + deltaStr + '.'
  })

  arr[updIdx] += delta
  const updateVisited = []
  const updateJumps = []
  for (let i = updIdx; i <= n; i += i & -i) {
    const lsb = i & -i
    const next = i + lsb
    bit[i] += delta
    updateVisited.push(i)
    const jump = next <= n ? [i, next, lsb] : null
    if (jump) updateJumps.push(jump)
    frames.push({
      view,
      phase: 'update',
      arr: arr.slice(),
      bit: bit.slice(),
      active: i,
      activeLsb: lsb,
      updateVisited: updateVisited.slice(),
      updateJumps: updateJumps.slice(),
      activeJump: jump,
      queryVisited: [],
      queryJumps: [],
      vars: { phase: 'update', i, lsb, next: next <= n ? next : 'done', delta: deltaStr, [`bit[${i}]`]: bit[i] },
      explain: next <= n
        ? 'Update bit[' + i + '] += ' + delta + ' → ' + bit[i] + ' (covers [' + (i - lsb + 1) + '..' + i + ']). Add lsb(' + i + ') = ' + lsb + ' to jump to ' + next + '.'
        : 'Update bit[' + i + '] += ' + delta + ' → ' + bit[i] + ' (covers [' + (i - lsb + 1) + '..' + i + ']). Next index ' + next + ' > ' + n + ', update complete.'
    })
  }

  frames.push({
    view,
    phase: 'query',
    arr: arr.slice(),
    bit: bit.slice(),
    active: q,
    updateVisited: updateVisited.slice(),
    updateJumps: updateJumps.slice(),
    queryVisited: [],
    queryJumps: [],
    runningSum: 0,
    vars: { phase: 'query', i: q, sum: 0 },
    explain: 'Point update touched ' + updateVisited.length + ' bit[] cell(s). Now compute prefix(' + q + ') by peeling off lsb(i) downward.'
  })

  const queryVisited = []
  const queryJumps = []
  let runningSum = 0
  for (let i = q; i > 0; i -= i & -i) {
    const lsb = i & -i
    const next = i - lsb
    runningSum += bit[i]
    queryVisited.push(i)
    const jump = next > 0 ? [i, next, lsb] : null
    if (jump) queryJumps.push(jump)
    frames.push({
      view,
      phase: 'query',
      arr: arr.slice(),
      bit: bit.slice(),
      active: i,
      activeLsb: lsb,
      updateVisited: updateVisited.slice(),
      updateJumps: updateJumps.slice(),
      queryVisited: queryVisited.slice(),
      queryJumps: queryJumps.slice(),
      activeJump: jump,
      runningSum,
      vars: { phase: 'query', i, lsb, next, add: bit[i], sum: runningSum },
      explain: next > 0
        ? 'Add bit[' + i + '] = ' + bit[i] + ' (range [' + (i - lsb + 1) + '..' + i + ']) → sum = ' + runningSum + '. Subtract lsb(' + i + ') = ' + lsb + ' to jump to ' + next + '.'
        : 'Add bit[' + i + '] = ' + bit[i] + ' (range [' + (i - lsb + 1) + '..' + i + ']) → sum = ' + runningSum + '. Index reaches 0, query finished.'
    })
  }

  frames.push({
    view,
    phase: 'done',
    arr: arr.slice(),
    bit: bit.slice(),
    updateVisited: updateVisited.slice(),
    updateJumps: updateJumps.slice(),
    queryVisited: queryVisited.slice(),
    queryJumps: queryJumps.slice(),
    runningSum,
    answer: runningSum,
    vars: { phase: 'done', query: `prefix(${q})`, blocks: queryVisited.length, answer: runningSum },
    explain: 'prefix(' + q + ') = ' + runningSum + ' from ' + queryVisited.length + ' disjoint Fenwick block(s) covering [1..' + q + '].'
  })

  return {
    frames: frames.list,
    summary: 'prefix(' + q + ') = ' + runningSum,
    answer: runningSum,
    bit: bit.slice(),
    arr: arr.slice()
  }
}

export function renderFenwick(g, frame) {
  const { n, update, query } = frame.view
  const labelW = 54
  const stride = Math.max(40, Math.min(50, Math.floor(380 / n)))
  const cellW = stride - 6
  const cellH = 26
  const xOf = idx1 => labelW + (idx1 - 1) * stride
  const cxOf = idx1 => xOf(idx1) + cellW / 2

  // Row 1: 1-indexed array a[1..n]
  label(g, labelW - 8, 28, 'a[i]', 'is-right is-muted')
  for (let i = 1; i <= n; i++) {
    let cls = ''
    if (frame.phase === 'update' && i === update[0]) cls = 'is-active'
    else if ((frame.phase === 'query' || frame.phase === 'done') && i <= query) cls = 'is-window'
    cell(g, xOf(i), 10, cellW, cellH, frame.arr[i], cls)
    label(g, cxOf(i), 48, i, 'is-muted')
  }

  // Jump arcs region above bit[]
  const bitY = 92
  const jumps = frame.phase === 'update' ? frame.updateJumps : frame.queryJumps
  for (const [from, to, lsb] of jumps ?? []) {
    const isCurrent = frame.activeJump && frame.activeJump[0] === from && frame.activeJump[1] === to
    const goRight = to > from
    const span = Math.abs(to - from)
    const bulge = (goRight ? -1 : 1) * Math.min(34, 14 + span * 6)
    const stroke = isCurrent ? '#46c94c' : '#52525b'
    drawJumpArc(g, cxOf(from), bitY - 2, cxOf(to), bitY - 2, bulge, {
      stroke,
      width: isCurrent ? 2.2 : 1.3,
      dash: isCurrent ? '' : '3 2',
      opacity: isCurrent ? 1 : 0.65,
      text: isCurrent ? (goRight ? '+' + lsb : '−' + lsb) : '',
      textCls: 'is-bright'
    })
  }

  // Row 2: 1-indexed bit[1..n]
  label(g, labelW - 8, bitY + 17, 'bit[i]', 'is-right is-muted')
  for (let i = 1; i <= n; i++) {
    const lsb = i & -i
    let cls = 'is-alt'
    if (frame.phase === 'update' && frame.updateVisited?.includes(i)) cls = 'is-window'
    if ((frame.phase === 'query' || frame.phase === 'done') && frame.queryVisited?.includes(i)) cls = 'is-good'
    if (frame.active === i) cls = 'is-active'
    cell(g, xOf(i), bitY, cellW, cellH, frame.bit[i], cls)
    label(g, cxOf(i), bitY + cellH + 12, 'lsb=' + lsb, frame.active === i ? 'is-bright' : 'is-muted')
  }

  // Binary range coverage bars grouped cleanly by ctz(i) = log2(lsb(i))
  const barsTop = bitY + cellH + 26
  const barH = 14
  const barGap = 18
  const maxRow = Math.floor(Math.log2(n))
  label(g, labelW - 8, barsTop + 11, 'span', 'is-right is-muted')
  for (let i = 1; i <= n; i++) {
    const lsb = i & -i
    const row = Math.round(Math.log2(lsb))
    const lo = i - lsb + 1
    const bx = xOf(lo)
    const bw = (i - lo + 1) * stride - 6
    const by = barsTop + row * barGap
    const isAct = frame.active === i
    const isQueryBlock = (frame.phase === 'query' || frame.phase === 'done') && frame.queryVisited?.includes(i)
    const isUpdBlock = frame.phase === 'update' && frame.updateVisited?.includes(i)
    const fill = isAct ? '#157a1a' : isQueryBlock ? '#1b3320' : isUpdBlock ? '#1d2c1e' : '#202020'
    const stroke = isAct || isQueryBlock ? '#46c94c' : isUpdBlock ? '#157a1a' : '#2f2f2f'
    g.append(svg('rect', { x: bx, y: by, width: bw, height: barH, fill, stroke, 'stroke-width': isAct ? 1.8 : 1 }))
    label(g, bx + bw / 2, by + 10.5, lo === i ? `[${i}]` : `[${lo}..${i}]`, isAct || isQueryBlock ? 'is-good' : 'is-muted')
  }

  const footerY = barsTop + (maxRow + 1) * barGap + 14
  const statusText = frame.phase === 'update'
    ? 'point update: a[' + update[0] + '] ' + (update[1] >= 0 ? '+' : '') + update[1] + ' (i += i & -i)'
    : frame.runningSum !== undefined
      ? 'prefix(' + query + ') running sum = ' + frame.runningSum + (frame.active ? '  ·  i = ' + frame.active : '')
      : 'ready: update a[' + update[0] + '], then query prefix(' + query + ')'
  label(g, labelW + (n * stride) / 2, footerY, statusText, frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width: Math.max(360, labelW + n * stride + 14), height: footerY + 14 }
}

// ---- lesson: monotonic_stack_and_queue (Next Greater Element) ----
export function parseMonotonicStack(text) {
  const values = splitNumbers(text)
  if (values.length < 2 || values.length > 10) return undefined
  if (values.some(v => !Number.isInteger(v) || v < 0 || v > 99)) return undefined
  return { values }
}

export function buildMonotonicStack(preset) {
  const values = preset.values.slice()
  const n = values.length
  const nge = new Array(n).fill(-1)
  const ngeIdx = new Array(n).fill(-1)
  const resolved = new Array(n).fill(false)
  const stack = []
  const view = { values }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    stack: [],
    nge: nge.slice(),
    resolved: resolved.slice(),
    vars: { phase: 'init', n, stack: [] },
    explain: 'Scan left-to-right keeping a decreasing stack of unresolved indices. When a[i] > a[top], pop top and record nge[top] = a[i].'
  })

  for (let i = 0; i < n; i++) {
    frames.push({
      view,
      phase: 'scan',
      active: i,
      stack: stack.slice(),
      nge: nge.slice(),
      resolved: resolved.slice(),
      vars: { i, 'a[i]': values[i], stack: stack.map(idx => `${idx}:${values[idx]}`) },
      explain: stack.length
        ? 'Inspect a[' + i + '] = ' + values[i] + ' against stack top a[' + stack.at(-1) + '] = ' + values[stack.at(-1)] + '.'
        : 'Inspect a[' + i + '] = ' + values[i] + ': stack is empty, so push index ' + i + '.'
    })

    while (stack.length && values[stack.at(-1)] < values[i]) {
      const top = stack.pop()
      nge[top] = values[i]
      ngeIdx[top] = i
      resolved[top] = true
      frames.push({
        view,
        phase: 'pop',
        active: i,
        popped: top,
        stack: stack.slice(),
        nge: nge.slice(),
        resolved: resolved.slice(),
        vars: { i, 'a[i]': values[i], popped: `${top} (${values[top]})`, [`nge[${top}]`]: values[i], stack: stack.map(idx => `${idx}:${values[idx]}`) },
        explain: 'a[' + top + '] = ' + values[top] + ' < a[' + i + '] = ' + values[i] + ': pop ' + top + ' and set nge[' + top + '] = ' + values[i] + '.'
      })
    }

    const survivor = stack.length ? stack.at(-1) : undefined
    stack.push(i)
    frames.push({
      view,
      phase: 'push',
      active: i,
      survivor,
      stack: stack.slice(),
      nge: nge.slice(),
      resolved: resolved.slice(),
      vars: { i, pushed: `${i}:${values[i]}`, survivor: survivor === undefined ? 'none' : `${survivor}:${values[survivor]}`, stack: stack.map(idx => `${idx}:${values[idx]}`) },
      explain: survivor !== undefined
        ? 'a[' + survivor + '] = ' + values[survivor] + ' ≥ ' + values[i] + ' survives on the stack; push index ' + i + ' to preserve decreasing order.'
        : 'Stack is now clear below ' + values[i] + '; push index ' + i + ' onto the monotonic stack.'
    })
  }

  frames.push({
    view,
    phase: 'done',
    stack: stack.slice(),
    nge: nge.slice(),
    resolved: resolved.slice(),
    done: true,
    vars: { phase: 'done', unresolved: stack.slice(), nge: nge.slice() },
    explain: stack.length
      ? 'Scan finished: remaining stack indices [' + stack.join(', ') + '] have no greater element to their right (nge = −1).'
      : 'Scan finished: every element found its next greater element in O(n) total pops.'
  })

  return {
    frames: frames.list,
    summary: 'nge: [' + nge.join(', ') + ']',
    nge: nge.slice(),
    ngeIdx: ngeIdx.slice()
  }
}

export function renderMonotonicStack(g, frame) {
  const values = frame.view.values
  const n = values.length
  const labelW = 54
  const stride = Math.max(36, Math.min(48, Math.floor(380 / n)))
  const barW = stride - 8
  const maxVal = Math.max(1, ...values)
  const barBaseY = 104
  const maxBarH = 74

  label(g, labelW - 8, 56, 'a[i]', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const x = labelW + i * stride
    const h = Math.max(12, Math.round((values[i] / maxVal) * maxBarH))
    const y = barBaseY - h
    const inStack = frame.stack?.includes(i)
    const isActive = frame.active === i
    const isPopped = frame.popped === i
    const isResolved = frame.resolved?.[i]
    let fill = '#202020'
    let stroke = '#2f2f2f'
    if (isResolved) { fill = '#1b3320'; stroke = '#157a1a' }
    if (inStack) { fill = '#1d2c1e'; stroke = '#46c94c' }
    if (isPopped) { fill = '#331a17'; stroke = '#f26b61' }
    if (isActive) { fill = '#157a1a'; stroke = '#46c94c' }
    g.append(svg('rect', { x, y, width: barW, height: h, fill, stroke, 'stroke-width': isActive || isPopped ? 2 : 1.2 }))
    label(g, x + barW / 2, y - 5, values[i], isPopped ? 'is-bad' : isActive ? 'is-bright' : isResolved ? 'is-good' : 'is-muted')
    label(g, x + barW / 2, barBaseY + 14, i, 'is-muted')
  }

  // Monotonic stack tray
  const stackY = barBaseY + 28
  label(g, labelW - 8, stackY + 16, 'Stack', 'is-right is-muted')
  const trayW = Math.max(n * stride - 6, 180)
  g.append(svg('rect', { x: labelW - 3, y: stackY - 3, width: trayW + 6, height: 30, fill: '#171717', stroke: '#2f2f2f', 'stroke-width': 1 }))
  if (frame.stack?.length) {
    frame.stack.forEach((idx, pos) => {
      const isTop = pos === frame.stack.length - 1
      const cls = frame.survivor === idx ? 'is-good' : isTop ? 'is-window' : 'is-alt'
      cell(g, labelW + pos * 44, stackY, 40, 24, idx + ':' + values[idx], cls)
    })
  } else {
    label(g, labelW + 8, stackY + 16, 'empty', 'is-left is-muted')
  }

  // nge[] result row aligned with a[i]
  const ngeY = stackY + 42
  label(g, labelW - 8, ngeY + 16, 'nge[i]', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const x = labelW + i * stride
    const isPopped = frame.popped === i
    const isResolved = frame.resolved?.[i]
    const val = isResolved ? frame.nge[i] : frame.done ? -1 : '·'
    const cls = isPopped ? 'is-active' : isResolved ? 'is-good' : frame.done ? 'is-dim' : 'is-alt'
    cell(g, x, ngeY, barW, 24, val, cls)
  }

  const width = Math.max(360, labelW + Math.max(n * stride, (frame.stack?.length ?? 0) * 44) + 14)
  return { width, height: ngeY + 34 }
}

// ---- lesson: lazy_segment_tree (Range Add + Lazy Push + Range Sum) ----
export function parseLazySegmentTree(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const validVal = v => Number.isInteger(v) && v >= -50 && v <= 50
  const parts = trimmed.split(/[|;]/).map(part => part.trim()).filter(Boolean)
  if (!parts.length || parts.length > 3) return undefined
  const values = splitNumbers(parts[0])
  if (values.length < 2 || values.length > 8 || values.some(v => !validVal(v))) return undefined
  const n = values.length
  let update = [0, Math.max(0, n - 2), 3]
  let query = [Math.min(1, n - 1), n - 1]
  if (parts.length >= 2) {
    const upd = splitNumbers(parts[1])
    if (upd.length !== 3 || upd.some(v => !Number.isInteger(v))) return undefined
    const [ul, ur, delta] = upd
    if (ul < 0 || ur >= n || ul > ur || delta === 0 || delta < -50 || delta > 50) return undefined
    update = [ul, ur, delta]
  }
  if (parts.length === 3) {
    const q = splitNumbers(parts[2])
    if (q.length !== 2 || q.some(v => !Number.isInteger(v))) return undefined
    const [ql, qr] = q
    if (ql < 0 || qr >= n || ql > qr) return undefined
    query = [ql, qr]
  }
  return { values, update, query }
}

export function buildLazySegmentTree(preset) {
  const values = preset.values.slice()
  const n = values.length
  const [ul, ur, delta] = preset.update
  const [ql, qr] = preset.query
  const nodes = []
  let maxDepth = 0

  const layout = (id, l, r, depth) => {
    maxDepth = Math.max(maxDepth, depth)
    if (l === r) {
      const node = { id, l, r, depth, slot: l, leftId: null, rightId: null }
      nodes.push(node)
      return node.slot
    }
    const mid = (l + r) >> 1
    const leftSlot = layout(id * 2, l, mid, depth + 1)
    const rightSlot = layout(id * 2 + 1, mid + 1, r, depth + 1)
    const node = { id, l, r, depth, slot: (leftSlot + rightSlot) / 2, leftId: id * 2, rightId: id * 2 + 1 }
    nodes.push(node)
    return node.slot
  }
  layout(1, 0, n - 1, 0)
  nodes.sort((a, b) => a.depth - b.depth || a.l - b.l)

  const tree = {}
  const lazy = {}
  const initRec = (id, l, r) => {
    lazy[id] = 0
    if (l === r) { tree[id] = values[l]; return tree[id] }
    const mid = (l + r) >> 1
    tree[id] = initRec(id * 2, l, mid) + initRec(id * 2 + 1, mid + 1, r)
    return tree[id]
  }
  initRec(1, 0, n - 1)

  const afterValues = values.map((v, i) => (i >= ul && i <= ur ? v + delta : v))
  const deltaStr = (delta >= 0 ? '+' : '') + delta
  const view = { values, afterValues, nodes, maxDepth, update: [ul, ur, delta], query: [ql, qr] }
  const frames = new Frames()

  const covered = []
  const pushed = []
  const queried = []
  const pruned = []

  const snapshot = extra => ({
    view,
    tree: { ...tree },
    lazy: { ...lazy },
    covered: covered.slice(),
    pushed: pushed.slice(),
    queried: queried.slice(),
    pruned: pruned.slice(),
    ...extra
  })

  frames.push(snapshot({
    phase: 'init',
    vars: { phase: 'init', update: `[${ul}..${ur}] ${deltaStr}`, query: `[${ql}..${qr}]` },
    explain: 'Built segment tree over [0..' + (n - 1) + ']. Next: range-add [' + ul + '..' + ur + '] ' + deltaStr + ' leaving deferred lazy[] tags on covered nodes.'
  }))

  const applyTag = (id, l, r, val) => {
    tree[id] += val * (r - l + 1)
    if (l < r) lazy[id] += val
  }

  const pushDown = (id, l, r, phase) => {
    const tag = lazy[id]
    if (tag === 0 || l === r) return
    const mid = (l + r) >> 1
    applyTag(id * 2, l, mid, tag)
    applyTag(id * 2 + 1, mid + 1, r, tag)
    lazy[id] = 0
    pushed.push(id)
    const tagStr = (tag >= 0 ? '+' : '') + tag
    frames.push(snapshot({
      phase,
      active: id,
      pushedNow: id,
      pushChildren: [id * 2, id * 2 + 1],
      vars: { phase: 'push', node: id, range: `[${l}..${r}]`, pushedTag: tagStr, leftSum: tree[id * 2], rightSum: tree[id * 2 + 1] },
      explain: 'push() on node ' + id + ' [' + l + '..' + r + ']: propagate lazy ' + tagStr + ' down to children ' + (id * 2) + ' and ' + (id * 2 + 1) + ', then clear lazy[' + id + '].'
    }))
  }

  const rangeAdd = (id, l, r) => {
    if (r < ul || l > ur) {
      pruned.push(id)
      frames.push(snapshot({
        phase: 'update',
        active: id,
        vars: { phase: 'update', node: id, range: `[${l}..${r}]`, action: 'pruned' },
        explain: 'Node ' + id + ' [' + l + '..' + r + '] is disjoint from [' + ul + '..' + ur + ']: prune immediately.'
      }))
      return
    }
    if (ul <= l && r <= ur) {
      applyTag(id, l, r, delta)
      covered.push(id)
      frames.push(snapshot({
        phase: 'update',
        active: id,
        vars: { phase: 'update', node: id, range: `[${l}..${r}]`, sum: tree[id], lazy: lazy[id], action: 'covered' },
        explain: l < r
          ? 'Node ' + id + ' [' + l + '..' + r + '] is fully covered: sum += ' + delta + '×' + (r - l + 1) + ' → ' + tree[id] + ' and defer lazy[' + id + '] = ' + deltaStr + '.'
          : 'Leaf ' + id + ' [' + l + '] is fully covered: update sum directly to ' + tree[id] + '.'
      }))
      return
    }
    pushDown(id, l, r, 'update')
    const mid = (l + r) >> 1
    rangeAdd(id * 2, l, mid)
    rangeAdd(id * 2 + 1, mid + 1, r)
    tree[id] = tree[id * 2] + tree[id * 2 + 1]
    frames.push(snapshot({
      phase: 'update',
      active: id,
      vars: { phase: 'update', node: id, range: `[${l}..${r}]`, sum: tree[id], action: 'pull' },
      explain: 'Pull up node ' + id + ' [' + l + '..' + r + ']: sum = ' + tree[id * 2] + ' + ' + tree[id * 2 + 1] + ' = ' + tree[id] + '.'
    }))
  }

  rangeAdd(1, 0, n - 1)

  // Clear update pruned list before query so query pruned nodes stand out cleanly
  pruned.length = 0
  let runningSum = 0
  frames.push(snapshot({
    phase: 'query',
    runningSum: 0,
    vars: { phase: 'query', query: `[${ql}..${qr}]`, deferredTags: Object.values(lazy).filter(v => v !== 0).length, sum: 0 },
    explain: 'Range update done with ' + Object.values(lazy).filter(v => v !== 0).length + ' deferred lazy tag(s). Now query sum([' + ql + '..' + qr + ']), pushing only along the path.'
  }))

  const rangeSum = (id, l, r) => {
    if (r < ql || l > qr) {
      pruned.push(id)
      frames.push(snapshot({
        phase: 'query',
        active: id,
        runningSum,
        vars: { phase: 'query', node: id, range: `[${l}..${r}]`, action: 'pruned', sum: runningSum },
        explain: 'Node ' + id + ' [' + l + '..' + r + '] is disjoint from query [' + ql + '..' + qr + ']: prune and return 0.'
      }))
      return 0
    }
    if (ql <= l && r <= qr) {
      queried.push(id)
      runningSum += tree[id]
      frames.push(snapshot({
        phase: 'query',
        active: id,
        runningSum,
        vars: { phase: 'query', node: id, range: `[${l}..${r}]`, action: 'queried', add: tree[id], sum: runningSum },
        explain: 'Node ' + id + ' [' + l + '..' + r + '] lies inside [' + ql + '..' + qr + ']: fold sum = ' + tree[id] + ' directly (running sum = ' + runningSum + ').'
      }))
      return tree[id]
    }
    pushDown(id, l, r, 'query')
    const mid = (l + r) >> 1
    return rangeSum(id * 2, l, mid) + rangeSum(id * 2 + 1, mid + 1, r)
  }

  const answer = rangeSum(1, 0, n - 1)
  frames.push(snapshot({
    phase: 'done',
    runningSum: answer,
    answer,
    vars: { phase: 'done', query: `[${ql}..${qr}]`, pushedNodes: pushed.length, remainingLazy: Object.values(lazy).filter(v => v !== 0).length, answer },
    explain: 'sum([' + ql + '..' + qr + ']) = ' + answer + ' with ' + pushed.length + ' lazy push(es); untouched subtrees keep their lazy tags.'
  }))

  return {
    frames: frames.list,
    summary: 'sum[' + ql + '..' + qr + '] = ' + answer,
    answer,
    tree: { ...tree },
    lazy: { ...lazy },
    pushed: pushed.slice()
  }
}

export function renderLazySegmentTree(g, frame) {
  const { values, afterValues, nodes, maxDepth, update, query } = frame.view
  const n = values.length
  const stride = Math.max(50, Math.min(62, Math.floor(420 / n)))
  const boxW = Math.min(46, stride - 6)
  const boxH = 26
  const rowGap = 54
  const padX = 30
  const topY = 18
  const byId = new Map(nodes.map(node => [node.id, node]))
  const posOf = node => [padX + node.slot * stride, topY + node.depth * rowGap]

  for (const node of nodes) {
    const [px, py] = posOf(node)
    for (const childId of [node.leftId, node.rightId]) {
      if (!childId) continue
      const child = byId.get(childId)
      const [cx, cy] = posOf(child)
      const isPushEdge = frame.pushedNow === node.id && frame.pushChildren?.includes(childId)
      const edgeActive = isPushEdge || frame.queried?.includes(childId) || frame.active === childId
      const attrs = {
        x1: px,
        y1: py + boxH,
        x2: cx,
        y2: cy,
        class: 'viz-edge' + (edgeActive && !isPushEdge ? ' is-active' : ''),
        'stroke-width': isPushEdge ? 2.4 : edgeActive ? 2 : 1.3
      }
      if (isPushEdge) {
        attrs.stroke = '#f26b61'
        attrs['stroke-dasharray'] = '4 2'
      }
      g.append(svg('line', attrs))
    }
  }

  for (const node of nodes) {
    const [cx, cy] = posOf(node)
    const val = frame.tree?.[node.id]
    const tag = frame.lazy?.[node.id] ?? 0
    let cls = 'is-alt'
    if (frame.covered?.includes(node.id)) cls = 'is-window'
    if (frame.pushed?.includes(node.id)) cls = 'is-bad'
    if (frame.pruned?.includes(node.id)) cls = 'is-dim'
    if (frame.queried?.includes(node.id)) cls = 'is-good'
    if (frame.active === node.id && frame.pushedNow !== node.id) cls = 'is-active'
    cell(g, cx - boxW / 2, cy, boxW, boxH, val ?? '·', cls)

    // Crisp square lazy badge in top-right corner when lazy[id] !== 0
    if (tag !== 0) {
      const tagStr = (tag > 0 ? '+' : '') + tag
      const bw = Math.max(20, tagStr.length * 6 + 6)
      const bx = cx + boxW / 2 - bw + 4
      const by = cy - 9
      g.append(svg('rect', { x: bx, y: by, width: bw, height: 13, fill: '#331a17', stroke: '#f26b61', 'stroke-width': 1.2 }))
      g.append(svg('text', { x: bx + bw / 2, y: by + 6.5, fill: '#f26b61', 'font-size': 9, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, tagStr))
    }

    const rangeLabel = node.l === node.r ? '[' + node.l + ']' : '[' + node.l + '..' + node.r + ']'
    const lblCls = frame.pushedNow === node.id ? 'is-bad' : frame.queried?.includes(node.id) ? 'is-good' : 'is-muted'
    label(g, cx, cy + boxH + 11, rangeLabel, lblCls)
  }

  const baseY = topY + (maxDepth + 1) * rowGap + 14
  const shownValues = frame.phase === 'init' ? values : afterValues
  const [ul, ur] = update
  const [ql, qr] = query
  shownValues.forEach((v, i) => {
    const cx = padX + i * stride
    const inActiveRange = frame.phase === 'update' ? (i >= ul && i <= ur) : frame.phase !== 'init' && (i >= ql && i <= qr)
    cell(g, cx - boxW / 2, baseY, boxW, 24, v, inActiveRange ? 'is-window' : '')
    label(g, cx, baseY + 36, i, 'is-muted')
  })

  if (frame.phase === 'update') {
    const x1 = padX + ul * stride - boxW / 2 - 3
    const x2 = padX + ur * stride + boxW / 2 + 3
    g.append(svg('rect', { x: x1, y: baseY - 3, width: x2 - x1, height: 30, fill: 'none', stroke: '#f26b61', 'stroke-width': 1.5, 'stroke-dasharray': '4 2' }))
  } else if (frame.phase === 'query' || frame.phase === 'done') {
    const x1 = padX + ql * stride - boxW / 2 - 3
    const x2 = padX + qr * stride + boxW / 2 + 3
    g.append(svg('rect', { x: x1, y: baseY - 3, width: x2 - x1, height: 30, class: 'viz-outline' }))
  }

  const width = Math.max(280, padX * 2 + (n - 1) * stride + boxW / 2 + 12)
  return { width, height: baseY + 46 }
}

// ---- lesson: binary_lifting_lca ----
export function parseBinaryLifting(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const parts = trimmed.split(/[|;]/).map(part => part.trim()).filter(Boolean)
  if (!parts.length || parts.length > 2) return undefined
  const rawParent = parts[0].split(/[\s,]+/).filter(Boolean).map(tok => (tok === '-' ? -1 : Number(tok)))
  if (rawParent.length < 3 || rawParent.length > 10 || rawParent.some(v => !Number.isInteger(v))) return undefined
  const n = rawParent.length
  if (rawParent[0] !== -1) return undefined
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) {
    const p = rawParent[i]
    if (p < 0 || p >= n || p === i) return undefined
    children[p].push(i)
  }
  // Verify every node is reachable from root 0 (valid rooted tree, no cycles)
  const visited = new Array(n).fill(false)
  const queue = [0]
  visited[0] = true
  let count = 0
  while (queue.length) {
    const cur = queue.shift()
    count++
    for (const nxt of children[cur]) {
      if (visited[nxt]) return undefined
      visited[nxt] = true
      queue.push(nxt)
    }
  }
  if (count !== n) return undefined
  let u = n - 1
  let v = Math.max(1, n - 2)
  if (parts.length === 2) {
    const q = splitNumbers(parts[1])
    if (q.length !== 2 || q.some(x => !Number.isInteger(x) || x < 0 || x >= n)) return undefined
    ;[u, v] = q
  }
  return { parent: rawParent, query: [u, v] }
}

export function buildBinaryLifting(preset) {
  const parent = preset.parent.slice()
  const n = parent.length
  const [origU, origV] = preset.query
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)

  const depth = new Array(n).fill(0)
  const slot = new Array(n).fill(0)
  let leaves = 0
  const place = (node, d) => {
    depth[node] = d
    if (!children[node].length) {
      slot[node] = leaves++
      return slot[node]
    }
    const childSlots = children[node].map(ch => place(ch, d + 1))
    slot[node] = (childSlots[0] + childSlots.at(-1)) / 2
    return slot[node]
  }
  place(0, 0)
  const maxDepth = Math.max(...depth)
  const xGap = leaves > 1 ? Math.min(54, Math.floor(170 / (leaves - 1))) : 0
  const yGap = maxDepth > 0 ? Math.min(44, Math.floor(185 / maxDepth)) : 40
  const treeW = Math.max(195, (leaves - 1) * xGap + 92)
  const pos = Array.from({ length: n }, (_, i) => [46 + slot[i] * xGap, 26 + depth[i] * yGap])

  const log = Math.max(1, Math.floor(Math.log2(Math.max(1, maxDepth))) + 1)
  const up = Array.from({ length: n }, () => new Array(log).fill(0))
  for (let i = 0; i < n; i++) up[i][0] = parent[i] === -1 ? 0 : parent[i]
  for (let k = 1; k < log; k++) {
    for (let i = 0; i < n; i++) up[i][k] = up[up[i][k - 1]][k - 1]
  }

  const view = { n, parent, depth, up, log, pos, treeW, maxDepth, query: [origU, origV] }
  const frames = new Frames()
  const jumps = []

  let u = origU
  let v = origV

  frames.push({
    view,
    phase: 'table',
    u,
    v,
    jumps: [],
    vars: { phase: 'table', u, v, [`depth[${u}]`]: depth[u], [`depth[${v}]`]: depth[v], LOG: log },
    explain: 'Precomputed depth[] and jump table up[node][k] = 2^k-th ancestor. Query lca(' + origU + ', ' + origV + ').'
  })

  if (depth[u] < depth[v]) {
    ;[u, v] = [v, u]
    frames.push({
      view,
      phase: 'equalize',
      u,
      v,
      jumps: [],
      vars: { phase: 'step 1', u, v, diff: depth[u] - depth[v] },
      explain: 'Swap so u = ' + u + ' (depth ' + depth[u] + ') is at least as deep as v = ' + v + ' (depth ' + depth[v] + ').'
    })
  }

  const diff = depth[u] - depth[v]
  if (diff > 0) {
    for (let k = log - 1; k >= 0; k--) {
      if ((diff >> k) & 1) {
        const prev = u
        u = up[u][k]
        const arc = { from: prev, to: u, k, who: 'u' }
        jumps.push(arc)
        frames.push({
          view,
          phase: 'equalize',
          u,
          v,
          k,
          tableReads: [[prev, k]],
          jumps: jumps.slice(),
          activeJumps: [arc],
          vars: { phase: 'step 1', diff, k, step: 1 << k, u, v, depthU: depth[u], depthV: depth[v] },
          explain: 'Step 1 (equalize depth): bit ' + k + ' of diff = ' + diff + ' is 1, so lift u from ' + prev + ' by 2^' + k + ' = ' + (1 << k) + ' to up[' + prev + '][' + k + '] = ' + u + '.'
        })
      }
    }
  }

  if (u === v) {
    frames.push({
      view,
      phase: 'done',
      u,
      v,
      lca: u,
      jumps: jumps.slice(),
      vars: { phase: 'done', u, v, lca: u },
      explain: 'After equalizing depths, u = v = ' + u + ': one node is an ancestor of the other, so lca(' + origU + ', ' + origV + ') = ' + u + '.'
    })
    return { frames: frames.list, summary: 'lca(' + origU + ', ' + origV + ') = ' + u, lca: u, depth: depth.slice(), up: up.map(r => r.slice()) }
  }

  for (let k = log - 1; k >= 0; k--) {
    const nu = up[u][k]
    const nv = up[v][k]
    if (nu !== nv) {
      const prevU = u
      const prevV = v
      u = nu
      v = nv
      const a1 = { from: prevU, to: u, k, who: 'u' }
      const a2 = { from: prevV, to: v, k, who: 'v' }
      jumps.push(a1, a2)
      frames.push({
        view,
        phase: 'lift',
        u,
        v,
        k,
        tableReads: [[prevU, k], [prevV, k]],
        jumps: jumps.slice(),
        activeJumps: [a1, a2],
        vars: { phase: 'step 2', k, step: 1 << k, [`up[${prevU}][${k}]`]: u, [`up[${prevV}][${k}]`]: v, action: 'lift both' },
        explain: 'Step 2 (k=' + k + '): up[' + prevU + '][' + k + '] = ' + u + ' ≠ up[' + prevV + '][' + k + '] = ' + v + ', so lift both nodes by 2^' + k + '.'
      })
    } else {
      frames.push({
        view,
        phase: 'lift',
        u,
        v,
        k,
        tableReads: [[u, k], [v, k]],
        jumps: jumps.slice(),
        activeJumps: [],
        vars: { phase: 'step 2', k, step: 1 << k, [`up[${u}][${k}]`]: nu, [`up[${v}][${k}]`]: nv, action: 'skip' },
        explain: 'Step 2 (k=' + k + '): up[' + u + '][' + k + '] = up[' + v + '][' + k + '] = ' + nu + ' (at or above LCA), so skip 2^' + k + '.'
      })
    }
  }

  const lca = up[u][0]
  const f1 = { from: u, to: lca, k: 0, who: 'u' }
  const f2 = { from: v, to: lca, k: 0, who: 'v' }
  jumps.push(f1, f2)
  frames.push({
    view,
    phase: 'done',
    u,
    v,
    k: 0,
    lca,
    tableReads: [[u, 0]],
    jumps: jumps.slice(),
    activeJumps: [f1, f2],
    vars: { phase: 'step 3', u, v, [`up[${u}][0]`]: lca, lca },
    explain: 'Step 3: u = ' + u + ' and v = ' + v + ' sit directly below their LCA, so lca(' + origU + ', ' + origV + ') = up[' + u + '][0] = ' + lca + '.'
  })

  return {
    frames: frames.list,
    summary: 'lca(' + origU + ', ' + origV + ') = ' + lca,
    lca,
    depth: depth.slice(),
    up: up.map(r => r.slice())
  }
}

export function renderBinaryLifting(g, frame) {
  const { n, parent, depth, up, log, pos, treeW } = frame.view
  const radius = 12

  // Tree edges
  for (let i = 1; i < n; i++) {
    const p = parent[i]
    g.append(svg('line', {
      x1: pos[p][0],
      y1: pos[p][1],
      x2: pos[i][0],
      y2: pos[i][1],
      class: 'viz-edge',
      'stroke-width': 1.4
    }))
  }

  // Curved 2^k lift arcs
  const activeSet = new Set((frame.activeJumps ?? []).map(a => `${a.from}->${a.to}:${a.k}:${a.who}`))
  for (const arc of frame.jumps ?? []) {
    const key = `${arc.from}->${arc.to}:${arc.k}:${arc.who}`
    const isAct = activeSet.has(key)
    const [x1, y1] = pos[arc.from]
    const [x2, y2] = pos[arc.to]
    const side = arc.who === 'u' ? -1 : 1
    const bulge = side * (24 + arc.k * 10)
    const stroke = isAct ? (arc.who === 'u' ? '#46c94c' : '#f26b61') : '#52525b'
    const adx = x2 - x1
    const ady = y2 - y1
    const adist = Math.hypot(adx, ady) || 1
    const anx = -ady / adist
    const labelDx = anx * Math.sign(bulge) * 10
    drawJumpArc(g, x1, y1, x2, y2, bulge, {
      stroke,
      width: isAct ? 2.2 : 1.2,
      dash: isAct ? '' : '3 2',
      opacity: isAct ? 1 : 0.45,
      trimStart: radius + 1,
      trimEnd: radius + 2,
      text: isAct ? '2^' + arc.k : '',
      textCls: arc.who === 'u' ? 'is-bright' : 'is-bad',
      labelDx,
      labelDy: -3
    })
  }

  // Tree nodes
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isLca = frame.lca === i
    const isU = frame.u === i
    const isV = frame.v === i
    const cls = isLca ? ' is-active' : isU ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (isV && !isLca && !isU) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 3.5, i, isLca || isU || isV ? 'is-bright' : '')
    const tag = isLca ? 'LCA' : isU && isV ? 'u=v' : isU ? 'u' : isV ? 'v' : 'd' + depth[i]
    label(g, x, y + 23, tag, isLca || isU ? 'is-good' : isV ? 'is-bad' : 'is-muted')
  }

  // Right side: binary lifting table up[v][k]
  const tableX = treeW + 18
  const colW = 30
  const rowH = 21
  const headerY = 14
  label(g, tableX + 12, headerY, 'v', 'is-muted')
  label(g, tableX + 38, headerY, 'd', 'is-muted')
  for (let k = 0; k < log; k++) {
    label(g, tableX + 64 + k * colW + 12, headerY, '2^' + k, frame.k === k ? 'is-bright' : 'is-muted')
  }
  const readSet = new Set((frame.tableReads ?? []).map(([node, k]) => node + ':' + k))
  for (let i = 0; i < n; i++) {
    const ry = headerY + 8 + i * rowH
    const isU = frame.u === i
    const isV = frame.v === i
    const isLca = frame.lca === i
    const idCls = isLca ? 'is-active' : isU ? 'is-good' : isV ? 'is-bad' : 'is-alt'
    cell(g, tableX, ry, 24, rowH - 3, i, idCls)
    cell(g, tableX + 26, ry, 24, rowH - 3, depth[i], 'is-dim')
    for (let k = 0; k < log; k++) {
      const isRead = readSet.has(i + ':' + k)
      cell(g, tableX + 62 + k * colW, ry, colW - 4, rowH - 3, up[i][k], isRead ? 'is-active' : 'is-alt')
    }
  }

  const treeH = Math.max(...pos.map(([, y]) => y)) + 34
  const tableH = headerY + 12 + n * rowH
  const totalW = tableX + 62 + log * colW + 10
  return { width: Math.max(380, totalW), height: Math.max(treeH, tableH) }
}

// ---- lesson: bitmask_dp (Minimum Cost Hamiltonian Path / TSP) ----
export function parseBitmaskDp(text) {
  const nums = splitNumbers(text)
  if (nums.length === 6) {
    if (nums.some(v => !Number.isInteger(v) || v < 1 || v > 99)) return undefined
    const [e01, e02, e03, e12, e13, e23] = nums
    return {
      cost: [
        [0, e01, e02, e03],
        [e01, 0, e12, e13],
        [e02, e12, 0, e23],
        [e03, e13, e23, 0]
      ]
    }
  }
  if (nums.length === 16) {
    if (nums.some(v => !Number.isInteger(v) || v < 0 || v > 99)) return undefined
    const cost = Array.from({ length: 4 }, (_, r) => nums.slice(r * 4, r * 4 + 4))
    for (let i = 0; i < 4; i++) {
      if (cost[i][i] !== 0) return undefined
      for (let j = 0; j < 4; j++) {
        if (i !== j && cost[i][j] < 1) return undefined
      }
    }
    return { cost }
  }
  return undefined
}

export function buildBitmaskDp(preset) {
  const n = 4
  const cost = preset.cost.map(row => row.slice())
  const oddMasks = [1, 3, 5, 9, 7, 11, 13, 15]
  const bin = mask => mask.toString(2).padStart(n, '0')
  const dp = Array.from({ length: 1 << n }, () => new Array(n).fill(Infinity))
  const prev = Array.from({ length: 1 << n }, () => new Array(n).fill(-1))
  dp[1][0] = 0
  const snap = () => Object.fromEntries(oddMasks.map(m => [m, dp[m].map(v => (v === Infinity ? null : v))]))
  const view = { n, cost, oddMasks }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    dp: snap(),
    vars: { phase: 'init', start: 0, mask: '0001', 'dp[0001][0]': 0 },
    explain: 'Start Hamiltonian path at node 0: dp[0001][0] = 0. Expand subsets by popcount via dp[mask][u] + cost(u, v) → dp[mask | 1<<v][v].'
  })

  for (const mask of oddMasks) {
    if (mask === (1 << n) - 1) continue
    for (let u = 0; u < n; u++) {
      if (dp[mask][u] === Infinity) continue
      for (let v = 0; v < n; v++) {
        if (mask & (1 << v)) continue
        const nextMask = mask | (1 << v)
        const cand = dp[mask][u] + cost[u][v]
        const old = dp[nextMask][v]
        const improved = cand < old
        if (improved) {
          dp[nextMask][v] = cand
          prev[nextMask][v] = u
        }
        frames.push({
          view,
          phase: 'transition',
          fromMask: mask,
          toMask: nextMask,
          u,
          v,
          edge: [u, v],
          cand,
          improved,
          dp: snap(),
          vars: { mask: bin(mask), u, v, nextMask: bin(nextMask), cost: cand, best: dp[nextMask][v], improved: improved ? 'yes' : 'no' },
          explain: improved
            ? 'Relax ' + bin(mask) + ' (u=' + u + ') → ' + bin(nextMask) + ' (v=' + v + '): ' + (cand - cost[u][v]) + ' + ' + cost[u][v] + ' = ' + cand + (old === Infinity ? ' (first path).' : ' < ' + old + ', improved!')
            : 'Check ' + bin(mask) + ' (u=' + u + ') → ' + bin(nextMask) + ' (v=' + v + '): ' + (cand - cost[u][v]) + ' + ' + cost[u][v] + ' = ' + cand + ' ≥ ' + old + ', keep existing best.'
        })
      }
    }
  }

  const fullMask = (1 << n) - 1
  let bestEnd = 1
  for (let u = 2; u < n; u++) {
    if (dp[fullMask][u] < dp[fullMask][bestEnd]) bestEnd = u
  }
  const bestCost = dp[fullMask][bestEnd]
  const path = []
  let curMask = fullMask
  let curNode = bestEnd
  while (curNode !== -1) {
    path.push(curNode)
    const p = prev[curMask][curNode]
    curMask ^= 1 << curNode
    curNode = p
  }
  path.reverse()

  frames.push({
    view,
    phase: 'done',
    bestEnd,
    bestCost,
    path: path.slice(),
    dp: snap(),
    vars: { phase: 'done', fullMask: '1111', end: bestEnd, minCost: bestCost, path: path.join('→') },
    explain: 'Minimum Hamiltonian path from 0 visits all 4 nodes via ' + path.join(' → ') + ' with total cost ' + bestCost + '.'
  })

  return {
    frames: frames.list,
    summary: 'min path ' + bestCost + ' (' + path.join('→') + ')',
    bestCost,
    path: path.slice(),
    dp: snap()
  }
}

export function renderBitmaskDp(g, frame) {
  const { n, cost, oddMasks } = frame.view
  const bin = mask => mask.toString(2).padStart(n, '0')
  const pos = [[42, 46], [154, 46], [154, 158], [42, 158]]
  const radius = 15

  const pathEdges = new Set()
  if (frame.path) {
    for (let i = 0; i + 1 < frame.path.length; i++) {
      pathEdges.add(frame.path[i] + '-' + frame.path[i + 1])
      pathEdges.add(frame.path[i + 1] + '-' + frame.path[i])
    }
  }

  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]]
  for (const [a, b] of pairs) {
    const isAct = frame.edge && ((frame.edge[0] === a && frame.edge[1] === b) || (frame.edge[0] === b && frame.edge[1] === a))
    const onBest = pathEdges.has(a + '-' + b)
    const attrs = {
      x1: pos[a][0],
      y1: pos[a][1],
      x2: pos[b][0],
      y2: pos[b][1],
      class: 'viz-edge' + (onBest || (isAct && frame.improved) ? ' is-active' : ''),
      'stroke-width': onBest ? 2.8 : isAct ? 2.4 : 1.3
    }
    if (isAct && !frame.improved) {
      attrs.stroke = '#f26b61'
      attrs['stroke-dasharray'] = '4 2'
    }
    g.append(svg('line', attrs))

    const isDiag = (a === 0 && b === 2) || (a === 1 && b === 3)
    const t = isDiag ? (a === 0 ? 0.32 : 0.68) : 0.5
    const lx = pos[a][0] + (pos[b][0] - pos[a][0]) * t
    const ly = pos[a][1] + (pos[b][1] - pos[a][1]) * t + (a === 0 && b === 1 ? -7 : a === 2 && b === 3 ? 12 : a === 3 && b === 0 ? 0 : 0)
    const ox = a === 3 && b === 0 ? -12 : a === 1 && b === 2 ? 12 : 0
    const wText = cost[a][b] === cost[b][a] ? String(cost[a][b]) : (isAct ? String(cost[frame.edge[0]][frame.edge[1]]) : cost[a][b] + '/' + cost[b][a])
    label(g, lx + ox, ly, wText, isAct ? (frame.improved ? 'is-bright' : 'is-bad') : onBest ? 'is-good' : 'is-muted')
  }

  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const inMask = frame.fromMask !== undefined && Boolean(frame.fromMask & (1 << i))
    const isU = frame.u === i
    const isV = frame.v === i
    const onBest = frame.path?.includes(i)
    const cls = isV && frame.improved ? ' is-active' : isU || onBest ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (isV && !frame.improved) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    } else if (inMask && !isU && !isV && !onBest) {
      attrs.fill = '#1d2c1e'
      attrs.stroke = '#157a1a'
      attrs['stroke-width'] = 1.6
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, i, isV || isU || onBest ? 'is-bright' : '')
  }
  label(g, 98, 194, frame.phase === 'done' ? 'best: ' + frame.path.join(' → ') + ' (' + frame.bestCost + ')' : 'start = 0  ·  4-node graph', frame.phase === 'done' ? 'is-bright' : 'is-muted')

  // Right: Bitmask DP table (0001..1111 x u=0..3)
  const tableX = 200
  const maskColW = 46
  const colW = 38
  const rowH = 22
  const topY = 22
  label(g, tableX + maskColW / 2, 12, 'mask', 'is-muted')
  for (let u = 0; u < n; u++) {
    label(g, tableX + maskColW + u * colW + (colW - 4) / 2, 12, 'u=' + u, 'is-muted')
  }

  oddMasks.forEach((mask, ri) => {
    const ry = topY + ri * rowH
    const isSrcMask = frame.fromMask === mask
    const isDstMask = frame.toMask === mask
    const maskCls = mask === 15 && frame.phase === 'done' ? 'is-good' : isDstMask ? 'is-active' : isSrcMask ? 'is-window' : 'is-dim'
    cell(g, tableX, ry, maskColW - 4, rowH - 3, bin(mask), maskCls)
    for (let u = 0; u < n; u++) {
      const val = frame.dp?.[mask]?.[u]
      const valid = Boolean(mask & (1 << u))
      let cls = valid ? 'is-alt' : 'is-dim'
      if (isSrcMask && frame.u === u) cls = 'is-window'
      if (isDstMask && frame.v === u) cls = frame.improved ? 'is-active' : 'is-bad'
      if (frame.phase === 'done' && mask === 15 && frame.bestEnd === u) cls = 'is-good'
      cell(g, tableX + maskColW + u * colW, ry, colW - 4, rowH - 3, !valid ? '·' : val === null || val === undefined ? '∞' : val, cls)
    }
  })

  return { width: tableX + maskColW + n * colW + 10, height: Math.max(208, topY + oddMasks.length * rowH + 8) }
}

// ---- lesson: trie_prefix_tree (Trie Insert & Prefix Count) ----
export function parseTrie(text) {
  const trimmed = String(text ?? '').trim().toLowerCase()
  if (!trimmed) return undefined
  const parts = trimmed.split(/[|;]/).map(part => part.trim()).filter(Boolean)
  if (!parts.length || parts.length > 2) return undefined
  const words = parts[0].split(/[\s,]+/).filter(Boolean)
  if (words.length < 2 || words.length > 6) return undefined
  if (words.some(w => !/^[a-z]{1,6}$/.test(w))) return undefined
  let prefix = words[0].slice(0, Math.min(2, words[0].length))
  if (parts.length === 2) {
    const pTokens = parts[1].split(/[\s,]+/).filter(Boolean)
    if (pTokens.length !== 1 || !/^[a-z]{1,6}$/.test(pTokens[0])) return undefined
    prefix = pTokens[0]
  }
  // Ensure total trie size stays legible
  const seen = new Set([''])
  for (const w of words) {
    for (let i = 1; i <= w.length; i++) seen.add(w.slice(0, i))
  }
  if (seen.size > 22) return undefined
  return { words, prefix }
}

export function buildTrie(preset) {
  const words = preset.words.slice()
  const prefix = preset.prefix

  // Pre-build final trie topology for deterministic, non-jumping layout
  const staticNodes = [{ id: 0, ch: '*', parent: -1, depth: 0, children: {} }]
  for (const word of words) {
    let cur = 0
    for (const ch of word) {
      if (staticNodes[cur].children[ch] === undefined) {
        const id = staticNodes.length
        staticNodes[cur].children[ch] = id
        staticNodes.push({ id, ch, parent: cur, depth: staticNodes[cur].depth + 1, children: {} })
      }
      cur = staticNodes[cur].children[ch]
    }
  }

  const slot = new Array(staticNodes.length).fill(0)
  let leaves = 0
  const place = id => {
    const keys = Object.keys(staticNodes[id].children).sort()
    if (!keys.length) {
      slot[id] = leaves++
      return slot[id]
    }
    const childSlots = keys.map(k => place(staticNodes[id].children[k]))
    slot[id] = (childSlots[0] + childSlots.at(-1)) / 2
    return slot[id]
  }
  place(0)
  const maxDepth = Math.max(...staticNodes.map(n => n.depth))
  const xGap = leaves > 1 ? Math.max(44, Math.min(62, Math.floor(340 / (leaves - 1)))) : 0
  const yGap = 48
  const padX = 36
  const topY = 56
  const pos = staticNodes.map(n => [padX + slot[n.id] * xGap, topY + n.depth * yGap])
  const view = { words, prefix, staticNodes, pos, width: Math.max(360, padX * 2 + Math.max(1, leaves - 1) * xGap + 42), height: topY + maxDepth * yGap + 46 }

  const frames = new Frames()
  const created = new Set([0])
  const pass = { 0: 0 }
  const end = { 0: 0 }

  frames.push({
    view,
    phase: 'init',
    created: [...created],
    pass: { ...pass },
    end: { ...end },
    insertedCount: 0,
    vars: { phase: 'init', words: words.length, prefix, nodes: 1 },
    explain: 'Start with an empty root (*). Insert ' + words.length + ' word(s) character-by-character, incrementing pass counts along each path.'
  })

  words.forEach((word, wordIdx) => {
    let cur = 0
    pass[0]++
    const path = [0]
    for (let ci = 0; ci < word.length; ci++) {
      const ch = word[ci]
      const nxt = staticNodes[cur].children[ch]
      const isNew = !created.has(nxt)
      created.add(nxt)
      pass[nxt] = (pass[nxt] ?? 0) + 1
      end[nxt] = end[nxt] ?? 0
      cur = nxt
      path.push(cur)
      frames.push({
        view,
        phase: 'insert',
        wordIdx,
        word,
        charIdx: ci,
        activeNode: cur,
        createdNow: isNew ? cur : null,
        path: path.slice(),
        created: [...created],
        pass: { ...pass },
        end: { ...end },
        insertedCount: wordIdx,
        vars: { phase: 'insert', word, char: ch, action: isNew ? 'create node' : 'reuse node', pass: pass[cur] },
        explain: isNew
          ? 'Insert "' + word + '"[' + ci + '] = \'' + ch + '\': create new child node and set pass = ' + pass[cur] + '.'
          : 'Insert "' + word + '"[' + ci + '] = \'' + ch + '\': follow shared branch and increment pass to ' + pass[cur] + '.'
      })
    }
    end[cur]++
    frames.push({
      view,
      phase: 'insert',
      wordIdx,
      word,
      charIdx: word.length - 1,
      activeNode: cur,
      wordEnd: cur,
      path: path.slice(),
      created: [...created],
      pass: { ...pass },
      end: { ...end },
      insertedCount: wordIdx + 1,
      vars: { phase: 'insert', word, markedEnd: cur, pass: pass[cur], end: end[cur] },
      explain: 'Finish inserting "' + word + '": mark terminal node with end = ' + end[cur] + ' (pass = ' + pass[cur] + ').'
    })
  })

  frames.push({
    view,
    phase: 'query',
    activeNode: 0,
    queryPath: [0],
    created: [...created],
    pass: { ...pass },
    end: { ...end },
    insertedCount: words.length,
    vars: { phase: 'query', prefix, nodes: created.size },
    explain: 'All words inserted (' + created.size + ' nodes). Now trace prefix query "' + prefix + '" from the root.'
  })

  let cur = 0
  const queryPath = [0]
  let failed = false
  let missingChar = null
  for (let ci = 0; ci < prefix.length; ci++) {
    const ch = prefix[ci]
    const nxt = staticNodes[cur].children[ch]
    if (nxt !== undefined && created.has(nxt)) {
      cur = nxt
      queryPath.push(cur)
      frames.push({
        view,
        phase: 'query',
        queryIdx: ci,
        activeNode: cur,
        queryPath: queryPath.slice(),
        created: [...created],
        pass: { ...pass },
        end: { ...end },
        insertedCount: words.length,
        vars: { phase: 'query', prefix, matched: prefix.slice(0, ci + 1), pass: pass[cur] },
        explain: 'Match prefix[' + ci + '] = \'' + ch + '\': descend to node \'' + ch + '\' (pass = ' + pass[cur] + ' word(s) share "' + prefix.slice(0, ci + 1) + '").'
      })
    } else {
      failed = true
      missingChar = ch
      frames.push({
        view,
        phase: 'query',
        queryIdx: ci,
        activeNode: cur,
        queryPath: queryPath.slice(),
        failed: true,
        missingChar: ch,
        created: [...created],
        pass: { ...pass },
        end: { ...end },
        insertedCount: words.length,
        vars: { phase: 'query', prefix, missing: ch, count: 0 },
        explain: 'No edge for \'' + ch + '\' from "' + (prefix.slice(0, ci) || '*') + '": prefix "' + prefix + '" does not exist in the trie (count = 0).'
      })
      break
    }
  }

  const answer = failed ? 0 : (pass[cur] ?? 0)
  frames.push({
    view,
    phase: 'done',
    activeNode: failed ? cur : cur,
    queryPath: queryPath.slice(),
    failed,
    missingChar,
    answer,
    created: [...created],
    pass: { ...pass },
    end: { ...end },
    insertedCount: words.length,
    vars: { phase: 'done', prefix, count: answer, totalWords: words.length },
    explain: failed
      ? 'Prefix query "' + prefix + '" stopped at missing character \'' + missingChar + '\': 0 matching words.'
      : 'Prefix query "' + prefix + '" reached node \'' + staticNodes[cur].ch + '\' with pass = ' + answer + ' matching word(s).'
  })

  return {
    frames: frames.list,
    summary: 'prefix "' + prefix + '" → ' + answer + ' word(s)',
    answer,
    nodeCount: staticNodes.length
  }
}

export function renderTrie(g, frame) {
  const { words, prefix, staticNodes, pos, width, height } = frame.view
  const createdSet = new Set(frame.created ?? [0])
  const pathSet = new Set(frame.queryPath ?? frame.path ?? [])
  const radius = 14

  // Top strip: words + query chip
  let cx = 12
  words.forEach((w, idx) => {
    const bw = Math.max(36, w.length * 8 + 12)
    const cls = frame.phase === 'insert' && frame.wordIdx === idx ? 'is-active' : idx < (frame.insertedCount ?? 0) ? 'is-good' : 'is-dim'
    cell(g, cx, 8, bw, 20, w, cls)
    cx += bw + 6
  })
  const qText = 'query: ' + prefix
  const qw = Math.max(64, qText.length * 7 + 12)
  const qCls = frame.failed ? 'is-bad' : frame.phase === 'done' ? 'is-good' : frame.phase === 'query' ? 'is-active' : 'is-alt'
  cell(g, cx + 4, 8, qw, 20, qText, qCls)
  const totalW = Math.max(width, cx + qw + 18)

  // Draw edges between created nodes
  for (const node of staticNodes) {
    if (node.parent < 0 || !createdSet.has(node.id)) continue
    const [px, py] = pos[node.parent]
    const [nx, ny] = pos[node.id]
    const onPath = pathSet.has(node.parent) && pathSet.has(node.id)
    g.append(svg('line', {
      x1: px,
      y1: py + radius,
      x2: nx,
      y2: ny - radius,
      class: 'viz-edge' + (onPath ? ' is-active' : ''),
      'stroke-width': onPath ? 2.2 : 1.3
    }))
  }

  // Ghost missing branch on failed query
  if (frame.failed && frame.missingChar) {
    const [px, py] = pos[frame.activeNode]
    const gx = Math.min(totalW - 22, px + 34)
    const gy = py + 44
    g.append(svg('line', { x1: px, y1: py + radius, x2: gx, y2: gy - 12, stroke: '#f26b61', 'stroke-width': 1.8, 'stroke-dasharray': '4 2' }))
    cell(g, gx - 14, gy - 12, 28, 22, frame.missingChar + '?', 'is-bad')
  }

  // Draw created nodes
  for (const node of staticNodes) {
    if (!createdSet.has(node.id)) continue
    const [x, y] = pos[node.id]
    const isAct = frame.activeNode === node.id
    const isEnd = (frame.end?.[node.id] ?? 0) > 0
    const onPath = pathSet.has(node.id)
    let cls = isAct ? ' is-active' : isEnd ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (frame.failed && isAct) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2.2
    } else if (onPath && !isAct && !isEnd) {
      attrs.fill = '#1d2c1e'
      attrs.stroke = '#46c94c'
      attrs['stroke-width'] = 1.6
    }
    g.append(svg('circle', attrs))
    if (isEnd) {
      g.append(svg('circle', { cx: x, cy: y, r: radius + 3, fill: 'none', stroke: '#46c94c', 'stroke-width': 1, 'stroke-dasharray': '2 2' }))
    }
    label(g, x, y + 4, node.ch, isAct || isEnd ? 'is-bright' : '')
    const pVal = frame.pass?.[node.id] ?? 0
    const sub = 'p=' + pVal + (isEnd ? '·E' : '')
    label(g, x, y + radius + 12, sub, isEnd || (frame.phase === 'done' && !frame.failed && isAct) ? 'is-good' : 'is-muted')
  }

  const totalH = frame.failed ? Math.max(height, pos[frame.activeNode][1] + 68) : height
  return { width: totalW, height: totalH }
}

// ---- lesson: z_algorithm (Z-Array & Active Z-Box [L, R]) ----
export function parseZAlgorithm(text) {
  const cleaned = String(text ?? '').toLowerCase().replace(/[^a-z#]/g, '')
  const letters = cleaned.replace(/#/g, '')
  if (cleaned.length < 3 || cleaned.length > 14 || letters.length < 2) return undefined
  return { text: cleaned }
}

export function buildZAlgorithm(preset) {
  const s = preset.text
  const n = s.length
  const z = new Array(n).fill(0)
  const sep = s.indexOf('#')
  const patLen = sep > 0 ? sep : -1
  let L = 0
  let R = 0
  const view = { text: s, patLen }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    z: z.slice(),
    L,
    R,
    computed: 0,
    vars: { phase: 'init', n, L, R },
    explain: 'Compute Z[i] = longest common prefix of s and s[i..n−1], maintaining the rightmost Z-box [L, R] matching s[0..R−L].'
  })

  for (let i = 1; i < n; i++) {
    let mirrored = false
    let mirrorK
    if (i <= R) {
      mirrorK = i - L
      z[i] = Math.min(R - i + 1, z[mirrorK])
      mirrored = true
      frames.push({
        view,
        phase: 'mirror',
        i,
        k: mirrorK,
        L,
        R,
        z: z.slice(),
        computed: i,
        vars: { i, L, R, k: mirrorK, [`Z[${mirrorK}]`]: z[mirrorK], bound: R - i + 1, [`Z[${i}]`]: z[i] },
        explain: 'i = ' + i + ' lies inside Z-box [' + L + ', ' + R + ']: mirror k = i − L = ' + mirrorK + ', reuse Z[' + i + '] = min(' + (R - i + 1) + ', Z[' + mirrorK + ']=' + z[mirrorK] + ') = ' + z[i] + '.'
      })
    }

    let extended = false
    while (i + z[i] < n && s[z[i]] === s[i + z[i]]) {
      const a = z[i]
      const b = i + z[i]
      z[i]++
      extended = true
      frames.push({
        view,
        phase: 'extend',
        i,
        k: mirrorK,
        L,
        R,
        compare: [a, b],
        match: true,
        z: z.slice(),
        computed: i,
        vars: { i, L, R, compare: `s[${a}]=s[${b}]='${s[a]}'`, [`Z[${i}]`]: z[i] },
        explain: 'Match s[' + a + '] = s[' + b + '] = \'' + s[a] + '\': extend Z[' + i + '] to ' + z[i] + '.'
      })
    }

    if (i + z[i] < n && (!mirrored || i + z[i] > R)) {
      const a = z[i]
      const b = i + z[i]
      frames.push({
        view,
        phase: 'mismatch',
        i,
        k: mirrorK,
        L,
        R,
        compare: [a, b],
        match: false,
        z: z.slice(),
        computed: i,
        vars: { i, L, R, compare: `s[${a}]='${s[a]}' ≠ s[${b}]='${s[b]}'`, [`Z[${i}]`]: z[i] },
        explain: 'Mismatch s[' + a + '] = \'' + s[a] + '\' ≠ s[' + b + '] = \'' + s[b] + '\': stop with Z[' + i + '] = ' + z[i] + '.'
      })
    } else if (!extended && !mirrored) {
      frames.push({
        view,
        phase: 'done_i',
        i,
        L,
        R,
        z: z.slice(),
        computed: i,
        vars: { i, L, R, [`Z[${i}]`]: z[i] },
        explain: 'Reached end of string at i = ' + i + ' with Z[' + i + '] = ' + z[i] + '.'
      })
    }

    if (i + z[i] - 1 > R) {
      L = i
      R = i + z[i] - 1
      frames.push({
        view,
        phase: 'box',
        i,
        L,
        R,
        z: z.slice(),
        computed: i,
        vars: { i, L, R, [`Z[${i}]`]: z[i] },
        explain: 'i + Z[' + i + '] − 1 = ' + R + ' extends past old R: update active Z-box to [' + L + ', ' + R + '].'
      })
    }
  }

  const matches = patLen > 0
    ? z.map((val, idx) => (idx > sep && val === patLen ? idx : -1)).filter(idx => idx >= 0)
    : []

  frames.push({
    view,
    phase: 'done',
    L,
    R,
    z: z.slice(),
    computed: n - 1,
    matches,
    vars: patLen > 0
      ? { phase: 'done', Z: z.slice(), pattern: s.slice(0, patLen), matches }
      : { phase: 'done', Z: z.slice(), maxZ: Math.max(...z) },
    explain: patLen > 0
      ? 'Z-array complete: pattern "' + s.slice(0, patLen) + '" (length ' + patLen + ') matches at index(es) ' + (matches.length ? matches.join(', ') : 'none') + '.'
      : 'Z-array complete in O(n) total comparisons: Z = [' + z.join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: 'Z = [' + z.join(', ') + ']',
    z: z.slice(),
    matches
  }
}

export function renderZAlgorithm(g, frame) {
  const { text, patLen } = frame.view
  const n = text.length
  const labelW = 36
  const stride = Math.max(28, Math.min(38, Math.floor(390 / n)))
  const cellW = stride - 5
  const cellH = 28
  const xOf = idx => labelW + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2

  const strY = 44
  // Active Z-box bracket [L, R]
  if (frame.R > 0 && frame.R >= frame.L) {
    const bx1 = xOf(frame.L) - 2
    const bx2 = xOf(frame.R) + cellW + 2
    const by = 24
    g.append(svg('path', {
      d: `M ${bx1} ${by + 12} L ${bx1} ${by} L ${bx2} ${by} L ${bx2} ${by + 12}`,
      fill: 'none',
      stroke: '#46c94c',
      'stroke-width': 1.6
    }))
    label(g, (bx1 + bx2) / 2, by - 5, 'Z-box [' + frame.L + '..' + frame.R + ']', 'is-good')
  }

  // Mirror reuse arc k -> i
  if (frame.phase === 'mirror' && frame.k !== undefined && frame.i !== undefined) {
    drawJumpArc(g, cxOf(frame.k), strY - 1, cxOf(frame.i), strY - 1, 18, {
      stroke: '#46c94c',
      width: 1.8,
      text: 'k=' + frame.k,
      textCls: 'is-bright'
    })
  }

  // String characters row
  label(g, labelW - 8, strY + 18, 's', 'is-right is-muted')
  for (let idx = 0; idx < n; idx++) {
    let cls = ''
    if (frame.R > 0 && idx >= frame.L && idx <= frame.R) cls = 'is-window'
    if (frame.k === idx && frame.phase === 'mirror') cls = 'is-good'
    if (frame.compare?.includes(idx)) cls = frame.match ? 'is-good' : 'is-bad'
    if (frame.i === idx) cls = 'is-active'
    if (text[idx] === '#') cls = 'is-wall'
    cell(g, xOf(idx), strY, cellW, cellH, text[idx], cls)
    label(g, cxOf(idx), strY + cellH + 12, idx, frame.i === idx ? 'is-bright' : 'is-muted')
  }

  // Z[] values row
  const zY = strY + cellH + 24
  label(g, labelW - 8, zY + 18, 'Z', 'is-right is-muted')
  for (let idx = 0; idx < n; idx++) {
    const isDone = idx > 0 && idx <= (frame.computed ?? 0)
    const isMatch = patLen > 0 && idx > patLen && frame.z[idx] === patLen && isDone
    let cls = idx === 0 ? 'is-dim' : isDone ? 'is-alt' : 'is-dim'
    if (frame.k === idx && frame.phase === 'mirror') cls = 'is-window'
    if (isMatch) cls = 'is-good'
    if (frame.i === idx) cls = 'is-active'
    const textVal = idx === 0 ? '—' : isDone ? frame.z[idx] : '·'
    cell(g, xOf(idx), zY, cellW, 26, textVal, cls)
  }

  const footY = zY + 42
  const status = frame.compare
    ? 'compare s[' + frame.compare[0] + '] vs s[' + frame.compare[1] + '] → ' + (frame.match ? 'match' : 'mismatch')
    : frame.phase === 'done'
      ? (patLen > 0 ? 'matches of "' + text.slice(0, patLen) + '": ' + (frame.matches?.length ? frame.matches.join(', ') : 'none') : 'Z-array finished')
      : 'L = ' + frame.L + '  ·  R = ' + frame.R
  label(g, labelW + (n * stride) / 2, footY, status, frame.match === false ? 'is-bad' : frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width: Math.max(320, labelW + n * stride + 14), height: footY + 12 }
}

// ---- lesson: max_flow_and_matching (Dinic's Maximum Flow) ----
export function parseMaxFlow(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  let n
  let body
  if (trimmed.includes(':')) {
    const idx = trimmed.indexOf(':')
    n = Number(trimmed.slice(0, idx).trim())
    body = trimmed.slice(idx + 1).trim()
  } else {
    return undefined
  }
  if (!Number.isInteger(n) || n < 3 || n > 8) return undefined
  const tokens = body.split(/[\s,;]+/).filter(Boolean)
  if (!tokens.length || tokens.length > 18) return undefined
  const edges = []
  const seen = new Set()
  for (const tok of tokens) {
    const match = tok.match(/^(\d+)(?:->|-)(\d+)[/:](\d+)$/)
    if (!match) return undefined
    const u = Number(match[1])
    const v = Number(match[2])
    const cap = Number(match[3])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v) return undefined
    if (!Number.isInteger(cap) || cap < 1 || cap > 50) return undefined
    const key = u + '->' + v
    if (seen.has(key)) continue
    seen.add(key)
    edges.push([u, v, cap])
  }
  if (!edges.length) return undefined
  return { n, source: 0, sink: n - 1, edges }
}

function layoutFlowNetwork(n, source, sink, edges) {
  const adj = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) adj[u].push(v)
  const dist = new Array(n).fill(-1)
  dist[source] = 0
  const queue = [source]
  while (queue.length) {
    const u = queue.shift()
    for (const v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1
        queue.push(v)
      }
    }
  }
  const maxReach = Math.max(1, ...dist.filter(d => d >= 0 && d !== dist[sink]))
  for (let i = 0; i < n; i++) {
    if (dist[i] === -1) dist[i] = maxReach
  }
  // Keep sink strictly in the rightmost column
  const maxNonSink = Math.max(0, ...dist.filter((_, i) => i !== sink))
  if (dist[sink] <= maxNonSink) dist[sink] = maxNonSink + 1
  const groups = new Map()
  for (let i = 0; i < n; i++) {
    const col = dist[i]
    if (!groups.has(col)) groups.set(col, [])
    groups.get(col).push(i)
  }
  const cols = [...groups.keys()].sort((a, b) => a - b)
  const maxRows = Math.max(...cols.map(c => groups.get(c).length))
  const colGap = cols.length > 1 ? Math.min(108, Math.floor(350 / (cols.length - 1))) : 0
  const rowGap = 62
  const graphH = Math.max(140, (maxRows - 1) * rowGap + 76)
  const pos = new Array(n)
  cols.forEach((col, ci) => {
    const items = groups.get(col)
    const span = (items.length - 1) * rowGap
    const startY = (graphH - span) / 2
    items.forEach((node, ri) => {
      pos[node] = [38 + ci * colGap, startY + ri * rowGap]
    })
  })
  const width = Math.max(420, 76 + Math.max(1, cols.length - 1) * colGap)
  return { pos, width, graphH }
}

export function buildMaxFlow(preset) {
  const n = preset.n
  const source = preset.source ?? 0
  const sink = preset.sink ?? (n - 1)
  const rawEdges = preset.edges.map(([u, v, cap]) => [u, v, cap])
  const { pos, width, graphH } = layoutFlowNetwork(n, source, sink, rawEdges)

  // Residual graph with paired forward/reverse edges
  const adj = Array.from({ length: n }, () => [])
  const origRefs = []
  rawEdges.forEach(([u, v, cap], idx) => {
    const fwd = { to: v, rev: adj[v].length, cap, flow: 0, origIdx: idx, isRev: false }
    const rev = { to: u, rev: adj[u].length, cap: 0, flow: 0, origIdx: idx, isRev: true }
    adj[u].push(fwd)
    adj[v].push(rev)
    origRefs.push(fwd)
  })

  const flowSnapshot = () => origRefs.map(e => e.flow)
  const view = { n, source, sink, edges: rawEdges, pos, width, graphH }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    flows: flowSnapshot(),
    level: new Array(n).fill(-1),
    totalFlow: 0,
    vars: { phase: 'init', S: source, T: sink, flow: 0 },
    explain: 'Dinic’s algorithm repeats BFS level-graph construction from S=' + source + ' to T=' + sink + ' and DFS blocking-flow augmentation.'
  })

  let totalFlow = 0
  let phaseNum = 0

  while (true) {
    const level = new Array(n).fill(-1)
    level[source] = 0
    const queue = [source]
    while (queue.length) {
      const u = queue.shift()
      for (const e of adj[u]) {
        if (e.cap - e.flow > 0 && level[e.to] === -1) {
          level[e.to] = level[u] + 1
          queue.push(e.to)
        }
      }
    }
    if (level[sink] === -1) break
    phaseNum++

    frames.push({
      view,
      phase: 'bfs',
      phaseNum,
      flows: flowSnapshot(),
      level: level.slice(),
      totalFlow,
      vars: { phase: 'BFS #' + phaseNum, distT: level[sink], flow: totalFlow },
      explain: 'Phase ' + phaseNum + ' BFS builds level graph: T=' + sink + ' is at level ' + level[sink] + '. Now push blocking flow along level[v] = level[u] + 1.'
    })

    const ptr = new Array(n).fill(0)
    const dfs = (u, pushed, pathNodes, pathSteps) => {
      if (pushed === 0) return 0
      if (u === sink) return pushed
      for (; ptr[u] < adj[u].length; ptr[u]++) {
        const e = adj[u][ptr[u]]
        const rem = e.cap - e.flow
        if (rem <= 0 || level[e.to] !== level[u] + 1) continue
        pathNodes.push(e.to)
        pathSteps.push({ origIdx: e.origIdx, isRev: e.isRev, from: u, to: e.to })
        const tr = dfs(e.to, Math.min(pushed, rem), pathNodes, pathSteps)
        if (tr > 0) {
          e.flow += tr
          adj[e.to][e.rev].flow -= tr
          return tr
        }
        pathNodes.pop()
        pathSteps.pop()
      }
      return 0
    }

    while (true) {
      const pathNodes = [source]
      const pathSteps = []
      const pushed = dfs(source, Infinity, pathNodes, pathSteps)
      if (pushed === 0) break
      totalFlow += pushed
      const usedRev = pathSteps.some(s => s.isRev)
      frames.push({
        view,
        phase: 'dfs',
        phaseNum,
        flows: flowSnapshot(),
        level: level.slice(),
        pathNodes: pathNodes.slice(),
        pathSteps: pathSteps.slice(),
        pushed,
        totalFlow,
        vars: { phase: 'DFS #' + phaseNum, pushed, flow: totalFlow, path: pathNodes.join('→') },
        explain: 'Augment path ' + pathNodes.join(' → ') + ' with bottleneck +' + pushed + (usedRev ? ' (uses residual back-edge!)' : '') + ': total flow = ' + totalFlow + '.'
      })
    }
  }

  // Final residual BFS to extract S-side of minimum s-t cut
  const cutReach = new Array(n).fill(false)
  cutReach[source] = true
  const q = [source]
  while (q.length) {
    const u = q.shift()
    for (const e of adj[u]) {
      if (e.cap - e.flow > 0 && !cutReach[e.to]) {
        cutReach[e.to] = true
        q.push(e.to)
      }
    }
  }
  const minCut = []
  let minCutCap = 0
  rawEdges.forEach(([u, v, cap], idx) => {
    if (cutReach[u] && !cutReach[v]) {
      minCut.push(idx)
      minCutCap += cap
    }
  })

  frames.push({
    view,
    phase: 'done',
    flows: flowSnapshot(),
    level: new Array(n).fill(-1),
    cutReach: cutReach.slice(),
    minCut: minCut.slice(),
    totalFlow,
    vars: { phase: 'done', maxFlow: totalFlow, minCutCap, saturatedCutEdges: minCut.length },
    explain: 'T=' + sink + ' is unreachable in the residual graph. Max flow = ' + totalFlow + ' = min-cut capacity across ' + minCut.length + ' saturated cut edge(s).'
  })

  return {
    frames: frames.list,
    summary: 'max flow = ' + totalFlow,
    maxFlow: totalFlow,
    edges: rawEdges.map(([u, v, cap], idx) => ({ u, v, cap, flow: origRefs[idx].flow })),
    minCut: minCut.slice(),
    minCutCap
  }
}

export function renderMaxFlow(g, frame) {
  const { n, source, sink, edges, pos, width, graphH } = frame.view
  const edgeSet = new Set(edges.map(([u, v]) => u + '->' + v))
  const activeStepByOrig = new Map((frame.pathSteps ?? []).map(step => [step.origIdx, step]))
  const minCutSet = new Set(frame.minCut ?? [])
  const radius = 15

  edges.forEach(([u, v, cap], idx) => {
    const flow = frame.flows?.[idx] ?? 0
    const step = activeStepByOrig.get(idx)
    const isMinCut = frame.phase === 'done' && minCutSet.has(idx)
    const saturated = flow === cap
    const hasOpposite = edgeSet.has(v + '->' + u)
    const offset = hasOpposite ? 6 : 0

    let stroke = null
    let active = false
    if (isMinCut) stroke = '#f26b61'
    else if (step) {
      stroke = step.isRev ? '#f26b61' : '#46c94c'
      active = !step.isRev
    } else if (saturated) {
      stroke = '#157a1a'
    } else if (flow > 0) {
      stroke = '#a1a1aa'
    }

    drawDirectedEdge(g, pos[u][0], pos[u][1], pos[v][0], pos[v][1], radius, { active, offset, stroke })

    const dx = pos[v][0] - pos[u][0]
    const dy = pos[v][1] - pos[u][1]
    const dist = Math.hypot(dx, dy) || 1
    const nx = -dy / dist
    const ny = dx / dist
    const isVert = Math.abs(dx) < 12
    const shift = isVert ? (hasOpposite ? 24 : 22) : hasOpposite ? 12 : (Math.abs(dy) < 10 ? -9 : 9)
    const lx = (pos[u][0] + pos[v][0]) / 2 + nx * shift
    const ly = (pos[u][1] + pos[v][1]) / 2 + ny * shift + (isVert ? 4 : 0)
    const textCls = isMinCut || step?.isRev ? 'is-bad' : step ? 'is-bright' : saturated ? 'is-good' : 'is-muted'
    label(g, lx, ly, flow + '/' + cap, textCls)
  })

  for (let v = 0; v < n; v++) {
    const [x, y] = pos[v]
    const onPath = frame.pathNodes?.includes(v)
    const inCutS = frame.phase === 'done' && frame.cutReach?.[v]
    const lv = frame.level?.[v] ?? -1
    let cls = onPath ? ' is-active' : inCutS ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (frame.phase === 'bfs' && lv >= 0) {
      attrs.fill = '#1d2c1e'
      attrs.stroke = '#46c94c'
      attrs['stroke-width'] = 1.6
    } else if (frame.phase === 'done' && !inCutS) {
      attrs.fill = '#202020'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 1.5
    }
    g.append(svg('circle', attrs))
    const nodeText = v === source ? 'S' : v === sink ? 'T' : String(v)
    label(g, x, y + 4, nodeText, onPath || inCutS || v === source || v === sink ? 'is-bright' : '')
    const sub = frame.phase === 'done'
      ? (inCutS ? 'S-cut' : 'T-cut')
      : lv >= 0
        ? 'L' + lv
        : (v === source ? 'src' : v === sink ? 'snk' : '')
    if (sub) label(g, x, y + 26, sub, frame.phase === 'done' ? (inCutS ? 'is-good' : 'is-bad') : 'is-muted')
  }

  const footY = graphH + 20
  const footer = frame.phase === 'done'
    ? 'max flow = ' + frame.totalFlow + ' · red edges = saturated min-cut'
    : frame.phase === 'dfs'
      ? 'blocking flow +' + frame.pushed + ' · total flow = ' + frame.totalFlow
      : 'total flow = ' + (frame.totalFlow ?? 0) + (frame.phaseNum ? ' · BFS level phase #' + frame.phaseNum : '')
  label(g, width / 2, footY, footer, frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width, height: footY + 14 }
}

// ---- lesson: prefix_sums_and_diff_arrays (Difference Array Updates + Prefix Sum Query) ----
export function parsePrefixDiff(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length < 2 || parts.length > 3) return undefined
  const values = splitNumbers(parts[0])
  if (values.length < 3 || values.length > 8 || values.some(v => !Number.isInteger(v) || v < -20 || v > 50)) return undefined
  const n = values.length
  const updTokens = parts[1].split(/[,;]+/).map(s => s.trim()).filter(Boolean)
  if (!updTokens.length || updTokens.length > 4) return undefined
  const updates = []
  for (const tok of updTokens) {
    const nums = splitNumbers(tok)
    if (nums.length !== 3 || nums.some(v => !Number.isInteger(v))) return undefined
    const [l, r, v] = nums
    if (l < 0 || r < l || r >= n || v === 0 || v < -20 || v > 20) return undefined
    updates.push([l, r, v])
  }
  let query = [0, Math.min(n - 1, 2)]
  if (parts.length === 3) {
    const q = splitNumbers(parts[2])
    if (q.length !== 2 || q.some(v => !Number.isInteger(v))) return undefined
    const [ql, qr] = q
    if (ql < 0 || qr < ql || qr >= n) return undefined
    query = [ql, qr]
  }
  return { values, updates, query }
}

export function buildPrefixDiff(preset) {
  const values = preset.values.slice()
  const n = values.length
  const updates = preset.updates.map(([l, r, v]) => [l, r, v])
  const [ql, qr] = preset.query
  const diff = new Array(n + 1).fill(0)
  const finalArr = new Array(n).fill(null)
  const pref = new Array(n + 1).fill(null)
  pref[0] = 0
  const view = { values, updates, query: [ql, qr] }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    diff: diff.slice(),
    final: finalArr.slice(),
    pref: pref.slice(),
    vars: { phase: 'init', n, updates: updates.length, query: `[${ql}..${qr}]` },
    explain: 'Apply ' + updates.length + ' range update(s) in O(1) each on diff[0..n], sweep once to build final[] and pref[], then answer sum[' + ql + '..' + qr + '] in O(1).'
  })

  updates.forEach(([l, r, v], idx) => {
    const sign = v >= 0 ? '+' + v : String(v)
    const cancel = -v >= 0 ? '+' + (-v) : String(-v)
    diff[l] += v
    frames.push({
      view,
      phase: 'update',
      updIdx: idx,
      activeRange: [l, r],
      diffAt: l,
      diffKind: 'start',
      diff: diff.slice(),
      final: finalArr.slice(),
      pref: pref.slice(),
      vars: { phase: 'update #' + (idx + 1), range: `[${l}..${r}]`, delta: sign, write: `diff[${l}] ${sign}` },
      explain: 'Update #' + (idx + 1) + ' ([' + l + '..' + r + '] ' + sign + '): add ' + sign + ' at diff[' + l + '] = ' + diff[l] + ' so the prefix sweep lifts every index ≥ ' + l + '.'
    })
    diff[r + 1] -= v
    frames.push({
      view,
      phase: 'update',
      updIdx: idx,
      activeRange: [l, r],
      diffAt: r + 1,
      diffKind: 'end',
      diff: diff.slice(),
      final: finalArr.slice(),
      pref: pref.slice(),
      vars: { phase: 'update #' + (idx + 1), range: `[${l}..${r}]`, delta: sign, write: `diff[${r + 1}] ${cancel}` },
      explain: 'Cancel Update #' + (idx + 1) + ' after r = ' + r + ': diff[' + (r + 1) + '] ' + cancel + ' → ' + diff[r + 1] + '. Two writes finish the entire range update.'
    })
  })

  let running = 0
  for (let i = 0; i < n; i++) {
    running += diff[i]
    finalArr[i] = values[i] + running
    pref[i + 1] = pref[i] + finalArr[i]
    frames.push({
      view,
      phase: 'sweep',
      sweepIdx: i,
      running,
      diff: diff.slice(),
      final: finalArr.slice(),
      pref: pref.slice(),
      vars: { phase: 'sweep', i, runningDelta: running, [`final[${i}]`]: finalArr[i], [`pref[${i + 1}]`]: pref[i + 1] },
      explain: 'Sweep i = ' + i + ': running Δ = ' + running + ', final[' + i + '] = ' + values[i] + ' + (' + running + ') = ' + finalArr[i] + ', pref[' + (i + 1) + '] = ' + pref[i + 1] + '.'
    })
  }

  const answer = pref[qr + 1] - pref[ql]
  frames.push({
    view,
    phase: 'query',
    diff: diff.slice(),
    final: finalArr.slice(),
    pref: pref.slice(),
    answer,
    vars: { phase: 'query', range: `[${ql}..${qr}]`, [`pref[${qr + 1}]`]: pref[qr + 1], [`pref[${ql}]`]: pref[ql], answer },
    explain: 'O(1) range sum [' + ql + '..' + qr + '] = pref[' + (qr + 1) + '] − pref[' + ql + '] = ' + pref[qr + 1] + ' − ' + pref[ql] + ' = ' + answer + '.'
  })

  frames.push({
    view,
    phase: 'done',
    diff: diff.slice(),
    final: finalArr.slice(),
    pref: pref.slice(),
    answer,
    vars: { phase: 'done', final: finalArr.slice(), query: `[${ql}..${qr}]`, answer },
    explain: 'Done: final = [' + finalArr.join(', ') + '] and sum[' + ql + '..' + qr + '] = ' + answer + ' in O(U + n) total time.'
  })

  return {
    frames: frames.list,
    summary: 'sum[' + ql + '..' + qr + '] = ' + answer,
    diff: diff.slice(),
    final: finalArr.slice(),
    pref: pref.slice(),
    answer
  }
}

export function renderPrefixDiff(g, frame) {
  const { values, updates, query } = frame.view
  const n = values.length
  const labelW = 46
  const stride = Math.max(36, Math.min(46, Math.floor(380 / (n + 1))))
  const cellW = stride - 5
  const cellH = 26
  const xOf = idx => labelW + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2

  // Column indices
  for (let i = 0; i <= n; i++) {
    label(g, cxOf(i), 12, i === n ? n + '*' : i, 'is-muted')
  }

  // Row 1: initial array a[]
  const aY = 18
  label(g, labelW - 8, aY + 17, 'a', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    let cls = ''
    if (frame.activeRange && i >= frame.activeRange[0] && i <= frame.activeRange[1]) cls = 'is-window'
    if (frame.sweepIdx === i) cls = 'is-active'
    cell(g, xOf(i), aY, cellW, cellH, values[i], cls)
  }
  if (frame.activeRange) {
    const [l, r] = frame.activeRange
    const x1 = xOf(l) - 2
    const x2 = xOf(r) + cellW + 2
    g.append(svg('rect', { x: x1, y: aY - 2, width: x2 - x1, height: cellH + 4, class: 'viz-outline' }))
  }

  // Row 2: diff[0..n]
  const dY = aY + cellH + 14
  label(g, labelW - 8, dY + 17, 'diff', 'is-right is-muted')
  for (let i = 0; i <= n; i++) {
    const val = frame.diff[i]
    let cls = i === n ? 'is-dim' : 'is-alt'
    if (frame.sweepIdx !== undefined && i <= frame.sweepIdx) cls = 'is-window'
    if (frame.diffAt === i) cls = frame.diffKind === 'end' ? 'is-bad' : 'is-active'
    if (frame.sweepIdx === i) cls = 'is-active'
    const text = val > 0 ? '+' + val : String(val)
    cell(g, xOf(i), dY, cellW, cellH, text, cls)
  }

  // Row 3: reconstructed final[0..n-1]
  const fY = dY + cellH + 14
  label(g, labelW - 8, fY + 17, 'final', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const val = frame.final[i]
    const ready = val !== null && val !== undefined
    let cls = ready ? 'is-alt' : 'is-dim'
    if ((frame.phase === 'query' || frame.phase === 'done') && i >= query[0] && i <= query[1]) cls = 'is-good'
    if (frame.sweepIdx === i) cls = 'is-active'
    cell(g, xOf(i), fY, cellW, cellH, ready ? val : '·', cls)
  }
  if (frame.phase === 'query' || frame.phase === 'done') {
    const x1 = xOf(query[0]) - 2
    const x2 = xOf(query[1]) + cellW + 2
    g.append(svg('rect', { x: x1, y: fY - 2, width: x2 - x1, height: cellH + 4, class: 'viz-outline' }))
  }

  // Row 4: pref[0..n]
  const pY = fY + cellH + 14
  label(g, labelW - 8, pY + 17, 'pref', 'is-right is-muted')
  for (let i = 0; i <= n; i++) {
    const val = frame.pref[i]
    const ready = val !== null && val !== undefined
    let cls = ready ? 'is-alt' : 'is-dim'
    if (frame.sweepIdx !== undefined && i === frame.sweepIdx + 1) cls = 'is-active'
    if (frame.phase === 'query' || frame.phase === 'done') {
      if (i === query[1] + 1) cls = 'is-good'
      else if (i === query[0]) cls = 'is-bad'
    }
    cell(g, xOf(i), pY, cellW, cellH, ready ? val : '·', cls)
  }

  const footY = pY + cellH + 18
  const updSummary = frame.phase === 'update'
    ? 'update #' + (frame.updIdx + 1) + '/' + updates.length + ': [' + frame.activeRange[0] + '..' + frame.activeRange[1] + '] ' + (updates[frame.updIdx][2] >= 0 ? '+' : '') + updates[frame.updIdx][2]
    : frame.phase === 'query' || frame.phase === 'done'
      ? 'sum[' + query[0] + '..' + query[1] + '] = pref[' + (query[1] + 1) + '] (' + frame.pref[query[1] + 1] + ') − pref[' + query[0] + '] (' + frame.pref[query[0]] + ') = ' + frame.answer
      : frame.phase === 'sweep'
        ? 'prefix sweep: running Δ = ' + frame.running
        : updates.length + ' queued O(1) range updates  ·  query [' + query[0] + '..' + query[1] + ']'
  label(g, labelW + ((n + 1) * stride) / 2, footY, updSummary, frame.phase === 'query' || frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width: Math.max(360, labelW + (n + 1) * stride + 14), height: footY + 12 }
}

// ---- lesson: complete_search_and_backtracking (N-Queens Backtracking) ----
export function parseBacktracking(text) {
  const cleaned = String(text ?? '').trim().toLowerCase()
  if (!cleaned) return undefined
  const match = cleaned.match(/^(?:n\s*=?\s*)?(\d+)(?:\s*-?\s*queens?)?$/)
  if (!match) return undefined
  const n = Number(match[1])
  return n === 4 || n === 5 ? { n } : undefined
}

export function buildBacktracking(preset) {
  const n = preset.n === 5 ? 5 : 4
  const queens = new Array(n).fill(-1)
  const view = { n }
  const frames = new Frames()
  let tried = 0
  let pruned = 0
  let backtracks = 0
  let solved = false

  const findConflict = (row, col) => {
    for (let r = 0; r < row; r++) {
      const c = queens[r]
      if (c === col) return { type: 'col', withRow: r, withCol: c }
      if (r - c === row - col) return { type: 'diag1', withRow: r, withCol: c }
      if (r + c === row + col) return { type: 'diag2', withRow: r, withCol: c }
    }
    return null
  }

  frames.push({
    view,
    phase: 'init',
    queens: queens.slice(),
    probe: null,
    conflict: null,
    depth: 0,
    tried: 0,
    pruned: 0,
    backtracks: 0,
    vars: { phase: 'init', n, depth: 0, tried: 0, pruned: 0, backtracks: 0 },
    explain: 'Place ' + n + ' queens one per row so no two share a column or diagonal; prune conflicts immediately and backtrack on dead ends.'
  })

  const dfs = row => {
    if (row === n) {
      solved = true
      return true
    }
    for (let col = 0; col < n; col++) {
      tried++
      const conflict = findConflict(row, col)
      if (conflict) {
        pruned++
        const reason = conflict.type === 'col' ? 'column ' + col : 'diagonal'
        frames.push({
          view,
          phase: 'prune',
          queens: queens.slice(),
          probe: [row, col],
          conflict,
          depth: row,
          tried,
          pruned,
          backtracks,
          vars: { phase: 'prune', row, col, depth: row, tried, pruned, backtracks },
          explain: 'Try (' + row + ', ' + col + '): attacked on ' + reason + ' by Q at (' + conflict.withRow + ', ' + conflict.withCol + ') — prune branch.'
        })
        continue
      }
      queens[row] = col
      frames.push({
        view,
        phase: 'place',
        queens: queens.slice(),
        probe: [row, col],
        conflict: null,
        depth: row + 1,
        tried,
        pruned,
        backtracks,
        vars: { phase: 'place', row, col, depth: row + 1, tried, pruned, backtracks },
        explain: 'Place Q at (' + row + ', ' + col + '): safe from all earlier rows; descend to depth ' + (row + 1) + '.'
      })
      if (dfs(row + 1)) return true
      queens[row] = -1
      backtracks++
      frames.push({
        view,
        phase: 'backtrack',
        queens: queens.slice(),
        probe: [row, col],
        conflict: null,
        depth: row,
        tried,
        pruned,
        backtracks,
        vars: { phase: 'backtrack', removed: `(${row},${col})`, depth: row, tried, pruned, backtracks },
        explain: 'Dead end below row ' + row + ': backtrack by removing Q from (' + row + ', ' + col + ') and trying the next column.'
      })
    }
    return false
  }

  dfs(0)

  frames.push({
    view,
    phase: 'done',
    queens: queens.slice(),
    probe: null,
    conflict: null,
    depth: n,
    tried,
    pruned,
    backtracks,
    vars: { phase: 'done', solution: queens.slice(), tried, pruned, backtracks },
    explain: 'Solved ' + n + '-Queens with columns [' + queens.join(', ') + '] after ' + tried + ' probes, ' + pruned + ' pruned conflicts, and ' + backtracks + ' backtrack(s).'
  })

  return {
    frames: frames.list,
    summary: n + '-Queens: cols [' + queens.join(', ') + ']',
    n,
    solved,
    solution: queens.slice(),
    tried,
    pruned,
    backtracks
  }
}

export function renderBacktracking(g, frame) {
  const { n } = frame.view
  const queens = frame.queens ?? new Array(n).fill(-1)
  const sq = n === 5 ? 36 : 42
  const boardX = 28
  const boardY = 24
  const boardSize = n * sq

  const isAttacked = (r, c) => {
    for (let qr = 0; qr < n; qr++) {
      const qc = queens[qr]
      if (qc < 0 || (qr === r && qc === c)) continue
      if (qc === c || qr === r || Math.abs(qr - r) === Math.abs(qc - c)) return true
    }
    return false
  }

  for (let c = 0; c < n; c++) label(g, boardX + c * sq + sq / 2, boardY - 8, 'c' + c, 'is-muted')
  for (let r = 0; r < n; r++) label(g, boardX - 12, boardY + r * sq + sq / 2 + 4, 'r' + r, 'is-muted')

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = boardX + c * sq
      const y = boardY + r * sq
      const hasQueen = queens[r] === c
      const isProbe = frame.probe && frame.probe[0] === r && frame.probe[1] === c
      const attacked = !hasQueen && isAttacked(r, c)
      let fill = (r + c) % 2 === 0 ? '#171717' : '#202020'
      let stroke = '#2d2d32'
      let strokeW = 1
      if (attacked) fill = '#261c1b'
      if (hasQueen) {
        fill = frame.phase === 'done' ? '#157a1a' : '#1b3320'
        stroke = '#46c94c'
        strokeW = 1.6
      }
      if (isProbe) {
        if (frame.phase === 'place') {
          fill = '#157a1a'
          stroke = '#46c94c'
          strokeW = 2
        } else {
          fill = '#331a17'
          stroke = '#f26b61'
          strokeW = 2
        }
      }
      g.append(svg('rect', { x, y, width: sq - 2, height: sq - 2, fill, stroke, 'stroke-width': strokeW }))
      if (hasQueen) {
        g.append(svg('text', {
          x: x + (sq - 2) / 2,
          y: y + (sq - 2) / 2,
          class: 'viz-text',
          fill: '#f2f2ef',
          'text-anchor': 'middle',
          'dominant-baseline': 'central'
        }, 'Q'))
      } else if (isProbe) {
        g.append(svg('text', {
          x: x + (sq - 2) / 2,
          y: y + (sq - 2) / 2,
          class: 'viz-text',
          fill: frame.phase === 'place' ? '#f2f2ef' : '#f26b61',
          'text-anchor': 'middle',
          'dominant-baseline': 'central'
        }, frame.phase === 'backtrack' ? '←' : '×'))
      } else if (attacked) {
        g.append(svg('circle', { cx: x + (sq - 2) / 2, cy: y + (sq - 2) / 2, r: 2.2, fill: '#f26b61', opacity: '0.45' }))
      }
    }
  }

  // Conflict ray between attacking queen and pruned cell
  if (frame.phase === 'prune' && frame.probe && frame.conflict) {
    const x1 = boardX + frame.conflict.withCol * sq + (sq - 2) / 2
    const y1 = boardY + frame.conflict.withRow * sq + (sq - 2) / 2
    const x2 = boardX + frame.probe[1] * sq + (sq - 2) / 2
    const y2 = boardY + frame.probe[0] * sq + (sq - 2) / 2
    g.append(svg('line', { x1, y1, x2, y2, stroke: '#f26b61', 'stroke-width': 2, 'stroke-dasharray': '4 2' }))
  }

  // Right panel: recursion depth stack + search counters
  const panelX = boardX + boardSize + 24
  label(g, panelX, boardY - 8, 'CALL STACK (DEPTH ' + frame.depth + '/' + n + ')', 'is-left is-muted')
  for (let r = 0; r < n; r++) {
    const ry = boardY + r * 24
    const col = queens[r]
    const isCurrent = frame.probe && frame.probe[0] === r
    const cls = col >= 0 ? (frame.phase === 'done' ? 'is-good' : 'is-window') : isCurrent ? (frame.phase === 'prune' || frame.phase === 'backtrack' ? 'is-bad' : 'is-active') : 'is-dim'
    const txt = col >= 0 ? 'row ' + r + ' → col ' + col : isCurrent ? 'row ' + r + ' · probe c' + frame.probe[1] : 'row ' + r + ' · empty'
    cell(g, panelX, ry, 138, 20, txt, cls)
  }

  const statY = boardY + n * 24 + 10
  const stats = [
    ['tried', frame.tried, 'is-alt'],
    ['pruned', frame.pruned, frame.phase === 'prune' ? 'is-bad' : 'is-alt'],
    ['backtrack', frame.backtracks, frame.phase === 'backtrack' ? 'is-bad' : 'is-alt']
  ]
  stats.forEach(([name, val, cls], idx) => {
    const sx = panelX + idx * 48
    cell(g, sx, statY, 44, 28, val, cls)
    label(g, sx + 22, statY + 40, name, 'is-muted')
  })

  const totalW = Math.max(380, panelX + 150)
  const totalH = Math.max(boardY + boardSize + 14, statY + 50)
  return { width: totalW, height: totalH }
}

// ---- lesson: ternary_search (Unimodal Minimum Search) ----
export function parseTernarySearch(text) {
  const nums = splitNumbers(text)
  if (nums.length < 5 || nums.length > 14) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < -50 || v > 99)) return undefined
  // Require strict unimodal valley (no adjacent equal values; once rising, never falls again)
  let rising = false
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === nums[i - 1]) return undefined
    if (nums[i] > nums[i - 1]) rising = true
    else if (rising && nums[i] < nums[i - 1]) return undefined
  }
  return { values: nums, kind: 'custom' }
}

export function buildTernarySearch(preset) {
  const values = preset.values.slice()
  const n = values.length
  let lo = 0
  let hi = n - 1
  const view = { values, kind: preset.kind ?? 'discrete' }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    lo,
    hi,
    vars: { phase: 'init', lo, hi, span: hi - lo + 1 },
    explain: 'Find the minimum of a unimodal curve on [' + lo + '..' + hi + '] by probing thirds m1 and m2 and discarding 1/3 each round.'
  })

  let step = 0
  while (hi - lo >= 3) {
    step++
    const third = Math.floor((hi - lo) / 3)
    const m1 = lo + third
    const m2 = hi - third
    const v1 = values[m1]
    const v2 = values[m2]

    frames.push({
      view,
      phase: 'probe',
      step,
      lo,
      hi,
      m1,
      m2,
      vars: { step, lo, hi, m1, m2, [`f(${m1})`]: v1, [`f(${m2})`]: v2 },
      explain: 'Step ' + step + ': probe m1 = ' + m1 + ' (f=' + v1 + ') and m2 = ' + m2 + ' (f=' + v2 + ') inside [' + lo + '..' + hi + '].'
    })

    if (v1 < v2) {
      const discarded = [m2, hi]
      const nextHi = m2 - 1
      frames.push({
        view,
        phase: 'discard',
        step,
        lo,
        hi: nextHi,
        prevLo: lo,
        prevHi: hi,
        m1,
        m2,
        discarded,
        vars: { step, compare: `f(${m1})=${v1} < f(${m2})=${v2}`, drop: `[${m2}..${hi}]`, next: `[${lo}..${nextHi}]` },
        explain: 'f(' + m1 + ') = ' + v1 + ' < f(' + m2 + ') = ' + v2 + ': minimum cannot lie in [' + m2 + '..' + hi + '], so shrink hi to ' + nextHi + '.'
      })
      hi = nextHi
    } else if (v1 > v2) {
      const discarded = [lo, m1]
      const nextLo = m1 + 1
      frames.push({
        view,
        phase: 'discard',
        step,
        lo: nextLo,
        hi,
        prevLo: lo,
        prevHi: hi,
        m1,
        m2,
        discarded,
        vars: { step, compare: `f(${m1})=${v1} > f(${m2})=${v2}`, drop: `[${lo}..${m1}]`, next: `[${nextLo}..${hi}]` },
        explain: 'f(' + m1 + ') = ' + v1 + ' > f(' + m2 + ') = ' + v2 + ': minimum cannot lie in [' + lo + '..' + m1 + '], so raise lo to ' + nextLo + '.'
      })
      lo = nextLo
    } else {
      const nextLo = m1
      const nextHi = m2
      frames.push({
        view,
        phase: 'discard',
        step,
        lo: nextLo,
        hi: nextHi,
        prevLo: lo,
        prevHi: hi,
        m1,
        m2,
        discardedBoth: [[lo, m1 - 1], [m2 + 1, hi]],
        vars: { step, compare: `f(${m1}) = f(${m2}) = ${v1}`, next: `[${nextLo}..${nextHi}]` },
        explain: 'f(' + m1 + ') = f(' + m2 + ') = ' + v1 + ': valley lies between m1 and m2, so narrow bracket to [' + nextLo + '..' + nextHi + '].'
      })
      lo = nextLo
      hi = nextHi
    }
  }

  let minIndex = lo
  for (let i = lo + 1; i <= hi; i++) {
    if (values[i] < values[minIndex]) minIndex = i
  }
  const minValue = values[minIndex]

  frames.push({
    view,
    phase: 'done',
    lo,
    hi,
    minIndex,
    minValue,
    vars: { phase: 'done', finalBracket: `[${lo}..${hi}]`, minIndex, minValue },
    explain: 'Bracket [' + lo + '..' + hi + '] has ≤ 3 points; direct scan finds minimum f(' + minIndex + ') = ' + minValue + ' in ' + step + ' ternary step(s).'
  })

  return {
    frames: frames.list,
    summary: 'min f(' + minIndex + ') = ' + minValue,
    minIndex,
    minValue
  }
}

export function renderTernarySearch(g, frame) {
  const { values } = frame.view
  const n = values.length
  const padX = 26
  const topY = 26
  const chartH = 112
  const baseY = topY + chartH
  const stride = Math.max(26, Math.min(36, Math.floor(376 / n)))
  const barW = Math.max(14, stride - 8)
  const minV = Math.min(...values)
  const maxV = Math.max(...values)
  const spanV = Math.max(1, maxV - minV)
  const xCenter = i => padX + i * stride + barW / 2
  const yTopOf = v => baseY - 14 - ((v - minV) / spanV) * (chartH - 22)

  // Baseline
  g.append(svg('line', { x1: padX - 8, y1: baseY, x2: padX + n * stride, y2: baseY, stroke: '#3f3f46', 'stroke-width': 1 }))

  // Shaded discarded third(s) on discard frames
  const shadeRange = (l, r) => {
    if (l > r) return
    const sx1 = padX + l * stride - 3
    const sx2 = padX + r * stride + barW + 3
    g.append(svg('rect', { x: sx1, y: topY - 4, width: sx2 - sx1, height: chartH + 4, fill: '#f26b61', opacity: '0.13', stroke: '#f26b61', 'stroke-dasharray': '3 2', 'stroke-width': 1 }))
  }
  if (frame.discarded) shadeRange(frame.discarded[0], frame.discarded[1])
  if (frame.discardedBoth) {
    for (const [dl, dr] of frame.discardedBoth) shadeRange(dl, dr)
  }

  // Bars
  const points = []
  for (let i = 0; i < n; i++) {
    const v = values[i]
    const y = yTopOf(v)
    const cx = xCenter(i)
    points.push(`${cx.toFixed(1)},${y.toFixed(1)}`)
    const inBracket = i >= frame.lo && i <= frame.hi
    const isM1 = frame.m1 === i && frame.phase !== 'done'
    const isM2 = frame.m2 === i && frame.phase !== 'done'
    const isMin = frame.phase === 'done' && frame.minIndex === i
    let fill = inBracket ? '#28282d' : '#1b1b1e'
    let stroke = inBracket ? '#4a4a52' : '#27272a'
    if (isM1) { fill = '#1b3320'; stroke = '#46c94c' }
    if (isM2) { fill = '#2e1d1b'; stroke = '#f26b61' }
    if (isMin) { fill = '#157a1a'; stroke = '#46c94c' }
    g.append(svg('rect', { x: padX + i * stride, y, width: barW, height: baseY - y, fill, stroke, 'stroke-width': isMin || isM1 || isM2 ? 1.8 : 1 }))
    label(g, cx, y - 5, v, isMin ? 'is-bright' : isM1 ? 'is-good' : isM2 ? 'is-bad' : inBracket ? '' : 'is-muted')
    label(g, cx, baseY + 13, i, isMin ? 'is-bright' : inBracket ? 'is-muted' : 'is-muted')
  }

  // Unimodal curve polyline through bar tops
  g.append(svg('polyline', { points: points.join(' '), fill: 'none', stroke: '#a1a1aa', 'stroke-width': 1.4, opacity: '0.75' }))
  for (let i = 0; i < n; i++) {
    const isMin = frame.phase === 'done' && frame.minIndex === i
    const isM1 = frame.m1 === i && frame.phase !== 'done'
    const isM2 = frame.m2 === i && frame.phase !== 'done'
    const r = isMin ? 4.5 : isM1 || isM2 ? 3.8 : 2.3
    const fill = isMin || isM1 ? '#46c94c' : isM2 ? '#f26b61' : '#f2f2ef'
    g.append(svg('circle', { cx: xCenter(i), cy: yTopOf(values[i]), r, fill }))
  }

  // Probe tags for m1 / m2
  if (frame.phase !== 'done' && frame.m1 !== undefined && frame.m2 !== undefined) {
    label(g, xCenter(frame.m1), topY - 10, 'm1', 'is-good')
    label(g, xCenter(frame.m2), topY - 10, 'm2', 'is-bad')
  }

  // Active [lo, hi] bracket below indices
  const bx1 = padX + frame.lo * stride - 2
  const bx2 = padX + frame.hi * stride + barW + 2
  const by = baseY + 26
  g.append(svg('path', {
    d: `M ${bx1} ${by - 6} L ${bx1} ${by} L ${bx2} ${by} L ${bx2} ${by - 6}`,
    fill: 'none',
    stroke: '#46c94c',
    'stroke-width': 1.8
  }))
  const bracketText = frame.phase === 'done'
    ? 'minimum at index ' + frame.minIndex + '  (value = ' + frame.minValue + ')'
    : 'active bracket [' + frame.lo + '..' + frame.hi + ']'
  label(g, (bx1 + bx2) / 2, by + 13, bracketText, 'is-bright')

  return { width: Math.max(360, padX * 2 + n * stride), height: by + 24 }
}

// ---- lesson: two_pointers_templates (Opposite-End 2-Sum on Sorted Array) ----
export function parseTwoPointers(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const nums = splitNumbers(parts[0])
  const tNums = splitNumbers(parts[1])
  if (nums.length < 2 || nums.length > 10 || tNums.length !== 1) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < -50 || v > 99)) return undefined
  const target = tNums[0]
  if (!Number.isInteger(target) || target < -100 || target > 198) return undefined
  const values = nums.slice().sort((a, b) => a - b)
  return { values, target }
}

export function buildTwoPointers(preset) {
  const values = preset.values.slice().sort((a, b) => a - b)
  const target = preset.target
  const n = values.length
  const view = { values, target }
  const frames = new Frames()
  const eliminated = new Set()
  let l = 0
  let r = n - 1
  let pair = null

  frames.push({
    view,
    phase: 'init',
    l,
    r,
    eliminated: [],
    vars: { phase: 'init', L: l, R: r, target },
    explain: 'Place L = 0 and R = ' + r + ' at opposite ends of the sorted array and converge toward target sum ' + target + '.'
  })

  while (l < r) {
    const sum = values[l] + values[r]
    if (sum === target) {
      pair = [l, r]
      frames.push({
        view,
        phase: 'found',
        l,
        r,
        sum,
        pair: [l, r],
        eliminated: [...eliminated],
        vars: { phase: 'found', L: l, R: r, sum: `${values[l]}+${values[r]}=${sum}`, target },
        explain: 'a[' + l + '] + a[' + r + '] = ' + values[l] + ' + ' + values[r] + ' = ' + target + ': exact pair found!'
      })
      break
    }
    if (sum < target) {
      frames.push({
        view,
        phase: 'step',
        decision: 'inc_l',
        l,
        r,
        sum,
        dropping: l,
        eliminated: [...eliminated],
        vars: { L: l, R: r, sum, target, action: 'sum < target → L++' },
        explain: 'a[' + l + '] + a[' + r + '] = ' + sum + ' < ' + target + ': even paired with the largest remaining element, a[' + l + '] is too small — eliminate index ' + l + ' and advance L.'
      })
      eliminated.add(l)
      l++
    } else {
      frames.push({
        view,
        phase: 'step',
        decision: 'dec_r',
        l,
        r,
        sum,
        dropping: r,
        eliminated: [...eliminated],
        vars: { L: l, R: r, sum, target, action: 'sum > target → R--' },
        explain: 'a[' + l + '] + a[' + r + '] = ' + sum + ' > ' + target + ': even paired with the smallest remaining element, a[' + r + '] is too large — eliminate index ' + r + ' and decrement R.'
      })
      eliminated.add(r)
      r--
    }
  }

  if (!pair) {
    frames.push({
      view,
      phase: 'none',
      l,
      r,
      eliminated: [...eliminated],
      vars: { phase: 'done', L: l, R: r, target, result: 'no pair' },
      explain: 'Pointers met at index ' + l + ' with every other candidate eliminated: proven no pair sums to ' + target + '.'
    })
  }

  return {
    frames: frames.list,
    summary: pair ? 'found a[' + pair[0] + '] + a[' + pair[1] + '] = ' + target : 'no pair sums to ' + target,
    found: Boolean(pair),
    pair,
    target
  }
}

export function renderTwoPointers(g, frame) {
  const { values, target } = frame.view
  const n = values.length
  const padX = 24
  const stride = Math.max(36, Math.min(48, Math.floor(390 / n)))
  const cellW = stride - 6
  const cellH = 34
  const arrY = 60
  const xOf = idx => padX + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2
  const elimSet = new Set(frame.eliminated ?? [])

  // Target chip at top-right
  const totalW = Math.max(400, padX * 2 + n * stride)
  cell(g, totalW - 102, 8, 86, 22, 'target = ' + target, frame.phase === 'found' ? 'is-good' : frame.phase === 'none' ? 'is-bad' : 'is-alt')

  // Pair arc above array when L < R
  if (frame.l < frame.r) {
    const stroke = frame.phase === 'found' ? '#46c94c' : frame.phase === 'step' ? '#f26b61' : '#71717a'
    const arcText = frame.sum !== undefined
      ? values[frame.l] + ' + ' + values[frame.r] + ' = ' + frame.sum + (frame.sum === target ? ' = ' + target : frame.sum < target ? ' < ' + target : ' > ' + target)
      : 'check L + R'
    drawJumpArc(g, cxOf(frame.l), arrY - 2, cxOf(frame.r), arrY - 2, -26, {
      stroke,
      width: 2,
      arrow: false,
      text: arcText,
      textCls: frame.phase === 'found' ? 'is-bright' : frame.phase === 'step' ? 'is-bad' : 'is-muted'
    })
  }

  for (let i = 0; i < n; i++) {
    let cls = ''
    if (elimSet.has(i)) cls = 'is-dim'
    else if (i >= frame.l && i <= frame.r) cls = 'is-window'
    if (frame.phase === 'found' && (i === frame.l || i === frame.r)) cls = 'is-good'
    else if (frame.dropping === i) cls = 'is-bad'
    else if (frame.phase !== 'none' && (i === frame.l || i === frame.r)) cls = 'is-active'
    cell(g, xOf(i), arrY, cellW, cellH, values[i], cls)
    label(g, cxOf(i), arrY + cellH + 14, i, elimSet.has(i) ? 'is-muted' : '')
    if (elimSet.has(i)) {
      label(g, cxOf(i), arrY + cellH + 28, '×', 'is-bad')
    }
  }

  // Pointer labels L and R
  const ptrY = arrY + cellH + 30
  if (frame.l === frame.r) {
    label(g, cxOf(frame.l), ptrY, 'L=R', 'is-bad')
  } else {
    label(g, cxOf(frame.l), ptrY, frame.decision === 'inc_l' ? 'L→' : 'L', frame.decision === 'inc_l' ? 'is-bad' : 'is-bright')
    label(g, cxOf(frame.r), ptrY, frame.decision === 'dec_r' ? '←R' : 'R', frame.decision === 'dec_r' ? 'is-bad' : 'is-bright')
  }

  const footY = ptrY + 20
  const foot = frame.phase === 'found'
    ? 'matched (' + frame.l + ', ' + frame.r + '): ' + values[frame.l] + ' + ' + values[frame.r] + ' = ' + target
    : frame.phase === 'none'
      ? 'L met R: no pair sums to ' + target
      : frame.decision === 'inc_l'
        ? 'sum ' + frame.sum + ' < ' + target + ' → drop a[' + frame.l + '], L++'
        : frame.decision === 'dec_r'
          ? 'sum ' + frame.sum + ' > ' + target + ' → drop a[' + frame.r + '], R--'
          : 'sorted array · eliminate one endpoint per step'
  label(g, totalW / 2, footY, foot, frame.phase === 'found' ? 'is-bright' : frame.phase === 'none' ? 'is-bad' : 'is-muted')

  return { width: totalW, height: footY + 12 }
}

// ---- lesson: lis_and_lcs (Patience Sorting O(N log N) LIS with tails[]) ----
export function parseLis(text) {
  const nums = splitNumbers(text)
  if (nums.length < 3 || nums.length > 10) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < -99 || v > 999)) return undefined
  return { values: nums }
}

export function buildLis(preset) {
  const values = preset.values.slice()
  const n = values.length
  const tails = []
  const tailIdx = []
  const parent = new Array(n).fill(-1)
  const view = { values }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    tails: [],
    tailIdx: [],
    parent: parent.slice(),
    vars: { phase: 'init', n, lisLen: 0 },
    explain: 'Maintain tails[k] = smallest ending value of any strictly increasing subsequence of length k + 1, binary searching lower_bound for each a[i].'
  })

  for (let i = 0; i < n; i++) {
    const x = values[i]
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (tails[mid] < x) lo = mid + 1
      else hi = mid
    }
    const pos = lo
    const action = pos === tails.length ? 'extend' : 'replace'
    const prevVal = action === 'replace' ? tails[pos] : null
    parent[i] = pos > 0 ? tailIdx[pos - 1] : -1
    tails[pos] = x
    tailIdx[pos] = i

    frames.push({
      view,
      phase: 'step',
      i,
      x,
      pos,
      action,
      prevVal,
      linkedParent: parent[i],
      tails: tails.slice(),
      tailIdx: tailIdx.slice(),
      parent: parent.slice(),
      vars: { i, [`a[${i}]`]: x, lowerBound: pos, action, parent: parent[i], lisLen: tails.length },
      explain: action === 'extend'
        ? 'a[' + i + '] = ' + x + ' > all tails: append at tails[' + pos + '] (new LIS length ' + tails.length + ')' + (parent[i] >= 0 ? ', parent[' + i + '] = ' + parent[i] + '.' : ', starts chain.')
        : 'a[' + i + '] = ' + x + ': lower_bound finds tails[' + pos + '] = ' + prevVal + ' → replace with ' + x + ' (keeps length ' + tails.length + ' easier to extend)' + (parent[i] >= 0 ? ', parent[' + i + '] = ' + parent[i] + '.' : '.')
    })
  }

  const lisIndices = []
  let cur = tailIdx[tails.length - 1]
  while (cur !== -1) {
    lisIndices.push(cur)
    cur = parent[cur]
  }
  lisIndices.reverse()
  const lisValues = lisIndices.map(idx => values[idx])

  frames.push({
    view,
    phase: 'done',
    tails: tails.slice(),
    tailIdx: tailIdx.slice(),
    parent: parent.slice(),
    lisIndices: lisIndices.slice(),
    lisValues: lisValues.slice(),
    vars: { phase: 'done', lisLength: tails.length, lis: lisValues.slice(), indices: lisIndices.slice() },
    explain: 'Follow parent[] backwards from tailIdx[' + (tails.length - 1) + '] = ' + tailIdx[tails.length - 1] + ': reconstructed LIS = [' + lisValues.join(', ') + '] (length ' + tails.length + ').'
  })

  return {
    frames: frames.list,
    summary: 'LIS length ' + tails.length + ' [' + lisValues.join(', ') + ']',
    length: tails.length,
    lisIndices,
    lisValues,
    tails: tails.slice(),
    parent: parent.slice()
  }
}

export function renderLis(g, frame) {
  const { values } = frame.view
  const n = values.length
  const labelW = 48
  const stride = Math.max(36, Math.min(44, Math.floor(380 / n)))
  const cellW = stride - 5
  const cellH = 28
  const xOf = idx => labelW + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2
  const lisSet = new Set(frame.lisIndices ?? [])

  // Reconstruction arcs above a[] on done frame
  const aY = 38
  if (frame.phase === 'done' && frame.lisIndices?.length > 1) {
    for (let k = 0; k + 1 < frame.lisIndices.length; k++) {
      const u = frame.lisIndices[k]
      const v = frame.lisIndices[k + 1]
      drawJumpArc(g, cxOf(u), aY - 2, cxOf(v), aY - 2, -22, { stroke: '#46c94c', width: 1.8 })
    }
  } else if (frame.phase === 'step' && frame.linkedParent >= 0) {
    drawJumpArc(g, cxOf(frame.linkedParent), aY - 2, cxOf(frame.i), aY - 2, -20, { stroke: '#46c94c', width: 1.6, dash: '3 2', text: 'parent', textCls: 'is-muted' })
  }

  // Row 1: input array a[]
  label(g, labelW - 8, aY + 18, 'a', 'is-right is-muted')
  for (let idx = 0; idx < n; idx++) {
    let cls = frame.i !== undefined && idx > frame.i ? 'is-dim' : ''
    if (frame.linkedParent === idx) cls = 'is-window'
    if (frame.i === idx) cls = 'is-active'
    if (frame.phase === 'done') cls = lisSet.has(idx) ? 'is-good' : 'is-dim'
    cell(g, xOf(idx), aY, cellW, cellH, values[idx], cls)
    label(g, cxOf(idx), aY + cellH + 12, idx, frame.i === idx || lisSet.has(idx) ? 'is-bright' : 'is-muted')
  }

  // Row 2: tails[]
  const tY = aY + cellH + 26
  label(g, labelW - 8, tY + 18, 'tails', 'is-right is-muted')
  const tCount = Math.max(frame.tails.length, 1)
  if (!frame.tails.length) {
    cell(g, xOf(0), tY, cellW * 2, cellH, 'empty', 'is-dim')
  } else {
    frame.tails.forEach((tv, k) => {
      let cls = 'is-alt'
      if (frame.phase === 'step' && frame.pos === k) cls = frame.action === 'extend' ? 'is-good' : 'is-active'
      if (frame.phase === 'done' && k === frame.tails.length - 1) cls = 'is-good'
      cell(g, xOf(k), tY, cellW, cellH, tv, cls)
      label(g, cxOf(k), tY + cellH + 12, 'L' + (k + 1) + '·i' + frame.tailIdx[k], frame.pos === k ? 'is-bright' : 'is-muted')
    })
  }
  void tCount

  // Row 3: parent[]
  const pY = tY + cellH + 26
  label(g, labelW - 8, pY + 16, 'parent', 'is-right is-muted')
  for (let idx = 0; idx < n; idx++) {
    const p = frame.parent[idx]
    const seen = frame.phase === 'done' || (frame.i !== undefined && idx <= frame.i)
    let cls = seen ? 'is-alt' : 'is-dim'
    if (frame.i === idx) cls = 'is-window'
    if (frame.phase === 'done' && lisSet.has(idx)) cls = 'is-good'
    cell(g, xOf(idx), pY, cellW, 24, !seen ? '·' : p < 0 ? '—' : p, cls)
  }

  const footY = pY + 38
  const foot = frame.phase === 'done'
    ? 'reconstructed LIS: [' + frame.lisValues.join(', ') + ']  (length ' + frame.lisValues.length + ')'
    : frame.phase === 'step'
      ? (frame.action === 'extend' ? 'extend tails[' + frame.pos + '] = ' + frame.x : 'replace tails[' + frame.pos + ']: ' + frame.prevVal + ' → ' + frame.x)
      : 'patience sorting: tails[] stays strictly increasing'
  label(g, labelW + (n * stride) / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width: Math.max(360, labelW + n * stride + 14), height: footY + 12 }
}

// ---- lesson: interval_and_range_dp (Stone Merging Interval DP) ----
export function parseIntervalDp(text) {
  const nums = splitNumbers(text)
  if (nums.length < 3 || nums.length > 6) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < 1 || v > 50)) return undefined
  return { piles: nums }
}

export function buildIntervalDp(preset) {
  const piles = preset.piles.slice()
  const n = piles.length
  const pref = new Array(n + 1).fill(0)
  for (let i = 0; i < n; i++) pref[i + 1] = pref[i] + piles[i]
  const rangeSum = (l, r) => pref[r + 1] - pref[l]

  const dp = Array.from({ length: n }, () => new Array(n).fill(null))
  const optK = Array.from({ length: n }, () => new Array(n).fill(-1))
  for (let i = 0; i < n; i++) dp[i][i] = 0
  const snap = () => dp.map(row => row.slice())
  const view = { piles, n }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    dp: snap(),
    vars: { phase: 'init', piles: n, base: 'dp[i][i] = 0' },
    explain: 'Base case: merging 1 pile costs 0 (main diagonal). Fill upper-triangular dp[l][r] diagonal-by-diagonal for len = 2..' + n + '.'
  })

  for (let len = 2; len <= n; len++) {
    for (let l = 0; l + len - 1 < n; l++) {
      const r = l + len - 1
      const mergeWeight = rangeSum(l, r)
      let best = Infinity
      let bestK = l
      for (let k = l; k < r; k++) {
        const leftCost = dp[l][k]
        const rightCost = dp[k + 1][r]
        const cand = leftCost + rightCost + mergeWeight
        const improved = cand < best
        if (improved) {
          best = cand
          bestK = k
          dp[l][r] = best
          optK[l][r] = bestK
        }
        frames.push({
          view,
          phase: 'split',
          len,
          l,
          r,
          k,
          leftCost,
          rightCost,
          mergeWeight,
          cand,
          best,
          bestK,
          improved,
          dp: snap(),
          vars: { len, interval: `[${l}..${r}]`, splitK: k, mergeSum: mergeWeight, cost: cand, best },
          explain: 'dp[' + l + '][' + r + '] split k=' + k + ': dp[' + l + '][' + k + '](' + leftCost + ') + dp[' + (k + 1) + '][' + r + '](' + rightCost + ') + sum(' + l + '..' + r + ')(' + mergeWeight + ') = ' + cand + (improved ? ' → new best!' : ' ≥ ' + best + ', keep best.')
        })
      }
    }
  }

  const formatTree = (l, r) => {
    if (l === r) return String(piles[l])
    const k = optK[l][r]
    return '(' + formatTree(l, k) + '+' + formatTree(k + 1, r) + ')'
  }
  const answer = dp[0][n - 1]
  const expr = formatTree(0, n - 1)

  frames.push({
    view,
    phase: 'done',
    l: 0,
    r: n - 1,
    bestK: optK[0][n - 1],
    answer,
    expr,
    dp: snap(),
    vars: { phase: 'done', answer, topSplit: optK[0][n - 1], mergeOrder: expr },
    explain: 'Minimum stone-merging cost dp[0][' + (n - 1) + '] = ' + answer + ' with optimal merge order ' + expr + '.'
  })

  return {
    frames: frames.list,
    summary: 'min merge cost = ' + answer,
    answer,
    dp: snap(),
    optK: optK.map(row => row.slice()),
    expr
  }
}

export function renderIntervalDp(g, frame) {
  const { piles, n } = frame.view
  const leftPad = 36
  const pileStride = 42
  const pileW = 36
  const pileY = 18

  // Top strip: stone piles with active interval [l, r] and split divider k | k+1
  label(g, leftPad - 8, pileY + 16, 'piles', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const inRange = frame.l !== undefined && i >= frame.l && i <= frame.r
    let cls = inRange ? 'is-window' : 'is-alt'
    if (frame.phase === 'split' && inRange) cls = i <= frame.k ? 'is-good' : 'is-window'
    if (frame.phase === 'done') cls = 'is-good'
    cell(g, leftPad + i * pileStride, pileY, pileW, 24, piles[i], cls)
    label(g, leftPad + i * pileStride + pileW / 2, pileY - 5, i, inRange ? 'is-bright' : 'is-muted')
  }
  if (frame.phase === 'split') {
    const splitX = leftPad + (frame.k + 1) * pileStride - 3
    g.append(svg('line', { x1: splitX, y1: pileY - 4, x2: splitX, y2: pileY + 28, stroke: '#46c94c', 'stroke-width': 2.2 }))
    label(g, leftPad + n * pileStride + 8, pileY + 16, 'sum=' + frame.mergeWeight, 'is-left is-bright')
  }

  // Upper-triangular dp[l][r] matrix
  const matX = leftPad
  const matY = pileY + 46
  const cellS = n >= 6 ? 34 : 38
  const boxS = cellS - 4

  for (let r = 0; r < n; r++) {
    label(g, matX + r * cellS + boxS / 2, matY - 6, 'r=' + r, frame.r === r ? 'is-bright' : 'is-muted')
  }
  for (let l = 0; l < n; l++) {
    label(g, matX - 8, matY + l * cellS + boxS / 2 + 4, 'l=' + l, 'is-right ' + (frame.l === l ? 'is-bright' : 'is-muted'))
    for (let r = 0; r < n; r++) {
      const x = matX + r * cellS
      const y = matY + l * cellS
      if (l > r) {
        g.append(svg('rect', { x, y, width: boxS, height: boxS, fill: '#171717', stroke: '#222226', 'stroke-width': 1 }))
        continue
      }
      const val = frame.dp[l][r]
      const isTarget = frame.l === l && frame.r === r
      const isLeftSub = frame.phase === 'split' && l === frame.l && r === frame.k
      const isRightSub = frame.phase === 'split' && l === frame.k + 1 && r === frame.r
      let cls = l === r ? 'is-dim' : val !== null ? 'is-alt' : 'is-dim'
      if (isLeftSub || isRightSub) cls = 'is-window'
      if (isTarget) cls = frame.phase === 'done' ? 'is-good' : frame.improved ? 'is-active' : 'is-bad'
      cell(g, x, y, boxS, boxS, val === null ? '·' : val, cls)
    }
  }

  // Right-side transition readout box
  const infoX = matX + n * cellS + 16
  const infoW = 152
  const infoY = matY + 4
  g.append(svg('rect', { x: infoX, y: infoY, width: infoW, height: 102, fill: '#202020', stroke: '#323238', 'stroke-width': 1 }))
  if (frame.phase === 'split') {
    label(g, infoX + 10, infoY + 18, 'LEN = ' + frame.len + '  ·  [' + frame.l + '..' + frame.r + ']', 'is-left is-bright')
    label(g, infoX + 10, infoY + 38, 'split k = ' + frame.k, 'is-left is-muted')
    label(g, infoX + 10, infoY + 56, 'left  dp[' + frame.l + '][' + frame.k + '] = ' + frame.leftCost, 'is-left is-good')
    label(g, infoX + 10, infoY + 72, 'right dp[' + (frame.k + 1) + '][' + frame.r + '] = ' + frame.rightCost, 'is-left is-good')
    label(g, infoX + 10, infoY + 90, '+ sum(' + frame.mergeWeight + ') = ' + frame.cand, 'is-left ' + (frame.improved ? 'is-bright' : 'is-bad'))
  } else if (frame.phase === 'done') {
    label(g, infoX + 10, infoY + 22, 'OPTIMAL MERGE', 'is-left is-bright')
    label(g, infoX + 10, infoY + 46, 'dp[0][' + (n - 1) + '] = ' + frame.answer, 'is-left is-good')
    label(g, infoX + 10, infoY + 68, 'top split k = ' + frame.bestK, 'is-left is-muted')
    label(g, infoX + 10, infoY + 88, frame.expr, 'is-left')
  } else {
    label(g, infoX + 10, infoY + 24, 'DIAGONAL ORDER', 'is-left is-bright')
    label(g, infoX + 10, infoY + 46, 'len = 1: cost 0', 'is-left is-muted')
    label(g, infoX + 10, infoY + 64, 'len = 2..' + n + ': try all k', 'is-left is-muted')
    label(g, infoX + 10, infoY + 82, 'goal: dp[0][' + (n - 1) + ']', 'is-left is-good')
  }

  return { width: Math.max(400, infoX + infoW + 12), height: Math.max(matY + n * cellS + 14, infoY + 118) }
}

// ---- lesson: heavy_light_decomposition (HLD Chains & Path Query) ----
export function parseHld(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length < 2 || parts.length > 3) return undefined
  const parent = splitNumbers(parts[0])
  const n = parent.length
  if (n < 3 || n > 9 || parent[0] !== -1) return undefined
  for (let i = 1; i < n; i++) {
    if (!Number.isInteger(parent[i]) || parent[i] < 0 || parent[i] >= n || parent[i] === i) return undefined
  }
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)
  const seen = new Set([0])
  const queue = [0]
  while (queue.length) {
    const u = queue.shift()
    for (const c of children[u]) {
      if (seen.has(c)) return undefined
      seen.add(c)
      queue.push(c)
    }
  }
  if (seen.size !== n) return undefined

  let values
  let qPart
  if (parts.length === 3) {
    values = splitNumbers(parts[1])
    if (values.length !== n || values.some(v => !Number.isInteger(v) || v < -50 || v > 99)) return undefined
    qPart = parts[2]
  } else {
    values = Array.from({ length: n }, (_, i) => i + 1)
    qPart = parts[1]
  }
  const q = splitNumbers(qPart)
  if (q.length !== 2 || q.some(v => !Number.isInteger(v) || v < 0 || v >= n)) return undefined
  return { parent, values, query: [q[0], q[1]] }
}

export function buildHld(preset) {
  const parent = preset.parent.slice()
  const n = parent.length
  const values = (preset.values ?? Array.from({ length: n }, (_, i) => i + 1)).slice()
  const [origU, origV] = preset.query
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)

  const depth = new Array(n).fill(0)
  const sz = new Array(n).fill(1)
  const heavy = new Array(n).fill(-1)

  const dfs1 = u => {
    let bestSize = 0
    for (const c of children[u]) {
      depth[c] = depth[u] + 1
      dfs1(c)
      sz[u] += sz[c]
      if (sz[c] > bestSize) {
        bestSize = sz[c]
        heavy[u] = c
      }
    }
  }
  dfs1(0)

  const head = new Array(n).fill(0)
  const pos = new Array(n).fill(0)
  const invPos = new Array(n).fill(0)
  const endPos = new Array(n).fill(0)
  let timer = 0

  const dfs2 = (u, h) => {
    head[u] = h
    pos[u] = timer
    invPos[timer] = u
    timer++
    if (heavy[u] !== -1) dfs2(heavy[u], h)
    for (const c of children[u]) {
      if (c !== heavy[u]) dfs2(c, c)
    }
    endPos[u] = timer - 1
  }
  dfs2(0, 0)

  // Tree coordinates (leaf-slot layout)
  const slot = new Array(n).fill(0)
  let leaves = 0
  const place = u => {
    if (!children[u].length) {
      slot[u] = leaves++
      return slot[u]
    }
    const mine = children[u].map(place)
    slot[u] = (mine[0] + mine.at(-1)) / 2
    return slot[u]
  }
  place(0)
  const maxDepth = Math.max(...depth)
  const xGap = leaves > 1 ? Math.max(54, Math.min(76, Math.floor(330 / (leaves - 1)))) : 0
  const padX = 46
  const topY = 26
  const yGap = 46
  const coords = slot.map((s, u) => [padX + s * xGap, topY + depth[u] * yGap])
  const treeW = Math.max(360, padX * 2 + Math.max(1, leaves - 1) * xGap + 24)
  const treeH = topY + maxDepth * yGap + 30

  const view = { n, parent, values, depth, sz, heavy, head, pos, invPos, endPos, coords, treeW, treeH, query: [origU, origV] }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'decompose',
    u: origU,
    v: origV,
    segments: [],
    totalSum: 0,
    vars: { phase: 'decompose', nodes: n, heavyEdges: heavy.filter(h => h !== -1).length, query: `(${origU}, ${origV})` },
    explain: 'Heavy-Light Decomposition picks each node’s largest-subtree child as heavy (thick green); light edges (dashed) start new chains.'
  })

  frames.push({
    view,
    phase: 'flatten',
    u: origU,
    v: origV,
    segments: [],
    totalSum: 0,
    vars: { phase: 'flatten', posOrder: invPos.slice(), heads: head.slice() },
    explain: 'Heavy-child-first DFS flattens the tree into pos[0..' + (n - 1) + ']: every heavy chain and every subtree becomes one contiguous slice.'
  })

  let u = origU
  let v = origV
  let totalSum = 0
  const segments = []
  const visitedNodes = []

  while (head[u] !== head[v]) {
    if (depth[head[u]] < depth[head[v]]) [u, v] = [v, u]
    const h = head[u]
    const segL = pos[h]
    const segR = pos[u]
    let segSum = 0
    const segNodes = []
    for (let p = segL; p <= segR; p++) {
      const node = invPos[p]
      segSum += values[node]
      segNodes.push(node)
      visitedNodes.push(node)
    }
    totalSum += segSum
    const seg = { l: segL, r: segR, head: h, from: u, sum: segSum, nodes: segNodes }
    segments.push(seg)
    const nextU = parent[h]

    frames.push({
      view,
      phase: 'climb',
      u,
      v,
      activeSeg: seg,
      jumpEdge: [h, nextU],
      segments: segments.slice(),
      visitedNodes: visitedNodes.slice(),
      totalSum,
      vars: { phase: 'climb', u, v, chainHead: h, flatSlice: `[${segL}..${segR}]`, segSum, totalSum },
      explain: 'Climb deeper chain head[' + u + '] = ' + h + ': query contiguous slice pos[' + segL + '..' + segR + '] (+' + segSum + ' → ' + totalSum + '), then jump light edge to parent[' + h + '] = ' + nextU + '.'
    })
    u = nextU
  }

  if (depth[u] > depth[v]) [u, v] = [v, u]
  const lca = u
  const segL = pos[u]
  const segR = pos[v]
  let segSum = 0
  const segNodes = []
  for (let p = segL; p <= segR; p++) {
    const node = invPos[p]
    segSum += values[node]
    segNodes.push(node)
    visitedNodes.push(node)
  }
  totalSum += segSum
  const finalSeg = { l: segL, r: segR, head: head[u], from: v, sum: segSum, nodes: segNodes }
  segments.push(finalSeg)

  frames.push({
    view,
    phase: 'same_chain',
    u,
    v,
    lca,
    activeSeg: finalSeg,
    segments: segments.slice(),
    visitedNodes: visitedNodes.slice(),
    totalSum,
    vars: { phase: 'same chain', u, v, lca, flatSlice: `[${segL}..${segR}]`, segSum, totalSum },
    explain: 'u = ' + u + ' and v = ' + v + ' share chain head ' + head[u] + ' (LCA = ' + lca + '): query final slice pos[' + segL + '..' + segR + '] (+' + segSum + ' → ' + totalSum + ').'
  })

  frames.push({
    view,
    phase: 'done',
    u: origU,
    v: origV,
    lca,
    segments: segments.slice(),
    visitedNodes: visitedNodes.slice(),
    totalSum,
    vars: { phase: 'done', path: `(${origU}, ${origV})`, lca, segments: segments.length, answer: totalSum },
    explain: 'Path sum(' + origU + ', ' + origV + ') = ' + totalSum + ' via ' + segments.length + ' contiguous segment(s) in pos[] (LCA = ' + lca + ').'
  })

  return {
    frames: frames.list,
    summary: 'path(' + origU + ', ' + origV + ') = ' + totalSum + ' (' + segments.length + ' segs)',
    pos: pos.slice(),
    invPos: invPos.slice(),
    endPos: endPos.slice(),
    head: head.slice(),
    heavy: heavy.slice(),
    sz: sz.slice(),
    depth: depth.slice(),
    lca,
    answer: totalSum,
    segments: segments.slice()
  }
}

export function renderHld(g, frame) {
  const { n, parent, values, heavy, head, invPos, coords, treeW, treeH } = frame.view
  const radius = 13
  const activeNodes = new Set(frame.activeSeg?.nodes ?? [])
  const visitedSet = new Set(frame.visitedNodes ?? [])

  // Tree edges: heavy solid thick green, light dashed muted
  for (let node = 1; node < n; node++) {
    const p = parent[node]
    const isHeavy = heavy[p] === node
    const isJump = frame.jumpEdge && frame.jumpEdge[0] === node && frame.jumpEdge[1] === p
    const onActive = activeNodes.has(node) && activeNodes.has(p)
    const attrs = {
      x1: coords[p][0],
      y1: coords[p][1],
      x2: coords[node][0],
      y2: coords[node][1],
      stroke: isJump ? '#f26b61' : onActive ? '#46c94c' : isHeavy ? '#157a1a' : '#52525b',
      'stroke-width': isJump ? 2.4 : onActive ? 3.5 : isHeavy ? 2.8 : 1.4
    }
    if (!isHeavy) attrs['stroke-dasharray'] = '4 3'
    g.append(svg('line', attrs))
  }

  // Tree nodes
  for (let node = 0; node < n; node++) {
    const [x, y] = coords[node]
    const isLca = frame.lca === node
    const isU = frame.u === node
    const isV = frame.v === node
    const isAct = activeNodes.has(node)
    const isVis = visitedSet.has(node)
    let cls = isLca || isAct ? ' is-active' : isVis ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (isV && !isAct && !isLca && frame.phase !== 'done') {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    } else if (isU && !isAct && !isLca && frame.phase !== 'done') {
      attrs.fill = '#1b3320'
      attrs.stroke = '#46c94c'
      attrs['stroke-width'] = 2
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 3.5, node, isAct || isLca || isU || isV ? 'is-bright' : '')
    const tag = isLca ? 'LCA·' + values[node] : 'v=' + values[node]
    label(g, x, y + radius + 11, tag, isLca || isAct ? 'is-good' : 'is-muted')
  }

  // Flattened pos[] array underneath
  const flatY = treeH + 18
  const labelW = 48
  const stride = Math.max(38, Math.min(48, Math.floor((treeW - labelW - 14) / n)))
  const cellW = stride - 5
  const cellH = 30
  const xOf = p => labelW + p * stride
  const cxOf = p => xOf(p) + cellW / 2

  label(g, labelW - 8, flatY + 18, 'pos[]', 'is-right is-muted')
  for (let p = 0; p < n; p++) {
    const node = invPos[p]
    // Chain separator between different chain heads
    if (p > 0 && head[invPos[p - 1]] !== head[node]) {
      const divX = xOf(p) - 3
      g.append(svg('line', { x1: divX, y1: flatY - 6, x2: divX, y2: flatY + cellH + 16, stroke: '#52525b', 'stroke-dasharray': '2 2', 'stroke-width': 1 }))
    }
    const inActive = frame.activeSeg && p >= frame.activeSeg.l && p <= frame.activeSeg.r
    const inPrev = (frame.segments ?? []).some(s => p >= s.l && p <= s.r)
    let cls = 'is-alt'
    if (inPrev) cls = 'is-good'
    if (inActive) cls = 'is-active'
    cell(g, xOf(p), flatY, cellW, cellH, node + ':' + values[node], cls)
    label(g, cxOf(p), flatY + cellH + 12, 'p' + p + '·h' + head[node], inActive ? 'is-bright' : 'is-muted')
  }

  if (frame.activeSeg) {
    const bx1 = xOf(frame.activeSeg.l) - 2
    const bx2 = xOf(frame.activeSeg.r) + cellW + 2
    g.append(svg('rect', { x: bx1, y: flatY - 2, width: bx2 - bx1, height: cellH + 4, class: 'viz-outline' }))
    label(g, (bx1 + bx2) / 2, flatY - 7, 'seg [' + frame.activeSeg.l + '..' + frame.activeSeg.r + '] = +' + frame.activeSeg.sum, 'is-bright')
  }

  const footY = flatY + cellH + 28
  const foot = frame.phase === 'done'
    ? 'path sum = ' + frame.totalSum + ' · ' + frame.segments.length + ' chain seg(s) · LCA = ' + frame.lca
    : 'heavy: solid green · light: dashed · sum = ' + (frame.totalSum ?? 0)
  const totalW = Math.max(430, treeW, labelW + n * stride + 14)
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')

  return { width: totalW, height: footY + 12 }
}

// ---- lesson: mo_algorithm_and_sqrt_decomp (Mo's Offline Block-Sorted Distinct Queries) ----
export function parseMo(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const values = splitNumbers(parts[0])
  if (values.length < 4 || values.length > 12) return undefined
  if (values.some(v => !Number.isInteger(v) || v < 0 || v > 99)) return undefined
  const n = values.length
  const qTokens = parts[1].split(/[,;]+/).map(s => s.trim()).filter(Boolean)
  if (qTokens.length < 2 || qTokens.length > 5) return undefined
  const queries = []
  for (const tok of qTokens) {
    const nums = splitNumbers(tok)
    if (nums.length !== 2 || nums.some(v => !Number.isInteger(v))) return undefined
    const [l, r] = nums
    if (l < 0 || r < l || r >= n) return undefined
    queries.push([l, r])
  }
  return { values, queries }
}

export function buildMo(preset) {
  const values = preset.values.slice()
  const n = values.length
  const B = Math.max(1, Math.floor(Math.sqrt(n)))
  const rawQueries = preset.queries.map(([l, r], id) => ({ id, l, r, block: Math.floor(l / B) }))
  const sortedQueries = rawQueries.slice().sort((a, b) =>
    a.block - b.block || (a.block % 2 === 0 ? a.r - b.r : b.r - a.r) || a.id - b.id
  )
  const uniqueVals = [...new Set(values)].sort((a, b) => a - b)
  const freq = Object.fromEntries(uniqueVals.map(v => [v, 0]))
  const answers = new Array(rawQueries.length).fill(null)
  const view = { values, n, B, uniqueVals, rawQueries, sortedQueries }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    curL: 0,
    curR: -1,
    activeQuery: -1,
    freq: { ...freq },
    distinct: 0,
    answers: answers.slice(),
    moves: 0,
    vars: { phase: 'init', n, blockSize: B, order: sortedQueries.map(q => 'Q' + q.id) },
    explain: 'Split array into blocks of size B = ⌊√' + n + '⌋ = ' + B + ' and sort queries by (l // B, serpentine r): ' + sortedQueries.map(q => 'Q' + q.id + '[' + q.l + '..' + q.r + ']').join(', ') + '.'
  })

  let curL = 0
  let curR = -1
  let distinct = 0
  let moves = 0

  const stepMove = (qi, op, idx) => {
    const val = values[idx]
    moves++
    let delta = 0
    if (op === 'add') {
      if (freq[val] === 0) {
        distinct++
        delta = 1
      }
      freq[val]++
    } else {
      freq[val]--
      if (freq[val] === 0) {
        distinct--
        delta = -1
      }
    }
    const q = sortedQueries[qi]
    frames.push({
      view,
      phase: 'move',
      op,
      changedIdx: idx,
      changedVal: val,
      deltaDistinct: delta,
      curL,
      curR,
      activeQuery: qi,
      freq: { ...freq },
      distinct,
      answers: answers.slice(),
      moves,
      vars: { query: `Q${q.id}[${q.l}..${q.r}]`, curL, curR, op: `${op} a[${idx}]=${val}`, distinct, moves },
      explain: (op === 'add' ? 'Expand to include a[' + idx + '] = ' + val : 'Shrink by removing a[' + idx + '] = ' + val) + ': freq[' + val + '] = ' + freq[val] + (delta === 1 ? ' (new distinct → ' + distinct + ').' : delta === -1 ? ' (last copy gone → ' + distinct + ').' : ' (distinct stays ' + distinct + ').')
    })
  }

  sortedQueries.forEach((q, qi) => {
    while (curL > q.l) {
      curL--
      stepMove(qi, 'add', curL)
    }
    while (curR < q.r) {
      curR++
      stepMove(qi, 'add', curR)
    }
    while (curL < q.l) {
      const idx = curL
      curL++
      stepMove(qi, 'remove', idx)
    }
    while (curR > q.r) {
      const idx = curR
      curR--
      stepMove(qi, 'remove', idx)
    }
    answers[q.id] = distinct
    frames.push({
      view,
      phase: 'answer',
      curL,
      curR,
      activeQuery: qi,
      freq: { ...freq },
      distinct,
      answers: answers.slice(),
      moves,
      vars: { phase: 'answer', query: `Q${q.id}[${q.l}..${q.r}]`, distinct, moves },
      explain: 'Window [' + curL + '..' + curR + '] matches Q' + q.id + ' [' + q.l + '..' + q.r + ']: record answer = ' + distinct + ' distinct value(s).'
    })
  })

  frames.push({
    view,
    phase: 'done',
    curL,
    curR,
    activeQuery: -1,
    freq: { ...freq },
    distinct,
    answers: answers.slice(),
    moves,
    vars: { phase: 'done', answers: answers.slice(), totalMoves: moves, blockSize: B },
    explain: 'All ' + rawQueries.length + ' offline queries answered in ' + moves + ' pointer moves: answers = [' + answers.join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: 'answers [' + answers.join(', ') + '] (' + moves + ' moves)',
    blockSize: B,
    order: sortedQueries.map(q => q.id),
    answers: answers.slice(),
    moves
  }
}

export function renderMo(g, frame) {
  const { values, n, B, uniqueVals, sortedQueries } = frame.view
  const labelW = 42
  const stride = Math.max(32, Math.min(40, Math.floor(380 / n)))
  const cellW = stride - 5
  const cellH = 26
  const arrY = 26
  const xOf = idx => labelW + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2

  // Block headers and vertical block separators
  for (let b = 0; b * B < n; b++) {
    const start = b * B
    const end = Math.min(n - 1, start + B - 1)
    if (b > 0) {
      const dx = xOf(start) - 3
      g.append(svg('line', { x1: dx, y1: arrY - 12, x2: dx, y2: arrY + cellH + 18, stroke: '#52525b', 'stroke-dasharray': '3 2', 'stroke-width': 1.2 }))
    }
    label(g, (xOf(start) + xOf(end) + cellW) / 2, arrY - 8, 'B' + b, 'is-muted')
  }

  label(g, labelW - 8, arrY + 17, 'a', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const inWin = frame.curR >= frame.curL && i >= frame.curL && i <= frame.curR
    let cls = inWin ? (frame.phase === 'answer' ? 'is-good' : 'is-window') : 'is-dim'
    if (frame.phase === 'move' && frame.changedIdx === i) cls = frame.op === 'add' ? 'is-active' : 'is-bad'
    cell(g, xOf(i), arrY, cellW, cellH, values[i], cls)
    label(g, cxOf(i), arrY + cellH + 12, i, inWin ? '' : 'is-muted')
  }

  if (frame.curR >= frame.curL) {
    const bx1 = xOf(frame.curL) - 2
    const bx2 = xOf(frame.curR) + cellW + 2
    g.append(svg('rect', { x: bx1, y: arrY - 2, width: bx2 - bx1, height: cellH + 4, class: 'viz-outline' }))
    if (frame.curL === frame.curR) {
      label(g, cxOf(frame.curL), arrY + cellH + 24, 'L=R', 'is-bright')
    } else {
      label(g, cxOf(frame.curL), arrY + cellH + 24, 'curL', 'is-bright')
      label(g, cxOf(frame.curR), arrY + cellH + 24, 'curR', 'is-bright')
    }
  }

  // Row 2: Live freq[] counts + distinct counter
  const fY = arrY + cellH + 38
  label(g, labelW - 8, fY + 16, 'freq', 'is-right is-muted')
  const fStride = Math.max(40, Math.min(52, Math.floor(290 / Math.max(1, uniqueVals.length))))
  uniqueVals.forEach((val, idx) => {
    const c = frame.freq[val] ?? 0
    const isHit = frame.phase === 'move' && frame.changedVal === val
    let cls = c > 0 ? 'is-window' : 'is-dim'
    if (isHit) cls = frame.op === 'add' ? 'is-active' : 'is-bad'
    cell(g, labelW + idx * fStride, fY, fStride - 5, 24, val + ':' + c, cls)
  })
  const distX = labelW + uniqueVals.length * fStride + 8
  cell(g, distX, fY, 74, 24, 'dist = ' + frame.distinct, frame.phase === 'answer' ? 'is-good' : 'is-alt')

  // Row 3: Block-sorted offline queries
  const qY = fY + 38
  label(g, labelW - 8, qY + 15, 'order', 'is-right is-muted')
  const qW = Math.max(66, Math.min(84, Math.floor(360 / sortedQueries.length)))
  sortedQueries.forEach((q, qi) => {
    const ans = frame.answers[q.id]
    const isAct = frame.activeQuery === qi
    let cls = ans !== null ? 'is-good' : 'is-alt'
    if (isAct) cls = frame.phase === 'answer' ? 'is-good' : 'is-active'
    const txt = 'Q' + q.id + '[' + q.l + '..' + q.r + ']' + (ans !== null ? '=' + ans : '')
    cell(g, labelW + qi * (qW + 5), qY, qW, 24, txt, cls)
    label(g, labelW + qi * (qW + 5) + qW / 2, qY + 35, 'B' + q.block + (q.block % 2 ? '↓' : '↑'), isAct ? 'is-bright' : 'is-muted')
  })

  const totalW = Math.max(400, labelW + n * stride + 14, distX + 82, labelW + sortedQueries.length * (qW + 5) + 12)
  return { width: totalW, height: qY + 46 }
}

// ---- lesson: dsu_disjoint_set_union (Union by Size + Path Compression) ----
export function parseDsuLesson(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 8) return undefined
  const tokens = trimmed.slice(colon + 1).split(/[,;]+/).map(s => s.trim()).filter(Boolean)
  if (!tokens.length || tokens.length > 12) return undefined
  const ops = []
  for (const tok of tokens) {
    const parts = tok.split(/\s+/).filter(Boolean)
    const kind = (parts[0] ?? '').toUpperCase()
    if (kind === 'U' && parts.length === 3) {
      const a = Number(parts[1])
      const b = Number(parts[2])
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a >= n || b < 0 || b >= n || a === b) return undefined
      ops.push(['U', a, b])
    } else if (kind === 'F' && parts.length === 2) {
      const x = Number(parts[1])
      if (!Number.isInteger(x) || x < 0 || x >= n) return undefined
      ops.push(['F', x])
    } else {
      return undefined
    }
  }
  return { n, ops }
}

export function buildDsuLesson(preset) {
  const n = preset.n
  const ops = preset.ops.map(op => op.slice())
  const parent = Array.from({ length: n }, (_, i) => i)
  const sz = new Array(n).fill(1)
  let components = n
  let compressions = 0
  const view = { n, ops }
  const frames = new Frames()

  const tracePath = x => {
    const path = [x]
    let cur = x
    while (parent[cur] !== cur) {
      cur = parent[cur]
      path.push(cur)
    }
    return path
  }

  frames.push({
    view,
    phase: 'init',
    parent: parent.slice(),
    sz: sz.slice(),
    components,
    vars: { phase: 'init', n, components },
    explain: 'Initialize ' + n + ' singleton sets: parent[i] = i and sz[i] = 1 for every node.'
  })

  ops.forEach((op, stepIdx) => {
    if (op[0] === 'U') {
      const [, a, b] = op
      const findAndCompress = node => {
        const path = tracePath(node)
        const root = path.at(-1)
        if (path.length > 2) {
          const oldEdges = []
          const flatEdges = []
          for (let i = 0; i < path.length - 2; i++) {
            const u = path[i]
            oldEdges.push([u, parent[u]])
            parent[u] = root
            flatEdges.push([u, root])
            compressions++
          }
          frames.push({
            view,
            phase: 'compress',
            stepIdx,
            op,
            parent: parent.slice(),
            sz: sz.slice(),
            components,
            path: path.slice(),
            oldEdges,
            flatEdges,
            activeNode: node,
            vars: { op: `U(${a},${b})`, find: node, root, compressed: flatEdges.length, components },
            explain: 'find(' + node + ') walks [' + path.join(' → ') + '] and flattens ' + flatEdges.length + ' pointer(s) directly to root ' + root + '.'
          })
        }
        return root
      }
      const ra = findAndCompress(a)
      const rb = findAndCompress(b)

      if (ra === rb) {
        frames.push({
          view,
          phase: 'same',
          stepIdx,
          op,
          parent: parent.slice(),
          sz: sz.slice(),
          components,
          highlightNodes: [a, b, ra],
          vars: { op: `U(${a},${b})`, rootA: ra, rootB: rb, action: 'skip (same set)', components },
          explain: 'union(' + a + ', ' + b + '): both already share root ' + ra + ', so skip merge.'
        })
      } else {
        const big = sz[ra] >= sz[rb] ? ra : rb
        const small = big === ra ? rb : ra
        const szBigBefore = sz[big]
        const szSmall = sz[small]
        parent[small] = big
        sz[big] += szSmall
        components--
        frames.push({
          view,
          phase: 'union',
          stepIdx,
          op,
          parent: parent.slice(),
          sz: sz.slice(),
          components,
          unionEdge: [small, big],
          highlightNodes: [small, big],
          vars: { op: `U(${a},${b})`, smallRoot: small, bigRoot: big, newSize: sz[big], components },
          explain: 'union(' + a + ', ' + b + '): attach smaller root ' + small + ' (sz=' + szSmall + ') under larger root ' + big + ' (sz=' + szBigBefore + ') → sz[' + big + '] = ' + sz[big] + '.'
        })
      }
    } else {
      const [, x] = op
      const path = tracePath(x)
      const root = path.at(-1)
      frames.push({
        view,
        phase: 'find',
        stepIdx,
        op,
        parent: parent.slice(),
        sz: sz.slice(),
        components,
        path: path.slice(),
        activeNode: x,
        vars: { op: `F(${x})`, path: path.join('→'), root, depth: path.length - 1 },
        explain: 'find(' + x + '): climb parent pointers [' + path.join(' → ') + '] to reach root ' + root + '.'
      })
      if (path.length > 2) {
        const oldEdges = []
        const flatEdges = []
        for (let i = 0; i < path.length - 2; i++) {
          const u = path[i]
          oldEdges.push([u, parent[u]])
          parent[u] = root
          flatEdges.push([u, root])
          compressions++
        }
        frames.push({
          view,
          phase: 'compress',
          stepIdx,
          op,
          parent: parent.slice(),
          sz: sz.slice(),
          components,
          path: path.slice(),
          oldEdges,
          flatEdges,
          activeNode: x,
          vars: { op: `F(${x})`, root, flattened: flatEdges.length, components },
          explain: 'Path compression rewires ' + flatEdges.map(([u]) => u).join(', ') + ' straight to root ' + root + ' for O(α(n)) amortized queries.'
        })
      }
    }
  })

  frames.push({
    view,
    phase: 'done',
    parent: parent.slice(),
    sz: sz.slice(),
    components,
    vars: { phase: 'done', components, compressions },
    explain: 'Finished ' + ops.length + ' operations: ' + components + ' component(s) remaining with ' + compressions + ' compressed pointer(s).'
  })

  return {
    frames: frames.list,
    summary: components + ' component(s), ' + compressions + ' compressed',
    parent: parent.slice(),
    sz: sz.slice(),
    components,
    compressions
  }
}

export function renderDsuLesson(g, frame) {
  const { n } = frame.view
  const parent = frame.parent
  const sz = frame.sz
  const children = Array.from({ length: n }, () => [])
  const roots = []
  for (let i = 0; i < n; i++) {
    if (parent[i] === i) roots.push(i)
    else children[parent[i]].push(i)
  }

  const slot = new Array(n).fill(0)
  const depth = new Array(n).fill(0)
  let cursor = 0
  const place = (u, d) => {
    depth[u] = d
    if (!children[u].length) {
      slot[u] = cursor++
      return slot[u]
    }
    const cs = children[u].map(c => place(c, d + 1))
    slot[u] = (cs[0] + cs.at(-1)) / 2
    return slot[u]
  }
  roots.forEach((r, ri) => {
    if (ri > 0) cursor += 0.45
    place(r, 0)
  })

  const maxDepth = Math.max(0, ...depth)
  const maxSlot = Math.max(1, cursor - 1)
  const padX = 36
  const totalW = Math.max(430, Math.round(padX * 2 + maxSlot * 52))
  const usableW = totalW - padX * 2
  const xStep = maxSlot > 0 ? usableW / maxSlot : 0
  const yTop = 36
  const yGap = 44
  const pos = Array.from({ length: n }, (_, i) => [
    maxSlot > 0 ? padX + slot[i] * xStep : totalW / 2,
    yTop + depth[i] * yGap
  ])
  const radius = 14

  // Pre-compression old edges as subtle dashed lines
  for (const [u, oldP] of frame.oldEdges ?? []) {
    g.append(svg('line', {
      x1: pos[u][0].toFixed(1),
      y1: pos[u][1].toFixed(1),
      x2: pos[oldP][0].toFixed(1),
      y2: pos[oldP][1].toFixed(1),
      stroke: '#f26b61',
      'stroke-dasharray': '3 3',
      'stroke-width': 1.3,
      opacity: '0.6'
    }))
  }

  const flatSet = new Set((frame.flatEdges ?? []).map(([u, r]) => u + '->' + r))
  const pathEdgeSet = new Set()
  if (frame.phase === 'find' && frame.path) {
    for (let i = 0; i + 1 < frame.path.length; i++) pathEdgeSet.add(frame.path[i] + '->' + frame.path[i + 1])
  }

  // Current parent arrows (child -> parent)
  for (let u = 0; u < n; u++) {
    const p = parent[u]
    if (p === u) continue
    const key = u + '->' + p
    const isUnion = frame.unionEdge && frame.unionEdge[0] === u && frame.unionEdge[1] === p
    const isFlat = flatSet.has(key)
    const isPath = pathEdgeSet.has(key)
    const stroke = isUnion || isFlat ? '#46c94c' : isPath ? '#a1a1aa' : '#71717a'
    drawDirectedEdge(g, pos[u][0], pos[u][1], pos[p][0], pos[p][1], radius, {
      active: isUnion || isFlat,
      stroke
    })
  }

  const hiSet = new Set(frame.highlightNodes ?? [])
  const pathSet = new Set(frame.path ?? [])
  for (let u = 0; u < n; u++) {
    const [x, y] = pos[u]
    const isRoot = parent[u] === u
    const isAct = frame.activeNode === u || hiSet.has(u)
    const onPath = pathSet.has(u)
    let cls = isAct ? ' is-active' : onPath || (frame.phase === 'done' && isRoot) ? ' is-good' : ''
    const attrs = { cx: x.toFixed(1), cy: y.toFixed(1), r: radius, class: 'viz-node' + cls }
    if (frame.phase === 'same' && hiSet.has(u)) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, u, isAct || onPath ? 'is-bright' : '')
    if (isRoot) {
      label(g, x, y - 19, 'sz=' + sz[u], isAct ? 'is-good' : 'is-muted')
    }
  }

  // Compact parent[] array strip underneath
  const stripY = yTop + maxDepth * yGap + 34
  const labelW = 48
  const stride = Math.min(44, Math.floor((totalW - labelW - 18) / n))
  const cellW = stride - 5
  const startX = Math.max(labelW, Math.round((totalW - n * stride) / 2))
  label(g, startX - 8, stripY + 16, 'p[]', 'is-right is-muted')
  for (let i = 0; i < n; i++) {
    const isChanged = (frame.unionEdge && frame.unionEdge[0] === i) || (frame.flatEdges ?? []).some(([u]) => u === i)
    cell(g, startX + i * stride, stripY, cellW, 24, parent[i], isChanged ? 'is-active' : parent[i] === i ? 'is-window' : 'is-alt')
    label(g, startX + i * stride + cellW / 2, stripY + 35, i, 'is-muted')
  }

  const footY = stripY + 50
  const foot = frame.phase === 'compress'
    ? 'path compression flattened ' + frame.flatEdges.length + ' pointer(s) directly to root'
    : frame.phase === 'union'
      ? 'union by size: smaller root attached under larger root · comps = ' + frame.components
      : 'components = ' + frame.components + ' · arrows point child → parent'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' || frame.phase === 'compress' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: shortest_path_dijkstra (Dijkstra + Min-Heap + Stale Skip) ----
export function parseDijkstraLesson(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 7) return undefined
  const tokens = trimmed.slice(colon + 1).trim().split(/[\s,;]+/).filter(Boolean)
  if (!tokens.length || tokens.length > 16) return undefined
  const seen = new Set()
  const edges = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)->(\d+)\/(\d+)$/)
    if (!m) return undefined
    const u = Number(m[1])
    const v = Number(m[2])
    const w = Number(m[3])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v || w < 0 || w > 99) return undefined
    const key = u + '->' + v
    if (seen.has(key)) continue
    seen.add(key)
    edges.push([u, v, w])
  }
  if (!edges.length) return undefined
  return { n, source: 0, edges }
}

function layoutDijkstraGraph(n, source, edges) {
  const adj = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) adj[u].push(v)
  const layer = new Array(n).fill(-1)
  layer[source] = 0
  const q = [source]
  while (q.length) {
    const u = q.shift()
    for (const v of adj[u]) {
      if (layer[v] === -1) {
        layer[v] = layer[u] + 1
        q.push(v)
      }
    }
  }
  const maxReach = Math.max(1, ...layer)
  for (let i = 0; i < n; i++) if (layer[i] === -1) layer[i] = maxReach + 1
  const groups = new Map()
  for (let i = 0; i < n; i++) {
    if (!groups.has(layer[i])) groups.set(layer[i], [])
    groups.get(layer[i]).push(i)
  }
  const cols = [...groups.keys()].sort((a, b) => a - b)
  const maxRows = Math.max(...cols.map(c => groups.get(c).length))
  const leftW = 300
  const colGap = cols.length > 1 ? Math.min(86, Math.floor((leftW - 64) / (cols.length - 1))) : 0
  const rowGap = 62
  const graphH = Math.max(160, (maxRows - 1) * rowGap + 78)
  const pos = new Array(n)
  cols.forEach((col, ci) => {
    const items = groups.get(col)
    const span = (items.length - 1) * rowGap
    const startY = (graphH - span) / 2
    items.forEach((node, ri) => {
      pos[node] = [32 + ci * colGap, startY + ri * rowGap]
    })
  })
  return { pos, leftW, graphH }
}

export function buildDijkstraLesson(preset) {
  const n = preset.n
  const source = preset.source ?? 0
  const edges = preset.edges.map(([u, v, w]) => [u, v, w])
  const adj = Array.from({ length: n }, () => [])
  edges.forEach(([u, v, w], idx) => adj[u].push({ v, w, idx }))
  const { pos, leftW, graphH } = layoutDijkstraGraph(n, source, edges)
  const view = { n, source, edges, pos, leftW, graphH }
  const frames = new Frames()

  const dist = new Array(n).fill(Infinity)
  const parent = new Array(n).fill(-1)
  const settled = new Set()
  const heap = [[0, source]]
  let staleSkipped = 0
  dist[source] = 0

  const snapDist = () => dist.map(d => (d === Infinity ? INF : d))
  const snapHeap = () => heap.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([d, u]) => [d, u])

  frames.push({
    view,
    phase: 'init',
    dist: snapDist(),
    settled: [],
    heap: snapHeap(),
    vars: { source, heapSize: 1, staleSkipped: 0 },
    explain: 'Start Dijkstra from source ' + source + ': dist[' + source + '] = 0, push (0, ' + source + ') into the min-heap.'
  })

  while (heap.length) {
    heap.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const [d, u] = heap.shift()
    if (d > dist[u]) {
      staleSkipped++
      frames.push({
        view,
        phase: 'stale',
        at: u,
        popped: [d, u],
        dist: snapDist(),
        settled: [...settled],
        heap: snapHeap(),
        vars: { popped: `(${d},${u})`, [`dist[${u}]`]: dist[u], action: 'skip stale', staleSkipped },
        explain: 'Pop (' + d + ', ' + u + '): stale entry since ' + d + ' > dist[' + u + '] = ' + dist[u] + ' — discard immediately.'
      })
      continue
    }
    settled.add(u)
    frames.push({
      view,
      phase: 'pop',
      at: u,
      popped: [d, u],
      dist: snapDist(),
      settled: [...settled],
      heap: snapHeap(),
      vars: { popped: `(${d},${u})`, settled: settled.size, heapSize: heap.length },
      explain: 'Pop min (' + d + ', ' + u + '): d == dist[' + u + '], so dist[' + u + '] = ' + d + ' is now final.'
    })

    for (const { v, w, idx } of adj[u]) {
      const nd = d + w
      if (nd < dist[v]) {
        const old = dist[v] === Infinity ? INF : dist[v]
        dist[v] = nd
        parent[v] = u
        heap.push([nd, v])
        frames.push({
          view,
          phase: 'relax',
          at: u,
          target: v,
          edgeIdx: idx,
          dist: snapDist(),
          settled: [...settled],
          heap: snapHeap(),
          vars: { edge: `${u}→${v}(w=${w})`, oldDist: old, newDist: nd, pushed: `(${nd},${v})` },
          explain: 'Relax ' + u + ' → ' + v + ' (w=' + w + '): ' + d + ' + ' + w + ' = ' + nd + ' < ' + old + '. Update dist[' + v + '] and push (' + nd + ', ' + v + ').'
        })
      }
    }
  }

  frames.push({
    view,
    phase: 'done',
    dist: snapDist(),
    settled: [...settled],
    heap: [],
    vars: { phase: 'done', settled: settled.size, staleSkipped },
    explain: 'Priority queue empty: shortest distances from ' + source + ' finalized (' + staleSkipped + ' stale heap entry skipped).'
  })

  return {
    frames: frames.list,
    summary: 'settled ' + settled.size + '/' + n + ' (' + staleSkipped + ' stale skipped)',
    dist: dist.slice(),
    parent: parent.slice(),
    staleSkipped
  }
}

export function renderDijkstraLesson(g, frame) {
  const { n, source, edges, pos, leftW, graphH } = frame.view
  const edgeSet = new Set(edges.map(([u, v]) => u + '->' + v))
  const radius = 14

  edges.forEach(([u, v, w], idx) => {
    const isAct = frame.edgeIdx === idx
    const hasOpp = edgeSet.has(v + '->' + u)
    const offset = hasOpp ? 5 : 0
    drawDirectedEdge(g, pos[u][0], pos[u][1], pos[v][0], pos[v][1], radius, {
      active: isAct,
      offset,
      stroke: isAct ? '#46c94c' : '#52525b'
    })
    const dx = pos[v][0] - pos[u][0]
    const dy = pos[v][1] - pos[u][1]
    const dist = Math.hypot(dx, dy) || 1
    const nx = -dy / dist
    const ny = dx / dist
    const isVert = Math.abs(dx) < 12
    const shift = isVert ? 16 : hasOpp ? 11 : (Math.abs(dy) < 10 ? -9 : 9)
    const lx = (pos[u][0] + pos[v][0]) / 2 + nx * shift
    const ly = (pos[u][1] + pos[v][1]) / 2 + ny * shift + (isVert ? 4 : 0)
    label(g, lx, ly, w, isAct ? 'is-bright' : 'is-muted')
  })

  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isAt = frame.at === i
    const isTarget = frame.target === i
    const isSettled = frame.settled?.includes(i)
    const isStale = frame.phase === 'stale' && isAt
    let cls = isAt && !isStale ? ' is-active' : isTarget ? ' is-active' : isSettled ? ' is-good' : ''
    const attrs = { cx: x, cy: y, r: radius, class: 'viz-node' + cls }
    if (isStale) {
      attrs.fill = '#331a17'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, i === source ? 'S' : i, isAt || isTarget || isSettled ? 'is-bright' : '')
    const dStr = 'd=' + (frame.dist?.[i] ?? INF)
    label(g, x, y + 24, dStr, isTarget ? 'is-bright' : isSettled ? 'is-good' : 'is-muted')
  }

  // Right panel: Min-Heap tray
  const trayX = leftW + 14
  const trayW = 132
  const totalW = trayX + trayW + 14
  g.append(svg('line', { x1: leftW + 4, y1: 12, x2: leftW + 4, y2: graphH + 6, stroke: '#2f2f2f', 'stroke-width': 1 }))
  label(g, trayX + trayW / 2, 18, 'Min-Heap (d, u)', 'is-bright')

  let rowY = 28
  if (frame.popped) {
    const [pd, pu] = frame.popped
    const isStale = frame.phase === 'stale'
    const popText = isStale ? `(${pd}, ${pu}) STALE` : `pop (${pd}, ${pu})`
    cell(g, trayX, rowY, trayW, 22, popText, isStale ? 'is-bad' : 'is-good')
    rowY += 28
  }

  const heap = frame.heap ?? []
  const maxShow = frame.popped ? 5 : 6
  if (!heap.length) {
    cell(g, trayX, rowY, trayW, 22, 'empty', 'is-dim')
  } else {
    heap.slice(0, maxShow).forEach(([hd, hu], hi) => {
      const isStaleItem = frame.dist?.[hu] !== INF && hd > Number(frame.dist?.[hu])
      const txt = `(${hd}, ${hu})` + (isStaleItem ? ' · old' : '')
      cell(g, trayX, rowY + hi * 24, trayW, 20, txt, hi === 0 ? 'is-window' : isStaleItem ? 'is-dim' : 'is-alt')
    })
    if (heap.length > maxShow) {
      label(g, trayX + trayW / 2, rowY + maxShow * 24 + 10, '+' + (heap.length - maxShow) + ' more', 'is-muted')
    }
  }

  const footY = Math.max(graphH + 22, rowY + Math.min(heap.length, maxShow) * 24 + 22)
  const foot = frame.phase === 'stale'
    ? 'skipped stale (' + frame.popped[0] + ', ' + frame.popped[1] + '): d > dist[' + frame.popped[1] + ']'
    : frame.phase === 'done'
      ? 'all reachable vertices settled · stale entries skipped: ' + (frame.vars?.staleSkipped ?? 0)
      : 'green = settled · lazy heap skips entries with d > dist[u]'
  label(g, totalW / 2, footY, foot, frame.phase === 'stale' ? 'is-bad' : frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: minimum_spanning_tree (Kruskal's MST) ----
export function parseKruskal(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 7) return undefined
  const tokens = trimmed.slice(colon + 1).trim().split(/[\s,;]+/).filter(Boolean)
  if (tokens.length < n - 1 || tokens.length > 12) return undefined
  const seen = new Set()
  const edges = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)--?(\d+)\/(\d+)$/)
    if (!m) return undefined
    const a = Number(m[1])
    const b = Number(m[2])
    const w = Number(m[3])
    if (a < 0 || a >= n || b < 0 || b >= n || a === b || w < 1 || w > 99) return undefined
    const u = Math.min(a, b)
    const v = Math.max(a, b)
    const key = u + '-' + v
    if (seen.has(key)) continue
    seen.add(key)
    edges.push([u, v, w])
  }
  if (edges.length < n - 1) return undefined
  return { n, edges }
}

export function buildKruskal(preset) {
  const n = preset.n
  const sorted = preset.edges
    .map(([a, b, w]) => [Math.min(a, b), Math.max(a, b), w])
    .sort((x, y) => x[2] - y[2] || x[0] - y[0] || x[1] - y[1])
  const view = { n, edges: sorted }
  const frames = new Frames()

  const parent = Array.from({ length: n }, (_, i) => i)
  const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  const compRoots = () => Array.from({ length: n }, (_, i) => find(i))

  const accepted = []
  const rejected = []
  let totalWeight = 0
  let components = n

  frames.push({
    view,
    phase: 'init',
    edgeIdx: -1,
    accepted: [],
    rejected: [],
    roots: compRoots(),
    totalWeight: 0,
    components,
    vars: { phase: 'sort', edges: sorted.length, mstWeight: 0, components },
    explain: 'Sort all ' + sorted.length + ' edges by ascending weight, then greedily add each edge that joins two DSU components.'
  })

  for (let i = 0; i < sorted.length; i++) {
    if (accepted.length === n - 1) break
    const [u, v, w] = sorted[i]
    const ru = find(u)
    const rv = find(v)
    if (ru !== rv) {
      parent[rv] = ru
      accepted.push(i)
      totalWeight += w
      components--
      frames.push({
        view,
        phase: 'accept',
        edgeIdx: i,
        accepted: accepted.slice(),
        rejected: rejected.slice(),
        roots: compRoots(),
        totalWeight,
        components,
        vars: { edge: `${u}-${v} (w=${w})`, decision: 'accept', mstEdges: accepted.length, mstWeight: totalWeight },
        explain: 'Edge ' + u + '–' + v + ' (w=' + w + '): roots ' + ru + ' ≠ ' + rv + ' — accept into MST (weight = ' + totalWeight + ').'
      })
    } else {
      rejected.push(i)
      frames.push({
        view,
        phase: 'reject',
        edgeIdx: i,
        accepted: accepted.slice(),
        rejected: rejected.slice(),
        roots: compRoots(),
        totalWeight,
        components,
        vars: { edge: `${u}-${v} (w=${w})`, decision: 'reject (cycle)', root: ru, mstWeight: totalWeight },
        explain: 'Edge ' + u + '–' + v + ' (w=' + w + '): both in component ' + ru + ' — adding it forms a cycle, so reject.'
      })
    }
  }

  frames.push({
    view,
    phase: 'done',
    edgeIdx: -1,
    accepted: accepted.slice(),
    rejected: rejected.slice(),
    roots: compRoots(),
    totalWeight,
    components,
    vars: { phase: 'done', mstEdges: accepted.length, mstWeight: totalWeight, rejected: rejected.length },
    explain: 'Kruskal complete: ' + accepted.length + ' MST edge(s) with minimum total weight ' + totalWeight + ' (' + rejected.length + ' cycle edge(s) rejected).'
  })

  return {
    frames: frames.list,
    summary: 'MST weight = ' + totalWeight + ' (' + accepted.length + ' edges)',
    mstEdges: accepted.map(i => sorted[i]),
    rejectedEdges: rejected.map(i => sorted[i]),
    totalWeight,
    components
  }
}

export function renderKruskal(g, frame) {
  const { n, edges } = frame.view
  const accSet = new Set(frame.accepted ?? [])
  const rejSet = new Set(frame.rejected ?? [])

  // Top sorted edge tape
  const padX = 16
  const cellW = 46
  const stride = 50
  const tapeW = padX * 2 + edges.length * stride - 4
  const totalW = Math.max(450, tapeW)
  const tapeStart = Math.round((totalW - (edges.length * stride - 4)) / 2)
  label(g, totalW / 2, 14, 'Sorted Edges (u-v : w)', 'is-muted')
  edges.forEach(([u, v, w], idx) => {
    let cls = 'is-alt'
    if (accSet.has(idx)) cls = 'is-good'
    else if (rejSet.has(idx)) cls = 'is-bad'
    if (frame.edgeIdx === idx) cls = frame.phase === 'reject' ? 'is-bad' : 'is-active'
    cell(g, tapeStart + idx * stride, 22, cellW, 24, `${u}-${v}:${w}`, cls)
  })

  // Graph positioned on wide ellipse below tape
  const cx = totalW / 2
  const cy = 132
  const rx = Math.min(155, totalW / 2 - 58)
  const ry = 54
  const pos = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI * 0.75 + (2 * Math.PI * i) / n
    return [cx + rx * Math.cos(ang), cy + ry * Math.sin(ang)]
  })
  const radius = 14

  edges.forEach(([u, v, w], idx) => {
    const isCur = frame.edgeIdx === idx
    const isAcc = accSet.has(idx)
    const isRej = rejSet.has(idx)
    const [x1, y1] = pos[u]
    const [x2, y2] = pos[v]
    const attrs = {
      x1: x1.toFixed(1),
      y1: y1.toFixed(1),
      x2: x2.toFixed(1),
      y2: y2.toFixed(1),
      stroke: isCur && frame.phase === 'reject' ? '#f26b61' : isCur || isAcc ? '#46c94c' : isRej ? '#f26b61' : '#3f3f46',
      'stroke-width': isCur ? 3.2 : isAcc ? 2.6 : 1.3
    }
    if (isRej || (isCur && frame.phase === 'reject')) {
      attrs['stroke-dasharray'] = '4 3'
      if (!isCur) attrs.opacity = '0.45'
    }
    g.append(svg('line', attrs))

    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy) || 1
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    // Push edge weight slightly outward from ellipse center
    const ox = mx - cx
    const oy = my - cy
    const olen = Math.hypot(ox, oy) || 1
    const lx = mx + (ox / olen) * 10
    const ly = my + (oy / olen) * 10
    const wCls = isCur ? (frame.phase === 'reject' ? 'is-bad' : 'is-bright') : isAcc ? 'is-good' : 'is-muted'
    if (len > 1) label(g, lx, ly + 3, w, wCls)
  })

  // Nodes colored by DSU component root
  const roots = frame.roots ?? Array.from({ length: n }, (_, i) => i)
  const rootColorIdx = new Map()
  let nextCol = 0
  for (let i = 0; i < n; i++) {
    if (!rootColorIdx.has(roots[i])) rootColorIdx.set(roots[i], nextCol++)
  }
  const curEdge = frame.edgeIdx >= 0 ? edges[frame.edgeIdx] : null
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isEnd = curEdge && (curEdge[0] === i || curEdge[1] === i)
    const pal = SCC_COLORS[rootColorIdx.get(roots[i]) % SCC_COLORS.length]
    const attrs = {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: radius,
      fill: isEnd ? (frame.phase === 'reject' ? '#331a17' : '#157a1a') : pal.fill,
      stroke: isEnd ? (frame.phase === 'reject' ? '#f26b61' : '#46c94c') : pal.stroke,
      'stroke-width': isEnd ? 2.4 : 1.6
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 4, i, 'is-bright')
  }

  const footY = cy + ry + 34
  const foot = 'MST weight = ' + frame.totalWeight + ' · accepted ' + frame.accepted.length + '/' + (n - 1) + ' · rejected ' + frame.rejected.length
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: bridges_and_articulation_points (Tarjan DFS tin[] / low[]) ----
export function parseTarjan(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return undefined
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 8) return undefined
  const tokens = trimmed.slice(colon + 1).trim().split(/[\s,;]+/).filter(Boolean)
  if (!tokens.length || tokens.length > 16) return undefined
  const seen = new Set()
  const edges = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)--?(\d+)$/)
    if (!m) return undefined
    const a = Number(m[1])
    const b = Number(m[2])
    if (a < 0 || a >= n || b < 0 || b >= n || a === b) return undefined
    const u = Math.min(a, b)
    const v = Math.max(a, b)
    const key = u + '-' + v
    if (seen.has(key)) continue
    seen.add(key)
    edges.push([u, v])
  }
  if (!edges.length) return undefined
  return { n, edges }
}

export function buildTarjan(preset) {
  const n = preset.n
  const edges = preset.edges.map(([a, b]) => [Math.min(a, b), Math.max(a, b)])
  const adj = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    adj[v].push(u)
  }
  adj.forEach(list => list.sort((a, b) => a - b))

  const view = { n, edges }
  const frames = new Frames()
  const tin = new Array(n).fill(-1)
  const low = new Array(n).fill(-1)
  const treeEdges = []
  const backEdges = []
  const bridges = []
  const articulations = new Set()
  let timer = 0

  const edgeKey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b)

  frames.push({
    view,
    phase: 'init',
    tin: tin.slice(),
    low: low.slice(),
    treeEdges: [],
    backEdges: [],
    bridges: [],
    articulations: [],
    vars: { phase: 'init', n, bridges: 0, articulations: 0 },
    explain: 'Run Tarjan DFS tracking discovery time tin[u] and lowest reachable ancestor low[u] via at most one back-edge.'
  })

  const dfs = (u, p) => {
    tin[u] = low[u] = timer++
    let children = 0
    frames.push({
      view,
      phase: 'visit',
      active: u,
      activeEdge: p >= 0 ? [p, u] : null,
      tin: tin.slice(),
      low: low.slice(),
      treeEdges: treeEdges.slice(),
      backEdges: backEdges.slice(),
      bridges: bridges.slice(),
      articulations: [...articulations].sort((a, b) => a - b),
      vars: { node: u, [`tin[${u}]`]: tin[u], [`low[${u}]`]: low[u], parent: p },
      explain: 'Discover node ' + u + ': set tin[' + u + '] = low[' + u + '] = ' + tin[u] + '.'
    })

    for (const v of adj[u]) {
      if (v === p) continue
      if (tin[v] !== -1) {
        if (tin[v] < tin[u]) {
          const oldLow = low[u]
          low[u] = Math.min(low[u], tin[v])
          backEdges.push([u, v])
          frames.push({
            view,
            phase: 'back',
            active: u,
            activeBack: [u, v],
            tin: tin.slice(),
            low: low.slice(),
            treeEdges: treeEdges.slice(),
            backEdges: backEdges.slice(),
            bridges: bridges.slice(),
            articulations: [...articulations].sort((a, b) => a - b),
            vars: { backEdge: `${u}→${v}`, [`tin[${v}]`]: tin[v], [`low[${u}]`]: `${oldLow}→${low[u]}` },
            explain: 'Back-edge ' + u + ' → ' + v + ' (tin[' + v + ']=' + tin[v] + '): update low[' + u + '] = min(' + oldLow + ', ' + tin[v] + ') = ' + low[u] + '.'
          })
        }
      } else {
        children++
        treeEdges.push([u, v])
        dfs(v, u)
        low[u] = Math.min(low[u], low[v])
        const isBridge = low[v] > tin[u]
        const isAp = p !== -1 && low[v] >= tin[u]
        if (isBridge) bridges.push([Math.min(u, v), Math.max(u, v)])
        if (isAp) articulations.add(u)
        const reason = isBridge && isAp
          ? 'low[' + v + ']=' + low[v] + ' > tin[' + u + ']=' + tin[u] + ' → bridge (' + u + '–' + v + ') & AP ' + u + '!'
          : isBridge
            ? 'low[' + v + ']=' + low[v] + ' > tin[' + u + ']=' + tin[u] + ' → bridge (' + u + '–' + v + ')!'
            : isAp
              ? 'low[' + v + ']=' + low[v] + ' ≥ tin[' + u + ']=' + tin[u] + ' → articulation point ' + u + '!'
              : 'low[' + v + ']=' + low[v] + ' < tin[' + u + ']=' + tin[u] + ' (escapes above ' + u + ', safe).'
        frames.push({
          view,
          phase: isBridge || isAp ? 'flag' : 'retreat',
          active: u,
          child: v,
          activeEdge: [u, v],
          tin: tin.slice(),
          low: low.slice(),
          treeEdges: treeEdges.slice(),
          backEdges: backEdges.slice(),
          bridges: bridges.slice(),
          articulations: [...articulations].sort((a, b) => a - b),
          vars: { return: `${v}→${u}`, [`tin[${u}]`]: tin[u], [`low[${v}]`]: low[v], [`low[${u}]`]: low[u] },
          explain: 'Return from ' + v + ' to ' + u + ': ' + reason
        })
      }
    }

    if (p === -1 && children >= 2) {
      articulations.add(u)
      frames.push({
        view,
        phase: 'flag',
        active: u,
        tin: tin.slice(),
        low: low.slice(),
        treeEdges: treeEdges.slice(),
        backEdges: backEdges.slice(),
        bridges: bridges.slice(),
        articulations: [...articulations].sort((a, b) => a - b),
        vars: { root: u, dfsChildren: children, articulation: u },
        explain: 'Root ' + u + ' has ' + children + ' ≥ 2 independent DFS children → root ' + u + ' is an articulation point!'
      })
    }
  }

  for (let i = 0; i < n; i++) {
    if (tin[i] === -1) dfs(i, -1)
  }

  const sortedBridges = bridges.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const sortedAps = [...articulations].sort((a, b) => a - b)
  void edgeKey

  frames.push({
    view,
    phase: 'done',
    tin: tin.slice(),
    low: low.slice(),
    treeEdges: treeEdges.slice(),
    backEdges: backEdges.slice(),
    bridges: sortedBridges,
    articulations: sortedAps,
    vars: { phase: 'done', bridges: sortedBridges.length, articulations: sortedAps },
    explain: 'Tarjan DFS complete: ' + sortedBridges.length + ' bridge(s) and ' + sortedAps.length + ' articulation point(s) [' + (sortedAps.join(', ') || 'none') + '].'
  })

  return {
    frames: frames.list,
    summary: sortedBridges.length + ' bridge(s), ' + sortedAps.length + ' AP(s)',
    tin: tin.slice(),
    low: low.slice(),
    bridges: sortedBridges,
    articulations: sortedAps
  }
}

export function renderTarjan(g, frame) {
  const { n, edges } = frame.view
  const totalW = 500
  const cx = totalW / 2
  const cy = 116
  const rx = 142
  const ry = 58
  const pos = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI * 0.75 + (2 * Math.PI * i) / n
    return [cx + rx * Math.cos(ang), cy + ry * Math.sin(ang)]
  })
  const radius = 14
  const eKey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b)
  const treeSet = new Set((frame.treeEdges ?? []).map(([a, b]) => eKey(a, b)))
  const backSet = new Set((frame.backEdges ?? []).map(([a, b]) => eKey(a, b)))
  const bridgeSet = new Set((frame.bridges ?? []).map(([a, b]) => eKey(a, b)))
  const apSet = new Set(frame.articulations ?? [])
  const actEdgeKey = frame.activeEdge ? eKey(frame.activeEdge[0], frame.activeEdge[1]) : ''

  // Base unvisited & DFS tree edges
  for (const [u, v] of edges) {
    const k = eKey(u, v)
    if (backSet.has(k)) continue
    const isBridge = bridgeSet.has(k)
    const isTree = treeSet.has(k)
    const isAct = k === actEdgeKey
    g.append(svg('line', {
      x1: pos[u][0].toFixed(1),
      y1: pos[u][1].toFixed(1),
      x2: pos[v][0].toFixed(1),
      y2: pos[v][1].toFixed(1),
      stroke: isBridge ? '#f26b61' : isAct ? '#46c94c' : isTree ? '#a1a1aa' : '#3f3f46',
      'stroke-width': isBridge ? 3.2 : isAct ? 2.6 : isTree ? 2 : 1.2
    }))
    if (isBridge) {
      const mx = (pos[u][0] + pos[v][0]) / 2
      const my = (pos[u][1] + pos[v][1]) / 2
      label(g, mx, my - 7, 'bridge', 'is-bad')
    }
  }

  // Curved dashed back-edges curving inward toward (cx, cy)
  for (const [u, v] of frame.backEdges ?? []) {
    const isAct = frame.activeBack && frame.activeBack[0] === u && frame.activeBack[1] === v
    const [x1, y1] = pos[u]
    const [x2, y2] = pos[v]
    const edx = x2 - x1
    const edy = y2 - y1
    const edist = Math.hypot(edx, edy) || 1
    const nx = -edy / edist
    const ny = edx / edist
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    const mag = 26
    const dPos = Math.hypot(mx + nx * mag - cx, my + ny * mag - cy)
    const dNeg = Math.hypot(mx - nx * mag - cx, my - ny * mag - cy)
    const bulge = dPos <= dNeg ? mag : -mag
    drawJumpArc(g, x1, y1, x2, y2, bulge, {
      stroke: isAct ? '#46c94c' : '#71717a',
      width: isAct ? 2.2 : 1.4,
      dash: '4 3',
      trimStart: radius + 1,
      trimEnd: radius + 2,
      text: isAct ? 'back' : '',
      textCls: 'is-good'
    })
  }

  // Nodes + outward-anchored tin/low chips
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isAct = frame.active === i
    const isAp = apSet.has(i)
    const visited = frame.tin[i] !== -1
    if (isAp) {
      g.append(svg('rect', {
        x: (x - radius - 4).toFixed(1),
        y: (y - radius - 4).toFixed(1),
        width: (radius + 4) * 2,
        height: (radius + 4) * 2,
        fill: 'none',
        stroke: '#f26b61',
        'stroke-width': 1.8
      }))
    }
    const cls = isAct ? ' is-active' : visited ? ' is-good' : ''
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: radius, class: 'viz-node' + cls }))
    label(g, x, y + 4, i, isAct || visited ? 'is-bright' : '')

    // Outward-anchored chip so AP labels never overlap the red AP border box
    const dx = x - cx
    const dy = y - cy
    const len = Math.hypot(dx, dy) || 1
    const chip = visited ? `${frame.tin[i]}/${frame.low[i]}` + (isAp ? ' AP' : '') : '·/·'
    const baseCls = isAp ? 'is-bad' : isAct ? 'is-bright' : visited ? 'is-good' : 'is-muted'
    let tx
    let ty
    let anchor = 'middle'
    let alignCls = ''
    if (dx > 20) {
      tx = x + 22
      ty = y + (dy / len) * 14 + 3
      anchor = 'start'
      alignCls = ' is-left'
    } else if (dx < -20) {
      tx = x - 22
      ty = y + (dy / len) * 14 + 3
      anchor = 'end'
      alignCls = ' is-right'
    } else {
      tx = x
      ty = y + (dy >= 0 ? 31 : -24)
    }
    g.append(svg('text', {
      x: tx.toFixed(1),
      y: ty.toFixed(1),
      class: 'viz-label ' + baseCls + alignCls,
      'text-anchor': anchor
    }, chip))
  }

  const footY = 230
  const foot = 'chip = tin/low · red edge = bridge (low[v] > tin[u]) · red box = AP'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: kmp_prefix_function (pi[] & Border Fallback Arcs) ----
export function parseKmpLesson(text) {
  const cleaned = String(text ?? '').toLowerCase().replace(/[^a-z]/g, '')
  if (cleaned.length < 3 || cleaned.length > 12) return undefined
  return { text: cleaned }
}

export function buildKmpLesson(preset) {
  const s = preset.text
  const n = s.length
  const pi = new Array(n).fill(0)
  const fallbacks = []
  const view = { text: s, n }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    pi: pi.slice(),
    filled: 1,
    i: 0,
    j: 0,
    vars: { phase: 'init', n, 'pi[0]': 0 },
    explain: 'Start KMP prefix function on "' + s + '": pi[0] = 0 because a 1-char prefix has no proper border.'
  })

  for (let i = 1; i < n; i++) {
    let j = pi[i - 1]
    while (j > 0 && s[i] !== s[j]) {
      const nextJ = pi[j - 1]
      fallbacks.push({ i, from: j, to: nextJ })
      frames.push({
        view,
        phase: 'fallback',
        pi: pi.slice(),
        filled: i,
        i,
        j,
        nextJ,
        fallbackArc: [j, nextJ],
        vars: { i, j, cmp: `'${s[i]}'≠'${s[j]}'`, fallback: `j=${j}→pi[${j - 1}]=${nextJ}` },
        explain: 'Mismatch at i=' + i + ' ("' + s[i] + '") vs j=' + j + ' ("' + s[j] + '"): fall back along border j = pi[' + (j - 1) + '] = ' + nextJ + '.'
      })
      j = nextJ
    }
    if (s[i] === s[j]) {
      j++
      pi[i] = j
      frames.push({
        view,
        phase: 'match',
        pi: pi.slice(),
        filled: i + 1,
        i,
        j,
        borderLen: j,
        vars: { i, match: `'${s[i]}'=='${s[j - 1]}'`, [`pi[${i}]`]: j, border: s.slice(0, j) },
        explain: 'Match s[' + i + '] = s[' + (j - 1) + '] = "' + s[i] + '": extend border to pi[' + i + '] = ' + j + ' ("' + s.slice(0, j) + '").'
      })
    } else {
      pi[i] = 0
      frames.push({
        view,
        phase: 'zero',
        pi: pi.slice(),
        filled: i + 1,
        i,
        j: 0,
        borderLen: 0,
        vars: { i, cmp: `'${s[i]}'≠'${s[0]}'`, [`pi[${i}]`]: 0 },
        explain: 's[' + i + '] = "' + s[i] + '" ≠ s[0] = "' + s[0] + '" with j = 0: no non-empty border, so pi[' + i + '] = 0.'
      })
    }
  }

  frames.push({
    view,
    phase: 'done',
    pi: pi.slice(),
    filled: n,
    i: n - 1,
    j: pi[n - 1],
    borderLen: pi[n - 1],
    vars: { phase: 'done', pi: pi.slice(), fallbacks: fallbacks.length },
    explain: 'Prefix function complete: pi = [' + pi.join(', ') + '] using ' + fallbacks.length + ' border fallback jump(s) in O(n) total time.'
  })

  return {
    frames: frames.list,
    summary: 'pi = [' + pi.join(', ') + ']',
    text: s,
    pi: pi.slice(),
    fallbacks: fallbacks.slice()
  }
}

export function renderKmpLesson(g, frame) {
  const { text, n } = frame.view
  const labelW = 46
  const stride = Math.max(32, Math.min(44, Math.floor(380 / n)))
  const cellW = stride - 5
  const cellH = 28
  const charY = 66
  const xOf = idx => labelW + idx * stride
  const cxOf = idx => xOf(idx) + cellW / 2

  // Fallback jump arc above s[i]: from > to so dx < 0 => ny = -1 => positive bulge curves UPWARD
  if (frame.fallbackArc) {
    const [from, to] = frame.fallbackArc
    const span = Math.abs(from - to)
    const bulge = Math.min(36, 16 + span * 6)
    drawJumpArc(g, cxOf(from), charY - 2, cxOf(to), charY - 2, bulge, {
      stroke: '#f26b61',
      width: 2.2,
      text: `j=${from}→${to}`,
      textCls: 'is-bad'
    })
  }

  // Row 1: string s[i]
  label(g, labelW - 8, charY + 18, 's[i]', 'is-right is-muted')
  const bLen = frame.borderLen ?? 0
  for (let idx = 0; idx < n; idx++) {
    let cls = idx < frame.filled ? '' : 'is-dim'
    if (bLen > 0 && idx < bLen) cls = 'is-window'
    if (bLen > 0 && idx >= frame.i - bLen + 1 && idx <= frame.i) cls = 'is-good'
    if (frame.phase === 'fallback' && (idx === frame.i || idx === frame.j)) cls = 'is-bad'
    else if (frame.phase === 'zero' && (idx === frame.i || idx === 0)) cls = 'is-bad'
    else if (frame.phase === 'match' && (idx === frame.i || idx === frame.j - 1)) cls = 'is-active'
    cell(g, xOf(idx), charY, cellW, cellH, text[idx], cls)
    label(g, cxOf(idx), charY + cellH + 12, idx, idx === frame.i ? 'is-bright' : 'is-muted')
  }

  // Row 2: pi[i]
  const piY = charY + cellH + 24
  label(g, labelW - 8, piY + 17, 'pi[i]', 'is-right is-muted')
  for (let idx = 0; idx < n; idx++) {
    const known = idx < frame.filled
    let cls = known ? 'is-alt' : 'is-dim'
    if (frame.phase === 'fallback' && idx === frame.j - 1) cls = 'is-bad'
    else if (frame.phase === 'match' && idx === frame.i) cls = 'is-active'
    else if (frame.phase === 'done' && idx === n - 1) cls = 'is-good'
    cell(g, xOf(idx), piY, cellW, 26, known ? frame.pi[idx] : '·', cls)
  }

  const totalW = Math.max(430, labelW + n * stride + 16)
  const footY = piY + 42
  const foot = frame.phase === 'fallback'
    ? 'mismatch: jump j = pi[' + (frame.j - 1) + '] = ' + frame.nextJ + ' (reuse longest shorter border)'
    : bLen > 0
      ? 'matching prefix [0..' + (bLen - 1) + '] = suffix [' + (frame.i - bLen + 1) + '..' + frame.i + '] = "' + text.slice(0, bLen) + '"'
      : 'pi[i] = longest proper prefix-suffix border of s[0..i]'
  label(g, totalW / 2, footY, foot, frame.phase === 'fallback' ? 'is-bad' : frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: centroid_decomposition (Recursive Centroid Tree) ----
export function parseCentroid(text) {
  const nums = splitNumbers(text)
  if (nums.length < 4 || nums.length > 10) return undefined
  if (nums.some(v => !Number.isInteger(v))) return undefined
  if (nums[0] !== -1) return undefined
  const n = nums.length
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) {
    if (nums[i] < 0 || nums[i] >= n || nums[i] === i) return undefined
    children[nums[i]].push(i)
  }
  const seen = new Set([0])
  const q = [0]
  while (q.length) {
    const u = q.shift()
    for (const c of children[u]) {
      if (seen.has(c)) return undefined
      seen.add(c)
      q.push(c)
    }
  }
  if (seen.size !== n) return undefined
  return { parent: nums }
}

export function buildCentroid(preset) {
  const parent = preset.parent.slice()
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  const adj = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) {
    children[parent[i]].push(i)
    adj[parent[i]].push(i)
    adj[i].push(parent[i])
  }

  // Deterministic slot layout for original tree on left pane
  const depth = new Array(n).fill(0)
  const slot = new Array(n).fill(0)
  let leaves = 0
  const place = (u, d) => {
    depth[u] = d
    if (!children[u].length) {
      slot[u] = leaves++
      return slot[u]
    }
    const cs = children[u].map(c => place(c, d + 1))
    slot[u] = (cs[0] + cs.at(-1)) / 2
    return slot[u]
  }
  place(0, 0)
  const maxDepth = Math.max(1, ...depth)
  const leftW = Math.max(240, leaves > 1 ? (leaves - 1) * 32 + 56 : 240)
  const xGap = leaves > 1 ? Math.min(46, Math.floor((leftW - 56) / (leaves - 1))) : 0
  const yGap = Math.max(38, Math.min(42, Math.floor(156 / maxDepth)))
  const startX = leaves > 1 ? Math.round((leftW - (leaves - 1) * xGap) / 2) : leftW / 2
  const pos = Array.from({ length: n }, (_, i) => [startX + slot[i] * xGap, 32 + depth[i] * yGap])
  const treeH = 32 + maxDepth * yGap + 34
  const view = { n, parent, pos, leftW, treeH, leaves, rightW: 206, totalW: leftW + 14 + 206 + 12 }

  const frames = new Frames()
  const removed = new Array(n).fill(false)
  const cdParent = new Array(n).fill(-1)
  const cdDepth = new Array(n).fill(-1)
  const order = []
  const checks = []

  frames.push({
    view,
    phase: 'init',
    removed: removed.slice(),
    cdParent: cdParent.slice(),
    cdDepth: cdDepth.slice(),
    activeComp: Array.from({ length: n }, (_, i) => i),
    sub: new Array(n).fill(null),
    vars: { phase: 'init', n, maxDepthBound: Math.ceil(Math.log2(n)) },
    explain: 'Centroid decomposition recursively picks a node whose removal leaves every subcomponent ≤ ⌊size/2⌋, building an O(log n)-depth hierarchy.'
  })

  const decompose = (entry, pCent, cDepth) => {
    const sub = new Array(n).fill(0)
    const compNodes = []
    const calcSub = (u, p) => {
      sub[u] = 1
      compNodes.push(u)
      for (const v of adj[u]) {
        if (v === p || removed[v]) continue
        calcSub(v, u)
        sub[u] += sub[v]
      }
    }
    calcSub(entry, -1)
    const compSize = sub[entry]

    const subView = new Array(n).fill(null)
    for (const u of compNodes) subView[u] = sub[u]

    if (compSize > 1) {
      frames.push({
        view,
        phase: 'sizes',
        removed: removed.slice(),
        cdParent: cdParent.slice(),
        cdDepth: cdDepth.slice(),
        activeComp: compNodes.slice(),
        sub: subView,
        compSize,
        vars: { phase: 'subtree sizes', compSize, halfLimit: Math.floor(compSize / 2), level: cDepth },
        explain: 'Subcomponent of size ' + compSize + ' (level L' + cDepth + '): compute subtree sizes to locate centroid with maxSub ≤ ' + Math.floor(compSize / 2) + '.'
      })
    }

    // Walk toward heavy child until all parts <= compSize / 2
    let cent = entry
    let prev = -1
    let moved = true
    while (moved) {
      moved = false
      for (const v of adj[cent]) {
        if (v === prev || removed[v]) continue
        if (sub[v] > compSize / 2) {
          prev = cent
          cent = v
          moved = true
          break
        }
      }
    }

    // Compute actual maxSub after removing cent
    let maxSub = compSize - sub[cent]
    for (const v of adj[cent]) {
      if (v === prev || removed[v]) continue
      if (sub[v] > maxSub) maxSub = sub[v]
    }

    removed[cent] = true
    cdParent[cent] = pCent
    cdDepth[cent] = cDepth
    order.push(cent)
    checks.push({ centroid: cent, compSize, maxSub })

    frames.push({
      view,
      phase: 'centroid',
      centroid: cent,
      removed: removed.slice(),
      cdParent: cdParent.slice(),
      cdDepth: cdDepth.slice(),
      activeComp: compNodes.slice(),
      sub: subView,
      compSize,
      maxSub,
      vars: { centroid: cent, level: 'L' + cDepth, compSize, maxSub, bound: `≤${Math.floor(compSize / 2)}` },
      explain: 'Pick centroid ' + cent + ' (maxSub = ' + maxSub + ' ≤ ' + Math.floor(compSize / 2) + '): remove node ' + cent + ' and attach under ' + (pCent < 0 ? 'root' : 'centroid ' + pCent) + '.'
    })

    for (const v of adj[cent]) {
      if (!removed[v]) decompose(v, cent, cDepth + 1)
    }
  }

  decompose(0, -1, 0)
  const maxCdDepth = Math.max(...cdDepth)
  const cdCounts = new Map()
  for (const d of cdDepth) cdCounts.set(d, (cdCounts.get(d) ?? 0) + 1)
  const maxCdRow = Math.max(1, ...cdCounts.values())
  view.rightW = Math.max(206, maxCdRow * 30 + 32)
  view.totalW = leftW + 14 + view.rightW + 12

  frames.push({
    view,
    phase: 'done',
    removed: removed.slice(),
    cdParent: cdParent.slice(),
    cdDepth: cdDepth.slice(),
    activeComp: [],
    sub: new Array(n).fill(null),
    maxCdDepth,
    vars: { phase: 'done', nodes: n, cdHeight: maxCdDepth + 1, bound: '≤' + Math.ceil(Math.log2(n) + 1) },
    explain: 'Centroid tree complete with ' + (maxCdDepth + 1) + ' level(s) (depth ' + maxCdDepth + ' ≤ ⌈log₂(' + n + ')⌉): every tree path passes through an LCA in the centroid tree.'
  })

  return {
    frames: frames.list,
    summary: 'centroid depth ' + maxCdDepth + ' (' + (maxCdDepth + 1) + ' levels)',
    cdParent: cdParent.slice(),
    cdDepth: cdDepth.slice(),
    maxDepth: maxCdDepth,
    order: order.slice(),
    checks: checks.slice()
  }
}

export function renderCentroid(g, frame) {
  const { n, parent, pos, leftW, treeH } = frame.view
  const leaves = frame.view.leaves ?? 3
  const activeSet = new Set(frame.activeComp ?? [])
  const radius = 12
  const totalW = frame.view.totalW ?? 472

  label(g, leftW / 2, 14, 'Original Tree', 'is-muted')
  // Original tree edges
  for (let i = 1; i < n; i++) {
    const p = parent[i]
    const cutNow = frame.centroid === i || frame.centroid === p
    const removedEdge = frame.removed[i] || frame.removed[p]
    const inComp = activeSet.has(i) && activeSet.has(p) && !removedEdge
    const attrs = {
      x1: pos[p][0].toFixed(1),
      y1: pos[p][1].toFixed(1),
      x2: pos[i][0].toFixed(1),
      y2: pos[i][1].toFixed(1),
      stroke: cutNow ? '#f26b61' : inComp ? '#a1a1aa' : '#3f3f46',
      'stroke-width': cutNow ? 2 : inComp ? 1.8 : 1.1
    }
    if (cutNow || removedEdge) attrs['stroke-dasharray'] = '3 3'
    if (removedEdge && !cutNow) attrs.opacity = '0.45'
    g.append(svg('line', attrs))
  }

  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isCent = frame.centroid === i
    const isRem = frame.removed[i]
    const inComp = activeSet.has(i)
    const cls = isCent ? ' is-active' : isRem ? ' is-dim' : inComp ? ' is-good' : ''
    const attrs = { cx: x.toFixed(1), cy: y.toFixed(1), r: radius, class: 'viz-node' + cls }
    if (isRem && !isCent) {
      attrs.fill = '#1b1b1e'
      attrs.stroke = '#52525b'
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 3.5, i, isCent ? 'is-bright' : isRem ? 'is-muted' : 'is-bright')
    const subTag = isCent ? 'C·L' + frame.cdDepth[i] : isRem ? 'L' + frame.cdDepth[i] : frame.sub?.[i] != null ? 's=' + frame.sub[i] : ''
    if (subTag) {
      if (leaves <= 2) {
        g.append(svg('text', {
          x: (x + 16).toFixed(1),
          y: (y + 3.5).toFixed(1),
          class: 'viz-label ' + (isCent ? 'is-good' : 'is-muted') + ' is-left',
          'text-anchor': 'start'
        }, subTag))
      } else {
        label(g, x, y + 22, subTag, isCent ? 'is-good' : 'is-muted')
      }
    }
  }

  // Right pane: Centroid Hierarchy Tree
  const rightX = leftW + 14
  const rightW = frame.view.rightW ?? (totalW - rightX - 12)
  const placedNodes = []
  for (let i = 0; i < n; i++) if (frame.cdDepth[i] >= 0) placedNodes.push(i)
  const byLevel = new Map()
  for (const u of placedNodes) {
    const d = frame.cdDepth[u]
    if (!byLevel.has(d)) byLevel.set(d, [])
    byLevel.get(d).push(u)
  }
  const levels = [...byLevel.keys()].sort((a, b) => a - b)
  const cdPos = new Map()
  const cdRowGap = 40
  const contentH = Math.max(treeH, 36 + Math.max(1, levels.length) * cdRowGap + 12)
  g.append(svg('line', { x1: leftW + 4, y1: 10, x2: leftW + 4, y2: Math.max(contentH, 192), stroke: '#2f2f2f', 'stroke-width': 1 }))
  label(g, rightX + rightW / 2, 14, 'Centroid Tree (O(log N))', 'is-bright')
  levels.forEach(d => {
    const list = byLevel.get(d)
    const y = 36 + d * cdRowGap
    label(g, rightX + 8, y + 3, 'L' + d, 'is-muted')
    const spanW = rightW - 28
    list.forEach((u, idx) => {
      const x = rightX + 24 + ((idx + 0.5) / list.length) * spanW
      cdPos.set(u, [x, y])
    })
  })

  for (const u of placedNodes) {
    const p = frame.cdParent[u]
    if (p >= 0 && cdPos.has(p) && cdPos.has(u)) {
      const [x1, y1] = cdPos.get(p)
      const [x2, y2] = cdPos.get(u)
      const isNew = frame.centroid === u
      g.append(svg('line', {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: isNew ? '#46c94c' : '#52525b',
        'stroke-width': isNew ? 2.2 : 1.4
      }))
    }
  }

  for (const u of placedNodes) {
    const [x, y] = cdPos.get(u)
    const isNew = frame.centroid === u
    g.append(svg('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 11,
      class: 'viz-node' + (isNew ? ' is-active' : ' is-good')
    }))
    label(g, x, y + 3.5, u, 'is-bright')
  }

  const footY = contentH + 12
  const foot = frame.phase === 'centroid'
    ? 'centroid ' + frame.centroid + ': maxSub = ' + frame.maxSub + ' ≤ ' + Math.floor(frame.compSize / 2) + ' (compSize = ' + frame.compSize + ')'
    : frame.phase === 'done'
      ? 'centroid tree depth = ' + frame.maxCdDepth + ' · every removal halves component size'
      : 'dashed red edges = split at centroid · right = centroid hierarchy'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' || frame.phase === 'centroid' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: persistent_segment_tree (Path Copying DAG) ----
export function parsePersistentSeg(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const values = splitNumbers(parts[0])
  if (values.length !== 4 || values.some(v => !Number.isInteger(v) || v < -50 || v > 50)) return undefined
  const uTokens = parts[1].split(/[,;]+/).map(s => s.trim()).filter(Boolean)
  if (uTokens.length < 1 || uTokens.length > 2) return undefined
  const updates = []
  for (const tok of uTokens) {
    const nums = splitNumbers(tok)
    if (nums.length !== 2 || nums.some(v => !Number.isInteger(v))) return undefined
    const [idx, val] = nums
    if (idx < 0 || idx > 3 || val < -50 || val > 50) return undefined
    updates.push([idx, val])
  }
  return { values, updates }
}

export function buildPersistentSeg(preset) {
  const values = preset.values.slice(0, 4)
  const updates = preset.updates.map(([i, v]) => [i, v])
  const nodes = []
  const newNode = (l, r, sum, left, right, version, depth) => {
    const id = nodes.length
    nodes.push({ id, l, r, sum, left, right, version, depth })
    return id
  }

  const buildV0 = (l, r, depth) => {
    if (l === r) return newNode(l, r, values[l], -1, -1, 0, depth)
    const m = (l + r) >> 1
    const left = buildV0(l, m, depth + 1)
    const right = buildV0(m + 1, r, depth + 1)
    return newNode(l, r, nodes[left].sum + nodes[right].sum, left, right, 0, depth)
  }

  const queryRange = (nodeId, ql, qr) => {
    const nd = nodes[nodeId]
    if (ql > nd.r || qr < nd.l) return 0
    if (ql <= nd.l && nd.r <= qr) return nd.sum
    return queryRange(nd.left, ql, qr) + queryRange(nd.right, ql, qr)
  }

  const snapNodes = () => nodes.map(nd => ({ ...nd }))
  const roots = [buildV0(0, 3, 0)]
  const view = { values, updates }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    nodes: snapNodes(),
    roots: roots.slice(),
    newIds: [],
    sharedEdges: [],
    vars: { version: 'v0', totalNodes: nodes.length, root0Sum: nodes[roots[0]].sum },
    explain: 'Build version 0 segment tree on [' + values.join(', ') + '] (7 nodes): root[0] sum = ' + nodes[roots[0]].sum + '.'
  })

  updates.forEach(([idx, val], uIndex) => {
    const ver = uIndex + 1
    const prevRoot = roots[uIndex]
    const tracePathIds = []
    let cur = prevRoot
    while (cur !== -1) {
      tracePathIds.push(cur)
      const nd = nodes[cur]
      if (nd.l === nd.r) break
      const m = (nd.l + nd.r) >> 1
      cur = idx <= m ? nd.left : nd.right
    }

    frames.push({
      view,
      phase: 'descend',
      version: ver,
      update: [idx, val],
      nodes: snapNodes(),
      roots: roots.slice(),
      traceIds: tracePathIds,
      newIds: [],
      sharedEdges: [],
      vars: { version: 'v' + ver, update: `a[${idx}] = ${val}`, pathNodes: tracePathIds.length },
      explain: 'Version ' + ver + ' update a[' + idx + '] = ' + val + ': only the ' + tracePathIds.length + ' nodes on root→leaf ' + idx + ' need copying; sibling subtrees stay shared.'
    })

    const created = []
    const sharedEdges = []
    const copyPath = (prevId, depth) => {
      const prev = nodes[prevId]
      if (prev.l === prev.r) {
        const id = newNode(prev.l, prev.r, val, -1, -1, ver, depth)
        created.push(id)
        return id
      }
      const m = (prev.l + prev.r) >> 1
      let left = prev.left
      let right = prev.right
      if (idx <= m) {
        left = copyPath(prev.left, depth + 1)
        const id = newNode(prev.l, prev.r, nodes[left].sum + nodes[right].sum, left, right, ver, depth)
        created.push(id)
        sharedEdges.push([id, right])
        return id
      } else {
        right = copyPath(prev.right, depth + 1)
        const id = newNode(prev.l, prev.r, nodes[left].sum + nodes[right].sum, left, right, ver, depth)
        created.push(id)
        sharedEdges.push([id, left])
        return id
      }
    }

    const nextRoot = copyPath(prevRoot, 0)
    roots.push(nextRoot)

    frames.push({
      view,
      phase: 'copy',
      version: ver,
      update: [idx, val],
      nodes: snapNodes(),
      roots: roots.slice(),
      newIds: created.slice(),
      sharedEdges: sharedEdges.slice(),
      vars: { version: 'v' + ver, allocated: created.length, sharedLinks: sharedEdges.length, totalNodes: nodes.length, [`root[${ver}]`]: nodes[nextRoot].sum },
      explain: 'Path copy allocated ' + created.length + ' new nodes for root[' + ver + '] (sum = ' + nodes[nextRoot].sum + ') while reusing ' + sharedEdges.length + ' unchanged subtree(s) from root[' + (ver - 1) + '].'
    })
  })

  const versions = roots.map(rId => ({
    root: rId,
    values: [0, 1, 2, 3].map(i => queryRange(rId, i, i)),
    prefixSums: [0, 1, 2, 3].map(i => queryRange(rId, 0, i)),
    total: nodes[rId].sum
  }))

  frames.push({
    view,
    phase: 'done',
    nodes: snapNodes(),
    roots: roots.slice(),
    newIds: [],
    sharedEdges: [],
    vars: { versions: roots.length, totalNodes: nodes.length, naiveNodes: 7 * roots.length, sums: versions.map(v => v.total) },
    explain: 'All ' + roots.length + ' versions coexist in ' + nodes.length + ' total nodes (vs ' + (7 * roots.length) + ' without sharing): every past root still answers exact historical queries.'
  })

  return {
    frames: frames.list,
    summary: roots.length + ' versions in ' + nodes.length + ' nodes',
    roots: roots.slice(),
    nodes: snapNodes(),
    versions,
    queryRange
  }
}

export function renderPersistentSeg(g, frame) {
  const nodes = frame.nodes
  const roots = frame.roots
  const totalW = 480
  const cellW = 46
  const cellH = 22
  const depthY = [54, 114, 174]
  const newSet = new Set(frame.newIds ?? [])
  const traceSet = new Set(frame.traceIds ?? [])
  const sharedEdgeSet = new Set((frame.sharedEdges ?? []).map(([u, v]) => u + '->' + v))

  // Group nodes by depth and sort by (l, version) for guaranteed zero overlap
  const pos = new Map()
  for (let d = 0; d <= 2; d++) {
    const row = nodes.filter(nd => nd.depth === d).sort((a, b) => a.l - b.l || a.version - b.version)
    const count = row.length
    const padX = 28
    const span = totalW - padX * 2
    row.forEach((nd, idx) => {
      const cx = padX + ((idx + 0.5) / Math.max(1, count)) * span
      pos.set(nd.id, [cx, depthY[d]])
    })
  }

  // Edges in shared DAG
  for (const nd of nodes) {
    const [x1, y1] = pos.get(nd.id)
    for (const childId of [nd.left, nd.right]) {
      if (childId < 0) continue
      const [x2, y2] = pos.get(childId)
      const isShared = nodes[childId].version < nd.version
      const isNewLink = newSet.has(nd.id) && newSet.has(childId)
      const isActiveShared = sharedEdgeSet.has(nd.id + '->' + childId)
      const attrs = {
        x1: x1.toFixed(1),
        y1: (y1 + cellH).toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: isNewLink ? '#46c94c' : isActiveShared ? '#a1a1aa' : isShared ? '#71717a' : '#3f3f46',
        'stroke-width': isNewLink ? 2.2 : isActiveShared ? 1.8 : 1.3
      }
      if (isShared) attrs['stroke-dasharray'] = '4 2'
      g.append(svg('line', attrs))
    }
  }

  // Version root pointers above depth 0
  roots.forEach((rId, ver) => {
    const [rx, ry] = pos.get(rId)
    const isLatest = ver === roots.length - 1
    cell(g, rx - 26, 8, 52, 20, 'root[' + ver + ']', isLatest && frame.phase !== 'init' ? 'is-good' : 'is-alt')
    drawDirectedEdge(g, rx, 28, rx, ry + 3, 2, {
      active: isLatest && frame.phase === 'copy',
      stroke: isLatest ? '#46c94c' : '#71717a'
    })
  })

  // Draw DAG nodes
  for (const nd of nodes) {
    const [cx, y] = pos.get(nd.id)
    let cls = 'is-alt'
    if (traceSet.has(nd.id)) cls = 'is-window'
    if (newSet.has(nd.id)) cls = 'is-active'
    else if (frame.phase === 'done' && nd.version === roots.length - 1) cls = 'is-good'
    cell(g, cx - cellW / 2, y, cellW, cellH, nd.sum, cls)
    const rng = nd.l === nd.r ? `[${nd.l}]` : `[${nd.l}..${nd.r}]`
    label(g, cx, y + cellH + 11, rng + '·v' + nd.version, newSet.has(nd.id) ? 'is-good' : 'is-muted')
  }

  const footY = 222
  const foot = 'green = copied O(log n) path · dashed = shared · nodes = ' + nodes.length
  label(g, totalW / 2, footY, foot, frame.phase === 'copy' || frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: treap (Keyed Treap split & merge) ----
export function parseTreap(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const parsePair = tok => {
    const m = tok.match(/^(\d+)[:,](\d+)$/)
    if (!m) return null
    const k = Number(m[1])
    const p = Number(m[2])
    if (k < 0 || k > 99 || p < 1 || p > 99) return null
    return [k, p]
  }
  const itemTokens = parts[0].split(/[\s;]+/).filter(Boolean)
  if (itemTokens.length < 3 || itemTokens.length > 6) return undefined
  const items = []
  const keys = new Set()
  const prios = new Set()
  for (const tok of itemTokens) {
    const pair = parsePair(tok)
    if (!pair || keys.has(pair[0]) || prios.has(pair[1])) return undefined
    keys.add(pair[0])
    prios.add(pair[1])
    items.push(pair)
  }
  const ins = parsePair(parts[1].trim())
  if (!ins || keys.has(ins[0]) || prios.has(ins[1])) return undefined
  return { items, splitKey: ins[0], insertItem: ins }
}

function cloneTreap(t) {
  if (!t) return null
  return { key: t.key, prio: t.prio, left: cloneTreap(t.left), right: cloneTreap(t.right) }
}

function treapSplit(t, k) {
  if (!t) return [null, null]
  if (t.key <= k) {
    const [rl, rr] = treapSplit(t.right, k)
    return [{ key: t.key, prio: t.prio, left: cloneTreap(t.left), right: rl }, rr]
  }
  const [ll, lr] = treapSplit(t.left, k)
  return [ll, { key: t.key, prio: t.prio, left: lr, right: cloneTreap(t.right) }]
}

function treapMerge(l, r) {
  if (!l) return cloneTreap(r)
  if (!r) return cloneTreap(l)
  if (l.prio > r.prio) {
    return { key: l.key, prio: l.prio, left: cloneTreap(l.left), right: treapMerge(l.right, r) }
  }
  return { key: r.key, prio: r.prio, left: treapMerge(l, r.left), right: cloneTreap(r.right) }
}

export function buildTreap(preset) {
  let root = null
  for (const [key, prio] of preset.items) {
    const [l, r] = treapSplit(root, key)
    root = treapMerge(treapMerge(l, { key, prio, left: null, right: null }), r)
  }
  const initialTree = cloneTreap(root)
  const splitKey = preset.splitKey
  const [insKey, insPrio] = preset.insertItem
  const newNode = { key: insKey, prio: insPrio, left: null, right: null }
  const view = { splitKey, insertItem: [insKey, insPrio] }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    trees: [{ label: 'Treap (BST on key, max-heap on prio)', root: cloneTreap(initialTree), role: 'main' }],
    vars: { phase: 'init', splitKey, insert: `(${insKey}, p=${insPrio})` },
    explain: 'Valid Treap: keys follow BST order (left < node < right) and priorities follow max-heap order (parent.p > child.p). Ready to split at k = ' + splitKey + '.'
  })

  // Trace split decisions down the tree
  let cur = initialTree
  const leftKeys = []
  const rightKeys = []
  while (cur) {
    const goLeft = cur.key <= splitKey
    if (goLeft) leftKeys.push(cur.key)
    else rightKeys.push(cur.key)
    frames.push({
      view,
      phase: 'split_step',
      trees: [{ label: 'split(root, ' + splitKey + ')', root: cloneTreap(initialTree), role: 'main' }],
      activeKey: cur.key,
      leftKeys: leftKeys.slice(),
      rightKeys: rightKeys.slice(),
      vars: { splitKey, atKey: cur.key, prio: cur.prio, route: goLeft ? '≤k → L (descend right)' : '>k → R (descend left)' },
      explain: 'Compare key ' + cur.key + ' vs k=' + splitKey + ': ' + (goLeft ? cur.key + ' ≤ ' + splitKey + ', send node & left subtree to L, recurse right.' : cur.key + ' > ' + splitKey + ', send node & right subtree to R, recurse left.')
    })
    cur = goLeft ? cur.right : cur.left
  }

  const [splitLeft, splitRight] = treapSplit(initialTree, splitKey)
  frames.push({
    view,
    phase: 'split_done',
    trees: [
      { label: 'L (key ≤ ' + splitKey + ')', root: cloneTreap(splitLeft), role: 'left' },
      { label: 'R (key > ' + splitKey + ')', root: cloneTreap(splitRight), role: 'right' }
    ],
    vars: { phase: 'split done', LRoot: splitLeft ? splitLeft.key : '∅', RRoot: splitRight ? splitRight.key : '∅' },
    explain: 'split(root, ' + splitKey + ') produces two valid Treaps: L has all keys ≤ ' + splitKey + ', R has all keys > ' + splitKey + '.'
  })

  frames.push({
    view,
    phase: 'insert_node',
    trees: [
      { label: 'L', root: cloneTreap(splitLeft), role: 'left' },
      { label: 'new', root: cloneTreap(newNode), role: 'new' },
      { label: 'R', root: cloneTreap(splitRight), role: 'right' }
    ],
    activeKey: insKey,
    vars: { phase: 'insert', newKey: insKey, newPrio: insPrio },
    explain: 'Create singleton node (' + insKey + ', p=' + insPrio + ') between L and R, then restore one Treap via merge(merge(L, new), R).'
  })

  const mergedL = treapMerge(splitLeft, newNode)
  frames.push({
    view,
    phase: 'merge_left',
    trees: [
      { label: 'merge(L, new)', root: cloneTreap(mergedL), role: 'left' },
      { label: 'R', root: cloneTreap(splitRight), role: 'right' }
    ],
    activeKey: insKey,
    vars: { phase: 'merge 1', leftRoot: `(${mergedL.key},p=${mergedL.prio})`, RRoot: splitRight ? `(${splitRight.key},p=${splitRight.prio})` : '∅' },
    explain: 'First merge(L, new): higher priority rises to root → (' + mergedL.key + ', p=' + mergedL.prio + ') while preserving BST key order.'
  })

  const finalTree = treapMerge(mergedL, splitRight)
  frames.push({
    view,
    phase: 'done',
    trees: [{ label: 'Merged Treap (BST + Max-Heap)', root: cloneTreap(finalTree), role: 'main' }],
    activeKey: insKey,
    vars: { phase: 'done', root: `(${finalTree.key},p=${finalTree.prio})`, inserted: insKey },
    explain: 'Final merge(L′, R) complete: root is (' + finalTree.key + ', p=' + finalTree.prio + ') with both BST key order and max-heap priority order preserved.'
  })

  return {
    frames: frames.list,
    summary: 'root (' + finalTree.key + ', p=' + finalTree.prio + ')',
    initialTree,
    splitLeft,
    splitRight,
    finalTree
  }
}

function drawTreapSubtree(g, root, boxX, boxW, topY, { activeKey = null, leftSet = null, rightSet = null, role = 'main' } = {}) {
  const nodeW = 46
  const nodeH = 28
  if (!root) {
    cell(g, boxX + boxW / 2 - 22, topY + 12, 44, 24, '∅', 'is-dim')
    return topY + 52
  }
  const nodes = []
  let maxDepth = 0
  const inorder = (nd, d) => {
    if (!nd) return
    if (d > maxDepth) maxDepth = d
    inorder(nd.left, d + 1)
    nodes.push({ nd, d, order: nodes.length })
    inorder(nd.right, d + 1)
  }
  inorder(root, 0)

  const count = nodes.length
  const usable = Math.max(1, boxW - nodeW - 8)
  const rowGap = 44
  const pos = new Map()
  for (const item of nodes) {
    const cx = count === 1
      ? boxX + boxW / 2
      : boxX + nodeW / 2 + 4 + (item.order / (count - 1)) * usable
    const y = topY + item.d * rowGap
    pos.set(item.nd.key, [cx, y])
  }

  // Edges
  const drawEdges = nd => {
    if (!nd) return
    const [x1, y1] = pos.get(nd.key)
    for (const ch of [nd.left, nd.right]) {
      if (!ch) continue
      const [x2, y2] = pos.get(ch.key)
      g.append(svg('line', {
        x1: x1.toFixed(1),
        y1: (y1 + nodeH).toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: ch.key === activeKey || nd.key === activeKey ? '#46c94c' : '#52525b',
        'stroke-width': ch.key === activeKey || nd.key === activeKey ? 2 : 1.4
      }))
      drawEdges(ch)
    }
  }
  drawEdges(root)

  // Nodes (crisp square-corner boxes showing key + prio)
  for (const { nd } of nodes) {
    const [cx, y] = pos.get(nd.key)
    const isAct = nd.key === activeKey
    const isL = role === 'left' || leftSet?.has(nd.key)
    const isR = role === 'right' || rightSet?.has(nd.key)
    const fill = isAct ? '#157a1a' : isL ? '#1b3320' : isR ? '#2b1b19' : '#202020'
    const stroke = isAct ? '#46c94c' : isL ? '#46c94c' : isR ? '#f26b61' : '#52525b'
    g.append(svg('rect', {
      x: (cx - nodeW / 2).toFixed(1),
      y: y.toFixed(1),
      width: nodeW,
      height: nodeH,
      fill,
      stroke,
      'stroke-width': isAct ? 2 : 1.3
    }))
    label(g, cx, y + 11, nd.key, 'is-bright')
    label(g, cx, y + 23, 'p:' + nd.prio, isAct || isL ? 'is-good' : isR ? 'is-bad' : 'is-muted')
  }
  return topY + maxDepth * rowGap + nodeH + 14
}

export function renderTreap(g, frame) {
  const totalW = 472
  const trees = frame.trees ?? []
  const leftSet = new Set(frame.leftKeys ?? [])
  const rightSet = new Set(frame.rightKeys ?? [])
  const topY = 28
  let maxH = 120

  if (trees.length === 1) {
    label(g, totalW / 2, 15, trees[0].label, 'is-muted')
    maxH = drawTreapSubtree(g, trees[0].root, 14, totalW - 28, topY, { activeKey: frame.activeKey, leftSet, rightSet, role: trees[0].role })
  } else if (trees.length === 2) {
    const half = totalW / 2
    label(g, half / 2, 15, trees[0].label, 'is-good')
    label(g, half + half / 2, 15, trees[1].label, 'is-bad')
    const h1 = drawTreapSubtree(g, trees[0].root, 10, half - 18, topY, { activeKey: frame.activeKey, role: trees[0].role })
    const h2 = drawTreapSubtree(g, trees[1].root, half + 8, half - 18, topY, { activeKey: frame.activeKey, role: trees[1].role })
    maxH = Math.max(h1, h2)
    g.append(svg('line', { x1: half, y1: 12, x2: half, y2: maxH, stroke: '#52525b', 'stroke-dasharray': '4 3', 'stroke-width': 1.2 }))
  } else {
    const wSide = 186
    const wMid = totalW - wSide * 2
    label(g, wSide / 2, 15, trees[0].label, 'is-good')
    label(g, wSide + wMid / 2, 15, trees[1].label, 'is-bright')
    label(g, wSide + wMid + wSide / 2, 15, trees[2].label, 'is-bad')
    const h1 = drawTreapSubtree(g, trees[0].root, 8, wSide - 14, topY, { activeKey: frame.activeKey, role: 'left' })
    const h2 = drawTreapSubtree(g, trees[1].root, wSide + 4, wMid - 8, topY + 12, { activeKey: frame.activeKey, role: 'new' })
    const h3 = drawTreapSubtree(g, trees[2].root, wSide + wMid + 6, wSide - 14, topY, { activeKey: frame.activeKey, role: 'right' })
    maxH = Math.max(h1, h2, h3)
    g.append(svg('line', { x1: wSide, y1: 12, x2: wSide, y2: maxH, stroke: '#52525b', 'stroke-dasharray': '4 3', 'stroke-width': 1 }))
    g.append(svg('line', { x1: wSide + wMid, y1: 12, x2: wSide + wMid, y2: maxH, stroke: '#52525b', 'stroke-dasharray': '4 3', 'stroke-width': 1 }))
  }

  const footY = maxH + 14
  const foot = 'box = (key, p:prio) · BST on key · max-heap on prio'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 12 }
}

// ---- lesson: digit_dp (Digit DP pos, sum, tight) ----
export function parseDigitDp(text) {
  const nums = (String(text ?? '').match(/-?\d+/g) ?? []).map(Number)
  if (nums.length !== 2 || nums.some(v => !Number.isInteger(v))) return undefined
  const [n, target] = nums
  if (n < 1 || n > 999 || target < 0 || target > 12) return undefined
  return { n, target }
}

export function buildDigitDp(preset) {
  const n = preset.n
  const S = preset.target
  const digits = String(n).split('').map(Number)
  const L = digits.length
  const view = { n, target: S, digits }
  const frames = new Frames()

  const dp = Array.from({ length: L + 1 }, () => [new Array(S + 1).fill(0), new Array(S + 1).fill(0)])
  dp[0][1][0] = 1
  const snapLayer = layer => [layer[0].slice(), layer[1].slice()]

  frames.push({
    view,
    phase: 'init',
    pos: 0,
    tight: 1,
    limit: digits[0],
    curLayer: snapLayer(dp[0]),
    nextLayer: snapLayer(dp[1]),
    activeSrc: [1, 0],
    updatedDest: [],
    vars: { N: n, S, pos: 0, tight: 1, 'dp[0][1][0]': 1 },
    explain: 'Count integers in [0..' + n + '] with digit sum ' + S + '. Start at pos=0 with tight=1 (prefix matches N) and sum=0: dp[0][1][0] = 1.'
  })

  for (let pos = 0; pos < L; pos++) {
    const dig = digits[pos]
    for (const tight of [1, 0]) {
      const limit = tight ? dig : 9
      const nonzeroS = []
      for (let s = 0; s <= S; s++) {
        if (dp[pos][tight][s] > 0) nonzeroS.push(s)
      }
      if (!nonzeroS.length) continue

      const applyS = (sList, batchMode) => {
        const updated = []
        let addedTotal = 0
        for (const s of sList) {
          const ways = dp[pos][tight][s]
          for (let d = 0; d <= limit; d++) {
            const ns = s + d
            if (ns > S) break
            const nt = (tight && d === limit) ? 1 : 0
            dp[pos + 1][nt][ns] += ways
            updated.push([nt, ns])
            addedTotal += ways
          }
        }
        const firstS = sList[0]
        const maxD = Math.min(limit, S - firstS)
        const explainText = batchMode
          ? 'pos=' + pos + ', tight=' + tight + ' (d ∈ 0..' + limit + '): transition remaining sums [' + sList.join(', ') + '] into pos=' + (pos + 1) + ' (+' + addedTotal + ' ways).'
          : 'pos=' + pos + ' (N[' + pos + ']=' + dig + '), tight=' + tight + ', sum=' + firstS + ' (ways=' + dp[pos][tight][firstS] + '): loop d=0..' + maxD + ' (limit=' + limit + ') → adds to dp[' + (pos + 1) + '].'
        frames.push({
          view,
          phase: 'step',
          pos,
          tight,
          limit,
          maxUsedD: batchMode ? limit : maxD,
          curLayer: snapLayer(dp[pos]),
          nextLayer: snapLayer(dp[pos + 1]),
          activeSrc: [tight, firstS],
          activeSrcList: sList.map(s => [tight, s]),
          updatedDest: updated,
          vars: { pos, digitN: dig, tight, limit, srcSum: batchMode ? sList.join(',') : firstS, ways: dp[pos][tight][firstS] },
          explain: explainText
        })
      }

      if (nonzeroS.length <= 5) {
        for (const s of nonzeroS) applyS([s], false)
      } else {
        for (const s of nonzeroS.slice(0, 3)) applyS([s], false)
        applyS(nonzeroS.slice(3), true)
      }
    }
  }

  const answer = dp[L][0][S] + dp[L][1][S]
  const matches = []
  for (let x = 0; x <= n; x++) {
    let rem = x
    let sum = 0
    while (rem > 0) { sum += rem % 10; rem = Math.floor(rem / 10) }
    if (sum === S) matches.push(x)
  }

  frames.push({
    view,
    phase: 'done',
    pos: L,
    tight: null,
    limit: -1,
    curLayer: snapLayer(dp[L]),
    nextLayer: snapLayer(dp[L]),
    activeSrc: null,
    updatedDest: [[0, S], [1, S]],
    answer,
    matches,
    vars: { N: n, S, 'dp[L][0][S]': dp[L][0][S], 'dp[L][1][S]': dp[L][1][S], answer },
    explain: 'Done: dp[' + L + '][0][' + S + '] + dp[' + L + '][1][' + S + '] = ' + dp[L][0][S] + ' + ' + dp[L][1][S] + ' = ' + answer + ' valid integer(s) in [0..' + n + '].'
  })

  return {
    frames: frames.list,
    summary: answer + ' numbers with sum ' + S,
    answer,
    digits,
    target: S,
    dp
  }
}

export function renderDigitDp(g, frame) {
  const { n, target: S, digits } = frame.view
  const L = digits.length
  const totalW = 480

  // Top strip: decimal digits of N + target S badge
  label(g, 48, 25, 'N = ' + n, 'is-bright')
  const digStartX = 112
  digits.forEach((d, idx) => {
    const x = digStartX + idx * 36
    const isPos = frame.phase !== 'done' && frame.pos === idx
    const isPast = frame.phase === 'done' || idx < frame.pos
    cell(g, x, 10, 30, 24, d, isPos ? 'is-active' : isPast ? 'is-good' : 'is-alt')
    label(g, x + 15, 45, isPos ? 'pos' : 'p' + idx, isPos ? 'is-bright' : 'is-muted')
  })

  const badgeX = 338
  cell(g, badgeX, 10, 126, 24, 'target S = ' + S, frame.phase === 'done' ? 'is-good' : 'is-window')

  // Allowed digit loop strip 0..9
  const loopY = 64
  label(g, 38, loopY + 13, 'd loop:', 'is-muted')
  for (let d = 0; d <= 9; d++) {
    const x = 76 + d * 39
    let cls = 'is-dim'
    if (frame.phase !== 'done') {
      if (d <= frame.limit) {
        if (frame.tight === 1 && d === frame.limit) cls = 'is-active'
        else cls = 'is-good'
      }
    }
    cell(g, x, loopY, 33, 22, d, cls)
  }
  const limCaption = frame.phase === 'done'
    ? 'All ' + L + ' decimal positions processed'
    : 'tight=' + frame.tight + ' → allowed digits 0..' + frame.limit + (frame.tight === 1 ? ' (d=' + frame.limit + ' keeps tight=1)' : ' (all keep tight=0)')
  label(g, totalW / 2, loopY + 35, limCaption, 'is-muted')

  // DP State Table: columns sum = 0..S
  const cols = S + 1
  const tableLeft = 74
  const availW = 392
  const stride = Math.min(34, Math.floor(availW / cols))
  const cellW = stride - 3
  const cellH = 22
  const startX = tableLeft + Math.floor((availW - cols * stride) / 2)

  const srcSet = new Set((frame.activeSrcList ?? (frame.activeSrc ? [frame.activeSrc] : [])).map(([t, s]) => t + ':' + s))
  const dstSet = new Set((frame.updatedDest ?? []).map(([t, s]) => t + ':' + s))

  // Header row: sum indices
  const tblY = 122
  label(g, 36, tblY - 4, 'sum →', 'is-muted')
  for (let s = 0; s <= S; s++) {
    label(g, startX + s * stride + cellW / 2, tblY - 4, s, s === S ? 'is-bright' : 'is-muted')
  }

  const drawLayerRows = (layer, y0, tagPrefix, isDest) => {
    const rowOrder = [1, 0]
    rowOrder.forEach((t, rIdx) => {
      const ry = y0 + rIdx * (cellH + 4)
      label(g, 36, ry + 14, tagPrefix + ' t=' + t, 'is-muted')
      for (let s = 0; s <= S; s++) {
        const val = layer[t][s]
        let cls = val > 0 ? 'is-alt' : 'is-dim'
        if (!isDest && srcSet.has(t + ':' + s)) cls = 'is-active'
        if (isDest && dstSet.has(t + ':' + s)) cls = frame.phase === 'done' ? 'is-active' : 'is-good'
        cell(g, startX + s * stride, ry, cellW, cellH, val, cls)
      }
    })
  }

  let footY = tblY + 62
  if (frame.phase === 'done') {
    drawLayerRows(frame.curLayer, tblY + 4, 'dp[' + L + ']', true)
    footY = tblY + 74
  } else {
    drawLayerRows(frame.curLayer, tblY + 4, 'p=' + frame.pos, false)
    const nextY = tblY + 66
    g.append(svg('line', { x1: 14, y1: nextY - 8, x2: totalW - 14, y2: nextY - 8, stroke: '#2f2f2f', 'stroke-width': 1 }))
    drawLayerRows(frame.nextLayer, nextY, 'p=' + (frame.pos + 1), true)
    footY = nextY + 68
  }

  const sampleStr = frame.phase === 'done'
    ? 'answer = ' + frame.answer + (frame.matches.length ? ' (e.g. ' + frame.matches.slice(0, 6).join(', ') + (frame.matches.length > 6 ? '…' : '') + ')' : '')
    : 'top rows = current dp[pos] · bottom rows = accumulating dp[pos+1]'
  label(g, totalW / 2, footY, sampleStr, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: matrix_exponentiation (2x2 Fibonacci M^k) ----
export function parseMatrixExp(text) {
  const nums = (String(text ?? '').match(/-?\d+/g) ?? []).map(Number)
  if (nums.length !== 1 || !Number.isInteger(nums[0])) return undefined
  const k = nums[0]
  if (k < 1 || k > 40) return undefined
  return { k }
}

function matMul2(a, b) {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]
  ]
}

export function buildMatrixExp(preset) {
  const k = preset.k
  const bits = k.toString(2).split('').map(Number) // MSB at index 0, LSB at bits.length - 1
  const numBits = bits.length
  const view = { k, bits }
  const frames = new Frames()

  let res = [[1, 0], [0, 1]]
  let base = [[1, 1], [1, 0]]
  let accExp = 0
  const cloneM = m => [m[0].slice(), m[1].slice()]

  frames.push({
    view,
    phase: 'init',
    bitIdx: -1,
    accExp,
    baseExp: 1,
    res: cloneM(res),
    base: cloneM(base),
    op: 'init',
    vars: { k, binary: k.toString(2), accExp: 0, baseExp: 1 },
    explain: 'Compute M^' + k + ' using binary exponentiation (' + k + ' = ' + k.toString(2) + '₂): start with res = I and base = M = [[1,1],[1,0]].'
  })

  for (let b = 0; b < numBits; b++) {
    const bit = (k >> b) & 1
    const baseExp = 1 << b
    if (bit === 1) {
      res = matMul2(res, base)
      accExp += baseExp
      frames.push({
        view,
        phase: 'mul',
        bitIdx: b,
        bitVal: 1,
        accExp,
        baseExp,
        res: cloneM(res),
        base: cloneM(base),
        op: 'multiply',
        vars: { bit: '2^' + b + '=' + baseExp, bitVal: 1, accExp, 'res[0][1]': res[0][1] },
        explain: 'Bit ' + b + ' (weight ' + baseExp + ') is 1: multiply res ← res × M^' + baseExp + ' so res now equals M^' + accExp + ' (F(' + accExp + ') = ' + res[0][1] + ').'
      })
    } else {
      frames.push({
        view,
        phase: 'skip',
        bitIdx: b,
        bitVal: 0,
        accExp,
        baseExp,
        res: cloneM(res),
        base: cloneM(base),
        op: 'skip',
        vars: { bit: '2^' + b + '=' + baseExp, bitVal: 0, accExp, 'res[0][1]': res[0][1] },
        explain: 'Bit ' + b + ' (weight ' + baseExp + ') is 0: skip multiplying into res (stays M^' + accExp + ').'
      })
    }

    if (b < numBits - 1) {
      base = matMul2(base, base)
      const nextExp = 1 << (b + 1)
      frames.push({
        view,
        phase: 'square',
        bitIdx: b,
        bitVal: bit,
        accExp,
        baseExp: nextExp,
        res: cloneM(res),
        base: cloneM(base),
        op: 'square',
        vars: { step: 'square base', baseExp: nextExp, 'base[0][1]': base[0][1], accExp },
        explain: 'Square base ← base × base to advance from M^' + baseExp + ' to M^' + nextExp + ' in O(d³) = 8 multiplications.'
      })
    }
  }

  frames.push({
    view,
    phase: 'done',
    bitIdx: numBits,
    accExp: k,
    baseExp: 1 << (numBits - 1),
    res: cloneM(res),
    base: cloneM(base),
    op: 'done',
    vars: { k, 'F(k)': res[0][1], 'F(k+1)': res[0][0], 'F(k-1)': res[1][1], steps: numBits },
    explain: 'Finished in ' + numBits + ' bit steps (O(log k)): M^' + k + ' gives F(' + k + ') = res[0][1] = ' + res[0][1] + '.'
  })

  return {
    frames: frames.list,
    summary: 'F(' + k + ') = ' + res[0][1],
    k,
    fk: res[0][1],
    matrix: cloneM(res)
  }
}

function drawMatrix2x2(g, x, y, mat, title, { highlightRes = false, highlightFk = false, highlightBase = false } = {}) {
  const cw = 72
  const ch = 28
  const gap = 4
  const totalW = cw * 2 + gap
  const totalH = ch * 2 + gap
  label(g, x + totalW / 2, y - 8, title, highlightRes || highlightBase ? 'is-bright' : 'is-muted')
  // Square brackets via polyline (no rx)
  const bxL = x - 6
  const bxR = x + totalW + 6
  const stroke = highlightRes || highlightFk ? '#46c94c' : highlightBase ? '#a1a1aa' : '#52525b'
  g.append(svg('polyline', {
    points: `${bxL + 5},${y - 2} ${bxL},${y - 2} ${bxL},${y + totalH + 2} ${bxL + 5},${y + totalH + 2}`,
    fill: 'none', stroke, 'stroke-width': 1.8
  }))
  g.append(svg('polyline', {
    points: `${bxR - 5},${y - 2} ${bxR},${y - 2} ${bxR},${y + totalH + 2} ${bxR - 5},${y + totalH + 2}`,
    fill: 'none', stroke, 'stroke-width': 1.8
  }))

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      let cls = 'is-alt'
      if (highlightFk && r === 0 && c === 1) cls = 'is-active'
      else if (highlightRes) cls = 'is-good'
      else if (highlightBase) cls = 'is-window'
      cell(g, x + c * (cw + gap), y + r * (ch + gap), cw, ch, mat[r][c], cls)
    }
  }
}

export function renderMatrixExp(g, frame) {
  const { k, bits } = frame.view
  const totalW = 480
  const numBits = bits.length

  // Top: binary representation of k (MSB left, LSB right)
  label(g, totalW / 2, 14, 'Exponent k = ' + k + ' in binary (scan LSB → MSB)', 'is-muted')
  const bw = 46
  const bStride = 52
  const startX = Math.round((totalW - (numBits * bStride - 6)) / 2)
  bits.forEach((bitVal, idx) => {
    const b = numBits - 1 - idx // power of 2 index
    const x = startX + idx * bStride
    const isCur = frame.bitIdx === b
    const isDone = frame.bitIdx > b
    let cls = 'is-alt'
    if (isCur) cls = bitVal === 1 ? 'is-active' : 'is-window'
    else if (isDone) cls = bitVal === 1 ? 'is-good' : 'is-dim'
    cell(g, x, 24, bw, 24, bitVal, cls)
    label(g, x + bw / 2, 60, '2^' + b + '=' + (1 << b), isCur ? 'is-bright' : 'is-muted')
  })

  // Middle: res and base 2x2 matrices
  const matY = 92
  drawMatrix2x2(g, 34, matY, frame.res, 'res = M^' + frame.accExp, {
    highlightRes: frame.op === 'multiply',
    highlightFk: frame.phase === 'done'
  })

  // Center operator badge
  const midX = 240
  if (frame.phase === 'done') {
    label(g, midX, matY + 24, 'F(' + k + ') =', 'is-good')
    label(g, midX, matY + 38, String(frame.res[0][1]), 'is-bright')
  } else {
    const opText = frame.op === 'multiply' ? 'res × base'
      : frame.op === 'square' ? 'base ← base²'
        : frame.op === 'skip' ? 'bit = 0 (skip)'
          : 'init'
    const opCls = frame.op === 'multiply' ? 'is-good'
      : frame.op === 'square' ? 'is-bright' : 'is-muted'
    label(g, midX, matY + 26, opText, opCls)
    if (frame.op === 'multiply') {
      label(g, midX, matY + 42, '← mul', 'is-good')
    } else if (frame.op === 'square') {
      label(g, midX, matY + 42, 'square →', 'is-bright')
    }
  }

  drawMatrix2x2(g, 298, matY, frame.base, 'base = M^' + frame.baseExp, {
    highlightBase: frame.op === 'square' || frame.op === 'multiply'
  })

  const footY = 180
  const foot = frame.phase === 'done'
    ? 'M^' + k + ' = [[F(' + (k + 1) + '), F(' + k + ')], [F(' + k + '), F(' + (k - 1) + ')]] → F(' + k + ') = ' + frame.res[0][1]
    : 'M = [[1, 1], [1, 0]] · each squaring doubles the exponent in O(1) ops'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: dp_optimizations (Convex Hull Trick — Lower Envelope) ----
export function parseCht(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const tokens = parts[0].split(/\s+/).filter(Boolean)
  if (tokens.length < 3 || tokens.length > 6) return undefined
  const lines = []
  for (const tok of tokens) {
    const m = tok.match(/^(-?\d+),(-?\d+)$/)
    if (!m) return undefined
    const slope = Number(m[1])
    const intercept = Number(m[2])
    if (slope < -8 || slope > 8 || intercept < -15 || intercept > 20) return undefined
    if (lines.length && slope >= lines[lines.length - 1][0]) return undefined // strictly decreasing slopes
    lines.push([slope, intercept])
  }
  const qx = Number(parts[1])
  if (!Number.isFinite(qx) || qx < -4 || qx > 8) return undefined
  return { lines, queryX: qx }
}

function chtIntersectX(a, b) {
  return (b.c - a.c) / (a.m - b.m)
}

function chtDominated(a, b, c) {
  // Slopes strictly decreasing: a.m > b.m > c.m -> (a.m - b.m) > 0 and (a.m - c.m) > 0
  return (c.c - a.c) * (a.m - b.m) <= (b.c - a.c) * (a.m - c.m)
}

function fmtLine(l) {
  const mPart = l.m === 0 ? '' : l.m === 1 ? 'x' : l.m === -1 ? '-x' : l.m + 'x'
  const cPart = l.c === 0 ? (mPart ? '' : '0') : mPart ? (l.c > 0 ? '+' + l.c : String(l.c)) : String(l.c)
  return 'L' + l.id + ': ' + mPart + cPart
}

export function buildCht(preset) {
  const lines = preset.lines.map(([m, c], id) => ({ id, m, c }))
  const queryX = preset.queryX
  const frames = new Frames()

  // Compute plot window covering all meaningful intersections + queryX
  const xs = [queryX, -1, 5]
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const ix = chtIntersectX(lines[i], lines[j])
      if (ix >= -4 && ix <= 10) xs.push(ix)
    }
  }
  const xMin = Math.floor(Math.min(...xs)) - 1
  const xMax = Math.ceil(Math.max(...xs)) + 1
  const ys = []
  for (const l of lines) {
    ys.push(l.m * xMin + l.c, l.m * xMax + l.c, l.m * queryX + l.c)
  }
  const yMin = Math.max(-12, Math.floor(Math.min(...ys)) - 1)
  const yMax = Math.min(18, Math.ceil(Math.max(...ys)) + 1)

  const view = { lines, queryX, xMin, xMax, yMin, yMax }
  const hull = []
  const popped = []
  const snapHull = () => hull.map(l => ({ ...l }))

  frames.push({
    view,
    phase: 'init',
    hull: [],
    popped: [],
    incoming: null,
    vars: { lines: lines.length, queryX, hullSize: 0 },
    explain: 'Convex Hull Trick maintains the lower envelope of lines with decreasing slopes in a monotone deque, then queries min y at x = ' + queryX + '.'
  })

  for (const line of lines) {
    frames.push({
      view,
      phase: 'consider',
      hull: snapHull(),
      popped: popped.slice(),
      incoming: { ...line },
      vars: { insert: fmtLine(line), hull: hull.map(l => 'L' + l.id) },
      explain: 'Insert ' + fmtLine(line) + ' (slope ' + line.m + '): check whether it dominates the back of the hull deque.'
    })

    while (hull.length >= 2 && chtDominated(hull[hull.length - 2], hull[hull.length - 1], line)) {
      const a = hull[hull.length - 2]
      const b = hull[hull.length - 1]
      const xab = chtIntersectX(a, b)
      const xac = chtIntersectX(a, line)
      hull.pop()
      popped.push(b.id)
      frames.push({
        view,
        phase: 'pop',
        hull: snapHull(),
        popped: popped.slice(),
        poppedNow: { ...b },
        incoming: { ...line },
        testPts: [
          { x: xab, y: a.m * xab + a.c, label: 'x(L' + a.id + ',L' + b.id + ')' },
          { x: xac, y: a.m * xac + a.c, label: 'x(L' + a.id + ',L' + line.id + ')' }
        ],
        vars: { popped: 'L' + b.id, 'x(a,c)': Number(xac.toFixed(2)), 'x(a,b)': Number(xab.toFixed(2)), hull: hull.map(l => 'L' + l.id) },
        explain: 'Pop dominated L' + b.id + ': x(L' + a.id + ', L' + line.id + ') = ' + xac.toFixed(2) + ' ≤ x(L' + a.id + ', L' + b.id + ') = ' + xab.toFixed(2) + ', so L' + b.id + ' never lies on the lower envelope.'
      })
    }

    hull.push(line)
    frames.push({
      view,
      phase: 'push',
      hull: snapHull(),
      popped: popped.slice(),
      incoming: { ...line },
      vars: { pushed: 'L' + line.id, hull: hull.map(l => 'L' + l.id), popped: popped.map(id => 'L' + id) },
      explain: 'Append ' + fmtLine(line) + ' to hull deque → active lower envelope has ' + hull.length + ' line(s): [' + hull.map(l => 'L' + l.id).join(', ') + '].'
    })
  }

  // Answer queryX on the lower envelope
  let bestLine = hull[0]
  let bestVal = bestLine.m * queryX + bestLine.c
  for (let i = 1; i < hull.length; i++) {
    const val = hull[i].m * queryX + hull[i].c
    if (val < bestVal) {
      bestVal = val
      bestLine = hull[i]
    }
  }

  frames.push({
    view,
    phase: 'query',
    hull: snapHull(),
    popped: popped.slice(),
    queryX,
    bestLine: { ...bestLine },
    bestVal,
    vars: { queryX, bestLine: fmtLine(bestLine), minVal: bestVal, hullSize: hull.length },
    explain: 'Query x = ' + queryX + ' on lower envelope: optimal line is ' + fmtLine(bestLine) + ' giving y = ' + bestLine.m + '·' + queryX + (bestLine.c >= 0 ? ' + ' + bestLine.c : ' − ' + Math.abs(bestLine.c)) + ' = ' + bestVal + '.'
  })

  return {
    frames: frames.list,
    summary: 'min at x=' + queryX + ' is ' + bestVal + ' (L' + bestLine.id + ')',
    hull: snapHull(),
    popped: popped.slice(),
    bestVal,
    bestLineId: bestLine.id,
    queryX
  }
}

function clipLineToBox(m, c, xMin, xMax, yMin, yMax) {
  const pts = []
  const addIfIn = (x, y) => {
    if (x >= xMin - 1e-9 && x <= xMax + 1e-9 && y >= yMin - 1e-9 && y <= yMax + 1e-9) {
      if (!pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-5)) pts.push([x, y])
    }
  }
  addIfIn(xMin, m * xMin + c)
  addIfIn(xMax, m * xMax + c)
  if (Math.abs(m) > 1e-9) {
    addIfIn((yMin - c) / m, yMin)
    addIfIn((yMax - c) / m, yMax)
  }
  if (pts.length < 2) return null
  pts.sort((a, b) => a[0] - b[0])
  return [pts[0], pts[pts.length - 1]]
}

export function renderCht(g, frame) {
  const { lines, queryX, xMin, xMax, yMin, yMax } = frame.view
  const totalW = 484
  const plotX = 34
  const plotY = 20
  const plotW = 290
  const plotH = 186
  const sx = x => plotX + ((x - xMin) / (xMax - xMin)) * plotW
  const sy = y => plotY + plotH - ((y - yMin) / (yMax - yMin)) * plotH

  // Plot frame
  g.append(svg('rect', { x: plotX, y: plotY, width: plotW, height: plotH, fill: '#171717', stroke: '#3f3f46', 'stroke-width': 1 }))
  label(g, plotX + plotW / 2, 13, '2D Lower Envelope (y = m·x + c)', 'is-muted')

  // Axes if inside box
  if (xMin <= 0 && xMax >= 0) {
    const ax = sx(0)
    g.append(svg('line', { x1: ax.toFixed(1), y1: plotY, x2: ax.toFixed(1), y2: plotY + plotH, stroke: '#2f2f2f', 'stroke-width': 1 }))
  }
  if (yMin <= 0 && yMax >= 0) {
    const ay = sy(0)
    g.append(svg('line', { x1: plotX, y1: ay.toFixed(1), x2: plotX + plotW, y2: ay.toFixed(1), stroke: '#2f2f2f', 'stroke-width': 1 }))
  }

  // Axis ticks
  for (let xv = Math.ceil(xMin); xv <= Math.floor(xMax); xv += Math.max(1, Math.ceil((xMax - xMin) / 6))) {
    label(g, sx(xv), plotY + plotH + 13, xv, 'is-muted')
  }
  label(g, 18, plotY + 8, yMax, 'is-muted')
  label(g, 18, plotY + plotH, yMin, 'is-muted')

  const hullSet = new Set(frame.hull.map(l => l.id))
  const poppedSet = new Set(frame.popped)

  // Draw all lines softly
  for (const l of lines) {
    const seg = clipLineToBox(l.m, l.c, xMin, xMax, yMin, yMax)
    if (!seg) continue
    const isPopNow = frame.poppedNow?.id === l.id
    const isPop = poppedSet.has(l.id)
    const isInc = frame.incoming?.id === l.id && frame.phase === 'consider'
    const isInHull = hullSet.has(l.id)
    const attrs = {
      x1: sx(seg[0][0]).toFixed(1),
      y1: sy(seg[0][1]).toFixed(1),
      x2: sx(seg[1][0]).toFixed(1),
      y2: sy(seg[1][1]).toFixed(1),
      stroke: isPopNow ? '#f26b61' : isInc ? '#f3ede0' : isInHull ? '#52525b' : '#2f2f35',
      'stroke-width': isPopNow ? 2 : isInc ? 1.8 : 1
    }
    if (isPop || isPopNow) attrs['stroke-dasharray'] = '4 3'
    g.append(svg('line', attrs))
  }

  // Draw highlighted green lower envelope segments of active hull
  if (frame.hull.length > 0) {
    const breaks = [xMin]
    for (let i = 0; i < frame.hull.length - 1; i++) {
      const ix = chtIntersectX(frame.hull[i], frame.hull[i + 1])
      breaks.push(Math.max(xMin, Math.min(xMax, ix)))
    }
    breaks.push(xMax)
    for (let i = 0; i < frame.hull.length; i++) {
      const l = frame.hull[i]
      const x1 = breaks[i]
      const x2 = breaks[i + 1]
      if (x2 <= x1 + 1e-6) continue
      const seg = clipLineToBox(l.m, l.c, x1, x2, yMin, yMax)
      if (!seg) continue
      const isWinner = frame.phase === 'query' && frame.bestLine?.id === l.id
      g.append(svg('line', {
        x1: sx(seg[0][0]).toFixed(1),
        y1: sy(seg[0][1]).toFixed(1),
        x2: sx(seg[1][0]).toFixed(1),
        y2: sy(seg[1][1]).toFixed(1),
        stroke: '#46c94c',
        'stroke-width': isWinner ? 3.2 : 2.3
      }))
    }
    // Intersection vertices on envelope
    for (let i = 0; i < frame.hull.length - 1; i++) {
      const ix = chtIntersectX(frame.hull[i], frame.hull[i + 1])
      const iy = frame.hull[i].m * ix + frame.hull[i].c
      if (ix >= xMin && ix <= xMax && iy >= yMin && iy <= yMax) {
        g.append(svg('circle', { cx: sx(ix).toFixed(1), cy: sy(iy).toFixed(1), r: 3.5, fill: '#171717', stroke: '#46c94c', 'stroke-width': 1.8 }))
      }
    }
  }

  // Query vertical line and winning point
  if (frame.phase === 'query') {
    const qpx = sx(queryX)
    const qpy = sy(frame.bestVal)
    g.append(svg('line', {
      x1: qpx.toFixed(1), y1: plotY, x2: qpx.toFixed(1), y2: plotY + plotH,
      stroke: '#f3ede0', 'stroke-dasharray': '3 3', 'stroke-width': 1.2
    }))
    if (frame.bestVal >= yMin && frame.bestVal <= yMax) {
      g.append(svg('circle', { cx: qpx.toFixed(1), cy: qpy.toFixed(1), r: 5, fill: '#46c94c', stroke: '#f3ede0', 'stroke-width': 1.6 }))
    }
  }

  // Right pane: Deque hull[]
  const rx = 340
  const rw = 134
  label(g, rx + rw / 2, 13, 'Monotone Deque', 'is-bright')
  lines.forEach((l, idx) => {
    const y = 24 + idx * 28
    const isWin = frame.phase === 'query' && frame.bestLine?.id === l.id
    const isPopNow = frame.poppedNow?.id === l.id
    const isPop = poppedSet.has(l.id)
    const isIn = hullSet.has(l.id)
    const isInc = frame.incoming?.id === l.id && frame.phase === 'consider'
    let cls = 'is-dim'
    if (isWin) cls = 'is-active'
    else if (isPopNow) cls = 'is-bad'
    else if (isInc) cls = 'is-window'
    else if (isIn) cls = 'is-good'
    const tag = isPopNow ? fmtLine(l) + ' ×' : isPop ? fmtLine(l) + ' (pop)' : fmtLine(l)
    cell(g, rx, y, rw, 23, tag, cls)
  })

  const footY = 232
  const foot = frame.phase === 'query'
    ? 'x = ' + queryX + ' → optimal ' + fmtLine(frame.bestLine) + ' = ' + frame.bestVal
    : 'green = active lower envelope · red dashed = dominated popped line'
  label(g, totalW / 2, footY, foot, frame.phase === 'query' || frame.phase === 'pop' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: euler_paths (Hierholzer's Eulerian Path / Circuit) ----
export function parseEulerPath(text) {
  const m = String(text ?? '').trim().match(/^(\d+)\s*:\s*(.+)$/)
  if (!m) return undefined
  const n = Number(m[1])
  if (!Number.isInteger(n) || n < 3 || n > 7) return undefined
  const tokens = m[2].trim().split(/[\s,;]+/).filter(Boolean)
  if (tokens.length < 3 || tokens.length > 10) return undefined
  const edges = []
  const deg = new Array(n).fill(0)
  const adj = Array.from({ length: n }, () => [])
  for (const tok of tokens) {
    const em = tok.match(/^(\d+)-(\d+)$/)
    if (!em) return undefined
    const u = Number(em[1])
    const v = Number(em[2])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v) return undefined
    edges.push([u, v])
    deg[u]++
    deg[v]++
    adj[u].push(v)
    adj[v].push(u)
  }
  const odd = deg.filter(d => d % 2 === 1).length
  if (odd !== 0 && odd !== 2) return undefined
  // Verify all non-isolated vertices lie in one connected component
  const first = deg.findIndex(d => d > 0)
  if (first === -1) return undefined
  const vis = new Array(n).fill(false)
  const q = [first]
  vis[first] = true
  while (q.length) {
    const u = q.shift()
    for (const v of adj[u]) if (!vis[v]) { vis[v] = true; q.push(v) }
  }
  for (let i = 0; i < n; i++) if (deg[i] > 0 && !vis[i]) return undefined
  return { n, edges }
}

export function buildEulerPath(preset) {
  const n = preset.n
  const edges = preset.edges.map(([u, v]) => [u, v])
  const m = edges.length
  const deg = new Array(n).fill(0)
  const adj = Array.from({ length: n }, () => [])
  edges.forEach(([u, v], eid) => {
    deg[u]++
    deg[v]++
    adj[u].push({ to: v, eid })
    adj[v].push({ to: u, eid })
  })
  for (let i = 0; i < n; i++) adj[i].sort((a, b) => a.to - b.to || a.eid - b.eid)

  const oddNodes = []
  for (let i = 0; i < n; i++) if (deg[i] % 2 === 1) oddNodes.push(i)
  const isCircuit = oddNodes.length === 0
  const start = oddNodes.length ? oddNodes[0] : deg.findIndex(d => d > 0)

  // Deterministic circular layout on left pane
  const cx = 152
  const cy = 122
  const rad = 66
  const pos = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]
  })
  const view = { n, edges, deg, oddNodes, isCircuit, start, pos, cx, cy }
  const frames = new Frames()

  const used = new Array(m).fill(false)
  const ptr = new Array(n).fill(0)
  const st = [start]
  const revCircuit = []

  frames.push({
    view,
    phase: 'init',
    used: used.slice(),
    activeEdge: -1,
    activeNode: start,
    st: st.slice(),
    revCircuit: [],
    walk: [],
    vars: { mode: isCircuit ? 'Euler circuit' : 'Euler trail', oddNodes: oddNodes.length ? oddNodes : 'none', start, edgesLeft: m },
    explain: (isCircuit ? 'All vertices have even degree → Euler circuit.' : 'Two odd-degree endpoints (' + oddNodes.join(', ') + ') → Euler trail.') + ' Push start vertex ' + start + ' onto st[].'
  })

  while (st.length > 0) {
    const u = st[st.length - 1]
    while (ptr[u] < adj[u].length && used[adj[u][ptr[u]].eid]) ptr[u]++
    if (ptr[u] < adj[u].length) {
      const { to: v, eid } = adj[u][ptr[u]++]
      used[eid] = true
      st.push(v)
      const left = used.filter(x => !x).length
      frames.push({
        view,
        phase: 'advance',
        used: used.slice(),
        activeEdge: eid,
        activeNode: v,
        st: st.slice(),
        revCircuit: revCircuit.slice(),
        walk: [],
        vars: { at: u, takeEdge: u + '-' + v, push: v, stackLen: st.length, edgesLeft: left },
        explain: 'From st top ' + u + ', consume unused edge ' + u + '–' + v + ' and push ' + v + ' onto st[].'
      })
    } else {
      st.pop()
      revCircuit.push(u)
      frames.push({
        view,
        phase: 'pop',
        used: used.slice(),
        activeEdge: -1,
        activeNode: u,
        st: st.slice(),
        revCircuit: revCircuit.slice(),
        walk: [],
        vars: { stuckAt: u, popToCircuit: u, circuitLen: revCircuit.length, stackLen: st.length },
        explain: 'Vertex ' + u + ' has no unused incident edges: pop ' + u + ' from st[] and append to circuit[] (backtracking splices side loops).'
      })
    }
  }

  const walk = revCircuit.slice().reverse()
  frames.push({
    view,
    phase: 'done',
    used: used.slice(),
    activeEdge: -1,
    activeNode: walk[walk.length - 1],
    st: [],
    revCircuit: revCircuit.slice(),
    walk: walk.slice(),
    vars: { mode: isCircuit ? 'circuit' : 'trail', edgesUsed: m + '/' + m, walk: walk.join('→') },
    explain: 'Reverse circuit[] to obtain the final Eulerian ' + (isCircuit ? 'circuit' : 'trail') + ' visiting all ' + m + ' edges once: ' + walk.join(' → ') + '.'
  })

  return {
    frames: frames.list,
    summary: (isCircuit ? 'circuit ' : 'trail ') + walk.join('→'),
    walk,
    isCircuit,
    start,
    edges,
    edgeCount: m
  }
}

export function renderEulerPath(g, frame) {
  const { n, edges, deg, oddNodes, pos } = frame.view
  const totalW = 484
  const oddSet = new Set(oddNodes)

  label(g, 152, 14, 'Eulerian Graph (Hierholzer DFS)', 'is-muted')

  // Group parallel edges for gentle curved separation if present
  const pairCount = new Map()
  const pairSeen = new Map()
  for (const [u, v] of edges) {
    const key = Math.min(u, v) + '-' + Math.max(u, v)
    pairCount.set(key, (pairCount.get(key) ?? 0) + 1)
  }

  edges.forEach(([u, v], eid) => {
    const key = Math.min(u, v) + '-' + Math.max(u, v)
    const total = pairCount.get(key)
    const idx = pairSeen.get(key) ?? 0
    pairSeen.set(key, idx + 1)
    const [x1, y1] = pos[u]
    const [x2, y2] = pos[v]
    const isAct = frame.activeEdge === eid
    const isUsed = frame.used[eid]
    const stroke = isAct ? '#f3ede0' : isUsed ? '#46c94c' : '#52525b'
    const sw = isAct ? 3 : isUsed ? 2.1 : 1.3
    if (total === 1) {
      g.append(svg('line', {
        x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1),
        stroke, 'stroke-width': sw, ...(isUsed || isAct ? {} : { 'stroke-dasharray': '4 3' })
      }))
    } else {
      const mx = (x1 + x2) / 2
      const my = (y1 + y2) / 2
      const dx = x2 - x1
      const dy = y2 - y1
      const len = Math.max(1, Math.hypot(dx, dy))
      const bend = (idx - (total - 1) / 2) * 26
      const qx = mx - (dy / len) * bend
      const qy = my + (dx / len) * bend
      g.append(svg('path', {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        fill: 'none', stroke, 'stroke-width': sw
      }))
    }
  })

  // Vertices
  const stTop = frame.st.length ? frame.st[frame.st.length - 1] : -1
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isTop = i === stTop || (frame.phase === 'pop' && i === frame.activeNode)
    const isOdd = oddSet.has(i)
    const cls = isTop ? ' is-active' : isOdd ? ' is-bad' : frame.phase === 'done' ? ' is-good' : ''
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 13, class: 'viz-node' + cls }))
    label(g, x, y + 3.5, i, 'is-bright')
    // Push degree badge outward from graph center
    const gCx = frame.view.cx ?? 152
    const gCy = frame.view.cy ?? 122
    const dx = x - gCx
    const dy = y - gCy
    const dist = Math.max(1, Math.hypot(dx, dy))
    const bx = x + (dx / dist) * 25
    const by = y + (dy / dist) * 23 + 3
    label(g, bx, by, 'd=' + deg[i], isOdd ? 'is-bad' : 'is-muted')
  }

  // Right pane: DFS stack st[] and popped circuit[]
  g.append(svg('line', { x1: 304, y1: 10, x2: 304, y2: 214, stroke: '#2f2f2f', 'stroke-width': 1 }))
  const rx = 316
  const drawChipGrid = (items, title, topY, activeLast, clsDefault) => {
    label(g, rx + 76, topY, title, 'is-bright')
    if (!items.length) {
      cell(g, rx + 46, topY + 8, 60, 22, 'empty', 'is-dim')
      return
    }
    const perRow = 5
    items.forEach((v, idx) => {
      const col = idx % perRow
      const row = Math.floor(idx / perRow)
      const isLast = activeLast && idx === items.length - 1
      cell(g, rx + col * 31, topY + 8 + row * 26, 27, 22, v, isLast ? 'is-active' : clsDefault)
    })
  }
  drawChipGrid(frame.st, 'DFS stack st[]', 16, true, 'is-window')
  drawChipGrid(frame.revCircuit, 'Popped circuit[]', 112, frame.phase === 'pop', 'is-good')

  const footY = 230
  const foot = frame.phase === 'done'
    ? 'final walk (reversed): ' + frame.walk.join(' → ')
    : 'green solid = consumed edge · dashed = unused · red node = odd degree'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: offline_dynamic_connectivity (Time Segment Tree + Rollback DSU) ----
export function parseOfflineDynConn(text) {
  const m = String(text ?? '').trim().match(/^(\d+)\s*:\s*(.+)$/)
  if (!m) return undefined
  const n = Number(m[1])
  if (!Number.isInteger(n) || n < 3 || n > 6) return undefined
  const tokens = m[2].trim().split(/[\s,;]+/).filter(Boolean)
  if (tokens.length < 1 || tokens.length > 6) return undefined
  const edges = []
  for (const tok of tokens) {
    const em = tok.match(/^(\d+)-(\d+)@(\d+)\.\.(\d+)$/)
    if (!em) return undefined
    const u = Number(em[1])
    const v = Number(em[2])
    const l = Number(em[3])
    const r = Number(em[4])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v) return undefined
    if (l < 0 || r > 3 || l > r) return undefined
    edges.push([u, v, l, r])
  }
  return { n, q: 4, edges }
}

export function buildOfflineDynConn(preset) {
  const n = preset.n
  const q = preset.q ?? 4
  const edges = preset.edges.map(([u, v, l, r]) => [u, v, l, r])
  const buckets = Array.from({ length: 8 }, () => [])

  const placeEdge = (node, nl, nr, ql, qr, uv) => {
    if (ql > nr || qr < nl) return
    if (ql <= nl && nr <= qr) {
      buckets[node].push(uv)
      return
    }
    const mid = (nl + nr) >> 1
    placeEdge(node * 2, nl, mid, ql, qr, uv)
    placeEdge(node * 2 + 1, mid + 1, nr, ql, qr, uv)
  }
  for (const [u, v, l, r] of edges) placeEdge(1, 0, q - 1, l, r, [u, v])

  const view = { n, q, edges, buckets: buckets.map(b => b.map(e => e.slice())) }
  const frames = new Frames()

  const parent = Array.from({ length: n }, (_, i) => i)
  const sz = new Array(n).fill(1)
  let comps = n
  const history = []
  const answers = new Array(q).fill(null)

  const find = x => {
    let cur = x
    while (parent[cur] !== cur) cur = parent[cur]
    return cur
  }
  const snapHistory = () => history.map(h => ({ ...h, edge: h.edge.slice() }))

  frames.push({
    view,
    phase: 'init',
    activeNode: 0,
    comps,
    parent: parent.slice(),
    history: [],
    answers: answers.slice(),
    mergedNow: [],
    undoneNow: [],
    vars: { nodes: n, queries: q, edges: edges.length, comps },
    explain: 'Place each edge lifetime [l, r] into O(log Q) time-segment-tree nodes, then DFS with Rollback DSU (union-by-size, no path compression).'
  })

  const dfs = (node, nl, nr) => {
    const snap = history.length
    const mergedNow = []
    const skippedNow = []
    for (const [u, v] of buckets[node]) {
      let ru = find(u)
      let rv = find(v)
      if (ru === rv) {
        skippedNow.push([u, v])
        continue
      }
      if (sz[ru] < sz[rv]) { const tmp = ru; ru = rv; rv = tmp }
      history.push({ child: rv, big: ru, prevSz: sz[ru], edge: [u, v] })
      parent[rv] = ru
      sz[ru] += sz[rv]
      comps--
      mergedNow.push([u, v])
    }

    const rng = nl === nr ? '[' + nl + ']' : '[' + nl + '..' + nr + ']'
    const mergeDesc = mergedNow.length
      ? 'merge ' + mergedNow.map(([u, v]) => u + '–' + v).join(', ')
      : skippedNow.length
        ? 'cycle edge ' + skippedNow.map(([u, v]) => u + '–' + v).join(', ') + ' (no-op)'
        : 'no edges in bucket'

    frames.push({
      view,
      phase: 'enter',
      activeNode: node,
      range: [nl, nr],
      comps,
      parent: parent.slice(),
      history: snapHistory(),
      answers: answers.slice(),
      mergedNow: mergedNow.map(e => e.slice()),
      undoneNow: [],
      vars: { node: rng, action: 'enter', pushed: mergedNow.length, stackSize: history.length, comps },
      explain: 'Enter time node ' + rng + ': ' + mergeDesc + ' → rollback stack size = ' + history.length + ', components = ' + comps + '.'
    })

    if (nl === nr) {
      answers[nl] = comps
      frames.push({
        view,
        phase: 'answer',
        activeNode: node,
        range: [nl, nr],
        comps,
        parent: parent.slice(),
        history: snapHistory(),
        answers: answers.slice(),
        mergedNow: [],
        undoneNow: [],
        vars: { timestamp: 't=' + nl, components: comps, stackSize: history.length },
        explain: 'Leaf timestamp t = ' + nl + ': all edges alive at t=' + nl + ' are merged in DSU → answer[' + nl + '] = ' + comps + ' component(s).'
      })
    } else {
      const mid = (nl + nr) >> 1
      dfs(node * 2, nl, mid)
      dfs(node * 2 + 1, mid + 1, nr)
    }

    const undoneNow = []
    while (history.length > snap) {
      const rec = history.pop()
      parent[rec.child] = rec.child
      sz[rec.big] = rec.prevSz
      comps++
      undoneNow.push(rec.edge.slice())
    }
    if (undoneNow.length > 0) {
      frames.push({
        view,
        phase: 'rollback',
        activeNode: node,
        range: [nl, nr],
        comps,
        parent: parent.slice(),
        history: snapHistory(),
        answers: answers.slice(),
        mergedNow: [],
        undoneNow,
        vars: { exitNode: rng, undone: undoneNow.map(([u, v]) => u + '-' + v).join(','), stackSize: history.length, comps },
        explain: 'Exit time node ' + rng + ': pop ' + undoneNow.length + ' merge(s) (' + undoneNow.map(([u, v]) => u + '–' + v).join(', ') + ') off rollback stack → components restored to ' + comps + '.'
      })
    }
  }

  dfs(1, 0, q - 1)

  frames.push({
    view,
    phase: 'done',
    activeNode: 0,
    comps,
    parent: parent.slice(),
    history: [],
    answers: answers.slice(),
    mergedNow: [],
    undoneNow: [],
    vars: { answers: answers.slice(), finalComps: comps, stackSize: 0 },
    explain: 'DFS complete and DSU cleanly rolled back to ' + n + ' isolated nodes: component counts for t = 0..3 are [' + answers.join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: 'comps [' + answers.join(', ') + ']',
    answers,
    n,
    q,
    edges,
    buckets: view.buckets
  }
}

export function renderOfflineDynConn(g, frame) {
  const { n, buckets } = frame.view
  const totalW = 488

  // Top: 7-node Time Segment Tree over t = 0..3
  label(g, totalW / 2, 13, 'Time Segment Tree (edge lifetimes [l, r] over t = 0..3)', 'is-muted')
  const nodeLayout = {
    1: { cx: 244, y: 20, w: 142, label: '[0..3]' },
    2: { cx: 126, y: 68, w: 132, label: '[0..1]' },
    3: { cx: 362, y: 68, w: 132, label: '[2..3]' },
    4: { cx: 66, y: 116, w: 108, label: '[0]', leaf: 0 },
    5: { cx: 184, y: 116, w: 108, label: '[1]', leaf: 1 },
    6: { cx: 304, y: 116, w: 108, label: '[2]', leaf: 2 },
    7: { cx: 422, y: 116, w: 108, label: '[3]', leaf: 3 }
  }
  const boxH = 32

  // Tree connectors
  for (const [p, c] of [[1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]]) {
    const pn = nodeLayout[p]
    const cn = nodeLayout[c]
    const isAct = frame.activeNode === c || frame.activeNode === p
    g.append(svg('line', {
      x1: pn.cx, y1: pn.y + boxH, x2: cn.cx, y2: cn.y,
      stroke: isAct ? '#46c94c' : '#3f3f46', 'stroke-width': isAct ? 1.8 : 1.2
    }))
  }

  for (let id = 1; id <= 7; id++) {
    const nd = nodeLayout[id]
    const edgeTags = buckets[id].map(([u, v]) => u + '-' + v)
    const maxDirect = nd.w >= 132 ? 3 : 2
    const tagStr = !edgeTags.length
      ? '∅'
      : edgeTags.length <= maxDirect
        ? edgeTags.join(',')
        : edgeTags.slice(0, maxDirect).join(',') + ' +' + (edgeTags.length - maxDirect)
    const isAct = frame.activeNode === id
    let cls = edgeTags.length ? 'is-alt' : 'is-dim'
    if (isAct) cls = frame.phase === 'rollback' ? 'is-bad' : 'is-active'
    else if (nd.leaf !== undefined && frame.answers[nd.leaf] !== null) cls = 'is-good'
    const boxX = nd.cx - nd.w / 2
    const group = svg('g', { class: 'viz-cell ' + cls })
    group.append(
      svg('rect', { x: boxX, y: nd.y, width: nd.w, height: boxH, class: 'viz-rect' }),
      svg('text', { x: nd.cx, y: nd.y + 11, class: 'viz-label' + (isAct ? ' is-bright' : ''), 'text-anchor': 'middle' }, nd.label),
      svg('text', { x: nd.cx, y: nd.y + 23, class: 'viz-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, tagStr)
    )
    g.append(group)
    if (nd.leaf !== undefined && frame.answers[nd.leaf] !== null) {
      label(g, nd.cx, nd.y + boxH + 11, 'ans=' + frame.answers[nd.leaf], frame.activeNode === id ? 'is-bright' : 'is-good')
    }
  }

  // Divider
  g.append(svg('line', { x1: 12, y1: 168, x2: totalW - 12, y2: 168, stroke: '#2f2f2f', 'stroke-width': 1 }))

  // Bottom-Left: Live Rollback DSU Graph
  label(g, 126, 182, 'Live Rollback DSU (comps = ' + frame.comps + ')', 'is-bright')
  const gCx = 126
  const gCy = 220
  const rx = 86
  const ry = 26
  const nodePos = Array.from({ length: n }, (_, i) => {
    const ang = Math.PI + (Math.PI * 2 * i) / n
    return [gCx + Math.cos(ang) * rx, gCy + Math.sin(ang) * ry]
  })

  for (const [u, v] of frame.undoneNow ?? []) {
    const [x1, y1] = nodePos[u]
    const [x2, y2] = nodePos[v]
    g.append(svg('line', {
      x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1),
      stroke: '#f26b61', 'stroke-width': 2.2, 'stroke-dasharray': '4 3'
    }))
  }
  for (const h of frame.history) {
    const [u, v] = h.edge
    const [x1, y1] = nodePos[u]
    const [x2, y2] = nodePos[v]
    g.append(svg('line', {
      x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1),
      stroke: '#46c94c', 'stroke-width': 2.2
    }))
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = nodePos[i]
    const isRoot = frame.parent[i] === i
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 11, class: 'viz-node' + (isRoot ? ' is-good' : '') }))
    label(g, x, y + 3.5, i, 'is-bright')
  }

  // Bottom-Right: Rollback Stack
  g.append(svg('line', { x1: 248, y1: 172, x2: 248, y2: 256, stroke: '#2f2f2f', 'stroke-width': 1 }))
  label(g, 368, 182, 'Rollback Stack (history[])', 'is-bright')
  if (!frame.history.length && !(frame.undoneNow?.length)) {
    cell(g, 326, 200, 84, 24, 'empty', 'is-dim')
  } else {
    const items = [
      ...frame.history.map(h => ({ txt: h.edge[0] + '–' + h.edge[1], cls: 'is-good' })),
      ...(frame.undoneNow ?? []).map(([u, v]) => ({ txt: 'undo ' + u + '-' + v, cls: 'is-bad' }))
    ]
    items.slice(0, 6).forEach((it, idx) => {
      const col = idx % 3
      const row = Math.floor(idx / 3)
      cell(g, 260 + col * 72, 194 + row * 28, 66, 23, it.txt, it.cls)
    })
  }

  const footY = 270
  const ansStr = frame.answers.map((v, i) => 't' + i + ':' + (v === null ? '?' : v)).join(' · ')
  label(g, totalW / 2, footY, ansStr, frame.phase === 'done' || frame.phase === 'answer' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: divisor_block_sums (Harmonic Floor Blocks O(sqrt(n))) ----
export function parseDivisorBlocks(text) {
  const nums = (String(text ?? '').match(/-?\d+/g) ?? []).map(Number)
  if (nums.length !== 1 || !Number.isInteger(nums[0])) return undefined
  const n = nums[0]
  if (n < 4 || n > 60) return undefined
  return { n }
}

export function buildDivisorBlocks(preset) {
  const n = preset.n
  const vals = Array.from({ length: n }, (_, i) => Math.floor(n / (i + 1)))
  const view = { n, vals }
  const frames = new Frames()
  const blocks = []

  frames.push({
    view,
    phase: 'init',
    blocks: [],
    activeBlock: null,
    runningSum: 0,
    vars: { n, maxBlocksBound: '≤' + Math.floor(2 * Math.sqrt(n)), l: 1, sum: 0 },
    explain: 'Compute ∑⌊' + n + '/i⌋ for i=1..' + n + ' by jumping across constant-quotient blocks [l, r] where q = ⌊n/l⌋ and r = ⌊n/q⌋.'
  })

  let l = 1
  let runningSum = 0
  while (l <= n) {
    const q = Math.floor(n / l)
    const r = Math.floor(n / q)
    const width = r - l + 1
    const contrib = width * q
    runningSum += contrib
    const blk = { l, r, q, width, contrib, runningSum }
    blocks.push(blk)
    const nextL = r + 1
    frames.push({
      view,
      phase: 'block',
      blocks: blocks.map(b => ({ ...b })),
      activeBlock: { ...blk },
      runningSum,
      vars: { block: `[${l}..${r}]`, q, width, contrib: `${width}×${q}=${contrib}`, sum: runningSum, nextL: nextL <= n ? nextL : 'done' },
      explain: 'Block [' + l + '..' + r + ']: q = ⌊' + n + '/' + l + '⌋ = ' + q + ', r = ⌊' + n + '/' + q + '⌋ = ' + r + '. Add (' + width + ' × ' + q + ') = ' + contrib + ' → sum = ' + runningSum + ', jump l → ' + nextL + '.'
    })
    l = nextL
  }

  frames.push({
    view,
    phase: 'done',
    blocks: blocks.map(b => ({ ...b })),
    activeBlock: null,
    runningSum,
    vars: { n, totalSum: runningSum, blocksUsed: blocks.length, naiveSteps: n },
    explain: 'Done: ∑_{i=1}^{' + n + '} ⌊' + n + '/i⌋ = ' + runningSum + ' computed in only ' + blocks.length + ' harmonic block jumps (≤ 2√' + n + ' = ' + (2 * Math.sqrt(n)).toFixed(1) + ').'
  })

  return {
    frames: frames.list,
    summary: 'sum = ' + runningSum + ' (' + blocks.length + ' blocks)',
    n,
    total: runningSum,
    blocks
  }
}

export function renderDivisorBlocks(g, frame) {
  const { n, vals } = frame.view
  const totalW = 480
  const chartX = 36
  const chartY = 26
  const chartW = 428
  const chartH = 138
  const baseY = chartY + chartH

  label(g, totalW / 2, 14, 'Hyperbola y = ⌊' + n + ' / i⌋ partitioned into constant-quotient blocks', 'is-muted')
  g.append(svg('rect', { x: chartX, y: chartY, width: chartW, height: chartH, fill: '#171717', stroke: '#3f3f46', 'stroke-width': 1 }))
  label(g, 20, chartY + 8, n, 'is-muted')
  label(g, 20, baseY, 0, 'is-muted')

  const doneCount = frame.blocks.length - (frame.activeBlock ? 1 : 0)
  const completedEnd = doneCount > 0 ? frame.blocks[doneCount - 1].r : 0
  const act = frame.activeBlock
  const barStep = chartW / n
  const barW = Math.max(2, barStep - (n > 32 ? 1 : 2))

  // Draw bars i = 1..n
  for (let i = 1; i <= n; i++) {
    const v = vals[i - 1]
    const h = Math.max(5, Math.round((v / n) * (chartH - 14)))
    const x = chartX + (i - 1) * barStep + (barStep - barW) / 2
    const y = baseY - h
    const inAct = act && i >= act.l && i <= act.r
    const inDone = frame.phase === 'done' || i <= completedEnd
    const fill = inAct ? '#157a1a' : inDone ? '#1e3a22' : '#202020'
    const stroke = inAct ? '#46c94c' : inDone ? '#46c94c' : '#3f3f46'
    g.append(svg('rect', {
      x: x.toFixed(1), y: y.toFixed(1), width: barW.toFixed(1), height: h,
      fill, stroke, 'stroke-width': inAct ? 1.5 : 0.9
    }))
  }

  // Highlight active block outline and label
  if (act) {
    const bx1 = chartX + (act.l - 1) * barStep
    const bx2 = chartX + act.r * barStep
    const bh = Math.max(5, Math.round((act.q / n) * (chartH - 14)))
    const by = baseY - bh
    g.append(svg('rect', {
      x: bx1.toFixed(1), y: by.toFixed(1), width: Math.max(4, bx2 - bx1).toFixed(1), height: bh,
      fill: 'none', stroke: '#46c94c', 'stroke-width': 2
    }))
    const tagX = Math.max(chartX + 44, Math.min(chartX + chartW - 44, (bx1 + bx2) / 2))
    const tagY = Math.max(chartY + 13, by - 6)
    label(g, tagX, tagY, `[${act.l}..${act.r}] q=${act.q}`, 'is-bright')
  }

  // Clean non-overlapping x-axis tick labels
  const tickPts = [{ i: 1, txt: '1' }, { i: n, txt: String(n) }]
  if (act) {
    tickPts.push({ i: act.l, txt: 'l=' + act.l, bright: true })
    if (act.r !== act.l) tickPts.push({ i: act.r, txt: 'r=' + act.r, bright: true })
  }
  const placedTicks = []
  for (const tk of tickPts.sort((a, b) => (b.bright ? 1 : 0) - (a.bright ? 1 : 0))) {
    const tx = chartX + (tk.i - 0.5) * barStep
    if (placedTicks.some(px => Math.abs(px - tx) < 26)) continue
    placedTicks.push(tx)
    label(g, Math.max(chartX + 10, Math.min(chartX + chartW - 10, tx)), baseY + 13, tk.txt, tk.bright ? 'is-good' : 'is-muted')
  }

  // Summary stat strip
  const boxY = 190
  const stats = act
    ? [
        ['block', `[${act.l}..${act.r}]`, 'is-active', 108],
        ['q = ⌊n/l⌋', act.q, 'is-good', 98],
        ['add', `${act.width}×${act.q}=${act.contrib}`, 'is-good', 124],
        ['sum', frame.runningSum, 'is-window', 105]
      ]
    : [
        ['blocks', frame.blocks.length, 'is-good', 108],
        ['bound', '≤' + Math.floor(2 * Math.sqrt(n)), 'is-alt', 98],
        ['n', n, 'is-alt', 124],
        ['total sum', frame.runningSum, frame.phase === 'done' ? 'is-active' : 'is-alt', 105]
      ]
  let sx = 12
  stats.forEach(([k, v, cls, w]) => {
    cell(g, sx, boxY, w, 24, k + ': ' + v, cls)
    sx += w + 7
  })

  const footY = 232
  const foot = frame.phase === 'done'
    ? '∑ ⌊' + n + '/i⌋ = ' + frame.runningSum + ' in ' + frame.blocks.length + ' blocks (O(√n))'
    : 'each jump sets r = ⌊n / q⌋ then advances l ← r + 1'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-bright' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: sprague_grundy (Grundy mex + Multi-Pile XOR) ----
export function parseSpragueGrundy(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const rawMoves = splitNumbers(parts[0])
  const piles = splitNumbers(parts[1])
  if (!rawMoves.length || rawMoves.length > 4 || rawMoves.some(v => !Number.isInteger(v) || v < 1 || v > 6)) return undefined
  if (piles.length < 2 || piles.length > 4 || piles.some(v => !Number.isInteger(v) || v < 0 || v > 11)) return undefined
  const moves = [...new Set(rawMoves)].sort((a, b) => a - b)
  const n = Math.max(6, ...piles)
  return { n, moves, piles }
}

export function buildSpragueGrundy(preset) {
  const moves = [...new Set(preset.moves)].sort((a, b) => a - b)
  const piles = preset.piles.slice()
  const n = Math.max(preset.n ?? 0, ...piles)
  const view = { n, moves, piles }
  const frames = new Frames()

  const gArr = new Array(n + 1).fill(null)
  gArr[0] = 0

  frames.push({
    view,
    phase: 'init',
    x: 0,
    g: gArr.slice(),
    reached: [],
    mex: 0,
    vars: { moves: '{' + moves.join(',') + '}', piles, 'g[0]': 0 },
    explain: 'Subtraction game with allowed moves {' + moves.join(', ') + '}: base terminal state has no moves so g[0] = mex(∅) = 0.'
  })

  for (let x = 1; x <= n; x++) {
    const reached = []
    const seen = new Set()
    for (const m of moves) {
      if (x - m >= 0) {
        reached.push({ from: x - m, move: m, val: gArr[x - m] })
        seen.add(gArr[x - m])
      }
    }
    let mex = 0
    while (seen.has(mex)) mex++
    gArr[x] = mex
    const reachedVals = [...seen].sort((a, b) => a - b)
    frames.push({
      view,
      phase: 'mex',
      x,
      g: gArr.slice(),
      reached,
      reachedVals,
      mex,
      vars: { state: x, transitions: reached.map(r => r.from + '(g=' + r.val + ')').join(' '), 'mex': mex, ['g[' + x + ']']: mex },
      explain: 'State x = ' + x + ': reachable g-values from {' + reached.map(r => x + '−' + r.move + '=' + r.from).join(', ') + '} form {' + reachedVals.join(', ') + '} → g[' + x + '] = mex = ' + mex + '.'
    })
  }

  const pileGrundy = piles.map(p => gArr[p])
  const xorSum = pileGrundy.reduce((a, b) => a ^ b, 0)
  const firstWins = xorSum !== 0

  frames.push({
    view,
    phase: 'done',
    x: -1,
    g: gArr.slice(),
    reached: [],
    pileGrundy,
    xorSum,
    firstWins,
    vars: { piles, pileGrundy, xor: pileGrundy.join(' ⊕ ') + ' = ' + xorSum, winner: firstWins ? 'First player' : 'Second player' },
    explain: 'Multi-pile Nim-sum: ' + piles.map((p, i) => 'g[' + p + ']=' + pileGrundy[i]).join(' ⊕ ') + ' = ' + xorSum + ' → ' + (firstWins ? 'XOR ≠ 0, First player wins!' : 'XOR = 0, Second player wins!')
  })

  return {
    frames: frames.list,
    summary: (firstWins ? 'First wins' : 'Second wins') + ' (XOR=' + xorSum + ')',
    g: gArr.slice(),
    moves,
    piles,
    pileGrundy,
    xorSum,
    firstWins
  }
}

export function renderSpragueGrundy(g, frame) {
  const { n, moves, piles } = frame.view
  const totalW = 484
  const count = n + 1
  const stride = Math.min(38, Math.floor(452 / count))
  const cw = stride - 4
  const startX = Math.round((totalW - (count * stride - 4)) / 2)
  const topY = 56

  label(g, totalW / 2, 14, 'Grundy table g[0..' + n + '] · moves {' + moves.join(', ') + '}', 'is-muted')

  // Upward jump arcs from x - m to x during mex step
  if (frame.phase === 'mex') {
    const tx = startX + frame.x * stride + cw / 2
    frame.reached.forEach((r, idx) => {
      const fx = startX + r.from * stride + cw / 2
      const mx = (fx + tx) / 2
      const lift = 18 + idx * 8
      g.append(svg('path', {
        d: `M ${fx.toFixed(1)} ${topY} Q ${mx.toFixed(1)} ${(topY - lift).toFixed(1)} ${tx.toFixed(1)} ${topY}`,
        fill: 'none', stroke: '#f26b61', 'stroke-width': 1.5
      }))
    })
  }

  const reachedFrom = new Set((frame.reached ?? []).map(r => r.from))
  const pileSet = new Set(frame.phase === 'done' ? piles : [])
  for (let i = 0; i <= n; i++) {
    const x = startX + i * stride
    const val = frame.g[i]
    let cls = val === null ? 'is-dim' : val === 0 ? 'is-alt' : 'is-good'
    if (frame.phase === 'mex' && i === frame.x) cls = 'is-active'
    else if (frame.phase === 'mex' && reachedFrom.has(i)) cls = 'is-bad'
    else if (frame.phase === 'done' && pileSet.has(i)) cls = 'is-active'
    cell(g, x, topY, cw, 26, val === null ? '·' : val, cls)
    label(g, x + cw / 2, topY + 38, i, i === frame.x || pileSet.has(i) ? 'is-bright' : 'is-muted')
  }

  // Middle strip: mex reached-set OR multi-pile XOR verdict
  const midY = 122
  if (frame.phase === 'done') {
    label(g, totalW / 2, midY - 6, 'Sprague-Grundy Theorem: multi-pile XOR', 'is-bright')
    const boxW = 72
    const gap = 24
    const pTotalW = piles.length * boxW + (piles.length - 1) * gap + 96
    let curX = Math.max(12, Math.round((totalW - pTotalW) / 2))
    piles.forEach((p, idx) => {
      cell(g, curX, midY + 4, boxW, 26, 'g[' + p + '] = ' + frame.pileGrundy[idx], 'is-window')
      curX += boxW
      if (idx < piles.length - 1) {
        label(g, curX + gap / 2, midY + 21, '⊕', 'is-bright')
        curX += gap
      }
    })
    label(g, curX + 12, midY + 21, '=', 'is-bright')
    cell(g, curX + 24, midY + 4, 72, 26, 'XOR = ' + frame.xorSum, frame.firstWins ? 'is-active' : 'is-bad')
  } else {
    const maxSlot = Math.max(4, (frame.mex ?? 0) + 1)
    label(g, totalW / 2, midY - 6, 'mex candidate strip (smallest non-negative integer NOT reached)', 'is-muted')
    const sw = 48
    const sStride = 56
    const sx0 = Math.round((totalW - (maxSlot * sStride - 8)) / 2)
    const seenSet = new Set(frame.reachedVals ?? [])
    for (let k = 0; k < maxSlot; k++) {
      const sx = sx0 + k * sStride
      const isMex = frame.phase === 'mex' && k === frame.mex
      const isSeen = seenSet.has(k)
      const cls = isMex ? 'is-active' : isSeen ? 'is-bad' : 'is-dim'
      cell(g, sx, midY + 4, sw, 26, k, cls)
      label(g, sx + sw / 2, midY + 42, isMex ? 'mex' : isSeen ? 'hit' : '', isMex ? 'is-good' : 'is-bad')
    }
  }

  const footY = 186
  const foot = frame.phase === 'done'
    ? (frame.firstWins ? 'XOR ≠ 0 → First player has a winning move' : 'XOR = 0 → Second player wins (all moves lead to XOR ≠ 0)')
    : 'red arcs = reachable states x − m · green cell = mex(reached)'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (frame.firstWins ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: set_and_tree_hashing (Rooted Tree Hashing & Isomorphism) ----
function validateRootedTree(arr) {
  if (!arr || arr.length < 3 || arr.length > 8) return false
  if (arr[0] !== -1) return false
  const n = arr.length
  for (let i = 1; i < n; i++) {
    if (!Number.isInteger(arr[i]) || arr[i] < 0 || arr[i] >= n || arr[i] === i) return false
  }
  for (let i = 1; i < n; i++) {
    let cur = i
    let steps = 0
    while (cur !== 0 && steps < n) { cur = arr[cur]; steps++ }
    if (cur !== 0) return false
  }
  return true
}

export function parseTreeHash(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const t1 = splitNumbers(parts[0])
  const t2 = splitNumbers(parts[1])
  if (!validateRootedTree(t1) || !validateRootedTree(t2)) return undefined
  return { t1, t2 }
}

const MASK64 = (1n << 64n) - 1n
function splitmix64(x) {
  let z = (BigInt.asUintN(64, x) + 0x9e3779b97f4a7c15n) & MASK64
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64
  return (z ^ (z >> 31n)) & MASK64
}

function hashRootedTree(parent) {
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)
  const height = new Array(n).fill(0)
  const bigHash = new Array(n).fill(0n)
  const leafHash = splitmix64(0x1337c0de5eed1234n)

  const dfs = u => {
    if (!children[u].length) {
      height[u] = 0
      bigHash[u] = leafHash
      return
    }
    let maxH = 0
    const chHashes = []
    for (const c of children[u]) {
      dfs(c)
      if (height[c] + 1 > maxH) maxH = height[c] + 1
      chHashes.push(bigHash[c])
    }
    chHashes.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    let acc = (0x243f6a8885a308d3n ^ BigInt(chHashes.length)) & MASK64
    for (const h of chHashes) {
      acc = splitmix64((acc * 0x517cc1b727220a95n + splitmix64(h)) & MASK64)
    }
    height[u] = maxH
    bigHash[u] = acc
  }
  dfs(0)

  const hex = bigHash.map(h => h.toString(16).padStart(16, '0'))
  const short = hex.map(s => s.slice(0, 4))
  return { children, height, hex, short }
}

function layoutSmallTree(parent, boxX, boxW) {
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)
  const depth = new Array(n).fill(0)
  const slot = new Array(n).fill(0)
  let leaves = 0
  const place = (u, d) => {
    depth[u] = d
    if (!children[u].length) {
      slot[u] = leaves++
      return slot[u]
    }
    const cs = children[u].map(c => place(c, d + 1))
    slot[u] = (cs[0] + cs[cs.length - 1]) / 2
    return slot[u]
  }
  place(0, 0)
  const maxD = Math.max(1, ...depth)
  const xGap = leaves > 1 ? Math.min(46, Math.floor((boxW - 44) / (leaves - 1))) : 0
  const yGap = Math.max(40, Math.min(48, Math.floor(146 / maxD)))
  const startX = leaves > 1 ? Math.round(boxX + (boxW - (leaves - 1) * xGap) / 2) : boxX + boxW / 2
  const pos = Array.from({ length: n }, (_, i) => [startX + slot[i] * xGap, 34 + depth[i] * yGap])
  return { pos, maxY: 34 + maxD * yGap + 32 }
}

export function buildTreeHash(preset) {
  const t1 = preset.t1.slice()
  const t2 = preset.t2.slice()
  const r1 = hashRootedTree(t1)
  const r2 = hashRootedTree(t2)
  const lay1 = layoutSmallTree(t1, 10, 222)
  const lay2 = layoutSmallTree(t2, 248, 222)
  const maxH = Math.max(...r1.height, ...r2.height)
  const isomorphic = r1.hex[0] === r2.hex[0]

  const view = { t1, t2, r1, r2, pos1: lay1.pos, pos2: lay2.pos, maxY: Math.max(lay1.maxY, lay2.maxY) }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    revealedH: -1,
    activeH: -1,
    vars: { n1: t1.length, n2: t2.length, maxHeight: maxH },
    explain: 'Bottom-up rooted tree hashing: sort each node’s child hashes and fold with splitmix64 so child order never affects the canonical digest.'
  })

  for (let ht = 0; ht <= maxH; ht++) {
    const aNodes = []
    const bNodes = []
    r1.height.forEach((h, i) => { if (h === ht) aNodes.push(i) })
    r2.height.forEach((h, i) => { if (h === ht) bNodes.push(i) })
    const sharedCount = aNodes.filter(u => r2.hex.includes(r1.hex[u])).length
    frames.push({
      view,
      phase: ht === 0 ? 'leaves' : 'internal',
      revealedH: ht,
      activeH: ht,
      vars: { height: ht, treeANodes: aNodes, treeBNodes: bNodes, matchedDigests: sharedCount },
      explain: ht === 0
        ? 'Height 0 (leaves): every leaf receives identical canonical hash ' + r1.short[aNodes[0]] + ' across both trees.'
        : 'Height ' + ht + ' internal nodes: sort child hashes and fold via splitmix64 — identical subtree shapes produce identical digests regardless of child order.'
    })
  }

  frames.push({
    view,
    phase: 'done',
    revealedH: maxH,
    activeH: -1,
    isomorphic,
    vars: { rootA: r1.short[0], rootB: r2.short[0], isomorphic: isomorphic ? 'YES' : 'NO' },
    explain: isomorphic
      ? 'Root hashes match (' + r1.short[0] + ' = ' + r2.short[0] + '): Tree A and Tree B are rooted-isomorphic!'
      : 'Root hashes differ (' + r1.short[0] + ' ≠ ' + r2.short[0] + '): Tree A and Tree B are NOT rooted-isomorphic.'
  })

  return {
    frames: frames.list,
    summary: (isomorphic ? 'isomorphic' : 'not isomorphic') + ' (' + r1.short[0] + (isomorphic ? '=' : '≠') + r2.short[0] + ')',
    hash1: r1.hex.slice(),
    hash2: r2.hex.slice(),
    rootHash1: r1.hex[0],
    rootHash2: r2.hex[0],
    isomorphic
  }
}

export function renderTreeHash(g, frame) {
  const { t1, t2, r1, r2, pos1, pos2, maxY } = frame.view
  const totalW = 480

  // Build sets of revealed hashes in each tree for cross-tree match coloring
  const rev1 = new Set()
  const rev2 = new Set()
  r1.height.forEach((h, i) => { if (h <= frame.revealedH) rev1.add(r1.hex[i]) })
  r2.height.forEach((h, i) => { if (h <= frame.revealedH) rev2.add(r2.hex[i]) })

  const drawOne = (parent, res, pos, otherRev, title, cxTitle) => {
    label(g, cxTitle, 14, title, 'is-bright')
    for (let i = 1; i < parent.length; i++) {
      const p = parent[i]
      const isAct = res.height[p] === frame.activeH
      g.append(svg('line', {
        x1: pos[p][0].toFixed(1), y1: pos[p][1].toFixed(1),
        x2: pos[i][0].toFixed(1), y2: pos[i][1].toFixed(1),
        stroke: isAct ? '#46c94c' : '#52525b', 'stroke-width': isAct ? 2 : 1.3
      }))
    }
    for (let i = 0; i < parent.length; i++) {
      const [x, y] = pos[i]
      const h = res.height[i]
      const revealed = h <= frame.revealedH
      const isNow = h === frame.activeH
      const matchesOther = revealed && otherRev.has(res.hex[i])
      let cls = ''
      if (frame.phase === 'done' && i === 0) cls = frame.isomorphic ? ' is-active' : ' is-bad'
      else if (isNow) cls = ' is-active'
      else if (matchesOther) cls = ' is-good'
      else if (revealed) cls = ' is-bad'
      g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 12, class: 'viz-node' + cls }))
      label(g, x, y + 3.5, i, 'is-bright')
      if (revealed) {
        const hashCls = frame.phase === 'done' && i === 0
          ? (frame.isomorphic ? 'is-good' : 'is-bad')
          : matchesOther ? 'is-good' : 'is-bad'
        label(g, x, y + 23, res.short[i], hashCls)
      }
    }
  }

  drawOne(t1, r1, pos1, rev2, 'Tree A', 120)
  g.append(svg('line', { x1: 240, y1: 12, x2: 240, y2: maxY + 4, stroke: '#52525b', 'stroke-dasharray': '4 3', 'stroke-width': 1.1 }))
  drawOne(t2, r2, pos2, rev1, 'Tree B', 360)

  const footY = maxY + 18
  const foot = frame.phase === 'done'
    ? 'rootA = ' + r1.short[0] + ' · rootB = ' + r2.short[0] + ' → ' + (frame.isomorphic ? 'ISOMORPHIC' : 'NOT ISOMORPHIC')
    : 'green hash = matching canonical subtree digest · red = unmatched'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (frame.isomorphic ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: binary_search_templates (Binary Search on Predicate F F F T T T) ----
export function parseBinarySearchTemplate(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const values = splitNumbers(parts[0])
  const targetNums = splitNumbers(parts[1])
  if (values.length < 3 || values.length > 10 || targetNums.length !== 1) return undefined
  if (values.some(v => !Number.isInteger(v) || v < -99 || v > 99)) return undefined
  const target = targetNums[0]
  if (!Number.isInteger(target) || target < -99 || target > 99) return undefined
  for (let i = 1; i < values.length; i++) if (values[i] < values[i - 1]) return undefined
  return { values, target }
}

export function buildBinarySearchTemplate(preset) {
  const values = preset.values.slice()
  const target = preset.target
  const n = values.length
  const predicate = values.map(v => v >= target)
  const view = { values, target, n, predicate }
  const frames = new Frames()

  let lo = 0
  let hi = n
  frames.push({
    view,
    phase: 'init',
    lo,
    hi,
    mid: -1,
    probed: [],
    vars: { predicate: 'x ≥ ' + target, lo, hi, searchRange: `[${lo}, ${hi})` },
    explain: 'Search half-open range [lo, hi) = [0, ' + n + ') for the first index where P(a[i]) = (a[i] ≥ ' + target + ') is True.'
  })

  const probed = []
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    const ok = predicate[mid]
    probed.push(mid)
    const nextLo = ok ? lo : mid + 1
    const nextHi = ok ? mid : hi
    frames.push({
      view,
      phase: ok ? 'true' : 'false',
      lo,
      hi,
      mid,
      ok,
      nextLo,
      nextHi,
      probed: probed.slice(),
      vars: { lo, mid, hi, 'a[mid]': values[mid], 'P(mid)': ok ? 'T' : 'F', next: `[${nextLo}, ${nextHi})` },
      explain: ok
        ? 'Probe mid = ' + mid + ': a[' + mid + '] = ' + values[mid] + ' ≥ ' + target + ' → True! Answer ≤ ' + mid + ', so shrink hi ← ' + mid + '.'
        : 'Probe mid = ' + mid + ': a[' + mid + '] = ' + values[mid] + ' < ' + target + ' → False! Discard [0..' + mid + '], so advance lo ← ' + (mid + 1) + '.'
    })
    lo = nextLo
    hi = nextHi
  }

  const answer = lo < n ? lo : -1
  frames.push({
    view,
    phase: 'done',
    lo,
    hi,
    mid: -1,
    answer,
    probed: probed.slice(),
    vars: { lo, hi, answer: answer >= 0 ? 'index ' + answer + ' (val ' + values[answer] + ')' : 'none (lo=n)', probes: probed.length },
    explain: answer >= 0
      ? 'Converged at lo = hi = ' + lo + ': first True boundary is index ' + answer + ' (a[' + answer + '] = ' + values[answer] + ' ≥ ' + target + ') in ' + probed.length + ' probes.'
      : 'Converged at lo = hi = ' + n + ': predicate P(x) is False for every element, so no valid index exists.'
  })

  return {
    frames: frames.list,
    summary: answer >= 0 ? 'first True: idx ' + answer + ' (' + values[answer] + ')' : 'no True index (lo=' + n + ')',
    answer,
    lo,
    predicate
  }
}

export function renderBinarySearchTemplate(g, frame) {
  const { values, target, n, predicate } = frame.view
  const stride = 44
  const cw = 38
  const labelW = 64
  const totalW = Math.max(460, labelW + n * stride + 28)
  const startX = Math.round((totalW - (labelW + n * stride - 6)) / 2) + labelW

  label(g, totalW / 2, 14, 'Binary Search on Monotone Predicate P(x): x ≥ ' + target, 'is-muted')
  label(g, startX - 10, 46, 'a[i]', 'is-muted is-right')
  label(g, startX - 10, 82, 'P(x)', 'is-muted is-right')

  const xOf = i => startX + i * stride
  const isDone = frame.phase === 'done'
  const foundIdx = isDone ? frame.answer : -1

  for (let i = 0; i < n; i++) {
    const x = xOf(i)
    const inLive = i >= frame.lo && i < frame.hi
    let valCls = inLive ? 'is-window' : 'is-dim'
    if (i === frame.mid) valCls = frame.ok ? 'is-active' : 'is-bad'
    else if (i === foundIdx) valCls = 'is-active'
    cell(g, x, 28, cw, 28, values[i], valCls)

    const pChar = predicate[i] ? 'T' : 'F'
    let pCls = predicate[i] ? 'is-good' : 'is-bad'
    if (!inLive && i !== foundIdx) pCls = 'is-dim'
    if (i === frame.mid) pCls = frame.ok ? 'is-active' : 'is-bad'
    cell(g, x, 64, cw, 24, pChar, pCls)

    label(g, x + cw / 2, 102, i, i === frame.mid || i === foundIdx ? 'is-bright' : 'is-muted')
  }

  // Active search range bracket [lo, hi)
  const bx1 = xOf(frame.lo)
  const bx2 = frame.hi > frame.lo ? xOf(frame.hi - 1) + cw : xOf(Math.min(frame.lo, n - 1)) + (frame.lo >= n ? cw : 0)
  if (frame.lo < frame.hi) {
    g.append(svg('polyline', {
      points: `${bx1},108 ${bx1},114 ${bx2},114 ${bx2},108`,
      fill: 'none', stroke: '#46c94c', 'stroke-width': 1.8
    }))
  }

  // Clamped & staggered lo / mid / hi pointer badges
  const ptrs = [['lo=' + frame.lo, frame.lo, 'is-good'], ['hi=' + frame.hi, frame.hi, 'is-bright']]
  if (frame.mid >= 0) ptrs.splice(1, 0, ['mid=' + frame.mid, frame.mid, frame.ok ? 'is-good' : 'is-bad'])
  const placed = []
  for (const [txt, idx, cls] of ptrs) {
    const rawX = idx < n ? xOf(idx) + cw / 2 : xOf(n - 1) + cw + 6
    const px = Math.min(totalW - 26, Math.max(26, rawX))
    let row = 0
    while (placed.some(p => p.row === row && Math.abs(p.x - px) < 42)) row++
    placed.push({ x: px, row })
    label(g, px, 130 + row * 14, txt, cls)
  }

  const maxRow = placed.reduce((m, p) => Math.max(m, p.row), 0)
  const footY = 152 + maxRow * 14
  const foot = isDone
    ? (foundIdx >= 0 ? 'first True boundary at index ' + foundIdx + ' (a[' + foundIdx + '] = ' + values[foundIdx] + ')' : 'all False → lo = hi = ' + n + ' (no element ≥ ' + target + ')')
    : 'invariant: answer lies in [lo, hi) = [' + frame.lo + ', ' + frame.hi + ') · dimmed cells eliminated'
  label(g, totalW / 2, footY, foot, isDone ? (foundIdx >= 0 ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: sliding_window_templates (Variable Sliding Window sum <= K) ----
export function parseSlidingWindowTemplate(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const values = splitNumbers(parts[0])
  const kNums = splitNumbers(parts[1])
  if (values.length < 3 || values.length > 10 || kNums.length !== 1) return undefined
  if (values.some(v => !Number.isInteger(v) || v < 1 || v > 30)) return undefined
  const budget = kNums[0]
  if (!Number.isInteger(budget) || budget < 1 || budget > 100) return undefined
  return { values, budget }
}

export function buildSlidingWindowTemplate(preset) {
  const values = preset.values.slice()
  const budget = preset.budget
  const n = values.length
  const view = { values, budget, n }
  const frames = new Frames()

  let l = 0
  let sum = 0
  let bestLen = 0
  let bestRange = null

  frames.push({
    view,
    phase: 'init',
    l: 0,
    r: -1,
    sum: 0,
    bestLen: 0,
    bestRange: null,
    vars: { K: budget, l: 0, r: -1, sum: 0, bestLen: 0 },
    explain: 'Variable sliding window: expand r++ to add a[r], shrink l++ while sum > ' + budget + ', and track the longest valid [l, r].'
  })

  for (let r = 0; r < n; r++) {
    sum += values[r]
    const over = sum > budget
    frames.push({
      view,
      phase: 'expand',
      l,
      r,
      sum,
      over,
      bestLen,
      bestRange: bestRange ? bestRange.slice() : null,
      vars: { action: 'expand r', l, r, added: values[r], sum, K: budget, bestLen },
      explain: 'Expand r = ' + r + ' (+' + values[r] + '): window [' + l + '..' + r + '] has sum = ' + sum + (over ? ' > ' + budget + ' (must shrink l).' : ' ≤ ' + budget + ' (valid).')
    })

    while (sum > budget && l <= r) {
      const removedVal = values[l]
      const droppedIdx = l
      sum -= removedVal
      l++
      frames.push({
        view,
        phase: 'shrink',
        l,
        r,
        droppedIdx,
        sum,
        over: sum > budget,
        bestLen,
        bestRange: bestRange ? bestRange.slice() : null,
        vars: { action: 'shrink l', dropped: 'a[' + droppedIdx + ']=' + removedVal, l, r, sum, K: budget, bestLen },
        explain: 'Shrink l → ' + l + ' (−' + removedVal + '): ' + (l > r ? 'window empty (sum = 0).' : 'window [' + l + '..' + r + '] has sum = ' + sum + (sum > budget ? ' > ' + budget + '.' : ' ≤ ' + budget + '.'))
      })
    }

    const curLen = r - l + 1
    if (curLen > bestLen) {
      bestLen = curLen
      bestRange = [l, r]
      frames.push({
        view,
        phase: 'record',
        l,
        r,
        sum,
        over: false,
        bestLen,
        bestRange: bestRange.slice(),
        vars: { window: `[${l}..${r}]`, sum, len: curLen, bestLen },
        explain: 'New longest valid window [' + l + '..' + r + '] of length ' + curLen + ' with sum = ' + sum + ' ≤ ' + budget + '.'
      })
    }
  }

  frames.push({
    view,
    phase: 'done',
    l: bestRange ? bestRange[0] : 0,
    r: bestRange ? bestRange[1] : -1,
    sum: bestRange ? values.slice(bestRange[0], bestRange[1] + 1).reduce((a, b) => a + b, 0) : 0,
    over: false,
    bestLen,
    bestRange: bestRange ? bestRange.slice() : null,
    vars: { bestLen, bestWindow: bestRange ? `[${bestRange[0]}..${bestRange[1]}]` : 'none', K: budget },
    explain: bestRange
      ? 'Scan complete in O(n) pointer moves: longest subarray with sum ≤ ' + budget + ' is [' + bestRange[0] + '..' + bestRange[1] + '] (length ' + bestLen + ').'
      : 'Scan complete: every single element exceeds budget ' + budget + ', so best length is 0.'
  })

  return {
    frames: frames.list,
    summary: bestRange ? 'best len ' + bestLen + ' ([' + bestRange[0] + '..' + bestRange[1] + '])' : 'best len 0',
    bestLen,
    bestRange
  }
}

export function renderSlidingWindowTemplate(g, frame) {
  const { values, budget, n } = frame.view
  const stride = 44
  const cw = 38
  const totalW = Math.max(468, n * stride + 48)
  const startX = Math.round((totalW - (n * stride - 6)) / 2)
  const xOf = i => startX + i * stride
  const rowY = 56
  const isDone = frame.phase === 'done'
  const hasWin = frame.r >= frame.l && frame.r >= 0

  label(g, totalW / 2, 14, 'Variable Sliding Window (longest subarray with sum ≤ ' + budget + ')', 'is-muted')

  // Top bracket over live window [l, r]
  if (hasWin) {
    const bx1 = xOf(frame.l)
    const bx2 = xOf(frame.r) + cw
    const stroke = frame.over ? '#f26b61' : '#46c94c'
    g.append(svg('polyline', {
      points: `${bx1},${rowY - 4} ${bx1},${rowY - 14} ${bx2},${rowY - 14} ${bx2},${rowY - 4}`,
      fill: 'none', stroke, 'stroke-width': 2
    }))
    const tagX = Math.max(54, Math.min(totalW - 54, (bx1 + bx2) / 2))
    label(g, tagX, rowY - 19, 'sum = ' + frame.sum + (frame.over ? ' > ' : ' ≤ ') + budget, frame.over ? 'is-bad' : 'is-good')
  }

  for (let i = 0; i < n; i++) {
    const x = xOf(i)
    const inWin = hasWin && i >= frame.l && i <= frame.r
    let cls = 'is-alt'
    if (isDone && frame.bestRange && i >= frame.bestRange[0] && i <= frame.bestRange[1]) cls = 'is-good'
    else if (inWin) cls = frame.over ? 'is-bad' : 'is-window'
    if (frame.phase === 'expand' && i === frame.r) cls = frame.over ? 'is-bad' : 'is-active'
    if (frame.phase === 'shrink' && i === frame.droppedIdx) cls = 'is-bad'
    if (frame.phase === 'record' && inWin) cls = 'is-good'
    cell(g, x, rowY, cw, 30, values[i], cls)
    label(g, x + cw / 2, rowY + 42, i, inWin ? 'is-bright' : 'is-muted')
  }

  // L and R pointer badges
  if (frame.r >= 0) {
    const lx = xOf(Math.min(frame.l, n - 1)) + (frame.l >= n ? cw : cw / 2)
    const rx = xOf(frame.r) + cw / 2
    if (Math.abs(lx - rx) < 22) {
      label(g, lx, rowY + 57, 'L,R', 'is-bright')
    } else {
      label(g, Math.min(totalW - 18, lx), rowY + 57, 'L', 'is-good')
      label(g, rx, rowY + 57, 'R', 'is-bright')
    }
  }

  // Bottom stat strip (3 boxes)
  const statY = 132
  const winStr = hasWin ? `[${frame.l}..${frame.r}]` : 'empty'
  const stats = [
    ['window', winStr, frame.over ? 'is-bad' : hasWin ? 'is-window' : 'is-dim'],
    ['sum / K', frame.sum + ' / ' + budget, frame.over ? 'is-bad' : 'is-good'],
    ['best len', frame.bestLen, frame.phase === 'record' || isDone ? 'is-active' : 'is-alt']
  ]
  const bw = 132
  const bGap = 10
  const bx0 = Math.round((totalW - (3 * bw + 2 * bGap)) / 2)
  stats.forEach(([k, v, cls], idx) => {
    cell(g, bx0 + idx * (bw + bGap), statY, bw, 24, k + ': ' + v, cls)
  })

  const footY = 176
  const foot = isDone
    ? (frame.bestRange ? 'longest valid window [' + frame.bestRange[0] + '..' + frame.bestRange[1] + '] · length = ' + frame.bestLen : 'no valid subarray ≤ ' + budget)
    : 'both pointers move rightward at most n times → O(n) total'
  label(g, totalW / 2, footY, foot, isDone ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: sorting_and_custom_keys (Coordinate Compression) ----
export function parseCoordCompress(text) {
  const values = splitNumbers(text)
  if (values.length < 3 || values.length > 7) return undefined
  if (values.some(v => !Number.isInteger(v) || v < -99999 || v > 99999)) return undefined
  return { values }
}

export function buildCoordCompress(preset) {
  const values = preset.values.slice()
  const n = values.length
  const sorted = values.slice().sort((a, b) => a - b)
  const unique = []
  const dupFlags = []
  for (const v of sorted) {
    if (!unique.length || unique[unique.length - 1] !== v) {
      unique.push(v)
      dupFlags.push(false)
    } else {
      dupFlags.push(true)
    }
  }
  const view = { values, n, sorted, unique, dupFlags }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    ranks: new Array(n).fill(null),
    activeIdx: -1,
    activeRank: -1,
    vars: { n, raw: values.slice(), min: sorted[0], max: sorted[n - 1] },
    explain: 'Start with sparse coordinates [' + values.join(', ') + '] spanning [' + sorted[0] + '..' + sorted[n - 1] + ']; compress them to dense 0-based ranks.'
  })

  frames.push({
    view,
    phase: 'sort',
    ranks: new Array(n).fill(null),
    activeIdx: -1,
    activeRank: -1,
    vars: { step: 'sort copy', sorted: sorted.slice() },
    explain: 'Step 1 (Sort): copy and sort all values in O(n log n) → [' + sorted.join(', ') + '].'
  })

  frames.push({
    view,
    phase: 'unique',
    ranks: new Array(n).fill(null),
    activeIdx: -1,
    activeRank: -1,
    vars: { step: 'deduplicate', uniqueCount: unique.length, palette: unique.slice() },
    explain: 'Step 2 (Deduplicate): remove ' + (n - unique.length) + ' duplicate(s) to get sorted unique palette [' + unique.join(', ') + '] of size ' + unique.length + '.'
  })

  const ranks = new Array(n).fill(null)
  for (let i = 0; i < n; i++) {
    let lo = 0
    let hi = unique.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (unique[mid] >= values[i]) hi = mid
      else lo = mid + 1
    }
    ranks[i] = lo
    frames.push({
      view,
      phase: 'map',
      ranks: ranks.slice(),
      activeIdx: i,
      activeRank: lo,
      vars: { i, raw: values[i], rank: lo, lookup: 'lower_bound(' + values[i] + ')=' + lo },
      explain: 'Step 3 (Map i=' + i + '): binary search ' + values[i] + ' in unique[] → rank ' + lo + ' (unique[' + lo + '] = ' + unique[lo] + ').'
    })
  }

  frames.push({
    view,
    phase: 'done',
    ranks: ranks.slice(),
    activeIdx: -1,
    activeRank: -1,
    vars: { uniqueCount: unique.length, ranks: ranks.slice() },
    explain: 'Coordinate compression complete: [' + values.join(', ') + '] → dense ranks [' + ranks.join(', ') + '] preserving all <, =, > relations.'
  })

  return {
    frames: frames.list,
    summary: 'ranks [' + ranks.join(', ') + '] (' + unique.length + ' unique)',
    unique,
    ranks
  }
}

export function renderCoordCompress(g, frame) {
  const { values, n, sorted, unique, dupFlags } = frame.view
  const cw = 56
  const stride = 62
  const labelW = 64
  const totalW = Math.max(476, labelW + n * stride + 24)
  const startX = Math.round((totalW - (labelW + n * stride - 6)) / 2) + labelW
  const xOf = i => startX + i * stride

  label(g, totalW / 2, 14, 'Coordinate Compression: Raw → Sorted Unique Palette → Dense Ranks', 'is-muted')

  // Row 1: Raw coordinates
  const r1Y = 28
  label(g, startX - 10, r1Y + 17, 'raw a[i]', 'is-muted is-right')
  for (let i = 0; i < n; i++) {
    const isAct = frame.phase === 'map' && frame.activeIdx === i
    const isMapped = frame.ranks[i] !== null
    const cls = isAct ? 'is-active' : isMapped ? 'is-window' : 'is-alt'
    cell(g, xOf(i), r1Y, cw, 26, values[i], cls)
  }

  // Row 2: Sorted or Unique palette
  const r2Y = 86
  const showSorted = frame.phase === 'sort'
  const palette = showSorted ? sorted : unique
  const pLen = palette.length
  const pStartX = showSorted ? startX : Math.round((totalW - (labelW + pLen * stride - 6)) / 2) + labelW
  const pxOf = j => pStartX + j * stride
  if (frame.phase === 'init') {
    label(g, totalW / 2, r2Y + 16, 'next: sort copy and deduplicate into unique[]', 'is-muted')
  } else {
    label(g, pStartX - 10, r2Y + 17, showSorted ? 'sorted' : 'unique', 'is-bright is-right')
    palette.forEach((v, j) => {
      const x = pxOf(j)
      let cls = 'is-alt'
      if (showSorted) cls = dupFlags[j] ? 'is-bad' : 'is-window'
      else if (frame.phase === 'unique') cls = 'is-good'
      else if (frame.phase === 'map' && frame.activeRank === j) cls = 'is-active'
      else if (frame.phase === 'done') cls = 'is-good'
      cell(g, x, r2Y, cw, 26, v, cls)
      label(g, x + cw / 2, r2Y - 6, showSorted ? (dupFlags[j] ? 'dup' : 'keep') : 'rank ' + j, showSorted && dupFlags[j] ? 'is-bad' : 'is-muted')
    })
  }

  // Connector arrow during map phase
  if (frame.phase === 'map' && frame.activeIdx >= 0 && frame.activeRank >= 0) {
    const sx = xOf(frame.activeIdx) + cw / 2
    const sy = r1Y + 26
    const tx = pxOf(frame.activeRank) + cw / 2
    const ty = r2Y - 14
    g.append(svg('line', { x1: sx, y1: sy, x2: tx, y2: ty, stroke: '#46c94c', 'stroke-width': 1.8 }))
  }

  // Row 3: Dense 0-based ranks
  const r3Y = 142
  label(g, startX - 10, r3Y + 17, 'rank[i]', 'is-muted is-right')
  for (let i = 0; i < n; i++) {
    const r = frame.ranks[i]
    const isAct = frame.phase === 'map' && frame.activeIdx === i
    const cls = r === null ? 'is-dim' : isAct ? 'is-active' : 'is-good'
    cell(g, xOf(i), r3Y, cw, 26, r === null ? '·' : r, cls)
    label(g, xOf(i) + cw / 2, r3Y + 38, 'i=' + i, isAct ? 'is-bright' : 'is-muted')
  }

  const footY = 198
  const foot = frame.phase === 'done'
    ? 'compressed domain [0..' + (unique.length - 1) + '] ready for Fenwick / Segment Tree indexing'
    : 'sort + unique + lower_bound maps arbitrary keys to [0..U−1] in O(n log n)'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: greedy_templates (Interval Scheduling — Earliest Finish First) ----
export function parseGreedyTemplates(text) {
  const tokens = String(text ?? '').trim().split(/[\s;]+/).filter(Boolean)
  if (tokens.length < 2 || tokens.length > 7) return undefined
  const intervals = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)[-,:](\d+)$/)
    if (!m) return undefined
    const l = Number(m[1])
    const r = Number(m[2])
    if (l < 0 || r > 12 || l >= r) return undefined
    intervals.push([l, r])
  }
  return { intervals }
}

export function buildGreedyTemplates(preset) {
  const raw = preset.intervals.map(([l, r], idx) => ({
    id: String.fromCharCode(65 + idx),
    l,
    r
  }))
  const sorted = raw.slice().sort((a, b) => a.r - b.r || a.l - b.l)
  const minT = Math.min(...raw.map(x => x.l))
  const maxT = Math.max(...raw.map(x => x.r))
  const view = { raw, sorted, minT, maxT }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    ordered: raw,
    activeIdx: -1,
    accepted: [],
    rejected: [],
    lastEnd: -Infinity,
    vars: { intervals: raw.length, rule: 'sort by finish time r' },
    explain: 'Given ' + raw.length + ' intervals: greedy interval scheduling sorts by earliest finish time r to leave maximum room for future intervals.'
  })

  frames.push({
    view,
    phase: 'sort',
    ordered: sorted,
    activeIdx: -1,
    accepted: [],
    rejected: [],
    lastEnd: -Infinity,
    vars: { order: sorted.map(iv => iv.id + '[' + iv.l + ',' + iv.r + ']').join(' ') },
    explain: 'Sort intervals by right endpoint r ascending: ' + sorted.map(iv => iv.id + '([' + iv.l + ',' + iv.r + '])').join(', ') + '.'
  })

  const accepted = []
  const rejected = []
  let lastEnd = -Infinity
  sorted.forEach((iv, idx) => {
    if (iv.l >= lastEnd) {
      accepted.push(iv.id)
      const prevEnd = lastEnd
      lastEnd = iv.r
      frames.push({
        view,
        phase: 'accept',
        ordered: sorted,
        activeIdx: idx,
        accepted: accepted.slice(),
        rejected: rejected.slice(),
        lastEnd,
        vars: { check: iv.id + '[' + iv.l + ',' + iv.r + ']', prevEnd: prevEnd === -Infinity ? '−∞' : prevEnd, decision: 'ACCEPT', lastEnd, count: accepted.length },
        explain: 'Inspect ' + iv.id + ' [' + iv.l + ', ' + iv.r + ']: start ' + iv.l + ' ≥ lastEnd (' + (prevEnd === -Infinity ? '−∞' : prevEnd) + ') → ACCEPT and advance lastEnd ← ' + lastEnd + '.'
      })
    } else {
      rejected.push(iv.id)
      frames.push({
        view,
        phase: 'reject',
        ordered: sorted,
        activeIdx: idx,
        accepted: accepted.slice(),
        rejected: rejected.slice(),
        lastEnd,
        vars: { check: iv.id + '[' + iv.l + ',' + iv.r + ']', lastEnd, decision: 'REJECT (overlap)', count: accepted.length },
        explain: 'Inspect ' + iv.id + ' [' + iv.l + ', ' + iv.r + ']: start ' + iv.l + ' < lastEnd (' + lastEnd + ') → REJECT due to overlap.'
      })
    }
  })

  const chosen = sorted.filter(iv => accepted.includes(iv.id)).map(iv => [iv.l, iv.r])
  frames.push({
    view,
    phase: 'done',
    ordered: sorted,
    activeIdx: -1,
    accepted: accepted.slice(),
    rejected: rejected.slice(),
    lastEnd,
    vars: { selected: accepted.slice(), maxCount: accepted.length, rejected: rejected.length },
    explain: 'Optimal schedule picks ' + accepted.length + ' non-overlapping interval(s): ' + accepted.join(', ') + ' (exchange argument guarantees optimality).'
  })

  return {
    frames: frames.list,
    summary: accepted.length + ' interval(s) (' + accepted.join(', ') + ')',
    chosen,
    count: accepted.length
  }
}

export function renderGreedyTemplates(g, frame) {
  const { minT, maxT } = frame.view
  const list = frame.ordered
  const totalW = 480
  const x0 = 46
  const x1 = 446
  const span = Math.max(1, maxT - minT)
  const xOf = t => x0 + ((t - minT) / span) * (x1 - x0)
  const topY = 38
  const rowH = 22
  const accSet = new Set(frame.accepted)
  const rejSet = new Set(frame.rejected)

  label(g, totalW / 2, 14, 'Interval Scheduling (Greedy: Earliest Finish Time First)', 'is-muted')

  const axisY = topY + list.length * rowH + 8
  // Vertical grid lines & ticks
  for (let t = minT; t <= maxT; t++) {
    const x = xOf(t)
    g.append(svg('line', { x1: x.toFixed(1), y1: topY - 4, x2: x.toFixed(1), y2: axisY, stroke: '#252529', 'stroke-width': 1 }))
    label(g, x, axisY + 13, t, 'is-muted')
  }
  g.append(svg('line', { x1: x0, y1: axisY, x2: x1, y2: axisY, stroke: '#52525b', 'stroke-width': 1.2 }))

  // lastEnd sweep line
  if (Number.isFinite(frame.lastEnd)) {
    const lx = xOf(frame.lastEnd)
    g.append(svg('line', { x1: lx.toFixed(1), y1: topY - 8, x2: lx.toFixed(1), y2: axisY, stroke: '#46c94c', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }))
    label(g, Math.max(x0 + 30, Math.min(x1 - 30, lx)), topY - 11, 'lastEnd=' + frame.lastEnd, 'is-good')
  }

  list.forEach((iv, idx) => {
    const y = topY + idx * rowH
    const bx = xOf(iv.l)
    const bw = Math.max(18, xOf(iv.r) - bx)
    const isAct = frame.activeIdx === idx
    const isAcc = accSet.has(iv.id)
    const isRej = rejSet.has(iv.id)
    let fill = '#242428'
    let stroke = '#52525b'
    let txtCls = 'is-muted'
    if (isAct && isAcc) { fill = '#157a1a'; stroke = '#46c94c'; txtCls = 'is-bright' }
    else if (isAct && isRej) { fill = '#5c2a24'; stroke = '#f26b61'; txtCls = 'is-bad' }
    else if (isAcc) { fill = '#1b3320'; stroke = '#46c94c'; txtCls = 'is-good' }
    else if (isRej) { fill = '#2b1816'; stroke = '#7f352e'; txtCls = 'is-bad' }

    label(g, 24, y + 13, iv.id, isAct ? 'is-bright' : isAcc ? 'is-good' : isRej ? 'is-bad' : 'is-muted')
    g.append(svg('rect', { x: bx.toFixed(1), y: y + 2, width: bw.toFixed(1), height: 16, fill, stroke, 'stroke-width': isAct ? 2 : 1.2 }))
    const tag = `[${iv.l},${iv.r}]`
    if (bw >= 38) {
      g.append(svg('text', { x: (bx + bw / 2).toFixed(1), y: y + 10, class: 'viz-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, tag))
    } else {
      const fitsRight = bx + bw + 48 <= totalW - 8
      const sideX = fitsRight ? bx + bw + 4 : bx - 4
      const anchor = fitsRight ? 'start' : 'end'
      g.append(svg('text', { x: sideX.toFixed(1), y: y + 13, class: 'viz-label ' + txtCls, 'text-anchor': anchor }, tag))
    }
  })

  const footY = axisY + 30
  const foot = frame.phase === 'done'
    ? 'selected ' + frame.accepted.length + ' interval(s): ' + frame.accepted.join(', ')
    : 'green = accepted (start ≥ lastEnd) · red = rejected (overlaps lastEnd)'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: ordered_set_python (Order-Statistic Set: order_of_key & find_by_order) ----
export function parseOrderedSet(text) {
  const tokens = String(text ?? '').trim().split(/[,;]+/).map(s => s.trim()).filter(Boolean)
  if (tokens.length < 2 || tokens.length > 10) return undefined
  const ops = []
  for (const tok of tokens) {
    const parts = tok.split(/\s+/).filter(Boolean)
    if (parts.length !== 2) return undefined
    const kind = parts[0].toUpperCase()
    const arg = Number(parts[1])
    if (!['I', 'E', 'O', 'F'].includes(kind)) return undefined
    if (!Number.isInteger(arg) || arg < -99 || arg > 99) return undefined
    if (kind === 'F' && arg < 0) return undefined
    ops.push([kind, arg])
  }
  return { ops }
}

export function buildOrderedSet(preset) {
  const ops = preset.ops.map(op => op.slice())
  const view = { ops }
  const frames = new Frames()
  const elems = []
  const answers = []

  const lowerBound = x => {
    let lo = 0
    let hi = elems.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (elems[mid] >= x) hi = mid
      else lo = mid + 1
    }
    return lo
  }

  frames.push({
    view,
    phase: 'init',
    stepIdx: -1,
    elems: [],
    answers: [],
    vars: { size: 0, ops: ops.length },
    explain: 'Empty order-statistic set (SortedList / PBDS tree): supports insert, erase, order_of_key(x) = count < x, and find_by_order(k) = k-th smallest.'
  })

  ops.forEach(([kind, arg], stepIdx) => {
    if (kind === 'I') {
      const pos = lowerBound(arg)
      const exists = pos < elems.length && elems[pos] === arg
      if (!exists) elems.splice(pos, 0, arg)
      frames.push({
        view,
        phase: 'insert',
        stepIdx,
        op: [kind, arg],
        elems: elems.slice(),
        activePos: pos,
        answers: answers.slice(),
        vars: { op: `insert(${arg})`, pos, status: exists ? 'already present' : 'inserted', size: elems.length },
        explain: exists
          ? 'insert(' + arg + '): ' + arg + ' is already at rank ' + pos + ' (set stores unique keys).'
          : 'insert(' + arg + '): place ' + arg + ' at sorted rank ' + pos + ' → size = ' + elems.length + '.'
      })
    } else if (kind === 'E') {
      const pos = lowerBound(arg)
      const exists = pos < elems.length && elems[pos] === arg
      if (exists) elems.splice(pos, 1)
      frames.push({
        view,
        phase: 'erase',
        stepIdx,
        op: [kind, arg],
        elems: elems.slice(),
        activePos: exists ? pos : -1,
        answers: answers.slice(),
        vars: { op: `erase(${arg})`, status: exists ? 'removed' : 'not found', size: elems.length },
        explain: exists
          ? 'erase(' + arg + '): remove ' + arg + ' (former rank ' + pos + '), shifting larger elements left by 1.'
          : 'erase(' + arg + '): key ' + arg + ' not in set, nothing removed.'
      })
    } else if (kind === 'O') {
      const cnt = lowerBound(arg)
      answers.push({ op: 'O', arg, result: cnt })
      frames.push({
        view,
        phase: 'order_of_key',
        stepIdx,
        op: [kind, arg],
        elems: elems.slice(),
        cutPos: cnt,
        queryResult: cnt,
        answers: answers.slice(),
        vars: { op: `order_of_key(${arg})`, 'count < x': cnt, size: elems.length },
        explain: 'order_of_key(' + arg + '): ' + cnt + ' element(s) are strictly less than ' + arg + (cnt > 0 ? ' (ranks 0..' + (cnt - 1) + ')' : '') + '.'
      })
    } else if (kind === 'F') {
      const valid = arg >= 0 && arg < elems.length
      const val = valid ? elems[arg] : null
      answers.push({ op: 'F', arg, result: val })
      frames.push({
        view,
        phase: 'find_by_order',
        stepIdx,
        op: [kind, arg],
        elems: elems.slice(),
        activePos: valid ? arg : -1,
        queryResult: val,
        answers: answers.slice(),
        vars: { op: `find_by_order(${arg})`, result: valid ? val : 'out of range', size: elems.length },
        explain: valid
          ? 'find_by_order(' + arg + '): 0-indexed rank ' + arg + ' holds value ' + val + ' in O(log n) subtree-size descent.'
          : 'find_by_order(' + arg + '): rank ' + arg + ' is out of range (set size = ' + elems.length + ').'
      })
    }
  })

  frames.push({
    view,
    phase: 'done',
    stepIdx: ops.length,
    elems: elems.slice(),
    answers: answers.slice(),
    vars: { finalSet: elems.slice(), queriesAnswered: answers.length },
    explain: 'Finished all ' + ops.length + ' operations: final sorted set = {' + elems.join(', ') + '}, answered ' + answers.length + ' rank query/queries.'
  })

  return {
    frames: frames.list,
    summary: '{' + elems.join(', ') + '} · ' + answers.length + ' queries',
    finalSet: elems.slice(),
    answers
  }
}

export function renderOrderedSet(g, frame) {
  const { ops } = frame.view
  const totalW = 488

  label(g, totalW / 2, 14, 'Order-Statistic Set: order_of_key(x) & find_by_order(k)', 'is-muted')

  // Top operation strip (show up to 7 ops centered around stepIdx)
  const maxShow = 7
  const curIdx = Math.max(0, Math.min(ops.length - 1, frame.stepIdx))
  const winStart = ops.length <= maxShow ? 0 : Math.max(0, Math.min(ops.length - maxShow, curIdx - 3))
  const shownOps = ops.slice(winStart, winStart + maxShow)
  const opW = 60
  const opGap = 6
  const opStartX = Math.round((totalW - (shownOps.length * (opW + opGap) - opGap)) / 2)
  shownOps.forEach(([k, a], j) => {
    const idx = winStart + j
    const x = opStartX + j * (opW + opGap)
    const isCur = idx === frame.stepIdx
    const isPast = idx < frame.stepIdx
    let cls = isPast ? 'is-dim' : 'is-alt'
    if (isCur) cls = k === 'E' ? 'is-bad' : 'is-active'
    cell(g, x, 24, opW, 22, k + '(' + a + ')', cls)
  })

  // Middle: Sorted rank array
  const elems = frame.elems
  const arrY = 78
  label(g, totalW / 2, 60, 'Sorted Elements (0-indexed ranks)', 'is-bright')
  if (!elems.length) {
    cell(g, totalW / 2 - 60, arrY, 120, 28, 'empty set ∅', 'is-dim')
  } else {
    const stride = Math.min(54, Math.floor((totalW - 44) / elems.length))
    const cw = stride - 6
    const startX = Math.round((totalW - (elems.length * stride - 6)) / 2)
    elems.forEach((v, idx) => {
      const x = startX + idx * stride
      let cls = 'is-alt'
      if (frame.phase === 'insert' && idx === frame.activePos) cls = 'is-active'
      else if (frame.phase === 'find_by_order' && idx === frame.activePos) cls = 'is-active'
      else if (frame.phase === 'order_of_key') cls = idx < frame.cutPos ? 'is-good' : 'is-dim'
      else if (frame.phase === 'done') cls = 'is-window'
      label(g, x + cw / 2, arrY - 6, 'k=' + idx, idx === frame.activePos ? 'is-bright' : 'is-muted')
      cell(g, x, arrY, cw, 28, v, cls)
    })

    if (frame.phase === 'order_of_key') {
      const cutX = frame.cutPos === 0
        ? startX - 4
        : frame.cutPos >= elems.length
          ? startX + (elems.length - 1) * stride + cw + 4
          : startX + frame.cutPos * stride - 3
      g.append(svg('line', { x1: cutX, y1: arrY - 12, x2: cutX, y2: arrY + 34, stroke: '#46c94c', 'stroke-width': 2, 'stroke-dasharray': '3 2' }))
      label(g, Math.max(58, Math.min(totalW - 58, cutX)), arrY + 46, '< ' + frame.op[1] + ' → ' + frame.cutPos, 'is-good')
    } else if (frame.phase === 'find_by_order') {
      const resStr = frame.queryResult === null ? 'out of range' : 'rank ' + frame.op[1] + ' = ' + frame.queryResult
      label(g, totalW / 2, arrY + 46, resStr, frame.queryResult === null ? 'is-bad' : 'is-good')
    }
  }

  // Bottom: Query log strip
  const logY = 148
  const recent = frame.answers.slice(-4)
  if (recent.length) {
    const bw = 108
    const bGap = 8
    const bx0 = Math.round((totalW - (recent.length * (bw + bGap) - bGap)) / 2)
    recent.forEach((ans, idx) => {
      const txt = (ans.op === 'O' ? 'ord(' : 'kth(') + ans.arg + ')=' + (ans.result === null ? '∅' : ans.result)
      const isLatest = idx === recent.length - 1 && (frame.phase === 'order_of_key' || frame.phase === 'find_by_order')
      cell(g, bx0 + idx * (bw + bGap), logY, bw, 22, txt, isLatest ? 'is-good' : 'is-alt')
    })
  } else {
    label(g, totalW / 2, logY + 14, 'I = insert · E = erase · O = order_of_key · F = find_by_order', 'is-muted')
  }

  const footY = 190
  const setText = elems.length > 5
    ? '{' + elems.slice(0, 4).join(', ') + ', …, ' + elems[elems.length - 1] + '} (' + elems.length + ')'
    : '{' + elems.join(', ') + '}'
  const foot = frame.phase === 'done'
    ? 'final set ' + setText + ' · rank ops in O(log n)'
    : 'order_of_key(x) counts elements < x · find_by_order(k) returns rank k'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: 01_knapsack_and_subsets (0/1 Knapsack 1D Backward Sweep) ----
export function parseKnapsackLesson(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const capMatch = parts[0].match(/(\d+)/)
  if (!capMatch) return undefined
  const capacity = Number(capMatch[1])
  if (!Number.isInteger(capacity) || capacity < 3 || capacity > 10) return undefined
  const tokens = parts[1].split(/[\s;]+/).filter(Boolean)
  if (tokens.length < 2 || tokens.length > 5) return undefined
  const items = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)[:,](\d+)$/)
    if (!m) return undefined
    const wt = Number(m[1])
    const val = Number(m[2])
    if (wt < 1 || wt > capacity || val < 1 || val > 30) return undefined
    items.push([wt, val])
  }
  return { capacity, items }
}

export function buildKnapsackLesson(preset) {
  const capacity = preset.capacity
  const items = preset.items.map(([wt, val]) => [wt, val])
  const dp = new Array(capacity + 1).fill(0)
  const view = { capacity, items }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    itemIdx: -1,
    w: -1,
    src: -1,
    dp: dp.slice(),
    vars: { W: capacity, items: items.length, 'dp[0..W]': 0 },
    explain: 'Initialize 1D dp[0..' + capacity + '] = 0. For each item, sweep w BACKWARD from ' + capacity + ' down to wt so dp[w − wt] holds the previous row.'
  })

  items.forEach(([wt, val], itemIdx) => {
    frames.push({
      view,
      phase: 'item',
      itemIdx,
      w: -1,
      src: -1,
      dp: dp.slice(),
      vars: { item: '#' + (itemIdx + 1), wt, val, sweep: capacity + ' → ' + wt },
      explain: 'Item #' + (itemIdx + 1) + ' (wt=' + wt + ', val=' + val + '): sweep w = ' + capacity + ' down to ' + wt + ' (backward prevents taking this item twice).'
    })

    for (let w = capacity; w >= wt; w--) {
      const src = w - wt
      const prev = dp[w]
      const cand = dp[src] + val
      const improved = cand > prev
      if (improved) dp[w] = cand
      frames.push({
        view,
        phase: improved ? 'update' : 'keep',
        itemIdx,
        w,
        src,
        prev,
        cand,
        dp: dp.slice(),
        vars: { item: '#' + (itemIdx + 1), w, 'dp[w-wt]+v': dp[src] + '+' + val + '=' + cand, 'dp[w]': dp[w], result: improved ? 'update' : 'keep' },
        explain: improved
          ? 'w = ' + w + ': dp[' + src + '] + ' + val + ' = ' + cand + ' > ' + prev + ' → update dp[' + w + '] ← ' + cand + '.'
          : 'w = ' + w + ': dp[' + src + '] + ' + val + ' = ' + cand + ' ≤ ' + prev + ' → keep dp[' + w + '] = ' + prev + '.'
      })
    }
  })

  const best = dp[capacity]
  frames.push({
    view,
    phase: 'done',
    itemIdx: items.length,
    w: capacity,
    src: -1,
    dp: dp.slice(),
    vars: { capacity, bestValue: best, dp: dp.slice() },
    explain: 'Backward 1D 0/1 Knapsack complete: optimal value for capacity ' + capacity + ' is dp[' + capacity + '] = ' + best + '.'
  })

  return {
    frames: frames.list,
    summary: 'best value ' + best + ' (W=' + capacity + ')',
    best,
    dp: dp.slice()
  }
}

export function renderKnapsackLesson(g, frame) {
  const { capacity, items } = frame.view
  const cols = capacity + 1
  const stride = Math.min(42, Math.floor(428 / cols))
  const cw = stride - 4
  const totalW = Math.max(472, cols * stride + 56)
  const startX = Math.round((totalW - (cols * stride - 4)) / 2)
  const xOf = w => startX + w * stride

  label(g, totalW / 2, 14, '0/1 Knapsack 1D DP: Backward Sweep w = ' + capacity + ' ↓ wt[i]', 'is-muted')

  // Item strip
  const iW = Math.min(96, Math.floor((totalW - 24 - (items.length - 1) * 6) / items.length))
  const iStartX = Math.round((totalW - (items.length * iW + (items.length - 1) * 6)) / 2)
  items.forEach(([wt, val], idx) => {
    const cls = idx === frame.itemIdx ? 'is-active' : idx < frame.itemIdx ? 'is-good' : 'is-alt'
    cell(g, iStartX + idx * (iW + 6), 24, iW, 22, 'I' + (idx + 1) + ' w' + wt + ':v' + val, cls)
  })

  // Jump arc from dp[w - wt] -> dp[w]
  const dpY = 98
  if (frame.src >= 0 && frame.w >= 0) {
    const sx = xOf(frame.src) + cw / 2
    const tx = xOf(frame.w) + cw / 2
    const mx = (sx + tx) / 2
    const lift = 28
    const stroke = frame.phase === 'update' ? '#46c94c' : '#71717a'
    g.append(svg('path', {
      d: `M ${sx.toFixed(1)} ${dpY} Q ${mx.toFixed(1)} ${(dpY - lift).toFixed(1)} ${tx.toFixed(1)} ${dpY}`,
      fill: 'none', stroke, 'stroke-width': 2
    }))
    label(g, mx, dpY - lift + 2, '+' + items[frame.itemIdx][1], frame.phase === 'update' ? 'is-good' : 'is-muted')
  } else if (frame.phase === 'item') {
    label(g, totalW / 2, dpY - 14, '← sweep w = ' + capacity + ' down to ' + items[frame.itemIdx][0] + ' (each item used ≤ 1 time)', 'is-bright')
  }

  for (let w = 0; w <= capacity; w++) {
    const x = xOf(w)
    let cls = frame.dp[w] > 0 ? 'is-window' : 'is-alt'
    if (frame.phase === 'done' && w === capacity) cls = 'is-active'
    else if (w === frame.w) cls = frame.phase === 'update' ? 'is-active' : 'is-bad'
    else if (w === frame.src) cls = 'is-good'
    cell(g, x, dpY, cw, 28, frame.dp[w], cls)
    label(g, x + cw / 2, dpY + 40, 'w=' + w, w === frame.w || w === frame.src ? 'is-bright' : 'is-muted')
  }

  const footY = 164
  const foot = frame.phase === 'done'
    ? 'optimal 0/1 value dp[' + capacity + '] = ' + frame.dp[capacity] + ' in O(N·W) time, O(W) space'
    : 'green = prev-row dp[w−wt] · backward sweep prevents item reuse'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: grid_and_paths_dp (Grid Paths DP with Obstacles) ----
export function parseGridPathsLesson(text) {
  const rows = String(text ?? '').trim().split(/[/;\n]+/).map(r => r.trim().replace(/\s+/g, '')).filter(Boolean)
  if (rows.length < 2 || rows.length > 5) return undefined
  const cols = rows[0].length
  if (cols < 2 || cols > 6) return undefined
  const grid = []
  for (const row of rows) {
    if (row.length !== cols || /[^.#01]/.test(row)) return undefined
    grid.push([...row].map(ch => (ch === '#' || ch === '1' ? 1 : 0)))
  }
  return { grid }
}

export function buildGridPathsLesson(preset) {
  const grid = preset.grid.map(row => row.slice())
  const R = grid.length
  const C = grid[0].length
  const dp = Array.from({ length: R }, () => new Array(C).fill(null))
  const view = { grid, R, C }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    r: -1,
    c: -1,
    dp: dp.map(row => row.slice()),
    vars: { grid: R + '×' + C, moves: 'Right / Down' },
    explain: 'Count paths from (0, 0) to (' + (R - 1) + ', ' + (C - 1) + ') moving only Right or Down: dp[r][c] = dp[r−1][c] + dp[r][c−1], with blocked walls forced to 0.'
  })

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (grid[r][c] === 1) {
        dp[r][c] = 0
        frames.push({
          view,
          phase: 'wall',
          r,
          c,
          up: 0,
          left: 0,
          dp: dp.map(row => row.slice()),
          vars: { cell: `(${r},${c})`, type: 'wall', 'dp[r][c]': 0 },
          explain: 'Cell (' + r + ', ' + c + ') is blocked by a wall: force dp[' + r + '][' + c + '] = 0 paths.'
        })
      } else if (r === 0 && c === 0) {
        dp[0][0] = 1
        frames.push({
          view,
          phase: 'base',
          r: 0,
          c: 0,
          up: 0,
          left: 0,
          dp: dp.map(row => row.slice()),
          vars: { cell: '(0,0)', 'dp[0][0]': 1 },
          explain: 'Base case: start cell (0, 0) is open, so dp[0][0] = 1 way to stand at the origin.'
        })
      } else {
        const up = r > 0 ? dp[r - 1][c] : 0
        const left = c > 0 ? dp[r][c - 1] : 0
        dp[r][c] = up + left
        frames.push({
          view,
          phase: 'fill',
          r,
          c,
          up,
          left,
          fromUp: r > 0,
          fromLeft: c > 0,
          dp: dp.map(row => row.slice()),
          vars: { cell: `(${r},${c})`, up, left, 'dp[r][c]': dp[r][c] },
          explain: 'Cell (' + r + ', ' + c + '): dp[' + r + '][' + c + '] = ' + up + ' (up) + ' + left + ' (left) = ' + dp[r][c] + '.'
        })
      }
    }
  }

  const answer = dp[R - 1][C - 1]
  frames.push({
    view,
    phase: 'done',
    r: R - 1,
    c: C - 1,
    dp: dp.map(row => row.slice()),
    vars: { target: `(${R - 1},${C - 1})`, paths: answer },
    explain: 'Grid DP complete: there are ' + answer + ' valid Right/Down path(s) from (0, 0) to (' + (R - 1) + ', ' + (C - 1) + ').'
  })

  return {
    frames: frames.list,
    summary: answer + ' path(s)',
    answer,
    dp: dp.map(row => row.slice())
  }
}

export function renderGridPathsLesson(g, frame) {
  const { grid, R, C } = frame.view
  const cw = 48
  const ch = 32
  const gap = 6
  const gridW = C * (cw + gap) - gap
  const totalW = Math.max(468, gridW + 96)
  const startX = Math.round((totalW - gridW) / 2)
  const startY = 38

  label(g, totalW / 2, 14, 'Grid Paths DP: dp[r][c] = dp[r−1][c] + dp[r][c−1] (walls = 0)', 'is-muted')

  for (let c = 0; c < C; c++) {
    label(g, startX + c * (cw + gap) + cw / 2, startY - 8, 'c=' + c, c === frame.c ? 'is-bright' : 'is-muted')
  }
  for (let r = 0; r < R; r++) {
    label(g, startX - 14, startY + r * (ch + gap) + ch / 2 + 3, 'r' + r, r === frame.r ? 'is-bright' : 'is-muted')
  }

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const x = startX + c * (cw + gap)
      const y = startY + r * (ch + gap)
      const isWall = grid[r][c] === 1
      const val = frame.dp[r][c]
      const isAct = frame.r === r && frame.c === c
      const isUpSrc = frame.phase === 'fill' && frame.fromUp && r === frame.r - 1 && c === frame.c
      const isLeftSrc = frame.phase === 'fill' && frame.fromLeft && r === frame.r && c === frame.c - 1

      let cls = val === null ? 'is-dim' : val === 0 ? 'is-zero' : 'is-good'
      if (isWall) cls = isAct ? 'is-bad' : 'is-wall'
      else if (isAct) cls = 'is-active'
      else if (isUpSrc || isLeftSrc) cls = 'is-window'
      cell(g, x, y, cw, ch, isWall ? 'WALL' : val === null ? '·' : val, cls)
    }
  }

  // Draw incoming arrows into active cell during fill
  if (frame.phase === 'fill') {
    const tx = startX + frame.c * (cw + gap)
    const ty = startY + frame.r * (ch + gap)
    if (frame.fromUp) {
      g.append(svg('line', { x1: tx + cw / 2, y1: ty - gap, x2: tx + cw / 2, y2: ty, stroke: '#46c94c', 'stroke-width': 2.2 }))
    }
    if (frame.fromLeft) {
      g.append(svg('line', { x1: tx - gap, y1: ty + ch / 2, x2: tx, y2: ty + ch / 2, stroke: '#46c94c', 'stroke-width': 2.2 }))
    }
  }

  const footY = startY + R * (ch + gap) + 18
  const foot = frame.phase === 'done'
    ? 'total paths to (' + (R - 1) + ', ' + (C - 1) + ') = ' + frame.dp[R - 1][C - 1]
    : frame.phase === 'fill'
      ? 'dp[' + frame.r + '][' + frame.c + '] = ' + frame.up + ' (above) + ' + frame.left + ' (left) = ' + frame.dp[frame.r][frame.c]
      : 'row-by-row transition adds paths from above and left · WALL cells hold 0'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: tree_dp (Max Weight Independent Set dp[u][0/1]) ----
export function parseTreeDp(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 2) return undefined
  const parent = splitNumbers(parts[0])
  const weights = splitNumbers(parts[1])
  if (!validateRootedTree(parent)) return undefined
  if (weights.length !== parent.length || weights.some(v => !Number.isInteger(v) || v < 1 || v > 30)) return undefined
  return { parent, weights }
}

export function buildTreeDp(preset) {
  const parent = preset.parent.slice()
  const weights = preset.weights.slice()
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)

  const depth = new Array(n).fill(0)
  const slot = new Array(n).fill(0)
  let leaves = 0
  const place = (u, d) => {
    depth[u] = d
    if (!children[u].length) {
      slot[u] = leaves++
      return slot[u]
    }
    const cs = children[u].map(c => place(c, d + 1))
    slot[u] = (cs[0] + cs[cs.length - 1]) / 2
    return slot[u]
  }
  place(0, 0)
  const maxDepth = Math.max(1, ...depth)
  const leftW = Math.max(296, leaves > 1 ? (leaves - 1) * 64 + 80 : 296)
  const xGap = leaves > 1 ? Math.min(64, Math.floor((leftW - 80) / (leaves - 1))) : 0
  const yGap = leaves === 1
    ? Math.max(46, Math.min(54, Math.floor(168 / maxDepth)))
    : Math.max(52, Math.min(56, Math.floor(176 / maxDepth)))
  const startX = leaves > 1 ? Math.round((leftW - (leaves - 1) * xGap) / 2) : leftW / 2 - 22
  const pos = Array.from({ length: n }, (_, i) => [startX + slot[i] * xGap, 34 + depth[i] * yGap])
  const treeH = 34 + maxDepth * yGap + 38
  const rightW = 176
  const totalW = leftW + 12 + rightW + 12
  const view = { n, parent, weights, children, pos, leaves, leftW, rightW, totalW, treeH }

  const dp0 = new Array(n).fill(null)
  const dp1 = new Array(n).fill(null)
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    active: -1,
    activeChildren: [],
    dp0: dp0.slice(),
    dp1: dp1.slice(),
    chosen: [],
    vars: { n, recurrence: 'skip=Σmax, take=w+Σskip' },
    explain: 'Tree DP (Max Weight Independent Set): compute (skip, take) = (dp[u][0], dp[u][1]) bottom-up in post-order so no two adjacent nodes are both taken.'
  })

  const dfs = u => {
    for (const c of children[u]) dfs(c)
    let skip = 0
    let take = weights[u]
    for (const c of children[u]) {
      skip += Math.max(dp0[c], dp1[c])
      take += dp0[c]
    }
    dp0[u] = skip
    dp1[u] = take
    frames.push({
      view,
      phase: children[u].length ? 'combine' : 'leaf',
      active: u,
      activeChildren: children[u].slice(),
      dp0: dp0.slice(),
      dp1: dp1.slice(),
      chosen: [],
      vars: { node: u, w: weights[u], 'dp[u][0] skip': skip, 'dp[u][1] take': take },
      explain: children[u].length
        ? 'Post-order node ' + u + ' (w=' + weights[u] + '): skip = Σmax(children) = ' + skip + ', take = ' + weights[u] + ' + Σskip(children) = ' + take + '.'
        : 'Leaf node ' + u + ' (w=' + weights[u] + '): skip = 0, take = ' + weights[u] + '.'
    })
  }
  dfs(0)

  // Reconstruct optimal independent set
  const chosen = []
  const recon = (u, parentTaken) => {
    const takeU = !parentTaken && dp1[u] > dp0[u]
    if (takeU) chosen.push(u)
    for (const c of children[u]) recon(c, takeU)
  }
  recon(0, false)
  chosen.sort((a, b) => a - b)
  const best = Math.max(dp0[0], dp1[0])

  frames.push({
    view,
    phase: 'done',
    active: 0,
    activeChildren: [],
    dp0: dp0.slice(),
    dp1: dp1.slice(),
    chosen: chosen.slice(),
    vars: { bestWeight: best, chosenSet: chosen.slice(), 'root (skip,take)': `${dp0[0]}/${dp1[0]}` },
    explain: 'Optimal Max Weight Independent Set = {' + chosen.join(', ') + '} with total weight max(dp[0][0]=' + dp0[0] + ', dp[0][1]=' + dp1[0] + ') = ' + best + '.'
  })

  return {
    frames: frames.list,
    summary: 'MWIS = ' + best + ' ({' + chosen.join(',') + '})',
    best,
    dp0: dp0.slice(),
    dp1: dp1.slice(),
    chosen
  }
}

export function renderTreeDp(g, frame) {
  const { n, parent, weights, pos, leaves, leftW, rightW, totalW, treeH } = frame.view
  const actChildSet = new Set(frame.activeChildren ?? [])
  const chosenSet = new Set(frame.chosen ?? [])
  const radius = 13

  label(g, leftW / 2, 14, 'Weighted Tree · (skip / take)', 'is-muted')

  // Edges
  for (let i = 1; i < n; i++) {
    const p = parent[i]
    const isActEdge = frame.active === p && actChildSet.has(i)
    g.append(svg('line', {
      x1: pos[p][0].toFixed(1), y1: pos[p][1].toFixed(1),
      x2: pos[i][0].toFixed(1), y2: pos[i][1].toFixed(1),
      stroke: isActEdge ? '#46c94c' : '#52525b', 'stroke-width': isActEdge ? 2.4 : 1.3
    }))
  }

  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const computed = frame.dp0[i] !== null
    const isAct = frame.active === i && frame.phase !== 'done'
    const isChosen = frame.phase === 'done' && chosenSet.has(i)
    const cls = isAct || isChosen ? ' is-active' : actChildSet.has(i) || computed ? ' is-good' : ''
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: radius, class: 'viz-node' + cls }))
    label(g, x, y + 3.5, i, 'is-bright')

    const tag = computed ? 'w' + weights[i] + ' ' + frame.dp0[i] + '/' + frame.dp1[i] : 'w=' + weights[i]
    const tagCls = isAct || isChosen ? 'is-good' : computed ? 'is-bright' : 'is-muted'
    if (leaves === 1) {
      g.append(svg('text', { x: (x + 18).toFixed(1), y: (y + 3.5).toFixed(1), class: 'viz-label ' + tagCls + ' is-left', 'text-anchor': 'start' }, tag))
    } else {
      label(g, x, y + 24, tag, tagCls)
    }
  }

  // Right pane: DP state table
  const rightX = leftW + 12
  const contentH = Math.max(treeH, 48 + n * 24 + 14)
  g.append(svg('line', { x1: leftW + 4, y1: 10, x2: leftW + 4, y2: contentH, stroke: '#2f2f2f', 'stroke-width': 1 }))
  label(g, rightX + rightW / 2, 14, 'DP Table (skip | take)', 'is-bright')
  label(g, rightX + 20, 32, 'u(w)', 'is-muted')
  label(g, rightX + 78, 32, 'dp[0]', 'is-muted')
  label(g, rightX + 136, 32, 'dp[1]', 'is-muted')

  for (let i = 0; i < n; i++) {
    const ry = 40 + i * 24
    const isAct = frame.active === i && frame.phase !== 'done'
    const isChosen = frame.phase === 'done' && chosenSet.has(i)
    label(g, rightX + 20, ry + 13, i + '(' + weights[i] + ')', isAct || isChosen ? 'is-bright' : 'is-muted')
    const s0 = frame.dp0[i] === null ? '·' : frame.dp0[i]
    const s1 = frame.dp1[i] === null ? '·' : frame.dp1[i]
    const c0 = frame.dp0[i] === null ? 'is-dim' : isAct ? 'is-window' : frame.phase === 'done' && !isChosen ? 'is-good' : 'is-alt'
    const c1 = frame.dp1[i] === null ? 'is-dim' : isAct || isChosen ? 'is-active' : 'is-alt'
    cell(g, rightX + 52, ry, 52, 20, s0, c0)
    cell(g, rightX + 110, ry, 52, 20, s1, c1)
  }

  const footY = contentH + 14
  const foot = frame.phase === 'done'
    ? 'chosen MWIS = {' + frame.chosen.join(', ') + '} · total weight = ' + Math.max(frame.dp0[0], frame.dp1[0])
    : 'dp[u][0] = Σ max(child) · dp[u][1] = w[u] + Σ dp[child][0]'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: graph_traversal_bfs_dfs (BFS Shortest-Hop Layers) ----
export function parseBfsLesson(text) {
  const trimmed = String(text ?? '').trim()
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 8) return undefined
  const tokens = trimmed.slice(colon + 1).trim().split(/[\s,;]+/).filter(Boolean)
  if (!tokens.length || tokens.length > 14) return undefined
  const seen = new Set()
  const edges = []
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)[-,](\d+)$/)
    if (!m) return undefined
    const u = Number(m[1])
    const v = Number(m[2])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v) return undefined
    const k = Math.min(u, v) + '-' + Math.max(u, v)
    if (!seen.has(k)) {
      seen.add(k)
      edges.push([u, v])
    }
  }
  return { n, start: 0, edges }
}

export function buildBfsLesson(preset) {
  const n = preset.n
  const start = preset.start ?? 0
  const edges = preset.edges.map(([u, v]) => [u, v])
  const adj = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    adj[v].push(u)
  }
  for (let i = 0; i < n; i++) adj[i].sort((a, b) => a - b)

  const cx = 152
  const cy = 122
  const rad = 66
  const pos = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]
  })
  const view = { n, start, edges, pos, cx, cy }
  const frames = new Frames()

  const dist = new Array(n).fill(-1)
  const parent = new Array(n).fill(-1)
  const queue = [start]
  const order = []
  dist[start] = 0

  frames.push({
    view,
    phase: 'init',
    active: start,
    activeEdge: null,
    dist: dist.slice(),
    parent: parent.slice(),
    queue: queue.slice(),
    order: [],
    vars: { source: start, 'dist[0]': 0, queue: queue.slice() },
    explain: 'Start BFS from source ' + start + ': set dist[' + start + '] = 0 and push ' + start + ' onto the FIFO queue.'
  })

  while (queue.length > 0) {
    const u = queue.shift()
    order.push(u)
    frames.push({
      view,
      phase: 'pop',
      active: u,
      activeEdge: null,
      dist: dist.slice(),
      parent: parent.slice(),
      queue: queue.slice(),
      order: order.slice(),
      vars: { pop: u, layer: dist[u], queue: queue.slice() },
      explain: 'Pop front vertex ' + u + ' (layer d = ' + dist[u] + ') from FIFO queue and scan its neighbors.'
    })

    for (const v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1
        parent[v] = u
        queue.push(v)
        frames.push({
          view,
          phase: 'discover',
          active: u,
          discovered: v,
          activeEdge: [u, v],
          dist: dist.slice(),
          parent: parent.slice(),
          queue: queue.slice(),
          order: order.slice(),
          vars: { from: u, discover: v, ['dist[' + v + ']']: dist[v], queue: queue.slice() },
          explain: 'Discover unvisited neighbor ' + v + ' via ' + u + '–' + v + ': set dist[' + v + '] = ' + dist[v] + ', parent[' + v + '] = ' + u + ', enqueue ' + v + '.'
        })
      } else {
        frames.push({
          view,
          phase: 'skip',
          active: u,
          discovered: -1,
          activeEdge: [u, v],
          dist: dist.slice(),
          parent: parent.slice(),
          queue: queue.slice(),
          order: order.slice(),
          vars: { from: u, neighbor: v, status: 'already visited (d=' + dist[v] + ')' },
          explain: 'Skip edge ' + u + '–' + v + ': vertex ' + v + ' was already discovered at layer d = ' + dist[v] + '.'
        })
      }
    }
  }

  const reachable = dist.filter(d => d >= 0).length
  frames.push({
    view,
    phase: 'done',
    active: -1,
    activeEdge: null,
    dist: dist.slice(),
    parent: parent.slice(),
    queue: [],
    order: order.slice(),
    vars: { visited: reachable + '/' + n, dist: dist.map(d => (d < 0 ? '∞' : d)) },
    explain: 'BFS complete: discovered ' + reachable + '/' + n + ' vertices in exact non-decreasing shortest-hop layer order [' + order.join(' → ') + '].'
  })

  return {
    frames: frames.list,
    summary: reachable + '/' + n + ' reached · max d=' + Math.max(0, ...dist),
    dist: dist.slice(),
    parent: parent.slice(),
    order: order.slice()
  }
}

export function renderBfsLesson(g, frame) {
  const { n, edges, pos, cx, cy } = frame.view
  const totalW = 516
  const eKey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b)
  const actKey = frame.activeEdge ? eKey(frame.activeEdge[0], frame.activeEdge[1]) : ''
  const treeKeys = new Set()
  for (let i = 0; i < n; i++) if (frame.parent[i] >= 0) treeKeys.add(eKey(i, frame.parent[i]))

  label(g, cx, 14, 'Unweighted Graph (BFS Layers)', 'is-muted')

  for (const [u, v] of edges) {
    const k = eKey(u, v)
    const isAct = k === actKey
    const isTree = treeKeys.has(k)
    const stroke = isAct ? (frame.phase === 'skip' ? '#f26b61' : '#f3ede0') : isTree ? '#46c94c' : '#3f3f46'
    const sw = isAct ? 2.8 : isTree ? 2.1 : 1.3
    const attrs = { x1: pos[u][0].toFixed(1), y1: pos[u][1].toFixed(1), x2: pos[v][0].toFixed(1), y2: pos[v][1].toFixed(1), stroke, 'stroke-width': sw }
    if (isAct && frame.phase === 'skip') attrs['stroke-dasharray'] = '4 3'
    g.append(svg('line', attrs))
  }

  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const visited = frame.dist[i] >= 0
    const isAct = frame.active === i || (frame.phase === 'discover' && frame.discovered === i)
    const cls = isAct ? ' is-active' : visited ? ' is-good' : ''
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 13, class: 'viz-node' + cls }))
    label(g, x, y + 3.5, i, 'is-bright')

    const dx = x - cx
    const dy = y - cy
    const len = Math.max(1, Math.hypot(dx, dy))
    const bx = x + (dx / len) * 25
    const by = y + (dy / len) * 23 + 3
    const dTag = visited ? 'd=' + frame.dist[i] : 'd=∞'
    label(g, bx, by, dTag, isAct ? 'is-bright' : visited ? 'is-good' : 'is-muted')
  }

  // Right pane: FIFO Queue & BFS Discovery Order
  g.append(svg('line', { x1: 304, y1: 10, x2: 304, y2: 214, stroke: '#2f2f2f', 'stroke-width': 1 }))
  const rx = 316
  label(g, rx + 90, 16, 'FIFO Queue Q[]', 'is-bright')
  if (!frame.queue.length) {
    cell(g, rx + 60, 26, 60, 22, 'empty', 'is-dim')
  } else {
    frame.queue.slice(0, 8).forEach((v, idx) => {
      const col = idx % 4
      const row = Math.floor(idx / 4)
      cell(g, rx + col * 46, 26 + row * 28, 42, 22, v + '(d' + frame.dist[v] + ')', idx === 0 ? 'is-active' : 'is-window')
    })
  }

  label(g, rx + 90, 108, 'Expanded Order', 'is-bright')
  if (!frame.order.length) {
    cell(g, rx + 60, 118, 60, 22, 'none', 'is-dim')
  } else {
    frame.order.slice(0, 8).forEach((v, idx) => {
      const col = idx % 4
      const row = Math.floor(idx / 4)
      cell(g, rx + col * 46, 118 + row * 28, 42, 22, v + '(d' + frame.dist[v] + ')', idx === frame.order.length - 1 && frame.phase === 'pop' ? 'is-active' : 'is-good')
    })
  }

  const footY = 230
  const foot = frame.phase === 'done'
    ? 'BFS tree edges (green) give exact shortest-hop paths from source 0'
    : 'green = BFS parent tree · red dashed = already visited · FIFO order'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: shortest_path_bellman_floyd (Bellman-Ford & Negative Cycle Check) ----
export function parseBellmanFord(text) {
  const trimmed = String(text ?? '').trim()
  const colon = trimmed.indexOf(':')
  if (colon < 0) return undefined
  const n = Number(trimmed.slice(0, colon).trim())
  if (!Number.isInteger(n) || n < 3 || n > 6) return undefined
  const tokens = trimmed.slice(colon + 1).trim().split(/[\s,;]+/).filter(Boolean)
  if (tokens.length < 2 || tokens.length > 10) return undefined
  const edgeMap = new Map()
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)->(\d+):(-?\d+)$/)
    if (!m) return undefined
    const u = Number(m[1])
    const v = Number(m[2])
    const w = Number(m[3])
    if (u < 0 || u >= n || v < 0 || v >= n || u === v || w < -20 || w > 20) return undefined
    const key = u + '->' + v
    if (!edgeMap.has(key)) edgeMap.set(key, [u, v, w])
    else if (w < edgeMap.get(key)[2]) edgeMap.get(key)[2] = w
  }
  const edges = [...edgeMap.values()]
  return { n, start: 0, edges }
}

export function buildBellmanFord(preset) {
  const n = preset.n
  const start = preset.start ?? 0
  const edges = preset.edges.map(([u, v, w]) => [u, v, w])
  const INF = 1e9
  const cx = 160
  const cy = 118
  const rad = 64
  const pos = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]
  })
  const view = { n, start, edges, pos, cx, cy, INF }
  const frames = new Frames()

  const dist = new Array(n).fill(INF)
  dist[start] = 0
  const fmtD = d => (d >= INF ? '∞' : d)

  frames.push({
    view,
    phase: 'init',
    pass: 0,
    activeEdge: -1,
    activeNode: start,
    dist: dist.slice(),
    hasNegativeCycle: false,
    vars: { V: n, E: edges.length, maxPasses: n - 1, 'dist[0]': 0 },
    explain: 'Bellman-Ford on ' + n + ' vertices with signed edge weights: set dist[' + start + '] = 0 and relax all ' + edges.length + ' edges for up to V−1 = ' + (n - 1) + ' passes.'
  })

  let ranAllPasses = true
  let convergedPass = n - 1
  for (let pass = 1; pass <= n - 1; pass++) {
    let changed = false
    edges.forEach(([u, v, w], eid) => {
      if (dist[u] < INF && dist[u] + w < dist[v]) {
        const old = dist[v]
        dist[v] = dist[u] + w
        changed = true
        frames.push({
          view,
          phase: 'relax',
          pass,
          activeEdge: eid,
          activeNode: v,
          dist: dist.slice(),
          hasNegativeCycle: false,
          vars: { pass: pass + '/' + (n - 1), edge: `${u}→${v} (${w})`, old: fmtD(old), newDist: dist[v] },
          explain: 'Pass ' + pass + ': relax ' + u + ' → ' + v + ' (w=' + w + '): dist[' + u + ']+' + w + ' = ' + dist[v] + ' < ' + fmtD(old) + ' → update dist[' + v + '] ← ' + dist[v] + '.'
        })
      }
    })
    frames.push({
      view,
      phase: 'pass_end',
      pass,
      activeEdge: -1,
      activeNode: -1,
      changed,
      dist: dist.slice(),
      hasNegativeCycle: false,
      vars: { pass: pass + '/' + (n - 1), updated: changed ? 'yes' : 'none (early stop)', dist: dist.map(fmtD) },
      explain: changed
        ? 'End of pass ' + pass + '/' + (n - 1) + ': at least one shortest path improved; continue to next pass.'
        : 'End of pass ' + pass + '/' + (n - 1) + ': zero edges relaxed — all shortest paths have converged early (no negative cycle reachable).'
    })
    if (!changed) {
      ranAllPasses = false
      convergedPass = pass
      break
    }
  }

  let hasNegativeCycle = false
  let negEdge = -1
  if (ranAllPasses) {
    for (let eid = 0; eid < edges.length; eid++) {
      const [u, v, w] = edges[eid]
      if (dist[u] < INF && dist[u] + w < dist[v]) {
        hasNegativeCycle = true
        negEdge = eid
        frames.push({
          view,
          phase: 'neg_cycle',
          pass: n,
          activeEdge: eid,
          activeNode: v,
          dist: dist.slice(),
          hasNegativeCycle: true,
          vars: { pass: 'V=' + n, triggerEdge: `${u}→${v} (${w})`, verdict: 'NEGATIVE CYCLE' },
          explain: 'Pass V = ' + n + ' check: edge ' + u + ' → ' + v + ' (w=' + w + ') STILL relaxes (' + (dist[u] + w) + ' < ' + dist[v] + ') → reachable negative-weight cycle detected!'
        })
        break
      }
    }
  }

  frames.push({
    view,
    phase: 'done',
    pass: hasNegativeCycle ? n : convergedPass,
    activeEdge: negEdge,
    activeNode: -1,
    dist: dist.slice(),
    hasNegativeCycle,
    vars: { hasNegativeCycle: hasNegativeCycle ? 'YES' : 'NO', dist: dist.map(fmtD) },
    explain: hasNegativeCycle
      ? 'Bellman-Ford halted: reachable negative cycle makes shortest paths unbounded (−∞).'
      : !ranAllPasses
        ? 'Converged early on pass ' + convergedPass + ' — no negative cycle reachable. Final shortest distances from ' + start + ' are [' + dist.map(fmtD).join(', ') + '].'
        : 'Pass V verified zero further relaxations: final shortest distances from ' + start + ' are [' + dist.map(fmtD).join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: hasNegativeCycle ? 'negative cycle detected' : 'dist [' + dist.map(fmtD).join(', ') + ']',
    dist: dist.map(d => (d >= INF ? null : d)),
    hasNegativeCycle
  }
}

export function renderBellmanFord(g, frame) {
  const { n, edges, pos, cx, cy, INF } = frame.view
  const totalW = 488
  const fmtD = d => (d >= INF ? '∞' : String(d))

  label(g, cx, 14, 'Directed Weighted Graph (Bellman-Ford)', 'is-muted')

  // Directed edges with subtle curve so opposite edges never collide
  edges.forEach(([u, v, w], eid) => {
    const [x1, y1] = pos[u]
    const [x2, y2] = pos[v]
    const isAct = frame.activeEdge === eid
    const isNegTrigger = frame.hasNegativeCycle && isAct
    const stroke = isNegTrigger ? '#f26b61' : isAct ? '#46c94c' : w < 0 ? '#a8554f' : '#52525b'
    const textCls = isNegTrigger ? 'is-bad' : isAct ? 'is-bright' : w < 0 ? 'is-bad' : 'is-muted'
    drawJumpArc(g, x1, y1, x2, y2, 16, {
      stroke,
      width: isAct ? 2.4 : 1.3,
      trimStart: 14,
      trimEnd: 15,
      text: String(w),
      textCls
    })
  })

  // Vertices
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const finite = frame.dist[i] < INF
    const isAct = frame.activeNode === i
    const isNegNode = frame.hasNegativeCycle && isAct
    const attrs = { cx: x.toFixed(1), cy: y.toFixed(1), r: 13, class: 'viz-node' + (isNegNode ? '' : isAct ? ' is-active' : finite ? ' is-good' : '') }
    if (isNegNode) {
      attrs.fill = '#5c2a24'
      attrs.stroke = '#f26b61'
      attrs['stroke-width'] = 2
    }
    g.append(svg('circle', attrs))
    label(g, x, y + 3.5, i, 'is-bright')
  }

  // Right pane: dist[] table + pass badge
  g.append(svg('line', { x1: 312, y1: 10, x2: 312, y2: 210, stroke: '#2f2f2f', 'stroke-width': 1 }))
  const rx = 324
  const passTitle = frame.phase === 'neg_cycle' || (frame.phase === 'done' && frame.hasNegativeCycle)
    ? 'Pass V=' + n + ' (CYCLE!)'
    : 'Pass ' + frame.pass + ' / ' + (n - 1) + ' · dist[]'
  label(g, rx + 76, 16, passTitle, frame.hasNegativeCycle ? 'is-bad' : 'is-bright')

  for (let i = 0; i < n; i++) {
    const ry = 28 + i * 28
    const finite = frame.dist[i] < INF
    const isAct = frame.activeNode === i
    let cls = finite ? 'is-window' : 'is-dim'
    if (frame.hasNegativeCycle && isAct) cls = 'is-bad'
    else if (isAct) cls = 'is-active'
    else if (frame.phase === 'done' && !frame.hasNegativeCycle && finite) cls = 'is-good'
    cell(g, rx + 8, ry, 54, 22, 'v = ' + i, 'is-alt')
    cell(g, rx + 68, ry, 76, 22, 'd = ' + fmtD(frame.dist[i]), cls)
  }

  const footY = 226
  const foot = frame.phase === 'done'
    ? (frame.hasNegativeCycle ? 'negative-weight cycle detected on Pass V — no finite shortest paths' : 'all shortest paths optimal after ≤ V−1 passes: [' + frame.dist.map(fmtD).join(', ') + ']')
    : 'relax all edges V−1 times; any relaxation on Pass V proves a negative cycle'
  label(g, totalW / 2, footY, foot, frame.hasNegativeCycle ? 'is-bad' : frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: tree_basics_and_euler_tour (DFS Euler Tour: tin / tout Subtree Flattening) ----
export function parseEulerTourLesson(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length < 1 || parts.length > 2) return undefined
  const parent = splitNumbers(parts[0])
  if (!validateRootedTree(parent)) return undefined
  const n = parent.length
  let query = Math.min(1, n - 1)
  if (parts.length === 2) {
    const q = Number(parts[1])
    if (!Number.isInteger(q) || q < 0 || q >= n) return undefined
    query = q
  }
  return { parent, query }
}

export function buildEulerTourLesson(preset) {
  const parent = preset.parent.slice()
  const n = parent.length
  const query = Math.max(0, Math.min(n - 1, preset.query ?? 1))
  const children = Array.from({ length: n }, () => [])
  for (let i = 1; i < n; i++) children[parent[i]].push(i)
  for (let i = 0; i < n; i++) children[i].sort((a, b) => a - b)

  // Compute depths and clean non-overlapping tree layout
  const depth = new Array(n).fill(0)
  const leaves = []
  const dfsLayout = u => {
    if (!children[u].length) {
      leaves.push(u)
      return
    }
    for (const c of children[u]) {
      depth[c] = depth[u] + 1
      dfsLayout(c)
    }
  }
  dfsLayout(0)
  const maxDepth = Math.max(0, ...depth)
  const totalW = 492
  const marginX = 48
  const topY = 40
  const yGap = 46
  const pos = Array.from({ length: n }, () => [0, 0])
  leaves.forEach((u, idx) => {
    const x = leaves.length === 1
      ? totalW / 2
      : marginX + (idx / (leaves.length - 1)) * (totalW - 2 * marginX)
    pos[u] = [x, topY + depth[u] * yGap]
  })
  const assignInternal = u => {
    if (!children[u].length) return pos[u][0]
    let sum = 0
    for (const c of children[u]) sum += assignInternal(c)
    pos[u] = [sum / children[u].length, topY + depth[u] * yGap]
    return pos[u][0]
  }
  assignInternal(0)
  const treeBottom = topY + maxDepth * yGap + 28
  const view = { n, parent, children, query, pos, leafCount: leaves.length, totalW, treeBottom }

  const tin = new Array(n).fill(-1)
  const tout = new Array(n).fill(-1)
  const tour = new Array(n).fill(null)
  let timer = 0
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    active: -1,
    activeEdge: null,
    timer: 0,
    tin: tin.slice(),
    tout: tout.slice(),
    tour: tour.slice(),
    subtreeSet: [],
    vars: { n, timer: 0, query: 'subtree(' + query + ')' },
    explain: 'Run DFS from root 0: record entry time tin[u] = timer++ into tour[], recurse on children, then close with tout[u] = timer − 1.'
  })

  const dfs = u => {
    tin[u] = timer
    tour[timer] = u
    timer++
    frames.push({
      view,
      phase: 'enter',
      active: u,
      activeEdge: parent[u] >= 0 ? [parent[u], u] : null,
      timer,
      tin: tin.slice(),
      tout: tout.slice(),
      tour: tour.slice(),
      subtreeSet: [],
      vars: { event: 'enter ' + u, ['tin[' + u + ']']: tin[u], ['tour[' + tin[u] + ']']: u, timer },
      explain: 'Enter node ' + u + ': assign tin[' + u + '] = ' + tin[u] + ', place ' + u + ' at tour[' + tin[u] + '], and advance timer to ' + timer + '.'
    })
    for (const c of children[u]) dfs(c)
    tout[u] = timer - 1
    frames.push({
      view,
      phase: 'exit',
      active: u,
      activeEdge: null,
      timer,
      tin: tin.slice(),
      tout: tout.slice(),
      tour: tour.slice(),
      subtreeSet: [],
      vars: { event: 'exit ' + u, ['tin[' + u + ']']: tin[u], ['tout[' + u + ']']: tout[u], size: tout[u] - tin[u] + 1 },
      explain: 'Exit node ' + u + ': all descendants finished, so tout[' + u + '] = ' + tout[u] + ' (subtree spans [' + tin[u] + '..' + tout[u] + ']).'
    })
  }
  dfs(0)

  const subtreeNodes = []
  for (let u = 0; u < n; u++) {
    if (tin[u] >= tin[query] && tin[u] <= tout[query]) subtreeNodes.push(u)
  }
  frames.push({
    view,
    phase: 'done',
    active: query,
    activeEdge: null,
    timer,
    tin: tin.slice(),
    tout: tout.slice(),
    tour: tour.slice(),
    subtreeSet: subtreeNodes.slice(),
    vars: { query: 'subtree(' + query + ')', range: '[' + tin[query] + '..' + tout[query] + ']', nodes: subtreeNodes.slice() },
    explain: 'Subtree of node ' + query + ' flattens to one contiguous slice tour[' + tin[query] + '..' + tout[query] + '] = [' + tour.slice(tin[query], tout[query] + 1).join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: 'subtree(' + query + ') = tour[' + tin[query] + '..' + tout[query] + ']',
    tin: tin.slice(),
    tout: tout.slice(),
    tour: tour.slice(),
    query,
    subtreeNodes
  }
}

export function renderEulerTourLesson(g, frame) {
  const { n, parent, query, pos, leafCount, totalW, treeBottom } = frame.view
  const subSet = new Set(frame.subtreeSet ?? [])
  const radius = 13

  label(g, totalW / 2, 14, 'DFS Euler Tour: tin / tout Subtree Flattening', 'is-muted')

  // Tree edges
  for (let i = 1; i < n; i++) {
    const p = parent[i]
    const isActEdge = frame.activeEdge && frame.activeEdge[0] === p && frame.activeEdge[1] === i
    const isSubEdge = frame.phase === 'done' && subSet.has(p) && subSet.has(i)
    g.append(svg('line', {
      x1: pos[p][0].toFixed(1), y1: pos[p][1].toFixed(1),
      x2: pos[i][0].toFixed(1), y2: pos[i][1].toFixed(1),
      stroke: isActEdge || isSubEdge ? '#46c94c' : '#52525b',
      'stroke-width': isActEdge || isSubEdge ? 2.3 : 1.3
    }))
  }

  // Tree nodes
  for (let i = 0; i < n; i++) {
    const [x, y] = pos[i]
    const isAct = frame.active === i
    const isSub = frame.phase === 'done' && subSet.has(i)
    const visited = frame.tin[i] >= 0
    const cls = isAct ? ' is-active' : isSub || visited ? ' is-good' : ''
    g.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: radius, class: 'viz-node' + cls }))
    label(g, x, y + 3.5, i, 'is-bright')

    const inStr = frame.tin[i] >= 0 ? frame.tin[i] : '·'
    const outStr = frame.tout[i] >= 0 ? frame.tout[i] : '·'
    const tag = '[' + inStr + ',' + outStr + ']'
    const tagCls = isAct ? 'is-bright' : isSub ? 'is-good' : visited ? 'is-good' : 'is-muted'
    if (leafCount <= 2) {
      const flipLeft = x > totalW - 72
      g.append(svg('text', {
        x: (flipLeft ? x - 18 : x + 18).toFixed(1),
        y: (y + 3.5).toFixed(1),
        class: 'viz-label ' + tagCls + (flipLeft ? ' is-right' : ' is-left'),
        'text-anchor': flipLeft ? 'end' : 'start'
      }, tag))
    } else {
      label(g, x, y + 24, tag, tagCls)
    }
  }

  // Divider and flattened tour[] array
  const divY = treeBottom + 6
  g.append(svg('line', { x1: 18, y1: divY, x2: totalW - 18, y2: divY, stroke: '#2f2f2f', 'stroke-width': 1 }))
  const arrLabelY = divY + 18
  label(g, totalW / 2, arrLabelY, 'Flattened tour[] Array (DFS Entry Order)', 'is-bright')

  const stride = Math.min(54, Math.floor((totalW - 44) / n))
  const cw = stride - 6
  const startX = Math.round((totalW - (n * stride - 6)) / 2)
  const arrY = arrLabelY + 20

  for (let t = 0; t < n; t++) {
    const x = startX + t * stride
    const v = frame.tour[t]
    const inSub = frame.phase === 'done' && t >= frame.tin[query] && t <= frame.tout[query]
    const isJust = frame.phase === 'enter' && v === frame.active
    let cls = v === null ? 'is-dim' : 'is-alt'
    if (isJust || (frame.phase === 'done' && v === query)) cls = 'is-active'
    else if (inSub) cls = 'is-good'
    else if (frame.phase === 'exit' && v !== null && t >= frame.tin[frame.active] && t <= frame.tout[frame.active]) cls = 'is-window'
    label(g, x + cw / 2, arrY - 6, 't=' + t, inSub || isJust ? 'is-bright' : 'is-muted')
    cell(g, x, arrY, cw, 28, v === null ? '·' : v, cls)
  }

  if (frame.phase === 'done') {
    const l = frame.tin[query]
    const r = frame.tout[query]
    const bx = startX + l * stride - 4
    const bw = (r - l + 1) * stride + 2
    g.append(svg('rect', { x: bx, y: arrY - 4, width: bw, height: 36, class: 'viz-outline' }))
  }

  const footY = arrY + 50
  const foot = frame.phase === 'done'
    ? 'subtree(' + query + ') = contiguous range tour[' + frame.tin[query] + '..' + frame.tout[query] + '] (ready for BIT / SegTree)'
    : 'node badge shows [tin, tout] · every subtree forms one contiguous block in tour[]'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: gcd_extended_euclidean (Extended Euclidean Algorithm: ax + by = gcd) ----
export function parseExtGcd(text) {
  const nums = splitNumbers(text)
  if (nums.length !== 2) return undefined
  const [a, b] = nums
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < 1 || a > 250 || b > 250) return undefined
  let x = a
  let y = b
  let steps = 0
  while (y !== 0) { const t = x % y; x = y; y = t; steps++ }
  if (steps > 8) return undefined
  return { a, b }
}

export function buildExtGcd(preset) {
  const a0 = preset.a
  const b0 = preset.b
  const frames = new Frames()
  const rows = []
  let a = a0
  let b = b0
  while (b !== 0) {
    const q = Math.floor(a / b)
    const r = a % b
    rows.push({ a, b, q, r, x: null, y: null })
    a = b
    b = r
  }
  const g = a
  rows.push({ a: g, b: 0, q: null, r: null, x: null, y: null })
  const view = { a0, b0, g, totalRows: rows.length }

  const cloneRows = count => rows.slice(0, count).map(row => ({ ...row }))

  frames.push({
    view,
    phase: 'init',
    activeRow: -1,
    childRow: -1,
    rows: [],
    vars: { a: a0, b: b0, goal: a0 + 'x + ' + b0 + 'y = gcd' },
    explain: 'Phase 1 divides (a, b) → (b, a % b) down to (g, 0). Phase 2 substitutes back up to find Bezout integers (x, y) with a·x + b·y = gcd(a, b).'
  })

  // Phase 1: Forward division steps
  for (let i = 0; i < rows.length - 1; i++) {
    const row = rows[i]
    frames.push({
      view,
      phase: 'forward',
      activeRow: i,
      childRow: -1,
      rows: cloneRows(i + 1),
      vars: { phase: 'forward', a: row.a, b: row.b, q: row.q, r: row.r },
      explain: 'Forward step #' + i + ': ' + row.a + ' = ' + row.q + ' × ' + row.b + ' + ' + row.r + ' → recurse on (' + row.b + ', ' + row.r + ').'
    })
  }

  // Base case
  const baseIdx = rows.length - 1
  rows[baseIdx].x = 1
  rows[baseIdx].y = 0
  frames.push({
    view,
    phase: 'base',
    activeRow: baseIdx,
    childRow: -1,
    rows: cloneRows(rows.length),
    vars: { phase: 'base case', gcd: g, x: 1, y: 0 },
    explain: 'Base case (' + g + ', 0): gcd(' + a0 + ', ' + b0 + ') = ' + g + '. Start Bezout back-substitution with x = 1, y = 0 (' + g + '·1 + 0·0 = ' + g + ').'
  })

  // Phase 2: Backward Bezout substitution
  for (let i = baseIdx - 1; i >= 0; i--) {
    const child = rows[i + 1]
    const cur = rows[i]
    cur.x = child.y
    cur.y = child.x - cur.q * child.y
    frames.push({
      view,
      phase: 'backward',
      activeRow: i,
      childRow: i + 1,
      rows: cloneRows(rows.length),
      vars: { phase: 'backward', step: '#' + i, x: cur.x, y: cur.y, check: cur.a * cur.x + cur.b * cur.y },
      explain: 'Back-substitute #' + i + ': x = y₁ = ' + cur.x + ', y = x₁ − q·y₁ = ' + child.x + ' − ' + cur.q + '·(' + child.y + ') = ' + cur.y + ' → ' + cur.a + '(' + cur.x + ') + ' + cur.b + '(' + cur.y + ') = ' + g + '.'
    })
  }

  const finalX = rows[0].x
  const finalY = rows[0].y
  frames.push({
    view,
    phase: 'done',
    activeRow: 0,
    childRow: -1,
    rows: cloneRows(rows.length),
    vars: { gcd: g, x: finalX, y: finalY, verify: a0 + '(' + finalX + ')+' + b0 + '(' + finalY + ')=' + (a0 * finalX + b0 * finalY) },
    explain: 'Verified Bezout identity: ' + a0 + '·(' + finalX + ') + ' + b0 + '·(' + finalY + ') = ' + g + ' = gcd(' + a0 + ', ' + b0 + ').'
  })

  return {
    frames: frames.list,
    summary: 'gcd=' + g + ' · ' + a0 + '(' + finalX + ')+' + b0 + '(' + finalY + ')=' + g,
    a: a0,
    b: b0,
    gcd: g,
    x: finalX,
    y: finalY,
    rows: cloneRows(rows.length)
  }
}

export function renderExtGcd(g, frame) {
  const { a0, b0, totalRows } = frame.view
  const totalW = 496

  label(g, totalW / 2, 14, 'Extended Euclidean Algorithm: ' + a0 + '·x + ' + b0 + '·y = gcd', 'is-muted')

  // Two-phase banner
  const isFwd = frame.phase === 'forward'
  const isBack = frame.phase === 'base' || frame.phase === 'backward'
  const isDone = frame.phase === 'done'
  cell(g, 18, 24, 224, 22, '1. Forward: (a,b) → (b,a%b)', isFwd ? 'is-active' : isBack || isDone ? 'is-good' : 'is-alt')
  cell(g, 254, 24, 224, 22, '2. Backward: Bezout (x, y)', isBack ? 'is-active' : isDone ? 'is-good' : 'is-dim')

  // Table headers
  const hdrY = 62
  const cols = [
    { x: 14, w: 34, title: 'Step' },
    { x: 52, w: 44, title: 'a' },
    { x: 100, w: 44, title: 'b' },
    { x: 148, w: 44, title: 'q' },
    { x: 196, w: 44, title: 'r' },
    { x: 256, w: 48, title: 'x' },
    { x: 308, w: 48, title: 'y' },
    { x: 360, w: 122, title: 'a·x + b·y' }
  ]
  for (const col of cols) label(g, col.x + col.w / 2, hdrY, col.title, 'is-muted')

  const startY = 70
  const rowH = 26
  const tableH = Math.max(2, totalRows) * rowH
  g.append(svg('line', { x1: 248, y1: 54, x2: 248, y2: startY + tableH, stroke: '#3a3a40', 'stroke-width': 1 }))

  for (let i = 0; i < totalRows; i++) {
    const ry = startY + i * rowH
    const row = frame.rows[i]
    const isAct = frame.activeRow === i
    const isChild = frame.childRow === i
    const isBase = i === totalRows - 1

    if (!row) {
      cell(g, cols[0].x, ry, cols[0].w, 22, isBase ? 'base' : '#' + i, 'is-dim')
      for (let c = 1; c < cols.length; c++) cell(g, cols[c].x, ry, cols[c].w, 22, '·', 'is-dim')
      continue
    }

    const fwdCls = isAct && isFwd ? 'is-active' : isBase && frame.phase === 'base' ? 'is-active' : 'is-alt'
    const hasXy = row.x !== null
    let backCls = 'is-dim'
    if (hasXy) {
      if (isAct && (isBack || isDone)) backCls = 'is-active'
      else if (isChild) backCls = 'is-window'
      else backCls = 'is-good'
    }

    cell(g, cols[0].x, ry, cols[0].w, 22, isBase ? 'base' : '#' + i, isAct ? 'is-active' : 'is-alt')
    cell(g, cols[1].x, ry, cols[1].w, 22, row.a, fwdCls)
    cell(g, cols[2].x, ry, cols[2].w, 22, row.b, fwdCls)
    cell(g, cols[3].x, ry, cols[3].w, 22, row.q === null ? '—' : row.q, fwdCls)
    cell(g, cols[4].x, ry, cols[4].w, 22, row.r === null ? '—' : row.r, fwdCls)
    cell(g, cols[5].x, ry, cols[5].w, 22, hasXy ? row.x : '?', backCls)
    cell(g, cols[6].x, ry, cols[6].w, 22, hasXy ? row.y : '?', backCls)

    let eq = '?'
    if (hasXy) {
      const sum = row.a * row.x + row.b * row.y
      const full = row.a + '(' + row.x + ')+' + row.b + '(' + row.y + ')=' + sum
      eq = full.length <= 16 ? full : '= ' + sum + ' (valid)'
    }
    cell(g, cols[7].x, ry, cols[7].w, 22, eq, hasXy ? (isAct && isDone ? 'is-active' : 'is-good') : 'is-dim')
  }

  const footY = startY + tableH + 18
  const foot = isDone
    ? 'x = ' + frame.rows[0].x + ', y = ' + frame.rows[0].y + ' satisfies ' + a0 + '·x + ' + b0 + '·y = ' + frame.view.g
    : 'recurrence: x = y₁, y = x₁ − ⌊a/b⌋·y₁ propagates exact Bezout coefficients upward'
  label(g, totalW / 2, footY, foot, isDone ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: primes_and_sieve (Sieve of Eratosthenes) ----
export function parseSieveLesson(text) {
  const m = String(text ?? '').trim().match(/^(?:n\s*=\s*)?(\d+)$/i)
  if (!m) return undefined
  const n = Number(m[1])
  if (!Number.isInteger(n) || n < 10 || n > 36) return undefined
  return { n }
}

export function buildSieveLesson(preset) {
  const n = preset.n
  const limit = Math.floor(Math.sqrt(n))
  const isComp = new Array(n + 1).fill(false)
  const spf = new Array(n + 1).fill(0)
  const view = { n, limit }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    p: null,
    newlyMarked: [],
    alreadyMarked: [],
    isComp: isComp.slice(),
    spf: spf.slice(),
    vars: { N: n, '√N limit': limit, unmarked: n - 1 },
    explain: 'Grid 2..' + n + ': iterate p = 2..⌊√' + n + '⌋ = ' + limit + '. For each unmarked prime p, cross out multiples starting at p².'
  })

  for (let p = 2; p * p <= n; p++) {
    if (isComp[p]) {
      frames.push({
        view,
        phase: 'skip',
        p,
        newlyMarked: [],
        alreadyMarked: [],
        isComp: isComp.slice(),
        spf: spf.slice(),
        vars: { p, status: 'composite (factor ' + spf[p] + ')', action: 'skip' },
        explain: 'Skip p = ' + p + ': already crossed out as a multiple of ' + spf[p] + ', so all multiples of ' + p + ' are already marked.'
      })
      continue
    }

    frames.push({
      view,
      phase: 'prime',
      p,
      newlyMarked: [],
      alreadyMarked: [],
      isComp: isComp.slice(),
      spf: spf.slice(),
      vars: { prime: p, 'start p²': p * p, why: 'k·p (k<' + p + ') already crossed' },
      explain: 'Unmarked prime p = ' + p + ': start crossing at p² = ' + (p * p) + ' because every smaller multiple k·' + p + ' (k < ' + p + ') already has a prime factor ≤ k.'
    })

    const newly = []
    const already = []
    for (let m = p * p; m <= n; m += p) {
      if (!isComp[m]) {
        isComp[m] = true
        spf[m] = p
        newly.push(m)
      } else {
        already.push(m)
      }
    }
    frames.push({
      view,
      phase: 'mark',
      p,
      newlyMarked: newly.slice(),
      alreadyMarked: already.slice(),
      isComp: isComp.slice(),
      spf: spf.slice(),
      vars: { prime: p, range: (p * p) + '..' + n + ' step ' + p, newlyCrossed: newly.slice() },
      explain: 'Cross multiples of ' + p + ' from ' + (p * p) + ' to ' + n + ': marked [' + newly.join(', ') + ']' + (already.length ? ' (skipped already crossed: ' + already.join(', ') + ')' : '') + '.'
    })
  }

  const primes = []
  for (let i = 2; i <= n; i++) if (!isComp[i]) primes.push(i)
  frames.push({
    view,
    phase: 'done',
    p: null,
    newlyMarked: [],
    alreadyMarked: [],
    isComp: isComp.slice(),
    spf: spf.slice(),
    vars: { N: n, primeCount: primes.length, primes: primes.slice() },
    explain: 'Sieve complete in O(N log log N): all ' + primes.length + ' unmarked numbers ≤ ' + n + ' are prime: [' + primes.join(', ') + '].'
  })

  return {
    frames: frames.list,
    summary: primes.length + ' primes ≤ ' + n,
    n,
    primes
  }
}

export function renderSieveLesson(g, frame) {
  const { n, limit } = frame.view
  const totalW = 492
  const newlySet = new Set(frame.newlyMarked ?? [])
  const alreadySet = new Set(frame.alreadyMarked ?? [])

  label(g, totalW / 2, 14, 'Sieve of Eratosthenes: 2..' + n + ' (Start Crossing at p²)', 'is-muted')

  // Status banner
  const pTxt = frame.phase === 'init' ? 'p = ready' : frame.phase === 'done' ? 'p = done' : 'p = ' + frame.p
  const sqTxt = frame.phase === 'init' ? 'next: p = 2' : frame.phase === 'done' ? 'all p > √N prime' : 'start p² = ' + (frame.p * frame.p)
  const limTxt = 'loop p ≤ ⌊√' + n + '⌋ = ' + limit
  const pCls = frame.phase === 'init' ? 'is-alt' : frame.phase === 'prime' || frame.phase === 'mark' ? 'is-active' : frame.phase === 'skip' ? 'is-bad' : 'is-good'
  cell(g, 24, 24, 136, 22, pTxt, pCls)
  cell(g, 170, 24, 152, 22, sqTxt, frame.phase === 'mark' ? 'is-bad' : frame.phase === 'prime' ? 'is-window' : 'is-alt')
  cell(g, 332, 24, 136, 22, limTxt, 'is-alt')

  const cols = n <= 25 ? 8 : 9
  const cw = cols === 8 ? 48 : 42
  const ch = 28
  const gap = 6
  const gridW = cols * (cw + gap) - gap
  const startX = Math.round((totalW - gridW) / 2)
  const startY = 62
  const count = n - 1
  const rows = Math.ceil(count / cols)

  for (let v = 2; v <= n; v++) {
    const idx = v - 2
    const r = Math.floor(idx / cols)
    const c = idx % cols
    const x = startX + c * (cw + gap)
    const y = startY + r * (ch + gap)
    const comp = frame.isComp[v]
    const isActP = frame.p === v
    const isNew = newlySet.has(v)
    const isPrevHit = alreadySet.has(v)
    const isConfirmedPrime = !comp && (frame.phase === 'done' || (frame.p !== null && v < frame.p))

    let cls = 'is-alt'
    if (isActP) cls = frame.phase === 'skip' ? 'is-bad' : 'is-active'
    else if (isNew) cls = 'is-bad'
    else if (comp) cls = 'is-dim'
    else if (isConfirmedPrime) cls = 'is-good'

    cell(g, x, y, cw, ch, v, cls)
    if (comp) {
      g.append(svg('line', {
        x1: x + 6, y1: y + ch - 5, x2: x + cw - 6, y2: y + 5,
        stroke: isNew || isPrevHit ? '#f26b61' : '#7f352e',
        'stroke-width': isNew ? 1.8 : 1.1
      }))
    }
    if ((frame.phase === 'prime' || frame.phase === 'mark') && frame.p !== null && v === frame.p * frame.p) {
      g.append(svg('rect', { x: x - 2, y: y - 2, width: cw + 4, height: ch + 4, class: 'viz-outline' }))
    }
  }

  const footY = startY + rows * (ch + gap) + 18
  const foot = frame.phase === 'done'
    ? 'green = prime · crossed = composite · O(N log log N) total markings'
    : 'dashed green outline marks p² · red strike = newly crossed composite multiple'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: modular_arithmetic_and_combinatorics (Binary Exponentiation a^b mod m) ----
export function parseBinPow(text) {
  const nums = splitNumbers(String(text ?? '').replace(/\^|mod/gi, ' '))
  if (nums.length !== 3) return undefined
  const [a, b, m] = nums
  if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(m)) return undefined
  if (a < 1 || a > 1000 || b < 0 || b > 1023 || m < 2 || m > 10000) return undefined
  return { a, b, m }
}

export function buildBinPow(preset) {
  const { a, b, m } = preset
  const binStr = b.toString(2)
  const bits = [...binStr].map(Number) // MSB at index 0, LSB at index bits.length - 1
  const numBits = bits.length
  const view = { a, b, m, bits, numBits }
  const frames = new Frames()

  let res = 1 % m
  let base = a % m
  let exp = b
  const usedFactors = []

  frames.push({
    view,
    phase: 'init',
    bitIdx: -1,
    res,
    base,
    exp,
    eqText: 'init: res = 1, base = ' + a + ' mod ' + m + ' = ' + base,
    usedFactors: [],
    vars: { expr: a + '^' + b + ' mod ' + m, binary: binStr + '₂', res, base },
    explain: 'Compute ' + a + '^' + b + ' mod ' + m + ' in O(log b): write exponent ' + b + ' = ' + binStr + '₂ and scan bits from LSB (right) to MSB (left).'
  })

  if (b === 0) {
    frames.push({
      view,
      phase: 'skip',
      bitIdx: 0,
      res,
      base,
      exp: 0,
      eqText: 'b = 0: empty product → res = 1 mod ' + m + ' = ' + res,
      usedFactors: [],
      vars: { bit: 0, res, base },
      explain: 'Exponent b = 0 has no set bits, so ' + a + '^0 mod ' + m + ' = ' + res + '.'
    })
  } else {
    for (let k = 0; k < numBits; k++) {
      const bit = exp & 1
      if (bit === 1) {
        const prevRes = res
        res = Number((BigInt(res) * BigInt(base)) % BigInt(m))
        usedFactors.push({ k, val: base })
        frames.push({
          view,
          phase: 'multiply',
          bitIdx: k,
          res,
          base,
          exp,
          eqText: 'bit ' + k + ' = 1 → res = (' + prevRes + ' × ' + base + ') mod ' + m + ' = ' + res,
          usedFactors: usedFactors.slice(),
          vars: { bit: '2^' + k + ' (1)', prevRes, base, res },
          explain: 'Bit k = ' + k + ' (weight 2^' + k + ' = ' + (1 << k) + ') is 1: multiply res ← (' + prevRes + ' × ' + base + ') mod ' + m + ' = ' + res + '.'
        })
      } else {
        frames.push({
          view,
          phase: 'skip',
          bitIdx: k,
          res,
          base,
          exp,
          eqText: 'bit ' + k + ' = 0 → skip multiply (res stays ' + res + ')',
          usedFactors: usedFactors.slice(),
          vars: { bit: '2^' + k + ' (0)', res, base },
          explain: 'Bit k = ' + k + ' (weight 2^' + k + ' = ' + (1 << k) + ') is 0: skip multiplying into res (stays ' + res + ').'
        })
      }

      exp >>= 1
      if (exp > 0) {
        const prevBase = base
        base = Number((BigInt(base) * BigInt(base)) % BigInt(m))
        frames.push({
          view,
          phase: 'square',
          bitIdx: k,
          res,
          base,
          exp,
          eqText: 'square: base = (' + prevBase + '²) mod ' + m + ' = ' + base + ' · exp >>= 1 → ' + exp,
          usedFactors: usedFactors.slice(),
          vars: { step: 'square base', prevBase, newBase: base, nextExp: exp },
          explain: 'Square base for next bit: base ← (' + prevBase + ' × ' + prevBase + ') mod ' + m + ' = ' + base + ', shift exponent to ' + exp + '.'
        })
      }
    }
  }

  frames.push({
    view,
    phase: 'done',
    bitIdx: numBits,
    res,
    base,
    exp: 0,
    eqText: a + '^' + b + ' mod ' + m + ' = ' + res + ' (computed in ' + numBits + ' bit steps)',
    usedFactors: usedFactors.slice(),
    vars: { answer: res, expr: a + '^' + b + ' mod ' + m, bitSteps: numBits },
    explain: 'Binary exponentiation finished: ' + a + '^' + b + ' mod ' + m + ' = ' + res + ' using only ' + numBits + ' squaring/multiply steps.'
  })

  return {
    frames: frames.list,
    summary: a + '^' + b + ' mod ' + m + ' = ' + res,
    a,
    b,
    m,
    answer: res,
    bits: bits.slice()
  }
}

export function renderBinPow(g, frame) {
  const { a, b, m, bits, numBits } = frame.view
  const totalW = 496

  label(g, totalW / 2, 14, 'Binary Exponentiation: ' + a + '^' + b + ' mod ' + m + ' (LSB → MSB)', 'is-muted')

  // Binary bits of exponent b (MSB on left, LSB on right)
  const stride = Math.min(46, Math.floor((totalW - 44) / numBits))
  const cw = stride - 4
  const startX = Math.round((totalW - (numBits * stride - 4)) / 2)
  const bitY = 44

  for (let i = 0; i < numBits; i++) {
    const k = numBits - 1 - i // bit power k (0 = LSB)
    const x = startX + i * stride
    const bitVal = bits[i]
    const isAct = frame.bitIdx === k && frame.phase !== 'done'
    const isDoneBit = frame.bitIdx > k || frame.phase === 'done'
    let cls = 'is-alt'
    if (isAct) cls = bitVal === 1 ? 'is-active' : 'is-bad'
    else if (isDoneBit) cls = bitVal === 1 ? 'is-good' : 'is-dim'
    else cls = bitVal === 1 ? 'is-window' : 'is-zero'

    label(g, x + cw / 2, bitY - 6, '2^' + k, isAct ? 'is-bright' : 'is-muted')
    cell(g, x, bitY, cw, 28, bitVal, cls)
    if (isAct) label(g, x + cw / 2, bitY + 40, 'k=' + k, 'is-bright')
  }

  // Register cards: res, base, mod m
  const regY = 104
  const resCls = frame.phase === 'multiply' || frame.phase === 'done' ? 'is-active' : 'is-good'
  const baseCls = frame.phase === 'square' ? 'is-active' : 'is-window'
  label(g, 90, regY - 6, 'Accumulator res', frame.phase === 'multiply' || frame.phase === 'done' ? 'is-bright' : 'is-muted')
  cell(g, 22, regY, 136, 30, 'res = ' + frame.res, resCls)

  label(g, 248, regY - 6, 'Current Power base', frame.phase === 'square' ? 'is-bright' : 'is-muted')
  cell(g, 180, regY, 136, 30, 'base = ' + frame.base, baseCls)

  label(g, 406, regY - 6, 'Modulus m', 'is-muted')
  cell(g, 338, regY, 136, 30, 'mod ' + m, 'is-alt')

  // Live step equation strip
  const eqY = 150
  const eqCls = frame.phase === 'done' ? 'is-active' : frame.phase === 'multiply' || frame.phase === 'square' ? 'is-good' : frame.phase === 'skip' ? 'is-bad' : 'is-alt'
  cell(g, 22, eqY, 452, 24, frame.eqText, eqCls)

  // Contributed powers strip (wrapped across lines so 10 set bits never clip)
  const facY = 194
  const facLines = []
  if (frame.usedFactors.length) {
    const items = frame.usedFactors.map(f => '2^' + f.k + ':' + f.val)
    const perLine = 4
    for (let i = 0; i < items.length; i += perLine) {
      facLines.push((i === 0 ? 'used: ' : '') + items.slice(i, i + perLine).join(' × '))
    }
    facLines.forEach((line, idx) => label(g, totalW / 2, facY + idx * 16, line, 'is-good'))
  } else {
    facLines.push('no 1-bits multiplied yet (res starts at 1)')
    label(g, totalW / 2, facY, facLines[0], 'is-muted')
  }

  const footY = facY + facLines.length * 16 + 6
  const foot = frame.phase === 'done'
    ? 'final answer: ' + a + '^' + b + ' mod ' + m + ' = ' + frame.res + ' in O(log b) multiplications'
    : 'bit = 1 multiplies res by base · every step squares base = base² mod m'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: bitwise_operations (Bitmask & Submask Enumeration: sub = (sub - 1) & mask) ----
export function parseBitwiseSubmasks(text) {
  const s = String(text ?? '').trim()
  let val
  if (/^0b[01]+$/i.test(s)) val = parseInt(s.slice(2), 2)
  else if (/^[01]+b$/i.test(s)) val = parseInt(s.slice(0, -1), 2)
  else if (/^\d+$/.test(s)) val = Number(s)
  else return undefined
  if (!Number.isInteger(val) || val < 1 || val > 63) return undefined
  let pop = 0
  for (let x = val; x > 0; x &= x - 1) pop++
  if (pop < 1 || pop > 4) return undefined
  return { mask: val }
}

export function buildBitwiseSubmasks(preset) {
  const mask = preset.mask
  let popcount = 0
  for (let x = mask; x > 0; x &= x - 1) popcount++
  const bits = Math.max(5, mask.toString(2).length)
  const totalNonEmpty = (1 << popcount) - 1
  const view = { mask, bits, popcount, totalNonEmpty }
  const frames = new Frames()

  const binPad = x => x.toString(2).padStart(bits, '0')
  frames.push({
    view,
    phase: 'init',
    sub: mask,
    minusOne: null,
    nextSub: null,
    visited: [],
    vars: { mask, binary: binPad(mask) + '₂', popcount, nonEmptySubmasks: totalNonEmpty },
    explain: 'mask = ' + mask + ' (' + binPad(mask) + '₂) has ' + popcount + ' set bit(s). Iterate sub = (sub − 1) & mask to visit all 2^' + popcount + ' − 1 = ' + totalNonEmpty + ' non-empty submasks.'
  })

  const visited = []
  for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
    visited.push(sub)
    const minusOne = sub - 1
    const nextSub = minusOne & mask
    frames.push({
      view,
      phase: 'step',
      sub,
      minusOne,
      nextSub,
      visited: visited.slice(),
      vars: { sub: sub + ' (' + binPad(sub) + '₂)', 'sub-1': minusOne, next: nextSub + ' (' + binPad(nextSub) + '₂)', count: visited.length + '/' + totalNonEmpty },
      explain: 'Visit sub = ' + sub + ' (' + binPad(sub) + '₂): subtract 1 → ' + binPad(minusOne) + '₂, then & mask clears forbidden 0-bits → next = ' + nextSub + ' (' + binPad(nextSub) + '₂).'
    })
  }

  frames.push({
    view,
    phase: 'done',
    sub: 0,
    minusOne: null,
    nextSub: 0,
    visited: visited.slice(),
    vars: { visited: visited.length, withEmpty: visited.length + 1, '2^popcount': 1 << popcount },
    explain: 'Reached sub = 0 (∅): visited all ' + visited.length + ' non-empty submasks (+ empty = ' + (visited.length + 1) + ' = 2^' + popcount + ') without ever touching a zero bit of mask.'
  })

  return {
    frames: frames.list,
    summary: visited.length + ' non-empty (+∅ = ' + (visited.length + 1) + ' = 2^' + popcount + ')',
    mask,
    popcount,
    submasks: visited.slice(),
    totalWithEmpty: visited.length + 1
  }
}

export function renderBitwiseSubmasks(g, frame) {
  const { mask, bits, popcount, totalNonEmpty } = frame.view
  const totalW = 496

  label(g, totalW / 2, 14, 'Submask Enumeration: sub = (sub − 1) & mask', 'is-muted')

  const bitStartX = 114
  const stride = Math.min(46, Math.floor(276 / bits))
  const cw = stride - 6
  const decX = bitStartX + bits * stride + 14
  const decW = Math.min(82, totalW - decX - 16)

  // Column bit weight headers
  for (let i = 0; i < bits; i++) {
    const b = bits - 1 - i
    const x = bitStartX + i * stride
    const maskBit = (mask >> b) & 1
    label(g, x + cw / 2, 34, '2^' + b, maskBit ? 'is-good' : 'is-muted')
  }
  label(g, decX + decW / 2, 34, 'Decimal', 'is-muted')

  const drawRow = (ry, title, val, mode) => {
    g.append(svg('text', { x: 18, y: ry + 15, class: 'viz-label ' + (mode === 'sub' ? 'is-bright' : 'is-muted') + ' is-left', 'text-anchor': 'start' }, title))
    for (let i = 0; i < bits; i++) {
      const b = bits - 1 - i
      const x = bitStartX + i * stride
      const mBit = (mask >> b) & 1
      if (val === null) {
        cell(g, x, ry, cw, 22, '·', 'is-dim')
        continue
      }
      const vBit = (val >> b) & 1
      let cls = 'is-zero'
      if (mode === 'mask') cls = vBit ? 'is-good' : 'is-zero'
      else if (mode === 'sub') cls = vBit ? 'is-active' : mBit ? 'is-alt' : 'is-zero'
      else if (mode === 'minus') cls = vBit && !mBit ? 'is-bad' : vBit ? 'is-window' : 'is-zero'
      else if (mode === 'next') cls = vBit ? 'is-window' : 'is-zero'
      cell(g, x, ry, cw, 22, vBit, cls)
    }
    const decCls = val === null ? 'is-dim' : mode === 'sub' ? 'is-active' : mode === 'mask' ? 'is-good' : 'is-alt'
    cell(g, decX, ry, decW, 22, val === null ? '—' : val, decCls)
  }

  drawRow(42, 'mask', mask, 'mask')
  drawRow(70, 'sub', frame.sub, 'sub')
  drawRow(98, 'sub − 1', frame.minusOne, 'minus')
  drawRow(126, '(sub−1)&m', frame.nextSub, 'next')

  // Visited submasks strip
  const listY = 166
  label(g, totalW / 2, listY, 'Enumerated Non-Empty Submasks (' + frame.visited.length + ' / ' + totalNonEmpty + ' · +∅ = 2^' + popcount + ')', 'is-bright')
  const perRow = 8
  const chipW = 50
  const chipGap = 6
  const rows = Math.max(1, Math.ceil(Math.max(1, frame.visited.length) / perRow))
  if (!frame.visited.length) {
    cell(g, totalW / 2 - 58, listY + 10, 116, 22, 'ready (sub=' + mask + ')', 'is-dim')
  } else {
    frame.visited.forEach((v, idx) => {
      const r = Math.floor(idx / perRow)
      const c = idx % perRow
      const rowLen = Math.min(perRow, frame.visited.length - r * perRow)
      const rowStartX = Math.round((totalW - (rowLen * (chipW + chipGap) - chipGap)) / 2)
      const isCur = frame.phase === 'step' && idx === frame.visited.length - 1
      cell(g, rowStartX + c * (chipW + chipGap), listY + 10 + r * 28, chipW, 22, v, isCur ? 'is-active' : 'is-good')
    })
  }

  const footY = listY + 10 + rows * 28 + 16
  const foot = frame.phase === 'done'
    ? 'all ' + frame.visited.length + ' non-empty submasks + ∅ = ' + (1 << popcount) + ' = 2^' + popcount + ' (zero wasted iterations!)'
    : 'red bits in (sub−1) fall outside mask and are instantly cleared by & mask'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: chinese_remainder_and_lucas (CRT Lifting & Compatibility) ----
function gcdInt(a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) { const t = x % y; x = y; y = t }
  return x
}

export function parseCrt(text) {
  const nums = splitNumbers(String(text ?? '').replace(/\|/g, ' '))
  if (nums.length !== 4) return undefined
  const [r1Raw, m1, r2Raw, m2] = nums
  if (!nums.every(Number.isInteger)) return undefined
  if (m1 < 2 || m1 > 12 || m2 < 2 || m2 > 12) return undefined
  if (Math.abs(r1Raw) > 100 || Math.abs(r2Raw) > 100) return undefined
  const g = gcdInt(m1, m2)
  const lcm = (m1 * m2) / g
  if (lcm > 36) return undefined
  const r1 = ((r1Raw % m1) + m1) % m1
  const r2 = ((r2Raw % m2) + m2) % m2
  return { r1, m1, r2, m2 }
}

export function buildCrt(preset) {
  const m1 = preset.m1
  const m2 = preset.m2
  const r1 = ((preset.r1 % m1) + m1) % m1
  const r2 = ((preset.r2 % m2) + m2) % m2
  const g = gcdInt(m1, m2)
  const lcm = (m1 * m2) / g
  const solvable = (r2 - r1) % g === 0
  const stepsCount = lcm / m1
  const candidates = Array.from({ length: stepsCount }, (_, k) => ({
    k,
    x: r1 + k * m1,
    rem2: (r1 + k * m1) % m2
  }))
  const view = { r1, m1, r2, m2, g, lcm, solvable, candidates }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    activeK: -1,
    testedK: -1,
    solution: null,
    vars: { eq1: 'x≡' + r1 + ' (mod ' + m1 + ')', eq2: 'x≡' + r2 + ' (mod ' + m2 + ')', gcd: g, lcm },
    explain: 'Lift x ≡ ' + r1 + ' (mod ' + m1 + ') and x ≡ ' + r2 + ' (mod ' + m2 + ') to modulus lcm(' + m1 + ', ' + m2 + ') = ' + lcm + ' (gcd = ' + g + ').'
  })

  if (!solvable) {
    frames.push({
      view,
      phase: 'inconsistent',
      activeK: -1,
      testedK: -1,
      solution: null,
      vars: { gcd: g, 'r1 mod g': r1 % g, 'r2 mod g': r2 % g, compatible: 'NO' },
      explain: 'Incompatibility detected: gcd(' + m1 + ', ' + m2 + ') = ' + g + ', but r1 mod ' + g + ' = ' + (r1 % g) + ' ≠ ' + (r2 % g) + ' = r2 mod ' + g + '. No integer can satisfy both.'
    })

    for (let k = 0; k < candidates.length; k++) {
      const c = candidates[k]
      frames.push({
        view,
        phase: 'probe_miss',
        activeK: k,
        testedK: k,
        solution: null,
        vars: { k, candidate: c.x, ['x mod ' + m2]: c.rem2, target: r2, match: 'no' },
        explain: 'Candidate x = ' + r1 + ' + ' + k + '·' + m1 + ' = ' + c.x + ': ' + c.x + ' mod ' + m2 + ' = ' + c.rem2 + ' ≠ ' + r2 + ' (always preserves ' + (r1 % g) + ' mod ' + g + ').'
      })
    }

    frames.push({
      view,
      phase: 'done',
      activeK: -1,
      testedK: candidates.length - 1,
      solution: null,
      vars: { solvable: 'NO', reason: '(r2 − r1) not divisible by gcd=' + g },
      explain: 'No solution exists modulo ' + lcm + ': every x ≡ ' + r1 + ' (mod ' + m1 + ') misses x ≡ ' + r2 + ' (mod ' + m2 + ').'
    })

    return {
      frames: frames.list,
      summary: 'no solution (gcd=' + g + ' blocks)',
      r1, m1, r2, m2, gcd: g, lcm, solvable: false, solution: null
    }
  }

  frames.push({
    view,
    phase: 'compat',
    activeK: -1,
    testedK: -1,
    solution: null,
    vars: { gcd: g, '(r2-r1) mod g': 0, lcm, uniqueMod: lcm },
    explain: 'Compatible: (' + r2 + ' − ' + r1 + ') is divisible by gcd(' + m1 + ', ' + m2 + ') = ' + g + '. Walk x = ' + r1 + ' + k·' + m1 + ' until x ≡ ' + r2 + ' (mod ' + m2 + ').'
  })

  let solution = null
  for (let k = 0; k < candidates.length; k++) {
    const c = candidates[k]
    const hit = c.rem2 === r2
    if (hit) solution = c.x
    frames.push({
      view,
      phase: hit ? 'probe_hit' : 'probe_miss',
      activeK: k,
      testedK: k,
      solution,
      vars: { k, candidate: c.x, ['x mod ' + m2]: c.rem2, target: r2, match: hit ? 'YES' : 'no' },
      explain: hit
        ? 'Candidate x = ' + r1 + ' + ' + k + '·' + m1 + ' = ' + c.x + ': ' + c.x + ' mod ' + m2 + ' = ' + c.rem2 + ' == ' + r2 + ' → unique lifted solution found!'
        : 'Candidate x = ' + r1 + ' + ' + k + '·' + m1 + ' = ' + c.x + ': ' + c.x + ' mod ' + m2 + ' = ' + c.rem2 + ' ≠ ' + r2 + ' → advance k.'
    })
    if (hit) break
  }

  frames.push({
    view,
    phase: 'done',
    activeK: candidates.findIndex(c => c.x === solution),
    testedK: candidates.findIndex(c => c.x === solution),
    solution,
    vars: { solution: 'x ≡ ' + solution + ' (mod ' + lcm + ')', check1: solution + '%' + m1 + '=' + (solution % m1), check2: solution + '%' + m2 + '=' + (solution % m2) },
    explain: 'CRT lifted congruence: x ≡ ' + solution + ' (mod ' + lcm + '), verified by ' + solution + ' mod ' + m1 + ' = ' + r1 + ' and ' + solution + ' mod ' + m2 + ' = ' + r2 + '.'
  })

  return {
    frames: frames.list,
    summary: 'x ≡ ' + solution + ' (mod ' + lcm + ')',
    r1, m1, r2, m2, gcd: g, lcm, solvable: true, solution
  }
}

export function renderCrt(g, frame) {
  const { r1, m1, r2, m2, g: gcdVal, lcm, solvable, candidates } = frame.view
  const totalW = 496

  label(g, totalW / 2, 14, 'Chinese Remainder Theorem: Lift mod ' + m1 + ' & mod ' + m2 + ' → mod ' + lcm, 'is-muted')

  // Equation cards
  cell(g, 18, 24, 146, 22, 'x ≡ ' + r1 + ' (mod ' + m1 + ')', 'is-window')
  cell(g, 174, 24, 146, 22, 'x ≡ ' + r2 + ' (mod ' + m2 + ')', 'is-alt')
  const compatCls = frame.phase === 'init' ? 'is-alt' : solvable ? 'is-good' : 'is-bad'
  cell(g, 330, 24, 148, 22, 'gcd=' + gcdVal + ' · lcm=' + lcm, compatCls)

  // Candidate steps r1 + k*m1
  label(g, totalW / 2, 62, 'Candidates x = ' + r1 + ' + k·' + m1 + ' (check mod ' + m2 + ' == ' + r2 + ')', 'is-bright')
  const perCandRow = Math.min(6, candidates.length)
  const candRows = Math.ceil(candidates.length / perCandRow)
  const cw = 68
  const cGap = 8
  const candStartY = 70

  candidates.forEach((c, idx) => {
    const r = Math.floor(idx / perCandRow)
    const col = idx % perCandRow
    const rowLen = Math.min(perCandRow, candidates.length - r * perCandRow)
    const rx0 = Math.round((totalW - (rowLen * (cw + cGap) - cGap)) / 2)
    const x = rx0 + col * (cw + cGap)
    const y = candStartY + r * 42
    const isHit = frame.solution === c.x && frame.testedK >= idx
    const isCur = frame.activeK === idx
    const isMiss = idx <= frame.testedK && !isHit
    let cls = 'is-alt'
    if (isHit) cls = 'is-active'
    else if (isCur && !isHit) cls = 'is-bad'
    else if (isMiss) cls = 'is-bad'
    cell(g, x, y, cw, 22, 'x=' + c.x, cls)
    const modTxt = '%' + m2 + '=' + c.rem2
    label(g, x + cw / 2, y + 34, modTxt, isHit ? 'is-good' : isMiss || isCur ? 'is-bad' : 'is-muted')
  })

  // Combined residue ring 0..lcm-1
  const ringLabelY = candStartY + candRows * 42 + 16
  label(g, totalW / 2, ringLabelY, 'Combined Modulus Ring 0..' + (lcm - 1) + ' (mod ' + lcm + ')', 'is-muted')
  const ringCols = Math.min(12, lcm)
  const ringRows = Math.ceil(lcm / ringCols)
  const rw = 34
  const rGap = 4
  const ringY = ringLabelY + 10
  const testedVals = new Set(candidates.slice(0, frame.testedK + 1).map(c => c.x))

  for (let v = 0; v < lcm; v++) {
    const r = Math.floor(v / ringCols)
    const c = v % ringCols
    const rowLen = Math.min(ringCols, lcm - r * ringCols)
    const rx0 = Math.round((totalW - (rowLen * (rw + rGap) - rGap)) / 2)
    const x = rx0 + c * (rw + rGap)
    const y = ringY + r * 26
    const ok1 = v % m1 === r1
    const ok2 = v % m2 === r2
    let cls = 'is-dim'
    if (frame.solution === v) cls = 'is-active'
    else if (testedVals.has(v)) cls = 'is-bad'
    else if (ok1 && ok2) cls = 'is-good'
    else if (ok1) cls = 'is-window'
    else if (ok2) cls = 'is-alt'
    cell(g, x, y, rw, 20, v, cls)
  }

  const footY = ringY + ringRows * 26 + 16
  const foot = frame.phase === 'done'
    ? (solvable
      ? 'unique lifted congruence: x ≡ ' + frame.solution + ' (mod ' + lcm + ')'
      : 'incompatible: r1 ≡ ' + (r1 % gcdVal) + ' ≠ ' + (r2 % gcdVal) + ' ≡ r2 (mod ' + gcdVal + ')')
    : 'green = matches mod ' + m1 + ' · active = unique CRT solution satisfying both congruences'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (solvable ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: floating_point_and_randomness (Freivalds Matrix Verification A(Br) ?= Cr) ----
function matMul3(A, B) {
  return [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]))
}

export function parseFreivalds(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length < 1 || parts.length > 2) return undefined
  const r = splitNumbers(parts[0])
  if (r.length !== 3 || r.some(x => x !== 0 && x !== 1)) return undefined
  const base = PRESETS.floating_point_and_randomness[0]
  const A = base.A.map(row => row.slice())
  const B = base.B.map(row => row.slice())
  const C = matMul3(A, B)
  let corrupt = null
  if (parts.length === 2) {
    const spec = splitNumbers(parts[1])
    if (spec.length !== 3 || !spec.every(Number.isInteger)) return undefined
    const [row, col, delta] = spec
    if (row < 0 || row > 2 || col < 0 || col > 2 || delta < -9 || delta > 9) return undefined
    C[row][col] += delta
    if (delta !== 0) corrupt = [row, col]
  } else {
    C[1][1] -= 1
    corrupt = [1, 1]
  }
  return { A, B, C, r, corrupt }
}

export function buildFreivalds(preset) {
  const A = preset.A.map(row => row.slice())
  const B = preset.B.map(row => row.slice())
  const C = preset.C.map(row => row.slice())
  const r = preset.r.slice()
  const corrupt = preset.corrupt ? preset.corrupt.slice() : null
  const view = { A, B, C, r, corrupt }
  const frames = new Frames()

  const v = [null, null, null]
  const u = [null, null, null]
  const w = [null, null, null]

  frames.push({
    view,
    phase: 'init',
    activeMat: '',
    activeRow: -1,
    v: v.slice(),
    u: u.slice(),
    w: w.slice(),
    mismatchRows: [],
    vars: { complexity: 'O(N²) vs O(N³)', r: r.slice(), trials: '1 (err ≤ 1/2)' },
    explain: 'Freivalds check tests A·B = C in O(N²) instead of O(N³): sample random binary r ∈ {0,1}³ and compare u = A(Br) against w = Cr.'
  })

  frames.push({
    view,
    phase: 'pick_r',
    activeMat: 'r',
    activeRow: -1,
    v: v.slice(),
    u: u.slice(),
    w: w.slice(),
    mismatchRows: [],
    vars: { r: r.slice(), step: 'sample binary vector' },
    explain: 'Sample random binary vector r = [' + r.join(', ') + ']ᵀ. Next, compute v = B·r by taking dot products of each row of B with r.'
  })

  for (let i = 0; i < 3; i++) {
    v[i] = B[i][0] * r[0] + B[i][1] * r[1] + B[i][2] * r[2]
    frames.push({
      view,
      phase: 'comp_v',
      activeMat: 'B',
      activeRow: i,
      v: v.slice(),
      u: u.slice(),
      w: w.slice(),
      mismatchRows: [],
      vars: { step: 'v = B·r', row: i, ['v[' + i + ']']: v[i] },
      explain: 'Compute v[' + i + '] = B[' + i + ']·r = ' + B[i][0] + '·' + r[0] + ' + ' + B[i][1] + '·' + r[1] + ' + ' + B[i][2] + '·' + r[2] + ' = ' + v[i] + '.'
    })
  }

  for (let i = 0; i < 3; i++) {
    u[i] = A[i][0] * v[0] + A[i][1] * v[1] + A[i][2] * v[2]
    frames.push({
      view,
      phase: 'comp_u',
      activeMat: 'A',
      activeRow: i,
      v: v.slice(),
      u: u.slice(),
      w: w.slice(),
      mismatchRows: [],
      vars: { step: 'u = A·v', row: i, ['u[' + i + ']']: u[i] },
      explain: 'Compute u[' + i + '] = A[' + i + ']·v = ' + A[i][0] + '·' + v[0] + ' + ' + A[i][1] + '·' + v[1] + ' + ' + A[i][2] + '·' + v[2] + ' = ' + u[i] + '.'
    })
  }

  for (let i = 0; i < 3; i++) {
    w[i] = C[i][0] * r[0] + C[i][1] * r[1] + C[i][2] * r[2]
    frames.push({
      view,
      phase: 'comp_w',
      activeMat: 'C',
      activeRow: i,
      v: v.slice(),
      u: u.slice(),
      w: w.slice(),
      mismatchRows: [],
      vars: { step: 'w = C·r', row: i, ['w[' + i + ']']: w[i] },
      explain: 'Compute w[' + i + '] = C[' + i + ']·r = ' + C[i][0] + '·' + r[0] + ' + ' + C[i][1] + '·' + r[1] + ' + ' + C[i][2] + '·' + r[2] + ' = ' + w[i] + '.'
    })
  }

  const mismatchRows = []
  for (let i = 0; i < 3; i++) if (u[i] !== w[i]) mismatchRows.push(i)
  const matches = mismatchRows.length === 0

  frames.push({
    view,
    phase: 'done',
    activeMat: 'cmp',
    activeRow: mismatchRows[0] ?? -1,
    v: v.slice(),
    u: u.slice(),
    w: w.slice(),
    mismatchRows: mismatchRows.slice(),
    vars: { 'u=A(Br)': u.slice(), 'w=Cr': w.slice(), verdict: matches ? 'MATCH' : 'MISMATCH row ' + mismatchRows.join(',') },
    explain: matches
      ? 'u = A(Br) = [' + u.join(', ') + '] equals w = Cr = [' + w.join(', ') + ']: trial PASSED (repeating k times pushes false-positive probability ≤ 2^-k).'
      : 'MISMATCH at row ' + mismatchRows.join(', ') + ': u = [' + u.join(', ') + '] ≠ [' + w.join(', ') + '] = w → proves A·B ≠ C in O(N²)!'
  })

  return {
    frames: frames.list,
    summary: matches ? 'MATCH u=w=[' + u.join(',') + ']' : 'MISMATCH caught at row ' + mismatchRows.join(','),
    v: v.slice(),
    u: u.slice(),
    w: w.slice(),
    matches,
    mismatchRows: mismatchRows.slice()
  }
}

export function renderFreivalds(g, frame) {
  const { A, B, C, r, corrupt } = frame.view
  const totalW = 504
  const misSet = new Set(frame.mismatchRows ?? [])

  label(g, totalW / 2, 14, 'Freivalds Randomized Verification: A(Br) ?= Cr in O(N²)', 'is-muted')

  const drawMat = (mx, my, mat, name, matKey) => {
    label(g, mx + 46, my - 8, name, frame.activeMat === matKey ? 'is-bright' : 'is-muted')
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        let cls = 'is-alt'
        if (frame.activeMat === matKey && frame.activeRow === i) cls = 'is-active'
        else if (matKey === 'C' && frame.phase === 'done' && corrupt && corrupt[0] === i && corrupt[1] === j && misSet.has(i)) cls = 'is-bad'
        cell(g, mx + j * 32, my + i * 26, 28, 22, mat[i][j], cls)
      }
    }
  }

  const topY = 42
  drawMat(22, topY, A, 'Matrix A', 'A')
  label(g, 127, topY + 38, '×', 'is-muted')
  drawMat(140, topY, B, 'Matrix B', 'B')
  label(g, 245, topY + 38, '≟', 'is-muted')
  drawMat(258, topY, C, 'Claimed C', 'C')

  // Binary vector r
  label(g, 418, topY - 8, 'Random r ∈ {0,1}³', frame.activeMat === 'r' || frame.activeMat === 'B' || frame.activeMat === 'C' ? 'is-bright' : 'is-muted')
  for (let i = 0; i < 3; i++) {
    const cls = frame.activeMat === 'r' ? 'is-active' : frame.activeMat === 'B' || frame.activeMat === 'C' ? 'is-window' : r[i] ? 'is-one' : 'is-zero'
    cell(g, 398, topY + i * 26, 40, 22, r[i], cls)
  }

  // Horizontal divider
  g.append(svg('line', { x1: 18, y1: 132, x2: totalW - 18, y2: 132, stroke: '#2f2f2f', 'stroke-width': 1 }))

  // Band 2: Computed vectors v = Br, u = A(Br), w = Cr
  const vecY = 156
  const drawVec = (vx, title, arr, role) => {
    label(g, vx + 30, vecY - 8, title, frame.phase === 'comp_' + role ? 'is-bright' : 'is-muted')
    for (let i = 0; i < 3; i++) {
      const val = arr[i]
      let cls = val === null ? 'is-dim' : 'is-alt'
      if (role === 'v') {
        if (frame.phase === 'comp_v' && frame.activeRow === i) cls = 'is-active'
        else if (frame.phase === 'comp_u') cls = 'is-window'
        else if (val !== null) cls = 'is-good'
      } else if (role === 'u') {
        if (frame.phase === 'comp_u' && frame.activeRow === i) cls = 'is-active'
        else if (frame.phase === 'done') cls = misSet.has(i) ? 'is-bad' : 'is-good'
        else if (val !== null) cls = 'is-good'
      } else if (role === 'w') {
        if (frame.phase === 'comp_w' && frame.activeRow === i) cls = 'is-active'
        else if (frame.phase === 'done') cls = misSet.has(i) ? 'is-bad' : 'is-good'
        else if (val !== null) cls = 'is-window'
      }
      cell(g, vx, vecY + i * 26, 60, 22, val === null ? '·' : val, cls)
    }
  }

  drawVec(48, 'v = B·r', frame.v, 'v')
  label(g, 134, vecY + 38, '→', 'is-muted')
  drawVec(160, 'u = A·v', frame.u, 'u')
  const cmpSym = frame.phase === 'done' ? (frame.mismatchRows.length ? '≠' : '=') : '≟'
  label(g, 248, vecY + 38, cmpSym, frame.phase === 'done' ? (frame.mismatchRows.length ? 'is-bad' : 'is-good') : 'is-muted')
  drawVec(276, 'w = C·r', frame.w, 'w')

  // Row comparison verdicts
  label(g, 412, vecY - 8, 'Row Check', frame.phase === 'done' ? 'is-bright' : 'is-muted')
  for (let i = 0; i < 3; i++) {
    const done = frame.phase === 'done'
    const bad = misSet.has(i)
    const txt = !done ? 'pending' : bad ? 'DIFF (' + frame.u[i] + '≠' + frame.w[i] + ')' : 'OK (' + frame.u[i] + '=' + frame.w[i] + ')'
    cell(g, 362, vecY + i * 26, 100, 22, txt, !done ? 'is-dim' : bad ? 'is-bad' : 'is-good')
  }

  const footY = 246
  const foot = frame.phase === 'done'
    ? (frame.mismatchRows.length
      ? 'corrupted entry caught in O(N²) without ever multiplying A×B'
      : 'u = w on this trial · k independent trials give error ≤ 1/2^k')
    : 'three matrix-vector products take 3·N² ops instead of N³ matrix multiplication'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (frame.mismatchRows.length ? 'is-bad' : 'is-good') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: polynomial_rolling_hash (Polynomial Rolling Hash & O(1) Substring Compare) ----
export function parseRollingHash(text) {
  const parts = String(text ?? '').split('|').map(p => p.trim()).filter(Boolean)
  if (parts.length !== 3) return undefined
  const s = parts[0].toLowerCase().replace(/[^a-z]/g, '')
  if (s.length < 4 || s.length > 11) return undefined
  const r1 = splitNumbers(parts[1])
  const r2 = splitNumbers(parts[2])
  if (r1.length !== 2 || r2.length !== 2) return undefined
  const [l1, e1] = r1
  const [l2, e2] = r2
  if (![l1, e1, l2, e2].every(Number.isInteger)) return undefined
  if (l1 < 0 || e1 < l1 || e1 >= s.length || l2 < 0 || e2 < l2 || e2 >= s.length) return undefined
  if (e1 - l1 !== e2 - l2) return undefined
  return { text: s, q1: [l1, e1], q2: [l2, e2], base: 31, mod: 1009 }
}

export function buildRollingHash(preset) {
  const s = preset.text
  const n = s.length
  const B = preset.base ?? 31
  const M = preset.mod ?? 1009
  const [l1, r1] = preset.q1
  const [l2, r2] = preset.q2
  const len = r1 - l1 + 1
  const charVal = ch => ch.charCodeAt(0) - 96

  const H = new Array(n + 1).fill(null)
  const P = new Array(n + 1).fill(null)
  H[0] = 0
  P[0] = 1
  const view = { s, n, B, M, q1: [l1, r1], q2: [l2, r2], len }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    idx: -1,
    H: H.slice(),
    P: P.slice(),
    h1: null,
    h2: null,
    vars: { string: '"' + s + '"', B, M, 'H[0]': 0, 'P[0]': 1 },
    explain: 'Build prefix hashes H[i+1] = (H[i]·' + B + ' + val(s[i])) mod ' + M + ' and powers P[i] = ' + B + '^i mod ' + M + ' to compare substrings in O(1).'
  })

  for (let i = 0; i < n; i++) {
    const cv = charVal(s[i])
    H[i + 1] = (H[i] * B + cv) % M
    P[i + 1] = (P[i] * B) % M
    frames.push({
      view,
      phase: 'prefix',
      idx: i,
      H: H.slice(),
      P: P.slice(),
      h1: null,
      h2: null,
      vars: { i, char: "'" + s[i] + "'=" + cv, ['H[' + (i + 1) + ']']: H[i + 1], ['P[' + (i + 1) + ']']: P[i + 1] },
      explain: 'Prefix i = ' + i + " ('" + s[i] + "'=" + cv + '): H[' + (i + 1) + '] = (' + H[i] + '·' + B + ' + ' + cv + ') mod ' + M + ' = ' + H[i + 1] + ', P[' + (i + 1) + '] = ' + P[i + 1] + '.'
    })
  }

  const subHash = (l, r) => ((H[r + 1] - H[l] * P[r - l + 1]) % M + M) % M
  const h1 = subHash(l1, r1)
  const sub1 = s.slice(l1, r1 + 1)
  frames.push({
    view,
    phase: 'query1',
    idx: -1,
    H: H.slice(),
    P: P.slice(),
    h1,
    h2: null,
    vars: { sub1: '"' + sub1 + '" [' + l1 + '..' + r1 + ']', formula: '(H[' + (r1 + 1) + ']-H[' + l1 + ']·P[' + len + ']) mod ' + M, h1 },
    explain: 'O(1) hash of s[' + l1 + '..' + r1 + '] = "' + sub1 + '": (' + H[r1 + 1] + ' − ' + H[l1] + '·' + P[len] + ') mod ' + M + ' = ' + h1 + '.'
  })

  const h2 = subHash(l2, r2)
  const sub2 = s.slice(l2, r2 + 1)
  frames.push({
    view,
    phase: 'query2',
    idx: -1,
    H: H.slice(),
    P: P.slice(),
    h1,
    h2,
    vars: { sub2: '"' + sub2 + '" [' + l2 + '..' + r2 + ']', formula: '(H[' + (r2 + 1) + ']-H[' + l2 + ']·P[' + len + ']) mod ' + M, h2 },
    explain: 'O(1) hash of s[' + l2 + '..' + r2 + '] = "' + sub2 + '": (' + H[r2 + 1] + ' − ' + H[l2] + '·' + P[len] + ') mod ' + M + ' = ' + h2 + '.'
  })

  const equal = h1 === h2
  frames.push({
    view,
    phase: 'done',
    idx: -1,
    H: H.slice(),
    P: P.slice(),
    h1,
    h2,
    vars: { sub1: '"' + sub1 + '" (h=' + h1 + ')', sub2: '"' + sub2 + '" (h=' + h2 + ')', result: equal ? 'EQUAL' : 'DIFFERENT' },
    explain: equal
      ? 'Compare hashes in O(1): h("' + sub1 + '") = ' + h1 + ' == ' + h2 + ' = h("' + sub2 + '") → substrings match!'
      : 'Compare hashes in O(1): h("' + sub1 + '") = ' + h1 + ' ≠ ' + h2 + ' = h("' + sub2 + '") → substrings differ!'
  })

  return {
    frames: frames.list,
    summary: '"' + sub1 + '" ' + (equal ? '==' : '!=') + ' "' + sub2 + '" (' + h1 + ' vs ' + h2 + ')',
    H: H.slice(),
    P: P.slice(),
    h1,
    h2,
    equal,
    sub1,
    sub2
  }
}

export function renderRollingHash(g, frame) {
  const { s, n, B, M, q1, q2, len } = frame.view
  const cols = n + 1
  const cw = Math.min(36, Math.floor(446 / cols) - 4)
  const stride = cw + 4
  const totalW = Math.max(516, cols * stride + 56)
  const startX = Math.round((totalW - (cols * stride - 4) + 22) / 2)

  label(g, totalW / 2, 14, 'Polynomial Rolling Hash (B=' + B + ', M=' + M + ')', 'is-muted')

  // Column index headers 0..n
  const sY = 40
  for (let i = 0; i <= n; i++) {
    label(g, startX + i * stride + cw / 2, sY - 7, i, 'is-muted')
  }

  // Row 1: string s[0..n-1] aligned over columns 1..n (matching H[i+1])
  g.append(svg('text', { x: startX - 10, y: sY + 15, class: 'viz-label is-muted is-right', 'text-anchor': 'end' }, 's'))
  cell(g, startX, sY, cw, 24, '∅', 'is-dim')
  for (let i = 0; i < n; i++) {
    const x = startX + (i + 1) * stride
    const inQ1 = i >= q1[0] && i <= q1[1]
    const inQ2 = i >= q2[0] && i <= q2[1]
    let cls = 'is-alt'
    if (frame.phase === 'prefix' && frame.idx === i) cls = 'is-active'
    else if (frame.phase === 'query1' && inQ1) cls = 'is-active'
    else if (frame.phase === 'query2' && inQ2) cls = 'is-active'
    else if (frame.phase === 'done' && (inQ1 || inQ2)) cls = frame.h1 === frame.h2 ? 'is-good' : (inQ1 ? 'is-window' : 'is-bad')
    cell(g, x, sY, cw, 24, s[i], cls)
  }

  // Row 2: prefix hash H[0..n]
  const hY = 76
  g.append(svg('text', { x: startX - 10, y: hY + 15, class: 'viz-label is-bright is-right', 'text-anchor': 'end' }, 'H'))
  for (let i = 0; i <= n; i++) {
    const x = startX + i * stride
    const val = frame.H[i]
    let cls = val === null ? 'is-dim' : 'is-alt'
    if (frame.phase === 'prefix' && frame.idx + 1 === i) cls = 'is-active'
    else if (frame.phase === 'query1' && (i === q1[0] || i === q1[1] + 1)) cls = 'is-active'
    else if (frame.phase === 'query2' && (i === q2[0] || i === q2[1] + 1)) cls = 'is-active'
    else if (val !== null && frame.phase !== 'init') cls = 'is-window'
    cell(g, x, hY, cw, 24, val === null ? '·' : val, cls)
  }

  // Row 3: powers P[0..n]
  const pY = 112
  g.append(svg('text', { x: startX - 10, y: pY + 15, class: 'viz-label is-muted is-right', 'text-anchor': 'end' }, 'P'))
  for (let i = 0; i <= n; i++) {
    const x = startX + i * stride
    const val = frame.P[i]
    let cls = val === null ? 'is-dim' : 'is-alt'
    if (frame.phase === 'prefix' && frame.idx + 1 === i) cls = 'is-good'
    else if ((frame.phase === 'query1' || frame.phase === 'query2') && i === len) cls = 'is-active'
    cell(g, x, pY, cw, 24, val === null ? '·' : val, cls)
  }

  // O(1) Comparison cards
  const cmpY = 156
  const cardW = 228
  const leftCardX = Math.round(totalW / 2 - cardW - 18)
  const rightCardX = Math.round(totalW / 2 + 18)
  const compactSub = str => (str.length > 8 ? str.slice(0, 5) + '…' + str.slice(-2) : str)
  const sub1 = compactSub(s.slice(q1[0], q1[1] + 1))
  const sub2 = compactSub(s.slice(q2[0], q2[1] + 1))
  const eq = frame.h1 !== null && frame.h2 !== null && frame.h1 === frame.h2

  const c1Cls = frame.phase === 'query1' ? 'is-active' : frame.phase === 'done' ? (eq ? 'is-good' : 'is-bad') : frame.h1 !== null ? 'is-window' : 'is-dim'
  const c2Cls = frame.phase === 'query2' ? 'is-active' : frame.phase === 'done' ? (eq ? 'is-good' : 'is-bad') : frame.h2 !== null ? 'is-window' : 'is-dim'
  cell(g, leftCardX, cmpY, cardW, 26, 's[' + q1[0] + '..' + q1[1] + '] "' + sub1 + '" → ' + (frame.h1 ?? '?'), c1Cls)
  label(g, totalW / 2, cmpY + 16, frame.phase === 'done' ? (eq ? '==' : '≠') : 'vs', frame.phase === 'done' ? (eq ? 'is-good' : 'is-bad') : 'is-muted')
  cell(g, rightCardX, cmpY, cardW, 26, 's[' + q2[0] + '..' + q2[1] + '] "' + sub2 + '" → ' + (frame.h2 ?? '?'), c2Cls)

  const footY = 204
  const foot = frame.phase === 'done'
    ? 'hash(l..r) = (H[r+1] − H[l]·P[len]) mod ' + M + ' · O(1) comparison: ' + (eq ? 'MATCH' : 'MISMATCH')
    : 'each substring hash subtracts two prefix entries scaled by P[len] in O(1)'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (eq ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: constructive_algorithms (Constructive Permutation: Parity Zigzag, |Δ| >= 2) ----
export function parseConstructive(text) {
  const m = String(text ?? '').trim().match(/^(?:n\s*=\s*)?(\d+)$/i)
  if (!m) return undefined
  const n = Number(m[1])
  if (!Number.isInteger(n) || n < 1 || n > 10) return undefined
  return { n }
}

export function buildConstructive(preset) {
  const n = preset.n
  const evens = []
  const odds = []
  for (let v = 1; v <= n; v++) (v % 2 === 0 ? evens : odds).push(v)
  const view = { n, evens, odds }
  const frames = new Frames()

  if (n === 2 || n === 3) {
    const attempt = evens.concat(odds)
    frames.push({
      view,
      phase: 'init',
      perm: new Array(n).fill(null),
      activeIdx: -1,
      seamIdx: -1,
      badPair: null,
      vars: { n, goal: '|p[i] − p[i−1]| ≥ 2', evens, odds },
      explain: 'Construct a permutation of 1..' + n + ' where every adjacent pair differs by at least 2. Try placing evens [' + evens.join(', ') + '] then odds [' + odds.join(', ') + '].'
    })
    frames.push({
      view,
      phase: 'impossible',
      perm: attempt.slice(),
      activeIdx: 0,
      seamIdx: -1,
      badPair: [0, 1],
      vars: { n, attempt: attempt.slice(), gap: '|' + attempt[1] + '−' + attempt[0] + '| = 1 < 2' },
      explain: 'Conflict at slots 0–1: |' + attempt[1] + ' − ' + attempt[0] + '| = 1 < 2! In fact, value 2 can only sit next to 1 or 3, so NO valid permutation exists for n = ' + n + '.'
    })
    frames.push({
      view,
      phase: 'done',
      perm: attempt.slice(),
      activeIdx: -1,
      seamIdx: -1,
      badPair: [0, 1],
      possible: false,
      vars: { n, possible: 'NO', verdict: 'NO SOLUTION' },
      explain: 'Impossibility proven for n = ' + n + ': every permutation of 1..' + n + ' forces adjacent values differing by 1.'
    })
    return {
      frames: frames.list,
      summary: 'NO SOLUTION (n=' + n + ')',
      n,
      possible: false,
      perm: null
    }
  }

  const perm = new Array(n).fill(null)
  frames.push({
    view,
    phase: 'init',
    perm: perm.slice(),
    activeIdx: -1,
    seamIdx: -1,
    badPair: null,
    vars: { n, evens: evens.slice(), odds: odds.slice(), strategy: 'evens then odds' },
    explain: 'Split 1..' + n + ' by parity: evens [' + evens.join(', ') + '] and odds [' + odds.join(', ') + ']. Placing all evens then all odds guarantees every gap ≥ 2!'
  })

  let idx = 0
  for (const v of evens) {
    perm[idx] = v
    frames.push({
      view,
      phase: 'even',
      perm: perm.slice(),
      activeIdx: idx,
      seamIdx: -1,
      badPair: null,
      vars: { place: v + ' (even)', slot: idx, diff: idx > 0 ? Math.abs(perm[idx] - perm[idx - 1]) : '—' },
      explain: 'Place even ' + v + ' at slot ' + idx + (idx > 0 ? ' (| ' + v + ' − ' + perm[idx - 1] + ' | = 2 ≥ 2).' : ' (start with smallest even).')
    })
    idx++
  }

  const seamIdx = idx
  for (const v of odds) {
    perm[idx] = v
    const isSeam = idx === seamIdx && idx > 0
    const diff = idx > 0 ? Math.abs(perm[idx] - perm[idx - 1]) : null
    frames.push({
      view,
      phase: isSeam ? 'seam' : 'odd',
      perm: perm.slice(),
      activeIdx: idx,
      seamIdx: isSeam ? idx : -1,
      badPair: null,
      vars: { place: v + ' (odd)', slot: idx, diff: diff ?? '—', note: isSeam ? 'parity seam!' : 'step +2' },
      explain: isSeam
        ? 'Seam transition: place odd 1 at slot ' + idx + ' right after largest even ' + perm[idx - 1] + ' → |1 − ' + perm[idx - 1] + '| = ' + diff + ' ≥ 2!'
        : 'Place odd ' + v + ' at slot ' + idx + (diff !== null ? ' (| ' + v + ' − ' + perm[idx - 1] + ' | = ' + diff + ' ≥ 2).' : ' (only element for n = 1).')
    })
    idx++
  }

  const diffs = []
  for (let i = 1; i < n; i++) diffs.push(Math.abs(perm[i] - perm[i - 1]))
  frames.push({
    view,
    phase: 'done',
    perm: perm.slice(),
    activeIdx: -1,
    seamIdx: evens.length > 0 && odds.length > 0 ? evens.length : -1,
    badPair: null,
    possible: true,
    vars: { perm: perm.slice(), diffs: diffs.slice(), minDiff: diffs.length ? Math.min(...diffs) : 'n/a' },
    explain: 'Valid constructive permutation [' + perm.join(', ') + ']: ' + (diffs.length ? 'all adjacent diffs [' + diffs.join(', ') + '] are ≥ 2 in O(n)!' : 'trivially valid for n = 1.')
  })

  return {
    frames: frames.list,
    summary: '[' + perm.join(', ') + '] (valid)',
    n,
    possible: true,
    perm: perm.slice()
  }
}

export function renderConstructive(g, frame) {
  const { n, evens, odds } = frame.view
  const totalW = 496

  label(g, totalW / 2, 14, 'Constructive Permutation: Parity Split (Adjacent |Δ| ≥ 2)', 'is-muted')

  // Parity pool cards
  const evTxt = 'Evens: [' + (evens.length ? evens.join(', ') : '∅') + ']'
  const odTxt = 'Odds: [' + (odds.length ? odds.join(', ') : '∅') + ']'
  cell(g, 20, 24, 222, 22, evTxt, frame.phase === 'even' ? 'is-active' : 'is-good')
  cell(g, 254, 24, 222, 22, odTxt, frame.phase === 'odd' || frame.phase === 'seam' ? 'is-active' : 'is-window')

  // Main permutation slots
  const slotY = 82
  const stride = Math.min(46, Math.floor(448 / Math.max(1, n)))
  const cw = stride - 6
  const startX = Math.round((totalW - (n * stride - 6)) / 2)
  label(g, totalW / 2, slotY - 18, 'Permutation p[0..' + (n - 1) + ']', 'is-bright')

  for (let i = 0; i < n; i++) {
    const x = startX + i * stride
    const v = frame.perm[i]
    const isBad = frame.badPair && (frame.badPair[0] === i || frame.badPair[1] === i)
    let cls = v === null ? 'is-dim' : (v % 2 === 0 ? 'is-good' : 'is-window')
    if (isBad) cls = 'is-bad'
    else if (frame.activeIdx === i) cls = 'is-active'
    label(g, x + cw / 2, slotY - 5, i, frame.activeIdx === i ? 'is-bright' : 'is-muted')
    cell(g, x, slotY, cw, 28, v === null ? '·' : v, cls)
  }

  // Adjacent difference badges below gaps
  for (let i = 1; i < n; i++) {
    if (frame.perm[i - 1] === null || frame.perm[i] === null) continue
    const diff = Math.abs(frame.perm[i] - frame.perm[i - 1])
    const gx = startX + i * stride - 3
    const ok = diff >= 2
    g.append(svg('line', {
      x1: (gx - 6).toFixed(1), y1: slotY + 34, x2: (gx + 6).toFixed(1), y2: slotY + 34,
      stroke: ok ? '#46c94c' : '#f26b61', 'stroke-width': 1.8
    }))
    label(g, gx, slotY + 47, 'Δ' + diff, ok ? 'is-good' : 'is-bad')
  }

  // Seam divider marker
  if (frame.seamIdx > 0 && frame.seamIdx < n) {
    const sx = startX + frame.seamIdx * stride - 3
    g.append(svg('line', { x1: sx, y1: slotY - 10, x2: sx, y2: slotY + 30, stroke: '#46c94c', 'stroke-width': 1.6, 'stroke-dasharray': '3 2' }))
  }

  const footY = 160
  const isImp = frame.phase === 'impossible' || (frame.phase === 'done' && frame.possible === false)
  const foot = isImp
    ? 'NO SOLUTION for n = ' + n + ': adjacent difference 1 is unavoidable'
    : frame.phase === 'done'
      ? 'all ' + Math.max(0, n - 1) + ' adjacent gaps satisfy |p[i] − p[i−1]| ≥ 2 in O(n)!'
      : 'evens step by +2 · seam jumps down to 1 (Δ ≥ 3 for n ≥ 4) · odds step by +2'
  label(g, totalW / 2, footY, foot, isImp ? 'is-bad' : frame.phase === 'done' ? 'is-good' : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- lesson: game_theory_nim (Nim Binary Bit-Plane XOR & Winning Move) ----
export function parseNimLesson(text) {
  const nums = splitNumbers(text)
  if (nums.length < 2 || nums.length > 5) return undefined
  if (nums.some(v => !Number.isInteger(v) || v < 1 || v > 15)) return undefined
  return { piles: nums }
}

export function buildNimLesson(preset) {
  const piles = preset.piles.slice()
  const nimSum = piles.reduce((acc, v) => acc ^ v, 0)
  const winning = nimSum !== 0
  const msb = winning ? 31 - Math.clz32(nimSum) : -1
  const chosenIdx = winning ? piles.findIndex(v => (v >> msb) & 1) : -1
  const oldVal = chosenIdx >= 0 ? piles[chosenIdx] : null
  const newVal = chosenIdx >= 0 ? (oldVal ^ nimSum) : null
  const afterPiles = piles.slice()
  if (chosenIdx >= 0) afterPiles[chosenIdx] = newVal

  const view = { piles, nimSum, winning, msb, chosenIdx, oldVal, newVal }
  const frames = new Frames()

  frames.push({
    view,
    phase: 'init',
    activeBit: -1,
    checkedBits: [],
    piles: piles.slice(),
    xorSum: null,
    vars: { piles: piles.slice(), rule: 'nimSum = XOR(piles)' },
    explain: 'Align Nim piles [' + piles.join(', ') + '] in 4-bit binary columns (8, 4, 2, 1) and check the parity of 1-bits in every column.'
  })

  let partialXor = 0
  const checked = []
  for (let bit = 3; bit >= 0; bit--) {
    let ones = 0
    for (const p of piles) if ((p >> bit) & 1) ones++
    const odd = ones & 1
    if (odd) partialXor |= (1 << bit)
    checked.push(bit)
    frames.push({
      view,
      phase: 'parity',
      activeBit: bit,
      checkedBits: checked.slice(),
      piles: piles.slice(),
      xorSum: partialXor,
      vars: { column: '2^' + bit + ' (' + (1 << bit) + ')', ones, parity: odd ? 'ODD (1)' : 'EVEN (0)', partialXor },
      explain: 'Bit column ' + (1 << bit) + ' (2^' + bit + '): ' + ones + ' set bit(s) → ' + (odd ? 'ODD parity sets bit ' + (1 << bit) + ' in nimSum!' : 'EVEN parity cancels to 0.')
    })
  }

  if (winning) {
    frames.push({
      view,
      phase: 'find_move',
      activeBit: msb,
      checkedBits: [3, 2, 1, 0],
      piles: piles.slice(),
      xorSum: nimSum,
      vars: { nimSum: nimSum + ' (' + nimSum.toString(2).padStart(4, '0') + '₂)', msb: '2^' + msb + '=' + (1 << msb), pile: '#' + chosenIdx + ' (' + oldVal + ')', target: newVal },
      explain: 'nimSum = ' + nimSum + ' ≠ 0 (MSB = ' + (1 << msb) + '): pick pile #' + chosenIdx + ' (' + oldVal + ') which has bit ' + (1 << msb) + ' set, and reduce to ' + oldVal + ' ⊕ ' + nimSum + ' = ' + newVal + ' (< ' + oldVal + ').'
    })
    frames.push({
      view,
      phase: 'done',
      activeBit: -1,
      checkedBits: [3, 2, 1, 0],
      piles: afterPiles.slice(),
      xorSum: 0,
      vars: { move: 'pile #' + chosenIdx + ': ' + oldVal + ' → ' + newVal, newPiles: afterPiles.slice(), newNimSum: 0, winner: 'First player' },
      explain: 'After reducing pile #' + chosenIdx + ' from ' + oldVal + ' to ' + newVal + ', every bit column has EVEN parity (XOR = 0): First player forces a win!'
    })
  } else {
    frames.push({
      view,
      phase: 'done',
      activeBit: -1,
      checkedBits: [3, 2, 1, 0],
      piles: piles.slice(),
      xorSum: 0,
      vars: { nimSum: 0, parity: 'all columns even', winner: 'Second player' },
      explain: 'Every bit column has EVEN parity (nimSum = 0): any legal move creates an odd column, so Second player wins with optimal play!'
    })
  }

  return {
    frames: frames.list,
    summary: winning ? 'First wins · P' + chosenIdx + ': ' + oldVal + '→' + newVal + ' (XOR=0)' : 'Second wins (XOR = 0)',
    piles: piles.slice(),
    nimSum,
    winning,
    move: winning ? { pileIndex: chosenIdx, from: oldVal, to: newVal } : null,
    afterPiles: afterPiles.slice()
  }
}

export function renderNimLesson(g, frame) {
  const { nimSum, winning, msb, chosenIdx, oldVal, newVal } = frame.view
  const piles = frame.piles
  const totalW = 504
  const checkedSet = new Set(frame.checkedBits ?? [])
  const curXor = piles.reduce((a, b) => a ^ b, 0)

  label(g, totalW / 2, 14, 'Nim Game: Binary Bit-Plane XOR & Winning Move', 'is-muted')

  // Column headers
  const colX = [86, 134, 182, 230] // bits 3, 2, 1, 0 -> weights 8, 4, 2, 1
  const weights = [8, 4, 2, 1]
  label(g, 46, 36, 'Pile', 'is-muted')
  for (let c = 0; c < 4; c++) {
    const bit = 3 - c
    const isActCol = frame.activeBit === bit
    label(g, colX[c] + 21, 36, weights[c] + ' (2^' + bit + ')', isActCol ? 'is-bright' : 'is-muted')
  }
  label(g, 309, 36, 'Dec', 'is-muted')

  // Pile rows
  const startY = 44
  const rowH = 28
  piles.forEach((val, idx) => {
    const ry = startY + idx * rowH
    const isTargetPile = winning && idx === chosenIdx && (frame.phase === 'find_move' || frame.phase === 'done')
    cell(g, 16, ry, 62, 22, 'Pile ' + idx, isTargetPile ? 'is-active' : 'is-alt')
    for (let c = 0; c < 4; c++) {
      const bit = 3 - c
      const bVal = (val >> bit) & 1
      const isActCol = frame.activeBit === bit
      let cls = bVal ? 'is-one' : 'is-zero'
      if (isTargetPile && frame.phase === 'find_move' && bit === msb) cls = 'is-active'
      else if (isTargetPile && frame.phase === 'done' && bVal) cls = 'is-good'
      else if (isActCol && bVal) cls = 'is-active'
      else if (isActCol) cls = 'is-alt'
      cell(g, colX[c], ry, 42, 22, bVal, cls)
    }
    const decTxt = isTargetPile && frame.phase === 'done' ? oldVal + '→' + newVal : String(val)
    cell(g, 282, ry, 54, 22, decTxt, isTargetPile ? (frame.phase === 'done' ? 'is-good' : 'is-active') : 'is-alt')
  })

  // Separator & XOR parity row
  const sepY = startY + piles.length * rowH + 4
  g.append(svg('line', { x1: 16, y1: sepY, x2: 336, y2: sepY, stroke: '#52525b', 'stroke-width': 1.2 }))
  const xorY = sepY + 8
  cell(g, 16, xorY, 62, 24, 'XOR', curXor === 0 && frame.phase === 'done' ? 'is-good' : 'is-alt')
  for (let c = 0; c < 4; c++) {
    const bit = 3 - c
    const show = checkedSet.has(bit)
    const bVal = (curXor >> bit) & 1
    let cls = 'is-dim'
    if (show) {
      if (frame.phase === 'find_move' && bit === msb) cls = 'is-bad'
      else cls = bVal ? 'is-bad' : 'is-good'
    }
    cell(g, colX[c], xorY, 42, 24, show ? bVal : '?', cls)
  }
  const xorDecShow = frame.xorSum !== null
  cell(g, 282, xorY, 54, 24, xorDecShow ? frame.xorSum : '?', !xorDecShow ? 'is-dim' : frame.xorSum === 0 ? 'is-good' : 'is-bad')

  // Right status panel
  const panelEndY = xorY + 28
  g.append(svg('line', { x1: 348, y1: 26, x2: 348, y2: panelEndY, stroke: '#2f2f2f', 'stroke-width': 1 }))
  const rx = 360
  const rw = 128
  label(g, rx + rw / 2, 36, 'Nim-Sum Verdict', 'is-bright')
  const showAll = frame.phase === 'find_move' || frame.phase === 'done'
  cell(g, rx, 46, rw, 24, 'XOR = ' + (xorDecShow ? frame.xorSum : '?'), !xorDecShow ? 'is-dim' : frame.xorSum === 0 ? 'is-good' : 'is-bad')
  cell(g, rx, 78, rw, 24, showAll ? (winning ? 'MSB = ' + (1 << msb) + ' (2^' + msb + ')' : 'all cols even') : 'scanning bits...', showAll ? (winning ? 'is-window' : 'is-good') : 'is-dim')
  const moveTxt = !showAll
    ? 'move: pending'
    : winning
      ? 'P' + chosenIdx + ': ' + oldVal + ' → ' + newVal
      : 'no winning move'
  cell(g, rx, 110, rw, 24, moveTxt, !showAll ? 'is-dim' : winning ? 'is-active' : 'is-bad')

  const footY = Math.max(panelEndY, 146) + 18
  const foot = frame.phase === 'done'
    ? (winning
      ? 'reduce pile #' + chosenIdx + ' to ' + oldVal + ' ⊕ ' + nimSum + ' = ' + newVal + ' → all columns balanced (XOR = 0)'
      : 'starting XOR = 0 (P-position): Second player wins against any move')
    : 'red XOR bit = odd parity column · green = balanced even parity column'
  label(g, totalW / 2, footY, foot, frame.phase === 'done' ? (winning ? 'is-good' : 'is-bad') : 'is-muted')
  return { width: totalW, height: footY + 14 }
}

// ---- registry: module id → visualizer ----
// `extra` may return extra renderers; every entry shares the same control contract.
export const VISUALIZERS = {
  '01': { title: 'Prefix sums: range query in O(1)', summary: 'Build the table once, then subtract two lookups per range.', presets: PRESETS.range, labels: presetLabels.range, build: buildRange, parse: parseRange, inputLabel: 'Array, then L R window pairs', render: renderRange, extra: { diff: { title: 'Difference array: range add then sweep', summary: 'Two writes per range update; one prefix sweep at the end.', presets: PRESETS.range, labels: presetLabels.range, build: buildDiff, parse: parseRange, render: renderDiff } } },
  '02': { title: 'Binary search halves the window', summary: 'Probe the middle, discard the half that cannot hold the boundary.', presets: PRESETS.binary, labels: presetLabels.binary, build: buildBinary, render: renderBinary },
  '03': { title: 'Sliding window with a sum budget', summary: 'Move R to grow the window, move L to shrink it back under budget.', presets: PRESETS.window, labels: presetLabels.window, build: buildWindow, parse: parseWindow, inputLabel: 'Budget, then the array', render: renderWindow },
  '04': { title: 'Interval scheduling by earliest finish', summary: 'Accept an event only when it starts after the last accepted end.', presets: PRESETS.greedy, labels: presetLabels.greedy, build: buildGreedy, parse: parseGreedy, inputLabel: 'One event per line: name start end', render: renderGreedy },
  '05': { title: 'Union-Find: find, size, compress', summary: 'Compress find paths and hang smaller sets under larger roots.', presets: PRESETS.dsu, labels: presetLabels.dsu, build: buildDsu, parse: parseDsu, inputLabel: 'n, then pairs a,b c,d', render: renderDsu },
  '06': { title: '0/1 Knapsack: backward 1D sweep', summary: 'Walk weights downward so each item enters at most one row.', presets: PRESETS.knapsack, labels: presetLabels.knapsack, build: buildKnapsack, parse: parseKnapsack, inputLabel: 'values: ... then weights: ...', render: renderKnapsack, extra: { grid: { title: 'Grid DP: count paths', summary: 'Each open cell adds the paths arriving from above and from the left.', presets: PRESETS.grid, labels: presetLabels.grid, build: buildGrid, render: renderGrid } } },
  '07': { title: 'BFS layers and Dijkstra relaxation', summary: 'Settle the closest node, then relax only cheaper edges.', presets: PRESETS.graphs, labels: presetLabels.graphs, build: preset => buildGraph(preset.mode), render: renderGraph },
  '08': { title: 'Euler tour flattens a subtree', summary: 'tin and tout bracket each subtree into one contiguous slot range.', presets: PRESETS.tree, labels: presetLabels.tree, build: buildTree, parse: parseTree, inputLabel: 'Parent of each node (-1 = root)', render: renderTree, extraRender: renderTourSlots },
  '09': { title: 'Sieve crosses out from p²', summary: 'Start at p squared; smaller multiples already have smaller primes.', presets: PRESETS.sieve, labels: presetLabels.sieve, build: buildSieve, parse: parseSieve, inputLabel: 'Limit 6-60', render: renderSieve },
  '10': { title: 'KMP prefix function', summary: 'On a mismatch, fall back to the border length instead of restarting.', presets: PRESETS.kmp, labels: presetLabels.kmp, build: buildKmp, parse: parseKmp, inputLabel: 'Text, letters only', render: renderKmp },
  '12': { title: 'Binary search on time: parallel work', summary: 'Each piece costs its detective a fixed time; binary search the finishing minute.', presets: PRESETS.parallel, labels: presetLabels.parallel, build: buildParallel, parse: parseParallel, inputLabel: 'agents: ... then evidence: ...', render: renderParallel },
  '11': { title: 'Nim: XOR-sum column cancellation', summary: 'Cancel pairs of set bits; an odd column means the first player wins.', presets: PRESETS.nim, labels: presetLabels.nim, build: buildNim, parse: parseNim, inputLabel: 'Pile sizes', render: renderNim }
}

export const LESSON_VISUALIZERS = {
  segment_tree: {
    title: 'Segment tree: build and range sum query',
    summary: 'Store segment sums in a binary tree so each range query folds O(log n) nodes.',
    presets: PRESETS.segment_tree,
    labels: presetLabels.segment_tree,
    build: buildSegmentTree,
    parse: parseSegmentTree,
    inputLabel: 'Array | L R (e.g. 2 5 1 4 9 3 | 1 4)',
    render: renderSegmentTree
  },
  topological_sort: {
    title: 'Topological sort: Kahn’s indegree queue',
    summary: 'Repeatedly dequeue a zero-indegree vertex and peel its outgoing edges to order a DAG.',
    presets: PRESETS.topological_sort,
    labels: presetLabels.topological_sort,
    build: buildTopoSort,
    parse: parseTopoSort,
    inputLabel: 'n: u->v edges (e.g. 5: 0->1 0->2 1->3 2->3 3->4)',
    render: renderTopoSort
  },
  sparse_table: {
    title: 'Sparse table: O(1) range minimum query',
    summary: 'Precompute power-of-two blocks st[k][i], then overlap two blocks of length 2^k to answer RMQ in O(1).',
    presets: PRESETS.sparse_table,
    labels: presetLabels.sparse_table,
    build: buildSparseTable,
    parse: parseSparseTable,
    inputLabel: 'Array | L R (e.g. 4 2 7 1 5 3 | 1 4)',
    render: renderSparseTable
  },
  strongly_connected_components: {
    title: 'Strongly connected components: Kosaraju’s two-pass DFS',
    summary: 'Order vertices by DFS finish time, then search the reversed graph to peel off each SCC.',
    presets: PRESETS.strongly_connected_components,
    labels: presetLabels.strongly_connected_components,
    build: buildScc,
    parse: parseScc,
    inputLabel: 'n: u->v edges (e.g. 5: 0->1 1->2 2->0 2->3 3->4)',
    render: renderScc
  },
  geometry_basics: {
    title: 'Convex hull: Andrew’s monotone chain',
    summary: 'Sort points left-to-right and pop clockwise turns via cross product to build lower and upper hulls.',
    presets: PRESETS.geometry_basics,
    labels: presetLabels.geometry_basics,
    build: buildConvexHull,
    parse: parseConvexHull,
    inputLabel: 'Points x,y (e.g. 0,0 4,0 2,1 4,4 0,4)',
    render: renderConvexHull
  },
  fenwick_tree: {
    title: 'Fenwick tree: LSB point update and prefix sum',
    summary: 'Climb i += i & -i to apply point updates and descend i -= i & -i to sum disjoint binary blocks.',
    presets: PRESETS.fenwick_tree,
    labels: presetLabels.fenwick_tree,
    build: buildFenwick,
    parse: parseFenwick,
    inputLabel: 'Array | idx delta | q (e.g. 3 2 1 5 4 2 6 1 | 3 +4 | 7)',
    render: renderFenwick
  },
  monotonic_stack_and_queue: {
    title: 'Monotonic stack: next greater element',
    summary: 'Maintain a decreasing stack of indices so every element pops at most once when a taller bar arrives.',
    presets: PRESETS.monotonic_stack_and_queue,
    labels: presetLabels.monotonic_stack_and_queue,
    build: buildMonotonicStack,
    parse: parseMonotonicStack,
    inputLabel: 'Array of integers 0–99 (e.g. 4 2 6 3 5 1 7)',
    render: renderMonotonicStack
  },
  lazy_segment_tree: {
    title: 'Lazy segment tree: deferred range add and push',
    summary: 'Store range updates as lazy tags on covered nodes and push them down only along subsequent query paths.',
    presets: PRESETS.lazy_segment_tree,
    labels: presetLabels.lazy_segment_tree,
    build: buildLazySegmentTree,
    parse: parseLazySegmentTree,
    inputLabel: 'Array | ul ur delta | ql qr (e.g. 2 1 4 3 5 2 | 0 4 3 | 1 3)',
    render: renderLazySegmentTree
  },
  binary_lifting_lca: {
    title: 'Binary lifting: O(log n) lowest common ancestor',
    summary: 'Equalize depths by powers of two, then lift both nodes together until they sit directly below their LCA.',
    presets: PRESETS.binary_lifting_lca,
    labels: presetLabels.binary_lifting_lca,
    build: buildBinaryLifting,
    parse: parseBinaryLifting,
    inputLabel: 'Parents (-1 root) | u v (e.g. -1 0 1 1 2 3 4 5 6 | 8 7)',
    render: renderBinaryLifting
  },
  bitmask_dp: {
    title: 'Bitmask DP: minimum Hamiltonian path (TSP)',
    summary: 'Transition subset-by-subset from dp[mask][u] to dp[mask | 1<<v][v] to find the shortest path over all nodes.',
    presets: PRESETS.bitmask_dp,
    labels: presetLabels.bitmask_dp,
    build: buildBitmaskDp,
    parse: parseBitmaskDp,
    inputLabel: '6 edge weights 01 02 03 12 13 23 (e.g. 10 15 20 35 25 30)',
    render: renderBitmaskDp
  },
  trie_prefix_tree: {
    title: 'Trie: word insertion and prefix counting',
    summary: 'Share character prefixes in a rooted tree and track pass counters to answer prefix queries in O(|prefix|).',
    presets: PRESETS.trie_prefix_tree,
    labels: presetLabels.trie_prefix_tree,
    build: buildTrie,
    parse: parseTrie,
    inputLabel: 'Words | prefix (e.g. cat car cart dog | ca)',
    render: renderTrie
  },
  z_algorithm: {
    title: 'Z-algorithm: Z-box mirror reuse and extension',
    summary: 'Reuse Z[i − L] inside the rightmost matching box [L, R] and extend character-by-character in O(n) total time.',
    presets: PRESETS.z_algorithm,
    labels: presetLabels.z_algorithm,
    build: buildZAlgorithm,
    parse: parseZAlgorithm,
    inputLabel: 'String with optional # (e.g. aba#abacaba)',
    render: renderZAlgorithm
  },
  max_flow_and_matching: {
    title: 'Dinic’s maximum flow: level graphs and blocking flow',
    summary: 'Alternate BFS level graphs with DFS blocking-flow augmentations until T is unreachable and the min-cut appears.',
    presets: PRESETS.max_flow_and_matching,
    labels: presetLabels.max_flow_and_matching,
    build: buildMaxFlow,
    parse: parseMaxFlow,
    inputLabel: 'n: u->v/cap edges (e.g. 4: 0->1/5 0->2/4 1->2/3 1->3/4 2->3/6)',
    render: renderMaxFlow
  },
  prefix_sums_and_diff_arrays: {
    title: 'Prefix sums & difference array range updates',
    summary: 'Apply each range update in O(1) via two writes on diff[], sweep once to reconstruct final[] and pref[], then answer range sums in O(1).',
    presets: PRESETS.prefix_sums_and_diff_arrays,
    labels: presetLabels.prefix_sums_and_diff_arrays,
    build: buildPrefixDiff,
    parse: parsePrefixDiff,
    inputLabel: 'Array | l r v, ... | ql qr (e.g. 2 1 3 0 2 1 | 1 4 3, 0 2 2 | 1 4)',
    render: renderPrefixDiff
  },
  complete_search_and_backtracking: {
    title: 'Backtracking search tree: N-Queens placement',
    summary: 'Place queens row by row, prune attacked columns and diagonals immediately, and backtrack out of dead ends.',
    presets: PRESETS.complete_search_and_backtracking,
    labels: presetLabels.complete_search_and_backtracking,
    build: buildBacktracking,
    parse: parseBacktracking,
    inputLabel: 'Board size n=4 or n=5 (e.g. n=4)',
    render: renderBacktracking
  },
  ternary_search: {
    title: 'Ternary search on a unimodal curve',
    summary: 'Probe thirds m1 and m2 on [lo, hi] and discard one third per step to isolate the unimodal minimum.',
    presets: PRESETS.ternary_search,
    labels: presetLabels.ternary_search,
    build: buildTernarySearch,
    parse: parseTernarySearch,
    inputLabel: 'Unimodal valley values (e.g. 16 9 4 1 0 1 4 9)',
    render: renderTernarySearch
  },
  two_pointers_templates: {
    title: 'Opposite-end two pointers: sorted 2-Sum',
    summary: 'Converge L and R from opposite ends of a sorted array, eliminating one endpoint after every comparison.',
    presets: PRESETS.two_pointers_templates,
    labels: presetLabels.two_pointers_templates,
    build: buildTwoPointers,
    parse: parseTwoPointers,
    inputLabel: 'Sorted array | target (e.g. 1 3 4 6 8 10 14 | 14)',
    render: renderTwoPointers
  },
  lis_and_lcs: {
    title: 'Patience sorting O(N log N) LIS with tails[]',
    summary: 'Binary search lower_bound in tails[] to maintain minimal subsequence endings, then trace parent[] to reconstruct an exact LIS.',
    presets: PRESETS.lis_and_lcs,
    labels: presetLabels.lis_and_lcs,
    build: buildLis,
    parse: parseLis,
    inputLabel: 'Integer sequence (e.g. 10 9 2 5 3 7 101 18)',
    render: renderLis
  },
  interval_and_range_dp: {
    title: 'Interval DP: stone merging table dp[l][r]',
    summary: 'Fill the upper-triangular dp[l][r] table diagonal-by-diagonal, testing every split point k to minimize total merge cost.',
    presets: PRESETS.interval_and_range_dp,
    labels: presetLabels.interval_and_range_dp,
    build: buildIntervalDp,
    parse: parseIntervalDp,
    inputLabel: '3–6 positive pile weights (e.g. 4 1 3 2)',
    render: renderIntervalDp
  },
  heavy_light_decomposition: {
    title: 'Heavy-Light Decomposition: chains and path query',
    summary: 'Flatten heavy chains into contiguous slices of pos[] so any tree path query climbs O(log n) chain segments to the LCA.',
    presets: PRESETS.heavy_light_decomposition,
    labels: presetLabels.heavy_light_decomposition,
    build: buildHld,
    parse: parseHld,
    inputLabel: 'Parents | values | u v (e.g. -1 0 0 1 1 3 2 | 4 2 5 3 7 6 1 | 5 6)',
    render: renderHld
  },
  mo_algorithm_and_sqrt_decomp: {
    title: 'Mo’s algorithm: block-sorted offline distinct queries',
    summary: 'Sort offline queries by (l // B, serpentine r) and slide curL/curR with live freq[] updates to count distinct values.',
    presets: PRESETS.mo_algorithm_and_sqrt_decomp,
    labels: presetLabels.mo_algorithm_and_sqrt_decomp,
    build: buildMo,
    parse: parseMo,
    inputLabel: 'Array | l1 r1, l2 r2, ... (e.g. 1 2 1 3 2 4 2 3 1 | 0 4, 2 7, 1 5)',
    render: renderMo
  },
  dsu_disjoint_set_union: {
    title: 'Disjoint Set Union: union by size and path compression',
    summary: 'Attach the smaller root under the larger root on union, then flatten traversed parent pointers straight to the root on find.',
    presets: PRESETS.dsu_disjoint_set_union,
    labels: presetLabels.dsu_disjoint_set_union,
    build: buildDsuLesson,
    parse: parseDsuLesson,
    inputLabel: 'n: U a b, F x ops (e.g. 6: U 0 1, U 2 3, U 0 2, F 3)',
    render: renderDsuLesson
  },
  shortest_path_dijkstra: {
    title: 'Dijkstra’s shortest path with lazy min-heap',
    summary: 'Pop the closest unsettled vertex from the priority queue, relax outgoing edges, and skip stale entries where d > dist[u].',
    presets: PRESETS.shortest_path_dijkstra,
    labels: presetLabels.shortest_path_dijkstra,
    build: buildDijkstraLesson,
    parse: parseDijkstraLesson,
    inputLabel: 'n: u->v/w edges (e.g. 5: 0->1/7 0->2/2 2->1/3 1->3/2 3->4/1)',
    render: renderDijkstraLesson
  },
  minimum_spanning_tree: {
    title: 'Kruskal’s minimum spanning tree with DSU',
    summary: 'Scan edges in ascending weight order, accepting bridges between DSU components and rejecting edges that close a cycle.',
    presets: PRESETS.minimum_spanning_tree,
    labels: presetLabels.minimum_spanning_tree,
    build: buildKruskal,
    parse: parseKruskal,
    inputLabel: 'n: u-v/w edges (e.g. 5: 0-1/2 1-2/3 0-2/4 2-3/1 3-4/5)',
    render: renderKruskal
  },
  bridges_and_articulation_points: {
    title: 'Tarjan’s bridges and articulation points (tin/low)',
    summary: 'Track DFS entry time tin[u] and back-edge reach low[u] to flag bridges (low[v] > tin[u]) and articulation points (low[v] ≥ tin[u]).',
    presets: PRESETS.bridges_and_articulation_points,
    labels: presetLabels.bridges_and_articulation_points,
    build: buildTarjan,
    parse: parseTarjan,
    inputLabel: 'n: u-v undirected edges (e.g. 6: 0-1 1-2 2-0 1-3 3-4 4-5)',
    render: renderTarjan
  },
  kmp_prefix_function: {
    title: 'KMP prefix function pi[] and border fallback',
    summary: 'Extend matching prefix-suffix borders in O(n), jumping backward along j = pi[j − 1] whenever characters mismatch.',
    presets: PRESETS.kmp_prefix_function,
    labels: presetLabels.kmp_prefix_function,
    build: buildKmpLesson,
    parse: parseKmpLesson,
    inputLabel: 'Lowercase string 3–12 chars (e.g. ababaab)',
    render: renderKmpLesson
  },
  centroid_decomposition: {
    title: 'Centroid decomposition: O(log N) tree hierarchy',
    summary: 'Repeatedly remove a centroid whose subcomponents each have size ≤ ⌊N/2⌋ to build a balanced O(log N)-depth centroid tree.',
    presets: PRESETS.centroid_decomposition,
    labels: presetLabels.centroid_decomposition,
    build: buildCentroid,
    parse: parseCentroid,
    inputLabel: 'Parent array starting with -1 (e.g. -1 0 0 1 1 2 2)',
    render: renderCentroid
  },
  persistent_segment_tree: {
    title: 'Persistent segment tree: O(log N) path copying',
    summary: 'Allocate only the O(log N) nodes along each updated root-to-leaf path while sharing all unchanged subtrees across versions.',
    presets: PRESETS.persistent_segment_tree,
    labels: presetLabels.persistent_segment_tree,
    build: buildPersistentSeg,
    parse: parsePersistentSeg,
    inputLabel: '4 values | idx val, ... (e.g. 3 1 4 2 | 1 5, 3 7)',
    render: renderPersistentSeg
  },
  treap: {
    title: 'Treap: randomized BST + max-heap split and merge',
    summary: 'Maintain BST order on keys and max-heap order on priorities, inserting new keys cleanly with split(root, k) and merge(L, R).',
    presets: PRESETS.treap,
    labels: presetLabels.treap,
    build: buildTreap,
    parse: parseTreap,
    inputLabel: 'k:p pairs | insK:insP (e.g. 10:60 20:85 30:40 40:70 | 25:90)',
    render: renderTreap
  },
  digit_dp: {
    title: 'Digit DP: counting numbers by (pos, sum, tight)',
    summary: 'Scan decimal digits of N from left to right, tracking tight upper-bound status and accumulated digit sum in dp[pos][tight][sum].',
    presets: PRESETS.digit_dp,
    labels: presetLabels.digit_dp,
    build: buildDigitDp,
    parse: parseDigitDp,
    inputLabel: 'N S (N in 1..999, S in 0..12, e.g. 25 5)',
    render: renderDigitDp
  },
  matrix_exponentiation: {
    title: 'Matrix exponentiation: binary powering M^k in O(log k)',
    summary: 'Scan binary bits of k, multiplying res by M^(2^b) whenever bit b is 1 and squaring base each step to compute F(k).',
    presets: PRESETS.matrix_exponentiation,
    labels: presetLabels.matrix_exponentiation,
    build: buildMatrixExp,
    parse: parseMatrixExp,
    inputLabel: 'Exponent k in 1..40 (e.g. 13)',
    render: renderMatrixExp
  },
  dp_optimizations: {
    title: 'Convex Hull Trick: lower envelope of lines',
    summary: 'Insert decreasing-slope lines into a monotone deque, popping dominated middle lines via intersection tests before querying min y at x.',
    presets: PRESETS.dp_optimizations,
    labels: presetLabels.dp_optimizations,
    build: buildCht,
    parse: parseCht,
    inputLabel: 'm,c lines (decreasing m) | x (e.g. 3,0 1,3 0,2 -1,5 | 2)',
    render: renderCht
  },
  euler_paths: {
    title: 'Hierholzer’s algorithm: Eulerian path and circuit',
    summary: 'Consume edges greedily onto DFS stack st[], pop stuck vertices into circuit[] to splice side cycles, and reverse for the full walk.',
    presets: PRESETS.euler_paths,
    labels: presetLabels.euler_paths,
    build: buildEulerPath,
    parse: parseEulerPath,
    inputLabel: 'n: u-v edges (0 or 2 odd deg, e.g. 5: 0-1 1-2 2-0 2-3 3-4 4-2)',
    render: renderEulerPath
  },
  offline_dynamic_connectivity: {
    title: 'Offline dynamic connectivity: time segment tree + rollback DSU',
    summary: 'Store each edge lifetime [l, r] on O(log Q) time-tree nodes, merge on DFS entry, answer leaves, and undo exact merges on exit.',
    presets: PRESETS.offline_dynamic_connectivity,
    labels: presetLabels.offline_dynamic_connectivity,
    build: buildOfflineDynConn,
    parse: parseOfflineDynConn,
    inputLabel: 'n: u-v@l..r (t in 0..3, e.g. 4: 0-1@0..3 1-2@0..1 2-3@1..3)',
    render: renderOfflineDynConn
  },
  divisor_block_sums: {
    title: 'Harmonic floor blocks: ∑⌊n/i⌋ in O(√n)',
    summary: 'Group indices sharing the same quotient q = ⌊n/l⌋ into blocks [l, ⌊n/q⌋], summing (r − l + 1)·q per jump.',
    presets: PRESETS.divisor_block_sums,
    labels: presetLabels.divisor_block_sums,
    build: buildDivisorBlocks,
    parse: parseDivisorBlocks,
    inputLabel: 'Integer n in 4..60 (e.g. 20)',
    render: renderDivisorBlocks
  },
  sprague_grundy: {
    title: 'Sprague-Grundy: mex transitions and multi-pile XOR',
    summary: 'Compute g[x] = mex of reachable states for a subtraction game, then XOR the Grundy numbers of all piles to determine the winner.',
    presets: PRESETS.sprague_grundy,
    labels: presetLabels.sprague_grundy,
    build: buildSpragueGrundy,
    parse: parseSpragueGrundy,
    inputLabel: 'moves | piles (e.g. 1 3 4 | 5 7 9)',
    render: renderSpragueGrundy
  },
  set_and_tree_hashing: {
    title: 'Rooted tree hashing: canonical bottom-up isomorphism',
    summary: 'Sort each node’s child hashes and fold with splitmix64 bottom-up so isomorphic rooted trees produce identical root digests.',
    presets: PRESETS.set_and_tree_hashing,
    labels: presetLabels.set_and_tree_hashing,
    build: buildTreeHash,
    parse: parseTreeHash,
    inputLabel: 'parentA | parentB (e.g. -1 0 0 1 1 2 | -1 0 0 1 2 2)',
    render: renderTreeHash
  },
  binary_search_templates: {
    title: 'Binary search on predicate: F F F T T T boundary',
    summary: 'Shrink the half-open invariant [lo, hi) by probing mid against a monotone predicate P(x) until landing on the first True index.',
    presets: PRESETS.binary_search_templates,
    labels: presetLabels.binary_search_templates,
    build: buildBinarySearchTemplate,
    parse: parseBinarySearchTemplate,
    inputLabel: 'sorted array | target (e.g. 2 4 7 9 12 15 | 10)',
    render: renderBinarySearchTemplate
  },
  sliding_window_templates: {
    title: 'Variable sliding window: longest subarray with sum ≤ K',
    summary: 'Expand r to include the next element, shrink l while sum exceeds budget K, and record the longest valid window in O(n).',
    presets: PRESETS.sliding_window_templates,
    labels: presetLabels.sliding_window_templates,
    build: buildSlidingWindowTemplate,
    parse: parseSlidingWindowTemplate,
    inputLabel: 'positive array | budget K (e.g. 2 1 5 1 3 2 1 | 7)',
    render: renderSlidingWindowTemplate
  },
  sorting_and_custom_keys: {
    title: 'Coordinate compression: sparse keys to dense 0-based ranks',
    summary: 'Copy, sort, and deduplicate large coordinates, then binary-search each value into dense ranks [0..U−1] while preserving order.',
    presets: PRESETS.sorting_and_custom_keys,
    labels: presetLabels.sorting_and_custom_keys,
    build: buildCoordCompress,
    parse: parseCoordCompress,
    inputLabel: '3–7 integers (e.g. 1000 42 1000 99999 42)',
    render: renderCoordCompress
  },
  greedy_templates: {
    title: 'Interval scheduling: greedy earliest finish time first',
    summary: 'Sort intervals by right endpoint r, greedily accept each non-overlapping interval starting at or after lastEnd, and reject conflicts.',
    presets: PRESETS.greedy_templates,
    labels: presetLabels.greedy_templates,
    build: buildGreedyTemplates,
    parse: parseGreedyTemplates,
    inputLabel: 'intervals l-r (e.g. 1-4 2-3 3-6 5-7 6-9)',
    render: renderGreedyTemplates
  },
  ordered_set_python: {
    title: 'Order-statistic set: order_of_key and find_by_order',
    summary: 'Maintain a sorted set supporting O(log n) insert, erase, order_of_key(x) count strictly less than x, and find_by_order(k) rank lookup.',
    presets: PRESETS.ordered_set_python,
    labels: presetLabels.ordered_set_python,
    build: buildOrderedSet,
    parse: parseOrderedSet,
    inputLabel: 'ops I x, E x, O x, F k (e.g. I 30, I 10, O 25, F 1)',
    render: renderOrderedSet
  },
  '01_knapsack_and_subsets': {
    title: '0/1 Knapsack: 1D backward DP sweep',
    summary: 'Update dp[w] from capacity W down to wt[i] so dp[w − wt] always reflects the previous item row and prevents reusing an item.',
    presets: PRESETS['01_knapsack_and_subsets'],
    labels: presetLabels['01_knapsack_and_subsets'],
    build: buildKnapsackLesson,
    parse: parseKnapsackLesson,
    inputLabel: 'W | wt:val pairs (e.g. 7 | 3:4 4:5 2:3 5:7)',
    render: renderKnapsackLesson
  },
  grid_and_paths_dp: {
    title: 'Grid paths DP: counting Right/Down routes around walls',
    summary: 'Fill an R×C table row-by-row using dp[r][c] = dp[r−1][c] + dp[r][c−1] while forcing every blocked obstacle cell to zero.',
    presets: PRESETS.grid_and_paths_dp,
    labels: presetLabels.grid_and_paths_dp,
    build: buildGridPathsLesson,
    parse: parseGridPathsLesson,
    inputLabel: 'rows of . and # separated by / (e.g. .... / .#.. / ..#. / ....)',
    render: renderGridPathsLesson
  },
  tree_dp: {
    title: 'Tree DP: max weight independent set dp[u][0/1]',
    summary: 'Traverse a weighted rooted tree in post-order to compute (skip, take) subtree states and reconstruct the optimal independent set.',
    presets: PRESETS.tree_dp,
    labels: presetLabels.tree_dp,
    build: buildTreeDp,
    parse: parseTreeDp,
    inputLabel: 'parent[] | weights[] (e.g. -1 0 0 1 1 2 | 5 10 4 3 4 6)',
    render: renderTreeDp
  },
  graph_traversal_bfs_dfs: {
    title: 'BFS shortest-hop layers: FIFO queue and parent tree',
    summary: 'Expand an unweighted graph wave-by-wave from a FIFO queue to assign exact shortest-hop distances and build the BFS parent tree.',
    presets: PRESETS.graph_traversal_bfs_dfs,
    labels: presetLabels.graph_traversal_bfs_dfs,
    build: buildBfsLesson,
    parse: parseBfsLesson,
    inputLabel: 'n: u-v edges (e.g. 6: 0-1 0-2 1-3 2-4 3-5 4-5)',
    render: renderBfsLesson
  },
  shortest_path_bellman_floyd: {
    title: 'Bellman-Ford: signed edge relaxations & negative cycle check',
    summary: 'Relax every directed edge across V−1 passes to compute shortest paths with negative weights, then check pass V for a negative cycle.',
    presets: PRESETS.shortest_path_bellman_floyd,
    labels: presetLabels.shortest_path_bellman_floyd,
    build: buildBellmanFord,
    parse: parseBellmanFord,
    inputLabel: 'n: u->v:w edges (e.g. 4: 0->1:5 0->2:4 2->1:-3 1->3:2)',
    render: renderBellmanFord
  },
  tree_basics_and_euler_tour: {
    title: 'DFS Euler tour: tin / tout subtree flattening',
    summary: 'Record DFS entry time tin[u] and exit time tout[u] into tour[] so every subtree becomes one contiguous array range.',
    presets: PRESETS.tree_basics_and_euler_tour,
    labels: presetLabels.tree_basics_and_euler_tour,
    build: buildEulerTourLesson,
    parse: parseEulerTourLesson,
    inputLabel: 'parent[] | query node (e.g. -1 0 0 1 1 2 2 | 1)',
    render: renderEulerTourLesson
  },
  gcd_extended_euclidean: {
    title: 'Extended Euclidean algorithm: ax + by = gcd(a, b)',
    summary: 'Run forward division steps down to (gcd, 0), then back-substitute Bezout coefficients (x, y) upward verifying a·x + b·y = gcd.',
    presets: PRESETS.gcd_extended_euclidean,
    labels: presetLabels.gcd_extended_euclidean,
    build: buildExtGcd,
    parse: parseExtGcd,
    inputLabel: 'two integers a b in 1..250 (e.g. 30 18)',
    render: renderExtGcd
  },
  primes_and_sieve: {
    title: 'Sieve of Eratosthenes: crossing multiples from p²',
    summary: 'Select each unmarked prime p up to √N and strike out multiples starting at p² since smaller multiples already have smaller prime factors.',
    presets: PRESETS.primes_and_sieve,
    labels: presetLabels.primes_and_sieve,
    build: buildSieveLesson,
    parse: parseSieveLesson,
    inputLabel: 'limit N in 10..36 (e.g. 25)',
    render: renderSieveLesson
  },
  modular_arithmetic_and_combinatorics: {
    title: 'Binary exponentiation: fast a^b mod m in O(log b)',
    summary: 'Scan exponent bits from LSB to MSB, multiplying res by base on each 1-bit and squaring base modulo m at every step.',
    presets: PRESETS.modular_arithmetic_and_combinatorics,
    labels: presetLabels.modular_arithmetic_and_combinatorics,
    build: buildBinPow,
    parse: parseBinPow,
    inputLabel: 'a b m (e.g. 3 13 100 or 7^11 mod 13)',
    render: renderBinPow
  },
  bitwise_operations: {
    title: 'Submask enumeration: sub = (sub − 1) & mask',
    summary: 'Subtract 1 and mask with & mask to visit all 2^popcount submasks strictly inside mask without ever touching a zero bit.',
    presets: PRESETS.bitwise_operations,
    labels: presetLabels.bitwise_operations,
    build: buildBitwiseSubmasks,
    parse: parseBitwiseSubmasks,
    inputLabel: 'mask in 1..63 or binary (e.g. 21 or 0b10101)',
    render: renderBitwiseSubmasks
  },
  chinese_remainder_and_lucas: {
    title: 'Chinese Remainder Theorem: lifting congruences mod lcm',
    summary: 'Step along candidates r1 + k·m1 checking mod m2 to lift two congruences onto lcm(m1, m2) or prove gcd incompatibility.',
    presets: PRESETS.chinese_remainder_and_lucas,
    labels: presetLabels.chinese_remainder_and_lucas,
    build: buildCrt,
    parse: parseCrt,
    inputLabel: 'r1 m1 | r2 m2 with lcm ≤ 36 (e.g. 2 3 | 3 5)',
    render: renderCrt
  },
  floating_point_and_randomness: {
    title: 'Freivalds randomized matrix check: A(Br) ?= Cr in O(N²)',
    summary: 'Pick a random binary vector r and compare A(Br) against Cr to detect corrupted entries of C in O(N²) time with error ≤ 1/2 per trial.',
    presets: PRESETS.floating_point_and_randomness,
    labels: presetLabels.floating_point_and_randomness,
    build: buildFreivalds,
    parse: parseFreivalds,
    inputLabel: 'r0 r1 r2 [| row col delta] (e.g. 1 1 0 | 1 1 -1)',
    render: renderFreivalds
  },
  polynomial_rolling_hash: {
    title: 'Polynomial rolling hash: O(1) substring comparison',
    summary: 'Precompute prefix hashes H[0..n] and powers P[i], then compare any two equal-length substrings in O(1) via (H[r+1] − H[l]·P[len]) mod M.',
    presets: PRESETS.polynomial_rolling_hash,
    labels: presetLabels.polynomial_rolling_hash,
    build: buildRollingHash,
    parse: parseRollingHash,
    inputLabel: 'text | l1 r1 | l2 r2 (e.g. abracadabra | 0 3 | 7 10)',
    render: renderRollingHash
  },
  constructive_algorithms: {
    title: 'Constructive permutation: parity zigzag with |Δ| ≥ 2',
    summary: 'Place all even numbers then all odd numbers so every adjacent pair differs by at least 2, and prove why n = 2 and n = 3 have no solution.',
    presets: PRESETS.constructive_algorithms,
    labels: presetLabels.constructive_algorithms,
    build: buildConstructive,
    parse: parseConstructive,
    inputLabel: 'integer n in 1..10 (e.g. 6 or 3)',
    render: renderConstructive
  },
  game_theory_nim: {
    title: 'Nim game: binary bit-plane XOR & winning move',
    summary: 'Inspect binary bit-column parities to compute nimSum = XOR(piles), then reduce a pile with the MSB set to pile ⊕ nimSum for XOR = 0.',
    presets: PRESETS.game_theory_nim,
    labels: presetLabels.game_theory_nim,
    build: buildNimLesson,
    parse: parseNimLesson,
    inputLabel: '2–5 pile sizes in 1..15 (e.g. 3 4 5)',
    render: renderNimLesson
  }
}

export const LESSON_ALIASES = {
  ordered_set_pbds: 'ordered_set_python'
}

export const lessonVisualizerIds = Object.keys(LESSON_VISUALIZERS)

// ---- dynamic API ----
export const ERROR_FRAME = { explain: 'That preset needs different input; showing the last valid step.', vars: {} }

// Parse a learner-typed preset, falling back to the stored preset when it is unusable.
export function parsePreset(hit, text, presetIndex = 0) {
  const preset = hit?.presets[presetIndex ?? 0]
  if (!hit?.parse) return preset
  try {
    const parsed = hit.parse(String(text ?? ''))
    return parsed ?? preset
  } catch {
    return preset
  }
}

export function buildFrames(visualizer, presetIndex = 0, value = '') {
  try {
    const frames = visualizer.build(parsePreset(visualizer, value, presetIndex), presetIndex)
    return { frames: Array.isArray(frames.frames) ? frames.frames : [], summary: frames.summary ?? '', index: 0 }
  } catch {
    return { frames: [{ ...ERROR_FRAME }], summary: '', index: 0 }
  }
}

export function stepBounds(index, total) {
  return { index: Math.min(Math.max(0, index), total - 1), atStart: index <= 0, atEnd: index >= total - 1 }
}

export function getFrame(frames, index) {
  return frames[stepBounds(index, frames.length).index]
}

const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function button(text, className, description) {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = className.startsWith('viz-') ? className : 'viz-btn ' + className
  element.textContent = text
  if (description) element.setAttribute('aria-label', description)
  return element
}

// Mount one visualizer into a container. Returns the controller used by tests and app.js.
export function mountVisualizer(container, hit, options = {}) {
  const picture = document.createElement('div')
  picture.className = 'viz-picture'
  const stage = document.createElement('div')
  stage.className = 'viz-stage'
  const frameSVG = svg('svg', { class: 'viz-svg', role: 'img', 'aria-label': hit.title })
  stage.append(frameSVG)
  const extraStage = document.createElement('div')
  extraStage.className = 'viz-stage viz-stage-extra'
  const extraSVG = svg('svg', { class: 'viz-svg', role: 'img', 'aria-label': hit.title + ' (slot view)' })
  extraStage.append(extraSVG)
  picture.append(stage, extraStage)

  const readout = document.createElement('dl')
  readout.className = 'viz-vars'
  readout.setAttribute('aria-live', 'polite')
  const explain = document.createElement('p')
  explain.className = 'viz-explain'
  explain.setAttribute('aria-live', 'polite')
  const progress = document.createElement('span')
  progress.className = 'viz-count'
  const notice = document.createElement('p')
  notice.className = 'viz-notice'
  notice.setAttribute('role', 'status')
  notice.hidden = true

  const controls = document.createElement('div')
  controls.className = 'viz-controls'
  controls.setAttribute('role', 'group')
  controls.setAttribute('aria-label', 'Playback controls')
  const first = button('Start over', 'viz-first', 'Back to the first step')
  const back = button('Back', 'viz-back', 'Step back')
  const play = button('Play', 'viz-play')
  const next = button('Next', 'viz-next', 'Step forward')
  play.setAttribute('aria-pressed', 'false')
  controls.append(first, back, play, next)
  controls.append(progress)

  const timing = document.createElement('div')
  timing.className = 'viz-timing'
  timing.append(controls)

  const speed = document.createElement('select')
  speed.className = 'viz-speed'
  speed.setAttribute('aria-label', 'Speed')
  for (const preset of SPEEDS) {
    const option = document.createElement('option')
    option.value = preset.id
    option.textContent = preset.label
    speed.append(option)
  }
  speed.value = '1'

  const presetSelect = document.createElement('select')
  presetSelect.className = 'viz-preset'
  presetSelect.setAttribute('aria-label', 'Input preset')
  hit.presets.forEach((preset, index) => {
    const option = document.createElement('option')
    option.value = String(index)
    option.textContent = hit.labels(preset, index)
    presetSelect.append(option)
  })
  const hasTypedInput = Boolean(hit.parse && hit.inputLabel)
  if (hasTypedInput) {
    const custom = document.createElement('option')
    custom.value = '-1'
    custom.textContent = 'from the lesson input'
    presetSelect.append(custom)
  }

  const inputs = document.createElement('div')
  inputs.className = 'viz-inputs'
  inputs.append(presetSelect, speed)

  const panel = document.createElement('div')
  panel.className = 'viz-panel'
  panel.append(explain, notice, readout, timing)

  container.append(picture, ...(options.panelSiblings ?? []), panel)

  let typed
  if (hit.parse && hit.inputLabel) {
    const field = document.createElement('div')
    field.className = 'viz-field'
    const label = document.createElement('label')
    label.textContent = hit.inputLabel
    field.append(label)
    typed = document.createElement('input')
    typed.type = 'text'
    typed.className = 'viz-typed'
    typed.setAttribute('aria-label', hit.inputLabel)
    typed.setAttribute('autocomplete', 'off')
    typed.spellcheck = false
    label.htmlFor = typed.id = 'viz-typed-' + Math.random().toString(36).slice(2, 8)
    const apply = button('Update', 'viz-apply', 'Rebuild from the typed input')
    // Returns true when the text parses to something usable; an unusable value still
    // renders the stored preset, but the learner sees why instead of a silent fallback.
    const usableTyped = () => {
      try {
        const parsed = hit.parse(typed.value)
        return parsed !== null && parsed !== undefined
      } catch {
        return false
      }
    }
    const showNotice = (text) => {
      notice.textContent = text ?? ''
      notice.hidden = !text
    }
    const applyTyped = () => {
      if (!typed.value.trim()) { showNotice(); return }
      const usable = usableTyped()
      showNotice(usable ? '' : 'That input does not work here, so the example input is shown.')
      presetSelect.value = '-1'
      restart(0, typed.value)
    }
    apply.onclick = applyTyped
    typed.onkeydown = event => {
      if (event.key !== 'Enter') return
      event.preventDefault()
      applyTyped()
    }
    field.append(typed, apply)
    panel.append(field)
  }
  container.append(inputs)

  const state = { presets: 0, index: 0, timer: 0, playing: false, value: options.value ?? '' }
  let result = { frames: [{ ...ERROR_FRAME }], summary: '' }

  function updateExplanation(frame) {
    explain.textContent = frame.explain
  }

  function draw() {
    for (const target of [frameSVG, extraSVG]) target.replaceChildren()
    const frame = result.frames[state.index] ?? result.frames.at(-1)
    const one = hit.render(frameSVG, frame, { width: 400, hit })
    frameSVG.setAttribute('viewBox', '0 0 ' + one.width + ' ' + one.height)
    frameSVG.setAttribute('width', String(one.width))
    frameSVG.style.aspectRatio = one.width + ' / ' + one.height
    frameSVG.style.maxWidth = one.width * 1.7 + 'px'
    const two = hit.extraRender && !options.primaryOnly ? hit.extraRender(extraSVG, frame, { width: 400, hit }) : undefined
    if (extraStage.isConnected) extraStage.hidden = !two
    if (two) {
      extraSVG.setAttribute('viewBox', '0 0 ' + two.width + ' ' + two.height)
      extraSVG.setAttribute('width', String(two.width))
      extraSVG.style.aspectRatio = two.width + ' / ' + two.height
      extraSVG.style.maxWidth = two.width * 1.7 + 'px'
    }
    updateExplanation(frame)
    readout.replaceChildren(...formatVars(frame.vars).flatMap(pair => {
      const [key, ...rest] = pair.split('=')
      const dt = document.createElement('dt')
      dt.textContent = key
      const dd = document.createElement('dd')
      dd.textContent = rest.join('=')
      return [dt, dd]
    }))
    progress.textContent = (state.index + 1) + ' / ' + result.frames.length + (result.summary ? ' · ' + result.summary : '')
    const bounds = stepBounds(state.index, result.frames.length)
    back.disabled = first.disabled = bounds.atStart
    next.disabled = bounds.atEnd
    if (bounds.atEnd && state.playing) stopTimer()
  }

  function restart(presetIndex = 0, value = '') {
    state.value = String(value ?? '')
    result = buildFrames(hit, presetIndex, state.value)
    state.index = 0
    stopTimer()
    draw()
  }

  function go(index) {
    stopTimer()
    state.index = stepBounds(index, result.frames.length).index
    draw()
  }

  function stopTimer() {
    state.playing = false
    clearTimeout(state.timer)
    play.setAttribute('aria-pressed', 'false')
    play.textContent = 'Play'
  }

  function tick() {
    if (!state.playing) return
    const bounds = stepBounds(state.index + 1, result.frames.length)
    state.index = bounds.index
    draw()
    if (bounds.atEnd) return stopTimer()
    state.timer = setTimeout(tick, reducedMotion() ? speedOf(speed.value) * 2 : speedOf(speed.value))
  }

  function togglePlay() {
    if (state.playing) return stopTimer()
    if (stepBounds(state.index, result.frames.length).atEnd) state.index = 0
    state.playing = true
    play.setAttribute('aria-pressed', 'true')
    play.textContent = 'Pause'
    tick()
  }

  first.onclick = () => go(0)
  back.onclick = () => go(state.index - 1)
  next.onclick = () => go(state.index + 1)
  play.onclick = togglePlay
  speed.onchange = () => { if (state.playing) { clearTimeout(state.timer); tick() } }
  // A stored preset wins over whatever text is still in the box.
  presetSelect.onchange = () => {
    if (typed) { notice.textContent = ''; notice.hidden = true }
    if (presetSelect.value === '-1') {
      if (typed && typed.value.trim()) restart(0, typed.value)
      else restart(0, '')
      return
    }
    state.presets = Math.max(0, Number(presetSelect.value))
    restart(state.presets, '')
  }

  stage.insertAdjacentText('beforeend', '')
  for (const [key, target] of [['ArrowRight', next], ['ArrowLeft', back], ['Home', first], ['End', () => go(result.frames.length - 1)], [' ', play]]) {
    stage.addEventListener('keydown', event => {
      // Controls inside the stage keep their own keys (Tab, Enter, select arrows); only the stage itself plays.
      if (event.target !== stage) return
      if (event.key !== key) return
      event.preventDefault()
      if (typeof target === 'function') target()
      else target.click()
    })
  }
  stage.tabIndex = 0
  stage.setAttribute('role', 'region')
  stage.setAttribute('aria-label', hit.title + ' (arrow keys step, space plays)')

  restart(0)
  return {
    state,
    go,
    play: togglePlay,
    restart,
    destroy: stopTimer,
    get index() { return state.index },
    get total() { return result.frames.length },
    frame: () => result.frames[state.index]
  }
}

export function lessonStem(id) {
  const raw = String(id ?? '').trim()
  if (!raw) return ''
  const base = raw.split(/[\\/]/).pop() ?? ''
  return base.replace(/\.md$/i, '').toLowerCase()
}

// Chapter ids are folder names ("03_Two_Pointers…"), and lesson ids may be stems or ".md" filenames.
export function createVisualizer(moduleId, extraId) {
  const key = String(moduleId ?? '')
  const rawStem = lessonStem(key)
  const stem = LESSON_ALIASES[rawStem] ?? rawStem
  const chapterKey = /^(?:\d{2}|\d{2}_[A-Z][^/\\]*)$/.test(key) && !/\.md$/i.test(key) ? key.slice(0, 2) : undefined
  const hit = VISUALIZERS[key] ?? LESSON_VISUALIZERS[stem] ?? (chapterKey ? VISUALIZERS[chapterKey] : undefined)
  if (!hit) return undefined
  if (!extraId) return hit
  return { ...hit, ...hit.extra?.[extraId], title: hit.extra?.[extraId]?.title ?? hit.title }
}

// HTML tag descriptors so app.js can mount both the primary and extra view.
export { ERROR_FRAME as ERROR_FRAME_EXPORT }