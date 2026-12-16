import { basicSetup, EditorView } from 'codemirror'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { oneDark } from '@codemirror/theme-one-dark'
import { marked } from 'marked'
import math from 'marked-katex-extension'
import DOMPurify from 'dompurify'
import { activeChapterIndex } from './video.mjs'
import { detectLanguage, highlightHTML, languageBadge } from './highlight.mjs'
import { createVisualizer, mountVisualizer } from './visualizers.mjs'
import { filterAndSortProblems, ratingTier, unpackProblems } from './codeforces.mjs'
import { modulesFor, noiModules } from './noi.mjs'
import { cppNotes, optionOrder, stageFor, stages, topicState } from './plan.mjs'
import '@fontsource-variable/geist/wght.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import '@fontsource/barlow-condensed/latin-400.css'
import '@fontsource/barlow-condensed/latin-500.css'
import 'katex/dist/katex.min.css'
import './style.css'

const $ = id => document.getElementById(id)
const $qs = selector => document.querySelector(selector)
const starter = '# Read from standard input and print your result.\n'
let courseKey = 'python'
const storage = {
  key(key) { return 'comprog:' + (courseKey === 'cpp' ? 'cpp:' : '') + key },
  get(key) {
    try { return localStorage.getItem(this.key(key)) } catch { return null }
  },
  set(key, value) {
    try { localStorage.setItem(this.key(key), value) } catch { /* Storage is optional. */ }
  },
  remove(key) {
    try { localStorage.removeItem(this.key(key)) } catch { /* Storage is optional. */ }
  },
  // Course-independent prefs (the switcher itself) skip the prefix.
  shared(key) {
    try { return localStorage.getItem('comprog:' + key) } catch { return null }
  },
  setShared(key, value) {
    try { localStorage.setItem('comprog:' + key, value) } catch { /* Storage is optional. */ }
  },
  remember(value) {
    try { localStorage.setItem('comprog:course', value) } catch { /* Storage is optional. */ }
  }
}
// Arrows and marks in interface text are drawn as icons (Lucide shapes, one stroke).
const iconPaths = {
  '→': 'M5 12h14M12 5l7 7-7 7', '←': 'M19 12H5M12 19l-7-7 7-7', '↗': 'M7 7h10v10M7 17 17 7',
  '✓': 'M20 6 9 17l-5-5', '✕': 'M18 6 6 18M6 6l12 12',
  '↻': 'M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8M21 3v5h-5'
}
function icon(mark) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', iconPaths[mark])
  svg.append(path)
  return svg
}
function bookmarkIcon(filled = false) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon is-first bookmark-icon' + (filled ? ' is-filled' : ''))
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'M5 3h14v18l-7-5-7 5V3z')
  svg.append(path)
  return svg
}
function focusIcon(active = false) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon is-first focus-icon')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', active
    ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'
    : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')
  svg.append(path)
  return svg
}
function backupIcon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon is-first backup-icon')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', kind === 'export'
    ? 'M21 15v4H3v-4M7 10l5 5 5-5M12 15V3'
    : 'M21 15v4H3v-4M17 8l-5-5-5 5M12 3v12')
  svg.append(path)
  return svg
}
function complexityIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon is-first complexity-icon')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'M3 12h4l3-7 4 14 3-7h4')
  svg.append(path)
  return svg
}
function mashupIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'icon is-first mashup-icon')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'M10 2h4M12 14l3-3M20 14a8 8 0 1 1-16 0a8 8 0 0 1 16 0')
  svg.append(path)
  return svg
}
let focusMode = false
function syncFocusButtons() {
  for (const btn of document.querySelectorAll('.focus-btn')) {
    btn.classList.toggle('is-active', focusMode)
    btn.setAttribute('aria-pressed', String(focusMode))
    btn.setAttribute('aria-keyshortcuts', focusMode ? 'f Escape' : 'f')
    btn.setAttribute('aria-label', focusMode ? 'Exit focus reading mode' : 'Enter focus reading mode')
    btn.title = focusMode ? 'Exit focus reading mode (F or Esc)' : 'Focus reading mode (F)'
    btn.replaceChildren(focusIcon(focusMode), node('span', focusMode ? 'Exit focus (F)' : 'Focus'))
  }
}
function setFocusMode(enabled) {
  focusMode = Boolean(enabled)
  document.body.classList.toggle('is-focus', focusMode)
  syncFocusButtons()
}
function createFocusButton() {
  const btn = node('button', '', 'focus-btn')
  btn.type = 'button'
  btn.setAttribute('aria-keyshortcuts', focusMode ? 'f Escape' : 'f')
  btn.classList.toggle('is-active', focusMode)
  btn.setAttribute('aria-pressed', String(focusMode))
  btn.setAttribute('aria-label', focusMode ? 'Exit focus reading mode' : 'Enter focus reading mode')
  btn.title = focusMode ? 'Exit focus reading mode (F or Esc)' : 'Focus reading mode (F)'
  btn.replaceChildren(focusIcon(focusMode), node('span', focusMode ? 'Exit focus (F)' : 'Focus'))
  btn.onclick = () => setFocusMode(!focusMode)
  return btn
}
const bookmarkKey = (chapterId, stepId) => chapterId + '/' + stepId
function getBookmarks() {
  try {
    const raw = storage.get('bookmarks')
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : []
  } catch {
    return []
  }
}
const getBookmarkSet = () => new Set(getBookmarks())
const isBookmarked = key => getBookmarkSet().has(key)
function toggleBookmark(key) {
  const list = getBookmarks()
  const idx = list.indexOf(key)
  let saved
  if (idx >= 0) {
    list.splice(idx, 1)
    saved = false
  } else {
    list.unshift(key)
    saved = true
  }
  storage.set('bookmarks', JSON.stringify(list))
  return saved
}
function createBookmarkButton(key, targetLabel = '') {
  const btn = node('button', '', 'bookmark-btn')
  btn.type = 'button'
  const sync = saved => {
    btn.classList.toggle('is-saved', saved)
    btn.setAttribute('aria-pressed', String(saved))
    const label = saved ? 'Bookmarked' : 'Bookmark'
    btn.setAttribute('aria-label', targetLabel
      ? (saved ? 'Remove bookmark for ' : 'Bookmark ') + targetLabel
      : label)
    btn.title = saved ? 'Remove from saved for review' : 'Save for pre-contest review'
    btn.replaceChildren(bookmarkIcon(saved), node('span', label))
  }
  sync(isBookmarked(key))
  btn.onclick = () => {
    const saved = toggleBookmark(key)
    sync(saved)
    searchIndex = null
  }
  return btn
}
function setText(element, text) {
  // The space beside an icon is its margin, so a link's underline stops with the words.
  const parts = String(text).split(/ ?([→←↗✓✕↻]) ?/).filter(Boolean)
  element.replaceChildren(...parts.map((part, i) => {
    if (!iconPaths[part]) return part
    const svg = icon(part)
    if (parts.length === 1) svg.classList.add('is-alone')
    else if (i === 0) svg.classList.add('is-first')
    else if (i < parts.length - 1) svg.classList.add('is-middle')
    return svg
  }))
}
function node(tag, text, className) {
  const element = document.createElement(tag)
  if (text) setText(element, text)
  if (className) element.className = className
  return element
}
// Quiz text marks code with backticks, like the lessons do.
function prose(tag, text, className) {
  const element = node(tag, '', className)
  element.append(...text.split(/`([^`]+)`/).map((part, i) => i % 2 ? node('code', part) : part))
  return element
}
function link(text, href, className) {
  const element = node('a', text, className)
  element.href = href
  return element
}
const lessonURL = (id, tab = 'practice') => '#' + (courseKey === 'cpp' ? 'cpp' : 'python') + '/' + id + '/' + tab
const otherLessonURL = (id, tab = 'practice') =>
  '#' + (courseKey === 'cpp' ? 'python' : 'cpp') + '/' + id + '/' + tab
const courseFile = () => courseKey === 'cpp' ? '/course-cpp.json' : '/course.json'
// C++ assignments ship their own starter, so a reset restores that, not the Python shell.
const starterFor = chapter => courseKey === 'cpp'
  ? (chapter?.lab?.starter ?? '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    \n}\n')
  : starter
marked.use(math({ throwOnError: false, nonStandard: true }))

let course
let lesson
let editor
let activeRun
let runId = 0
let runnerReady = false
const chats = new Map()
const pendingHints = new Set()
const runner = $('runner')
const matches = matchMedia('(max-width: 830px)')
const outline = document.querySelector('.sidebar')
const outlinePreference = () => matches.matches ? 'outline-mobile' : 'outline-desktop'
function restoreOutline() {
  const stored = storage.get(outlinePreference())
  outline.open = stored === null ? !matches.matches : stored === 'open'
}
restoreOutline()
outline.querySelector(':scope > summary').addEventListener('click', event => {
  event.preventDefault()
  outline.open = !outline.open
  storage.set(outlinePreference(), outline.open ? 'open' : 'closed')
})
outline.addEventListener('toggle', () => storage.set(outlinePreference(), outline.open ? 'open' : 'closed'))
matches.addEventListener('change', restoreOutline)
$('progress-label').textContent = '0 of 12 exercises'
runner.addEventListener('load', () => {
  runnerReady = true
  if (activeRun) runner.contentWindow.postMessage(activeRun.message, '*')
})
// Also handle a frame that finished loading before the module executed.
if (document.readyState === 'complete') runnerReady = true
window.addEventListener('load', () => { runnerReady = true })

function renderMarkdown(source) {
  const markdown = source.replace(/(^```[^\n]*\n[\s\S]*?^```[^\n]*$)|\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/gm, (match, code, path, label) => {
    if (code) return match
    const parts = path.replace(/^ComProg\//, '').split('#')[0].split('/')
    const file = parts.at(-1)
    const target = course.find(item => item.id === parts[0]) ?? lesson
    const noteName = file.endsWith('.md') ? file : file.replace(/\.py$/, '') + '.md'
    const note = target.notes.find(item => item.name === noteName)
    if (note) return '[' + (label || note.title) + '](' + lessonURL(target.id, note.name) + ')'
    if (parts[0] === 'Home') return '[Training plan](' + planURL() + ')'
    if (course.some(item => item.id === parts[0])) {
      return '[' + (label || target.title) + '](' + lessonURL(target.id, firstStep(target)) + ')'
    }
    return label || path
  })
  $('reading').innerHTML = DOMPurify.sanitize(marked.parse(markdown), { FORBID_TAGS: ['img'] })
  // The address bar holds the route, so contents links scroll instead of navigating.
  const headings = new Map()
  for (const heading of $('reading').querySelectorAll('h1, h2, h3, h4, h5')) {
    const slug = heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
    if (!headings.has(slug)) headings.set(slug, heading)
  }
  for (const anchor of $('reading').querySelectorAll('a[href^="#"]')) {
    const heading = headings.get(decodeURIComponent(anchor.getAttribute('href').slice(1)).toLowerCase())
    if (heading) anchor.onclick = event => { event.preventDefault(); heading.scrollIntoView() }
  }
  enhanceCodeBlocks()
  wrapMarkdownTables()
  return readMarkdownMeta(source)
}

function wrapMarkdownTables() {
  for (const table of $('reading').querySelectorAll('table')) {
    if (table.closest('.table-wrap, .cf-table-wrap, .cf-leaderboard-table-wrap')) continue
    const wrap = node('div', '', 'table-wrap')
    table.replaceWith(wrap)
    wrap.append(table)
  }
}

function countWords(text) {
  const cleaned = String(text ?? '')
    .replace(/```[^\n]*\n?/g, ' ')
    .replace(/[#>*_`|~[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned ? cleaned.split(' ').filter(w => /[\p{L}\p{N}]/u.test(w)).length : 0
}

function readMarkdownMeta(source) {
  const words = countWords(source)
  const minutes = Math.max(1, Math.round(words / 220))
  const sectionHeadings = Array.from($('reading').querySelectorAll('h2'))
    .filter(h => !h.closest('.visualizer, .inline-quiz, .quiz-section, .rec-section, .topic-practice'))
  return { words, minutes, headings: sectionHeadings }
}

function attachReadingMetaAndToc(reading, titleEl, meta, { key, label, defaultOpen = true }) {
  const { minutes, headings } = meta
  const count = headings.length
  const statsText = count > 0
    ? `~${minutes} min read · ${count} ${count === 1 ? 'section' : 'sections'}`
    : `~${minutes} min read`
  const metaBar = node('div', '', 'lesson-meta-bar')
  const metaActions = node('div', '', 'lesson-meta-actions')
  metaActions.append(createFocusButton(), createBookmarkButton(key, label))
  metaBar.append(node('span', statsText, 'lesson-meta-stats'), metaActions)
  titleEl.after(metaBar)

  if (count >= 3) {
    const toc = node('nav', '', 'lesson-toc')
    toc.setAttribute('aria-label', 'On this page')
    const details = node('details', '', 'lesson-toc-details')
    details.open = defaultOpen
    const summary = node('summary', '', 'lesson-toc-summary')
    summary.append(
      node('span', 'On this page', 'lesson-toc-title'),
      node('span', `${count} sections`, 'lesson-toc-count')
    )
    const list = node('ol', '', 'lesson-toc-list')
    for (const [i, heading] of headings.entries()) {
      const text = heading.textContent.trim()
      const li = node('li')
      const btn = node('button', '', 'lesson-toc-link')
      btn.type = 'button'
      btn.append(
        node('span', String(i + 1).padStart(2, '0'), 'lesson-toc-num'),
        node('span', text, 'lesson-toc-text')
      )
      btn.addEventListener('click', () => {
        const closedDetails = heading.closest('details:not([open])')
        if (closedDetails) closedDetails.open = true
        heading.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      li.append(btn)
      list.append(li)
    }
    details.append(summary, list)
    toc.append(details)
    const afterNode = metaBar.nextElementSibling?.classList.contains('lesson-modules')
      ? metaBar.nextElementSibling
      : metaBar
    afterNode.after(toc)
  }
}

// Wrap every rendered block in a dark well with a language badge and a copy button.
function enhanceCodeBlocks() {
  for (const pre of $('reading').querySelectorAll('pre')) {
    if (pre.closest('.code-block')) continue
    const code = pre.querySelector(':scope > code')
    const source = (code ?? pre).textContent
    const language = detectLanguage((code?.className ?? '').match(/language-([\w+#-]+)/)?.[1]
      ?? pre.getAttribute('data-language'))
    if (code) code.innerHTML = highlightHTML(code.textContent, language)
    pre.tabIndex = 0
    const wrapper = node('div', '', 'code-block')
    wrapper.dataset.language = language
    const head = node('div', '', 'code-head')
    const copy = node('button', 'Copy', 'code-copy')
    copy.type = 'button'
    copy.setAttribute('aria-label', 'Copy code to clipboard')
    copy.onclick = async () => {
      const original = copy.textContent
      try {
        await navigator.clipboard.writeText(source.replace(/\n$/, ''))
        setText(copy, 'Copied ✓')
        copy.classList.add('is-copied')
      } catch {
        copy.textContent = 'Press Ctrl+C'
        copy.classList.add('is-failed')
      }
      setTimeout(() => {
        copy.textContent = original
        copy.classList.remove('is-copied', 'is-failed')
      }, 1600)
    }
    head.append(node('span', languageBadge(language), 'code-lang'), copy)
    pre.replaceWith(wrapper)
    wrapper.append(head, pre)
  }
}

// Drop one visualizer into a chapter's Overview step (01–11) or a taught topic lesson.
function mountVisualizerPanel(targetId, { isNote = false } = {}) {
  const reading = $('reading')
  const lookup = key => {
    const found = createVisualizer(key)
    // Prevent chapter-prefix fallback (e.g. "01_knapsack_and_subsets.md" -> "01") on topic notes.
    if (isNote && found && /^\d{2}_/.test(key) && found === createVisualizer(key.slice(0, 2))) return undefined
    return found
  }
  let resolvedKey = targetId
  let hit = lookup(resolvedKey)
  if (!hit && isNote && String(targetId).endsWith('.md')) {
    resolvedKey = String(targetId).slice(0, -3)
    hit = lookup(resolvedKey)
  }
  if (!hit) return
  const panel = node('section', '', 'visualizer')
  panel.setAttribute('aria-label', 'Interactive demonstration')
  const head = node('div', '', 'viz-head-bar')
  head.append(node('h2', hit.title, 'viz-title'), node('p', hit.summary, 'viz-summary'))
  const mountPoint = node('div', '', 'viz-mount')
  panel.append(head, mountPoint)
  // After the introduction, before the first section.
  reading.insertBefore(panel, reading.querySelector(':scope > h2'))
  // "Examples & notes" is another reading step, so its runs must stop too.
  activeVisualizers.push(mountVisualizer(mountPoint, hit))
  for (const key of Object.keys(hit.extra ?? {})) {
    const more = createVisualizer(resolvedKey, key)
    if (!more) continue
    mountPoint.append(node('h3', more.title, 'viz-more'))
    activeVisualizers.push(mountVisualizer(mountPoint, more))
  }
}

function steps(chapter) {
  const material = chapter.sections.map(s => ({ ...s, kind: 'read' }))
  const drills = chapter.assessments ?? []
  const placed = new Set()
  for (const note of chapter.notes.filter(n => n.taught)) {
    const isVid = Boolean(note.film && note.chapters?.length)
    material.push({ id: note.name, title: note.title, markdown: note.markdown, kind: isVid ? 'video' : 'read' })
    for (const drill of drills) {
      if (drill.afterNote === note.name) {
        material.push({ id: 'drill:' + drill.id, title: drill.title, drill, kind: 'code' })
        placed.add(drill.id)
      }
    }
  }
  for (const drill of drills) {
    if (!placed.has(drill.id)) {
      material.push({ id: 'drill:' + drill.id, title: drill.title, drill, kind: 'code' })
    }
  }
  if (!drills.length && chapter.lab) material.push({ id: 'practice', title: 'Assignment', kind: 'code' })
  if (chapter.quizzes?.length) material.push({ id: 'quiz', title: 'Chapter quiz', kind: 'quiz' })
  if (chapter.recommended?.problems?.length) material.push({ id: 'recommended', title: 'All problems of this chapter', kind: 'train' })
  return material
}

const currentChapter = () => steps(lesson)
const firstStep = chapter => steps(chapter)[0].id
const accepted = id => Boolean(storage.get('accepted:' + id))
const chapterDrills = chapter => chapter?.assessments ?? []
// The chapter labs were once saved under the chapter's own name.
const drillPassed = (chapter, d) => accepted(d.id) || (d.labIndex !== undefined && accepted(chapter.id))
const chapterSolvedCount = chapter => {
  const drills = chapterDrills(chapter)
  if (!drills.length) return accepted(chapter.id) ? 1 : 0
  return drills.filter(d => drillPassed(chapter, d)).length
}
const chapterTotalDrills = chapter => {
  const drills = chapterDrills(chapter)
  return drills.length || (chapter.lab ? 1 : 0)
}
// The C++ questions moved between chapters once, so their answers have their own key.
const quizKey = (chapterId, qIndex) => (courseKey === 'cpp' ? 'quiz2:' : 'quiz:') + chapterId + ':' + qIndex
const quizAnswer = (chapterId, qIndex) => {
  const raw = storage.get(quizKey(chapterId, qIndex))
  return raw === null ? null : Number(raw)
}
const quizScore = chapter => {
  const items = chapter.quizzes ?? []
  return items.filter((item, i) => quizAnswer(chapter.id, i) === item.answer).length
}
const statuses = new Map()
const testReports = new Map()
const submissions = new Set()
let editorKey
let activeDrill = null
let lastChatKey = null
let activeVisualizers = []
const planState = { stage: 'all', hideDone: false, bookmarkedOnly: false }
const complexityState = { nText: '200000', timeLimit: 1, runtime: null }
let pendingOpenComplexityTool = false
let planBackupStatus = null
const isSessionCard = note => Boolean(note && !note.taught && /^session_card_/.test(note.name))
const untaughtNotes = chapter => (chapter?.notes ?? []).filter(n => !n.taught)
const isPocketCardSet = notes => notes.length > 0 && notes.every(isSessionCard)
const isSensitiveStorageKey = key => /cf_device_token/i.test(key)
const isDeviceLocalStorageKey = key => key === 'comprog:browser'

function collectProgressBackup() {
  const data = {}
  const keys = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('comprog:') && !isSensitiveStorageKey(k) && !isDeviceLocalStorageKey(k)) keys.push(k)
    }
  } catch {
    return data
  }
  keys.sort()
  for (const key of keys) {
    let value
    try { value = localStorage.getItem(key) } catch { continue }
    if (typeof value !== 'string') continue
    if (key === 'comprog:cf:account') {
      // Never export private device auth tokens stored on the linked profile.
      try {
        const parsed = JSON.parse(value)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue
        const { token: _omitToken, ...safeProfile } = parsed
        if (!Object.keys(safeProfile).length) continue
        value = JSON.stringify(safeProfile)
      } catch {
        continue
      }
    }
    data[key] = value
  }
  return data
}

function exportProgressBackup() {
  const data = collectProgressBackup()
  const count = Object.keys(data).length
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const filename = `comprog-progress-${yyyy}-${mm}-${dd}.json`
  const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { count, filename }
}

function parseProgressBackup(rawText) {
  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'Invalid JSON file. Choose a ComProg progress backup.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.getPrototypeOf(parsed) !== Object.prototype) {
    return { ok: false, error: 'Invalid backup format. Expected a JSON object of progress keys.' }
  }
  const entries = []
  for (const [key, value] of Object.entries(parsed)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return { ok: false, error: 'Backup rejected: disallowed key name.' }
    }
    if (typeof key !== 'string' || !key.startsWith('comprog:')) {
      return { ok: false, error: `Invalid backup key "${key}". Keys must start with "comprog:".` }
    }
    if (isSensitiveStorageKey(key)) {
      return { ok: false, error: 'Backup rejected: sensitive token keys cannot be imported.' }
    }
    if (typeof value !== 'string') {
      return { ok: false, error: `Invalid value for "${key}". All values must be strings.` }
    }
    if (isDeviceLocalStorageKey(key)) continue
    entries.push([key, value])
  }
  if (!entries.length) {
    return { ok: false, error: 'Backup file has no progress entries to restore.' }
  }
  return { ok: true, entries }
}

function restoreProgressBackup(entries) {
  let restored = 0
  for (const [key, value] of entries) {
    if (isSensitiveStorageKey(key) || isDeviceLocalStorageKey(key)) continue
    try {
      if (key === 'comprog:cf:solved') {
        const incoming = JSON.parse(value)
        if (!Array.isArray(incoming) || !incoming.every(item => typeof item === 'string')) continue
        const merged = getSolvedProblems()
        for (const id of incoming) merged.add(id)
        localStorage.setItem(key, JSON.stringify(Array.from(merged)))
        restored++
        continue
      }
      if (key === 'comprog:bookmarks' || key === 'comprog:cpp:bookmarks') {
        const incoming = JSON.parse(value)
        if (!Array.isArray(incoming) || !incoming.every(item => typeof item === 'string')) continue
        const existingRaw = localStorage.getItem(key)
        let existing = []
        try {
          const parsedExisting = existingRaw ? JSON.parse(existingRaw) : []
          if (Array.isArray(parsedExisting)) existing = parsedExisting
        } catch { /* Ignore corrupt local value and replace with validated incoming bookmarks. */ }
        const seen = new Set()
        const merged = []
        for (const item of [...incoming, ...existing]) {
          if (typeof item === 'string' && !seen.has(item)) {
            seen.add(item)
            merged.push(item)
          }
        }
        localStorage.setItem(key, JSON.stringify(merged))
        restored++
        continue
      }
      if (key === 'comprog:cf:account') {
        const incoming = JSON.parse(value)
        if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) continue
        const { token: _omitToken, ...safeIncoming } = incoming
        if (!Object.keys(safeIncoming).length) continue
        const current = getLinkedAccount()
        if (current && current.token) {
          const sameHandle = String(current.handle ?? '').toLowerCase() === String(safeIncoming.handle ?? '').toLowerCase()
          if (!sameHandle) continue
          localStorage.setItem(key, JSON.stringify({ ...safeIncoming, token: current.token }))
        } else {
          localStorage.setItem(key, JSON.stringify(safeIncoming))
        }
        restored++
        continue
      }
      if (key === 'comprog:cf:mashup') {
        const incoming = JSON.parse(value)
        if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming) || Object.getPrototypeOf(incoming) !== Object.prototype) continue
        if (!Array.isArray(incoming.slots) || !incoming.slots.length) continue
        const validSlots = incoming.slots.every(s =>
          s && typeof s === 'object' && !Array.isArray(s) &&
          typeof s.id === 'string' && s.id.length > 0 &&
          typeof s.name === 'string' &&
          typeof s.url === 'string' && s.url.startsWith('https://codeforces.com/')
        )
        if (!validSlots) continue
        if (!Number.isFinite(incoming.durationSec) || incoming.durationSec <= 0) continue
        if (!Number.isFinite(incoming.remainingSec) || incoming.remainingSec < 0) continue
        localStorage.setItem(key, value)
        restored++
        continue
      }
      localStorage.setItem(key, value)
      restored++
    } catch { /* Skip malformed special keys or storage quota failures. */ }
  }
  return restored
}
let lastRoute
let cfDataset = null
let cfLoading = false
let cfLeaderboardData = null
let cfLeaderboardMeta = null
let cfChallenge = null
let cfLeaderboardRerender = null
let cfLeaderboardReqId = 0
let cfMashupTimer = null
let pendingOpenMashup = false
const CF_MASHUP_STORAGE_KEY = 'comprog:cf:mashup'
const CF_MASHUP_PRESETS = [
  {
    id: 'div4',
    label: 'Div. 4 Warmup (800 / 900 / 1100 / 1300) — 2h00m',
    shortLabel: 'Div. 4 Warmup',
    durationLabel: '2h00m',
    durationSec: 2 * 3600,
    targets: [800, 900, 1100, 1300]
  },
  {
    id: 'div3',
    label: 'Div. 3 Standard (900 / 1100 / 1300 / 1500 / 1700) — 2h15m',
    shortLabel: 'Div. 3 Standard',
    durationLabel: '2h15m',
    durationSec: 2 * 3600 + 15 * 60,
    targets: [900, 1100, 1300, 1500, 1700]
  },
  {
    id: 'div2',
    label: 'Div. 2 Practice (1100 / 1400 / 1700 / 2000) — 2h00m',
    shortLabel: 'Div. 2 Practice',
    durationLabel: '2h00m',
    durationSec: 2 * 3600,
    targets: [1100, 1400, 1700, 2000]
  },
  {
    id: 'noi-gold',
    label: 'NOI.PH Gold Mashup (1600 / 1900 / 2100 / 2300) — 3h00m',
    shortLabel: 'NOI.PH Gold Mashup',
    durationLabel: '3h00m',
    durationSec: 3 * 3600,
    targets: [1600, 1900, 2100, 2300]
  }
]
const cfMashupPrefs = {
  presetId: 'div4',
  unsolvedOnly: true,
  hideTags: true
}
const cfState = {
  tags: [],
  tagMode: 'all',
  minRating: 0,
  maxRating: 9999,
  includeUnrated: false,
  search: '',
  sort: 'rating-asc',
  onlySolved: 'all',
  showAllTags: false,
  showLeaderboard: true,
  lbPeriod: 'all',
  page: 1,
  pageSize: 50,
  spotlight: null
}

