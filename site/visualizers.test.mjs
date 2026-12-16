import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import {
  ERROR_FRAME, LESSON_ALIASES, LESSON_VISUALIZERS, SPEEDS, VISUALIZERS, buildFrames, clampPreset, createVisualizer, cross2D,
  formatVars, getFrame, lessonVisualizerIds, mountVisualizer,
  earliestFinish, parsePreset, piecesDone, speedOf, splitNumbers, stepBounds, viewFrame, drawArray
} from './visualizers.mjs'

const MODULES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']

test('every core module has a visualizer with presets, a title and a one-line summary', () => {
  for (const id of MODULES) {
    const hit = VISUALIZERS[id]
    assert.ok(hit, 'missing visualizer for module ' + id)
    assert.ok(hit.title.length > 8, 'title too short for ' + id)
    assert.ok(hit.summary.endsWith('.'), 'summary must be one sentence for ' + id)
    assert.ok(hit.presets.length >= 1, 'no presets for ' + id)
    assert.equal(typeof hit.build, 'function')
    assert.equal(typeof hit.render, 'function')
  }
})

test('every preset builds frames with an explanation and a live variable readout', () => {
  for (const id of MODULES) {
    const hit = VISUALIZERS[id]
    hit.presets.forEach((preset, index) => {
      const result = hit.build(preset, index)
      assert.ok(result.frames.length > 1, id + ' preset ' + index + ' produced too few frames')
      for (const frame of result.frames) {
        assert.equal(typeof frame.explain, 'string')
        assert.ok(frame.explain.length > 8, id + ' frame explanation too short: ' + frame.explain)
        assert.ok(!frame.explain.endsWith('undefined'), 'unfilled value in ' + id + ': ' + frame.explain)
        assert.equal(typeof frame.vars, 'object')
      }
    })
  }
})

test('speed presets are exactly 0.5x, 1x and 2x and order playback intervals', () => {
  assert.deepEqual(SPEEDS.map(speed => speed.label), ['0.5×', '1×', '2×'])
  assert.ok(speedOf('0.5') > speedOf('1'))
  assert.ok(speedOf('1') > speedOf('2'))
  assert.equal(speedOf('unknown'), speedOf('1'))
})

test('step bounds clamp at both ends so the controls can disable themselves', () => {
  assert.deepEqual(stepBounds(0, 5), { index: 0, atStart: true, atEnd: false })
  assert.deepEqual(stepBounds(5, 5), { index: 4, atStart: false, atEnd: true })
  assert.deepEqual(stepBounds(-3, 5), { index: 0, atStart: true, atEnd: false })
})

test('buildFrames never throws and presets clamp into range', () => {
  assert.equal(clampPreset([1, 2, 3], 9), 2)
  assert.equal(clampPreset([1, 2, 3], -4), 0)
  for (const id of MODULES) {
    assert.equal(buildFrames(VISUALIZERS[id], 99).index, 0)
  }
  const broken = { ...VISUALIZERS['01'], build: () => { throw new Error('boom') } }
  assert.deepEqual(buildFrames(broken, 0).frames, [{ ...ERROR_FRAME }])
  assert.equal(buildFrames(broken, 0).frames[0].explain, ERROR_FRAME.explain)
})

test('readouts stringify variables', () => {
  assert.deepEqual(formatVars({ L: 1, window: [2, 3], skip: undefined }), ['L=1', 'window=[2, 3]'])
  assert.deepEqual(splitNumbers(' 3, 1 4 '), [3, 1, 4])
})

test('binary search halves the window and reports the boundary', () => {
  const result = VISUALIZERS['02'].build({ kind: 'first' })
  assert.equal(result.frames.length <= 14, true)
  assert.equal(result.summary, 'answer: index 5')
  assert.equal(VISUALIZERS['02'].build({ kind: 'none' }).summary, 'answer: none')
  const first = result.frames[0]
  assert.equal(first.live.lo, 0)
  assert.equal(first.live.hi, first.view.values.length - 1)
})

test('sliding window never exceeds its budget on the live window', () => {
  for (const preset of VISUALIZERS['03'].presets) {
    const result = VISUALIZERS['03'].build(preset)
    for (const frame of result.frames) {
      assert.ok(frame.vars.sum <= preset.budget || frame.explain.startsWith('Expand') || frame.explain.startsWith('Sum'), 'budget broken in ' + preset.budget)
      assert.ok(frame.vars.L <= frame.vars.R)
    }
    const last = result.frames.at(-1)
    assert.match(last.vars.best >= 1 ? 'ok' : 'no', /ok/)
  }
})

test('greedy only accepts events that start after the last accepted finish', () => {
  const result = VISUALIZERS['04'].build(VISUALIZERS['04'].presets[0])
  const accepted = new Set()
  const lookup = new Map(result.frames[0].view.events.map(event => [event.name, event]))
  let last = -1
  for (const frame of result.frames.slice(1)) {
    const added = [...frame.accepted].find(name => !accepted.has(name))
    if (!added) continue
    const event = lookup.get(added)
    assert.ok(event.s >= last, added + ' starts before ' + last)
    last = event.e
    added && accepted.add(added)
  }
  assert.ok(!result.frames.at(-1).rejected.some(name => accepted.has(name)))
})

test('union-find keeps every set small-rooted and finishes with real components', () => {
  const result = VISUALIZERS['05'].build(VISUALIZERS['05'].presets[1])
  const last = result.frames.at(-1)
  const roots = new Set()
  for (let node = 1; node < last.view.nodes.length + 1; node++) {
    let x = node
    while (last.parent[x] !== x) x = last.parent[x]
    roots.add(x)
  }
  assert.equal(roots.size, 3)
  assert.equal(result.summary, '3 component(s)')
})

test('knapsack matches a brute-force optimum', () => {
  for (const preset of VISUALIZERS['06'].presets) {
    const result = VISUALIZERS['06'].build(preset)
    let best = 0
    for (let mask = 0; mask < 1 << preset.weights.length; mask++) {
      let weight = 0
      let value = 0
      preset.weights.forEach((w, i) => { if (mask & (1 << i)) { weight += w; value += preset.values[i] } })
      if (weight <= preset.capacity) best = Math.max(best, value)
    }
    assert.equal(result.summary, 'best value ' + best)
  }
})

test('grid DP counts right/down paths around walls', () => {
  const result = VISUALIZERS['06'].extra.grid.build(VISUALIZERS['06'].extra.grid.presets[0])
  assert.equal(result.summary, '4 paths')
  const open = VISUALIZERS['06'].extra.grid.build(VISUALIZERS['06'].extra.grid.presets[1])
  assert.equal(open.summary, '20 paths')
})

test('grid DP agrees with a brute-force count on random walls', () => {
  let state = 7
  const next = () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648
  const brute = grid => {
    const reach = [[1]]
    for (let r = 0; r < grid.length; r++) {
      reach[r] ??= []
      for (let c = 0; c < grid[0].length; c++) {
        if (grid[r][c]) { reach[r][c] = 0; continue }
        if (r === 0 && c === 0) continue
        reach[r][c] = (r ? reach[r - 1][c] : 0) + (c ? reach[r][c - 1] : 0)
      }
    }
    return reach[grid.length - 1][grid[0].length - 1]
  }
  for (let round = 0; round < 40; round++) {
    const grid = Array.from({ length: 4 }, () => Array.from({ length: 4 }, (_, c) => (next() < 0.3 && c !== 0 ? 1 : 0)))
    grid[0][0] = 0
    grid[3][3] = 0
    if (grid[0][1] && grid[1][0]) continue
    assert.equal(VISUALIZERS['06'].extra.grid.build({ grid }).summary, brute(grid) + ' paths', JSON.stringify(grid))
  }
})

test('Dijkstra settles every vertex in non-decreasing distance order', () => {
  const result = VISUALIZERS['07'].build({ mode: 'dijkstra' })
  const settled = result.frames.filter(frame => frame.at !== undefined && frame.settled.includes(frame.at))
  const distances = settled.map(frame => frame.dist[frame.at]).filter(value => value !== '∞')
  assert.deepEqual([...distances].sort((a, b) => a - b), distances)
  assert.equal(result.frames.at(-1).dist[5], 8)
})

test('Euler tour keeps tin/tout contiguous for every subtree', () => {
  const result = VISUALIZERS['08'].build(VISUALIZERS['08'].presets[0])
  const last = result.frames.at(-1)
  const { parent } = last.view
  parent.forEach((p, node) => {
    if (p < 0) return
    assert.ok(last.tin[node] > last.tin[p] && last.tout[node] < last.tout[p], 'node ' + node + ' escapes its parent')
  })
  assert.equal(last.order.length, parent.length)
})

test('sieve leaves exactly the primes uncrossed', () => {
  const result = VISUALIZERS['09'].build({ n: 30 })
  const primes = []
  result.frames.at(-1).composite.forEach((marked, value) => { if (value >= 2 && !marked) primes.push(value) })
  assert.deepEqual(primes, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29])
})

test('KMP builds the textbook prefix function', () => {
  assert.deepEqual(VISUALIZERS['10'].build({ text: 'ababaca' }).frames.at(-1).pi, [0, 0, 1, 2, 3, 0, 1])
  assert.deepEqual(VISUALIZERS['10'].build({ text: 'aabaabaaa' }).frames.at(-1).pi, [0, 1, 0, 1, 2, 3, 4, 5, 2])
})

test('Nim reports the XOR winner', () => {
  assert.equal(VISUALIZERS['11'].build({ piles: [2, 3, 5] }).frames.at(-1).winning, true)
  assert.equal(VISUALIZERS['11'].build({ piles: [3, 3, 5, 5] }).frames.at(-1).winning, false)
  assert.match(VISUALIZERS['11'].build({ piles: [1] }).summary, /First/)
})

test('parallel-work check is monotone and agrees with a minute-by-minute simulation', () => {
  const simulate = (agents, evidence) => {
    const left = new Array(evidence.length).fill(3)
    let found = 0
    for (let t = 1; t <= 500; t++) {
      agents.forEach((_, a) => {
        const piece = a % evidence.length
        if (left[piece] > 0 && t % evidence[piece] === 0) left[piece]--
      })
      found = evidence.reduce((sum, _, i) => sum + (3 - left[i]), 0)
      if (found >= agents.length) return t
    }
    return -1
  }
  for (const preset of VISUALIZERS['12'].presets) {
    assert.equal(earliestFinish(preset.agents, preset.evidence), simulate(preset.agents, preset.evidence))
    assert.equal(VISUALIZERS['12'].build(preset).summary, 'finish at minute ' + simulate(preset.agents, preset.evidence))
  }
  let previous = 0
  for (let t = 0; t < 40; t++) {
    const done = piecesDone([4, 6], [5, 3], t)
    assert.ok(done >= previous, 'piecesDone must never fall')
    previous = done
  }
})

test('parallel-work input needs both lines', () => {
  assert.equal(VISUALIZERS['12'].parse('agents: 4 6'), undefined)
  assert.deepEqual(VISUALIZERS['12'].parse('agents: 4 6\nevidence: 5').agents, [4, 6])
  assert.equal(parsePreset(VISUALIZERS['12'], 'agents: 0').agents[0], 4)
})

test('createVisualizer resolves extra views and unknown modules', () => {
  assert.equal(createVisualizer('01').title, VISUALIZERS['01'].title)
  assert.equal(createVisualizer('01', 'diff').title, 'Difference array: range add then sweep')
  assert.equal(createVisualizer('00'), undefined)
})

test('every visualizer is reachable by its two-digit chapter prefix', () => {
  for (const key of Object.keys(VISUALIZERS)) assert.equal(createVisualizer(key)?.title, VISUALIZERS[key].title)
  assert.deepEqual(Object.keys(VISUALIZERS).sort(), ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'])
})

test('createVisualizer also resolves full chapter folder ids', () => {
  assert.equal(createVisualizer('03_Two_Pointers_and_Sliding_Window')?.title, VISUALIZERS['03'].title)
  assert.equal(createVisualizer('06_Dynamic_Programming', 'grid')?.title, VISUALIZERS['06'].extra.grid.title)
  assert.equal(createVisualizer('00_General_Advice_and_Practice'), undefined)
})

test('typed input overrides the preset and falls back when unusable', () => {
  assert.deepEqual(parsePreset(VISUALIZERS['09'], '40'), { n: 40 })
  assert.deepEqual(parsePreset(VISUALIZERS['09'], '99'), VISUALIZERS['09'].presets[0])
  assert.equal(buildFrames(VISUALIZERS['09'], 0, '12').frames.at(-1).n, 12)
  assert.deepEqual(parsePreset(VISUALIZERS['10'], 'Ab,ca.'), { text: 'abca' })
  assert.deepEqual(parsePreset(VISUALIZERS['05'], '4 1,2 3,4 9,1'), { n: 4, pairs: [[1, 2], [3, 4]] })
  assert.deepEqual(parsePreset(VISUALIZERS['11'], '3 0 5'), { piles: [3, 0, 5] })
  assert.equal(parsePreset(VISUALIZERS['03'], '5 2 1 3').budget, 5)
  assert.equal(parsePreset(VISUALIZERS['04'], 'A 1 4\nB 4 6').events.length, 2)
  assert.deepEqual(parsePreset(VISUALIZERS['06'], 'values: 1 2\nweights: 3 4').capacity, 4)
  assert.equal(parsePreset(VISUALIZERS['08'], '-1 0 0 1').parent.length, 4)
  assert.equal(parsePreset(VISUALIZERS['08'], '0 1 2').parent[0], -1)
  assert.equal(parsePreset(VISUALIZERS['02'], 'anything'), VISUALIZERS['02'].presets[0])
})

test('every visualizer accepts the text of its own presets', () => {
  for (const hit of Object.values(VISUALIZERS)) {
    if (!hit.parse) continue
    const frame = buildFrames(hit, 0, '').frames[0]
    assert.ok(frame?.explain, 'empty input must still render')
  }
})

test('viewFrame and getFrame read frames without the DOM', () => {
  const frame = viewFrame([{ v: 1, i: 0 }], { explain: 'x' })
  assert.equal(frame.specs.length, 1)
  assert.equal(getFrame([frame], 0), frame)
  assert.ok(typeof drawArray === 'function')
})

// --- minimal DOM shim so the mount controller is exercised in node ---
function makeElement(tag) {
  const node = {
    tagName: tag, children: [], className: '', textContent: '', style: {}, attrs: {}, hidden: false, disabled: false,
    append(...items) { this.children.push(...items) },
    insertAdjacentText() {},
    replaceChildren(...items) { this.children = items },
    setAttribute(key, value) { this.attrs[key] = value },
    getAttribute(key) { return this.attrs[key] },
    removeAttribute(key) { delete this.attrs[key] },
    addEventListener() {},
    get isConnected() { return true },
    remove() { this.removed = true },
    focus() {}
  }
  return node
}

test('mounting renders controls, honours preset changes and disables step back at the start', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const container = makeElement('div')
  const hit = VISUALIZERS['09']
  const controller = mountVisualizer(container, hit)
  assert.ok(container.children.length >= 3)
  const walk = item => [item.textContent, ...(item.children ?? []).map(walk)].join(' ')
  const all = []
  const collect = item => { all.push(...(item.children ?? [])); (item.children ?? []).forEach(collect) }
  collect(container)
  const controls = all.find(child => child.className === 'viz-controls')
  assert.ok(controls, 'controls group missing')
  const buttons = controls.children.filter(button => button.tagName === 'button')
  assert.deepEqual(buttons.map(button => button.textContent), ['Start over', 'Back', 'Play', 'Next'])
  assert.equal(buttons[0].disabled, true)
  assert.equal(buttons[2].getAttribute('aria-pressed'), 'false')
  assert.match(all.find(child => child.className === 'viz-count').textContent, /^1 \/ \d+ · /)
  assert.equal(all.filter(child => child.getAttribute?.('aria-live')).length, 2)
  assert.equal(all.filter(child => child.tagName === 'select').length, 2)
  assert.match(walk(container), /Cross out|primes/)
  assert.equal(controller.index, 0)
  controller.go(3)
  assert.equal(controller.index, 3)
  assert.match(controller.frame().explain, /./)
  
  controller.restart(1)
  assert.equal(controller.index, 0)
  assert.equal(controller.total, VISUALIZERS['09'].build({ n: 45 }).frames.length)
  controller.destroy()
  delete globalThis.document
})

test('mounting offers a typed input that rebuilds the run and keeps playback intact', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const container = makeElement('div')
  const controller = mountVisualizer(container, VISUALIZERS['10'])
  const all = []
  const collect = item => { all.push(...(item.children ?? [])); (item.children ?? []).forEach(collect) }
  collect(container)
  const field = all.find(child => child.className === 'viz-field')
  assert.ok(field, 'typed input missing')
  const typed = all.find(child => child.className === 'viz-typed')
  const apply = all.find(child => child.className === 'viz-apply')
  assert.ok(typed && apply)
  controller.go(2)
  typed.value = 'abcab'
  apply.onclick()
  assert.equal(controller.index, 0)
  assert.equal(controller.frame().view.text, 'abcab')
  assert.equal(controller.total, VISUALIZERS['10'].build({ text: 'abcab' }).frames.length)
  const presetSelect = all.find(child => child.className === 'viz-preset')
  assert.equal(presetSelect.value, '-1')
  presetSelect.onchange()
  controller.destroy()
  delete globalThis.document
})

