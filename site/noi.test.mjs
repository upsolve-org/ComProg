import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const root = new URL('../', import.meta.url)

async function loadWikilinkRegex() {
  const appSource = await readFile(new URL('site/app.js', root), 'utf8')
  const match = appSource.match(/function renderMarkdown\(source\)\s*\{\s*const markdown = source\.replace\(\/(.+?)\/([a-z]*),/)
  assert.ok(match, 'Could not locate wikilink regex in site/app.js renderMarkdown()')
  return { regex: new RegExp(match[1], match[2]), appSource }
}

test('every [[...]] wikilink in noi_training_map.md resolves to a real chapter and note in both courses', async () => {
  const { regex } = await loadWikilinkRegex()
  for (const file of ['dist/course.json', 'dist/course-cpp.json']) {
    const course = JSON.parse(await readFile(new URL(file, root), 'utf8'))
    const referenceChapter = course.at(-1)
    const mapNote = referenceChapter.notes.find(note => note.name === 'noi_training_map.md')
    assert.ok(mapNote, `${file} is missing noi_training_map.md`)

    const rawBrackets = mapNote.markdown.match(/\[\[[^\]]+\]\]/g) ?? []
    assert.ok(rawBrackets.length >= 73, `${file}: expected at least 73 wikilinks, found ${rawBrackets.length}`)

    let resolvedCount = 0
    for (const match of mapNote.markdown.matchAll(regex)) {
      const [full, code, path, label] = match
      if (code) continue
      assert.ok(path && !path.endsWith('\\'), `${file}: wikilink path kept trailing backslash in ${full}`)
      assert.ok(label && label.trim().length > 0, `${file}: wikilink missing label in ${full}`)

      const parts = path.replace(/^ComProg\//, '').split('#')[0].split('/')
      const chapter = course.find(item => item.id === parts[0])
      assert.ok(chapter, `${file}: chapter not found for ${full}`)

      const targetFile = parts.at(-1)
      const noteName = targetFile.endsWith('.md') ? targetFile : targetFile.replace(/\.py$/, '') + '.md'
      const note = chapter.notes.find(item => item.name === noteName)
      assert.ok(note, `${file}: note "${noteName}" not found in chapter "${chapter.id}" for ${full}`)
      resolvedCount++
    }

    assert.equal(resolvedCount, rawBrackets.length, `${file}: some [[...]] links were not matched by renderMarkdown()`)
  }
})

test('renderMarkdown maps [[Home|...]] to planURL() rather than the first chapter', async () => {
  const { appSource } = await loadWikilinkRegex()
  assert.match(appSource, /if \(parts\[0\] === 'Home'\) return '\[Training plan\]\(' \+ planURL\(\) \+ '\)'/)
})

test('built courses strip Obsidian footer lines including EOF and Home footers', async () => {
  for (const file of ['dist/course.json', 'dist/course-cpp.json']) {
    const course = JSON.parse(await readFile(new URL(file, root), 'utf8'))
    for (const chapter of course) {
      for (const section of chapter.sections) {
        assert.doesNotMatch(section.markdown, /^(?:⏮️|🏠)/m, `${file}: unstripped footer in ${chapter.id}/${section.id}`)
      }
      for (const note of chapter.notes) {
        assert.doesNotMatch(note.markdown, /^(?:⏮️|🏠)/m, `${file}: unstripped footer in ${chapter.id}/${note.name}`)
      }
    }
  }
})