function getSolvedProblems() {
  try {
    const raw = localStorage.getItem('comprog:cf:solved')
    return new Set(raw ? JSON.parse(raw) : [])
  } catch {
    return new Set()
  }
}

function saveSolvedProblems(set) {
  try {
    localStorage.setItem('comprog:cf:solved', JSON.stringify(Array.from(set)))
  } catch { /* Storage is optional */ }
}

function getLinkedAccount() {
  try {
    const raw = localStorage.getItem('comprog:cf:account')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveLinkedAccount(profile) {
  try {
    if (!profile) localStorage.removeItem('comprog:cf:account')
    else localStorage.setItem('comprog:cf:account', JSON.stringify(profile))
  } catch { /* Storage is optional */ }
}

async function fetchLeaderboard() {
  const reqId = ++cfLeaderboardReqId
  try {
    const res = await fetch('/api/codeforces/leaderboard?period=' + encodeURIComponent(cfState.lbPeriod))
    if (reqId !== cfLeaderboardReqId) return cfLeaderboardData ?? []
    if (!res.ok) return cfLeaderboardData ?? []
    const data = await res.json()
    if (reqId !== cfLeaderboardReqId) return cfLeaderboardData ?? []
    cfLeaderboardData = Array.isArray(data?.entries) ? data.entries : []
    cfLeaderboardMeta = { ...data, fetchedAt: Date.now() }
    return cfLeaderboardData
  } catch {
    return cfLeaderboardData ?? []
  }
}

// The board updates itself: the server re-syncs every linked account on a timer and
// open Training pages poll for the new standings.
setInterval(() => {
  if (!cfLeaderboardRerender || !isTrainingRoute() || document.visibilityState !== 'visible') return
  fetchLeaderboard().then(() => cfLeaderboardRerender?.())
}, 60_000)

function timeAgo(iso) {
  const at = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(at)) return 'never'
  const s = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return Math.round(s / 60) + 'm ago'
  if (s < 86400) return Math.round(s / 3600) + 'h ago'
  return Math.round(s / 86400) + 'd ago'
}

async function postAccount(path, payload) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error || 'Could not reach the leaderboard.')
  return { status: res.status, data }
}

function storeLinkedProfile(data, token) {
  const solved = getSolvedProblems()
  for (const id of data.profile.solvedIds ?? []) solved.add(id)
  saveSolvedProblems(solved)
  const { solvedIds: _omit, ...summaryProfile } = data.profile
  saveLinkedAccount({ ...summaryProfile, token })
  cfChallenge = null
}

// Returns 'linked' when the account synced, or 'challenge' when ownership must be
// proven first (new handle, or a known handle from a new device).
async function linkCodeforcesHandle(handle) {
  const current = getLinkedAccount()
  const token = current && current.handle.toLowerCase() === handle.toLowerCase() ? current.token : undefined
  const { status, data } = await postAccount('/api/codeforces/link', { handle, token })
  if (status === 202 && data?.challenge) {
    cfChallenge = data.challenge
    return 'challenge'
  }
  if (!data?.profile) throw new Error('Could not link Codeforces account.')
  storeLinkedProfile(data, token)
  await fetchLeaderboard()
  return 'linked'
}

async function verifyCodeforcesHandle() {
  if (!cfChallenge) throw new Error('Start linking again.')
  const { data } = await postAccount('/api/codeforces/verify', { handle: cfChallenge.handle, challengeId: cfChallenge.id })
  if (!data?.profile || !data?.token) throw new Error('Verification did not complete.')
  storeLinkedProfile(data, data.token)
  await fetchLeaderboard()
}

async function loadCodeforcesData(forceRefresh = false) {
  if (cfDataset && !forceRefresh) return cfDataset
  const endpoints = forceRefresh
    ? [['/api/codeforces/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }], ['/api/codeforces'], ['/codeforces-problems.json']]
    : [['/api/codeforces'], ['/codeforces-problems.json']]
  for (const [url, opts] of endpoints) {
    try {
      const res = await fetch(url, opts)
      if (!res.ok) continue
      const packed = await res.json()
      if (packed?.items?.length) {
        cfDataset = unpackProblems(packed)
        return cfDataset
      }
    } catch { /* Try next fallback */ }
  }
  throw new Error('Could not load Codeforces problemset.')
}

function isTrainingRoute() {
  const raw = location.hash.slice(1).split('?')[0]
  return raw === 'training' || raw === 'python/training' || raw === 'cpp/training'
}

// Training Arena filters live in the hash query string so a filtered view is
// shareable and survives reloads: "#training?tag=dp&sort=rating-asc&page=2".
const TRAINING_SORTS = new Set(['rating-asc', 'rating-desc', 'solved-desc', 'solved-asc', 'contest-desc', 'contest-asc'])

function readTrainingState() {
  const query = location.hash.slice(1).split('?')[1] ?? ''
  const params = new URLSearchParams(query)
  const tag = params.get('tag')
  const sort = params.get('sort')
  const min = Number(params.get('min'))
  const max = Number(params.get('max'))
  const page = Number(params.get('page'))
  cfState.tags = tag ? [tag] : []
  cfState.sort = TRAINING_SORTS.has(sort) ? sort : 'rating-asc'
  cfState.minRating = Number.isFinite(min) && min > 0 ? min : 0
  cfState.maxRating = Number.isFinite(max) && max > 0 ? max : 9999
  cfState.search = params.get('q') ?? ''
  cfState.page = Number.isInteger(page) && page > 0 ? page : 1
}

function writeTrainingState() {
  if (!isTrainingRoute()) return
  const params = new URLSearchParams()
  if (cfState.tags[0]) params.set('tag', cfState.tags[0])
  if (cfState.sort !== 'rating-asc') params.set('sort', cfState.sort)
  if (cfState.minRating > 0) params.set('min', String(cfState.minRating))
  if (cfState.maxRating < 9999) params.set('max', String(cfState.maxRating))
  if (cfState.search.trim()) params.set('q', cfState.search.trim())
  if (cfState.page > 1) params.set('page', String(cfState.page))
  const query = params.toString()
  const next = '#training' + (query ? '?' + query : '')
  if (location.hash === next) return
  history.replaceState(null, '', next)
  lastRoute = next
}

function openTraining(tag) {
  cfState.spotlight = null
  cfState.page = 1
  cfState.search = ''
  cfState.tags = tag ? [tag] : []
  const next = '#training' + (tag ? '?tag=' + encodeURIComponent(tag) : '')
  if (location.hash === next) render()
  else location.hash = next
}

function openTrainingQuery(query = '') {
  const clean = String(query ?? '').trim()
  cfState.spotlight = null
  cfState.page = 1
  cfState.tags = []
  cfState.search = clean
  const next = '#training' + (clean ? '?q=' + encodeURIComponent(clean) : '')
  if (location.hash === next) render()
  else location.hash = next
}

function stopMashupTimer() {
  if (cfMashupTimer !== null) {
    clearInterval(cfMashupTimer)
    cfMashupTimer = null
  }
}

window.addEventListener('pagehide', stopMashupTimer)

function getMashupPreset(id) {
  return CF_MASHUP_PRESETS.find(item => item.id === id) ?? CF_MASHUP_PRESETS[0]
}

function formatMashupClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}

function getMashupRemainingSec(state) {
  if (!state) return 0
  const maxSec = Number.isFinite(Number(state.durationSec)) && Number(state.durationSec) > 0
    ? Math.round(Number(state.durationSec))
    : Infinity
  if (state.running && Number.isFinite(state.endsAt)) {
    return Math.min(maxSec, Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000)))
  }
  return Math.min(maxSec, Math.max(0, Math.round(Number(state.remainingSec) || 0)))
}