test('every frame of every visualizer renders into an SVG without throwing', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const views = []
  for (const key of Object.keys(VISUALIZERS)) {
    views.push([key, VISUALIZERS[key]])
    for (const [extraId, extra] of Object.entries(VISUALIZERS[key].extra ?? {})) views.push([key + '/' + extraId, extra])
  }
  for (const [name, hit] of views) {
    hit.presets.forEach((preset, presetIndex) => {
      for (const frame of buildFrames(hit, presetIndex).frames) {
        const stage = makeElement('svg')
        const size = hit.render(stage, frame, { width: 400, hit })
        assert.ok(size.width > 0 && size.height > 0, name + ' rendered an empty stage')
        assert.ok(stage.children.length > 0, name + ' rendered no shapes')
        if (hit.extraRender) hit.extraRender(makeElement('svg'), frame, { width: 400, hit })
      }
    })
  }
  delete globalThis.document
})

const EXPECTED_LESSONS = [
  'segment_tree',
  'topological_sort',
  'sparse_table',
  'strongly_connected_components',
  'geometry_basics',
  'fenwick_tree',
  'monotonic_stack_and_queue',
  'lazy_segment_tree',
  'binary_lifting_lca',
  'bitmask_dp',
  'trie_prefix_tree',
  'z_algorithm',
  'max_flow_and_matching',
  'prefix_sums_and_diff_arrays',
  'complete_search_and_backtracking',
  'ternary_search',
  'two_pointers_templates',
  'lis_and_lcs',
  'interval_and_range_dp',
  'heavy_light_decomposition',
  'mo_algorithm_and_sqrt_decomp',
  'dsu_disjoint_set_union',
  'shortest_path_dijkstra',
  'minimum_spanning_tree',
  'bridges_and_articulation_points',
  'kmp_prefix_function',
  'centroid_decomposition',
  'persistent_segment_tree',
  'treap',
  'digit_dp',
  'matrix_exponentiation',
  'dp_optimizations',
  'euler_paths',
  'offline_dynamic_connectivity',
  'divisor_block_sums',
  'sprague_grundy',
  'set_and_tree_hashing',
  'binary_search_templates',
  'sliding_window_templates',
  'sorting_and_custom_keys',
  'greedy_templates',
  'ordered_set_python',
  '01_knapsack_and_subsets',
  'grid_and_paths_dp',
  'tree_dp',
  'graph_traversal_bfs_dfs',
  'shortest_path_bellman_floyd',
  'tree_basics_and_euler_tour',
  'gcd_extended_euclidean',
  'primes_and_sieve',
  'modular_arithmetic_and_combinatorics',
  'bitwise_operations',
  'chinese_remainder_and_lucas',
  'floating_point_and_randomness',
  'polynomial_rolling_hash',
  'constructive_algorithms',
  'game_theory_nim'
]

test('lesson visualizers resolve by stem, .md filename, and folder path without altering chapter visualizers', () => {
  assert.deepEqual([...lessonVisualizerIds].sort(), [...EXPECTED_LESSONS].sort())
  for (const stem of EXPECTED_LESSONS) {
    const expected = LESSON_VISUALIZERS[stem]
    assert.ok(expected, 'missing lesson visualizer ' + stem)
    assert.equal(createVisualizer(stem)?.title, expected.title)
    assert.equal(createVisualizer(stem + '.md')?.title, expected.title)
    assert.equal(createVisualizer(stem.toUpperCase() + '.MD')?.title, expected.title)
    assert.equal(createVisualizer('05_Data_Structures/' + stem + '.md')?.title, expected.title)
  }
  assert.equal(createVisualizer('nonexistent_lesson.md'), undefined)
  assert.deepEqual(Object.keys(VISUALIZERS).sort(), MODULES)
})

test('every lesson visualizer meets the full visualizer contract and produces valid frames', () => {
  for (const stem of lessonVisualizerIds) {
    const hit = createVisualizer(stem)
    assert.ok(hit.title.length > 8, 'title too short for ' + stem)
    assert.ok(hit.summary.endsWith('.'), 'summary must end with a period for ' + stem)
    assert.ok(hit.presets.length >= 2, 'need at least 2 presets for ' + stem)
    assert.equal(typeof hit.labels, 'function')
    assert.equal(typeof hit.build, 'function')
    assert.equal(typeof hit.parse, 'function')
    assert.ok(hit.inputLabel.length > 4, 'missing inputLabel for ' + stem)
    assert.equal(typeof hit.render, 'function')

    assert.ok(buildFrames(hit, 0, '').frames[0]?.explain, 'empty typed input must fall back for ' + stem)
    assert.equal(buildFrames(hit, 99).index, 0)

    hit.presets.forEach((preset, index) => {
      assert.ok(hit.labels(preset, index).length > 0, 'empty preset label for ' + stem)
      const result = hit.build(preset, index)
      assert.ok(result.frames.length > 1, stem + ' preset ' + index + ' produced too few frames')
      for (const frame of result.frames) {
        assert.equal(typeof frame.explain, 'string')
        assert.ok(frame.explain.length > 8, stem + ' frame explanation too short: ' + frame.explain)
        assert.ok(!frame.explain.endsWith('undefined'), 'unfilled value in ' + stem + ': ' + frame.explain)
        assert.equal(typeof frame.vars, 'object')
      }
    })
  }
})

test('segment_tree visualizer builds exact segment sums and matches brute force on range queries', () => {
  const viz = createVisualizer('segment_tree.md')
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const [ql, qr] = preset.query
    const brute = preset.values.slice(ql, qr + 1).reduce((a, b) => a + b, 0)
    const total = preset.values.reduce((a, b) => a + b, 0)
    assert.equal(result.answer, brute)
    assert.equal(result.frames.at(-1).tree[1], total)
    assert.ok(result.taken.length >= 1 && result.taken.length <= 2 * Math.ceil(Math.log2(preset.values.length)) + 1)
  }
  const custom = viz.parse('5 -2 8 1 4 | 0 4')
  assert.deepEqual(custom, { values: [5, -2, 8, 1, 4], query: [0, 4] })
  assert.equal(viz.build(custom).answer, 16)
  const single = viz.parse('5 -2 8 1 4 | 2 2')
  assert.equal(viz.build(single).answer, 8)
  assert.equal(viz.parse('1 2 3 | 2 1'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad input'), viz.presets[0])
})

test('topological_sort visualizer runs Kahn algorithm accurately on DAGs and detects cycles', () => {
  const viz = createVisualizer('topological_sort.md')
  for (const preset of viz.presets.slice(0, 2)) {
    const result = viz.build(preset)
    assert.equal(result.hasCycle, false)
    assert.equal(result.order.length, preset.n)
    assert.deepEqual([...result.order].sort((a, b) => a - b), Array.from({ length: preset.n }, (_, i) => i))
    const pos = new Map(result.order.map((node, index) => [node, index]))
    for (const [u, v] of preset.edges) {
      assert.ok(pos.get(u) < pos.get(v), `edge ${u}->${v} violated in topological order ${result.order}`)
    }
  }
  const cyclic = viz.build(viz.presets[2])
  assert.equal(cyclic.hasCycle, true)
  assert.ok(cyclic.order.length < viz.presets[2].n)
  assert.deepEqual(cyclic.frames.at(-1).blocked, [1, 2, 3, 4])

  const parsed = viz.parse('4: 0->1 0->2 1->3 2->3')
  assert.equal(parsed.n, 4)
  assert.equal(viz.build(parsed).hasCycle, false)
  assert.equal(viz.parse('1: 0->0'), undefined)
  assert.deepEqual(parsePreset(viz, 'invalid'), viz.presets[0])
})

test('sparse_table visualizer matches brute-force RMQ across presets and all subranges', () => {
  const viz = createVisualizer('sparse_table.md')
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const [ql, qr] = preset.query
    const brute = Math.min(...preset.values.slice(ql, qr + 1))
    assert.equal(result.answer, brute)
    const { k, i1, i2 } = result.queryInfo
    assert.equal(k, Math.floor(Math.log2(qr - ql + 1)))
    assert.equal(Math.min(result.table[k][i1], result.table[k][i2]), brute)
  }
  const arr = [7, 2, 9, 1, 5, 3, 8]
  for (let l = 0; l < arr.length; l++) {
    for (let r = l; r < arr.length; r++) {
      const expected = Math.min(...arr.slice(l, r + 1))
      assert.equal(viz.build({ values: arr, query: [l, r] }).answer, expected, `RMQ [${l}..${r}] mismatch`)
    }
  }
  assert.deepEqual(viz.parse('9 4 6 2 | 1 3'), { values: [9, 4, 6, 2], query: [1, 3] })
  assert.equal(viz.parse('9 4 | 0 5'), undefined)
  assert.deepEqual(parsePreset(viz, 'not numbers'), viz.presets[0])
})

test('strongly_connected_components visualizer finds exact Kosaraju SCCs', () => {
  const viz = createVisualizer('strongly_connected_components.md')
  const normalize = sccs => sccs.map(c => [...c].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0])
  assert.deepEqual(normalize(viz.build(viz.presets[0]).sccs), [[0, 1, 2], [3, 4], [5]])
  assert.deepEqual(normalize(viz.build(viz.presets[1]).sccs), [[0, 1], [2, 3, 4], [5], [6]])
  assert.deepEqual(normalize(viz.build(viz.presets[2]).sccs), [[0, 1, 2, 3], [4]])

  // Verify mutual reachability equivalence on every preset
  for (const preset of viz.presets) {
    const { compId } = viz.build(preset)
    const reach = Array.from({ length: preset.n }, (_, i) => {
      const row = new Array(preset.n).fill(false)
      row[i] = true
      return row
    })
    for (const [u, v] of preset.edges) reach[u][v] = true
    for (let k = 0; k < preset.n; k++) {
      for (let i = 0; i < preset.n; i++) {
        for (let j = 0; j < preset.n; j++) {
          if (reach[i][k] && reach[k][j]) reach[i][j] = true
        }
      }
    }
    for (let u = 0; u < preset.n; u++) {
      for (let v = 0; v < preset.n; v++) {
        assert.equal(compId[u] === compId[v], reach[u][v] && reach[v][u])
      }
    }
  }
  const custom = viz.parse('4: 0->1 1->0 1->2 2->3 3->2')
  assert.equal(viz.build(custom).sccs.length, 2)
  assert.deepEqual(parsePreset(viz, 'bad'), viz.presets[0])
})

test('geometry_basics visualizer computes exact strictly-convex CCW Andrew monotone chain hull', () => {
  const viz = createVisualizer('geometry_basics.md')
  const r0 = viz.build(viz.presets[0])
  assert.deepEqual(r0.hull, [[1, 1], [6, 1], [5, 3], [4, 4], [2, 5]])

  const r2 = viz.build(viz.presets[2])
  assert.deepEqual(r2.hull, [[1, 1], [5, 1], [5, 5], [1, 5]])

  for (const preset of viz.presets) {
    const { hull, points } = viz.build(preset)
    const m = hull.length
    assert.ok(m >= 3)
    for (let i = 0; i < m; i++) {
      const a = hull[i]
      const b = hull[(i + 1) % m]
      const c = hull[(i + 2) % m]
      assert.ok(cross2D(a, b, c) > 0, 'hull must make strictly CCW turns')
      for (const p of points) {
        assert.ok(cross2D(a, b, p) >= 0, `point ${p} outside hull edge ${a}->${b}`)
      }
    }
  }

  const collinear = viz.parse('0,0 2,2 4,4')
  assert.deepEqual(viz.build(collinear).hull, [[0, 0], [4, 4]])
  assert.equal(viz.parse('0,0 1,1'), undefined)
  assert.deepEqual(parsePreset(viz, 'oops'), viz.presets[0])
})

