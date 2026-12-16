import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { quizzes } from './quizzes.mjs'

const root = new URL('../', import.meta.url)

test('every chapter has a multi-question quiz with valid choices and explanations', () => {
  assert.equal(quizzes.length, 13)
  for (const [chapterIndex, items] of quizzes.entries()) {
    assert.ok(Array.isArray(items) && items.length >= 3, `Chapter ${chapterIndex} should have at least 3 quiz questions`)
    for (const [qIndex, item] of items.entries()) {
      assert.ok(typeof item.question === 'string' && item.question.length > 15, `Invalid question text at ${chapterIndex}:${qIndex}`)
      assert.ok(Array.isArray(item.options) && item.options.length === 4, `Expected 4 options at ${chapterIndex}:${qIndex}`)
      assert.ok(new Set(item.options).size === 4, `Duplicate options at ${chapterIndex}:${qIndex}`)
      assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < 4, `Invalid answer index at ${chapterIndex}:${qIndex}`)
      assert.ok(typeof item.explanation === 'string' && item.explanation.length > 20, `Missing explanation at ${chapterIndex}:${qIndex}`)
    }
  }
})

test('every taught lesson across Chapters 00–11 has at least 2 quiz questions in both courses', async () => {
  for (const file of ['dist/course.json', 'dist/course-cpp.json']) {
    const course = JSON.parse(await readFile(new URL(file, root), 'utf8'))
    let taughtCount = 0
    for (let chapterIndex = 0; chapterIndex < 12; chapterIndex++) {
      const ch = course[chapterIndex]
      const counts = new Map()
      for (const item of ch.quizzes ?? []) {
        counts.set(item.note, (counts.get(item.note) ?? 0) + 1)
      }
      for (const note of ch.notes.filter(n => n.taught)) {
        taughtCount++
        const count = counts.get(note.name) ?? 0
        assert.ok(count >= 2, `${file} ${ch.id}/${note.name} has only ${count} quiz question(s); expected >= 2`)
      }
    }
    assert.equal(taughtCount, 61, `${file} expected 61 taught lessons across Chapters 00–11`)
  }
})

test('every taught lesson in Chapters 05–11 has at least 3 active-recall quiz questions in both courses', async () => {
  for (const file of ['dist/course.json', 'dist/course-cpp.json']) {
    const course = JSON.parse(await readFile(new URL(file, root), 'utf8'))
    let advancedTaughtCount = 0
    for (let chapterIndex = 5; chapterIndex <= 11; chapterIndex++) {
      const ch = course[chapterIndex]
      const counts = new Map()
      for (const item of ch.quizzes ?? []) {
        counts.set(item.note, (counts.get(item.note) ?? 0) + 1)
      }
      for (const note of ch.notes.filter(n => n.taught)) {
        advancedTaughtCount++
        const count = counts.get(note.name) ?? 0
        assert.ok(count >= 3, `${file} ${ch.id}/${note.name} has only ${count} quiz question(s); expected >= 3`)
      }
    }
    assert.equal(advancedTaughtCount, 49, `${file} expected 49 taught lessons across Chapters 05–11`)
  }
})