function loadMashupState() {
  try {
    const raw = localStorage.getItem(CF_MASHUP_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    if (!Array.isArray(parsed.slots) || !parsed.slots.length) return null
    const preset = getMashupPreset(parsed.presetId)
    const slots = parsed.slots
      .filter(s => s && typeof s === 'object' && typeof s.id === 'string' && typeof s.name === 'string' &&
        typeof s.url === 'string' && s.url.startsWith('https://codeforces.com/'))
      .map((s, idx) => ({
        slot: typeof s.slot === 'string' && s.slot ? s.slot : String.fromCharCode(65 + idx),
        target: Number.isFinite(Number(s.target)) ? Number(s.target) : (preset.targets[idx] ?? 1000),
        id: s.id,
        name: s.name,
        url: s.url,
        rating: Number.isFinite(Number(s.rating)) && Number(s.rating) > 0 ? Number(s.rating) : null,
        tags: Array.isArray(s.tags) ? s.tags.filter(t => typeof t === 'string') : []
      }))
    if (!slots.length) return null
    const durationSec = Number.isFinite(Number(parsed.durationSec)) && Number(parsed.durationSec) > 0
      ? Math.round(Number(parsed.durationSec))
      : preset.durationSec
    let running = Boolean(parsed.running)
    let endsAt = running && Number.isFinite(Number(parsed.endsAt)) ? Number(parsed.endsAt) : null
    let remainingSec = Number.isFinite(Number(parsed.remainingSec))
      ? Math.max(0, Math.min(durationSec, Math.round(Number(parsed.remainingSec))))
      : durationSec
    if (running) {
      if (endsAt === null) {
        running = false
      } else {
        const now = Date.now()
        const left = Math.ceil((endsAt - now) / 1000)
        remainingSec = Math.min(durationSec, Math.max(0, left))
        if (remainingSec <= 0) {
          running = false
          endsAt = null
        } else if (left > durationSec) {
          endsAt = now + durationSec * 1000
        }
      }
    }
    const state = {
      presetId: preset.id,
      unsolvedOnly: typeof parsed.unsolvedOnly === 'boolean' ? parsed.unsolvedOnly : true,
      hideTags: typeof parsed.hideTags === 'boolean' ? parsed.hideTags : true,
      durationSec,
      remainingSec,
      running,
      endsAt,
      slots
    }
    cfMashupPrefs.presetId = state.presetId
    cfMashupPrefs.unsolvedOnly = state.unsolvedOnly
    cfMashupPrefs.hideTags = state.hideTags
    return state
  } catch {
    return null
  }
}

function saveMashupState(state) {
  try {
    if (!state) localStorage.removeItem(CF_MASHUP_STORAGE_KEY)
    else localStorage.setItem(CF_MASHUP_STORAGE_KEY, JSON.stringify(state))
  } catch { /* Storage is optional */ }
}

function generateMashupSlots(problems, preset, { unsolvedOnly, solvedIds }) {
  const usedIds = new Set()
  const slots = []
  let widenedRange = false
  let includedSolved = false
  for (const [idx, target] of preset.targets.entries()) {
    let pool = problems.filter(p =>
      p.rating !== null &&
      Math.abs(p.rating - target) <= 100 &&
      !usedIds.has(p.id) &&
      (!unsolvedOnly || !solvedIds.has(p.id))
    )
    if (!pool.length) {
      pool = problems.filter(p =>
        p.rating !== null &&
        Math.abs(p.rating - target) <= 200 &&
        !usedIds.has(p.id) &&
        (!unsolvedOnly || !solvedIds.has(p.id))
      )
      if (pool.length) widenedRange = true
    }
    if (!pool.length && unsolvedOnly) {
      pool = problems.filter(p =>
        p.rating !== null &&
        Math.abs(p.rating - target) <= 100 &&
        !usedIds.has(p.id)
      )
      if (pool.length) includedSolved = true
    }
    if (!pool.length) {
      pool = problems.filter(p => p.rating !== null && !usedIds.has(p.id))
      if (pool.length) widenedRange = true
    }
    if (!pool.length) break
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (unsolvedOnly && solvedIds.has(pick.id)) includedSolved = true
    usedIds.add(pick.id)
    slots.push({
      slot: String.fromCharCode(65 + idx),
      target,
      id: pick.id,
      name: pick.name,
      url: pick.url,
      rating: pick.rating,
      tags: Array.isArray(pick.tags) ? pick.tags.slice() : []
    })
  }
  return { slots, widenedRange, includedSolved }
}

function renderMashupWorkbench({ problems = [], solvedIds, onSolvedChange } = {}) {
  stopMashupTimer()
  let mashup = loadMashupState()

  const details = node('details', '', 'cf-mashup')
  details.id = 'cf-mashup'
  details.open = pendingOpenMashup || Boolean(mashup?.slots?.length)

  const summary = node('summary', '', 'cf-mashup-summary')
  const summaryMain = node('div', '', 'cf-mashup-summary-main')
  const titleRow = node('div', '', 'cf-mashup-summary-title')
  titleRow.append(mashupIcon(), node('span', 'Virtual Mashup / Mock Contest'))
  const summaryMeta = node('span', '', 'cf-mashup-summary-meta')
  summaryMain.append(titleRow, summaryMeta)
  summary.append(summaryMain)

  const body = node('div', '', 'cf-mashup-body')

  // Controls row: Preset, Unsolved only, Hide topic tags, Generate Round
  const controls = node('div', '', 'cf-mashup-controls')

  const presetField = node('div', '', 'cf-mashup-field cf-mashup-field-preset')
  const presetLabel = node('label', 'Round preset', 'cf-control-label')
  presetLabel.htmlFor = 'cf-mashup-preset'
  const presetSelect = node('select', '', 'cf-select')
  presetSelect.id = 'cf-mashup-preset'
  for (const preset of CF_MASHUP_PRESETS) {
    const opt = node('option', preset.label)
    opt.value = preset.id
    presetSelect.append(opt)
  }
  presetSelect.value = cfMashupPrefs.presetId
  presetField.append(presetLabel, presetSelect)

  const checksWrap = node('div', '', 'cf-mashup-checks')

  const unsolvedLabel = node('label', '', 'cf-mashup-check')
  const unsolvedInput = document.createElement('input')
  unsolvedInput.type = 'checkbox'
  unsolvedInput.id = 'cf-mashup-unsolved'
  unsolvedInput.checked = cfMashupPrefs.unsolvedOnly
  unsolvedLabel.append(unsolvedInput, node('span', 'Unsolved only'))

  const hideTagsLabel = node('label', '', 'cf-mashup-check')
  const hideTagsInput = document.createElement('input')
  hideTagsInput.type = 'checkbox'
  hideTagsInput.id = 'cf-mashup-hide-tags'
  hideTagsInput.checked = cfMashupPrefs.hideTags
  hideTagsLabel.append(hideTagsInput, node('span', 'Hide topic tags'))

  checksWrap.append(unsolvedLabel, hideTagsLabel)

  const generateBtn = node('button', 'Generate Round', 'primary cf-mashup-gen-btn')
  generateBtn.type = 'button'

  controls.append(presetField, checksWrap, generateBtn)

  const notice = node('p', '', 'cf-mashup-notice')
  notice.setAttribute('role', 'status')
  notice.setAttribute('aria-live', 'polite')
  notice.hidden = true

  const boardHost = node('div', '', 'cf-mashup-board')

  // References updated on every 1s tick without re-creating the DOM table.
  let clockEl = null
  let scorePillEl = null
  let startBtnEl = null
  let pauseBtnEl = null
  let slotRowRefs = []

  function showNotice(text, kind = 'info') {
    if (!text) {
      notice.hidden = true
      notice.textContent = ''
      notice.className = 'cf-mashup-notice'
      return
    }
    notice.hidden = false
    notice.textContent = text
    notice.className = 'cf-mashup-notice is-' + kind
  }

  function countSolvedInRound() {
    if (!mashup?.slots?.length) return 0
    let count = 0
    for (const s of mashup.slots) {
      if (solvedIds.has(s.id)) count++
    }
    return count
  }

  function updateSummaryAndClock() {
    if (!mashup?.slots?.length) {
      const preset = getMashupPreset(presetSelect.value)
      summaryMeta.textContent = `${preset.shortLabel} · ${preset.durationLabel}`
      summaryMeta.classList.remove('is-cleared')
      return
    }
    const preset = getMashupPreset(mashup.presetId)
    const total = mashup.slots.length
    const solvedCount = countSolvedInRound()
    const cleared = total > 0 && solvedCount === total
    const remaining = getMashupRemainingSec(mashup)
    const clock = formatMashupClock(remaining)
    const expired = remaining <= 0 && !cleared

    summaryMeta.textContent = cleared
      ? `ROUND CLEARED · ${solvedCount}/${total} · ${clock}`
      : `${preset.shortLabel} · Solved ${solvedCount}/${total} · ${clock}`
    summaryMeta.classList.toggle('is-cleared', cleared)

    if (clockEl) {
      clockEl.textContent = clock
      clockEl.classList.toggle('is-running', mashup.running && !cleared)
      clockEl.classList.toggle('is-cleared', cleared)
      clockEl.classList.toggle('is-expired', expired)
    }
    if (scorePillEl) {
      scorePillEl.textContent = cleared
        ? `ROUND CLEARED · Solved ${solvedCount} / ${total} · Remaining ${clock}`
        : `Solved ${solvedCount} / ${total} · Remaining ${clock}`
      scorePillEl.classList.toggle('is-cleared', cleared)
      scorePillEl.classList.toggle('is-expired', expired)
    }
    if (startBtnEl) {
      startBtnEl.disabled = mashup.running
    }
    if (pauseBtnEl) {
      pauseBtnEl.disabled = !mashup.running
    }
  }

  function ensureMashupTimer() {
    stopMashupTimer()
    if (!mashup?.running) return
    cfMashupTimer = setInterval(() => {
      if (!isTrainingRoute() || !details.isConnected || !mashup?.running) {
        stopMashupTimer()
        return
      }
      const remaining = getMashupRemainingSec(mashup)
      if (remaining <= 0) {
        mashup.remainingSec = 0
        mashup.running = false
        mashup.endsAt = null
        saveMashupState(mashup)
        stopMashupTimer()
      }
      updateSummaryAndClock()
    }, 1000)
  }

  function syncSolvedRows() {
    for (const { slot, tr, checkBtn } of slotRowRefs) {
      const isSolved = solvedIds.has(slot.id)
      tr.classList.toggle('is-solved', isSolved)
      checkBtn.classList.toggle('is-solved', isSolved)
      checkBtn.setAttribute('aria-pressed', String(isSolved))
      checkBtn.title = isSolved ? 'Mark as unsolved' : 'Mark as solved'
      checkBtn.setAttribute('aria-label', (isSolved ? 'Solved ' : 'Mark solved ') + slot.id)
      setText(checkBtn, isSolved ? '✓' : '')
    }
    updateSummaryAndClock()
  }

  function renderBoard() {
    boardHost.replaceChildren()
    clockEl = null
    scorePillEl = null
    startBtnEl = null
    pauseBtnEl = null
    slotRowRefs = []

    if (!mashup?.slots?.length) {
      stopMashupTimer()
      boardHost.append(node(
        'p',
        'Pick a contest preset above and select Generate Round to build a timed mock contest from the Codeforces problemset.',
        'cf-mashup-empty'
      ))
      updateSummaryAndClock()
      return
    }

    const bar = node('div', '', 'cf-mashup-bar')
    const statusCluster = node('div', '', 'cf-mashup-status-cluster')
    scorePillEl = node('span', '', 'cf-mashup-score-pill')
    scorePillEl.setAttribute('aria-live', 'polite')
    clockEl = node('span', '', 'cf-mashup-clock')
    clockEl.setAttribute('aria-label', 'Countdown timer')
    statusCluster.append(clockEl, scorePillEl)

    const timerActions = node('div', '', 'cf-mashup-timer-actions')
    startBtnEl = node('button', 'Start', 'primary cf-mashup-btn')
    startBtnEl.type = 'button'
    startBtnEl.onclick = () => {
      if (!mashup || mashup.running) return
      const rem = getMashupRemainingSec(mashup)
      const startFrom = rem > 0 ? rem : mashup.durationSec
      mashup.remainingSec = startFrom
      mashup.running = true
      mashup.endsAt = Date.now() + startFrom * 1000
      saveMashupState(mashup)
      updateSummaryAndClock()
      ensureMashupTimer()
    }

    pauseBtnEl = node('button', 'Pause', 'cf-mashup-btn')
    pauseBtnEl.type = 'button'
    pauseBtnEl.onclick = () => {
      if (!mashup || !mashup.running) return
      mashup.remainingSec = getMashupRemainingSec(mashup)
      mashup.running = false
      mashup.endsAt = null
      saveMashupState(mashup)
      stopMashupTimer()
      updateSummaryAndClock()
    }

    const resetBtn = node('button', 'Reset', 'cf-mashup-btn')
    resetBtn.type = 'button'
    resetBtn.onclick = () => {
      if (!mashup) return
      mashup.remainingSec = mashup.durationSec
      mashup.running = false
      mashup.endsAt = null
      saveMashupState(mashup)
      stopMashupTimer()
      updateSummaryAndClock()
    }

    const clearBtn = node('button', 'Clear round', 'cf-mashup-btn cf-mashup-clear-btn')
    clearBtn.type = 'button'
    clearBtn.onclick = () => {
      stopMashupTimer()
      mashup = null
      saveMashupState(null)
      showNotice('')
      renderBoard()
    }

    timerActions.append(startBtnEl, pauseBtnEl, resetBtn, clearBtn)
    bar.append(statusCluster, timerActions)

    const wrap = node('div', '', 'table-wrap cf-mashup-table-wrap')
    const table = node('table', '', 'cf-mashup-table')
    const thead = node('thead')
    const htr = node('tr')
    for (const col of ['Done', 'Slot', 'Problem', 'Rating', 'Topics']) {
      const th = node('th', col)
      th.scope = 'col'
      htr.append(th)
    }
    thead.append(htr)

    const tbody = node('tbody')
    for (const slot of mashup.slots) {
      const isSolved = solvedIds.has(slot.id)
      const tr = node('tr', '', isSolved ? 'is-solved' : '')

      const tdDone = node('td', '', 'cf-td-status')
      const checkBtn = node('button', isSolved ? '✓' : '', 'cf-solve-btn' + (isSolved ? ' is-solved' : ''))
      checkBtn.type = 'button'
      checkBtn.title = isSolved ? 'Mark as unsolved' : 'Mark as solved'
      checkBtn.setAttribute('aria-label', (isSolved ? 'Solved ' : 'Mark solved ') + slot.id)
      checkBtn.setAttribute('aria-pressed', String(isSolved))
      checkBtn.onclick = () => {
        if (solvedIds.has(slot.id)) solvedIds.delete(slot.id)
        else solvedIds.add(slot.id)
        saveSolvedProblems(solvedIds)
        syncSolvedRows()
        onSolvedChange?.()
      }
      tdDone.append(checkBtn)

      const tdSlot = node('td', '', 'cf-mashup-td-slot')
      tdSlot.append(node('span', slot.slot, 'cf-mashup-slot'))

      const tdProb = node('td', '', 'cf-td-name')
      const pLink = link(`${slot.id} ${slot.name} ↗`, slot.url, 'cf-problem-link')
      pLink.target = '_blank'
      pLink.rel = 'noopener noreferrer'
      tdProb.append(pLink)

      const tdRating = node('td', '', 'cf-td-rating')
      const tier = ratingTier(slot.rating)
      const rBadge = node('span', slot.rating ? `${slot.rating}` : 'Unrated', 'cf-rating-badge ' + tier.className)
      rBadge.title = `${tier.label} (slot target ~${slot.target})`
      tdRating.append(rBadge)

      const tdTags = node('td', '', 'cf-mashup-td-tags')
      if (mashup.hideTags) {
        tdTags.append(node('span', 'Hidden (contest mode)', 'cf-mashup-tags-hidden'))
      } else if (slot.tags?.length) {
        const tagList = node('div', '', 'cf-row-tags')
        for (const t of slot.tags) tagList.append(node('span', t, 'cf-mashup-tag'))
        tdTags.append(tagList)
      } else {
        tdTags.append(node('span', 'No tags', 'cf-mashup-tags-hidden'))
      }

      tr.append(tdDone, tdSlot, tdProb, tdRating, tdTags)
      tbody.append(tr)
      slotRowRefs.push({ slot, tr, checkBtn })
    }
    table.append(thead, tbody)
    wrap.append(table)
    boardHost.append(bar, wrap)

    updateSummaryAndClock()
    ensureMashupTimer()
  }

  presetSelect.onchange = () => {
    cfMashupPrefs.presetId = presetSelect.value
    updateSummaryAndClock()
  }

  unsolvedInput.onchange = () => {
    cfMashupPrefs.unsolvedOnly = unsolvedInput.checked
    if (mashup) {
      mashup.unsolvedOnly = unsolvedInput.checked
      saveMashupState(mashup)
    }
  }

  hideTagsInput.onchange = () => {
    cfMashupPrefs.hideTags = hideTagsInput.checked
    if (mashup) {
      mashup.hideTags = hideTagsInput.checked
      saveMashupState(mashup)
      renderBoard()
    }
  }

  generateBtn.onclick = () => {
    const pool = problems.length ? problems : (cfDataset?.problems ?? [])
    if (!pool.length) {
      showNotice('Codeforces problemset is still loading. Try Generate Round again in a moment.', 'warn')
      return
    }
    const preset = getMashupPreset(presetSelect.value)
    cfMashupPrefs.presetId = preset.id
    cfMashupPrefs.unsolvedOnly = unsolvedInput.checked
    cfMashupPrefs.hideTags = hideTagsInput.checked
    const { slots, widenedRange, includedSolved } = generateMashupSlots(pool, preset, {
      unsolvedOnly: unsolvedInput.checked,
      solvedIds
    })
    if (!slots.length) {
      showNotice('Could not find rated problems for this preset. Try refreshing the problemset.', 'warn')
      return
    }
    stopMashupTimer()
    mashup = {
      presetId: preset.id,
      unsolvedOnly: unsolvedInput.checked,
      hideTags: hideTagsInput.checked,
      durationSec: preset.durationSec,
      remainingSec: preset.durationSec,
      running: false,
      endsAt: null,
      slots
    }
    saveMashupState(mashup)
    if (includedSolved) {
      showNotice('Generated round; some slots included already-solved problems because no unsolved ones remained in range.', 'info')
    } else if (widenedRange) {
      showNotice('Generated round; widened rating window slightly for a sparse slot.', 'info')
    } else {
      showNotice('')
    }
    details.open = true
    renderBoard()
  }

  body.append(controls, notice, boardHost)
  details.append(summary, body)
  details.addEventListener('toggle', () => {
    if (!cfDataset && details.open) pendingOpenMashup = true
  })
  renderBoard()
  return { element: details, syncSolved: syncSolvedRows }
}

function revealVirtualMashup({ consume = true } = {}) {
  const tool = $('cf-mashup')
  if (!tool) return
  if (consume) pendingOpenMashup = false
  tool.open = true
  tool.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const preset = $('cf-mashup-preset')
  if (preset) preset.focus({ preventScroll: true })
}

function openVirtualMashup() {
  closeSearch({ restoreFocus: false })
  pendingOpenMashup = true
  if (isTrainingRoute()) {
    if ($('cf-mashup')) {
      revealVirtualMashup({ consume: Boolean(cfDataset) })
    } else {
      renderTraining()
    }
  } else {
    location.hash = '#training'
  }
}

// "#cpp/<chapter>/<step>" or "#python/<chapter>/<step>". A bare "#<chapter>/<step>"
// is a legacy Python link and never switches the active course.
function readRoute() {
  const parts = location.hash.slice(1).split('/')
  if (parts[0] === 'cpp' || parts[0] === 'python') {
    if (!course || courseKey !== parts[0]) courseKey = parts[0]
    return parts.slice(1)
  }
  return parts
}

function renderQuizBlock(chapter, indices, inline = false) {
  const allQuizzes = chapter.quizzes ?? []
  if (!allQuizzes.length) return null
  const wrapper = node('section', '', inline ? 'quiz-section quiz-inline' : 'quiz-section quiz-full')
  wrapper.setAttribute('aria-label', inline ? 'Concept check quiz' : 'Chapter quiz')

  const head = node('div', '', 'quiz-header')

  const metaWrap = node('div', '', 'quiz-meta')
  const scoreBadge = node('span', '', 'quiz-score')
  scoreBadge.setAttribute('aria-live', 'polite')
  const resetBtn = node('button', 'Reset checks', 'quiz-reset')
  resetBtn.type = 'button'
  resetBtn.title = 'Clear answers in this check to retry'
  resetBtn.onclick = () => {
    for (const qIndex of indices) storage.remove(quizKey(chapter.id, qIndex))
    const replacement = renderQuizBlock(chapter, indices, inline)
    if (replacement) wrapper.replaceWith(replacement)
    renderProgress()
  }
  const updateScoreBadge = () => {
    const answeredCount = indices.filter(i => {
      const ans = quizAnswer(chapter.id, i)
      return ans !== null && !Number.isNaN(ans)
    }).length
    resetBtn.hidden = answeredCount === 0
    if (inline) {
      const correctCount = indices.filter(i => quizAnswer(chapter.id, i) === allQuizzes[i].answer).length
      const done = correctCount === indices.length
      setText(scoreBadge, done
        ? 'Solved ✓'
        : answeredCount > 0
          ? `${correctCount} / ${indices.length} correct`
          : 'Not answered yet')
      scoreBadge.classList.toggle('is-complete', done)
      return
    }
    const solved = quizScore(chapter)
    scoreBadge.textContent = solved + ' / ' + allQuizzes.length + ' correct'
    scoreBadge.classList.toggle('is-complete', solved === allQuizzes.length)
  }
  updateScoreBadge()
  metaWrap.append(scoreBadge, resetBtn)

  if (inline) {
    metaWrap.append(link('Chapter quiz →', lessonURL(chapter.id, 'quiz'), 'quiz-all-link'))
  }
  head.append(...(inline ? [node('h3', 'Quick check', 'quiz-heading')] : []), metaWrap)
  wrapper.append(head)

  const list = node('div', '', 'quiz-list')
  for (const qIndex of indices) {
    const item = allQuizzes[qIndex]
    if (!item) continue
    const card = node('article', '', 'quiz-card')
    const qLabel = node('div', 'Question ' + (indices.indexOf(qIndex) + 1) + ' of ' + indices.length, 'quiz-number')
    const prompt = prose('p', item.question, 'quiz-prompt')
    const optionsGrid = node('div', '', 'quiz-options')
    const order = optionOrder(item.question, item.options.length)
    const feedback = node('div', '', 'quiz-feedback')
    feedback.hidden = true
    feedback.setAttribute('role', 'status')
    feedback.setAttribute('aria-atomic', 'true')

    const applyState = () => {
      const chosen = quizAnswer(chapter.id, qIndex)
      const answered = chosen !== null && !Number.isNaN(chosen)
      const isCorrect = answered && chosen === item.answer
      card.classList.toggle('is-answered', answered)
      card.classList.toggle('is-correct', isCorrect)
      card.classList.toggle('is-wrong', answered && !isCorrect)
      for (const [place, btn] of Array.from(optionsGrid.children).entries()) {
        const optIndex = order[place]
        const selected = answered && chosen === optIndex
        const rightOption = answered && optIndex === item.answer
        btn.classList.toggle('selected', selected)
        btn.classList.toggle('correct', rightOption)
        btn.classList.toggle('wrong', selected && !isCorrect)
        btn.setAttribute('aria-pressed', selected ? 'true' : 'false')
      }
      if (answered) {
        feedback.hidden = false
        feedback.className = 'quiz-feedback ' + (isCorrect ? 'is-correct' : 'is-wrong')
        const status = node('strong', isCorrect ? '✓ Correct. ' : '✕ Not quite. ')
        const exp = prose('span', item.explanation)
        feedback.replaceChildren(status, exp)
      } else {
        feedback.hidden = true
      }
      updateScoreBadge()
      renderProgress()
    }

    for (const [place, optIndex] of order.entries()) {
      const btn = node('button', '', 'quiz-option')
      btn.type = 'button'
      const letter = node('span', String.fromCharCode(65 + place), 'quiz-option-key')
      const text = prose('span', item.options[optIndex], 'quiz-option-text')
      btn.append(letter, text)
      btn.onclick = () => {
        storage.set(quizKey(chapter.id, qIndex), String(optIndex))
        applyState()
      }
      optionsGrid.append(btn)
    }

    card.append(qLabel, prompt, optionsGrid, feedback)
    applyState()
    list.append(card)
  }
  wrapper.append(list)
  return wrapper
}

const realChapters = () => course.filter(item => item.lab)

function renderProgress() {
  const totalDrills = course.reduce((sum, item) => sum + chapterTotalDrills(item), 0)
  const solvedDrills = course.reduce((sum, item) => sum + chapterSolvedCount(item), 0)
  $('progress').max = Math.max(1, totalDrills)
  $('progress').value = solvedDrills
  const chapterDone = chapterSolvedCount(lesson)
  const chapterTotal = chapterTotalDrills(lesson)
  $('progress-label').textContent = lesson?.lab && !isPlanRoute()
    ? `${chapterDone}/${chapterTotal} in chapter · ${solvedDrills}/${totalDrills} total`
    : `${solvedDrills}/${totalDrills} drills passed`
  const onTraining = isTrainingRoute()
  for (const button of document.querySelectorAll('.course-switch button')) {
    const active = button.dataset.course === courseKey
    button.setAttribute('aria-pressed', String(active))
  }
  $('plan-nav').href = planURL()
  $('lessons-nav').href = lessonURL(lesson.id, storage.get('step:' + lesson.id) || firstStep(lesson))
  const place = onTraining ? 'training-nav' : isPlanRoute() ? 'plan-nav' : 'lessons-nav'
  for (const id of ['plan-nav', 'lessons-nav', 'training-nav']) {
    if (id === place) $(id).setAttribute('aria-current', 'page')
    else $(id).removeAttribute('aria-current')
  }
  const shell = $qs('.shell')
  if (shell) shell.classList.toggle('is-training-page', onTraining)
  outline.hidden = onTraining
  const progressWrap = $qs('.progress')
  if (progressWrap) progressWrap.hidden = onTraining

  const nav = $('outline')
  if (!nav.children.length || nav.dataset.course !== courseKey) {
    nav.replaceChildren()
    nav.dataset.course = courseKey
    delete nav.dataset.chapter
    for (const item of course) {
      const group = node('details', '', 'chapter-group')
      const summary = node('summary')
      summary.append(node('span', item.title, 'chapter-name'), node('span', '', 'chapter-count'))
      group.append(summary)
      const untaught = untaughtNotes(item)
      const pocketCards = isPocketCardSet(untaught)
      const extras = untaught.length
        ? [{
            id: 'notes',
            title: pocketCards ? `C++20 Pocket Cards (${untaught.length})` : 'Extra notes',
            kind: pocketCards ? 'card' : 'read',
            pocketHub: pocketCards
          }]
        : []
      for (const step of [...steps(item), ...extras]) {
        const a = link('', lessonURL(item.id, step.id), 'outline-step kind-' + (step.kind || 'read'))
        const tagMap = { video: 'Video', code: 'Code', quiz: 'Quiz', train: 'CF', card: 'Card', read: 'Read' }
        const badge = node('span', tagMap[step.kind] ?? 'Read', 'step-badge is-' + (step.kind || 'read'))
        const txt = node('span', step.title, 'step-label')
        a.append(badge, txt)
        if (step.drill) a.dataset.drillId = step.drill.id
        if (step.pocketHub) a.dataset.pocketHub = '1'
        if (item.notes.some(n => n.name === step.id)) a.dataset.note = step.id
        group.append(a)
      }
      nav.append(group)
    }
  }
  if (onTraining) return
  const activeStep = isPlanRoute() ? null : (storage.get('step:' + lesson.id) || firstStep(lesson))
  const route = isPlanRoute() ? planURL() : lessonURL(lesson.id, activeStep)
  const onPocketCard = Boolean(!isPlanRoute() && isSessionCard(lesson.notes.find(n => n.name === activeStep)))
  for (const [index, group] of Array.from(nav.querySelectorAll('.chapter-group')).entries()) {
    const item = course[index]
    if (item === lesson && nav.dataset.chapter !== item.id) group.open = true
    const total = chapterTotalDrills(item)
    const done = chapterSolvedCount(item)
    const count = group.querySelector('.chapter-count')
    count.textContent = total ? done + '/' + total : ''
    count.title = total ? done + ' of ' + total + ' drills passed' : ''
    count.classList.toggle('is-done', total > 0 && done === total)
    const itemDrills = chapterDrills(item)
    for (const anchor of group.querySelectorAll('a')) {
      const exactMatch = anchor.hash === route
      const active = exactMatch || Boolean(anchor.dataset.pocketHub && item === lesson && onPocketCard)
      anchor.classList.toggle('current', active)
      if (anchor.dataset.drillId) {
        const drillObj = itemDrills.find(d => d.id === anchor.dataset.drillId)
        const drillDone = drillObj ? drillPassed(item, drillObj) : accepted(anchor.dataset.drillId)
        anchor.classList.toggle('is-done', drillDone)
      }
      if (anchor.dataset.note) anchor.classList.toggle('is-done', lessonSeen(anchor.dataset.note))
      if (exactMatch) anchor.setAttribute('aria-current', 'page')
      else anchor.removeAttribute('aria-current')
    }
  }
  nav.dataset.chapter = lesson.id
}

function renderTraining() {
  stopMashupTimer()
  setFocusMode(false)
  planBackupStatus = null
  const reading = $('reading')
  reading.querySelector('video')?.pause()
  reading.replaceChildren()
  activeVisualizers.forEach(visualizer => visualizer.destroy())
  activeVisualizers = []
  lesson = lesson ?? course[0]
  document.title = 'Codeforces training | ComProg'
  $('title').textContent = 'Codeforces training'
  $('position').textContent = 'Every rated problem, by topic and difficulty'
  $('tabs').replaceChildren()
  $('workspace').hidden = true
  $('tutor').hidden = true
  $('check').hidden = true
  $('layout').classList.remove('with-editor')
  $('layout').classList.add('is-full-width')
  reading.classList.remove('is-video', 'is-quiz', 'panel-enter')
  reading.classList.add('is-training')
  void reading.offsetWidth
  reading.classList.add('panel-enter')
  $('pagination').replaceChildren()
  renderProgress()

  const container = node('div', '', 'cf-arena')
  reading.append(container)

  if (!cfDataset) {
    const loadingSolvedIds = getSolvedProblems()
    const mashupPanel = renderMashupWorkbench({ problems: [], solvedIds: loadingSolvedIds })
    const loadingBox = node('div', 'Loading 11,500+ Codeforces problems, tags, and ratings…', 'cf-loading')
    container.append(mashupPanel.element, loadingBox)
    if (pendingOpenMashup) requestAnimationFrame(() => revealVirtualMashup({ consume: false }))
    const showRetry = () => {
      cfLoading = false
      loadingBox.replaceChildren(
        node('p', 'Could not load the Codeforces problemset. Check your connection, then try again.', 'cf-load-error'),
        node('button', 'Retry ↻', 'primary cf-retry-btn')
      )
      loadingBox.querySelector('.cf-retry-btn').onclick = () => {
        loadingBox.replaceChildren(node('p', 'Loading 11,500+ Codeforces problems, tags, and ratings…'))
        void load()
      }
    }
    const load = () => {
      if (cfLoading) return
      cfLoading = true
      loadCodeforcesData().then(() => {
        cfLoading = false
        if (isTrainingRoute()) renderTraining()
      }).catch(showRetry)
    }
    if (!cfLoading) load()
    return
  }

  readTrainingState()
  const { problems, tags, tagCounts } = cfDataset
  const solvedIds = getSolvedProblems()

  // Top Header & Stats Deck
  const topBar = node('div', '', 'cf-top-bar')
  const statsRow = node('div', '', 'cf-stats-row')
  const totalStat = node('div', '', 'cf-stat-card')
  totalStat.append(node('span', 'Problems', 'cf-stat-label'), node('strong', problems.length.toLocaleString(), 'cf-stat-val'))
  const tagsStat = node('div', '', 'cf-stat-card')
  tagsStat.append(node('span', 'Topic tags', 'cf-stat-label'), node('strong', String(tags.length), 'cf-stat-val'))
  const matchStatVal = node('strong', '0', 'cf-stat-val is-accent')
  const matchStat = node('div', '', 'cf-stat-card')
  matchStat.append(node('span', 'Match your filter', 'cf-stat-label'), matchStatVal)
  const solvedStatVal = node('strong', String(solvedIds.size), 'cf-stat-val')
  const solvedStat = node('div', '', 'cf-stat-card')
  solvedStat.append(node('span', 'Solved by you', 'cf-stat-label'), solvedStatVal)
  statsRow.append(totalStat, tagsStat, matchStat, solvedStat)

  const actionBtns = node('div', '', 'cf-actions')
  const randomBtn = node('button', 'Pick a random problem', 'primary cf-random-btn')
  randomBtn.type = 'button'
  const syncBtn = node('button', 'Sync Codeforces ↻', 'cf-sync-btn')
  syncBtn.type = 'button'
  syncBtn.onclick = async () => {
    if (syncBtn.disabled) return
    syncBtn.disabled = true
    syncBtn.textContent = 'Syncing…'
    try {
      // Refresh the problemset and, when a handle is linked, its solved list together.
      const currentHandle = getLinkedAccount()?.handle
      if (currentHandle) await linkCodeforcesHandle(currentHandle)
      await loadCodeforcesData(true)
      if (isTrainingRoute()) renderTraining()
      else {
        setText(syncBtn, 'Synced ✓')
        setTimeout(() => { setText(syncBtn, 'Sync Codeforces ↻'); syncBtn.disabled = false }, 1800)
      }
    } catch {
      syncBtn.textContent = 'Sync Failed'
      setTimeout(() => { setText(syncBtn, 'Sync Codeforces ↻'); syncBtn.disabled = false }, 1800)
    }
  }
  actionBtns.append(randomBtn, syncBtn)
  topBar.append(statsRow, actionBtns)

  // Codeforces Account Linking & Leaderboard Panel
  const accountAndBoard = node('div', '', 'cf-social-grid')

  // 1. Account Link Card
  const accountCard = node('section', '', 'cf-account-card')
  accountCard.setAttribute('aria-label', 'Link Codeforces Account')
  const linked = getLinkedAccount()

  let linking = false

  function renderAccountCard(errorMsg = '', pendingHandle = '') {
    accountCard.replaceChildren()
    const solvedIds = getSolvedProblems()
    const currentLinked = getLinkedAccount()
    const head = node('div', '', 'cf-section-head')
    head.append(
      node('h2', 'Your Codeforces account', 'cf-section-title'),
      node('span', currentLinked ? 'Linked ✓' : 'Not linked', 'cf-status-pill' + (currentLinked ? ' is-linked' : ''))
    )
    accountCard.append(head)

    if (cfChallenge && cfChallenge.expiresAt > Date.now()) {
      const c = cfChallenge
      const problemId = `${c.problem.contestId}${c.problem.index}`
      const panel = node('div', '', 'cf-challenge')
      panel.append(node('p', `Prove you own ${c.handle} so nobody else can claim it:`, 'cf-account-desc'))
      const steps = node('ol', '', 'cf-challenge-steps')
      const step1 = node('li')
      const pLink = link(`Problem ${problemId} · ${c.problem.name} ↗`, `https://codeforces.com/problemset/problem/${c.problem.contestId}/${c.problem.index}`, 'cf-problem-link')
      pLink.target = '_blank'
      pLink.rel = 'noopener noreferrer'
      step1.append(document.createTextNode('Open '), pLink, document.createTextNode(` while logged in as ${c.handle}.`))
      const step2 = node('li')
      step2.append(document.createTextNode('Submit any code that fails to compile, for example '), node('code', 'compile error'), document.createTextNode('.'))
      const minutes = Math.max(1, Math.round((c.expiresAt - Date.now()) / 60000))
      steps.append(step1, step2, node('li', `Press Verify within ${minutes} min.`))
      const actions = node('div', '', 'cf-linked-actions')
      const verifyBtn = node('button', 'Verify', 'primary cf-link-btn')
      verifyBtn.type = 'button'
      verifyBtn.onclick = async () => {
        verifyBtn.disabled = true
        verifyBtn.textContent = 'Checking…'
        try {
          await verifyCodeforcesHandle()
          renderTraining()
        } catch (err) {
          renderAccountCard(err.message || 'Verification failed.')
        }
      }
      const cancelBtn = node('button', 'Cancel', 'cf-mini-btn')
      cancelBtn.type = 'button'
      cancelBtn.onclick = () => { cfChallenge = null; renderAccountCard() }
      actions.append(verifyBtn, cancelBtn)
      panel.append(steps, actions)
      accountCard.append(panel)
      if (errorMsg) accountCard.append(node('p', errorMsg, 'cf-account-error'))
      return
    }

    if (currentLinked) {
      const profileRow = node('div', '', 'cf-linked-profile')
      const tier = ratingTier(currentLinked.rating)
      const handleWrap = node('div', '', 'cf-linked-main')
      const hLink = link(currentLinked.handle + ' ↗', 'https://codeforces.com/profile/' + encodeURIComponent(currentLinked.handle), 'cf-linked-handle')
      hLink.target = '_blank'
      hLink.rel = 'noopener noreferrer'
      const rBadge = node('span', currentLinked.rating ? `${currentLinked.rating} · ${tier.label}` : 'Unrated', 'cf-rating-badge ' + tier.className)
      const solvedBadge = node('span', `${(currentLinked.solvedCount ?? solvedIds.size).toLocaleString()} Solved on CF`, 'cf-solved-pill')
      handleWrap.append(hLink, rBadge, solvedBadge)

      const btnRow = node('div', '', 'cf-linked-actions')
      const resyncBtn = node('button', 'Sync ↻', 'cf-mini-btn')
      resyncBtn.type = 'button'
      resyncBtn.onclick = async () => {
        resyncBtn.disabled = true
        resyncBtn.textContent = 'Syncing…'
        try {
          const outcome = await linkCodeforcesHandle(currentLinked.handle)
          if (outcome === 'challenge') renderAccountCard()
          else renderTraining()
        } catch (err) {
          renderAccountCard(err.message || 'Sync failed.')
        }
      }
      const unlinkBtn = node('button', 'Unlink device', 'cf-mini-btn')
      unlinkBtn.type = 'button'
      unlinkBtn.title = 'Forget this handle in this browser. You stay on the leaderboard.'
      unlinkBtn.onclick = () => {
        saveLinkedAccount(null)
        renderAccountCard()
        renderLeaderboardCard()
      }
      btnRow.append(resyncBtn, unlinkBtn)
      if (currentLinked.token) {
        const leaveBtn = node('button', 'Leave board', 'cf-mini-btn')
        leaveBtn.type = 'button'
        leaveBtn.onclick = async () => {
          if (!confirm(`Remove ${currentLinked.handle} from the leaderboard?`)) return
          try {
            await postAccount('/api/codeforces/leave', { handle: currentLinked.handle, token: currentLinked.token })
            saveLinkedAccount(null)
            await fetchLeaderboard()
            renderAccountCard()
            renderLeaderboardCard()
          } catch (err) {
            renderAccountCard(err.message || 'Could not leave the leaderboard.')
          }
        }
        btnRow.append(leaveBtn)
      }
      profileRow.append(handleWrap, btnRow)
      accountCard.append(profileRow)
    } else {
      const desc = node('p', 'Link your Codeforces handle to import your accepted problems and join the live leaderboard. You verify ownership once with a quick compile-error submission.', 'cf-account-desc')
      const form = node('form', '', 'cf-link-form')
      const input = node('input', '', 'cf-input')
      input.id = 'cf-handle-input'
      input.type = 'text'
      input.required = true
      input.minLength = 3
      input.maxLength = 24
      input.placeholder = 'Codeforces handle (e.g. tourist)'
      input.setAttribute('aria-label', 'Codeforces handle')
      input.value = pendingHandle
      const submitBtn = node('button', 'Link account', 'primary cf-link-btn')
      submitBtn.type = 'submit'
      form.append(input, submitBtn)
      form.onsubmit = async event => {
        event.preventDefault()
        if (linking) return
        const handle = input.value.trim()
        if (!/^[A-Za-z0-9_.-]{3,24}$/.test(handle)) {
          renderAccountCard('Codeforces handles are 3–24 letters, digits, "_", "." or "-".', handle)
          return
        }
        linking = true
        submitBtn.disabled = true
        submitBtn.textContent = 'Linking…'
        try {
          const outcome = await linkCodeforcesHandle(handle)
          if (outcome === 'challenge') renderAccountCard()
          else renderTraining()
        } catch (err) {
          renderAccountCard(err.message || 'Could not link handle.', handle)
        } finally {
          linking = false
        }
      }
      accountCard.append(desc, form)
    }
    if (errorMsg) {
      accountCard.append(node('p', errorMsg, 'cf-account-error'))
    }
  }

  // 2. Leaderboard Card (Sorted by Problems Solved)
  const leaderboardCard = node('section', '', 'cf-leaderboard-card')
  leaderboardCard.setAttribute('aria-label', 'Codeforces Solved Problems Leaderboard')

  function renderLeaderboardCard() {
    leaderboardCard.replaceChildren()
    const entries = cfLeaderboardData ?? []
    const currentLinked = getLinkedAccount()

    const head = node('div', '', 'cf-section-head')
    const titleSpan = node('h2', 'Leaderboard', 'cf-section-title')
    const headActions = node('div', '', 'cf-tag-cloud-actions')
    const refreshLbBtn = node('button', 'Refresh ↻', 'cf-mini-btn')
    refreshLbBtn.type = 'button'
    refreshLbBtn.onclick = async () => {
      refreshLbBtn.disabled = true
      refreshLbBtn.textContent = 'Loading…'
      await fetchLeaderboard()
      renderLeaderboardCard()
    }
    const toggleLbBtn = node('button', cfState.showLeaderboard ? 'Hide' : 'Show', 'cf-mini-btn')
    toggleLbBtn.type = 'button'
    toggleLbBtn.onclick = () => {
      cfState.showLeaderboard = !cfState.showLeaderboard
      renderLeaderboardCard()
    }
    headActions.append(refreshLbBtn, toggleLbBtn)
    head.append(titleSpan, headActions)
    leaderboardCard.append(head)

    if (!cfState.showLeaderboard) return

    const bar = node('div', '', 'cf-lb-toolbar')
    const tabs = node('div', '', 'cf-lb-tabs')
    tabs.setAttribute('role', 'group')
    tabs.setAttribute('aria-label', 'Leaderboard period')
    for (const [value, label] of [['week', 'This week'], ['month', 'This month'], ['all', 'All-time']]) {
      const tab = node('button', label, 'cf-lb-tab' + (cfState.lbPeriod === value ? ' is-active' : ''))
      tab.type = 'button'
      tab.setAttribute('aria-pressed', String(cfState.lbPeriod === value))
      tab.onclick = async () => {
        if (cfState.lbPeriod === value) return
        cfState.lbPeriod = value
        await fetchLeaderboard()
        renderLeaderboardCard()
      }
      tabs.append(tab)
    }
    const meta = cfLeaderboardMeta
    const live = node('span', meta?.refreshing
      ? 'Live · syncing Codeforces now…'
      : `Live · synced ${timeAgo(meta?.lastRefreshAt)}`, 'cf-lb-live')
    live.title = 'Every linked account re-syncs from Codeforces automatically.'
    bar.append(tabs, live)
    leaderboardCard.append(bar)

    if (!entries.length) {
      leaderboardCard.append(node('p', (cfLeaderboardMeta?.totalUsers ?? 0) > 0
        ? 'Nobody has solved anything in this period yet. The first accepted solution takes #1.'
        : 'No accounts linked yet. Link your handle and you take #1.', 'cf-leaderboard-empty'))
      return
    }

    const scoreOf = e => cfState.lbPeriod === 'all' ? (Number(e.solvedCount) || 0) : (Number(e.periodSolved) || 0)
    const topSolved = Math.max(1, ...entries.map(scoreOf))
    const lbWrap = node('div', '', 'cf-leaderboard-table-wrap')
    const lbTable = node('table', '', 'cf-table cf-leaderboard-table')
    const thead = node('thead')
    const htr = node('tr')
    const solvedCol = cfState.lbPeriod === 'all' ? 'Solved' : `Solved ${cfState.lbPeriod === 'week' ? 'this week' : 'this month'}`
    for (const col of ['Rank', 'Handle', 'Rating', 'Best rating', solvedCol]) {
      const th = node('th', col)
      th.scope = 'col'
      htr.append(th)
    }
    thead.append(htr)

    const tbody = node('tbody')
    for (const entry of entries) {
      const isMe = currentLinked && String(currentLinked.handle).toLowerCase() === String(entry.handle).toLowerCase()
      const tr = node('tr', '', isMe ? 'is-me' : '')

      const tdRank = node('td', `#${entry.position}`, 'cf-lb-rank')

      const tdHandle = node('td', '', 'cf-lb-handle-cell')
      const hLink = link(entry.handle + ' ↗', 'https://codeforces.com/profile/' + encodeURIComponent(entry.handle), 'cf-problem-link')
      hLink.target = '_blank'
      hLink.rel = 'noopener noreferrer'
      tdHandle.append(hLink)
      if (isMe) tdHandle.append(node('span', 'YOU', 'cf-you-badge'))

      const tier = ratingTier(entry.rating)
      const tdRating = node('td')
      tdRating.append(node('span', entry.rating ? `${entry.rating} · ${tier.label}` : 'Unrated', 'cf-rating-badge ' + tier.className))

      const tdMax = node('td', entry.maxRating ? `${entry.maxRating}` : '—', 'cf-td-solved')

      const tdSolved = node('td', '', 'cf-lb-solved-cell')
      const solvedRow = node('div', '', 'cf-lb-solved-row')
      const solvedNum = node('strong', `${scoreOf(entry).toLocaleString()} solved`, 'cf-lb-solved-num')
      solvedNum.title = `${(entry.solvedCount ?? 0).toLocaleString()} all-time · last AC ${timeAgo(entry.lastSolvedAt)}`
      const barTrack = node('div', '', 'cf-lb-bar-track')
      const barFill = node('div', '', 'cf-lb-bar-fill')
      const pct = Math.max(4, Math.round((scoreOf(entry) / topSolved) * 100))
      barFill.style.width = `${pct}%`
      barTrack.append(barFill)
      solvedRow.append(solvedNum, barTrack)
      tdSolved.append(solvedRow)

      tr.append(tdRank, tdHandle, tdRating, tdMax, tdSolved)
      tbody.append(tr)
    }
    lbTable.append(thead, tbody)
    lbWrap.append(lbTable)
    leaderboardCard.append(lbWrap)
  }

  renderAccountCard()
  renderLeaderboardCard()
  cfLeaderboardRerender = renderLeaderboardCard
  accountAndBoard.append(accountCard, leaderboardCard)
  if (cfLeaderboardData === null) {
    fetchLeaderboard().then(() => {
      if (isTrainingRoute()) renderLeaderboardCard()
    })
  }
  if (linked && !linked.syncedThisSession) {
    linked.syncedThisSession = true
    saveLinkedAccount(linked)
  }

  // Virtual Mashup / Timed Mock Contest Simulator (below account/leaderboard, above problem filters)
  const mashupPanel = renderMashupWorkbench({
    problems,
    solvedIds,
    onSolvedChange: () => refreshTable()
  })

  // Controls Deck: Search, Tag Dropdown, Sort by Rating, Min/Max Rating, Status
  const controls = node('div', '', 'cf-controls-grid')

  // 1. Search Box
  const searchGroup = node('div', '', 'cf-control-group')
  const searchLabel = node('label', 'Search', 'cf-control-label')
  searchLabel.htmlFor = 'cf-search'
  const searchInput = node('input', '', 'cf-input')
  searchInput.id = 'cf-search'
  searchInput.type = 'search'
  searchInput.placeholder = 'ID or title, such as 4A'
  searchInput.value = cfState.search
  searchGroup.append(searchLabel, searchInput)

  // 2. Tag Selector Dropdown
  const tagSelectGroup = node('div', '', 'cf-control-group')
  const tagSelectLabel = node('label', 'Topic', 'cf-control-label')
  tagSelectLabel.htmlFor = 'cf-tag-select'
  const tagSelect = node('select', '', 'cf-select')
  tagSelect.id = 'cf-tag-select'
  const allTagOpt = node('option', `All topics (${problems.length.toLocaleString()})`)
  allTagOpt.value = ''
  tagSelect.append(allTagOpt)
  for (const t of tags) {
    const opt = node('option', `${t} (${(tagCounts[t] ?? 0).toLocaleString()})`)
    opt.value = t
    tagSelect.append(opt)
  }
  tagSelect.value = cfState.tags[0] ?? ''
  tagSelectGroup.append(tagSelectLabel, tagSelect)

  // 3. Sort By Selector
  const sortGroup = node('div', '', 'cf-control-group')
  const sortLabel = node('label', 'Sort by', 'cf-control-label')
  sortLabel.htmlFor = 'cf-sort-select'
  const sortSelect = node('select', '', 'cf-select')
  sortSelect.id = 'cf-sort-select'
  const sortOptions = [
    ['rating-asc', 'Rating, low to high'],
    ['rating-desc', 'Rating, high to low'],
    ['solved-desc', 'Most solved'],
    ['solved-asc', 'Least solved'],
    ['contest-desc', 'Newest contests'],
    ['contest-asc', 'Oldest contests']
  ]
  for (const [val, labelText] of sortOptions) {
    const opt = node('option', labelText)
    opt.value = val
    sortSelect.append(opt)
  }
  sortSelect.value = cfState.sort
  sortGroup.append(sortLabel, sortSelect)

  // 4. Rating Range (Min / Max)
  const rangeGroup = node('div', '', 'cf-control-group')
  const rangeLabel = node('label', 'Rating', 'cf-control-label')
  const rangeRow = node('div', '', 'cf-range-row')
  const minSelect = node('select', '', 'cf-select')
  minSelect.id = 'cf-min-rating'
  minSelect.setAttribute('aria-label', 'Minimum rating')
  const minAny = node('option', 'Any min')
  minAny.value = '0'
  minSelect.append(minAny)
  const maxSelect = node('select', '', 'cf-select')
  maxSelect.id = 'cf-max-rating'
  maxSelect.setAttribute('aria-label', 'Maximum rating')
  const maxAny = node('option', 'Any max')
  maxAny.value = '9999'
  maxSelect.append(maxAny)
  for (let r = 800; r <= 3500; r += 100) {
    const oMin = node('option', `≥ ${r}`)
    oMin.value = String(r)
    minSelect.append(oMin)
    const oMax = node('option', `≤ ${r}`)
    oMax.value = String(r)
    maxSelect.append(oMax)
  }
  minSelect.value = String(cfState.minRating)
  maxSelect.value = String(cfState.maxRating)
  rangeRow.append(minSelect, maxSelect)
  rangeGroup.append(rangeLabel, rangeRow)

  // 5. Status & Multi-Tag Mode
  const statusGroup = node('div', '', 'cf-control-group')
  const statusLabel = node('label', 'Status and topic match', 'cf-control-label')
  const statusRow = node('div', '', 'cf-range-row')
  const statusSelect = node('select', '', 'cf-select')
  statusSelect.id = 'cf-status-select'
  statusSelect.setAttribute('aria-label', 'Problem status filter')
  for (const [val, txt] of [['all', 'Any status'], ['unsolved', 'Unsolved'], ['solved', 'Solved']]) {
    const o = node('option', txt)
    o.value = val
    statusSelect.append(o)
  }
  statusSelect.value = cfState.onlySolved
  const modeSelect = node('select', '', 'cf-select')
  modeSelect.id = 'cf-tag-mode'
  modeSelect.setAttribute('aria-label', 'Multiple tag match mode')
  for (const [val, txt] of [['all', 'All topics'], ['any', 'Any topic']]) {
    const o = node('option', txt)
    o.value = val
    modeSelect.append(o)
  }
  modeSelect.value = cfState.tagMode
  statusRow.append(statusSelect, modeSelect)
  statusGroup.append(statusLabel, statusRow)

  controls.append(searchGroup, tagSelectGroup, sortGroup, rangeGroup, statusGroup)

  // Quick Rating Tier Pills
  const tierBar = node('div', '', 'cf-tier-bar')
  const tiers = [
    { label: 'All rated', min: 0, max: 9999, unrated: false, cls: '' },
    { label: '800–1100 Newbie', min: 800, max: 1100, unrated: false, cls: 'cf-newbie' },
    { label: '1200–1300 Pupil', min: 1200, max: 1300, unrated: false, cls: 'cf-pupil' },
    { label: '1400–1500 Specialist', min: 1400, max: 1500, unrated: false, cls: 'cf-specialist' },
    { label: '1600–1800 Expert', min: 1600, max: 1800, unrated: false, cls: 'cf-expert' },
    { label: '1900–2000 CM', min: 1900, max: 2000, unrated: false, cls: 'cf-cm' },
    { label: '2100–2300 Master', min: 2100, max: 2300, unrated: false, cls: 'cf-master' },
    { label: '2400+ GM', min: 2400, max: 9999, unrated: false, cls: 'cf-gm' },
    { label: 'Include unrated', min: 0, max: 9999, unrated: true, cls: 'cf-unrated' }
  ]
  const tierBtns = tiers.map(tier => {
    const btn = node('button', tier.label, 'cf-tier-pill ' + tier.cls)
    btn.type = 'button'
    btn.onclick = () => {
      cfState.minRating = tier.min
      cfState.maxRating = tier.max
      cfState.includeUnrated = tier.unrated
      minSelect.value = String(tier.min)
      maxSelect.value = String(tier.max)
      cfState.page = 1
      cfState.spotlight = null
      refreshTable()
    }
    tierBar.append(btn)
    return { btn, tier }
  })

  // Interactive Tag Pills Cloud
  const tagCloudWrap = node('div', '', 'cf-tag-cloud-wrap')
  const tagCloudHead = node('div', '', 'cf-tag-cloud-head')
  const tagCloudTitle = node('span', 'Topics, pick one or more', 'cf-control-label')
  const tagCloudActions = node('div', '', 'cf-tag-cloud-actions')
  const clearTagsBtn = node('button', 'Clear filters', 'cf-mini-btn')
  clearTagsBtn.type = 'button'
  clearTagsBtn.onclick = () => {
    cfState.tags = []
    cfState.minRating = 0
    cfState.maxRating = 9999
    cfState.includeUnrated = false
    cfState.search = ''
    cfState.onlySolved = 'all'
    cfState.page = 1
    cfState.spotlight = null
    searchInput.value = ''
    tagSelect.value = ''
    minSelect.value = '0'
    maxSelect.value = '9999'
    statusSelect.value = 'all'
    refreshTable()
  }
  const toggleAllTagsBtn = node('button', cfState.showAllTags ? 'Show fewer' : `Show all ${tags.length}`, 'cf-mini-btn')
  toggleAllTagsBtn.type = 'button'
  const tagCloud = node('div', '', 'cf-tag-cloud')

  function buildTagPills() {
    tagCloud.replaceChildren()
    const visibleTags = cfState.showAllTags ? tags : tags.slice(0, 18)
    for (const t of visibleTags) {
      const active = cfState.tags.includes(t)
      const pill = node('button', '', 'cf-tag-pill' + (active ? ' is-active' : ''))
      pill.type = 'button'
      pill.setAttribute('aria-pressed', String(active))
      pill.append(node('span', t, 'cf-tag-name'), node('span', String(tagCounts[t] ?? 0), 'cf-tag-count'))
      pill.onclick = () => {
        if (cfState.tags.includes(t)) {
          cfState.tags = cfState.tags.filter(x => x !== t)
        } else {
          cfState.tags = [...cfState.tags, t]
        }
        tagSelect.value = cfState.tags[0] ?? ''
        cfState.page = 1
        cfState.spotlight = null
        refreshTable()
      }
      tagCloud.append(pill)
    }
  }
  toggleAllTagsBtn.onclick = () => {
    cfState.showAllTags = !cfState.showAllTags
    toggleAllTagsBtn.textContent = cfState.showAllTags ? 'Show fewer' : `Show all ${tags.length}`
    buildTagPills()
  }
  tagCloudActions.append(toggleAllTagsBtn, clearTagsBtn)
  tagCloudHead.append(tagCloudTitle, tagCloudActions)
  tagCloudWrap.append(tagCloudHead, tagCloud)

  const spotlightBox = node('div', '', 'cf-spotlight')
  spotlightBox.hidden = true

  const tableWrap = node('div', '', 'cf-table-wrap')
  const pagerWrap = node('div', '', 'cf-pager')

  function refreshTable() {
    buildTagPills()
    for (const { btn, tier } of tierBtns) {
      const active = cfState.minRating === tier.min && cfState.maxRating === tier.max && cfState.includeUnrated === tier.unrated
      btn.classList.toggle('is-active', active)
    }

    const filtered = filterAndSortProblems(problems, {
      tags: cfState.tags,
      tagMode: cfState.tagMode,
      minRating: cfState.minRating,
      maxRating: cfState.maxRating,
      includeUnrated: cfState.includeUnrated,
      search: cfState.search,
      sort: cfState.sort,
      onlySolved: cfState.onlySolved,
      solvedIds
    })

    matchStatVal.textContent = filtered.length.toLocaleString()
    solvedStatVal.textContent = solvedIds.size.toLocaleString()
    writeTrainingState()

    randomBtn.onclick = () => {
      if (!filtered.length) return
      const pick = filtered[Math.floor(Math.random() * filtered.length)]
      cfState.spotlight = pick
      renderSpotlight()
    }

    function renderSpotlight() {
      if (!cfState.spotlight) {
        spotlightBox.hidden = true
        return
      }
      const p = cfState.spotlight
      const tier = ratingTier(p.rating)
      spotlightBox.hidden = false
      spotlightBox.replaceChildren()
      const head = node('div', '', 'cf-spotlight-head')
      head.append(
        node('span', 'Random pick', 'cf-control-label'),
        node('span', p.rating ? `${p.rating} (${tier.label})` : 'Unrated', 'cf-rating-badge ' + tier.className)
      )
      const titleLink = link(`${p.id} ${p.name} ↗`, p.url, 'cf-spotlight-title')
      titleLink.target = '_blank'
      titleLink.rel = 'noopener noreferrer'
      const tagRow = node('div', '', 'cf-row-tags')
      for (const t of p.tags) {
        tagRow.append(node('span', t, 'cf-row-tag'))
      }
      spotlightBox.append(head, titleLink, tagRow)
    }
    renderSpotlight()

    const totalPages = Math.max(1, Math.ceil(filtered.length / cfState.pageSize))
    if (cfState.page > totalPages) cfState.page = totalPages
    const startIdx = (cfState.page - 1) * cfState.pageSize
    const pageItems = filtered.slice(startIdx, startIdx + cfState.pageSize)

    const table = node('table', '', 'cf-table')
    const thead = node('thead')
    const htr = node('tr')
    for (const h of ['Done', 'ID', 'Problem', 'Topics', 'Rating', 'Solved by']) {
      const th = node('th', h)
      th.scope = 'col'
      htr.append(th)
    }
    thead.append(htr)

    const tbody = node('tbody')
    if (!pageItems.length) {
      const emptyTr = node('tr')
      const td = node('td', 'No problems match these filters. Try broadening your rating range or clearing a tag.', 'cf-empty-cell')
      td.colSpan = 6
      emptyTr.append(td)
      tbody.append(emptyTr)
    } else {
      for (const p of pageItems) {
        const isSolved = solvedIds.has(p.id)
        const tr = node('tr', '', isSolved ? 'is-solved' : '')

        // 1. Solved Toggle
        const tdStatus = node('td', '', 'cf-td-status')
        const checkBtn = node('button', isSolved ? '✓' : '', 'cf-solve-btn' + (isSolved ? ' is-solved' : ''))
        checkBtn.type = 'button'
        checkBtn.title = isSolved ? 'Mark as unsolved' : 'Mark as solved'
        checkBtn.setAttribute('aria-label', (isSolved ? 'Solved ' : 'Mark solved ') + p.id)
        checkBtn.setAttribute('aria-pressed', String(isSolved))
        checkBtn.onclick = () => {
          if (solvedIds.has(p.id)) solvedIds.delete(p.id)
          else solvedIds.add(p.id)
          saveSolvedProblems(solvedIds)
          mashupPanel.syncSolved()
          refreshTable()
        }
        tdStatus.append(checkBtn)

        // 2. Problem ID
        const tdId = node('td', '', 'cf-td-id')
        const idLink = link(p.id, p.url, 'cf-id-link')
        idLink.target = '_blank'
        idLink.rel = 'noopener noreferrer'
        tdId.append(idLink)

        // 3. Title
        const tdName = node('td', '', 'cf-td-name')
        const nameLink = link(p.name + ' ↗', p.url, 'cf-problem-link')
        nameLink.target = '_blank'
        nameLink.rel = 'noopener noreferrer'
        tdName.append(nameLink)

        // 4. Tags
        const tdTags = node('td', '', 'cf-td-tags')
        const tagsWrap = node('div', '', 'cf-row-tags')
        for (const t of p.tags) {
          const active = cfState.tags.includes(t)
          const tBtn = node('button', t, 'cf-row-tag' + (active ? ' is-active' : ''))
          tBtn.type = 'button'
          tBtn.onclick = () => {
            if (cfState.tags.includes(t)) cfState.tags = cfState.tags.filter(x => x !== t)
            else cfState.tags = [...cfState.tags, t]
            tagSelect.value = cfState.tags[0] ?? ''
            cfState.page = 1
            refreshTable()
          }
          tagsWrap.append(tBtn)
        }
        tdTags.append(tagsWrap)

        // 5. Rating
        const tdRating = node('td', '', 'cf-td-rating')
        const tier = ratingTier(p.rating)
        const rBadge = node('span', p.rating ? `${p.rating}` : 'Unrated', 'cf-rating-badge ' + tier.className)
        rBadge.title = tier.label
        tdRating.append(rBadge)

        // 6. Solved Count
        const tdSolved = node('td', p.solvedCount.toLocaleString(), 'cf-td-solved')

        tr.append(tdStatus, tdId, tdName, tdTags, tdRating, tdSolved)
        tbody.append(tr)
      }
    }
    table.append(thead, tbody)
    tableWrap.replaceChildren(table)

    // Pagination controls
    pagerWrap.replaceChildren()
    const prevBtn = node('button', '← Previous', 'cf-page-btn')
    prevBtn.type = 'button'
    prevBtn.disabled = cfState.page <= 1
    prevBtn.onclick = () => { cfState.page--; refreshTable(); tableWrap.scrollIntoView({ behavior: 'instant' }) }
    const pageInfo = node('span', `Page ${cfState.page} of ${totalPages} (${filtered.length.toLocaleString()} problems)`, 'cf-page-info')
    const nextBtn = node('button', 'Next →', 'cf-page-btn')
    nextBtn.type = 'button'
    nextBtn.disabled = cfState.page >= totalPages
    nextBtn.onclick = () => { cfState.page++; refreshTable(); tableWrap.scrollIntoView({ behavior: 'instant' }) }
    pagerWrap.append(prevBtn, pageInfo, nextBtn)
  }

  let searchTimer
  searchInput.oninput = () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      cfState.search = searchInput.value
      cfState.page = 1
      refreshTable()
    }, 150)
  }
  tagSelect.onchange = () => {
    cfState.tags = tagSelect.value ? [tagSelect.value] : []
    cfState.page = 1
    refreshTable()
  }
  sortSelect.onchange = () => {
    cfState.sort = sortSelect.value
    cfState.page = 1
    refreshTable()
  }
  minSelect.onchange = () => {
    cfState.minRating = Number(minSelect.value) || 0
    cfState.page = 1
    refreshTable()
  }
  maxSelect.onchange = () => {
    cfState.maxRating = Number(maxSelect.value) || 9999
    cfState.page = 1
    refreshTable()
  }
  statusSelect.onchange = () => {
    cfState.onlySolved = statusSelect.value
    cfState.page = 1
    refreshTable()
  }
  modeSelect.onchange = () => {
    cfState.tagMode = modeSelect.value
    cfState.page = 1
    refreshTable()
  }

  container.append(topBar, accountAndBoard, mashupPanel.element, controls, tierBar, tagCloudWrap, spotlightBox, tableWrap, pagerWrap)
  refreshTable()
  if (pendingOpenMashup) requestAnimationFrame(() => revealVirtualMashup())
}