test('fenwick_tree visualizer matches brute-force prefix sum after point update', () => {
  const viz = createVisualizer('fenwick_tree.md')
  const brutePrefix = preset => {
    const arr = preset.values.slice()
    arr[preset.update[0] - 1] += preset.update[1]
    return arr.slice(0, preset.query).reduce((a, b) => a + b, 0)
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.equal(result.answer, brutePrefix(preset))
    assert.equal(result.frames.at(-1).answer, brutePrefix(preset))
  }
  const custom = viz.parse('5 1 4 2 3 6 | 2 +5 | 4')
  assert.deepEqual(custom, { values: [5, 1, 4, 2, 3, 6], update: [2, 5], query: 4 })
  assert.equal(viz.build(custom).answer, 17)
  const neg = viz.parse('4 4 4 4 | 4 -3 | 4')
  assert.equal(viz.build(neg).answer, 13)
  assert.equal(viz.parse('1 2 3 | 5 +1 | 2'), undefined)
  assert.equal(viz.parse('1 2 3 | 1 0 | 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'not valid'), viz.presets[0])
})

test('monotonic_stack_and_queue visualizer matches brute-force next greater element scan', () => {
  const viz = createVisualizer('monotonic_stack_and_queue.md')
  const bruteNge = values => values.map((v, i) => {
    for (let j = i + 1; j < values.length; j++) {
      if (values[j] > v) return values[j]
    }
    return -1
  })
  const bruteNgeIdx = values => values.map((v, i) => {
    for (let j = i + 1; j < values.length; j++) {
      if (values[j] > v) return j
    }
    return -1
  })
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.deepEqual(result.nge, bruteNge(preset.values))
    assert.deepEqual(result.ngeIdx, bruteNgeIdx(preset.values))
  }
  const custom = viz.parse('2 1 5 6 2 3')
  assert.deepEqual(custom, { values: [2, 1, 5, 6, 2, 3] })
  assert.deepEqual(viz.build(custom).nge, [5, 5, 6, -1, 3, -1])
  assert.equal(viz.parse('5'), undefined)
  assert.equal(viz.parse('-3 4 5'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad input'), viz.presets[0])
})

test('lazy_segment_tree visualizer matches brute-force range-add and range-sum simulation', () => {
  const viz = createVisualizer('lazy_segment_tree.md')
  const bruteSim = preset => {
    const arr = preset.values.slice()
    const [ul, ur, delta] = preset.update
    for (let i = ul; i <= ur; i++) arr[i] += delta
    const [ql, qr] = preset.query
    return arr.slice(ql, qr + 1).reduce((a, b) => a + b, 0)
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.equal(result.answer, bruteSim(preset))
  }
  // Preset 0 must trigger at least one deferred lazy push during query
  assert.ok(viz.build(viz.presets[0]).pushed.length >= 1)

  const base = [3, -1, 4, 2, 5, 1]
  for (let ul = 0; ul < base.length; ul += 2) {
    for (let ur = ul; ur < base.length; ur += 2) {
      for (let ql = 0; ql < base.length; ql += 2) {
        for (let qr = ql; qr < base.length; qr += 2) {
          const p = { values: base, update: [ul, ur, 4], query: [ql, qr] }
          assert.equal(viz.build(p).answer, bruteSim(p), `mismatch for upd [${ul}..${ur}] qry [${ql}..${qr}]`)
        }
      }
    }
  }
  const custom = viz.parse('1 2 3 4 5 | 1 3 2 | 0 2')
  assert.deepEqual(custom, { values: [1, 2, 3, 4, 5], update: [1, 3, 2], query: [0, 2] })
  assert.equal(viz.build(custom).answer, 10)
  assert.equal(viz.parse('1 2 3 | 2 1 5 | 0 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'invalid'), viz.presets[0])
})

test('binary_lifting_lca visualizer matches brute-force parent-walk LCA including ancestor-descendant cases', () => {
  const viz = createVisualizer('binary_lifting_lca.md')
  const bruteLca = (parent, u, v) => {
    const anc = new Set()
    let x = u
    while (x !== -1) { anc.add(x); x = parent[x] }
    let y = v
    while (y !== -1) {
      if (anc.has(y)) return y
      y = parent[y]
    }
    return 0
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const expected = bruteLca(preset.parent, preset.query[0], preset.query[1])
    assert.equal(result.lca, expected)
  }
  // Check every pair (u, v) on preset 0 tree (includes ancestor-descendant and u === v)
  const tree = viz.presets[0].parent
  for (let u = 0; u < tree.length; u++) {
    for (let v = 0; v < tree.length; v++) {
      assert.equal(viz.build({ parent: tree, query: [u, v] }).lca, bruteLca(tree, u, v), `lca(${u}, ${v}) mismatch`)
    }
  }
  const custom = viz.parse('-1 0 0 1 1 2 | 4 5')
  assert.equal(viz.build(custom).lca, 0)
  const ancCase = viz.parse('-1 0 0 1 1 2 | 4 1')
  assert.equal(viz.build(ancCase).lca, 1)
  // Reject cycle / non-tree / invalid root
  assert.equal(viz.parse('0 0 1 | 1 2'), undefined)
  assert.equal(viz.parse('-1 2 1 | 1 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad tree'), viz.presets[0])
})

test('bitmask_dp visualizer matches brute-force permutation search for minimum Hamiltonian path', () => {
  const viz = createVisualizer('bitmask_dp.md')
  const bruteMinPath = cost => {
    const perms = [
      [0, 1, 2, 3], [0, 1, 3, 2],
      [0, 2, 1, 3], [0, 2, 3, 1],
      [0, 3, 1, 2], [0, 3, 2, 1]
    ]
    let best = Infinity
    for (const p of perms) {
      const c = cost[p[0]][p[1]] + cost[p[1]][p[2]] + cost[p[2]][p[3]]
      if (c < best) best = c
    }
    return best
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const expected = bruteMinPath(preset.cost)
    assert.equal(result.bestCost, expected)
    assert.equal(result.path.length, 4)
    assert.equal(result.path[0], 0)
    assert.deepEqual([...result.path].sort((a, b) => a - b), [0, 1, 2, 3])
    let pathSum = 0
    for (let i = 0; i < 3; i++) pathSum += preset.cost[result.path[i]][result.path[i + 1]]
    assert.equal(pathSum, expected)
  }
  const custom6 = viz.parse('3 8 5 2 9 4')
  assert.equal(viz.build(custom6).bestCost, bruteMinPath(custom6.cost))
  const custom16 = viz.parse('0 5 2 9 4 0 8 3 7 1 0 6 2 9 3 0')
  assert.equal(viz.build(custom16).bestCost, bruteMinPath(custom16.cost))
  assert.equal(viz.parse('1 2 3'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad'), viz.presets[0])
})

test('trie_prefix_tree visualizer matches exact prefix word count on shared and missing prefixes', () => {
  const viz = createVisualizer('trie_prefix_tree.md')
  const bruteCount = preset => preset.words.filter(w => w.startsWith(preset.prefix)).length
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.equal(result.answer, bruteCount(preset))
  }
  assert.equal(viz.build(viz.presets[0]).answer, 3)
  assert.equal(viz.build(viz.presets[1]).answer, 0)
  const custom = viz.parse('ant and art arc | ar')
  assert.deepEqual(custom, { words: ['ant', 'and', 'art', 'arc'], prefix: 'ar' })
  assert.equal(viz.build(custom).answer, 2)
  const miss = viz.parse('ant and art | z')
  assert.equal(viz.build(miss).answer, 0)
  assert.equal(viz.parse('onlyone | o'), undefined)
  assert.equal(viz.parse('123 456 | 1'), undefined)
  assert.deepEqual(parsePreset(viz, '!!!'), viz.presets[0])
})

test('z_algorithm visualizer matches brute-force LCP at every index 1..n-1', () => {
  const viz = createVisualizer('z_algorithm.md')
  const bruteZ = s => {
    const z = new Array(s.length).fill(0)
    for (let i = 1; i < s.length; i++) {
      let l = 0
      while (i + l < s.length && s[l] === s[i + l]) l++
      z[i] = l
    }
    return z
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.deepEqual(result.z, bruteZ(preset.text))
  }
  assert.deepEqual(viz.build({ text: 'aba#abacaba' }).matches, [4, 8])
  assert.deepEqual(viz.build({ text: 'aaaaaa' }).z, [0, 5, 4, 3, 2, 1])
  const custom = viz.parse('ab#ababab')
  assert.deepEqual(viz.build(custom).z, bruteZ('ab#ababab'))
  assert.deepEqual(viz.build(custom).matches, [3, 5, 7])
  assert.equal(viz.parse('ab'), undefined)
  assert.equal(viz.parse('###'), undefined)
  assert.deepEqual(parsePreset(viz, '123'), viz.presets[0])
})

test('max_flow_and_matching visualizer satisfies flow invariants and equals independent Edmonds-Karp max flow', () => {
  const viz = createVisualizer('max_flow_and_matching.md')
  const edmondsKarp = (n, s, t, edges) => {
    const cap = Array.from({ length: n }, () => new Array(n).fill(0))
    for (const [u, v, c] of edges) cap[u][v] += c
    let flow = 0
    while (true) {
      const parent = new Array(n).fill(-1)
      parent[s] = s
      const q = [s]
      while (q.length && parent[t] === -1) {
        const u = q.shift()
        for (let v = 0; v < n; v++) {
          if (parent[v] === -1 && cap[u][v] > 0) {
            parent[v] = u
            q.push(v)
          }
        }
      }
      if (parent[t] === -1) break
      let push = Infinity
      for (let v = t; v !== s; v = parent[v]) push = Math.min(push, cap[parent[v]][v])
      for (let v = t; v !== s; v = parent[v]) {
        cap[parent[v]][v] -= push
        cap[v][parent[v]] += push
      }
      flow += push
    }
    return flow
  }

  const verifyFlow = preset => {
    const result = viz.build(preset)
    const expected = edmondsKarp(preset.n, preset.source, preset.sink, preset.edges)
    assert.equal(result.maxFlow, expected)
    assert.equal(result.minCutCap, expected)
    const net = new Array(preset.n).fill(0)
    for (const e of result.edges) {
      assert.ok(e.flow >= 0 && e.flow <= e.cap, `capacity bound violated on ${e.u}->${e.v}`)
      net[e.u] += e.flow
      net[e.v] -= e.flow
    }
    assert.equal(net[preset.source], expected)
    assert.equal(-net[preset.sink], expected)
    for (let v = 0; v < preset.n; v++) {
      if (v === preset.source || v === preset.sink) continue
      assert.equal(net[v], 0, `flow conservation violated at vertex ${v}`)
    }
    return result
  }

  for (const preset of viz.presets) verifyFlow(preset)
  assert.equal(viz.build(viz.presets[0]).maxFlow, 19)
  assert.equal(viz.build(viz.presets[1]).maxFlow, 3)

  const custom = viz.parse('5: 0->1/7 0->2/6 1->3/5 2->1/2 2->3/4 3->4/8 1->4/3')
  verifyFlow(custom)
  assert.equal(viz.parse('2: 0->1/5'), undefined)
  assert.equal(viz.parse('4: 0->1/0 1->3/5'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad network'), viz.presets[0])
})

test('prefix_sums_and_diff_arrays visualizer matches brute-force loop range updates and range sum query', () => {
  const viz = createVisualizer('prefix_sums_and_diff_arrays.md')
  const bruteDiff = preset => {
    const arr = preset.values.slice()
    for (const [l, r, v] of preset.updates) {
      for (let i = l; i <= r; i++) arr[i] += v
    }
    const [ql, qr] = preset.query
    const sum = arr.slice(ql, qr + 1).reduce((a, b) => a + b, 0)
    return { arr, sum }
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const expected = bruteDiff(preset)
    assert.deepEqual(result.final, expected.arr)
    assert.equal(result.answer, expected.sum)
    assert.equal(result.pref[preset.query[1] + 1] - result.pref[preset.query[0]], expected.sum)
  }
  const custom = viz.parse('1 2 3 4 5 | 0 2 5, 2 4 -3 | 1 3')
  assert.deepEqual(custom, { values: [1, 2, 3, 4, 5], updates: [[0, 2, 5], [2, 4, -3]], query: [1, 3] })
  const customRes = viz.build(custom)
  assert.deepEqual(customRes.final, [6, 7, 5, 1, 2])
  assert.equal(customRes.answer, 13)
  assert.equal(viz.parse('1 2 3 | 2 1 5 | 0 2'), undefined)
  assert.equal(viz.parse('1 2 3 | 0 2 0 | 0 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad input'), viz.presets[0])
})

test('complete_search_and_backtracking visualizer produces conflict-free N-Queens placements for N=4 and N=5', () => {
  const viz = createVisualizer('complete_search_and_backtracking.md')
  const verifyQueens = (solution, n) => {
    assert.equal(solution.length, n)
    const cols = new Set()
    const d1 = new Set()
    const d2 = new Set()
    for (let r = 0; r < n; r++) {
      const c = solution[r]
      assert.ok(Number.isInteger(c) && c >= 0 && c < n, `invalid column ${c} at row ${r}`)
      assert.ok(!cols.has(c), `column conflict at col ${c}`)
      assert.ok(!d1.has(r - c), `main diagonal conflict at (${r}, ${c})`)
      assert.ok(!d2.has(r + c), `anti-diagonal conflict at (${r}, ${c})`)
      cols.add(c)
      d1.add(r - c)
      d2.add(r + c)
    }
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    assert.equal(result.solved, true)
    verifyQueens(result.solution, preset.n)
  }
  // N=4 must exercise backtracking before reaching [1, 3, 0, 2]
  const res4 = viz.build({ n: 4 })
  assert.ok(res4.backtracks > 0)
  assert.ok(res4.pruned > 0)
  assert.deepEqual(viz.parse('n=4'), { n: 4 })
  assert.deepEqual(viz.parse('5'), { n: 5 })
  assert.equal(viz.parse('n=3'), undefined)
  assert.equal(viz.parse('n=8'), undefined)
  assert.deepEqual(parsePreset(viz, 'invalid'), viz.presets[0])
})

test('ternary_search visualizer locates exact brute-force minimum across unimodal arrays', () => {
  const viz = createVisualizer('ternary_search.md')
  const verifyMin = preset => {
    const result = viz.build(preset)
    const bruteVal = Math.min(...preset.values)
    const bruteIdx = preset.values.indexOf(bruteVal)
    assert.equal(result.minValue, bruteVal)
    assert.equal(result.minIndex, bruteIdx)
    assert.equal(preset.values[result.minIndex], result.minValue)
  }
  for (const preset of viz.presets) verifyMin(preset)
  for (const text of [
    '20 12 7 2 5 9 14',
    '1 3 6 10 15 21',
    '30 22 15 9 4 1',
    '16 9 4 1 0 1 4 9 16'
  ]) {
    const parsed = viz.parse(text)
    assert.ok(parsed, 'failed to parse unimodal input: ' + text)
    verifyMin(parsed)
  }
  // Reject non-unimodal and flat plateau inputs
  assert.equal(viz.parse('10 4 8 2 9'), undefined)
  assert.equal(viz.parse('5 3 3 4 6'), undefined)
  assert.equal(viz.parse('1 2 3'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad curve'), viz.presets[0])
})

test('two_pointers_templates visualizer matches brute-force 2-Sum for both match and no-match cases', () => {
  const viz = createVisualizer('two_pointers_templates.md')
  const bruteHasPair = (values, target) => {
    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        if (values[i] + values[j] === target) return true
      }
    }
    return false
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const exists = bruteHasPair(preset.values, preset.target)
    assert.equal(result.found, exists)
    if (exists) {
      const [l, r] = result.pair
      assert.ok(l < r)
      assert.equal(preset.values[l] + preset.values[r], preset.target)
    } else {
      assert.equal(result.pair, null)
    }
  }
  assert.equal(viz.build(viz.presets[0]).found, true)
  assert.equal(viz.build(viz.presets[1]).found, false)

  const customHit = viz.parse('9 1 5 3 7 | 12')
  assert.deepEqual(customHit, { values: [1, 3, 5, 7, 9], target: 12 })
  const hitRes = viz.build(customHit)
  assert.equal(hitRes.found, true)
  assert.equal(customHit.values[hitRes.pair[0]] + customHit.values[hitRes.pair[1]], 12)

  const customMiss = viz.parse('1 4 8 15 | 10')
  assert.equal(viz.build(customMiss).found, false)
  assert.equal(viz.parse('1 2 3'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad'), viz.presets[0])
})

test('lis_and_lcs visualizer computes exact O(N^2) LIS length and strictly increasing reconstruction', () => {
  const viz = createVisualizer('lis_and_lcs.md')
  const bruteLisLen = arr => {
    const dp = new Array(arr.length).fill(1)
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < i; j++) {
        if (arr[j] < arr[i]) dp[i] = Math.max(dp[i], dp[j] + 1)
      }
    }
    return Math.max(...dp)
  }
  const verifyLis = preset => {
    const result = viz.build(preset)
    const expectedLen = bruteLisLen(preset.values)
    assert.equal(result.length, expectedLen)
    assert.equal(result.lisIndices.length, expectedLen)
    assert.equal(result.lisValues.length, expectedLen)
    for (let k = 0; k < result.lisIndices.length; k++) {
      assert.equal(preset.values[result.lisIndices[k]], result.lisValues[k])
      if (k > 0) {
        assert.ok(result.lisIndices[k - 1] < result.lisIndices[k], 'LIS indices must strictly increase')
        assert.ok(result.lisValues[k - 1] < result.lisValues[k], 'LIS values must strictly increase')
      }
    }
  }
  for (const preset of viz.presets) verifyLis(preset)
  for (const text of ['7 7 7 7', '9 7 5 3 1', '1 2 3 4 5', '0 8 4 12 2 10 6 14 1 9']) {
    verifyLis(viz.parse(text))
  }
  assert.equal(viz.parse('1 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'not numbers'), viz.presets[0])
})

test('interval_and_range_dp visualizer matches independent memoized recursive stone-merging optimum', () => {
  const viz = createVisualizer('interval_and_range_dp.md')
  const memoStoneMerge = piles => {
    const n = piles.length
    const pref = new Array(n + 1).fill(0)
    for (let i = 0; i < n; i++) pref[i + 1] = pref[i] + piles[i]
    const cache = new Map()
    const solve = (l, r) => {
      if (l === r) return 0
      const key = l + ':' + r
      if (cache.has(key)) return cache.get(key)
      let best = Infinity
      const w = pref[r + 1] - pref[l]
      for (let k = l; k < r; k++) {
        best = Math.min(best, solve(l, k) + solve(k + 1, r) + w)
      }
      cache.set(key, best)
      return best
    }
    return solve(0, n - 1)
  }
  for (const preset of viz.presets) {
    const result = viz.build(preset)
    const expected = memoStoneMerge(preset.piles)
    assert.equal(result.answer, expected)
    assert.equal(result.dp[0][preset.piles.length - 1], expected)
  }
  for (const text of ['2 5 3', '6 2 1 4 3 5', '1 1 1 1 1']) {
    const parsed = viz.parse(text)
    assert.equal(viz.build(parsed).answer, memoStoneMerge(parsed.piles))
  }
  assert.equal(viz.parse('4 0 2'), undefined)
  assert.equal(viz.parse('4 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'invalid'), viz.presets[0])
})

test('heavy_light_decomposition visualizer makes every subtree contiguous in pos[] and matches brute-force tree path sum', () => {
  const viz = createVisualizer('heavy_light_decomposition.md')
  const brutePathSum = (parent, values, u, v) => {
    const ancU = []
    for (let x = u; x !== -1; x = parent[x]) ancU.push(x)
    const setU = new Set(ancU)
    let lca = v
    while (!setU.has(lca)) lca = parent[lca]
    let sum = values[lca]
    for (let x = u; x !== lca; x = parent[x]) sum += values[x]
    for (let x = v; x !== lca; x = parent[x]) sum += values[x]
    return { sum, lca }
  }
  const verifySubtreeContiguity = (parent, result) => {
    const n = parent.length
    const children = Array.from({ length: n }, () => [])
    for (let i = 1; i < n; i++) children[parent[i]].push(i)
    const subtreeNodes = u => {
      const out = [u]
      for (const c of children[u]) out.push(...subtreeNodes(c))
      return out
    }
    // pos[] must be a permutation of 0..n-1
    assert.deepEqual([...result.pos].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i))
    for (let u = 0; u < n; u++) {
      const nodes = subtreeNodes(u).sort((a, b) => a - b)
      assert.equal(result.endPos[u] - result.pos[u] + 1, nodes.length, `subtree size mismatch at node ${u}`)
      const flatSlice = result.invPos.slice(result.pos[u], result.endPos[u] + 1).sort((a, b) => a - b)
      assert.deepEqual(flatSlice, nodes, `subtree of ${u} is not contiguous in pos[]`)
    }
  }

  for (const preset of viz.presets) {
    const result = viz.build(preset)
    verifySubtreeContiguity(preset.parent, result)
    const expected = brutePathSum(preset.parent, preset.values, preset.query[0], preset.query[1])
    assert.equal(result.answer, expected.sum)
    assert.equal(result.lca, expected.lca)
  }

  // Exhaustively verify every (u, v) pair on preset 0's 7-node tree
  const base = viz.presets[0]
  for (let u = 0; u < base.parent.length; u++) {
    for (let v = 0; v < base.parent.length; v++) {
      const r = viz.build({ parent: base.parent, values: base.values, query: [u, v] })
      const expected = brutePathSum(base.parent, base.values, u, v)
      assert.equal(r.answer, expected.sum, `path(${u}, ${v}) sum mismatch`)
      assert.equal(r.lca, expected.lca, `lca(${u}, ${v}) mismatch`)
    }
  }

  const custom = viz.parse('-1 0 0 1 2 | 10 20 30 40 50 | 3 4')
  assert.equal(viz.build(custom).answer, 150)
  const defaultVals = viz.parse('-1 0 1 1 | 2 3')
  assert.deepEqual(defaultVals.values, [1, 2, 3, 4])
  assert.equal(viz.parse('-1 2 1 | 0 1'), undefined)
  assert.equal(viz.parse('0 0 1 | 0 1'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad tree'), viz.presets[0])
})

test('mo_algorithm_and_sqrt_decomp visualizer matches Set distinct counts on every query and sorts by Mo blocks', () => {
  const viz = createVisualizer('mo_algorithm_and_sqrt_decomp.md')
  const verifyMo = preset => {
    const result = viz.build(preset)
    const expected = preset.queries.map(([l, r]) => new Set(preset.values.slice(l, r + 1)).size)
    assert.deepEqual(result.answers, expected)
    // Verify block-serpentine sorting order
    const B = result.blockSize
    const ordered = result.order.map(id => ({ id, l: preset.queries[id][0], r: preset.queries[id][1], b: Math.floor(preset.queries[id][0] / B) }))
    for (let i = 1; i < ordered.length; i++) {
      const prev = ordered[i - 1]
      const cur = ordered[i]
      assert.ok(prev.b <= cur.b, 'Mo order must be non-decreasing by block')
      if (prev.b === cur.b) {
        if (prev.b % 2 === 0) assert.ok(prev.r <= cur.r, 'even block must sort r ascending')
        else assert.ok(prev.r >= cur.r, 'odd block must sort r descending')
      }
    }
  }
  for (const preset of viz.presets) verifyMo(preset)
  const custom = viz.parse('4 1 4 2 3 1 5 2 | 0 3, 2 7, 1 5, 0 7')
  verifyMo(custom)
  assert.equal(viz.parse('1 2 3 | 0 2, 1 2'), undefined)
  assert.equal(viz.parse('1 2 3 4 | 0 2'), undefined)
  assert.equal(viz.parse('1 2 3 4 | 3 1, 0 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad mo'), viz.presets[0])
})

test('dsu_disjoint_set_union visualizer maintains exact components and flattens paths on find', () => {
  const viz = createVisualizer('dsu_disjoint_set_union.md')
  const bruteComponents = (n, ops) => {
    const adj = Array.from({ length: n }, () => [])
    for (const op of ops) {
      if (op[0] === 'U') {
        adj[op[1]].push(op[2])
        adj[op[2]].push(op[1])
      }
    }
    const vis = new Array(n).fill(false)
    let comps = 0
    for (let i = 0; i < n; i++) {
      if (vis[i]) continue
      comps++
      const q = [i]
      vis[i] = true
      while (q.length) {
        const u = q.shift()
        for (const v of adj[u]) if (!vis[v]) { vis[v] = true; q.push(v) }
      }
    }
    return comps
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.components, bruteComponents(preset.n, preset.ops))
    // Every root size must sum to n
    let sizeSum = 0
    for (let i = 0; i < preset.n; i++) {
      if (res.parent[i] === i) sizeSum += res.sz[i]
    }
    assert.equal(sizeSum, preset.n)
  }
  // Preset 0 compresses depth-3 chain on F(7)
  const r0 = viz.build(viz.presets[0])
  assert.ok(r0.compressions >= 2, 'expected at least 2 compressed pointers on preset 0')
  const rootOf7 = r0.parent[7]
  assert.equal(r0.parent[rootOf7], rootOf7, 'node 7 must point directly to root after find(7)')

  const custom = viz.parse('5: U 0 1, U 2 3, U 1 2, F 3')
  assert.equal(viz.build(custom).components, 2)
  assert.equal(viz.parse('2: U 0 1'), undefined)
  assert.equal(viz.parse('5: U 0 0'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad dsu'), viz.presets[0])
})

test('shortest_path_dijkstra visualizer matches Bellman-Ford shortest paths and skips stale heap entries', () => {
  const viz = createVisualizer('shortest_path_dijkstra.md')
  const bellmanFord = (n, source, edges) => {
    const d = new Array(n).fill(Infinity)
    d[source] = 0
    for (let it = 0; it < n - 1; it++) {
      for (const [u, v, w] of edges) {
        if (d[u] !== Infinity && d[u] + w < d[v]) d[v] = d[u] + w
      }
    }
    return d
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.deepEqual(res.dist, bellmanFord(preset.n, preset.source ?? 0, preset.edges))
  }
  // Preset 0 must explicitly skip stale entries
  assert.ok(viz.build(viz.presets[0]).staleSkipped >= 2)
  // Preset 2 leaves node 4 unreachable
  assert.equal(viz.build(viz.presets[2]).dist[4], Infinity)

  const custom = viz.parse('4: 0->1/9 0->2/2 2->1/3 1->3/1 2->3/8')
  const customRes = viz.build(custom)
  assert.deepEqual(customRes.dist, [0, 5, 2, 6])
  assert.ok(customRes.staleSkipped >= 1)
  assert.equal(viz.parse('2: 0->1/5'), undefined)
  assert.equal(viz.parse('4: 0->1/-2'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad graph'), viz.presets[0])
})

test('minimum_spanning_tree visualizer matches independent Prim MST weight and builds acyclic spanning tree', () => {
  const viz = createVisualizer('minimum_spanning_tree.md')
  const primWeight = (n, edges) => {
    const adj = Array.from({ length: n }, () => [])
    for (const [u, v, w] of edges) {
      adj[u].push([v, w])
      adj[v].push([u, w])
    }
    const inMst = new Array(n).fill(false)
    inMst[0] = true
    let total = 0
    let count = 1
    while (count < n) {
      let bestW = Infinity
      let bestV = -1
      for (let u = 0; u < n; u++) {
        if (!inMst[u]) continue
        for (const [v, w] of adj[u]) {
          if (!inMst[v] && w < bestW) { bestW = w; bestV = v }
        }
      }
      if (bestV === -1) break
      inMst[bestV] = true
      total += bestW
      count++
    }
    return total
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.totalWeight, primWeight(preset.n, preset.edges))
    assert.equal(res.mstEdges.length, preset.n - 1)
    assert.equal(res.components, 1)
  }
  assert.equal(viz.build(viz.presets[0]).totalWeight, 13)
  assert.ok(viz.build(viz.presets[0]).rejectedEdges.length >= 1)

  const custom = viz.parse('4: 0-1/4 1-2/1 2-3/2 0-3/5 0-2/3')
  assert.equal(viz.build(custom).totalWeight, 6)
  assert.equal(viz.parse('4: 0-1/3 1-2/4'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad mst'), viz.presets[0])
})

test('bridges_and_articulation_points visualizer matches brute-force edge/vertex removal connectivity oracle', () => {
  const viz = createVisualizer('bridges_and_articulation_points.md')
  const countComps = (n, edges, skipNode = -1, skipEdgeIdx = -1) => {
    const adj = Array.from({ length: n }, () => [])
    edges.forEach(([u, v], idx) => {
      if (idx === skipEdgeIdx || u === skipNode || v === skipNode) return
      adj[u].push(v)
      adj[v].push(u)
    })
    const vis = new Array(n).fill(false)
    let comps = 0
    for (let i = 0; i < n; i++) {
      if (i === skipNode || vis[i]) continue
      comps++
      const q = [i]
      vis[i] = true
      while (q.length) {
        const u = q.shift()
        for (const v of adj[u]) if (!vis[v]) { vis[v] = true; q.push(v) }
      }
    }
    return comps
  }
  const verifyTarjan = preset => {
    const res = viz.build(preset)
    const base = countComps(preset.n, preset.edges)
    const expectedBridges = []
    preset.edges.forEach(([a, b], idx) => {
      if (countComps(preset.n, preset.edges, -1, idx) > base) {
        expectedBridges.push([Math.min(a, b), Math.max(a, b)])
      }
    })
    expectedBridges.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const expectedAps = []
    for (let v = 0; v < preset.n; v++) {
      if (countComps(preset.n, preset.edges, v, -1) > base) expectedAps.push(v)
    }
    assert.deepEqual(res.bridges, expectedBridges)
    assert.deepEqual(res.articulations, expectedAps)
  }
  for (const preset of viz.presets) verifyTarjan(preset)
  // Preset 1 explicitly tests root AP with 0 bridges
  assert.deepEqual(viz.build(viz.presets[1]).bridges, [])
  assert.deepEqual(viz.build(viz.presets[1]).articulations, [0])

  const custom = viz.parse('5: 0-1 1-2 2-0 2-3 3-4')
  verifyTarjan(custom)
  assert.deepEqual(viz.build(custom).bridges, [[2, 3], [3, 4]])
  assert.deepEqual(viz.build(custom).articulations, [2, 3])
  assert.equal(viz.parse('2: 0-1'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad tarjan'), viz.presets[0])
})

test('kmp_prefix_function visualizer matches brute-force longest proper border at every index', () => {
  const viz = createVisualizer('kmp_prefix_function.md')
  const brutePi = s => {
    const out = new Array(s.length).fill(0)
    for (let i = 1; i < s.length; i++) {
      for (let len = i; len >= 1; len--) {
        if (s.slice(0, len) === s.slice(i - len + 1, i + 1)) {
          out[i] = len
          break
        }
      }
    }
    return out
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.deepEqual(res.pi, brutePi(preset.text))
  }
  assert.ok(viz.build(viz.presets[0]).fallbacks.length >= 2)
  assert.deepEqual(viz.build(viz.parse('aabaaab')).pi, brutePi('aabaaab'))
  assert.equal(viz.parse('ab'), undefined)
  assert.equal(viz.parse('12345'), undefined)
  assert.deepEqual(parsePreset(viz, '!!'), viz.presets[0])
})

test('centroid_decomposition visualizer enforces maxSub <= floor(compSize/2) and O(log N) depth', () => {
  const viz = createVisualizer('centroid_decomposition.md')
  const verifyCd = preset => {
    const res = viz.build(preset)
    const n = preset.parent.length
    assert.equal(res.checks.length, n)
    assert.deepEqual([...res.order].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i))
    for (const { compSize, maxSub } of res.checks) {
      assert.ok(maxSub <= Math.floor(compSize / 2), `centroid balance violated: maxSub=${maxSub} > floor(${compSize}/2)`)
    }
    assert.ok(res.maxDepth <= Math.ceil(Math.log2(n)), `centroid depth ${res.maxDepth} exceeds ceil(log2(${n}))`)
    const roots = res.cdParent.filter(p => p === -1)
    assert.equal(roots.length, 1, 'centroid tree must have exactly one root')
  }
  for (const preset of viz.presets) verifyCd(preset)
  const custom = viz.parse('-1 0 1 2 3 4 5 6')
  verifyCd(custom)
  assert.equal(viz.parse('0 0 1 2'), undefined)
  assert.equal(viz.parse('-1 2 1 0'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad tree'), viz.presets[0])
})

test('persistent_segment_tree visualizer isolates all versions and allocates exactly 7 + 3k nodes', () => {
  const viz = createVisualizer('persistent_segment_tree.md')
  const verifyPersistent = preset => {
    const res = viz.build(preset)
    assert.equal(res.roots.length, preset.updates.length + 1)
    assert.equal(res.nodes.length, 7 + 3 * preset.updates.length)
    const expectedArr = preset.values.slice()
    const checkVersion = (vIdx, arr) => {
      assert.deepEqual(res.versions[vIdx].values, arr)
      let pref = 0
      for (let i = 0; i < 4; i++) {
        pref += arr[i]
        assert.equal(res.versions[vIdx].prefixSums[i], pref)
        assert.equal(res.queryRange(res.roots[vIdx], 0, i), pref)
      }
      assert.equal(res.versions[vIdx].total, pref)
    }
    checkVersion(0, expectedArr.slice())
    preset.updates.forEach(([idx, val], k) => {
      expectedArr[idx] = val
      checkVersion(k + 1, expectedArr.slice())
    })
    // Re-check version 0 after all updates to guarantee immutability
    checkVersion(0, preset.values)
  }
  for (const preset of viz.presets) verifyPersistent(preset)
  const custom = viz.parse('1 2 3 4 | 0 10, 2 -5')
  verifyPersistent(custom)
  assert.equal(viz.parse('1 2 3 | 0 5'), undefined)
  assert.equal(viz.parse('1 2 3 4 | 5 9'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad pst'), viz.presets[0])
})

test('treap visualizer maintains BST key order and max-heap priority invariants across split and merge', () => {
  const viz = createVisualizer('treap.md')
  const collectInorder = (node, out = []) => {
    if (!node) return out
    collectInorder(node.left, out)
    out.push(node.key)
    collectInorder(node.right, out)
    return out
  }
  const verifyHeap = node => {
    if (!node) return
    if (node.left) {
      assert.ok(node.prio > node.left.prio, `max-heap violated: ${node.prio} <= ${node.left.prio}`)
      assert.ok(node.left.key < node.key, `BST violated: ${node.left.key} >= ${node.key}`)
      verifyHeap(node.left)
    }
    if (node.right) {
      assert.ok(node.prio > node.right.prio, `max-heap violated: ${node.prio} <= ${node.right.prio}`)
      assert.ok(node.right.key > node.key, `BST violated: ${node.right.key} <= ${node.key}`)
      verifyHeap(node.right)
    }
  }
  const verifyTreap = preset => {
    const res = viz.build(preset)
    for (const tree of [res.initialTree, res.splitLeft, res.splitRight, res.finalTree]) {
      verifyHeap(tree)
      const keys = collectInorder(tree)
      for (let i = 1; i < keys.length; i++) {
        assert.ok(keys[i - 1] < keys[i], 'in-order keys must strictly increase')
      }
    }
    for (const k of collectInorder(res.splitLeft)) assert.ok(k <= preset.splitKey)
    for (const k of collectInorder(res.splitRight)) assert.ok(k > preset.splitKey)
    const expectedFinal = [...preset.items.map(([k]) => k), preset.insertItem[0]].sort((a, b) => a - b)
    assert.deepEqual(collectInorder(res.finalTree), expectedFinal)
  }
  for (const preset of viz.presets) verifyTreap(preset)
  assert.equal(viz.build(viz.presets[0]).finalTree.key, 25)
  const custom = viz.parse('10:60 20:85 30:40 40:70 | 25:90')
  verifyTreap(custom)
  assert.equal(viz.parse('10:60 20:60 30:40 | 25:90'), undefined)
  assert.equal(viz.parse('10:60 20:85 30:40 | 20:90'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad treap'), viz.presets[0])
})

test('digit_dp visualizer matches brute-force 0..N digit-sum count across presets and typed inputs', () => {
  const viz = createVisualizer('digit_dp.md')
  const bruteDigitSum = (n, target) => {
    let count = 0
    for (let x = 0; x <= n; x++) {
      let rem = x
      let sum = 0
      while (rem > 0) { sum += rem % 10; rem = Math.floor(rem / 10) }
      if (sum === target) count++
    }
    return count
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.answer, bruteDigitSum(preset.n, preset.target))
  }
  for (const text of ['N=25, S=5', '99 9', '305 7', '50 0']) {
    const parsed = viz.parse(text)
    assert.ok(parsed, 'failed to parse: ' + text)
    assert.equal(viz.build(parsed).answer, bruteDigitSum(parsed.n, parsed.target))
  }
  assert.equal(viz.parse('0 5'), undefined)
  assert.equal(viz.parse('1000 5'), undefined)
  assert.equal(viz.parse('25 15'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad digit dp'), viz.presets[0])
})

test('matrix_exponentiation visualizer computes exact Fibonacci F_k matching iterative oracle', () => {
  const viz = createVisualizer('matrix_exponentiation.md')
  const iterFib = k => {
    let a = 0
    let b = 1
    for (let i = 0; i < k; i++) { const next = a + b; a = b; b = next }
    return a
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.fk, iterFib(preset.k))
    assert.equal(res.matrix[0][1], iterFib(preset.k))
    assert.equal(res.matrix[0][0], iterFib(preset.k + 1))
    assert.equal(res.matrix[1][1], iterFib(preset.k - 1))
  }
  for (const k of [1, 2, 7, 15, 30, 40]) {
    const parsed = viz.parse('k=' + k)
    assert.deepEqual(parsed, { k })
    assert.equal(viz.build(parsed).fk, iterFib(k))
  }
  assert.equal(viz.parse('0'), undefined)
  assert.equal(viz.parse('41'), undefined)
  assert.equal(viz.parse('10 20'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad k'), viz.presets[0])
})

test('dp_optimizations CHT visualizer matches brute-force min line evaluation and pops dominated lines', () => {
  const viz = createVisualizer('dp_optimizations.md')
  const bruteMin = (lines, x) => Math.min(...lines.map(([m, c]) => m * x + c))
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.bestVal, bruteMin(preset.lines, preset.queryX))
    assert.ok(res.popped.length >= 1, 'expected at least one dominated line to be popped')
  }
  // Preset 2 exercises cascading double pop
  assert.equal(viz.build(viz.presets[2]).popped.length, 2)

  const custom = viz.parse('3,1 1,4 0,2 -2,8 | 3')
  assert.ok(custom)
  const customRes = viz.build(custom)
  assert.equal(customRes.bestVal, bruteMin(custom.lines, custom.queryX))
  assert.ok(customRes.popped.includes(1))
  // Reject non-decreasing slopes
  assert.equal(viz.parse('1,0 2,1 0,3 | 2'), undefined)
  assert.equal(viz.parse('3,0 1,2 | 2'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad cht'), viz.presets[0])
})

test('euler_paths Hierholzer visualizer traverses every edge exactly once along adjacent endpoints', () => {
  const viz = createVisualizer('euler_paths.md')
  const verifyEuler = preset => {
    const res = viz.build(preset)
    const walk = res.walk
    assert.equal(walk.length, preset.edges.length + 1)
    const edgeKey = (u, v) => Math.min(u, v) + '-' + Math.max(u, v)
    const expectedCounts = new Map()
    for (const [u, v] of preset.edges) {
      const k = edgeKey(u, v)
      expectedCounts.set(k, (expectedCounts.get(k) ?? 0) + 1)
    }
    const walkedCounts = new Map()
    for (let i = 0; i < walk.length - 1; i++) {
      const k = edgeKey(walk[i], walk[i + 1])
      assert.ok(expectedCounts.has(k), `walk traversed nonexistent edge ${walk[i]}-${walk[i + 1]}`)
      walkedCounts.set(k, (walkedCounts.get(k) ?? 0) + 1)
    }
    assert.deepEqual([...walkedCounts.entries()].sort(), [...expectedCounts.entries()].sort())
    if (res.isCircuit) assert.equal(walk[0], walk[walk.length - 1])
  }
  for (const preset of viz.presets) verifyEuler(preset)
  assert.equal(viz.build(viz.presets[0]).isCircuit, true)
  assert.equal(viz.build(viz.presets[1]).isCircuit, false)

  const custom = viz.parse('4: 0-1 1-2 2-3 3-0 0-2')
  assert.ok(custom)
  verifyEuler(custom)
  // Reject graph with 4 odd-degree vertices (no Euler trail/circuit)
  assert.equal(viz.parse('4: 0-1 0-2 0-3 1-2 1-3 2-3'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad euler'), viz.presets[0])
})

test('offline_dynamic_connectivity visualizer matches independent fresh DSU per timestamp', () => {
  const viz = createVisualizer('offline_dynamic_connectivity.md')
  const freshDsuComps = (n, edges, t) => {
    const p = Array.from({ length: n }, (_, i) => i)
    const find = x => (p[x] === x ? x : (p[x] = find(p[x])))
    let comps = n
    for (const [u, v, l, r] of edges) {
      if (t >= l && t <= r) {
        const ru = find(u)
        const rv = find(v)
        if (ru !== rv) { p[rv] = ru; comps-- }
      }
    }
    return comps
  }
  const verifyOffline = preset => {
    const res = viz.build(preset)
    const expected = Array.from({ length: preset.q }, (_, t) => freshDsuComps(preset.n, preset.edges, t))
    assert.deepEqual(res.answers, expected)
    // Verify DSU cleanly rolled back to n components at end
    assert.equal(res.frames.at(-1).comps, preset.n)
  }
  for (const preset of viz.presets) verifyOffline(preset)
  const custom = viz.parse('5: 0-1@0..2 1-2@1..3 3-4@0..3 2-3@2..2')
  assert.ok(custom)
  verifyOffline(custom)
  assert.equal(viz.parse('4: 0-1@3..1'), undefined)
  assert.equal(viz.parse('4: 0-1@0..5'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad odc'), viz.presets[0])
})

test('divisor_block_sums visualizer matches brute-force sum(floor(n/i)) in <= 2*sqrt(n) blocks', () => {
  const viz = createVisualizer('divisor_block_sums.md')
  const bruteDivSum = n => {
    let sum = 0
    for (let i = 1; i <= n; i++) sum += Math.floor(n / i)
    return sum
  }
  for (const preset of viz.presets) {
    const res = viz.build(preset)
    assert.equal(res.total, bruteDivSum(preset.n))
    assert.ok(res.blocks.length <= 2 * Math.sqrt(preset.n), `block count ${res.blocks.length} exceeded 2*sqrt(${preset.n})`)
  }
  for (const n of [4, 9, 16, 37, 60]) {
    const parsed = viz.parse(String(n))
    const res = viz.build(parsed)
    assert.equal(res.total, bruteDivSum(n))
    assert.ok(res.blocks.length <= 2 * Math.sqrt(n))
  }
  assert.equal(viz.parse('3'), undefined)
  assert.equal(viz.parse('61'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad n'), viz.presets[0])
})

test('sprague_grundy visualizer matches independent recursive mex oracle and exact multi-pile XOR verdict', () => {
  const viz = createVisualizer('sprague_grundy.md')
  const recursiveGrundy = (n, moves) => {
    const memo = new Map([[0, 0]])
    const solve = x => {
      if (memo.has(x)) return memo.get(x)
      const seen = new Set()
      for (const m of moves) if (x - m >= 0) seen.add(solve(x - m))
      let mex = 0
      while (seen.has(mex)) mex++
      memo.set(x, mex)
      return mex
    }
    return Array.from({ length: n + 1 }, (_, i) => solve(i))
  }
  const verifySg = preset => {
    const res = viz.build(preset)
    const expectedG = recursiveGrundy(Math.max(preset.n ?? 0, ...preset.piles), preset.moves)
    assert.deepEqual(res.g, expectedG)
    const expectedXor = preset.piles.reduce((acc, p) => acc ^ expectedG[p], 0)
    assert.equal(res.xorSum, expectedXor)
    assert.equal(res.firstWins, expectedXor !== 0)
  }
  for (const preset of viz.presets) verifySg(preset)
  assert.equal(viz.build(viz.presets[0]).firstWins, true)
  assert.equal(viz.build(viz.presets[1]).firstWins, false)

  const custom = viz.parse('1 2 4 | 3 5 6')
  assert.ok(custom)
  verifySg(custom)
  assert.equal(viz.parse('0 1 | 3 4'), undefined)
  assert.equal(viz.parse('1 2 | 5'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad sg'), viz.presets[0])
})

test('set_and_tree_hashing visualizer produces equal root hashes for isomorphic trees and distinct hashes for non-isomorphic trees', () => {
  const viz = createVisualizer('set_and_tree_hashing.md')
  const r0 = viz.build(viz.presets[0])
  assert.equal(r0.isomorphic, true)
  assert.equal(r0.rootHash1, r0.rootHash2)

  const r1 = viz.build(viz.presets[1])
  assert.equal(r1.isomorphic, false)
  assert.notEqual(r1.rootHash1, r1.rootHash2)

  const r2 = viz.build(viz.presets[2])
  assert.equal(r2.isomorphic, true)
  assert.equal(r2.rootHash1, r2.rootHash2)

  // Custom isomorphic (star with 4 leaves vs relabeled same star)
  const isoCustom = viz.parse('-1 0 0 1 2 2 | -1 0 0 1 1 2')
  assert.ok(isoCustom)
  assert.equal(viz.build(isoCustom).isomorphic, true)
  assert.equal(viz.build(isoCustom).rootHash1, viz.build(isoCustom).rootHash2)

  // Custom non-isomorphic (chain vs star on 5 nodes)
  const nonIsoCustom = viz.parse('-1 0 1 2 3 | -1 0 0 0 0')
  assert.ok(nonIsoCustom)
  assert.equal(viz.build(nonIsoCustom).isomorphic, false)
  assert.notEqual(viz.build(nonIsoCustom).rootHash1, viz.build(nonIsoCustom).rootHash2)

  // Reject cyclic / malformed trees
  assert.equal(viz.parse('-1 2 1 | -1 0 0'), undefined)
  assert.equal(viz.parse('0 0 1 | -1 0 0'), undefined)
  assert.deepEqual(parsePreset(viz, 'bad trees'), viz.presets[0])
})

test('Wave 7 audit regressions: Fenwick upward arcs, zero rx across all 59 visualizers, createVisualizer guard, reduced motion, and dropdown option', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })

  // 1. Fenwick tree jump arc control points must ALWAYS curve upward above bit[] (cy < 92)
  const fenwick = createVisualizer('fenwick_tree.md')
  let checkedArcs = 0
  fenwick.presets.forEach((preset, pi) => {
    for (const frame of buildFrames(fenwick, pi).frames) {
      const stage = makeElement('svg')
      fenwick.render(stage, frame, { width: 400, hit: fenwick })
      for (const child of stage.children) {
        if (child.tagName === 'path') {
          const d = child.getAttribute('d') ?? ''
          const m = d.match(/Q\s+([-\d.]+)\s+([-\d.]+)/)
          if (m) {
            checkedArcs++
            assert.ok(Number(m[2]) < 92, 'Fenwick arc control point cy=' + m[2] + ' must be < 92 (above bit[])')
          }
        }
      }
    }
  })
  assert.ok(checkedArcs >= 6, 'expected to inspect multiple Fenwick jump arcs')

  // 2. ZERO rx= attributes anywhere in rendered SVG across ALL 41 visualizers (and extras)
  const collectNodes = (node, out = []) => {
    out.push(node)
    for (const ch of node.children ?? []) collectNodes(ch, out)
    return out
  }
  const allViz = []
  for (const [k, v] of Object.entries(VISUALIZERS)) {
    allViz.push([k, v])
    for (const [ek, ev] of Object.entries(v.extra ?? {})) allViz.push([k + '/' + ek, ev])
  }
  for (const stem of lessonVisualizerIds) allViz.push([stem, LESSON_VISUALIZERS[stem]])

  for (const [name, hit] of allViz) {
    hit.presets.forEach((_, pi) => {
      for (const frame of buildFrames(hit, pi).frames) {
        const stage = makeElement('svg')
        hit.render(stage, frame, { width: 400, hit })
        for (const el of collectNodes(stage)) {
          assert.equal(el.getAttribute?.('rx'), undefined, 'found forbidden rx attribute in ' + name)
        }
      }
    })
  }

  // 3. createVisualizer must NOT collide unlisted lowercase .md lesson filenames with 2-digit chapter prefixes,
  //    while listed 2-digit lesson stems (like 01_knapsack_and_subsets) resolve to their lesson visualizer
  assert.equal(createVisualizer('01_knapsack_and_subsets.md')?.title, LESSON_VISUALIZERS['01_knapsack_and_subsets'].title)
  assert.equal(createVisualizer('01_unlisted_lesson.md'), undefined)
  assert.equal(createVisualizer('05_unlisted_lesson.md'), undefined)
  assert.equal(createVisualizer('03_Two_Pointers_and_Sliding_Window')?.title, VISUALIZERS['03'].title)
  assert.equal(createVisualizer('01')?.title, VISUALIZERS['01'].title)

  // 4. HLD, Two Pointers, and Max Flow viewBox widths prevent footer clipping
  for (const [stem, minW] of [['heavy_light_decomposition', 430], ['two_pointers_templates', 400], ['max_flow_and_matching', 420]]) {
    const hit = createVisualizer(stem)
    hit.presets.forEach((_, pi) => {
      for (const frame of buildFrames(hit, pi).frames) {
        const size = hit.render(makeElement('svg'), frame, { width: 400, hit })
        assert.ok(size.width >= minW, stem + ' width ' + size.width + ' < ' + minW)
      }
    })
  }

  // 5. renderKnapsack draws no negative x labels; renderBinary clamps all pointer badges inside [12, width - 12]
  const knap = VISUALIZERS['06']
  for (const frame of buildFrames(knap, 0).frames) {
    const stage = makeElement('svg')
    knap.render(stage, frame, { width: 400, hit: knap })
    for (const el of collectNodes(stage)) {
      if (el.tagName === 'text') assert.ok(Number(el.getAttribute('x')) >= 0, 'negative text x in knapsack: ' + el.getAttribute('x'))
    }
  }
  const bin = VISUALIZERS['02']
  bin.presets.forEach((_, pi) => {
    for (const frame of buildFrames(bin, pi).frames) {
      const stage = makeElement('svg')
      const size = bin.render(stage, frame, { width: 400, hit: bin })
      for (const el of collectNodes(stage)) {
        if (el.tagName === 'text' && ['lo', 'mid', 'hi'].includes(el.textContent)) {
          const x = Number(el.getAttribute('x'))
          assert.ok(x >= 12 && x <= size.width - 12, `binary pointer ${el.textContent} x=${x} outside [12, ${size.width - 12}]`)
        }
      }
    }
  })

  // 6. mountVisualizer hides "from the lesson input" option (-1) when visualizer has no typed input
  const findSelect = root => collectNodes(root).find(n => n.className === 'viz-preset')
  const noInputContainer = makeElement('div')
  const noInputCtrl = mountVisualizer(noInputContainer, VISUALIZERS['02'])
  assert.ok(!findSelect(noInputContainer).children.some(o => o.value === '-1'), 'visualizer without typed input must not offer -1 option')
  noInputCtrl.destroy()

  const withInputContainer = makeElement('div')
  const withInputCtrl = mountVisualizer(withInputContainer, VISUALIZERS['10'])
  assert.ok(findSelect(withInputContainer).children.some(o => o.value === '-1'), 'visualizer with typed input must offer -1 option')
  withInputCtrl.destroy()

  // 7. prefers-reduced-motion: reduce slows playback instead of speeding it up
  const origSetTimeout = globalThis.setTimeout
  const origClearTimeout = globalThis.clearTimeout
  const recordedDelays = []
  globalThis.setTimeout = (fn, ms) => { recordedDelays.push(ms); return recordedDelays.length }
  globalThis.clearTimeout = () => {}
  try {
    globalThis.matchMedia = () => ({ matches: false })
    const c1 = mountVisualizer(makeElement('div'), VISUALIZERS['02'])
    c1.play()
    const normalDelay = recordedDelays.at(-1)
    c1.destroy()

    globalThis.matchMedia = () => ({ matches: true })
    const c2 = mountVisualizer(makeElement('div'), VISUALIZERS['02'])
    c2.play()
    const reducedDelay = recordedDelays.at(-1)
    c2.destroy()

    assert.ok(reducedDelay > normalDelay, `reduced motion delay (${reducedDelay}) must be slower than normal (${normalDelay})`)
  } finally {
    globalThis.setTimeout = origSetTimeout
    globalThis.clearTimeout = origClearTimeout
  }

  delete globalThis.document
})

test('Wave 10 audit regressions: all 8 visual and algorithmic fixes verified', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const collectNodes = (node, out = []) => {
    out.push(node)
    for (const ch of node.children ?? []) collectNodes(ch, out)
    return out
  }

  // 1. DSU stale pathB reproducer: pathB must observe live compressed parent[]
  const dsuViz = createVisualizer('dsu_disjoint_set_union.md')
  const dsuRepro = dsuViz.parse('8: U 0 1, U 2 3, U 0 2, U 4 5, U 6 7, U 4 6, U 0 4, U 7 6')
  assert.ok(dsuRepro)
  const dsuRes = dsuViz.build(dsuRepro)
  assert.equal(dsuRes.compressions, 2, 'expected exactly 2 path compressions, not phantom double-count')
  const compressFrames = dsuRes.frames.filter(f => f.phase === 'compress')
  assert.equal(compressFrames.length, 1, 'expected exactly 1 compression frame for U(7, 6)')
  for (const cf of compressFrames) {
    assert.equal(cf.oldEdges.length, cf.flatEdges.length)
    for (let i = 0; i < cf.oldEdges.length; i++) {
      assert.notDeepEqual(cf.oldEdges[i], cf.flatEdges[i], 'phantom self-flattening edge detected')
    }
  }

  // 2. Euler paths: vertex 0 degree badge stays clear of top header (badgeY >= 28) on presets & 6-7 node graphs
  const eulerViz = createVisualizer('euler_paths.md')
  const eulerCases = [
    ...eulerViz.presets,
    eulerViz.parse('7: 0-1 1-2 2-3 3-4 4-5 5-6 6-0')
  ]
  for (const preset of eulerCases) {
    const res = eulerViz.build(preset)
    const stage = makeElement('svg')
    eulerViz.render(stage, res.frames[0], { width: 400, hit: eulerViz })
    const nodes = collectNodes(stage)
    const badges = nodes.filter(el => el.tagName === 'text' && /^d=\d+$/.test(el.textContent))
    assert.equal(badges.length, preset.n)
    const minBadgeY = Math.min(...badges.map(b => Number(b.getAttribute('y'))))
    assert.ok(minBadgeY >= 28, `Euler vertex 0 degree badge y=${minBadgeY} collided with header`)
  }

  // 3. Centroid decomposition: 10-node chain and 10-node star have zero circle overlaps on both panes
  const centViz = createVisualizer('centroid_decomposition.md')
  const assertNoCircleOverlap = (stage, labelName) => {
    const circles = collectNodes(stage).filter(el => el.tagName === 'circle')
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) {
        const dx = Number(circles[i].getAttribute('cx')) - Number(circles[j].getAttribute('cx'))
        const dy = Number(circles[i].getAttribute('cy')) - Number(circles[j].getAttribute('cy'))
        const minD = Number(circles[i].getAttribute('r')) + Number(circles[j].getAttribute('r'))
        assert.ok(Math.hypot(dx, dy) >= minD + 2, `${labelName}: circles ${i} and ${j} overlap (d=${Math.hypot(dx, dy).toFixed(1)} < ${minD + 2})`)
      }
    }
  }
  for (const [desc, str] of [
    ['centroid 10-node chain', '-1 0 1 2 3 4 5 6 7 8'],
    ['centroid 10-node star', '-1 0 0 0 0 0 0 0 0 0']
  ]) {
    const parsed = centViz.parse(str)
    assert.ok(parsed, 'failed to parse ' + desc)
    const res = centViz.build(parsed)
    const stage = makeElement('svg')
    centViz.render(stage, res.frames.at(-1), { width: 400, hit: centViz })
    assertNoCircleOverlap(stage, desc)
  }

  // 4. Bridges & APs: back-edge curves inward toward (cx, cy) and AP side chips anchor outward outside AP box
  const tarjanViz = createVisualizer('bridges_and_articulation_points.md')
  const tarjanRes = tarjanViz.build(tarjanViz.presets[0])
  const tarjanDone = makeElement('svg')
  const tarjanSize = tarjanViz.render(tarjanDone, tarjanRes.frames.at(-1), { width: 400, hit: tarjanViz })
  assert.ok(tarjanSize.width >= 500)
  const tarjanNodes = collectNodes(tarjanDone)
  const tCx = tarjanSize.width / 2
  const tCy = 116
  const backPaths = tarjanNodes.filter(el => el.tagName === 'path' && el.getAttribute('stroke-dasharray') === '4 3')
  assert.ok(backPaths.length >= 1)
  for (const p of backPaths) {
    const m = (p.getAttribute('d') ?? '').match(/M\s+([-\d.]+)\s+([-\d.]+)\s+Q\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/)
    assert.ok(m)
    const [, sx, sy, qx, qy, ex, ey] = m.map(Number)
    const mx = (sx + ex) / 2
    const my = (sy + ey) / 2
    const dIn = Math.hypot(qx - tCx, qy - tCy)
    const dOut = Math.hypot((2 * mx - qx) - tCx, (2 * my - qy) - tCy)
    assert.ok(dIn <= dOut, 'back-edge Bezier control point must curve inward toward graph center')
  }
  const apTexts = tarjanNodes.filter(el => el.tagName === 'text' && el.textContent.includes('AP'))
  assert.ok(apTexts.length >= 1)
  for (const t of apTexts) {
    const x = Number(t.getAttribute('x'))
    const anchor = t.getAttribute('text-anchor')
    if (x > tCx + 20) assert.equal(anchor, 'start')
    else if (x < tCx - 20) assert.equal(anchor, 'end')
  }

  // 5. Tree hashing: 8-node chain has yGap >= 38 and zero circle/hash overlaps
  const thViz = createVisualizer('set_and_tree_hashing.md')
  const thChain = thViz.parse('-1 0 1 2 3 4 5 6 | -1 0 1 2 3 4 5 6')
  assert.ok(thChain)
  const thRes = thViz.build(thChain)
  const thStage = makeElement('svg')
  const thSize = thViz.render(thStage, thRes.frames.at(-1), { width: 400, hit: thViz })
  assertNoCircleOverlap(thStage, 'tree hash 8-node chain')
  assert.ok(thSize.height >= 340, 'tree hash height must grow dynamically for 8-node chain')

  // 6. Offline dynamic connectivity: crowded bucket truncates with +k and never clips x < 0
  const odcViz = createVisualizer('offline_dynamic_connectivity.md')
  const crowded = odcViz.parse('5: 0-1@0..0 1-2@0..0 2-3@0..0 3-4@0..0 0-4@0..0 1-3@0..0')
  assert.ok(crowded)
  const odcRes = odcViz.build(crowded)
  const odcStage = makeElement('svg')
  odcViz.render(odcStage, odcRes.frames[0], { width: 400, hit: odcViz })
  const odcEls = collectNodes(odcStage)
  const leafTag = odcEls.find(el => el.tagName === 'text' && el.textContent.includes('+4'))
  assert.ok(leafTag, 'expected crowded leaf bucket to truncate with +4 overflow')
  for (const r of odcEls.filter(el => el.tagName === 'rect')) {
    assert.ok(Number(r.getAttribute('x')) >= 0, 'negative rect x in offline dynamic connectivity')
  }

  // 7. Divisor block sums: shortened 'add:' label, wider 3rd stat box, no dead is-bright cell class
  const divViz = createVisualizer('divisor_block_sums.md')
  const divRes = divViz.build({ n: 30 })
  const divStage = makeElement('svg')
  divViz.render(divStage, divRes.frames[1], { width: 400, hit: divViz })
  const divEls = collectNodes(divStage)
  const addText = divEls.find(el => el.tagName === 'text' && el.textContent.startsWith('add: '))
  assert.ok(addText, 'expected shortened add: stat box in divisor_block_sums')
  assert.ok(!divEls.some(el => el.tagName === 'text' && el.textContent.startsWith('contrib:')), 'stale contrib: label still present')
  assert.ok(!divEls.some(el => (el.getAttribute?.('class') ?? '').includes('viz-cell is-bright')), 'dead viz-cell is-bright class found')

  // 8. Matrix exponentiation: k=40 done frame splits F(40)= across 2 lines and drops dead viz-label is-active
  const matViz = createVisualizer('matrix_exponentiation.md')
  const matRes = matViz.build({ k: 40 })
  for (const frame of matRes.frames) {
    const st = makeElement('svg')
    matViz.render(st, frame, { width: 400, hit: matViz })
    const els = collectNodes(st)
    assert.ok(!els.some(el => (el.getAttribute?.('class') ?? '').includes('viz-label is-active')), 'dead viz-label is-active class found')
  }
  const matDone = makeElement('svg')
  matViz.render(matDone, matRes.frames.at(-1), { width: 400, hit: matViz })
  const matTexts = collectNodes(matDone).filter(el => el.tagName === 'text').map(el => el.textContent)
  assert.ok(matTexts.includes('F(40) ='), 'expected line 1 "F(40) =" on done frame')
  assert.ok(matTexts.includes('102334155'), 'expected line 2 "102334155" on done frame')

  delete globalThis.document
})

test('Batch 6 lesson visualizers: algorithmic oracles for all 10 new visualizers and ordered_set_pbds alias', () => {
  // 1. binary_search_templates
  const bs = createVisualizer('binary_search_templates.md')
  for (const preset of bs.presets) {
    const res = bs.build(preset)
    const expected = preset.values.findIndex(v => v >= preset.target)
    assert.equal(res.answer, expected)
  }
  const bsCustom = bs.parse('-5 0 3 3 8 12 | 3')
  assert.equal(bs.build(bsCustom).answer, 2)
  assert.equal(bs.parse('5 2 8 | 3'), undefined) // rejects unsorted

  // 2. sliding_window_templates
  const sw = createVisualizer('sliding_window_templates.md')
  const bruteMaxLen = (vals, k) => {
    let best = 0
    for (let i = 0; i < vals.length; i++) {
      let s = 0
      for (let j = i; j < vals.length; j++) {
        s += vals[j]
        if (s <= k) best = Math.max(best, j - i + 1)
      }
    }
    return best
  }
  for (const preset of sw.presets) {
    const res = sw.build(preset)
    assert.equal(res.bestLen, bruteMaxLen(preset.values, preset.budget))
  }
  const swCustom = sw.parse('5 1 2 1 1 6 | 5')
  assert.equal(sw.build(swCustom).bestLen, 4)
  assert.equal(sw.parse('1 2 | 3'), undefined)

  // 3. sorting_and_custom_keys (Coordinate Compression)
  const cc = createVisualizer('sorting_and_custom_keys.md')
  for (const preset of cc.presets) {
    const res = cc.build(preset)
    const expUnique = [...new Set(preset.values)].sort((a, b) => a - b)
    assert.deepEqual(res.unique, expUnique)
    assert.deepEqual(res.ranks.map(r => res.unique[r]), preset.values)
    for (let i = 0; i < preset.values.length; i++) {
      for (let j = 0; j < preset.values.length; j++) {
        assert.equal(Math.sign(preset.values[i] - preset.values[j]), Math.sign(res.ranks[i] - res.ranks[j]))
      }
    }
  }
  assert.deepEqual(cc.build(cc.parse('1000 42 1000 99999 42')).ranks, [1, 0, 1, 2, 0])
  assert.equal(cc.parse('1 2'), undefined)

  // 4. greedy_templates (Interval Scheduling)
  const gr = createVisualizer('greedy_templates.md')
  const bruteMaxIntervals = ivs => {
    let best = 0
    const m = ivs.length
    for (let mask = 0; mask < (1 << m); mask++) {
      const picked = []
      for (let i = 0; i < m; i++) if (mask & (1 << i)) picked.push(ivs[i])
      picked.sort((a, b) => a[0] - b[0] || a[1] - b[1])
      let ok = true
      for (let i = 1; i < picked.length; i++) if (picked[i][0] < picked[i - 1][1]) ok = false
      if (ok && picked.length > best) best = picked.length
    }
    return best
  }
  for (const preset of gr.presets) {
    const res = gr.build(preset)
    assert.equal(res.count, bruteMaxIntervals(preset.intervals))
    for (let i = 1; i < res.chosen.length; i++) {
      assert.ok(res.chosen[i][0] >= res.chosen[i - 1][1], 'chosen intervals must not overlap')
    }
  }
  const grCustom = gr.parse('0-3 2-5 3-6 6-9 5-10')
  assert.equal(gr.build(grCustom).count, bruteMaxIntervals(grCustom.intervals))
  assert.equal(gr.parse('5-3 1-2'), undefined)

  // 5. ordered_set_python + ordered_set_pbds alias
  const os = createVisualizer('ordered_set_python.md')
  assert.equal(LESSON_ALIASES.ordered_set_pbds, 'ordered_set_python')
  assert.equal(createVisualizer('ordered_set_pbds'), os)
  assert.equal(createVisualizer('ordered_set_pbds.md'), os)
  assert.equal(createVisualizer('ORDERED_SET_PBDS.MD'), os)
  assert.equal(createVisualizer('05_Data_Structures/ordered_set_pbds.md'), os)
  const simOrderedSet = ops => {
    const s = new Set()
    const ans = []
    for (const [k, a] of ops) {
      if (k === 'I') s.add(a)
      else if (k === 'E') s.delete(a)
      else if (k === 'O') ans.push({ op: 'O', arg: a, result: [...s].filter(v => v < a).length })
      else if (k === 'F') {
        const sorted = [...s].sort((x, y) => x - y)
        ans.push({ op: 'F', arg: a, result: a < sorted.length ? sorted[a] : null })
      }
    }
    return { finalSet: [...s].sort((x, y) => x - y), answers: ans }
  }
  for (const preset of os.presets) {
    const res = os.build(preset)
    const exp = simOrderedSet(preset.ops)
    assert.deepEqual(res.finalSet, exp.finalSet)
    assert.deepEqual(res.answers, exp.answers)
  }
  const osCustom = os.parse('I 20, I 5, I 15, O 15, F 2, E 5, F 0')
  assert.deepEqual(os.build(osCustom).answers, simOrderedSet(osCustom.ops).answers)
  assert.equal(os.parse('I 5, F -1'), undefined)

  // 6. 01_knapsack_and_subsets
  const kn = createVisualizer('01_knapsack_and_subsets.md')
  const bruteKnap = ({ capacity, items }) => {
    let best = 0
    for (let mask = 0; mask < (1 << items.length); mask++) {
      let w = 0
      let v = 0
      items.forEach(([wt, val], i) => { if (mask & (1 << i)) { w += wt; v += val } })
      if (w <= capacity) best = Math.max(best, v)
    }
    return best
  }
  for (const preset of kn.presets) {
    assert.equal(kn.build(preset).best, bruteKnap(preset))
  }
  const knCustom = kn.parse('W=7 | 3:4 4:5 2:3 5:7')
  assert.equal(kn.build(knCustom).best, 10)
  assert.equal(kn.parse('2 | 1:5 2:6'), undefined)

  // 7. grid_and_paths_dp
  const gp = createVisualizer('grid_and_paths_dp.md')
  const bruteGrid = grid => {
    const R = grid.length
    const C = grid[0].length
    const memo = Array.from({ length: R }, () => new Array(C).fill(-1))
    const dfs = (r, c) => {
      if (r < 0 || c < 0 || grid[r][c] === 1) return 0
      if (r === 0 && c === 0) return 1
      if (memo[r][c] !== -1) return memo[r][c]
      return (memo[r][c] = dfs(r - 1, c) + dfs(r, c - 1))
    }
    return dfs(R - 1, C - 1)
  }
  for (const preset of gp.presets) {
    assert.equal(gp.build(preset).answer, bruteGrid(preset.grid))
  }
  const gpCustom = gp.parse('... / .#. / ...')
  assert.equal(gp.build(gpCustom).answer, 2)
  assert.equal(gp.parse('.. / ...'), undefined)

  // 8. tree_dp (Max Weight Independent Set)
  const td = createVisualizer('tree_dp.md')
  const bruteMwis = (parent, weights) => {
    const n = parent.length
    let best = 0
    for (let mask = 0; mask < (1 << n); mask++) {
      let ok = true
      let sum = 0
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i)) {
          sum += weights[i]
          if (parent[i] >= 0 && (mask & (1 << parent[i]))) { ok = false; break }
        }
      }
      if (ok && sum > best) best = sum
    }
    return best
  }
  for (const preset of td.presets) {
    const res = td.build(preset)
    assert.equal(res.best, bruteMwis(preset.parent, preset.weights))
    const chosenSet = new Set(res.chosen)
    let sum = 0
    for (const u of res.chosen) {
      sum += preset.weights[u]
      assert.ok(!chosenSet.has(preset.parent[u]), 'adjacent vertices chosen in independent set')
    }
    assert.equal(sum, res.best)
  }
  const tdCustom = td.parse('-1 0 0 1 2 | 10 4 5 8 7')
  assert.equal(td.build(tdCustom).best, bruteMwis(tdCustom.parent, tdCustom.weights))
  assert.equal(td.parse('-1 0 0 | 5 4'), undefined)

  // 9. graph_traversal_bfs_dfs (BFS Shortest-Hop Layers)
  const bfs = createVisualizer('graph_traversal_bfs_dfs.md')
  const floydUnweighted = (n, edges, s) => {
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : 1e9)))
    for (const [u, v] of edges) { d[u][v] = 1; d[v][u] = 1 }
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j]
    return d[s].map(v => (v >= 1e9 ? -1 : v))
  }
  for (const preset of bfs.presets) {
    const res = bfs.build(preset)
    assert.deepEqual(res.dist, floydUnweighted(preset.n, preset.edges, preset.start))
    // Order must be non-decreasing in BFS hop distance
    const orderD = res.order.map(u => res.dist[u])
    assert.deepEqual(orderD, [...orderD].sort((a, b) => a - b))
  }
  const bfsCustom = bfs.parse('5: 0-1 1-2 2-3 0-4')
  assert.deepEqual(bfs.build(bfsCustom).dist, [0, 1, 2, 3, 1])
  assert.equal(bfs.parse('2: 0-1'), undefined)

  // 10. shortest_path_bellman_floyd (Bellman-Ford & Negative Cycle Check)
  const bf = createVisualizer('shortest_path_bellman_floyd.md')
  const oracleBf = ({ n, start = 0, edges }) => {
    const INF = 1e9
    const d = new Array(n).fill(INF)
    d[start] = 0
    for (let p = 0; p < n - 1; p++) {
      for (const [u, v, w] of edges) {
        if (d[u] < INF && d[u] + w < d[v]) d[v] = d[u] + w
      }
    }
    let neg = false
    for (const [u, v, w] of edges) {
      if (d[u] < INF && d[u] + w < d[v]) neg = true
    }
    return { dist: d.map(x => (x >= INF ? null : x)), hasNegativeCycle: neg }
  }
  for (const preset of bf.presets) {
    const res = bf.build(preset)
    const exp = oracleBf(preset)
    assert.equal(res.hasNegativeCycle, exp.hasNegativeCycle)
    if (!exp.hasNegativeCycle) assert.deepEqual(res.dist, exp.dist)
  }
  assert.equal(bf.build(bf.presets[0]).hasNegativeCycle, false)
  assert.deepEqual(bf.build(bf.presets[0]).dist, [0, 2, 7, -2, 4])
  assert.equal(bf.build(bf.presets[2]).hasNegativeCycle, true)
  const bfCustom = bf.parse('4: 0->1:5 0->2:4 2->1:-3 1->3:2')
  assert.deepEqual(bf.build(bfCustom).dist, [0, 1, 4, 3])
  const bfNeg = bf.parse('3: 0->1:1 1->2:-3 2->1:1')
  assert.equal(bf.build(bfNeg).hasNegativeCycle, true)
  assert.equal(bf.parse('2: 0->1:5'), undefined)
})

test('Batch 7 lesson visualizers: algorithmic oracles for all 10 final visualizers', () => {
  // 1. tree_basics_and_euler_tour
  const et = createVisualizer('tree_basics_and_euler_tour.md')
  const verifyEulerTour = preset => {
    const res = et.build(preset)
    const n = preset.parent.length
    const children = Array.from({ length: n }, () => [])
    for (let i = 1; i < n; i++) children[preset.parent[i]].push(i)
    const subtreeOf = u => {
      const out = [u]
      for (const c of children[u]) out.push(...subtreeOf(c))
      return out.sort((a, b) => a - b)
    }
    assert.equal(res.tour.length, n)
    assert.deepEqual([...res.tour].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i))
    for (let u = 0; u < n; u++) {
      const expected = subtreeOf(u)
      assert.equal(res.tout[u] - res.tin[u] + 1, expected.length)
      const slice = res.tour.slice(res.tin[u], res.tout[u] + 1).sort((a, b) => a - b)
      assert.deepEqual(slice, expected, 'subtree of ' + u + ' not contiguous in tour[]')
    }
    assert.deepEqual(res.subtreeNodes, subtreeOf(preset.query))
  }
  for (const preset of et.presets) verifyEulerTour(preset)
  const etCustom = et.parse('-1 0 0 1 2 2 | 2')
  assert.ok(etCustom)
  verifyEulerTour(etCustom)
  assert.equal(et.parse('0 0 1 | 1'), undefined)
  assert.equal(et.parse('-1 0 0 | 5'), undefined)

  // 2. gcd_extended_euclidean
  const eg = createVisualizer('gcd_extended_euclidean.md')
  const oracleGcd = (a, b) => (b === 0 ? a : oracleGcd(b, a % b))
  const verifyExtGcd = preset => {
    const res = eg.build(preset)
    const g = oracleGcd(preset.a, preset.b)
    assert.equal(res.gcd, g)
    assert.equal(preset.a * res.x + preset.b * res.y, g)
    for (const row of res.rows) {
      assert.equal(row.a * row.x + row.b * row.y, g, 'Bezout invariant broken on row ' + JSON.stringify(row))
    }
  }
  for (const preset of eg.presets) verifyExtGcd(preset)
  for (const text of ['48 18', '101 37', '24 24', '15 42']) {
    const parsed = eg.parse(text)
    assert.ok(parsed, 'failed to parse extgcd: ' + text)
    verifyExtGcd(parsed)
  }
  assert.equal(eg.parse('0 5'), undefined)
  assert.equal(eg.parse('300 18'), undefined)

  // 3. primes_and_sieve
  const sv = createVisualizer('primes_and_sieve.md')
  const isPrimeOracle = x => {
    if (x < 2) return false
    for (let d = 2; d * d <= x; d++) if (x % d === 0) return false
    return true
  }
  const expectedPrimes = n => Array.from({ length: n - 1 }, (_, i) => i + 2).filter(isPrimeOracle)
  for (const preset of sv.presets) {
    assert.deepEqual(sv.build(preset).primes, expectedPrimes(preset.n))
  }
  for (const n of [10, 17, 29, 36]) {
    const parsed = sv.parse('n=' + n)
    assert.deepEqual(sv.build(parsed).primes, expectedPrimes(n))
  }
  assert.equal(sv.parse('9'), undefined)
  assert.equal(sv.parse('37'), undefined)

  // 4. modular_arithmetic_and_combinatorics (Binary Exponentiation)
  const bp = createVisualizer('modular_arithmetic_and_combinatorics.md')
  const bigModPow = (a, b, m) => {
    let r = 1n % BigInt(m)
    let x = BigInt(a) % BigInt(m)
    let e = BigInt(b)
    const mod = BigInt(m)
    while (e > 0n) {
      if (e & 1n) r = (r * x) % mod
      x = (x * x) % mod
      e >>= 1n
    }
    return Number(r)
  }
  for (const preset of bp.presets) {
    assert.equal(bp.build(preset).answer, bigModPow(preset.a, preset.b, preset.m))
  }
  for (const text of ['5^0 mod 7', '12 25 97', '999^1023 mod 1009']) {
    const parsed = bp.parse(text)
    assert.ok(parsed, 'failed to parse binpow: ' + text)
    assert.equal(bp.build(parsed).answer, bigModPow(parsed.a, parsed.b, parsed.m))
  }
  assert.equal(bp.parse('2 5 1'), undefined)
  assert.equal(bp.parse('2 2000 10'), undefined)

  // 5. bitwise_operations (Submask Enumeration)
  const bw = createVisualizer('bitwise_operations.md')
  const verifySubmasks = preset => {
    const res = bw.build(preset)
    const pop = preset.mask.toString(2).replace(/0/g, '').length
    assert.equal(res.popcount, pop)
    assert.equal(res.submasks.length, (1 << pop) - 1)
    assert.equal(res.totalWithEmpty, 1 << pop)
    assert.equal(new Set(res.submasks).size, res.submasks.length)
    for (let i = 0; i < res.submasks.length; i++) {
      const sub = res.submasks[i]
      assert.ok(sub > 0 && (sub & preset.mask) === sub, 'submask touched zero bit of mask')
      if (i > 0) assert.ok(res.submasks[i] < res.submasks[i - 1], 'submasks must strictly decrease')
    }
  }
  for (const preset of bw.presets) verifySubmasks(preset)
  for (const text of ['0b10110', '15', '42', '1001b']) {
    const parsed = bw.parse(text)
    assert.ok(parsed, 'failed to parse bitwise mask: ' + text)
    verifySubmasks(parsed)
  }
  assert.equal(bw.parse('0'), undefined)
  assert.equal(bw.parse('31'), undefined) // popcount 5 rejected to keep frame count crisp

  // 6. chinese_remainder_and_lucas (CRT Lifting)
  const crt = createVisualizer('chinese_remainder_and_lucas.md')
  const verifyCrt = preset => {
    const res = crt.build(preset)
    const sols = []
    for (let x = 0; x < res.lcm; x++) {
      if (x % preset.m1 === ((preset.r1 % preset.m1) + preset.m1) % preset.m1 &&
          x % preset.m2 === ((preset.r2 % preset.m2) + preset.m2) % preset.m2) {
        sols.push(x)
      }
    }
    if (sols.length === 0) {
      assert.equal(res.solvable, false)
      assert.equal(res.solution, null)
    } else {
      assert.equal(sols.length, 1)
      assert.equal(res.solvable, true)
      assert.equal(res.solution, sols[0])
    }
  }
  for (const preset of crt.presets) verifyCrt(preset)
  assert.equal(crt.build(crt.presets[0]).solution, 8)
  assert.equal(crt.build(crt.presets[1]).solution, 9)
  assert.equal(crt.build(crt.presets[2]).solvable, false)
  for (const text of ['1 3 | 4 7', '2 6 | 5 9', '1 6 | 2 9']) {
    const parsed = crt.parse(text)
    assert.ok(parsed, 'failed to parse crt: ' + text)
    verifyCrt(parsed)
  }
  assert.equal(crt.parse('1 11 | 2 12'), undefined) // lcm 132 > 36

  // 7. floating_point_and_randomness (Freivalds)
  const fr = createVisualizer('floating_point_and_randomness.md')
  const mv3 = (M, vec) => M.map(row => row[0] * vec[0] + row[1] * vec[1] + row[2] * vec[2])
  const verifyFreivalds = preset => {
    const res = fr.build(preset)
    const expV = mv3(preset.B, preset.r)
    const expU = mv3(preset.A, expV)
    const expW = mv3(preset.C, preset.r)
    const expMis = [0, 1, 2].filter(i => expU[i] !== expW[i])
    assert.deepEqual(res.v, expV)
    assert.deepEqual(res.u, expU)
    assert.deepEqual(res.w, expW)
    assert.deepEqual(res.mismatchRows, expMis)
    assert.equal(res.matches, expMis.length === 0)
  }
  for (const preset of fr.presets) verifyFreivalds(preset)
  assert.equal(fr.build(fr.presets[0]).matches, false)
  assert.equal(fr.build(fr.presets[1]).matches, true)
  assert.equal(fr.build(fr.presets[2]).matches, false)
  const frValid = fr.parse('1 0 1 | 0 0 0')
  assert.equal(fr.build(frValid).matches, true)
  const frBad = fr.parse('1 0 1 | 2 0 3')
  assert.equal(fr.build(frBad).matches, false)
  assert.deepEqual(fr.build(frBad).mismatchRows, [2])
  assert.equal(fr.parse('1 2 0'), undefined)

  // 8. polynomial_rolling_hash
  const rh = createVisualizer('polynomial_rolling_hash.md')
  const oracleHash = (str, B, M) => {
    let h = 0
    for (const ch of str) h = (h * B + (ch.charCodeAt(0) - 96)) % M
    return h
  }
  for (const preset of rh.presets) {
    const res = rh.build(preset)
    const B = preset.base ?? 31
    const M = preset.mod ?? 1009
    const s1 = preset.text.slice(preset.q1[0], preset.q1[1] + 1)
    const s2 = preset.text.slice(preset.q2[0], preset.q2[1] + 1)
    assert.equal(res.h1, oracleHash(s1, B, M))
    assert.equal(res.h2, oracleHash(s2, B, M))
    assert.equal(res.equal, s1 === s2)
  }
  assert.equal(rh.build(rh.presets[0]).equal, true)
  assert.equal(rh.build(rh.presets[2]).equal, false)
  const rhCustom = rh.parse('banana | 1 3 | 3 5')
  assert.equal(rh.build(rhCustom).equal, true)
  assert.equal(rh.parse('banana | 0 2 | 3 4'), undefined) // mismatched lengths

  // 9. constructive_algorithms
  const ca = createVisualizer('constructive_algorithms.md')
  const verifyConstructive = n => {
    const res = ca.build({ n })
    if (n === 2 || n === 3) {
      assert.equal(res.possible, false)
      assert.equal(res.perm, null)
    } else {
      assert.equal(res.possible, true)
      assert.equal(res.perm.length, n)
      assert.deepEqual([...res.perm].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i + 1))
      for (let i = 1; i < n; i++) {
        assert.ok(Math.abs(res.perm[i] - res.perm[i - 1]) >= 2, 'adjacent diff < 2 for n=' + n)
      }
    }
  }
  for (const preset of ca.presets) verifyConstructive(preset.n)
  for (let n = 1; n <= 10; n++) verifyConstructive(n)
  assert.deepEqual(ca.parse('n=7'), { n: 7 })
  assert.equal(ca.parse('0'), undefined)
  assert.equal(ca.parse('11'), undefined)

  // 10. game_theory_nim
  const nm = createVisualizer('game_theory_nim.md')
  const verifyNim = preset => {
    const res = nm.build(preset)
    const expXor = preset.piles.reduce((a, b) => a ^ b, 0)
    assert.equal(res.nimSum, expXor)
    assert.equal(res.winning, expXor !== 0)
    if (expXor !== 0) {
      assert.ok(res.move, 'missing winning move')
      const { pileIndex, from, to } = res.move
      assert.equal(preset.piles[pileIndex], from)
      assert.ok(to >= 0 && to < from, 'winning move must strictly decrease chosen pile')
      assert.equal(res.afterPiles[pileIndex], to)
      assert.equal(res.afterPiles.reduce((a, b) => a ^ b, 0), 0, 'winning move must leave XOR === 0')
    } else {
      assert.equal(res.move, null)
      assert.deepEqual(res.afterPiles, preset.piles)
    }
  }
  for (const preset of nm.presets) verifyNim(preset)
  assert.equal(nm.build(nm.presets[0]).winning, true)
  assert.equal(nm.build(nm.presets[2]).winning, false)
  verifyNim(nm.parse('7 11 13 2'))
  verifyNim(nm.parse('6 6 9 9'))
  assert.equal(nm.parse('5'), undefined)
  assert.equal(nm.parse('1 16'), undefined)
})

test('total visualizer count reaches 69 (12 chapter + 57 lesson = 100% of algorithmic lessons) with zero emojis, zero rx, zero dead CSS classes, and in-bounds SVG', async () => {
  assert.equal(Object.keys(VISUALIZERS).length, 12)
  assert.equal(lessonVisualizerIds.length, 57)
  assert.equal(Object.keys(VISUALIZERS).length + lessonVisualizerIds.length, 69)

  // 100% of algorithmic lessons across Chapters 01-11 excluding fast_io_and_templates have a visualizer in both courses
  for (const file of ['course.json', 'course-cpp.json']) {
    const course = JSON.parse(await readFile(new URL('../dist/' + file, import.meta.url), 'utf8'))
    const algoNotes = course
      .filter(ch => /^(0[1-9]|1[0-1])_/.test(ch.id))
      .flatMap(ch => ch.notes.filter(n => n.taught && n.name !== 'fast_io_and_templates.md').map(n => ch.id + '/' + n.name))
    assert.equal(algoNotes.length, 57, file + ' should have 57 algorithmic lessons across Chapters 01-11')
    for (const full of algoNotes) {
      const name = full.split('/').pop()
      assert.ok(createVisualizer(name), file + ': missing visualizer for algorithmic lesson ' + full)
    }
  }

  // Strict invariants:
  // - ALL 69 visualizers + extras: zero emojis (title/summary/explain/SVG text) and zero rx=
  // - ALL 57 lesson visualizers: zero out-of-bounds rects, circles, or text
  // - ALL 10 Batch 7 visualizers: zero dead CSS classes and zero circle overlaps
  const emojiRe = /\p{Extended_Pictographic}/u
  const validClasses = new Set([
    'viz-cell', 'viz-rect', 'viz-text', 'viz-label', 'viz-node', 'viz-edge', 'viz-bar', 'viz-outline', 'viz-svg',
    'is-alt', 'is-window', 'is-good', 'is-active', 'is-bad', 'is-dim', 'is-wall', 'is-one', 'is-zero',
    'is-muted', 'is-bright', 'is-left', 'is-right'
  ])
  const validCellMods = new Set(['is-alt', 'is-window', 'is-good', 'is-active', 'is-bad', 'is-dim', 'is-wall', 'is-one', 'is-zero'])
  const validLabelMods = new Set(['is-muted', 'is-bright', 'is-good', 'is-bad', 'is-left', 'is-right'])
  const validNodeMods = new Set(['is-good', 'is-active'])
  const lessonStemSet = new Set(lessonVisualizerIds)
  const batch7Stems = new Set([
    'tree_basics_and_euler_tour', 'gcd_extended_euclidean', 'primes_and_sieve',
    'modular_arithmetic_and_combinatorics', 'bitwise_operations', 'chinese_remainder_and_lucas',
    'floating_point_and_randomness', 'polynomial_rolling_hash', 'constructive_algorithms', 'game_theory_nim'
  ])

  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const collectNodes = (node, out = []) => {
    out.push(node)
    for (const ch of node.children ?? []) collectNodes(ch, out)
    return out
  }

  const allEntries = [
    ...Object.entries(VISUALIZERS),
    ...Object.entries(VISUALIZERS).flatMap(([k, v]) => Object.entries(v.extra ?? {}).map(([ek, ev]) => [k + '/' + ek, ev])),
    ...lessonVisualizerIds.map(stem => [stem, LESSON_VISUALIZERS[stem]])
  ]

  for (const [id, hit] of allEntries) {
    assert.ok(!emojiRe.test(hit.title), 'emoji found in title for ' + id)
    assert.ok(!emojiRe.test(hit.summary), 'emoji found in summary for ' + id)
    for (const preset of hit.presets) {
      for (const frame of hit.build(preset).frames) {
        assert.ok(!emojiRe.test(frame.explain), 'emoji found in explain for ' + id)
        const stage = makeElement('svg')
        const size = hit.render(stage, frame, { width: 400, hit })
        const nodes = collectNodes(stage)
        for (const el of nodes) {
          assert.equal(el.getAttribute?.('rx'), undefined, 'forbidden rx= found in ' + id)
          if (el.textContent) assert.ok(!emojiRe.test(el.textContent), 'emoji found in SVG text for ' + id + ': ' + el.textContent)
          if (batch7Stems.has(id)) {
            const clsStr = el.getAttribute?.('class') ?? ''
            if (clsStr) {
              const tokens = clsStr.trim().split(/\s+/).filter(Boolean)
              for (const t of tokens) {
                assert.ok(validClasses.has(t), 'dead CSS class "' + t + '" in ' + id)
              }
              if (tokens.includes('viz-cell')) {
                for (const t of tokens) if (t !== 'viz-cell') assert.ok(validCellMods.has(t), 'dead viz-cell modifier "' + t + '" in ' + id)
              }
              if (tokens.includes('viz-label')) {
                for (const t of tokens) if (t !== 'viz-label') assert.ok(validLabelMods.has(t), 'dead viz-label modifier "' + t + '" in ' + id)
              }
              if (tokens.includes('viz-node')) {
                for (const t of tokens) if (t !== 'viz-node') assert.ok(validNodeMods.has(t), 'dead viz-node modifier "' + t + '" in ' + id)
              }
            }
          }
          if (lessonStemSet.has(id)) {
            if (el.tagName === 'rect') {
              const x = Number(el.getAttribute('x'))
              const y = Number(el.getAttribute('y'))
              const w = Number(el.getAttribute('width'))
              const h = Number(el.getAttribute('height'))
              assert.ok(x >= 0 && y >= 0 && x + w <= size.width && y + h <= size.height,
                `out-of-bounds rect (${x},${y},${w},${h}) in ${id} viewBox ${size.width}x${size.height}`)
            } else if (el.tagName === 'circle') {
              const cx = Number(el.getAttribute('cx'))
              const cy = Number(el.getAttribute('cy'))
              const r = Number(el.getAttribute('r'))
              assert.ok(cx - r >= 0 && cy - r >= 0 && cx + r <= size.width && cy + r <= size.height,
                `out-of-bounds circle (${cx},${cy},r=${r}) in ${id} viewBox ${size.width}x${size.height}`)
            } else if (el.tagName === 'text') {
              const tx = Number(el.getAttribute('x'))
              const ty = Number(el.getAttribute('y'))
              assert.ok(tx >= 0 && tx <= size.width && ty >= 0 && ty <= size.height,
                `out-of-bounds text (${tx},${ty}) "${el.textContent}" in ${id} viewBox ${size.width}x${size.height}`)
            }
          }
        }
        // Check zero circle overlap on all Batch 7 tree/graph frames
        if (batch7Stems.has(id)) {
          const circles = nodes.filter(el => el.tagName === 'circle')
          for (let i = 0; i < circles.length; i++) {
            for (let j = i + 1; j < circles.length; j++) {
              const dx = Number(circles[i].getAttribute('cx')) - Number(circles[j].getAttribute('cx'))
              const dy = Number(circles[i].getAttribute('cy')) - Number(circles[j].getAttribute('cy'))
              const minD = Number(circles[i].getAttribute('r')) + Number(circles[j].getAttribute('r'))
              assert.ok(Math.hypot(dx, dy) >= minD + 2, id + ': circles overlap')
            }
          }
        }
      }
    }
  }

  // Stress-check Euler Tour layout on extreme 8-node chain and 8-node star
  const etViz = createVisualizer('tree_basics_and_euler_tour.md')
  for (const treeStr of ['-1 0 1 2 3 4 5 6 | 3', '-1 0 0 0 0 0 0 0 | 0']) {
    const parsed = etViz.parse(treeStr)
    assert.ok(parsed)
    const res = etViz.build(parsed)
    const st = makeElement('svg')
    const sz = etViz.render(st, res.frames.at(-1), { width: 400, hit: etViz })
    const circles = collectNodes(st).filter(el => el.tagName === 'circle')
    for (let i = 0; i < circles.length; i++) {
      const cx = Number(circles[i].getAttribute('cx'))
      const cy = Number(circles[i].getAttribute('cy'))
      const r = Number(circles[i].getAttribute('r'))
      assert.ok(cx - r >= 0 && cy - r >= 0 && cx + r <= sz.width && cy + r <= sz.height)
      for (let j = i + 1; j < circles.length; j++) {
        const d = Math.hypot(cx - Number(circles[j].getAttribute('cx')), cy - Number(circles[j].getAttribute('cy')))
        assert.ok(d >= 2 * r + 2, 'Euler tour extreme tree circle overlap: ' + treeStr)
      }
    }
  }

  delete globalThis.document
})

test('every frame of every lesson visualizer renders into an SVG and mounts cleanly', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  for (const stem of lessonVisualizerIds) {
    const hit = createVisualizer(stem)
    hit.presets.forEach((preset, presetIndex) => {
      for (const frame of buildFrames(hit, presetIndex).frames) {
        const stage = makeElement('svg')
        const size = hit.render(stage, frame, { width: 400, hit })
        assert.ok(size.width > 0 && size.height > 0, stem + ' rendered an empty stage')
        assert.ok(stage.children.length > 0, stem + ' rendered no shapes')
      }
    })
    const container = makeElement('div')
    const controller = mountVisualizer(container, hit)
    assert.ok(controller.total > 1, stem + ' mounted with too few frames')
    controller.go(controller.total - 1)
    assert.ok(controller.frame()?.explain, stem + ' missing final frame explanation')
    controller.destroy()
  }
  const container = makeElement('div')
  const controller = mountVisualizer(container, createVisualizer('segment_tree.md'))
  assert.ok(controller.total > 5)
  controller.go(controller.total - 1)
  assert.equal(controller.frame().answer, 19)
  controller.destroy()
  delete globalThis.document
})

test('Wave 13 regression: Batch 6-7 visualizer fixes, extreme inputs, and strict SVG bounds', () => {
  globalThis.document = { createElement: makeElement, createElementNS: (_, tag) => makeElement(tag) }
  globalThis.matchMedia = () => ({ matches: false })
  const emojiRe = /\p{Extended_Pictographic}/u
  const validClasses = new Set([
    'viz-cell', 'viz-rect', 'viz-text', 'viz-label', 'viz-node', 'viz-edge', 'viz-bar', 'viz-outline', 'viz-svg',
    'is-alt', 'is-window', 'is-good', 'is-active', 'is-bad', 'is-dim', 'is-wall', 'is-one', 'is-zero',
    'is-muted', 'is-bright', 'is-left', 'is-right'
  ])
  const collectNodes = (node, out = []) => {
    out.push(node)
    for (const ch of node.children ?? []) collectNodes(ch, out)
    return out
  }
  const renderFrameNodes = (viz, frame) => {
    const stage = makeElement('svg')
    const size = viz.render(stage, frame, { width: 400, hit: viz })
    return { size, nodes: collectNodes(stage) }
  }

  // 1. game_theory_nim: frame 1 SVG displays live partial frame.xorSum (0 for [3,4,5], 8 for [5,7,9]), not final XOR (2 / 11)
  const nim = createVisualizer('game_theory_nim.md')
  {
    const res0 = nim.build(nim.presets[0])
    assert.equal(res0.frames[1].xorSum, 0)
    const { nodes } = renderFrameNodes(nim, res0.frames[1])
    const texts = nodes.filter(el => el.tagName === 'text').map(el => el.textContent)
    assert.ok(texts.includes('XOR = 0'), 'Nim frame 1 should display partial XOR = 0, got: ' + texts.join(' | '))
    assert.ok(!texts.includes('XOR = 2'), 'Nim frame 1 must not display final XOR = 2 prematurely')

    const res1 = nim.build(nim.presets[1])
    assert.equal(res1.frames[1].xorSum, 8)
    const { nodes: nodes1 } = renderFrameNodes(nim, res1.frames[1])
    const texts1 = nodes1.filter(el => el.tagName === 'text').map(el => el.textContent)
    assert.ok(texts1.includes('XOR = 8'), 'Nim preset 1 frame 1 should display partial XOR = 8')
    assert.ok(!texts1.includes('XOR = 11'), 'Nim preset 1 frame 1 must not display final XOR = 11 prematurely')
  }

  // 2. primes_and_sieve: frame 0 SVG handles init cleanly (no 'p = done' or 'all p > √N prime')
  const sieve = createVisualizer('primes_and_sieve.md')
  {
    const res = sieve.build(sieve.presets[0])
    const { nodes: initNodes } = renderFrameNodes(sieve, res.frames[0])
    const initTexts = initNodes.filter(el => el.tagName === 'text').map(el => el.textContent)
    assert.ok(initTexts.includes('p = ready'), 'Sieve init frame should show p = ready')
    assert.ok(initTexts.includes('next: p = 2'), 'Sieve init frame should show next: p = 2')
    assert.ok(!initTexts.includes('p = done'), 'Sieve init frame must not show p = done')
    assert.ok(!initTexts.includes('all p > √N prime'), 'Sieve init frame must not show all p > √N prime')

    const { nodes: doneNodes } = renderFrameNodes(sieve, res.frames.at(-1))
    const doneTexts = doneNodes.filter(el => el.tagName === 'text').map(el => el.textContent)
    assert.ok(doneTexts.includes('p = done'))
    assert.ok(doneTexts.includes('all p > √N prime'))
  }

  // 3. ordered_set_python: preset[2] never emits '0..-1'; long sets summarize in done footer
  const oset = createVisualizer('ordered_set_python.md')
  {
    const res = oset.build(oset.presets[2])
    for (const frame of res.frames) {
      assert.ok(!frame.explain.includes('0..-1'), 'ordered_set_python emitted invalid range 0..-1: ' + frame.explain)
      const { nodes } = renderFrameNodes(oset, frame)
      for (const el of nodes) {
        assert.ok(!(el.textContent ?? '').includes('0..-1'), 'ordered_set_python SVG emitted 0..-1')
      }
    }
    const longParsed = oset.parse('I -99, I -88, I -77, I -66, I -55, I -44, I -33, I -22, I -11, I 99')
    assert.ok(longParsed)
    const longDone = oset.build(longParsed).frames.at(-1)
    const { nodes } = renderFrameNodes(oset, longDone)
    const footer = nodes.filter(el => el.tagName === 'text').at(-1).textContent
    assert.ok(footer.includes('…') && footer.includes('(10)'), 'long ordered set footer should summarize with ellipsis and count: ' + footer)
    assert.ok(footer.length <= 72, 'long ordered set footer too wide: ' + footer.length)
  }

  // 4. shortest_path_bellman_floyd: deduplicates parallel (u, v) edges keeping min weight & accurate early convergence
  const bf = createVisualizer('shortest_path_bellman_floyd.md')
  {
    const dedup = bf.parse('4: 0->1:7 0->1:2 0->1:5 1->2:3 2->3:1')
    assert.ok(dedup)
    assert.deepEqual(dedup.edges, [[0, 1, 2], [1, 2, 3], [2, 3, 1]])
    const earlyRes = bf.build(bf.presets[1])
    const doneFrame = earlyRes.frames.at(-1)
    assert.equal(doneFrame.pass, 2, 'preset[1] converges early on pass 2')
    assert.ok(doneFrame.explain.includes('Converged early on pass 2 — no negative cycle reachable.'),
      'early convergence explain inaccurate: ' + doneFrame.explain)
  }

  // 5. tree_dp: preset[1] (leaves === 2) uses centered labels below nodes, never rightward side-labels
  const tdp = createVisualizer('tree_dp.md')
  {
    const done1 = tdp.build(tdp.presets[1]).frames.at(-1)
    const { nodes } = renderFrameNodes(tdp, done1)
    const sideTexts = nodes.filter(el => el.tagName === 'text' && el.getAttribute('text-anchor') === 'start')
    assert.equal(sideTexts.length, 0, 'tree_dp with leaves >= 2 must not use rightward side-labels')
  }

  // 6. graph_traversal_bfs_dfs: widened 516px stage, 42px cells, concise header & <= 72 char footer
  const bfs = createVisualizer('graph_traversal_bfs_dfs.md')
  {
    const res = bfs.build(bfs.presets[0])
    const { size, nodes } = renderFrameNodes(bfs, res.frames[1])
    assert.equal(size.width, 516)
    const texts = nodes.filter(el => el.tagName === 'text').map(el => el.textContent)
    assert.ok(texts.includes('FIFO Queue Q[]'))
    const footer = texts.at(-1)
    assert.ok(footer.length <= 72, 'BFS footer exceeds 72 chars: ' + footer)
    const queueRects = nodes.filter(el => el.tagName === 'rect' && Number(el.getAttribute('width')) === 42)
    assert.ok(queueRects.length >= 1, 'BFS queue/order cells should be 42px wide')
  }

  // 7. sorting_and_custom_keys: 'unique' label never overlaps cell 0 on 7 distinct extreme values
  const coord = createVisualizer('sorting_and_custom_keys.md')
  {
    const parsed = coord.parse('-99999 -88888 -77777 -66666 -55555 -44444 -33333')
    assert.ok(parsed)
    const done = coord.build(parsed).frames.at(-1)
    const { nodes } = renderFrameNodes(coord, done)
    const uniqueLbl = nodes.find(el => el.tagName === 'text' && el.textContent === 'unique')
    const row2Rects = nodes.filter(el => el.tagName === 'rect' && Number(el.getAttribute('y')) === 86)
    assert.ok(uniqueLbl && row2Rects.length === 7)
    const minCellX = Math.min(...row2Rects.map(r => Number(r.getAttribute('x'))))
    assert.ok(Number(uniqueLbl.getAttribute('x')) <= minCellX - 10, 'unique label overlaps cell 0')
  }

  // 8. greedy_templates: right-edge [11,12] places to the left (text-anchor="end") and 7 intervals fit footer
  const greedy = createVisualizer('greedy_templates.md')
  {
    const parsed = greedy.parse('0-12 11-12')
    assert.ok(parsed)
    const done = greedy.build(parsed).frames.at(-1)
    const { nodes } = renderFrameNodes(greedy, done)
    const badge = nodes.find(el => el.tagName === 'text' && el.textContent === '[11,12]')
    assert.ok(badge, 'missing [11,12] badge')
    assert.equal(badge.getAttribute('text-anchor'), 'end', '[11,12] must anchor end to avoid right-edge clipping')

    const seven = greedy.parse('0-1 1-2 2-3 3-4 4-5 5-6 6-7')
    const done7 = greedy.build(seven).frames.at(-1)
    const { nodes: n7 } = renderFrameNodes(greedy, done7)
    const foot7 = n7.filter(el => el.tagName === 'text').at(-1).textContent
    assert.ok(foot7.length <= 56, '7-interval greedy footer too long: ' + foot7)
  }

  // 9. tree_basics_and_euler_tour: rightmost nodes on 2-leaf tree flip labels to text-anchor="end"
  const euler = createVisualizer('tree_basics_and_euler_tour.md')
  {
    const parsed = euler.parse('-1 0 0 1 2 3 4 5 | 2')
    assert.ok(parsed)
    const done = euler.build(parsed).frames.at(-1)
    const { size, nodes } = renderFrameNodes(euler, done)
    const sideLabels = nodes.filter(el => el.tagName === 'text' && /^\[/.test(el.textContent))
    const rightFlipped = sideLabels.filter(el => el.getAttribute('text-anchor') === 'end')
    assert.ok(rightFlipped.length >= 1, 'rightmost Euler tour nodes should flip side labels to text-anchor="end"')
    for (const lbl of sideLabels) {
      const tx = Number(lbl.getAttribute('x'))
      const anchor = lbl.getAttribute('text-anchor')
      if (anchor === 'start') assert.ok(tx + lbl.textContent.length * 6 <= size.width, 'start label clips right edge: ' + lbl.textContent)
      if (anchor === 'end') assert.ok(tx - lbl.textContent.length * 6 >= 0, 'end label clips left edge: ' + lbl.textContent)
    }
  }

  // 10. modular_arithmetic_and_combinatorics: wraps 10 factors cleanly for "1000 1023 9999"
  const binpow = createVisualizer('modular_arithmetic_and_combinatorics.md')
  {
    const parsed = binpow.parse('1000 1023 9999')
    assert.ok(parsed)
    const done = binpow.build(parsed).frames.at(-1)
    const { size, nodes } = renderFrameNodes(binpow, done)
    const facTexts = nodes.filter(el => el.tagName === 'text' && el.textContent.includes('2^0:'))
    assert.equal(facTexts.length, 1)
    assert.ok(facTexts[0].textContent.length <= 54, 'wrapped factor line too long: ' + facTexts[0].textContent)
    assert.ok(size.height >= 250, 'SVG height should grow for wrapped factor lines')
  }

  // 11. All 10 fixed visualizers + minor polish visualizers: strict bounds, zero rx=, zero emoji, zero dead classes
  // across every preset AND the audit's exact extreme inputs.
  const auditTargets = [
    ['tree_dp', ['-1 0 0 1 2 3 4 5 | 30 30 30 30 30 30 30 30']],
    ['game_theory_nim', ['15 14 13 12 11']],
    ['primes_and_sieve', ['36']],
    ['graph_traversal_bfs_dfs', ['8: 0-1 0-2 0-3 0-4 0-5 0-6 0-7']],
    ['modular_arithmetic_and_combinatorics', ['1000 1023 9999']],
    ['sorting_and_custom_keys', ['-99999 -88888 -77777 -66666 -55555 -44444 -33333']],
    ['greedy_templates', ['0-12 11-12', '0-1 1-2 2-3 3-4 4-5 5-6 6-7']],
    ['ordered_set_python', ['I -99, I -88, I -77, I -66, I -55, I -44, I -33, I -22, I -11, I 99']],
    ['tree_basics_and_euler_tour', ['-1 0 0 1 2 3 4 5 | 2']],
    ['01_knapsack_and_subsets', ['W=10 | 2:10 3:15 4:20 5:25 6:30']],
    ['shortest_path_bellman_floyd', ['4: 0->1:7 0->1:2 1->2:3 2->3:1']],
    ['polynomial_rolling_hash', ['abracadabra | 0 10 | 0 10']]
  ]

  for (const [stem, extras] of auditTargets) {
    const viz = createVisualizer(stem)
    const inputs = [...viz.presets, ...extras.map(text => {
      const parsed = viz.parse(text)
      assert.ok(parsed, 'failed to parse extreme input for ' + stem + ': ' + text)
      return parsed
    })]
    for (const preset of inputs) {
      for (const frame of viz.build(preset).frames) {
        assert.ok(!emojiRe.test(frame.explain), 'emoji in explain for ' + stem)
        const { size, nodes } = renderFrameNodes(viz, frame)
        for (const el of nodes) {
          assert.equal(el.getAttribute?.('rx'), undefined, 'forbidden rx= in ' + stem)
          if (el.textContent) assert.ok(!emojiRe.test(el.textContent), 'emoji in SVG text for ' + stem)
          const clsStr = el.getAttribute?.('class') ?? ''
          for (const t of clsStr.trim().split(/\s+/).filter(Boolean)) {
            assert.ok(validClasses.has(t), 'dead CSS class "' + t + '" in ' + stem)
          }
          if (el.tagName === 'rect') {
            const x = Number(el.getAttribute('x'))
            const y = Number(el.getAttribute('y'))
            const w = Number(el.getAttribute('width'))
            const h = Number(el.getAttribute('height'))
            assert.ok(x >= 0 && y >= 0 && x + w <= size.width && y + h <= size.height,
              `out-of-bounds rect (${x},${y},${w},${h}) in ${stem} ${size.width}x${size.height}`)
          } else if (el.tagName === 'circle') {
            const cx = Number(el.getAttribute('cx'))
            const cy = Number(el.getAttribute('cy'))
            const r = Number(el.getAttribute('r'))
            assert.ok(cx - r >= 0 && cy - r >= 0 && cx + r <= size.width && cy + r <= size.height,
              `out-of-bounds circle (${cx},${cy},r=${r}) in ${stem} ${size.width}x${size.height}`)
          } else if (el.tagName === 'text') {
            const tx = Number(el.getAttribute('x'))
            const ty = Number(el.getAttribute('y'))
            assert.ok(tx >= 0 && tx <= size.width && ty >= 0 && ty <= size.height,
              `out-of-bounds text (${tx},${ty}) "${el.textContent}" in ${stem} ${size.width}x${size.height}`)
          }
        }
      }
    }
  }

  delete globalThis.document
})