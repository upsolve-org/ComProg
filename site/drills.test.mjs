import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { chapterAssessments } from './assessments.mjs'
import { drillCases, drillSuites } from './drill-cases.mjs'
import { normalize } from '../judge/sandbox.mjs'
import { labs } from './labs.mjs'
import { recommendedByChapter } from './recommended.mjs'

const drills = Object.values(chapterAssessments).flat()
const built = await Promise.all(['course.json', 'course-cpp.json'].map(async name =>
  JSON.parse(await readFile(new URL('../dist/' + name, import.meta.url), 'utf8'))))

test('every written drill and recommended problem reaches both built courses', () => {
  for (const course of built) {
    const chapters = course.filter(chapter => chapter.lab)
    assert.equal(chapters.length, 12)
    assert.deepEqual(chapters.flatMap(chapter => chapter.assessments.map(drill => drill.id)), drills.map(drill => drill.id))
    for (const chapter of chapters) {
      assert.ok(chapter.assessments.length >= 2, chapter.id + ' needs at least two drills')
      assert.equal(chapter.recommended?.problems.length, recommendedByChapter[chapter.id].problems.length, chapter.id)
      for (const problem of chapter.recommended.problems) assert.notEqual(problem.name, problem.id, 'unknown problem ' + problem.id)
      for (const drill of chapter.assessments) {
        assert.ok(drill.starter?.trim(), drill.id + ' needs a starter')
        assert.ok(drill.afterNote === 'end' || chapter.notes.some(note => note.taught && note.name === drill.afterNote),
          drill.id + ' is placed after a missing lesson: ' + drill.afterNote)
      }
    }
  }
})

test('visible answers match the judge solvers', () => {
  for (const drill of drills.filter(item => drillSuites[item.id])) {
    for (const { input, expected, label } of drill.cases) {
      assert.equal(normalize(String(drillSuites[drill.id].solve(input))), normalize(expected), drill.id + ': ' + label)
    }
  }
})

test('every drill has hidden tests, and all but plain addition have a full-size one', () => {
  for (const drill of drills) {
    const cases = drillCases(drill, labs[drill.labIndex])
    assert.ok(cases.length >= drill.cases.length + 6, drill.id)
    if (drill.id !== '00-sum') assert.ok(cases.some(item => item.stress), drill.id)
  }
})

test('all 21 NOI.PH lessons have unique judge-backed coding drills', () => {
  const ids = drills.map(drill => drill.id)
  assert.equal(new Set(ids).size, ids.length, 'duplicate drill id')
  const noiTopics = [
    'contest_strategy_and_debugging', 'complete_search_and_backtracking',
    'sparse_table', 'lazy_segment_tree', 'persistent_segment_tree', 'treap',
    'digit_dp', 'matrix_exponentiation', 'dp_optimizations',
    'strongly_connected_components', 'euler_paths', 'max_flow_and_matching', 'offline_dynamic_connectivity',
    'heavy_light_decomposition', 'centroid_decomposition',
    'divisor_block_sums', 'chinese_remainder_and_lucas', 'geometry_basics', 'floating_point_and_randomness',
    'set_and_tree_hashing', 'sprague_grundy'
  ]
  for (const stem of noiTopics) {
    const match = drills.find(drill => drill.afterNote === stem + '.md')
    assert.ok(match, stem + ' needs a drill')
    assert.ok(drillSuites[match.id], match.id + ' needs a judge suite')
  }
})

test('100% of taught lessons across Chapters 00-11 have a judge-backed coding drill in both courses', () => {
  for (const [index, course] of built.entries()) {
    const label = index === 0 ? 'course.json' : 'course-cpp.json'
    const chapters = course.filter(chapter => chapter.lab)
    assert.equal(chapters.length, 12)
    let taughtCount = 0
    for (const chapter of chapters) {
      for (const note of chapter.notes.filter(item => item.taught)) {
        taughtCount++
        const matches = chapter.assessments.filter(drill => drill.afterNote === note.name)
        assert.ok(matches.length >= 1, `${label}: ${chapter.id}/${note.name} is missing a coding drill`)
        assert.ok(
          matches.some(drill => drill.labIndex !== undefined || Boolean(drillSuites[drill.id])),
          `${label}: ${chapter.id}/${note.name} drill is not judge-backed`
        )
      }
    }
    assert.equal(taughtCount, 61, `${label} should have 61 taught lessons across Chapters 00-11`)
  }
})

test('course reaches at least 100 unique judge-backed coding drills', () => {
  const totalDrills = drills.length
  assert.ok(totalDrills >= 100, `expected at least 100 coding drills, got ${totalDrills}`)
  const ids = drills.map(drill => drill.id)
  assert.equal(new Set(ids).size, totalDrills, 'duplicate drill id found')
  for (const drill of drills) {
    assert.ok(drill.labIndex !== undefined || Boolean(drillSuites[drill.id]), drill.id + ' is not judge-backed')
  }
})