// `onlyNote` limits the table to the problems that train one lesson.
function renderRecommendedBlock(chapter, onlyNote = null) {
  const rec = chapter?.recommended
  const compact = Boolean(onlyNote)
  const items = (rec?.problems ?? []).filter(p => !onlyNote || p.note === onlyNote)
  if (!items.length) return null
  const solvedIds = getSolvedProblems()
  const wrap = node('section', '', compact ? 'rec-section rec-compact' : 'rec-section')
  wrap.setAttribute('aria-label', 'Recommended Codeforces training problems')

  const head = node('div', '', 'rec-header')
  const titleWrap = node('div')
  titleWrap.append(
    node(compact ? 'h3' : 'h2', compact ? (items.length > 1 ? `Then solve ${Math.min(2, items.length)} of these on Codeforces` : 'Then solve this one on Codeforces') : `Problems for ${chapter.title.toLowerCase()}`, 'quiz-heading')
  )
  const arenaBtn = node('button', `More ${rec.cfTag} problems →`, 'cf-mini-btn rec-arena-btn')
  arenaBtn.type = 'button'
  arenaBtn.onclick = () => openTraining(rec.cfTag)
  head.append(titleWrap, arenaBtn)
  wrap.append(head)
  if (!compact && rec.subtitle) wrap.append(node('p', rec.subtitle, 'rec-subtitle'))

  const tableWrap = node('div', '', 'cf-table-wrap')
  const table = node('table', '', 'cf-table rec-table')
  const thead = node('thead')
  const htr = node('tr')
  for (const col of ['Done', 'Problem', 'Level and topic', 'Rating', 'Why this one']) {
    const th = node('th', col)
    th.scope = 'col'
    htr.append(th)
  }
  thead.append(htr)
  const tbody = node('tbody')
  for (const p of items) {
    const isSolved = solvedIds.has(p.id)
    const tr = node('tr', '', isSolved ? 'is-solved' : '')

    const tdDone = node('td', '', 'cf-td-status')
    const btn = node('button', isSolved ? '✓' : '', 'cf-solve-btn' + (isSolved ? ' is-solved' : ''))
    btn.type = 'button'
    btn.setAttribute('aria-pressed', String(isSolved))
    btn.title = isSolved ? 'Mark unsolved' : 'Mark solved'
    btn.setAttribute('aria-label', 'Solved ' + p.id)
    btn.onclick = () => {
      const cur = getSolvedProblems()
      if (cur.has(p.id)) cur.delete(p.id)
      else cur.add(p.id)
      saveSolvedProblems(cur)
      // Update this row only: a full render would restart the lesson's video.
      const now = cur.has(p.id)
      setText(btn, now ? '✓' : '')
      btn.classList.toggle('is-solved', now)
      btn.setAttribute('aria-pressed', String(now))
      btn.title = now ? 'Mark unsolved' : 'Mark solved'
      tr.classList.toggle('is-solved', now)
    }
    tdDone.append(btn)

    const tdProb = node('td', '', 'cf-td-name')
    const pLink = link(`${p.id} ${p.name} ↗`, p.url, 'cf-problem-link')
    pLink.target = '_blank'
    pLink.rel = 'noopener noreferrer'
    tdProb.append(pLink)

    const tdTopic = node('td')
    tdTopic.append(node('span', p.tier, 'rec-tier-badge is-' + p.tier.toLowerCase()), ' ', node('span', p.topic, 'rec-topic-text'))

    const tdRating = node('td', '', 'cf-td-rating')
    const tier = ratingTier(p.rating)
    tdRating.append(node('span', p.rating ? `${p.rating}` : 'Unrated', 'cf-rating-badge ' + tier.className))

    const tdWhy = node('td', p.why, 'rec-why-cell')
    tr.append(tdDone, tdProb, tdTopic, tdRating, tdWhy)
    tbody.append(tr)
  }
  table.append(thead, tbody)
  tableWrap.append(table)
  wrap.append(tableWrap)
  return wrap
}

