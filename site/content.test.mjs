import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import katex from 'katex'

const root = new URL('../', import.meta.url)
const emojiRe = /[\u{1F300}-\u{1FAFF}]/u

async function loadCourses() {
  const [py, cpp] = await Promise.all([
    readFile(new URL('dist/course.json', root), 'utf8').then(JSON.parse),
    readFile(new URL('dist/course-cpp.json', root), 'utf8').then(JSON.parse)
  ])
  return [['python', py], ['cpp', cpp]]
}

function collectAuditedDocs(lang, ch) {
  const isRefChapter = !ch.lab
  const notes = isRefChapter ? ch.notes : ch.notes.filter(n => n.taught)
  return [
    ...ch.sections.map(s => ({
      id: `${lang}:${ch.id}/README`,
      md: s.markdown,
      isLesson: false,
      isRefGuide: isRefChapter,
      isSessionCard: false
    })),
    ...notes.map(n => ({
      id: `${lang}:${ch.id}/${n.name}`,
      md: n.markdown,
      isLesson: !isRefChapter && n.taught,
      isRefGuide: false,
      isSessionCard: isRefChapter && n.name.startsWith('session_card_')
    }))
  ]
}

test('all taught lessons, chapter guides, reference library, and C++20 session cards have balanced fences, zero emojis, valid wikilinks, and plain C++20 style', async () => {
  const courses = await loadCourses()
  const fenceErrors = []
  const emojiErrors = []
  const fastIoErrors = []
  const wikilinkErrors = []
  let lessonCount = 0
  let refGuideCount = 0
  let sessionCardCount = 0

  for (const [lang, course] of courses) {
    for (const ch of course) {
      const docs = collectAuditedDocs(lang, ch)
      for (const doc of docs) {
        if (doc.isLesson) {
          lessonCount++
          assert.ok(doc.md.split('\n').length >= 120, `${doc.id} is unexpectedly short`)
        }
        if (doc.isRefGuide) refGuideCount++
        if (doc.isSessionCard) sessionCardCount++
        const fences = (doc.md.match(/^```/gm) || []).length
        if (fences % 2 !== 0) fenceErrors.push(doc.id)
        if (emojiRe.test(doc.md)) emojiErrors.push(doc.id)
        if (
          lang === 'cpp' &&
          !doc.id.endsWith('fast_io_and_templates.md') &&
          !doc.id.endsWith('session_card_io.md') &&
          /(sync_with_stdio|cin\.tie)/.test(doc.md)
        ) {
          fastIoErrors.push(doc.id)
        }
        const noCode = doc.md.replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '')
        for (const m of noCode.matchAll(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g)) {
          const parts = m[1].replace(/^ComProg\//, '').split('#')[0].split('/')
          if (parts[0] === 'Home') continue
          const target = course.find(item => item.id === parts[0]) ?? ch
          const fileName = parts.at(-1)
          const noteName = fileName.endsWith('.md') ? fileName : fileName.replace(/\.py$/, '') + '.md'
          const foundNote = target.notes.find(item => item.name === noteName)
          const foundChap = course.some(item => item.id === parts[0])
          if (!foundNote && !foundChap) wikilinkErrors.push(`${doc.id} -> ${m[0]}`)
        }
      }
    }
  }

  assert.equal(lessonCount, 122, 'expected all 61 Python + 61 C++20 taught lessons')
  assert.equal(refGuideCount, 2, 'expected both Python and C++20 Chapter 12 reference guides')
  assert.equal(sessionCardCount, 11, 'expected all 11 C++20 Chapter 12 session cards')
  assert.deepEqual(fenceErrors, [], 'unbalanced code fences found')
  assert.deepEqual(emojiErrors, [], 'pictographic emojis found in taught or reference content')
  assert.deepEqual(fastIoErrors, [], 'fast I/O lines leaked outside fast_io_and_templates.md and session_card_io.md')
  assert.deepEqual(wikilinkErrors, [], 'broken wikilinks found')
})

test('every KaTeX math expression in all taught lessons, chapter guides, reference library, and session cards renders cleanly', async () => {
  const courses = await loadCourses()
  const katexErrors = []
  let formulaCount = 0

  for (const [lang, course] of courses) {
    for (const ch of course) {
      const docs = collectAuditedDocs(lang, ch)
      for (const doc of docs) {
        const stripped = doc.md
          .replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '')
          .replace(/`[^`]*`/g, '')
        const displayRe = /\$\$([\s\S]*?)\$\$/g
        for (const m of stripped.matchAll(displayRe)) {
          formulaCount++
          try {
            katex.renderToString(m[1], { displayMode: true, throwOnError: true })
          } catch (err) {
            katexErrors.push(`${doc.id} [display]: ${err.message}`)
          }
        }
        const noDisplay = stripped.replace(displayRe, '')
        const inlineRe = /(?<!\\)\$([^$\n]+?)(?<!\\)\$/g
        for (const m of noDisplay.matchAll(inlineRe)) {
          formulaCount++
          try {
            katex.renderToString(m[1], { displayMode: false, throwOnError: true })
          } catch (err) {
            katexErrors.push(`${doc.id} [inline]: ${err.message}`)
          }
        }
      }
    }
  }

  assert.ok(formulaCount > 10000, `expected >10,000 math formulas audited, got ${formulaCount}`)
  assert.deepEqual(katexErrors, [], 'KaTeX rendering errors found')
})
