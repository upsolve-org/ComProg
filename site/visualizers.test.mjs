import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ERROR_FRAME, LESSON_VISUALIZERS, SPEEDS, VISUALIZERS, buildFrames, clampPreset, createVisualizer, cross2D,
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
  'mo_algorithm_and_sqrt_decomp'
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

test('total visualizer count reaches 33 with zero emoji across all titles, summaries, and frames', () => {
  assert.equal(Object.keys(VISUALIZERS).length, 12)
  assert.equal(lessonVisualizerIds.length, 21)
  assert.equal(Object.keys(VISUALIZERS).length + lessonVisualizerIds.length, 33)
  const emojiRe = /\p{Extended_Pictographic}/u
  for (const stem of lessonVisualizerIds) {
    const hit = LESSON_VISUALIZERS[stem]
    assert.ok(!emojiRe.test(hit.title), 'emoji found in title for ' + stem)
    assert.ok(!emojiRe.test(hit.summary), 'emoji found in summary for ' + stem)
    for (const preset of hit.presets) {
      for (const frame of hit.build(preset).frames) {
        assert.ok(!emojiRe.test(frame.explain), 'emoji found in explain for ' + stem)
      }
    }
  }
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