function renderAssessmentSpec(reading, drill) {
  const head = node('div', '', 'drill-head')
  const isDone = accepted(drill.id) || (drill.labIndex !== undefined && accepted(lesson.id))
  head.append(
    node('span', drill.difficulty, 'rec-tier-badge is-' + (drill.difficulty === 'Warmup' ? 'foundation' : drill.difficulty === 'Challenge' ? 'challenge' : 'core')),
    node('span', `${drill.cases.length} visible tests, plus hidden ones`, 'drill-case-count'),
    ...(isDone ? [node('span', 'Passed ✓', 'cf-status-pill is-linked')] : []),
    createBookmarkButton(bookmarkKey(lesson.id, 'drill:' + drill.id), drill.title)
  )
  reading.append(head, node('h2', drill.title), node('p', drill.task),
    node('p', 'Run the visible tests first. Then submit to the judge, which adds hidden and full-size tests. The drill counts as solved once the judge accepts it.', 'assignment-note'))

  // Visible test cases preview (first 3 cases)
  const samplesWrap = node('div', '', 'drill-samples')
  samplesWrap.append(node('h3', drill.cases.length > 3 ? `First 3 of ${drill.cases.length} visible tests` : 'Visible tests'))
  for (const [i, c] of drill.cases.slice(0, 3).entries()) {
    const box = node('div', '', 'drill-sample-card')
    box.append(node('div', `Test ${i + 1}: ${c.label}`, 'drill-sample-label'))
    const cols = node('div', '', 'drill-sample-grid')
    const inBox = node('div')
    inBox.append(node('span', 'Input', 'cf-control-label'), node('pre', c.input, 'drill-io'))
    const outBox = node('div')
    outBox.append(node('span', 'Expected output', 'cf-control-label'), node('pre', c.expected, 'drill-io'))
    cols.append(inBox, outBox)
    box.append(cols)
    samplesWrap.append(box)
  }
  reading.append(samplesWrap)

  if (drill.hints?.length) {
    const hintDetails = node('details', '', 'film-notes drill-hints')
    hintDetails.append(node('summary', drill.hints.length > 1 ? `${drill.hints.length} hints, from gentle to direct` : 'Hint'))
    const ol = node('ol')
    for (const h of drill.hints) ol.append(node('li', h))
    hintDetails.append(ol)
    reading.append(hintDetails)
  }
}

// The training plan joined with this course: every lesson with its chapter, drills, quizzes and problems.
function planStages() {
  return stages.map(stage => ({
    ...stage,
    topics: stage.notes.map(stem => {
      const note = (courseKey === 'cpp' && cppNotes[stem] || stem) + '.md'
      const chapter = course.find(item => item.notes.some(n => n.name === note))
      return {
        note, chapter, modules: modulesFor(stem),
        title: chapter.notes.find(n => n.name === note).title,
        drills: chapterDrills(chapter).filter(d => d.afterNote === note).map(d => ({ ...d, passed: drillPassed(chapter, d) })),
        quizzes: (chapter.quizzes ?? []).flatMap((item, qIndex) =>
          item.note === note ? [{ qIndex, passed: quizAnswer(chapter.id, qIndex) === item.answer }] : []
        ),
        problems: (chapter.recommended?.problems ?? []).filter(p => p.note === note)
      }
    })
  }))
}

const lessonSeen = note => Boolean(storage.get('seen:' + note))

function progressReader() {
  const solved = getSolvedProblems()
  return { lesson: lessonSeen, drill: drill => drill.passed, problem: id => solved.has(id) }
}

// The link to the next unfinished part of a topic.
function nextLink(topic, next, className) {
  if (next.kind === 'problem') {
    const a = link(`Solve ${next.problem.id} ${next.problem.name} ↗`, next.problem.url, className)
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
  }
  return next.kind === 'drill'
    ? link('Drill: ' + next.drill.title.replace(/^[^:]+:\s*/, '') + ' →', lessonURL(topic.chapter.id, 'drill:' + next.drill.id), className)
    : link('Start the lesson →', lessonURL(topic.chapter.id, topic.note), className)
}

function heroContinueLink(topic, next, className) {
  const label = `Continue: ${topic.title} →`
  if (next?.kind === 'problem' && next.problem) {
    const a = link(label, next.problem.url, className)
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.title = `Open Codeforces ${next.problem.id} ${next.problem.name} in a new tab`
    a.setAttribute('aria-label', `Continue ${topic.title}: solve Codeforces ${next.problem.id} ${next.problem.name}`)
    return a
  }
  if (next?.kind === 'drill' && next.drill) {
    const a = link(label, lessonURL(topic.chapter.id, 'drill:' + next.drill.id), className)
    a.title = `Open coding drill: ${next.drill.title}`
    return a
  }
  const a = link(label, lessonURL(topic.chapter.id, topic.note), className)
  a.title = `Open lesson: ${topic.title}`
  return a
}

// =====================================================================
// Complexity & Constraint Estimator Workbench (#plan)
// =====================================================================
const COMPLEXITY_RUNTIMES = [
  { id: 'cpp', label: 'C++20', rateLabel: '~10^8 ops/s', opsPerSec: 1e8 },
  { id: 'pypy', label: 'PyPy3', rateLabel: '~2.5×10^7 ops/s', opsPerSec: 2.5e7 },
  { id: 'cpython', label: 'CPython', rateLabel: '~8×10^6 ops/s', opsPerSec: 8e6 }
]
const COMPLEXITY_PRESETS = [
  { label: 'N = 20', value: '20', n: 20 },
  { label: '500', value: '500', n: 500 },
  { label: '5,000', value: '5,000', n: 5000 },
  { label: '2e5', value: '2e5', n: 2e5 },
  { label: '1e9', value: '1e9', n: 1e9 },
  { label: '1e18', value: '1e18', n: 1e18 }
]
const COMPLEXITY_TIERS = [
  {
    id: 'const',
    label: 'O(1)',
    algos: 'Closed-form math, prefix lookup, hash table, bit masks',
    lessons: ['prefix_sums_and_diff_arrays', 'bitwise_operations', 'modular_arithmetic_and_combinatorics'],
    eval: () => ({ ops: 1, log10: 0 })
  },
  {
    id: 'log',
    label: 'O(log N)',
    algos: 'Binary search, GCD / modular inverse, binary lifting, fast power',
    lessons: ['binary_search_templates', 'gcd_extended_euclidean', 'binary_lifting_lca', 'matrix_exponentiation'],
    eval: n => {
      const v = Math.max(1, Math.log2(n))
      return { ops: v, log10: Math.log10(v) }
    }
  },
  {
    id: 'sqrt',
    label: 'O(√N)',
    algos: 'Primality test, trial division, divisor and quotient blocks',
    lessons: ['primes_and_sieve', 'divisor_block_sums'],
    eval: n => ({ ops: Math.sqrt(n), log10: 0.5 * Math.log10(n) })
  },
  {
    id: 'linear',
    label: 'O(N)',
    algos: 'Two pointers, sliding window, BFS / DFS, KMP / Z-algorithm, monotonic stack',
    lessons: ['two_pointers_templates', 'sliding_window_templates', 'graph_traversal_bfs_dfs', 'kmp_prefix_function'],
    eval: n => ({ ops: n, log10: Math.log10(n) })
  },
  {
    id: 'nlogn',
    label: 'O(N log N)',
    algos: 'Sorting, Fenwick / Segment tree, Dijkstra, DSU, MST, greedy',
    lessons: ['sorting_and_custom_keys', 'fenwick_tree', 'segment_tree', 'shortest_path_dijkstra'],
    eval: n => {
      const lg = Math.max(1, Math.log2(n))
      return { ops: n * lg, log10: Math.log10(n) + Math.log10(lg) }
    }
  },
  {
    id: 'nsqrt',
    label: 'O(N√N)',
    algos: 'Mo’s algorithm, square-root decomposition, offline block queries',
    lessons: ['mo_algorithm_and_sqrt_decomp', 'divisor_block_sums'],
    eval: n => ({ ops: n * Math.sqrt(n), log10: 1.5 * Math.log10(n) })
  },
  {
    id: 'quad',
    label: 'O(N²)',
    algos: 'Grid / interval DP, LIS / LCS, Floyd–Warshall, pairwise checks',
    lessons: ['interval_and_range_dp', 'grid_and_paths_dp', 'lis_and_lcs', 'shortest_path_bellman_floyd'],
    eval: n => ({ ops: n * n, log10: 2 * Math.log10(n) })
  },
  {
    id: 'exp',
    label: 'O(2^N)',
    algos: 'Bitmask DP, subset enumeration, meet-in-the-middle (for N/2)',
    lessons: ['bitmask_dp', '01_knapsack_and_subsets', 'complete_search_and_backtracking'],
    eval: n => {
      const log10 = Math.max(0, n * Math.log10(2))
      return { ops: Number.isFinite(log10) && log10 < 300 ? Math.pow(2, n) : Infinity, log10 }
    }
  },
  {
    id: 'fact',
    label: 'O(N!)',
    algos: 'Permutation backtracking, small-N brute force, stress testing',
    lessons: ['complete_search_and_backtracking', 'contest_strategy_and_debugging'],
    eval: n => {
      if (n <= 170 && Number.isInteger(n)) {
        let fact = 1
        for (let i = 2; i <= n; i++) fact *= i
        return { ops: fact, log10: Math.log10(fact) }
      }
      const log10N = Math.log10(n)
      const log10 = Math.max(0, n * (log10N - Math.LOG10E) + 0.5 * (Math.log10(2 * Math.PI) + log10N))
      return { ops: Number.isFinite(log10) && log10 < 300 ? Math.pow(10, log10) : Infinity, log10 }
    }
  }
]

function parseConstraintN(raw) {
  const cleaned = String(raw ?? '').trim().replace(/[\s,_]+/g, '')
  if (!cleaned) return null
  const mulPow = /^(\d+(?:\.\d+)?)[*×x](\d+(?:\.\d+)?)(?:\^|\*\*)(\d+(?:\.\d+)?)$/i.exec(cleaned)
  if (mulPow) {
    const val = Number(mulPow[1]) * Math.pow(Number(mulPow[2]), Number(mulPow[3]))
    return Number.isFinite(val) && val >= 1 ? val : null
  }
  const powOnly = /^(\d+(?:\.\d+)?)(?:\^|\*\*)(\d+(?:\.\d+)?)$/.exec(cleaned)
  if (powOnly) {
    const val = Math.pow(Number(powOnly[1]), Number(powOnly[2]))
    return Number.isFinite(val) && val >= 1 ? val : null
  }
  if (!/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(cleaned)) return null
  const val = Number(cleaned)
  return Number.isFinite(val) && val >= 1 ? val : null
}

function formatSciParts(value) {
  if (!Number.isFinite(value) || value <= 0) return { mantText: '1.00', exp: 0 }
  let exp = Math.floor(Math.log10(value))
  let mant = value / Math.pow(10, exp)
  let mantText = mant.toFixed(2)
  if (mantText === '10.00') {
    mantText = '1.00'
    exp += 1
  }
  return { mantText, exp }
}

function formatOpsNode({ ops, log10 }) {
  const span = node('span', '', 'complexity-ops')
  if (Number.isFinite(ops) && ops < 1e6) {
    const txt = ops < 100 && !Number.isInteger(ops)
      ? ops.toFixed(1)
      : Math.round(ops).toLocaleString('en-US')
    span.textContent = txt
    return span
  }
  if (Number.isFinite(ops) && ops < 1e100) {
    const { mantText, exp } = formatSciParts(ops)
    span.append(`${mantText} × 10`, node('sup', String(exp)))
    return span
  }
  if (!Number.isFinite(log10)) {
    span.append('> 10', node('sup', '10^308'))
    return span
  }
  if (log10 < 1e9) {
    span.append('~10', node('sup', Math.round(log10).toLocaleString('en-US')))
    return span
  }
  const { mantText, exp } = formatSciParts(log10)
  span.append('~10', node('sup', `${mantText}×10^${exp}`))
  return span
}

function formatCompactN(n) {
  if (!Number.isFinite(n)) return ''
  if (n < 1e6) return Math.round(n).toLocaleString('en-US')
  const { mantText, exp } = formatSciParts(n)
  const cleanMant = mantText.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
  return cleanMant === '1' ? `10^${exp}` : `${cleanMant}×10^${exp}`
}

function activeComplexityRuntime() {
  const wanted = complexityState.runtime ?? (courseKey === 'cpp' ? 'cpp' : 'pypy')
  return COMPLEXITY_RUNTIMES.find(item => item.id === wanted) ?? COMPLEXITY_RUNTIMES[0]
}

function complexityVerdict(estimate, budget) {
  if (!Number.isFinite(estimate.ops)) return { code: 'TLE', cls: 'is-tle', ratio: Infinity }
  const ratio = estimate.ops / budget
  if (ratio <= 0.35) return { code: 'SAFE', cls: 'is-safe', ratio }
  if (ratio <= 1.25) return { code: 'TIGHT', cls: 'is-tight', ratio }
  return { code: 'TLE', cls: 'is-tle', ratio }
}

function resolveLessonLink(stem) {
  const noteName = (courseKey === 'cpp' && cppNotes[stem] || stem) + '.md'
  const chapter = course?.find(item => item.notes.some(n => n.name === noteName))
  const note = chapter?.notes.find(n => n.name === noteName)
  if (!chapter || !note) return null
  return { title: note.title, href: lessonURL(chapter.id, note.name) }
}

function renderComplexityWorkbench() {
  const details = node('details', '', 'complexity-tool')
  details.id = 'complexity-tool'
  details.open = pendingOpenComplexityTool

  const summary = node('summary', '', 'complexity-summary')
  const summaryMain = node('div', '', 'complexity-summary-main')
  const titleRow = node('div', '', 'complexity-summary-title')
  titleRow.append(complexityIcon(), node('span', 'Complexity & Constraint Estimator'))
  const summaryMeta = node('span', '', 'complexity-summary-meta')
  summaryMain.append(titleRow, summaryMeta)
  summary.append(summaryMain)

  const body = node('div', '', 'complexity-body')

  const controls = node('div', '', 'complexity-controls')

  // 1. Input size N + presets
  const nField = node('div', '', 'complexity-field complexity-field-n')
  const nLabelRow = node('div', '', 'complexity-label-row')
  const nLabel = node('label', 'Input size N', 'complexity-label')
  nLabel.htmlFor = 'complexity-n'
  const nParsed = node('span', '', 'complexity-parsed')
  nParsed.setAttribute('aria-live', 'polite')
  nLabelRow.append(nLabel, nParsed)

  const nInput = node('input', '', 'complexity-input')
  nInput.id = 'complexity-n'
  nInput.type = 'text'
  nInput.autocomplete = 'off'
  nInput.spellcheck = false
  nInput.placeholder = 'e.g. 200000, 2e5, 10^5, 1e9'
  nInput.value = complexityState.nText

  const presetsRow = node('div', '', 'complexity-presets')
  presetsRow.setAttribute('role', 'group')
  presetsRow.setAttribute('aria-label', 'Quick input size presets')
  const presetBtns = COMPLEXITY_PRESETS.map(preset => {
    const btn = node('button', preset.label, 'complexity-preset')
    btn.type = 'button'
    btn.onclick = () => {
      complexityState.nText = preset.value
      nInput.value = preset.value
      updateEstimator()
    }
    presetsRow.append(btn)
    return { preset, btn }
  })
  nField.append(nLabelRow, nInput, presetsRow)

  // 2. Time limit selector
  const tlField = node('div', '', 'complexity-field complexity-field-tl')
  const tlLabel = node('label', 'Time limit', 'complexity-label')
  tlLabel.htmlFor = 'complexity-tl'
  const tlSelect = node('select', '', 'complexity-select')
  tlSelect.id = 'complexity-tl'
  for (const sec of [1, 2, 4]) {
    const opt = node('option', sec.toFixed(1) + ' s')
    opt.value = String(sec)
    tlSelect.append(opt)
  }
  tlSelect.value = String(complexityState.timeLimit)
  tlSelect.onchange = () => {
    complexityState.timeLimit = Number(tlSelect.value) || 1
    updateEstimator()
  }
  tlField.append(tlLabel, tlSelect)

  // 3. Runtime segmented toggle
  const rtField = node('div', '', 'complexity-field complexity-field-rt')
  const rtLabel = node('span', 'Runtime', 'complexity-label')
  const rtGroup = node('div', '', 'complexity-runtime-group')
  rtGroup.setAttribute('role', 'group')
  rtGroup.setAttribute('aria-label', 'Runtime speed profile')
  const rtBtns = COMPLEXITY_RUNTIMES.map(rt => {
    const btn = node('button', '', 'complexity-runtime-btn')
    btn.type = 'button'
    btn.append(
      node('span', rt.label, 'complexity-rt-name'),
      node('span', rt.rateLabel, 'complexity-rt-rate')
    )
    btn.onclick = () => {
      complexityState.runtime = rt.id
      updateEstimator()
    }
    rtGroup.append(btn)
    return { rt, btn }
  })
  rtField.append(rtLabel, rtGroup)

  controls.append(nField, tlField, rtField)

  const budgetBar = node('div', '', 'complexity-budget-bar')
  budgetBar.setAttribute('aria-live', 'polite')

  const tableWrap = node('div', '', 'table-wrap complexity-table-wrap')
  const table = node('table', '', 'complexity-table')
  const thead = node('thead')
  const htr = node('tr')
  for (const col of ['Complexity', 'Est. ops', 'Verdict', 'Typical algorithms', 'ComProg lessons']) {
    const th = node('th', col)
    th.scope = 'col'
    htr.append(th)
  }
  thead.append(htr)
  const tbody = node('tbody')
  table.append(thead, tbody)
  tableWrap.append(table)

  function updateEstimator() {
    const n = parseConstraintN(nInput.value)
    const rt = activeComplexityRuntime()
    const tl = complexityState.timeLimit
    const budget = rt.opsPerSec * tl

    for (const { rt: item, btn } of rtBtns) {
      const active = item.id === rt.id
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', String(active))
    }
    for (const { preset, btn } of presetBtns) {
      const active = n !== null && Math.abs(n - preset.n) / Math.max(1, preset.n) < 1e-9
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', String(active))
    }

    summaryMeta.textContent = n !== null
      ? `N = ${formatCompactN(n)} · ${tl.toFixed(1)} s · ${rt.label}`
      : `Enter N · ${tl.toFixed(1)} s · ${rt.label}`

    if (n === null) {
      nInput.setAttribute('aria-invalid', 'true')
      nParsed.textContent = 'Enter N >= 1 (e.g. 200000, 2e5, 10^5)'
      nParsed.className = 'complexity-parsed is-error'
      budgetBar.textContent = `Budget: ${formatCompactN(budget)} ops (${rt.label} · ${tl.toFixed(1)} s)`
      tbody.replaceChildren()
      const tr = node('tr')
      const td = node('td', 'Enter a positive input size N above, or choose one of the quick presets.', 'complexity-empty-cell')
      td.colSpan = 5
      tr.append(td)
      tbody.append(tr)
      return
    }

    nInput.removeAttribute('aria-invalid')
    nParsed.textContent = `Parsed: N = ${formatCompactN(n)}`
    nParsed.className = 'complexity-parsed'
    budgetBar.replaceChildren(
      node('span', `Budget: ~${formatCompactN(budget)} ops (${rt.label} · ${tl.toFixed(1)} s)`),
      node('span', '·', 'complexity-budget-sep'),
      node('span', `SAFE <= ${formatCompactN(budget * 0.35)}`),
      node('span', '·', 'complexity-budget-sep'),
      node('span', `TIGHT <= ${formatCompactN(budget * 1.25)}`)
    )

    tbody.replaceChildren()
    for (const tier of COMPLEXITY_TIERS) {
      const est = tier.eval(n)
      const verdict = complexityVerdict(est, budget)
      const tr = node('tr', '', 'complexity-row ' + verdict.cls)

      const tdComp = node('td', tier.label, 'complexity-td-tier')
      const tdOps = node('td', '', 'complexity-td-ops')
      tdOps.append(formatOpsNode(est))

      const tdVerdict = node('td', '', 'complexity-td-verdict')
      const badge = node('span', verdict.code, 'complexity-badge ' + verdict.cls)
      badge.title = verdict.code === 'SAFE'
        ? `~${Math.max(1, Math.round(verdict.ratio * 100))}% of ${tl.toFixed(1)} s budget`
        : verdict.code === 'TIGHT'
          ? `~${Math.round(verdict.ratio * 100)}% of ${tl.toFixed(1)} s budget — watch constant factors and I/O`
          : `Exceeds ${tl.toFixed(1)} s budget on ${rt.label}`
      tdVerdict.append(badge)

      const tdAlgo = node('td', tier.algos, 'complexity-td-algos')

      const tdLessons = node('td', '', 'complexity-td-lessons')
      const linksWrap = node('div', '', 'complexity-lesson-links')
      for (const stem of tier.lessons) {
        const resolved = resolveLessonLink(stem)
        if (!resolved) continue
        linksWrap.append(link(resolved.title, resolved.href, 'complexity-lesson-link'))
      }
      tdLessons.append(linksWrap)

      tr.append(tdComp, tdOps, tdVerdict, tdAlgo, tdLessons)
      tbody.append(tr)
    }
  }

  nInput.addEventListener('input', () => {
    complexityState.nText = nInput.value
    updateEstimator()
  })

  body.append(controls, budgetBar, tableWrap)
  details.append(summary, body)
  updateEstimator()
  return details
}

function revealComplexityTool() {
  const tool = $('complexity-tool')
  if (!tool) return
  pendingOpenComplexityTool = false
  tool.open = true
  tool.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const input = $('complexity-n')
  if (input) {
    input.focus({ preventScroll: true })
    input.select()
  }
}

function openComplexityEstimator() {
  closeSearch({ restoreFocus: false })
  pendingOpenComplexityTool = true
  const target = planURL()
  if (isPlanRoute() && location.hash === target) {
    revealComplexityTool()
  } else {
    location.hash = target
  }
}

// The first unfinished topic, looking from the given place to the end and then from the start.
function nextTopic(plan, from = 0) {
  const topics = plan.flatMap(stage => stage.topics)
  const has = progressReader()
  return [...topics.slice(from), ...topics.slice(0, from)]
    .map(topic => ({ topic, state: topicState(topic, has) })).find(item => !item.state.done) ?? null
}

function appendNextInPlan(reading, noteName) {
  const plan = planStages()
  const topics = plan.flatMap(stage => stage.topics)
  const at = topics.findIndex(topic => topic.note === noteName)
  if (at < 0) return
  const foot = node('div', '', 'plan-foot')
  foot.append(link('← Training plan', planURL(), 'quiz-all-link'))
  if (topics[at + 1]) foot.append(link('Next: ' + topics[at + 1].title + ' →', lessonURL(topics[at + 1].chapter.id, topics[at + 1].note), 'quiz-all-link'))
  reading.append(foot)
}

// Under each lesson: its drills, its Codeforces problems, and what comes next.
function renderTopicPractice(reading, noteName) {
  const topic = planStages().flatMap(stage => stage.topics).find(item => item.note === noteName)
  if (!topic) return
  const wrap = node('section', '', 'topic-practice')
  wrap.setAttribute('aria-label', 'Practice for this lesson')
  const head = node('div', '', 'rec-header')
  const seen = node('button', lessonSeen(noteName) ? 'Lesson done ✓' : 'Mark lesson done', 'cf-mini-btn')
  seen.type = 'button'
  seen.dataset.lessonSeen = noteName
  seen.setAttribute('aria-pressed', String(lessonSeen(noteName)))
  seen.onclick = () => {
    if (lessonSeen(noteName)) storage.remove('seen:' + noteName)
    else storage.set('seen:' + noteName, '1')
    setText(seen, lessonSeen(noteName) ? 'Lesson done ✓' : 'Mark lesson done')
    seen.setAttribute('aria-pressed', String(lessonSeen(noteName)))
    renderProgress()
  }
  const title = node('div')
  title.append(node('h3', topic.drills.length ? 'Write it yourself first' : 'Now use it', 'quiz-heading'))
  head.append(title, seen)
  wrap.append(head)
  if (topic.drills.length) {
    const list = node('div', '', 'topic-drills')
    for (const drill of topic.drills) {
      const done = drill.passed
      const a = link('', lessonURL(topic.chapter.id, 'drill:' + drill.id), 'topic-drill' + (done ? ' is-done' : ''))
      a.append(node('span', done ? '✓' : '→', 'topic-mark'), node('span', drill.title), node('span', drill.difficulty, 'topic-level'))
      list.append(a)
    }
    wrap.append(list)
  }
  reading.append(wrap)
  const problems = renderRecommendedBlock(topic.chapter, noteName)
  if (problems) reading.append(problems)
  appendNextInPlan(reading, noteName)
}

