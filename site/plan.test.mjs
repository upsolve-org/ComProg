import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { cppNotes, optionOrder, quizNotes, stageFor, stages, topicState } from './plan.mjs'
import { unpackProblems } from './codeforces.mjs'
import { modulesFor, noiModules, outsideNoi } from './noi.mjs'
import { quizzes } from './quizzes.mjs'
import { cppQuizzes } from './quizzes-cpp.mjs'

const built = await Promise.all(['course.json', 'course-cpp.json'].map(async name =>
  JSON.parse(await readFile(new URL('../dist/' + name, import.meta.url), 'utf8'))))

test('every planned topic has a lesson and something to practice in both courses', () => {
  for (const [index, course] of built.entries()) {
    const planned = new Set()
    for (const stem of stages.flatMap(stage => stage.notes)) {
      const note = (index && cppNotes[stem] || stem) + '.md'
      planned.add(note)
      const chapter = course.find(item => item.notes.some(n => n.name === note && n.taught))
      assert.ok(chapter, note + ' has no lesson')
      assert.ok(chapter.recommended.problems.some(p => p.note === note), note + ' has no problem')
    }
    for (const chapter of course.filter(item => item.lab)) {
      for (const item of [...chapter.recommended.problems, ...chapter.assessments.map(d => ({ id: d.id, note: d.afterNote }))]) {
        assert.ok(planned.has(item.note), item.id + ' trains no planned lesson')
      }
      for (const item of chapter.quizzes) assert.ok(chapter.notes.some(n => n.name === item.note), chapter.id + ': ' + item.question)
    }
  }
})

test('both quiz sets name a lesson for each question and use every answer position', () => {
  for (const [name, set] of [['python', quizzes], ['cpp', cppQuizzes]]) {
    assert.deepEqual(set.map(items => items.length), quizNotes[name].map(items => items.length), name)
    const places = [0, 0, 0, 0]
    for (const item of set.flat()) {
      const order = optionOrder(item.question, item.options.length)
      assert.deepEqual([...order].sort(), [0, 1, 2, 3])
      assert.deepEqual(order, optionOrder(item.question, item.options.length))
      places[order.indexOf(item.answer)]++
    }
    assert.ok(places.every(n => n >= 4), name + ' answers sit at ' + places)
  }
})

test('a topic asks for the lesson, then its drill, then two problems', () => {
  const topic = { note: 'a.md', drills: [{ id: 'd' }], problems: [{ id: '1A' }, { id: '2B' }, { id: '3C' }] }
  const state = (seen, drills, problems) => topicState(topic, { lesson: () => seen, drill: d => drills.includes(d.id), problem: id => problems.includes(id) })
  assert.equal(state(false, [], []).next.kind, 'lesson')
  assert.equal(state(true, [], []).next.kind, 'drill')
  assert.equal(state(false, ['d'], []).next.problem.id, '1A')
  assert.equal(state(true, ['d'], ['1A']).next.problem.id, '2B')
  assert.equal(state(true, ['d'], ['1A', '3C']).done, true)
  assert.equal(state(true, [], ['1A', '2B', '3C']).next.kind, 'drill')
})

test('the plan starts at the stage that fits a rating', () => {
  assert.deepEqual([null, 800, 1250, 1500, 1899, 2199, 2400].map(stageFor), [0, 0, 1, 2, 3, 4, 5])
})

test('every lesson is matched with a NOI.PH module, and every module with a lesson', () => {
  const planned = stages.flatMap(stage => stage.notes)
  for (const stem of planned) assert.equal(modulesFor(stem).length === 0, outsideNoi.includes(stem), stem)
  for (const module of noiModules) {
    assert.ok(module.lessons.length, module.name)
    for (const stem of module.lessons) assert.ok(planned.includes(stem), module.name + ': ' + stem)
  }
  for (const course of built) {
    const map = course.at(-1).notes.find(note => note.name === 'noi_training_map.md')
    for (const module of noiModules) assert.ok(map.markdown.includes('| **' + module.name + '**'), module.name)
  }
})

test('every taught lesson has >= 3 (>= 4 in chapters 05-11) verified, globally unique Codeforces problems in both courses', async () => {
  const cfPacked = JSON.parse(await readFile(new URL('./public/codeforces-problems.json', import.meta.url), 'utf8'))
  const cfById = new Map(unpackProblems(cfPacked).problems.map(p => [p.id, p]))
  const validTiers = new Set(['Foundation', 'Core', 'Challenge'])
  const emojiRe = /[\u{1F300}-\u{1FAFF}]/u

  for (const [index, course] of built.entries()) {
    const lang = index === 0 ? 'python' : 'cpp'
    const taughtChapters = course.filter(chapter => chapter.lab)
    assert.equal(taughtChapters.length, 12, `${lang}: expected 12 taught chapters (00-11)`)

    const seenIds = new Set()
    let lessonCount = 0
    let advancedLessonCount = 0

    for (const chapter of taughtChapters) {
      const chapterNum = Number(chapter.id.slice(0, 2))
      const isAdvanced = chapterNum >= 5 && chapterNum <= 11
      const minRequired = isAdvanced ? 4 : 3

      assert.ok(chapter.recommended?.problems?.length, `${lang}:${chapter.id} has no recommended problems`)

      for (const problem of chapter.recommended.problems) {
        assert.ok(!seenIds.has(problem.id), `${lang}: duplicate Codeforces problem ID ${problem.id}`)
        seenIds.add(problem.id)

        const cf = cfById.get(problem.id)
        assert.ok(cf, `${lang}:${chapter.id} problem ${problem.id} missing from codeforces-problems.json`)
        assert.ok(problem.name && problem.name !== problem.id, `${lang}:${chapter.id} problem ${problem.id} lacks real title`)
        assert.ok(cf.solvedCount > 0, `${lang}:${chapter.id} problem ${problem.id} has 0 solves`)
        assert.ok(validTiers.has(problem.tier), `${lang}:${chapter.id} problem ${problem.id} has invalid tier ${problem.tier}`)
        assert.ok(problem.topic?.trim() && !emojiRe.test(problem.topic), `${lang}:${chapter.id} problem ${problem.id} has invalid topic`)
        assert.ok(problem.why?.trim() && !emojiRe.test(problem.why), `${lang}:${chapter.id} problem ${problem.id} has invalid why hint`)
      }

      for (const note of chapter.notes.filter(n => n.taught)) {
        lessonCount++
        if (isAdvanced) advancedLessonCount++
        const count = chapter.recommended.problems.filter(p => p.note === note.name).length
        assert.ok(
          count >= minRequired,
          `${lang}:${chapter.id}/${note.name} has only ${count} recommended problems (expected >= ${minRequired})`
        )
      }
    }

    assert.equal(lessonCount, 61, `${lang}: expected 61 taught lessons across chapters 00-11`)
    assert.equal(advancedLessonCount, 49, `${lang}: expected 49 taught lessons across chapters 05-11`)
    assert.ok(seenIds.size >= 255, `${lang}: expected >= 255 unique recommended problems, got ${seenIds.size}`)
  }
})
