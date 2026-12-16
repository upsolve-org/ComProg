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
    for (const [name, index] of [['lo', live.lo], ['mid', live.mid], ['hi', live.hi]]) {
      if (index !== undefined) label(g, index * stride + (stride - gap) / 2, top + height + 36, name, 'is-bright')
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
  mo_algorithm_and_sqrt_decomp: (preset, index) => ['n=9 (B=3) · 4 distinct queries', 'n=8 (B=2) · 4 distinct queries', 'clustered repeats · 4 queries'][index] ?? preset.queries.length + ' distinct queries'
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
  return { width: BINARY_TEXT.length * stride, height: 112 }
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
  const stride = Math.min(48, Math.floor(430 / (capacity + 1)))
  for (let w = 0; w <= capacity; w++) {
    let cls = ''
    if (frame.at === w) cls += ' is-active'
    if (frame.from === w) cls += ' is-bright'
    cell(g, w * stride, 34, stride - 6, 32, frame.reachable?.[w] ?? (frame.reachable ? '·' : ''), cls)
    label(g, w * stride + (stride - 6) / 2, 24, w, 'is-muted')
  }
  label(g, -14, 20, 'i', 'is-muted is-left')
  label(g, -14, 52, 'dp', 'is-muted is-left')
  weights.forEach((weight, index) => label(g, 20 + index * 90, 86, 'item ' + (index + 1) + ': w' + weight + ' v' + values[index], 'is-muted is-left'))
  const items = 20 + (weights.length - 1) * 90 + 66
  return { width: Math.max((capacity + 1) * stride + 6, items), height: 96 }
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
    g.append(svg('line', { x1: GRAPH.nodes[a][0], y1: GRAPH.nodes[a][1], x2: GRAPH.nodes[b][0], y2: GRAPH.nodes[b][1], class: 'viz-edge' + (active ? ' is-active' : ''), 'stroke-width': active ? 3 : 1.5 }))
    label(g, (GRAPH.nodes[a][0] + GRAPH.nodes[b][0]) / 2, (GRAPH.nodes[a][1] + GRAPH.nodes[b][1]) / 2 - 3, weight, 'is-muted')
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
    g.append(svg('rect', { x: x1, y: barY, width: w, height: 10, class: 'viz-bar is-good', rx: 2 }))
    g.append(svg('rect', { x: x2, y: barY + 14, width: w, height: 10, class: 'viz-bar is-good', opacity: '0.78', rx: 2 }))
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

function drawJumpArc(g, x1, y1, x2, y2, bulge, { stroke = '#46c94c', width = 1.8, dash = '', opacity = null, arrow = true, text = '', textCls = 'is-good', trimStart = 0, trimEnd = 0 } = {}) {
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
    const lx = 0.25 * sx + 0.5 * cx + 0.25 * ex
    const ly = 0.25 * sy + 0.5 * cy + 0.25 * ey - 4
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
    const bulge = (goRight ? 1 : -1) * Math.min(34, 14 + span * 6)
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
  const treeW = Math.max(170, (leaves - 1) * xGap + 64)
  const pos = Array.from({ length: n }, (_, i) => [32 + slot[i] * xGap, 26 + depth[i] * yGap])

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
    const bulge = side * (22 + arc.k * 10)
    const stroke = isAct ? (arc.who === 'u' ? '#46c94c' : '#f26b61') : '#52525b'
    drawJumpArc(g, x1, y1, x2, y2, bulge, {
      stroke,
      width: isAct ? 2.2 : 1.2,
      dash: isAct ? '' : '3 2',
      opacity: isAct ? 1 : 0.45,
      trimStart: radius + 1,
      trimEnd: radius + 2,
      text: isAct ? '2^' + arc.k : '',
      textCls: arc.who === 'u' ? 'is-bright' : 'is-bad'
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
  const width = Math.max(390, 76 + Math.max(1, cols.length - 1) * colGap)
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
    const shift = hasOpposite ? 12 : (Math.abs(dy) < 10 ? -9 : 9)
    const lx = (pos[u][0] + pos[v][0]) / 2 + nx * shift
    const ly = (pos[u][1] + pos[v][1]) / 2 + ny * shift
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
    ? 'max flow = ' + frame.totalFlow + '  ·  saturated min-cut edges highlighted in red'
    : frame.phase === 'dfs'
      ? 'blocking flow push +' + frame.pushed + '  ·  total flow = ' + frame.totalFlow
      : 'total flow = ' + (frame.totalFlow ?? 0) + (frame.phaseNum ? '  ·  BFS level phase #' + frame.phaseNum : '')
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
  const totalW = Math.max(340, padX * 2 + n * stride)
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
    ? 'matched pair: indices (' + frame.l + ', ' + frame.r + ') → ' + values[frame.l] + ' + ' + values[frame.r] + ' = ' + target
    : frame.phase === 'none'
      ? 'L met R: all pairs ruled out, no pair sums to ' + target
      : frame.decision === 'inc_l'
        ? 'sum too small (' + frame.sum + ' < ' + target + ') → eliminate a[' + frame.l + '] and advance L'
        : frame.decision === 'dec_r'
          ? 'sum too large (' + frame.sum + ' > ' + target + ') → eliminate a[' + frame.r + '] and decrement R'
          : 'sorted array · each comparison eliminates one endpoint in O(1)'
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
    ? 'path sum = ' + frame.totalSum + '  ·  ' + frame.segments.length + ' heavy-chain segment(s)  ·  LCA = ' + frame.lca
    : 'heavy edges: solid green  ·  light edges: dashed  ·  running sum = ' + (frame.totalSum ?? 0)
  const totalW = Math.max(treeW, labelW + n * stride + 14)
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
  }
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
  const custom = document.createElement('option')
  custom.value = '-1'
  custom.textContent = 'from the lesson input'
  presetSelect.append(custom)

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
    state.timer = setTimeout(tick, reducedMotion() ? speedOf(speed.value) / 2 : speedOf(speed.value))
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
  const stem = lessonStem(key)
  const hit = VISUALIZERS[key] ?? LESSON_VISUALIZERS[stem] ?? VISUALIZERS[key.match(/^\d{2}/)?.[0]]
  if (!hit) return undefined
  if (!extraId) return hit
  return { ...hit, ...hit.extra?.[extraId], title: hit.extra?.[extraId]?.title ?? hit.title }
}

// HTML tag descriptors so app.js can mount both the primary and extra view.
export { ERROR_FRAME as ERROR_FRAME_EXPORT }