const planURL = () => '#' + (courseKey === 'cpp' ? 'cpp' : 'python') + '/plan'
const isPlanRoute = () => /^#(?:(?:cpp|python)\/)?plan$/.test(location.hash)

function renderPlan() {
  stopMashupTimer()
  setFocusMode(false)
  const reading = $('reading')
  reading.querySelector('video')?.pause()
  activeVisualizers.forEach(visualizer => visualizer.destroy())
  activeVisualizers = []
  activeDrill = null
  lesson = course.find(item => item.id === storage.get('resume')) ?? lesson ?? course[0]
  document.title = 'Training plan | ComProg'
  $('title').textContent = 'Training plan'
  $('position').textContent = courseKey === 'cpp' ? 'C++20 course' : 'Python course'
  $('tabs').replaceChildren()
  $('workspace').hidden = $('tutor').hidden = $('check').hidden = true
  $('layout').classList.remove('with-editor')
  $('layout').classList.add('is-full-width')
  reading.classList.remove('is-video', 'is-quiz', 'is-training', 'panel-enter')
  void reading.offsetWidth
  reading.classList.add('panel-enter')
  reading.replaceChildren()
  $('pagination').replaceChildren()

  const plan = planStages()
  const has = progressReader()
  const rating = getLinkedAccount()?.rating ?? null
  const start = stageFor(rating)
  const before = plan.slice(0, start).reduce((sum, stage) => sum + stage.topics.length, 0)
  const next = nextTopic(plan, before)

  // Overall progress summary across all 6 stages.
  const allTopics = plan.flatMap(stage => stage.topics)
  const allStates = allTopics.map(topic => topicState(topic, has))
  const topicsDone = allStates.filter(state => state.done).length
  const lessonsRead = allStates.filter(state => state.seen).length
  const drillsTotal = allTopics.reduce((sum, topic) => sum + topic.drills.length, 0)
  const drillsPassed = allStates.reduce((sum, state) => sum + state.drills, 0)
  const quizzesTotal = allTopics.reduce((sum, topic) => sum + topic.quizzes.length, 0)
  const quizzesPassed = allTopics.reduce((sum, topic) => sum + topic.quizzes.filter(q => q.passed).length, 0)
  const planProblemIds = new Set(allTopics.flatMap(topic => topic.problems.map(problem => problem.id)))
  let problemsSolved = 0
  for (const id of planProblemIds) if (has.problem(id)) problemsSolved++
  const pct = Math.round((topicsDone / Math.max(1, allTopics.length)) * 100)

  const summarySection = node('section', '', 'plan-summary')
  summarySection.setAttribute('aria-label', 'Overall progress across all six stages')

  const now = node('div', '', 'plan-now')
  const text = node('div', '', 'plan-now-copy')
  if (next) {
    const stageIndex = plan.findIndex(stage => stage.topics.includes(next.topic))
    const stepNext = next.state.next
    const stepMeta = stepNext?.kind === 'drill' && stepNext.drill
      ? { kind: 'Coding drill', detail: stepNext.drill.title.replace(/^[^:]+:\s*/, '') }
      : stepNext?.kind === 'problem' && stepNext.problem
        ? { kind: 'Codeforces upsolve', detail: `${stepNext.problem.id} ${stepNext.problem.name}` }
        : { kind: 'Lesson', detail: 'Read lesson & concepts' }
    text.append(
      node('p', `${next.state.started ? 'Continue' : 'Next recommended'} · ${stepMeta.kind}`, 'plan-kicker'),
      node('h2', next.topic.title),
      node('p', `Stage ${stageIndex + 1}: ${plan[stageIndex].title} · ${stepMeta.detail}`, 'plan-sub')
    )
    now.append(text, heroContinueLink(next.topic, stepNext, 'plan-go'))
  } else {
    text.append(
      node('p', 'Plan complete', 'plan-kicker'),
      node('h2', 'Every topic is done'),
      node('p', 'Keep going with unsolved problems about 200 above your rating.', 'plan-sub')
    )
    now.append(text, link('Find problems →', '#training', 'plan-go'))
  }

  const summaryBody = node('div', '', 'plan-summary-body')
  const summaryHead = node('div', '', 'plan-summary-head')
  summaryHead.append(
    node('span', '6-stage progress', 'plan-summary-title'),
    node('span', `${topicsDone} of ${allTopics.length} topics complete (${pct}%)`, 'plan-summary-pct')
  )
  const progressTrack = node('div', '', 'plan-progress-track')
  progressTrack.setAttribute('role', 'progressbar')
  progressTrack.setAttribute('aria-label', 'Training plan completion')
  progressTrack.setAttribute('aria-valuemin', '0')
  progressTrack.setAttribute('aria-valuemax', String(allTopics.length))
  progressTrack.setAttribute('aria-valuenow', String(topicsDone))
  const progressFill = node('div', '', 'plan-progress-fill')
  progressFill.style.width = `${pct}%`
  progressTrack.append(progressFill)

  const statsGrid = node('div', '', 'plan-stats-grid')
  for (const [label, value, total] of [
    ['Lessons read', lessonsRead, allTopics.length],
    ['Drills passed', drillsPassed, drillsTotal],
    ['Quizzes passed', quizzesPassed, quizzesTotal],
    ['CF solved', problemsSolved, planProblemIds.size]
  ]) {
    const stat = node('div', '', 'plan-stat')
    const num = node('strong', '', 'plan-stat-val')
    num.append(String(value), node('span', ` / ${total}`, 'plan-stat-total'))
    stat.append(node('span', label, 'plan-stat-label'), num)
    statsGrid.append(stat)
  }
  const backupBar = node('div', '', 'plan-backup')
  const backupStatus = node('span', planBackupStatus?.text || 'Local browser backup (JSON)',
    'plan-backup-status' + (planBackupStatus ? ' is-' + planBackupStatus.kind : ''))
  backupStatus.setAttribute('role', 'status')
  backupStatus.setAttribute('aria-live', 'polite')
  const showBackupStatus = (text, kind) => {
    planBackupStatus = { text, kind }
    backupStatus.textContent = text
    backupStatus.className = 'plan-backup-status is-' + kind
  }
  const backupActions = node('div', '', 'plan-backup-actions')
  const exportBtn = node('button', '', 'plan-backup-btn')
  exportBtn.type = 'button'
  exportBtn.title = 'Download your saved progress as JSON'
  exportBtn.append(backupIcon('export'), node('span', 'Export progress'))
  exportBtn.onclick = () => {
    try {
      const { count, filename } = exportProgressBackup()
      showBackupStatus(`Exported ${count} ${count === 1 ? 'item' : 'items'} to ${filename}.`, 'ok')
    } catch {
      showBackupStatus('Could not export progress backup.', 'error')
    }
  }
  const importInput = document.createElement('input')
  importInput.type = 'file'
  importInput.accept = 'application/json,.json'
  importInput.className = 'sr-only'
  importInput.setAttribute('aria-label', 'Import progress backup JSON file')
  const importBtn = node('button', '', 'plan-backup-btn')
  importBtn.type = 'button'
  importBtn.title = 'Merge a previously exported progress JSON file'
  importBtn.append(backupIcon('import'), node('span', 'Import progress'))
  importBtn.onclick = () => importInput.click()
  importInput.onchange = async () => {
    const file = importInput.files?.[0]
    importInput.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseProgressBackup(text)
      if (!parsed.ok) {
        showBackupStatus(parsed.error, 'error')
        return
      }
      const restored = restoreProgressBackup(parsed.entries)
      applyEditorFontSize(readEditorFontSize())
      searchIndex = null
      planBackupStatus = {
        kind: 'ok',
        text: `Restored ${restored} ${restored === 1 ? 'item' : 'items'} from backup.`
      }
      render()
    } catch {
      showBackupStatus('Could not read the selected backup file.', 'error')
    }
  }
  backupActions.append(exportBtn, importBtn, importInput)
  backupBar.append(backupStatus, backupActions)

  summaryBody.append(summaryHead, progressTrack, statsGrid, backupBar)
  summarySection.append(now, summaryBody)
  reading.append(summarySection)

  const how = node('div', '', 'plan-how')
  for (const [title, body] of [
    ['Each topic', 'Take the lesson, pass its drill if it has one, then solve two of its Codeforces problems. That finishes the topic.'],
    ['Each week', 'Two or three topics and one contest, live or virtual. Upsolve the first problem you missed within a day.'],
    ['When you are stuck', 'Think for 30 to 45 minutes. Then read the editorial, close it, and write the solution yourself.']
  ]) {
    const item = node('div')
    item.append(node('h3', title), node('p', body))
    how.append(item)
  }
  reading.append(how)
  const fit = node('p', rating
    ? `Your Codeforces rating is ${rating}, so the plan starts you at stage ${start + 1}. Earlier stages stay open if you want to fill gaps.`
    : 'New to contests? Start at stage 1. Already rated? Link your Codeforces handle on the Training page and the plan starts at your level.', 'plan-fit')
  const noi = node('p', 'Training with NOI.PH? ', 'plan-fit')
  noi.append(link('Find the lesson for each module', lessonURL(course.at(-1).id, 'noi_training_map.md')), '.')
  reading.append(fit, noi)

  // Compact stage filter + Bookmarked & Hide completed topics toolbar.
  const bookmarks = getBookmarkSet()
  const topicBookmarked = topic =>
    bookmarks.has(bookmarkKey(topic.chapter.id, topic.note)) ||
    topic.drills.some(d => bookmarks.has(bookmarkKey(topic.chapter.id, 'drill:' + d.id)))
  const bookmarkedTopicsCount = allTopics.filter(topicBookmarked).length

  const toolbar = node('div', '', 'plan-toolbar')
  const filterGroup = node('div', '', 'plan-stage-filters')
  filterGroup.setAttribute('role', 'group')
  filterGroup.setAttribute('aria-label', 'Filter by stage')
  const filterBtns = []
  const makeFilterBtn = (value, label, titleText) => {
    const btn = node('button', label, 'plan-filter-btn')
    btn.type = 'button'
    if (titleText) {
      btn.title = titleText
      btn.setAttribute('aria-label', titleText)
    }
    btn.onclick = () => {
      planState.stage = value
      renderStages()
    }
    filterGroup.append(btn)
    filterBtns.push({ value, btn })
  }
  makeFilterBtn('all', 'All stages', 'Show all 6 stages')
  for (const [index, stage] of plan.entries()) {
    makeFilterBtn(index, String(index + 1), `Stage ${index + 1}: ${stage.title} (Rated ${stage.aim})`)
  }

  const togglesGroup = node('div', '', 'plan-toggles')

  const bookmarkToggle = node('button', '', 'plan-hide-toggle plan-bookmark-toggle')
  bookmarkToggle.type = 'button'
  const bookmarkLabel = node('span', `Bookmarked (${bookmarkedTopicsCount})`)
  bookmarkToggle.append(bookmarkIcon(planState.bookmarkedOnly), bookmarkLabel)
  bookmarkToggle.onclick = () => {
    planState.bookmarkedOnly = !planState.bookmarkedOnly
    renderStages()
  }

  const hideToggle = node('button', '', 'plan-hide-toggle')
  hideToggle.type = 'button'
  const hideBox = node('span', '', 'plan-toggle-box')
  hideBox.setAttribute('aria-hidden', 'true')
  const hideLabel = node('span', topicsDone > 0 ? `Hide completed (${topicsDone})` : 'Hide completed topics')
  hideToggle.append(hideBox, hideLabel)
  hideToggle.onclick = () => {
    planState.hideDone = !planState.hideDone
    renderStages()
  }

  togglesGroup.append(bookmarkToggle, hideToggle)
  toolbar.append(filterGroup, togglesGroup)
  const complexityTool = renderComplexityWorkbench()
  const stagesHost = node('div', '', 'plan-stages-list')
  reading.append(toolbar, complexityTool, stagesHost)

  function renderStages() {
    stagesHost.replaceChildren()
    for (const { value, btn } of filterBtns) {
      const active = planState.stage === value
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', String(active))
    }
    bookmarkToggle.classList.toggle('is-active', planState.bookmarkedOnly)
    bookmarkToggle.setAttribute('aria-pressed', String(planState.bookmarkedOnly))
    bookmarkToggle.replaceChildren(bookmarkIcon(planState.bookmarkedOnly), bookmarkLabel)
    hideToggle.classList.toggle('is-active', planState.hideDone)
    hideToggle.setAttribute('aria-pressed', String(planState.hideDone))
    setText(hideBox, planState.hideDone ? '✓' : '')

    let visibleCount = 0
    for (const [index, stage] of plan.entries()) {
      if (planState.stage !== 'all' && planState.stage !== index) continue
      const states = stage.topics.map(topic => topicState(topic, has))
      const done = states.filter(state => state.done).length
      const stagePct = Math.round((done / Math.max(1, states.length)) * 100)
      const stageLessonsDone = states.filter(state => state.seen).length
      const stageLessonsTotal = stage.topics.length
      const stageDrillsDone = states.reduce((sum, state) => sum + state.drills, 0)
      const stageDrillsTotal = stage.topics.reduce((sum, topic) => sum + topic.drills.length, 0)
      const stageQuizzesDone = stage.topics.reduce((sum, topic) => sum + topic.quizzes.filter(q => q.passed).length, 0)
      const stageQuizzesTotal = stage.topics.reduce((sum, topic) => sum + topic.quizzes.length, 0)
      const stageProblemIds = new Set(stage.topics.flatMap(topic => topic.problems.map(problem => problem.id)))
      let stageCfDone = 0
      for (const id of stageProblemIds) if (has.problem(id)) stageCfDone++
      const stageCfTotal = stageProblemIds.size
      const entries = stage.topics.map((topic, i) => ({ topic, state: states[i], i }))
      let shownEntries = entries
      if (planState.hideDone) shownEntries = shownEntries.filter(item => !item.state.done)
      if (planState.bookmarkedOnly) shownEntries = shownEntries.filter(item => topicBookmarked(item.topic))
      if ((planState.hideDone || planState.bookmarkedOnly) && !shownEntries.length && planState.stage === 'all') continue
      visibleCount++
      const block = node('details', '', 'plan-stage' + (done === states.length ? ' is-done' : ''))
      block.open = planState.stage !== 'all' || planState.bookmarkedOnly
        ? true
        : (next ? stage.topics.includes(next.topic) || states.some(state => state.started && !state.done) : false)
      const summary = node('summary')
      const name = node('div', '', 'plan-stage-name')
      name.append(node('h2', stage.title), node('p', stage.goal))

      const readiness = node('div', '', 'plan-stage-readiness')
      const barTrack = node('div', '', 'plan-stage-bar')
      barTrack.setAttribute('role', 'progressbar')
      barTrack.setAttribute('aria-label', `Stage ${index + 1} topic completion`)
      barTrack.setAttribute('aria-valuemin', '0')
      barTrack.setAttribute('aria-valuemax', String(states.length))
      barTrack.setAttribute('aria-valuenow', String(done))
      const barFill = node('div', '', 'plan-stage-bar-fill')
      barFill.style.width = `${stagePct}%`
      barTrack.append(barFill)

      const breakdown = node('div', '', 'plan-stage-breakdown')
      const metrics = [
        ['Lessons', stageLessonsDone, stageLessonsTotal],
        ['Drills', stageDrillsDone, stageDrillsTotal],
        ['Quizzes', stageQuizzesDone, stageQuizzesTotal],
        ['CF', stageCfDone, stageCfTotal]
      ]
      metrics.forEach(([label, count, total], mIdx) => {
        if (mIdx > 0) {
          const sep = node('span', '·', 'plan-stage-sep')
          sep.setAttribute('aria-hidden', 'true')
          breakdown.append(sep)
        }
        breakdown.append(node('span', `${label} ${count}/${total}`, 'plan-stage-metric' + (total > 0 && count >= total ? ' is-done' : '')))
      })
      readiness.append(barTrack, breakdown)
      name.append(readiness)

      const meta = node('div', '', 'plan-stage-meta')
      meta.append(node('span', 'Rated ' + stage.aim), node('strong', `${done} of ${states.length} topics`))
      summary.append(node('span', String(index + 1), 'plan-stage-number'), name, meta)
      block.append(summary)
      if (!shownEntries.length) {
        const empty = node('div', '', 'plan-empty')
        const showBtn = node('button', planState.bookmarkedOnly ? 'Show all topics' : 'Show completed topics', 'cf-mini-btn')
        showBtn.type = 'button'
        showBtn.onclick = () => {
          if (planState.bookmarkedOnly) planState.bookmarkedOnly = false
          else planState.hideDone = false
          renderStages()
        }
        const msg = planState.bookmarkedOnly && planState.hideDone
          ? `No incomplete bookmarked topics in Stage ${index + 1}.`
          : planState.bookmarkedOnly
            ? `No bookmarked topics in Stage ${index + 1}.`
            : `All ${states.length} topics in Stage ${index + 1} are complete.`
        empty.append(node('p', msg), showBtn)
        block.append(empty)
      } else {
        const list = node('ol', '', 'plan-topics')
        for (const { topic, state, i } of shownEntries) {
          const row = node('li', '', 'plan-topic' + (state.done ? ' is-done' : next?.topic === topic ? ' is-next' : ''))
          const main = node('div', '', 'plan-topic-main')
          main.append(link(topic.title, lessonURL(topic.chapter.id, topic.note), 'plan-topic-title'))
          const parts = node('div', '', 'plan-parts')
          const part = (label, ok, a) => {
            const element = a ?? node('span')
            element.className = 'plan-part' + (ok ? ' is-done' : '')
            setText(element, (ok ? '✓ ' : '') + label)
            parts.append(element)
          }
          part('Lesson', state.seen, link('', lessonURL(topic.chapter.id, topic.note)))
          for (const drill of topic.drills) {
            part(drill.title.replace(/^[^:]+:\s*/, ''), drill.passed, link('', lessonURL(topic.chapter.id, 'drill:' + drill.id)))
          }
          if (topic.problems.length) {
            const ratings = topic.problems.map(p => p.rating).filter(Boolean)
            const span = Math.min(...ratings) === Math.max(...ratings) ? String(ratings[0]) : Math.min(...ratings) + '–' + Math.max(...ratings)
            part(`Codeforces ${state.solved}/${state.wanted} · ${span}`, state.solved >= state.wanted)
          }
          if (topic.modules.length) parts.append(node('span', 'NOI.PH ' + topic.modules.join(', '), 'plan-part'))
          if (topicBookmarked(topic)) parts.append(node('span', 'Saved', 'plan-part is-saved'))
          main.append(parts)
          row.append(node('span', state.done ? '✓' : String(i + 1), 'plan-mark'), main)
          if (state.next) row.append(nextLink(topic, state.next, 'plan-next'))
          list.append(row)
        }
        block.append(list)
      }
      stagesHost.append(block)
    }

    if (!visibleCount) {
      const empty = node('div', '', 'plan-empty')
      if (planState.bookmarkedOnly && !bookmarkedTopicsCount) {
        const showBtn = node('button', 'Show all topics', 'cf-mini-btn')
        showBtn.type = 'button'
        showBtn.onclick = () => { planState.bookmarkedOnly = false; renderStages() }
        empty.append(node('p', 'No bookmarked lessons or drills yet. Open any lesson or drill and select Bookmark to save it for review.'), showBtn)
      } else if (planState.bookmarkedOnly && planState.hideDone) {
        const showBtn = node('button', 'Show completed topics', 'cf-mini-btn')
        showBtn.type = 'button'
        showBtn.onclick = () => { planState.hideDone = false; renderStages() }
        empty.append(node('p', 'All bookmarked topics across the 6 stages are already complete.'), showBtn)
      } else {
        const showBtn = node('button', 'Show completed topics', 'cf-mini-btn')
        showBtn.type = 'button'
        showBtn.onclick = () => { planState.hideDone = false; renderStages() }
        empty.append(node('p', 'Every topic across all 6 stages is complete.'), showBtn)
      }
      stagesHost.append(empty)
    }
  }
  renderStages()
  renderProgress()
}

function render() {
  stopMashupTimer()
  if (!isTrainingRoute()) pendingOpenMashup = false
  if (isPlanRoute()) {
    if (location.hash !== planURL()) history.replaceState(null, '', planURL())
    lastRoute = location.hash
    renderPlan()
    return
  }
  if (isTrainingRoute()) {
    lastRoute = location.hash
    renderTraining()
    return
  }
  planBackupStatus = null
  if (lastRoute !== location.hash) {
    const parts = readRoute()
    const prefixed = parts[0] === 'cpp' || parts[0] === 'python'
    const chapterId = prefixed ? parts[1] : parts[0]
    const step = prefixed ? parts[2] : parts[1]
    if (location.hash === '#main' || !chapterId || !course.some(item => item.id === chapterId)) {
      location.replace(planURL())
      return
    }
    // Write the canonical prefixed route once, keeping legacy links working.
    const canonical = lessonURL(chapterId, step || firstStep(course.find(item => item.id === chapterId)))
    if (location.hash !== canonical) {
      history.replaceState(null, '', canonical)
      lastRoute = canonical
    } else {
      lastRoute = location.hash
    }
  }
  const [, id, selected] = location.hash.slice(1).split('/')
  lesson = course.find(item => item.id === id) ?? course.find(item => item.id === storage.get('resume')) ?? course[0]
  const index = course.indexOf(lesson)
  const sequence = currentChapter()
  const rawTab = selected || (id ? firstStep(lesson) : storage.get('step:' + lesson.id) || firstStep(lesson))
  // Map legacy "practice" tab to the chapter's capstone (or last) coding drill if assessments exist.
  const drills = chapterDrills(lesson)
  const capstoneDrill = drills.find(d => d.labIndex !== undefined) ?? drills.at(-1) ?? null
  const wantedTab = rawTab === 'practice' && capstoneDrill ? 'drill:' + capstoneDrill.id : rawTab
  // Old links to a section of the guide open the guide.
  const tab = wantedTab.startsWith('section-') ? 'learn' : wantedTab
  const note = lesson.notes.find(item => item.name === tab)
  const section = sequence.find(item => item.id === tab) ?? sequence[0]
  const stepIndex = sequence.indexOf(section)
  const drill = section.drill ?? (tab.startsWith('drill:') ? drills.find(d => d.id === tab.slice(6)) : null)
  const practice = Boolean(drill || (lesson.lab && tab === 'practice'))
  const isQuizTab = tab === 'quiz' && Boolean(lesson.quizzes?.length)
  const isRecommendedTab = tab === 'recommended' && Boolean(lesson.recommended?.problems?.length)
  const film = note?.film
  const chapters = note?.chapters
  const isVideo = Boolean(film && chapters?.length)
  const showEditor = Boolean(practice)
  activeDrill = drill
  const reading = $('reading')
  reading.querySelector('video')?.pause()
  reading.replaceChildren()
  activeVisualizers.forEach(visualizer => visualizer.destroy())
  activeVisualizers = []
  storage.set('resume', lesson.id)
  storage.set('step:' + lesson.id, tab)
  const extras = untaughtNotes(lesson)
  const allPocketCards = isPocketCardSet(extras)
  const notesPageTitle = allPocketCards ? `C++20 Pocket Cards (${extras.length})` : 'Extra notes'
  document.title = (drill?.title ?? note?.title ?? (tab === 'notes' ? notesPageTitle : section.title)) + ' | ' + lesson.title + ' | ComProg'
  $('title').textContent = lesson.title
  $('position').textContent = lesson.lab ? 'Chapter ' + (index + 1) + ' / ' + realChapters().length : 'Reference'
  // Reading, video and quiz steps never show the editor; the next coding drill is one click away.
  const nextDrill = drills.find(d => !drillPassed(lesson, d)) ?? capstoneDrill
  const jumpTarget = nextDrill ? 'drill:' + nextDrill.id : (lesson.lab ? 'practice' : null)
  const jump = jumpTarget && !practice ? link(nextDrill ? `Code: ${nextDrill.title.replace(/^[^:]+:\s*/, '')} →` : 'Open the assignment →', lessonURL(lesson.id, jumpTarget), 'assignment-jump') : null
  if (jump) {
    jump.setAttribute('aria-label', 'Open coding assessment for ' + lesson.title)
    if (nextDrill ? drillPassed(lesson, nextDrill) : accepted(lesson.id)) jump.classList.add('is-done')
  }
  const label = node('label', 'Lesson', 'sr-only')
  label.htmlFor = 'lesson-step'
  const select = node('select')
  select.id = 'lesson-step'
  for (const [i, item] of sequence.entries()) {
    const option = node('option', (i + 1) + '. ' + item.title)
    option.value = item.id
    select.append(option)
  }
  // Each untaught note is its own option so the dropdown names the active one.
  for (const extra of extras) {
    const extraLabel = allPocketCards
      ? 'Card: ' + extra.title.replace(/^Session Card:\s*/i, '')
      : 'Extra: ' + extra.title
    const extraOption = node('option', extraLabel)
    extraOption.value = extra.name
    select.append(extraOption)
  }
  if (extras.length) {
    const notesOption = node('option', allPocketCards ? `C++20 Pocket Cards (${extras.length})` : 'All extra notes')
    notesOption.value = 'notes'
    select.append(notesOption)
  }
  select.value = note && !note.taught ? note.name : tab === 'notes' ? 'notes' : section.id
  select.onchange = () => { location.hash = lessonURL(lesson.id, select.value) }
  $('tabs').replaceChildren(label, ...(jump ? [jump] : []), select)

  const hasTutor = Boolean(practice && (drill ? drill.hints?.length : lesson.lab))
  $('workspace').hidden = !showEditor
  $('tutor').hidden = !hasTutor
  $('check').hidden = !practice
  $('run-tests').hidden = !(practice && drill?.cases?.length)
  if (drill?.cases?.length) {
    $('run-tests-label').textContent = `Run ${drill.cases.length} tests`
  }
  $('layout').classList.toggle('with-editor', showEditor)
  $('layout').classList.toggle('is-full-width', !showEditor)
  reading.classList.toggle('is-video', isVideo)
  reading.classList.toggle('is-quiz', isQuizTab)
  reading.classList.remove('is-training', 'panel-enter')
  void reading.offsetWidth
  reading.classList.add('panel-enter')
  reading.replaceChildren()
  if (drill) {
    renderAssessmentSpec(reading, drill)
    const after = renderRecommendedBlock(lesson, drill.afterNote)
    if (after) reading.append(after)
    appendNextInPlan(reading, drill.afterNote)
    if (drill.hints?.length) {
      const chatKey = activeChatKey()
      if (lastChatKey !== chatKey) $('question').value = ''
      lastChatKey = chatKey
      $('ask').querySelector('button').disabled = pendingHints.has(chatKey)
      renderChat()
    }
  } else if (practice) {
    const head = node('div', '', 'drill-head')
    const isDone = accepted(lesson.id)
    head.append(
      node('span', 'Assignment', 'rec-tier-badge is-core'),
      ...(isDone ? [node('span', 'Passed ✓', 'cf-status-pill is-linked')] : []),
      createBookmarkButton(bookmarkKey(lesson.id, 'practice'), lesson.lab.title)
    )
    reading.append(head, node('h2', lesson.lab.title), node('p', lesson.lab.task),
      node('p', courseKey === 'cpp'
        ? 'Run your own input to compile and execute with g++ -O2 -std=gnu++20, then submit for hidden correctness and stress checks.'
        : 'Run your own input in the editor, then submit for hidden correctness and stress checks.', 'assignment-note'))
    const chatKey = activeChatKey()
    if (lastChatKey !== chatKey) $('question').value = ''
    lastChatKey = chatKey
    $('ask').querySelector('button').disabled = pendingHints.has(chatKey)
    renderChat()
  } else if (isQuizTab) {
    reading.append(
      node('h2', 'Chapter quiz: ' + lesson.title),
      node('p', 'Questions on the ideas, costs, and edge cases of this chapter. Your answers are saved in this browser.'),
      renderQuizBlock(lesson, lesson.quizzes.map((_, i) => i), false)
    )
  } else if (isRecommendedTab) {
    const recBlock = renderRecommendedBlock(lesson)
    if (recBlock) reading.append(recBlock)
  } else if (note) {
    const mdMeta = renderMarkdown(note.markdown)
    if (isVideo) {
      const notes = node('details', '', 'film-notes')
      notes.append(node('summary', 'Read the full lesson'), ...reading.childNodes)
      enhanceCodeBlocks()
      const videoStage = node('div', '', 'video-stage')
      const video = node('video')
      video.controls = true
      video.playsInline = true
      video.preload = 'metadata'
      video.setAttribute('aria-label', note.title)
      video.addEventListener('error', () => {
        if (videoStage.dataset.failed) return
        videoStage.dataset.failed = '1'
        const fallback = node('p', 'Video unavailable right now. The full written lesson and narration transcript are open below.', 'assignment-note')
        fallback.setAttribute('role', 'status')
        videoStage.replaceWith(fallback)
        notes.open = true
      })
      video.src = '/' + film + '.mp4'
      const captions = node('track')
      captions.kind = 'captions'
      captions.srclang = 'en'
      captions.label = 'English'
      captions.src = '/' + film + '.vtt'
      video.append(captions)
      const chapterNav = node('nav', '', 'film-chapters')
      chapterNav.setAttribute('aria-label', 'Video chapters')
      let pendingTime
      const buttons = chapters.map(chapter => {
        const button = node('button', '', 'film-chapter')
        button.type = 'button'
        button.dataset.time = String(chapter.start)
        button.append(node('span', chapter.stamp, 'chapter-time'), ' ', node('span', chapter.title, 'chapter-title'))
        button.onclick = () => {
          pendingTime = chapter.start
          video.currentTime = chapter.start
          markChapter(chapter.start)
        }
        chapterNav.append(button)
        return button
      })
      function markChapter(seconds) {
        const current = activeChapterIndex(chapters, seconds)
        for (const [i, button] of buttons.entries()) {
          const active = i === current
          button.classList.toggle('current', active)
          if (active) button.setAttribute('aria-current', 'true')
          else button.removeAttribute('aria-current')
        }
      }
      markChapter(0)
      video.addEventListener('loadedmetadata', () => {
        if (pendingTime !== undefined && Math.abs(video.currentTime - pendingTime) > 0.05) {
          video.currentTime = pendingTime
        }
        markChapter(pendingTime ?? video.currentTime)
      })
      video.addEventListener('timeupdate', () => {
        if (pendingTime !== undefined) {
          if (Math.abs(video.currentTime - pendingTime) <= 0.25) pendingTime = undefined
          else return
        }
        markChapter(video.currentTime)
        if (video.duration && video.currentTime > video.duration * 0.9 && !lessonSeen(note.name)) {
          storage.set('seen:' + note.name, '1')
          const seenBtn = reading.querySelector('[data-lesson-seen]')
          if (seenBtn) {
            setText(seenBtn, 'Lesson done ✓')
            seenBtn.setAttribute('aria-pressed', 'true')
          }
          renderProgress()
        }
      })
      video.addEventListener('seeked', () => {
        const time = pendingTime ?? video.currentTime
        pendingTime = undefined
        markChapter(time)
      })
      videoStage.append(video, chapterNav)
      const transcript = node('details', '', 'film-notes')
      transcript.append(node('summary', 'Narration transcript'))
      for (const { title, speech } of chapters) {
        transcript.append(node('h3', title), node('p', speech))
      }
      const cppVideoNote = courseKey === 'cpp'
        ? [node('p', 'Concept walkthrough (examples shown in Python; C++20 implementation in the notes below).', 'lesson-modules')]
        : []
      reading.replaceChildren(videoStage, ...cppVideoNote, transcript, notes)
    }
    if (note.taught) mountVisualizerPanel(note.name, { isNote: true })
    const modules = planStages().flatMap(stage => stage.topics).find(topic => topic.note === note.name)?.modules ?? []
    if (modules.length) {
      const line = node('p', 'Covers topics from NOI.PH ', 'lesson-modules')
      line.append(link(modules.join(', '), lessonURL(course.at(-1).id, 'noi_training_map.md')), '.')
      reading.prepend(line)
    }
    const titleEl = node('h2', note.title)
    reading.prepend(titleEl)
    attachReadingMetaAndToc(reading, titleEl, mdMeta, {
      key: bookmarkKey(lesson.id, note.name),
      label: note.title,
      defaultOpen: !isVideo
    })
    const checks = (lesson.quizzes ?? []).flatMap((item, i) => item.note === note.name ? [i] : [])
    if (checks.length) reading.append(renderQuizBlock(lesson, checks, true))
    renderTopicPractice(reading, note.name)
  } else if (tab === 'notes') {
    const list = node('ul', '', 'notes-list')
    for (const item of extras) {
      const entry = node('li')
      const displayTitle = allPocketCards ? item.title.replace(/^Session Card:\s*/i, '') : item.title
      entry.append(link(displayTitle, lessonURL(lesson.id, item.name)))
      list.append(entry)
    }
    if (allPocketCards) {
      reading.append(
        node('h2', notesPageTitle),
        node('p', 'Quick-reference C++20 sheets for contest I/O, STL containers, anti-hack hashing, stress testing, and debugging.'),
        list
      )
    } else if (extras.length) {
      reading.append(node('h2', 'Extra notes'), list)
    } else {
      reading.append(node('h2', 'Extra notes'), node('p', 'No extra notes for this chapter.'))
    }
  } else {
    const mdMeta = renderMarkdown(section.markdown)
    if (section.id === 'learn') mountVisualizerPanel(lesson.id)
    const titleEl = node('h2', section.title)
    reading.prepend(titleEl)
    attachReadingMetaAndToc(reading, titleEl, mdMeta, {
      key: bookmarkKey(lesson.id, section.id),
      label: section.title
    })
  }

  if (showEditor || !reading.querySelector('.focus-btn')) {
    setFocusMode(false)
  } else {
    syncFocusButtons()
  }
  const targetEditorKey = drill ? (courseKey + ':' + drill.id) : (practice ? (courseKey + ':' + lesson.id) : null)
  if (showEditor && editorKey !== targetEditorKey) {
    editor?.destroy()
    editor = undefined
    editorKey = targetEditorKey
    renderEditor(drill ? drill.id : lesson.id, drill)
  }
  if (showEditor) updateConsole()
  const previous = sequence[stepIndex - 1]
  const next = sequence[stepIndex + 1]
  const pagination = $('pagination')
  pagination.replaceChildren()
  if (isSessionCard(note)) {
    const cards = extras.filter(isSessionCard)
    const cardIdx = cards.findIndex(c => c.name === note.name)
    const prevCard = cardIdx > 0 ? cards[cardIdx - 1] : null
    const nextCard = cardIdx >= 0 && cardIdx < cards.length - 1 ? cards[cardIdx + 1] : null
    if (prevCard) {
      const prevCardLink = link('← Previous card', lessonURL(lesson.id, prevCard.name))
      prevCardLink.dataset.nav = 'prev'
      prevCardLink.title = 'Previous card: ' + prevCard.title.replace(/^Session Card:\s*/i, '') + ' ([)'
      prevCardLink.setAttribute('aria-keyshortcuts', 'BracketLeft')
      pagination.append(prevCardLink)
    }
    pagination.append(link('All pocket cards', lessonURL(lesson.id, 'notes'), 'pagination-index'))
    if (nextCard) {
      const nextCardLink = link('Next card →', lessonURL(lesson.id, nextCard.name))
      nextCardLink.dataset.nav = 'next'
      nextCardLink.title = 'Next card: ' + nextCard.title.replace(/^Session Card:\s*/i, '') + ' (])'
      nextCardLink.setAttribute('aria-keyshortcuts', 'BracketRight')
      pagination.append(nextCardLink)
    }
  } else if (tab === 'notes' || (note && !note.taught)) {
    pagination.append(link('Back to lessons', lessonURL(lesson.id, firstStep(lesson))))
  } else {
    let prevLink = null
    if (previous) prevLink = link('← ' + previous.title, lessonURL(lesson.id, previous.id))
    else if (index > 0) {
      const chapter = course[index - 1]
      prevLink = link('← Previous chapter', lessonURL(chapter.id, steps(chapter).at(-1).id))
    }
    if (prevLink) {
      prevLink.dataset.nav = 'prev'
      prevLink.title = 'Previous step ([)'
      prevLink.setAttribute('aria-keyshortcuts', 'BracketLeft')
      pagination.append(prevLink)
    }
    let nextStepLink = null
    if (next) nextStepLink = link(next.title + ' →', lessonURL(lesson.id, next.id))
    else if (index < course.length - 1) {
      const chapter = course[index + 1]
      nextStepLink = link(chapter.lab ? 'Next chapter →' : 'Reference library →', lessonURL(chapter.id, firstStep(chapter)))
    }
    if (nextStepLink) {
      nextStepLink.dataset.nav = 'next'
      nextStepLink.title = 'Next step (])'
      nextStepLink.setAttribute('aria-keyshortcuts', 'BracketRight')
      pagination.append(nextStepLink)
    }
  }
  renderProgress()
}

function activeCodeKey() {
  return activeDrill ? activeDrill.id : lesson.id
}

// Both courses share drill ids, so results and tutor chats are kept per course.
const activeRunKey = () => courseKey + ':' + activeCodeKey()
const activeChatKey = () => courseKey + ':' + (activeDrill ? activeDrill.id : lesson.id)

function renderEditor(id, drill = null) {
  const chapter = course.find(item => item.id === lesson.id)
  const defaultCode = drill?.starter ?? starterFor(chapter)
  editor = new EditorView({
    parent: $('editor'), doc: storage.get('code:' + id) ?? defaultCode,
    extensions: [basicSetup, courseKey === 'cpp' ? cpp() : python(), oneDark, EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        'aria-label': (courseKey === 'cpp' ? 'C++' : 'Python') + ' code', spellcheck: 'false'
      }),
      EditorView.updateListener.of(update => {
        if (update.docChanged) storage.set('code:' + id, update.state.doc.toString())
      })]
  })
  $('filename').textContent = courseKey === 'cpp' ? 'main.cpp' : 'main.py'
  $('workspace').setAttribute('aria-label', (courseKey === 'cpp' ? 'C++' : 'Python') + ' workspace')
  $('stdin').value = storage.get('input:' + id) ?? (drill?.cases?.[0]?.input ?? '')
  applyEditorFontSize(readEditorFontSize())
}

function renderTestReport(id) {
  const box = $('test-results')
  const report = testReports.get(id)
  if (!report) {
    box.hidden = true
    box.replaceChildren()
    return
  }
  box.hidden = false
  box.replaceChildren()
  const passed = report.filter(r => r.pass).length
  const allPass = passed === report.length
  const summary = node('div', `${allPass ? '✓ ' : '✕ '}${passed} of ${report.length} visible tests passed`, 'test-summary' + (allPass ? ' is-all-pass' : ' is-has-fail'))
  box.append(summary)
  const list = node('div', '', 'test-list')
  for (const [i, item] of report.entries()) {
    const row = node('div', '', 'test-row ' + (item.pass ? 'is-pass' : 'is-fail'))
    row.append(
      node('span', item.pass ? '✓' : '✕', 'test-mark'),
      node('span', `Test ${i + 1}: ${item.label}`, 'test-name'),
      node('span', item.pass ? 'Pass' : (item.error ? 'Error' : 'Fail'), 'test-status')
    )
    list.append(row)
    if (!item.pass) {
      const diff = node('pre', item.error
        ? `Error:\n${item.error}`
        : `Expected:\n${item.expected}\n\nActual:\n${item.actual || '(empty)'}`, 'test-diff')
      list.append(diff)
    }
  }
  box.append(list)
}

function updateConsole() {
  const key = activeRunKey()
  const busy = submissions.has(key) || activeRun?.key === key
  $('run').disabled = $('check').disabled = $('run-tests').disabled = busy
  const currentPassed = activeDrill ? drillPassed(lesson, activeDrill) : accepted(lesson.id)
  $('output').textContent = statuses.get(key) ??
    (currentPassed ? 'Accepted by the judge.' : 'Run the visible tests, then submit to the judge to finish this drill.')
  renderTestReport(key)
}

const normalizeOut = s => String(s ?? '').trim().split(/\r?\n/).map(l => l.trim().replace(/[ \t]+/g, ' ')).join('\n')

function run() {
  if (courseKey === 'cpp') return runCpp()
  const key = activeRunKey()
  const code = editor.state.doc.toString()
  if (code.length > 30_000) {
    $('output').textContent = 'Code must be 30,000 characters or fewer.'
    return
  }
  const message = { type: 'run-python', id: ++runId, code, inputs: [$('stdin').value] }
  if (activeRun) statuses.set(activeRun.key, 'Run canceled when another run started.')
  activeRun = { message, chapter: lesson, key, mode: 'single' }
  statuses.set(key, 'Running Python…')
  updateConsole()
  if (runnerReady) runner.contentWindow.postMessage(message, '*')
}

function runAllTests() {
  const drill = activeDrill
  if (!drill?.cases?.length) return
  if (courseKey === 'cpp') return runCpp(drill)
  const code = editor.state.doc.toString()
  if (!code.trim() || code.length > 30_000) {
    $('output').textContent = 'Enter Python code of up to 30,000 characters.'
    return
  }
  const key = activeRunKey()
  const message = { type: 'run-python', id: ++runId, code, inputs: drill.cases.map(c => c.input) }
  if (activeRun) statuses.set(activeRun.key, 'Run canceled when another run started.')
  activeRun = { message, chapter: lesson, key, mode: 'tests', drill }
  statuses.set(key, `Running ${drill.cases.length} test cases in Python…`)
  updateConsole()
  if (runnerReady) runner.contentWindow.postMessage(message, '*')
}

// A random name for this browser, so the judge can tell classmates on one network apart.
let browserId
function browserName() {
  if (browserId) return browserId
  try { browserId = localStorage.getItem('comprog:browser') } catch { /* Storage is optional. */ }
  if (!browserId) {
    browserId = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('')
    try { localStorage.setItem('comprog:browser', browserId) } catch { /* Storage is optional. */ }
  }
  return browserId
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

// Sends a program to the judge line and waits for its result, reporting the wait as it changes.
async function askJudge(url, body, report) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, client: browserName() })
  })
  let job = await response.json()
  if (!response.ok || !job.id) return job
  const { id } = job
  let misses = 0
  while (job.state !== 'done') {
    report(job.state === 'waiting' && job.ahead > 0
      ? `Waiting in line: ${job.ahead} ahead of you…` : '')
    await pause(1000)
    try {
      const poll = await fetch('/api/judge/' + id)
      if (poll.status === 404) return await poll.json()
      if (!poll.ok) throw new Error('poll failed')
      job = await poll.json()
      misses = 0
    } catch (error) {
      if (++misses >= 10) throw error
    }
  }
  return job.result
}

// C++ has no in-page interpreter: the judge compiles it, then runs the custom input or the drill's visible tests.
async function runCpp(drill) {
  const key = activeRunKey()
  const code = editor.state.doc.toString()
  if (code.length > 30_000) {
    $('output').textContent = 'Code must be 30,000 characters or fewer.'
    return
  }
  if (!code.trim()) {
    $('output').textContent = 'Write some C++ first.'
    return
  }
  const ticket = ++runId
  if (activeRun) statuses.set(activeRun.key, 'Run canceled when another run started.')
  activeRun = { message: { id: ticket }, chapter: lesson, key }
  testReports.delete(key)
  const show = text => {
    if (activeRun?.message.id !== ticket) return
    statuses.set(key, text)
    if (activeRunKey() === key) updateConsole()
  }
  const working = drill ? `Compiling, then running ${drill.cases.length} test cases…` : 'Compiling and running with g++…'
  show(working)
  let text
  try {
    const result = await askJudge('/api/run-cpp',
      { drill: activeCodeKey(), code, ...(drill ? {} : { input: $('stdin').value }) }, wait => show(wait || working))
    text = drill && result.status === 'done' && activeRun?.message.id === ticket
      ? reportTests(key, drill, result.results.map(item => ({
        stdout: item.output, error: item.status === 'ok' ? '' : [verdicts[item.status], item.stderr].filter(Boolean).join('\n')
      })))
      : runVerdict(result)
  } catch {
    text = cppUnavailable
  }
  if (activeRun?.message.id !== ticket) return
  activeRun = undefined
  statuses.set(key, text)
  if (activeRunKey() === key) updateConsole()
}

const cppUnavailable = 'The C++ runner is unavailable right now. Your code is saved, so try again shortly.'

function runVerdict(result) {
  if (result.status === 'compile_error') return 'Compile error:\n' + (result.message || 'g++ rejected the code.')
  if (result.status !== 'done') return result.error ?? cppUnavailable
  const [{ status, output, stderr }] = result.results
  const text = [output.trimEnd(), stderr.trimEnd()].filter(Boolean).join('\n')
  if (status === 'ok') return text || 'No output.'
  return [verdicts[status] ?? cppUnavailable, text].filter(Boolean).join('\n\n')
}

// Compares outputs with the visible tests, stores the table and returns the summary line.
function reportTests(key, drill, results) {
  const report = drill.cases.map((item, i) => {
    const result = results[i]
    const error = result ? (result.error ?? '').trim() : 'Not run, because an earlier test was stopped.'
    const actual = normalizeOut(result?.stdout)
    const expected = normalizeOut(item.expected)
    return { label: item.label, pass: !error && actual === expected, expected, actual, error }
  })
  testReports.set(key, report)
  const passed = report.filter(item => item.pass).length
  return passed === report.length
    ? `All ${passed} visible tests passed. Submit to the judge: it also runs hidden and large tests.`
    : `${passed} of ${report.length} visible tests passed. See the failing test above.`
}

const verdicts = {
  accepted: 'Accepted. Your submission passed the hidden checks.',
  wrong_answer: 'Wrong answer.',
  time_limit: 'Time limit exceeded. Recheck the cost of your approach.',
  memory_limit: 'Memory limit exceeded.',
  runtime_error: 'Runtime error. Check your bounds and input reading, then try your own input.',
  output_limit: 'Output limit exceeded.',
  unavailable: 'The submission judge is unavailable right now. Your code is saved, so try again shortly.'
}
async function submit() {
  const key = activeRunKey()
  const id = activeCodeKey()
  const code = editor.state.doc.toString()
  if (!code.trim() || code.length > 30_000) {
    $('output').textContent = 'Enter ' + (courseKey === 'cpp' ? 'C++' : 'Python') + ' code of up to 30,000 characters.'
    return
  }
  // The learner may switch course while waiting, so settle where the result goes now.
  const acceptedKey = storage.key('accepted:' + id)
  const show = text => {
    statuses.set(key, text)
    if (activeRunKey() === key) updateConsole()
  }
  const working = 'Checking your submission…'
  submissions.add(key)
  testReports.delete(key)
  show(working)
  let text = verdicts.unavailable
  try {
    const result = await askJudge('/api/submit', { drill: id, code, course: courseKey },
      wait => show(wait || working))
    if (result.status === 'accepted') {
      try { localStorage.setItem(acceptedKey, '1') } catch { /* Storage is optional. */ }
    }
    const stage = { stress: 'Large-input check. ', correctness: 'Correctness check. ' }[result.stage] ?? ''
    text = result.status === 'compile_error'
      ? 'Compile error:\n' + (result.message || 'g++ rejected the code.')
      : stage + (verdicts[result.status] || result.error || verdicts.unavailable)
  } catch { /* Keep the unavailable message. */ }
  submissions.delete(key)
  show(text)
  renderProgress()
}

window.addEventListener('message', event => {
  const data = event.data
  if (event.source !== runner.contentWindow || data?.type !== 'python-result' ||
      !activeRun || data.id !== activeRun.message.id) return
  const { key, mode, drill } = activeRun
  activeRun = undefined
  if (mode === 'tests' && drill?.cases?.length) {
    if (data.error || !Array.isArray(data.results)) {
      statuses.set(key, String(data.error || 'The runtime returned an invalid result.'))
    } else {
      statuses.set(key, reportTests(key, drill, data.results.map(item => ({
        stdout: item.stdout, error: [item.stderr, item.error].filter(Boolean).join('\n')
      }))))
    }
    if (activeRunKey() === key) updateConsole()
    renderProgress()
    return
  }
  const result = data.results?.[0]
  const outputs = result && [result.stdout, result.stderr, result.error]
  const message = outputs?.every(value => typeof value === 'string')
    ? outputs.filter(Boolean).join('\n') || 'No output.'
    : String(data.error || 'The runtime returned an invalid result.')
  statuses.set(key, message)
  if (activeRunKey() === key) updateConsole()
})

function renderChat() {
  const history = chats.get(activeChatKey()) ?? []
  $('conversation').replaceChildren(...history.map(({ who, text }) => {
    const message = node('div', '', who === 'You' ? 'learner-message' : 'tutor-message')
    message.append(node('strong', who), node('p', text))
    return message
  }))
  $('conversation').scrollTop = $('conversation').scrollHeight
}
$('run').onclick = run
$('run-tests').onclick = runAllTests
$('check').onclick = submit
$('stdin').oninput = () => storage.set('input:' + activeCodeKey(), $('stdin').value)
const EDITOR_FONT_MIN = 12
const EDITOR_FONT_MAX = 18
const EDITOR_FONT_DEFAULT = 15
function readEditorFontSize() {
  const raw = Number(storage.shared('editor-font'))
  if (!Number.isFinite(raw) || raw <= 0) return EDITOR_FONT_DEFAULT
  return Math.min(EDITOR_FONT_MAX, Math.max(EDITOR_FONT_MIN, Math.round(raw)))
}
function applyEditorFontSize(size, persist = false) {
  const clamped = Math.min(EDITOR_FONT_MAX, Math.max(EDITOR_FONT_MIN, Math.round(size)))
  $('editor')?.style.setProperty('--editor-font-size', clamped + 'px')
  const dec = $('font-dec')
  const inc = $('font-inc')
  if (dec) {
    dec.disabled = clamped <= EDITOR_FONT_MIN
    dec.title = `Decrease editor font size (${clamped}px)`
  }
  if (inc) {
    inc.disabled = clamped >= EDITOR_FONT_MAX
    inc.title = `Increase editor font size (${clamped}px)`
  }
  if (persist) storage.setShared('editor-font', String(clamped))
  editor?.requestMeasure()
}
applyEditorFontSize(readEditorFontSize())
$('font-dec')?.addEventListener('click', () => applyEditorFontSize(readEditorFontSize() - 1, true))
$('font-inc')?.addEventListener('click', () => applyEditorFontSize(readEditorFontSize() + 1, true))

let copyCodeTimer = null
$('copy-code')?.addEventListener('click', async () => {
  const btn = $('copy-code')
  if (!editor) return
  clearTimeout(copyCodeTimer)
  try {
    await navigator.clipboard.writeText(editor.state.doc.toString())
    setText(btn, 'Copied ✓')
    btn.classList.add('is-copied')
    btn.classList.remove('is-failed')
  } catch {
    btn.textContent = 'Press Ctrl+C'
    btn.classList.add('is-failed')
    btn.classList.remove('is-copied')
  }
  copyCodeTimer = setTimeout(() => {
    btn.textContent = 'Copy code'
    btn.classList.remove('is-copied', 'is-failed')
  }, 1600)
})

$('reset').onclick = () => {
  const fresh = activeDrill?.starter ?? starterFor(lesson)
  if (editor.state.doc.toString() === fresh || !confirm('Replace your current code with the starter?')) return
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: fresh } })
  editor.focus()
}
// Workspace shortcuts: Ctrl/Cmd+Enter runs tests, Ctrl/Cmd+Shift+Enter submits to the judge.
// Capture phase ensures CodeMirror's default Mod-Enter handler does not intercept it.
$('workspace').addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key !== 'Enter') return
  if ($('workspace').hidden) return
  event.preventDefault()
  event.stopPropagation()
  if (event.shiftKey) {
    if (!$('check').hidden && !$('check').disabled) submit()
  } else if (!$('run-tests').hidden && !$('run-tests').disabled) {
    runAllTests()
  } else if (!$('run').disabled) {
    run()
  }
}, true)
if (/(Mac|iPhone|iPad)/i.test(navigator.platform || navigator.userAgent)) {
  if ($('search-kbd')) $('search-kbd').textContent = '⌘K'
  if ($('run-tests-kbd')) $('run-tests-kbd').textContent = '⌘↵'
  if ($('check-kbd')) $('check-kbd').textContent = '⌘⇧↵'
  $('run-tests').title = 'Run visible tests (Cmd+Enter)'
  $('check').title = 'Submit to the judge (Cmd+Shift+Enter)'
}

// =====================================================================
// Global Quick-Search Palette (Ctrl+K / Cmd+K)
// =====================================================================
const cppToPythonNote = Object.fromEntries(Object.entries(cppNotes).map(([py, cpp]) => [cpp, py]))
const canonicalNoteStem = name => {
  const stem = String(name ?? '').replace(/\.md$/, '')
  return cppToPythonNote[stem] ?? stem
}
const searchModal = $('search-modal')
const searchInput = $('search-input')
const searchResults = $('search-results')
const searchStatus = $('search-status')
const searchTrigger = $('search-trigger')
let searchIndex = null
let searchActions = []
let searchActiveIndex = -1
let searchReturnFocus = null

function buildSearchIndex() {
  if (!course) return { tools: [], lessons: [], cards: [], drills: [], modules: [], bookmarked: [] }
  const bookmarks = getBookmarkSet()
  const byKey = new Map()
  const tools = [
    {
      kind: 'tool',
      title: 'Complexity & Constraint Estimator',
      subtitle: 'Check operation counts and SAFE / TIGHT / TLE verdicts for C++20, PyPy3, and CPython on Training plan',
      titleLower: 'complexity & constraint estimator',
      searchText: 'complexity constraint estimator big o time limit tle tight safe budget ops operations runtime cpp pypy cpython plan calculator',
      run: () => openComplexityEstimator()
    },
    {
      kind: 'tool',
      title: 'Virtual Mashup / Mock Contest',
      subtitle: 'Generate a timed Div. 4, Div. 3, Div. 2, or NOI.PH Gold mock round with hidden tags on Training Arena',
      titleLower: 'virtual mashup / mock contest',
      searchText: 'virtual mashup mock contest simulator timer countdown round div4 div3 div2 div. 4 div. 3 div. 2 noi gold practice codeforces training arena',
      run: () => openVirtualMashup()
    }
  ]
  const lessons = []
  const cards = []
  const drills = []
  for (const [chIndex, chapter] of course.entries()) {
    const chLabel = chapter.lab ? `Ch. ${chIndex + 1} · ${chapter.title}` : chapter.title
    for (const section of chapter.sections ?? []) {
      const key = bookmarkKey(chapter.id, section.id)
      byKey.set(key, {
        kind: 'guide',
        title: section.title,
        subtitle: chLabel,
        href: lessonURL(chapter.id, section.id),
        bookmarked: bookmarks.has(key)
      })
    }
    for (const note of chapter.notes) {
      const stem = canonicalNoteStem(note.name)
      const modules = modulesFor(stem)
      const key = bookmarkKey(chapter.id, note.name)
      const card = isSessionCard(note)
      const entry = {
        kind: card ? 'card' : 'lesson',
        key,
        title: note.title,
        subtitle: card ? 'Reference library · C++20 pocket card' : chLabel,
        modules,
        done: lessonSeen(note.name),
        bookmarked: bookmarks.has(key),
        href: lessonURL(chapter.id, note.name),
        titleLower: note.title.toLowerCase(),
        searchText: [
          note.title,
          chapter.title,
          stem.replace(/_/g, ' '),
          ...(card ? ['pocket card', 'reference card', 'cpp20', 'c++20'] : []),
          ...modules
        ].join(' ').toLowerCase()
      }
      byKey.set(key, entry)
      if (note.taught) lessons.push(entry)
      else if (card) cards.push(entry)
    }
    const chDrills = chapterDrills(chapter)
    for (const drill of chDrills) {
      const passed = drillPassed(chapter, drill)
      const key = bookmarkKey(chapter.id, 'drill:' + drill.id)
      const entry = {
        kind: 'drill',
        key,
        title: drill.title,
        subtitle: chapter.title,
        difficulty: drill.difficulty,
        passed,
        bookmarked: bookmarks.has(key),
        href: lessonURL(chapter.id, 'drill:' + drill.id),
        titleLower: drill.title.toLowerCase(),
        searchText: [drill.title, drill.id, drill.difficulty, chapter.title, drill.task].join(' ').toLowerCase()
      }
      byKey.set(key, entry)
      drills.push(entry)
    }
    if (!chDrills.length && chapter.lab) {
      const key = bookmarkKey(chapter.id, 'practice')
      byKey.set(key, {
        kind: 'drill',
        key,
        title: chapter.lab.title,
        subtitle: chapter.title,
        difficulty: 'Assignment',
        passed: accepted(chapter.id),
        bookmarked: bookmarks.has(key),
        href: lessonURL(chapter.id, 'practice')
      })
    }
  }
  const modules = []
  for (const mod of noiModules) {
    const targets = mod.lessons.map(stem => {
      const noteName = (courseKey === 'cpp' && cppNotes[stem] || stem) + '.md'
      const chapter = course.find(item => item.notes.some(n => n.name === noteName))
      const note = chapter?.notes.find(n => n.name === noteName)
      return chapter && note ? { stem, chapter, note } : null
    }).filter(Boolean)
    if (!targets.length) continue
    modules.push({
      kind: 'module',
      title: mod.name,
      about: mod.about,
      targets,
      titleLower: mod.name.toLowerCase(),
      searchText: [
        mod.name,
        mod.about,
        mod.beyond ?? '',
        ...targets.flatMap(t => [t.note.title, t.stem.replace(/_/g, ' ')])
      ].join(' ').toLowerCase()
    })
  }
  const bookmarked = getBookmarks().map(key => byKey.get(key)).filter(Boolean)
  return { tools, lessons, cards, drills, modules, bookmarked }
}

function scoreSearchItem(item, queryLower, tokens) {
  for (const token of tokens) {
    if (!item.searchText.includes(token)) return -1
  }
  let score = 1
  if (item.titleLower === queryLower) score += 120
  else if (item.titleLower.startsWith(queryLower)) score += 60
  else if (item.titleLower.includes(queryLower)) score += 30
  for (const token of tokens) {
    if (item.titleLower.includes(token)) score += 10
  }
  return score
}

function jumpToHash(href) {
  closeSearch({ restoreFocus: false })
  if (location.hash === href) {
    render()
    $('main').focus({ preventScroll: true })
  } else {
    location.hash = href
  }
}

function setSearchActive(index, scroll = true) {
  if (!searchActions.length) {
    searchActiveIndex = -1
    searchInput.removeAttribute('aria-activedescendant')
    return
  }
  const next = ((index % searchActions.length) + searchActions.length) % searchActions.length
  if (searchActiveIndex >= 0 && searchActions[searchActiveIndex]) {
    const prevEl = searchActions[searchActiveIndex].element
    prevEl.classList.remove('is-active')
    prevEl.setAttribute('aria-selected', 'false')
  }
  searchActiveIndex = next
  const current = searchActions[next].element
  current.classList.add('is-active')
  current.setAttribute('aria-selected', 'true')
  searchInput.setAttribute('aria-activedescendant', current.id)
  if (scroll) current.scrollIntoView({ block: 'nearest' })
}

function renderSearchResults() {
  if (!searchIndex) searchIndex = buildSearchIndex()
  const raw = searchInput.value.trim()
  const queryLower = raw.toLowerCase()
  const tokens = queryLower.split(/\s+/).filter(Boolean)

  const filterList = (list, limit) => {
    if (!tokens.length) return { items: list.slice(0, limit), total: list.length }
    const scored = []
    for (const item of list) {
      const score = scoreSearchItem(item, queryLower, tokens)
      if (score >= 0) scored.push({ item, score })
    }
    scored.sort((a, b) => b.score - a.score)
    return { items: scored.slice(0, limit).map(s => s.item), total: scored.length }
  }

  const toolMatches = filterList(searchIndex.tools ?? [], 4)
  const lessonMatches = filterList(searchIndex.lessons, tokens.length ? 8 : 6)
  const cardMatches = filterList(searchIndex.cards, tokens.length ? Math.max(12, searchIndex.cards.length) : 4)
  const drillMatches = filterList(searchIndex.drills, tokens.length ? 6 : 4)
  const moduleMatches = filterList(searchIndex.modules, tokens.length ? 6 : 4)

  searchResults.replaceChildren()
  searchActions = []
  searchActiveIndex = -1

  const addGroup = (heading, countText, entries) => {
    if (!entries.length) return
    const group = node('div', '', 'search-group')
    const head = node('div', '', 'search-group-head')
    head.append(node('span', heading, 'search-group-title'), node('span', countText, 'search-group-count'))
    group.append(head)
    for (const entry of entries) {
      const idx = searchActions.length
      const option = node('button', '', 'search-item')
      option.type = 'button'
      option.tabIndex = -1
      option.id = 'search-opt-' + idx
      option.setAttribute('role', 'option')
      option.setAttribute('aria-selected', 'false')
      const main = node('div', '', 'search-item-main')
      const top = node('div', '', 'search-item-top')
      top.append(node('span', entry.title, 'search-item-title'))
      if (entry.badges?.length) {
        const badgeRow = node('div', '', 'search-item-badges')
        for (const badge of entry.badges) {
          badgeRow.append(node('span', badge.text, 'search-badge ' + (badge.cls || '')))
        }
        top.append(badgeRow)
      }
      main.append(top)
      if (entry.subtitle) main.append(node('div', entry.subtitle, 'search-item-sub'))
      option.append(main, icon('→'))
      option.addEventListener('mouseenter', () => setSearchActive(idx, false))
      option.addEventListener('click', () => entry.run())
      group.append(option)
      searchActions.push({ element: option, run: entry.run })
    }
    searchResults.append(group)
  }

  if (!tokens.length && searchIndex.bookmarked?.length) {
    addGroup(
      'Bookmarked',
      `${searchIndex.bookmarked.length} saved`,
      searchIndex.bookmarked.map(item => {
        const badges = [{ text: 'Saved', cls: 'is-saved' }]
        if (item.kind === 'drill') {
          if (item.difficulty) badges.push({ text: item.difficulty, cls: 'is-level' })
          if (item.passed) badges.push({ text: 'Passed ✓', cls: 'is-done' })
        } else if (item.kind === 'lesson') {
          if (item.done) badges.push({ text: 'Done ✓', cls: 'is-done' })
        } else if (item.kind === 'card') {
          badges.push({ text: 'Card', cls: 'is-card' })
          if (item.done) badges.push({ text: 'Done ✓', cls: 'is-done' })
        } else if (item.kind === 'guide') {
          badges.push({ text: 'Guide', cls: 'is-level' })
        }
        return {
          title: item.title,
          subtitle: item.subtitle,
          badges,
          run: () => jumpToHash(item.href)
        }
      })
    )
  }

  const addToolsGroup = () => addGroup(
    'Tools',
    tokens.length ? `${toolMatches.total} found` : `${toolMatches.total} tools`,
    toolMatches.items.map(item => ({
      title: item.title,
      subtitle: item.subtitle,
      badges: [{ text: 'Tool', cls: 'is-noi' }],
      run: item.run
    }))
  )

  if (tokens.length && toolMatches.items.length) addToolsGroup()

  addGroup(
    'Lessons',
    tokens.length ? `${lessonMatches.total} found` : `${lessonMatches.total} lessons`,
    lessonMatches.items.map(item => {
      const badges = []
      if (item.bookmarked) badges.push({ text: 'Saved', cls: 'is-saved' })
      if (item.modules.length) {
        badges.push({
          text: 'NOI.PH ' + item.modules[0] + (item.modules.length > 1 ? ` +${item.modules.length - 1}` : ''),
          cls: 'is-noi'
        })
      }
      if (item.done) badges.push({ text: 'Done ✓', cls: 'is-done' })
      return {
        title: item.title,
        subtitle: item.subtitle,
        badges,
        run: () => jumpToHash(item.href)
      }
    })
  )

  addGroup(
    'Pocket cards',
    tokens.length ? `${cardMatches.total} found` : `${cardMatches.total} cards`,
    cardMatches.items.map(item => {
      const badges = []
      if (item.bookmarked) badges.push({ text: 'Saved', cls: 'is-saved' })
      badges.push({ text: 'Card', cls: 'is-card' })
      if (item.done) badges.push({ text: 'Done ✓', cls: 'is-done' })
      return {
        title: item.title,
        subtitle: item.subtitle,
        badges,
        run: () => jumpToHash(item.href)
      }
    })
  )

  addGroup(
    'Coding drills',
    tokens.length ? `${drillMatches.total} found` : `${drillMatches.total} drills`,
    drillMatches.items.map(item => {
      const badges = []
      if (item.bookmarked) badges.push({ text: 'Saved', cls: 'is-saved' })
      badges.push({ text: item.difficulty, cls: 'is-level' })
      if (item.passed) badges.push({ text: 'Passed ✓', cls: 'is-done' })
      return {
        title: item.title,
        subtitle: item.subtitle,
        badges,
        run: () => jumpToHash(item.href)
      }
    })
  )

  addGroup(
    'NOI.PH modules',
    tokens.length ? `${moduleMatches.total} found` : `${moduleMatches.total} modules`,
    moduleMatches.items.map(item => {
      // Jump to the specific lesson in this module that best matches the query, or its first lesson.
      let target = item.targets[0]
      if (tokens.length && item.targets.length > 1) {
        const direct = item.targets.find(t => {
          const hay = (t.note.title + ' ' + t.stem.replace(/_/g, ' ')).toLowerCase()
          return tokens.some(tok => hay.includes(tok))
        })
        if (direct) target = direct
      }
      const extraCount = item.targets.length - 1
      return {
        title: item.title,
        subtitle: `${item.about} · Opens: ${target.note.title}${extraCount > 0 ? ` (+${extraCount} more)` : ''}`,
        badges: [{ text: 'NOI.PH', cls: 'is-noi' }],
        run: () => jumpToHash(lessonURL(target.chapter.id, target.note.name))
      }
    })
  )

  if (!tokens.length && toolMatches.items.length) addToolsGroup()

  addGroup(
    'Codeforces Training Arena',
    raw ? 'Pre-filtered search' : '11,500+ problems',
    [{
      title: raw ? `Search "${raw}" on Codeforces Training Arena` : 'Open Codeforces Training Arena',
      subtitle: raw
        ? 'Filter rated Codeforces problems matching this query'
        : 'Browse rated problems by topic tag, difficulty, and solved status',
      badges: [{ text: 'Arena', cls: 'is-arena' }],
      run: () => {
        closeSearch({ restoreFocus: false })
        openTrainingQuery(raw)
        $('main').focus({ preventScroll: true })
      }
    }]
  )

  const courseMatches = toolMatches.total + lessonMatches.total + cardMatches.total + drillMatches.total + moduleMatches.total
  if (raw && courseMatches === 0) {
    searchResults.prepend(node('p', `No lessons, pocket cards, drills, or NOI.PH modules match "${raw}". Press Enter to search Codeforces instead.`, 'search-empty'))
  }
  const cardsSummary = searchIndex.cards.length ? `, ${searchIndex.cards.length} pocket cards` : ''
  searchStatus.textContent = raw
    ? `${courseMatches} course matches for ${raw}, plus Codeforces Training Arena.`
    : `${searchIndex.lessons.length} lessons${cardsSummary}, ${searchIndex.drills.length} drills, and ${searchIndex.modules.length} NOI.PH modules available.`

  if (searchActions.length) setSearchActive(0, false)
}

function openSearch() {
  if (!course) return
  if (!searchModal.hidden) {
    searchInput.focus()
    searchInput.select()
    return
  }
  searchReturnFocus = document.activeElement
  searchIndex = buildSearchIndex()
  searchModal.hidden = false
  document.body.classList.add('search-open')
  renderSearchResults()
  searchInput.focus()
  searchInput.select()
}

function closeSearch({ restoreFocus = true } = {}) {
  if (searchModal.hidden) return
  searchModal.hidden = true
  document.body.classList.remove('search-open')
  if (restoreFocus) {
    if (searchReturnFocus && searchReturnFocus.isConnected && typeof searchReturnFocus.focus === 'function') {
      searchReturnFocus.focus()
    } else {
      searchTrigger?.focus()
    }
  }
  searchReturnFocus = null
}

searchTrigger?.addEventListener('click', openSearch)
for (const el of searchModal.querySelectorAll('[data-search-close]')) {
  el.addEventListener('click', () => closeSearch({ restoreFocus: true }))
}
searchInput?.addEventListener('input', renderSearchResults)

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return true
  if (target.isContentEditable || target.closest('[contenteditable]')) return true
  if (target.closest('.cm-editor')) return true
  return false
}

document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (searchModal.hidden) openSearch()
    else closeSearch({ restoreFocus: true })
    return
  }
  if (searchModal.hidden) {
    if (!course || isTrainingRoute() || isPlanRoute()) return
    if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) return
    if (event.key === 'Escape' && focusMode && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault()
      setFocusMode(false)
      return
    }
    if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
      if ($('workspace').hidden && $('reading')?.querySelector('.focus-btn')) {
        event.preventDefault()
        setFocusMode(!focusMode)
        return
      }
    }
    let navDir = null
    if (!event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === '[') navDir = 'prev'
      else if (event.key === ']') navDir = 'next'
    }
    if (navDir) {
      const targetLink = $('pagination')?.querySelector(`a[data-nav="${navDir}"]`)
      const href = targetLink?.getAttribute('href')
      if (href) {
        event.preventDefault()
        location.hash = href
      }
    }
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    closeSearch({ restoreFocus: true })
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    setSearchActive(searchActiveIndex + 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    setSearchActive(searchActiveIndex - 1)
  } else if (event.key === 'Enter') {
    if (document.activeElement?.hasAttribute('data-search-close')) return
    if (searchActiveIndex >= 0 && searchActions[searchActiveIndex]) {
      event.preventDefault()
      searchActions[searchActiveIndex].run()
    }
  } else if (event.key === 'Tab') {
    const focusables = [searchInput, searchModal.querySelector('.search-close')].filter(Boolean)
    if (!focusables.length) return
    const idx = focusables.indexOf(document.activeElement)
    event.preventDefault()
    const next = event.shiftKey
      ? focusables[(idx <= 0 ? focusables.length : idx) - 1]
      : focusables[(idx + 1) % focusables.length]
    next.focus()
  }
})

$('ask').addEventListener('submit', async event => {
  event.preventDefault()
  const question = $('question').value.trim()
  if (!question) return
  const targetDrill = activeDrill
  const lessonId = lesson.id
  const courseName = courseKey
  const chatKey = courseName + ':' + (targetDrill ? targetDrill.id : lessonId)
  const history = chats.get(chatKey) ?? []
  const previous = history.filter(item => item.reviewed).map(item => item.text).slice(0, 3)
  history.push({ who: 'You', text: question })
  chats.set(chatKey, history)
  $('question').value = ''
  const button = $('ask').querySelector('button')
  pendingHints.add(chatKey)
  button.disabled = true
  renderChat()
  const payload = targetDrill
    ? { drill: targetDrill.id, lesson: lessonId, question, previous, course: courseName }
    : { lesson: lessonId, question, previous, course: courseName }
  try {
    const response = await fetch('/api/tutor', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    })
    const result = await response.json()
    history.push({ who: 'Tutor', text: result.hint || result.error, reviewed: result.reviewed })
  } catch {
    history.push({ who: 'Tutor', text: 'The tutor is unavailable. Try again in a moment.' })
  } finally {
    pendingHints.delete(chatKey)
    if (activeChatKey() === chatKey) {
      button.disabled = false
      renderChat()
    }
  }
})
const courses = {}
async function ensureCourse(key) {
  if (!courses[key]) {
    const response = await fetch(key === 'cpp' ? '/course-cpp.json' : '/course.json')
    if (!response.ok) throw new Error('Course unavailable')
    courses[key] = await response.json()
  }
  if (courseKey !== key) complexityState.runtime = null
  courseKey = key
  course = courses[key]
  storage.remember(courseKey)
}

function resolveTargetStep(targetChapter, step, targetCourseKey) {
  if (!targetChapter || !step) return firstStep(targetChapter)
  if (step === 'practice') {
    if (targetChapter.lab || chapterDrills(targetChapter).length) return 'practice'
    return firstStep(targetChapter)
  }
  if (step === 'quiz') {
    return targetChapter.quizzes?.length ? 'quiz' : firstStep(targetChapter)
  }
  if (step === 'recommended') {
    return targetChapter.recommended?.problems?.length ? 'recommended' : firstStep(targetChapter)
  }
  if (step === 'notes') {
    return untaughtNotes(targetChapter).length ? 'notes' : firstStep(targetChapter)
  }
  if (step.startsWith('drill:')) {
    const drillId = step.slice(6)
    return chapterDrills(targetChapter).some(d => d.id === drillId) ? step : firstStep(targetChapter)
  }
  if (targetChapter.sections?.some(s => s.id === step)) return step
  const stem = canonicalNoteStem(step)
  const mappedName = (targetCourseKey === 'cpp' && cppNotes[stem] ? cppNotes[stem] : stem) + '.md'
  if (targetChapter.notes?.some(n => n.name === mappedName)) return mappedName
  return firstStep(targetChapter)
}

window.addEventListener('hashchange', async () => {
  closeSearch({ restoreFocus: false })
  if (!course || location.hash === '#main') return
  const requested = /^#(cpp|python)\//.exec(location.hash)?.[1]
  if (requested && requested !== courseKey) {
    await ensureCourse(requested)
  }
  render()
  if (matches.matches) document.querySelector('.sidebar').open = false
  if (pendingOpenComplexityTool && isPlanRoute()) {
    requestAnimationFrame(() => revealComplexityTool())
  } else if (pendingOpenMashup && isTrainingRoute()) {
    if ($('cf-mashup')) requestAnimationFrame(() => revealVirtualMashup({ consume: Boolean(cfDataset) }))
  } else {
    $('main').focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
})
try {
  const requested = /^#(cpp|python)\//.exec(location.hash)?.[1]
  const initialKey = requested ?? (storage.shared('course') === 'cpp' ? 'cpp' : 'python')
  await ensureCourse(initialKey)
  for (const button of document.querySelectorAll('.course-switch button')) {
    const mine = button.dataset.course
    button.setAttribute('aria-pressed', String(mine === courseKey))
    button.setAttribute('aria-label', 'Study the ' + (mine === 'cpp' ? 'C++20' : 'Python') + ' course')
    // Keep the reader on the same chapter and step in the other language, or exit training back to the course.
    button.onclick = async () => {
      const onTrain = isTrainingRoute()
      if (mine === courseKey && !onTrain) return
      const prevParts = readRoute()
      const prevStep = !onTrain && lesson ? (prevParts[1] || storage.get('step:' + lesson.id)) : null
      const currentId = lesson?.id
      await ensureCourse(mine)
      if (isPlanRoute()) {
        location.hash = '#' + mine + '/plan'
        return
      }
      const targetChapter = course.find(item => item.id === currentId) ?? course[0]
      const targetStep = (!onTrain && targetChapter)
        ? resolveTargetStep(targetChapter, prevStep, mine)
        : firstStep(targetChapter)
      const target = '#' + mine + '/' + targetChapter.id + '/' + targetStep
      if (window.location.hash === target) render()
      else window.location.hash = target
      window.scrollTo({ top: 0, behavior: 'instant' })
      $('main').focus({ preventScroll: true })
    }
  }
  document.querySelector('.course-switch')?.classList.add('is-ready')
  render()
} catch {
  $('title').textContent = 'Could not load the course'
  $('reading').textContent = 'Refresh the page to try again.'
}
