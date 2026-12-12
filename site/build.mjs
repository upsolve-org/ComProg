import { fileURLToPath } from 'node:url'
import { readdir, readFile, mkdir, cp, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { marked } from 'marked'
import { labs } from './labs.mjs'
import { cppLabs } from './labs-cpp.mjs'
import { quizzes } from './quizzes.mjs'
import { cppQuizzes } from './quizzes-cpp.mjs'
import { chapterAssessments } from './assessments.mjs'
import { recommendedByChapter } from './recommended.mjs'
import { unpackProblems } from './codeforces.mjs'
import { buildFilmChapters, filmNotes } from './video.mjs'
import { noiGuide } from './noi.mjs'
import { cppNotes, noteTitles, quizNotes, stages } from './plan.mjs'

const root = new URL('../', import.meta.url)
const dist = new URL('dist/', root)
const titles = ['Getting started', 'Foundations and complexity', 'Binary and ternary search',
  'Two pointers and sliding windows', 'Sorting and greedy algorithms', 'Data structures',
  'Dynamic programming', 'Graph algorithms', 'Trees and lowest common ancestors',
  'Mathematics and number theory', 'String algorithms', 'Advanced techniques', 'Reference library']
const noteOrder = [
  'python_cp_guide codeforces_platform_guide contest_strategy_and_debugging',
  'fast_io_and_templates prefix_sums_and_diff_arrays complete_search_and_backtracking',
  'binary_search_templates ternary_search',
  'two_pointers_templates sliding_window_templates',
  'sorting_and_custom_keys greedy_templates',
  'dsu_disjoint_set_union fenwick_tree segment_tree monotonic_stack_and_queue ordered_set_python sparse_table lazy_segment_tree persistent_segment_tree treap',
  '01_knapsack_and_subsets grid_and_paths_dp lis_and_lcs interval_and_range_dp tree_dp bitmask_dp digit_dp matrix_exponentiation dp_optimizations',
  'graph_traversal_bfs_dfs topological_sort shortest_path_dijkstra shortest_path_bellman_floyd minimum_spanning_tree bridges_and_articulation_points strongly_connected_components euler_paths max_flow_and_matching offline_dynamic_connectivity',
  'tree_basics_and_euler_tour binary_lifting_lca heavy_light_decomposition centroid_decomposition',
  'gcd_extended_euclidean primes_and_sieve modular_arithmetic_and_combinatorics bitwise_operations divisor_block_sums chinese_remainder_and_lucas geometry_basics floating_point_and_randomness',
  'polynomial_rolling_hash kmp_prefix_function z_algorithm trie_prefix_tree set_and_tree_hashing',
  'constructive_algorithms mo_algorithm_and_sqrt_decomp game_theory_nim sprague_grundy',
  'codeforces_catalog_full'
]

function clean(markdown) {
  return markdown.replace(/\r\n/g, '\n').replace(/^\uFEFF?---\n[\s\S]*?\n---\n/, '')
    .replace(/^\s*\[\[(?:ComProg\/)?Home\|[^\n]*\n/gm, '')
    .replace(/^# [^\n]+\n/m, '')
    .replace(/^⏮️[^\n]*\n/gm, '')
    .replace(/^> \[![a-z]+\]\s*/gim, '> **')
    .replace(/^> \*\*([^\n]+)$/gm, '> **$1**')
}

// The chapter README becomes one page: its sections, without emoji, numbering and file lists.
function chapterGuide(overview) {
  const sections = [{ title: '', markdown: '' }]
  for (const token of marked.lexer(overview)) {
    if (token.type === 'heading' && [2, 3].includes(token.depth)) {
      sections.push({
        title: token.text.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^\d+\.\s*/, ''),
        markdown: ''
      })
    } else {
      sections.at(-1).markdown += token.raw
    }
  }
  const markdown = sections.map(section => ({ ...section, markdown: section.markdown.replace(/^\s*---\s*$/gm, '').trim() }))
    .filter(section => !section.title.startsWith('Included Source Files') && section.markdown)
    .map(section => (section.title ? '## ' + section.title + '\n\n' : '') + section.markdown).join('\n\n')
  return [{ id: 'learn', title: 'Chapter guide', markdown }]
}

const folders = (await readdir(root, { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && /^\d{2}_/.test(entry.name))
  .map(entry => entry.name).sort()
const cppFolders = (await readdir(new URL('cpp/', root), { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && /^\d{2}_/.test(entry.name))
  .map(entry => entry.name).sort()
if (folders.length !== titles.length || labs.length !== titles.length - 1 || quizzes.length !== titles.length) {
  throw new Error('Course folders and lesson definitions are out of sync.')
}
if (cppFolders.join() !== folders.join() || cppLabs.length !== titles.length - 1 ||
    cppQuizzes.length !== titles.length) {
  throw new Error('C++ folders and lesson definitions are out of sync.')
}
const pythonOrder = noteOrder.map(group => group.split(' '))
// The C++ course of the same module taught from a different language.
const cppOrder = pythonOrder.map(group => group.map(note => note
  .replace('python_cp_guide', 'cpp_cp_guide').replace('ordered_set_python', 'ordered_set_pbds')))

const scripts = JSON.parse((await readFile(new URL('site/video/lessons.json', root), 'utf8')).replace(/^\uFEFF/, ''))
const filmIds = new Set([...Object.keys(scripts), ...Object.values(filmNotes)])
const films = Object.fromEntries(await Promise.all(Array.from(filmIds).map(async film => {
  if (!scripts[film]) throw new Error('Missing narration script for ' + film + '.')
  const vtt = await readFile(new URL('site/public/' + film + '.vtt', root), 'utf8')
  return [film, buildFilmChapters(scripts[film], vtt, film)]
})))

const pythonOnly = new Set(['python_cp_guide.md', 'ordered_set_python.md'])
const cppOnly = new Set(['cpp_cp_guide.md', 'ordered_set_pbds.md', 'session_card_01.md',
  'session_card_02.md', 'session_card_03.md', 'session_card_04.md', 'session_card_05.md',
  'session_card_06.md', 'session_card_07.md', 'session_card_08.md', 'session_card_09.md',
  'session_card_10.md'])

const cfPacked = JSON.parse(await readFile(new URL('site/public/codeforces-problems.json', root), 'utf8'))
const cfById = new Map(unpackProblems(cfPacked).problems.map(p => [p.id, p]))

const noteFile = (stem, language) => (language === 'cpp' && cppNotes[stem] || stem) + '.md'

function buildRecommended(folder, language) {
  const entry = recommendedByChapter[folder]
  if (!entry) return null
  return {
    cfTag: entry.cfTag,
    subtitle: entry.subtitle,
    problems: entry.problems.map(item => {
      const live = cfById.get(item.id)
      return {
        id: item.id,
        note: noteFile(item.note, language),
        name: live?.name ?? item.id,
        rating: live?.rating ?? null,
        tags: live?.tags ?? [entry.cfTag],
        solvedCount: live?.solvedCount ?? 0,
        url: live?.url ?? `https://codeforces.com/problemset/problem/${item.id}`,
        topic: item.topic,
        tier: item.tier,
        why: item.why
      }
    })
  }
}

async function buildCourse({ base, moduleFolder, order, lessonList, quizList, skip, language }) {
  return Promise.all(moduleFolder.map(async (folder, index) => {
    const dir = new URL(base + folder + '/', root)
    const notes = (await readdir(dir)).filter(name =>
      name.endsWith('.md') && name !== 'README.md' && name !== folder + '.md' &&
      !skip.has(name)).sort()
    const noteOrder = order[index].filter(name => name && !skip.has(name + '.md'))
    const orderedNotes = await Promise.all(notes.map(async name => {
      const raw = await readFile(new URL(name, dir), 'utf8')
      const film = filmNotes[name]
      return {
        name,
        taught: noteOrder.includes(name.slice(0, -3)),
        title: noteTitles[name.slice(0, -3)] ?? raw.match(/^# (.+)$/m)?.[1].trim() ?? name,
        ...(film && { film, chapters: films[film] }),
        markdown: clean(raw).replace(/^> \*\*Implementation Note\*\*\n(?:>[^\n]*\n)+/gm, '')
          .replace(/^(?:# Test cases for run_tests\.py\n)?TEST_CASES\s*=\s*\[[^\n]*\n[\s\S]*?^\][ \t]*\n/gm, '')
          .replace(/^## [^\n]*Complexity & Analysis\r?\n- \*\*Time Complexity:\*\* See docstrings[^\n]*\n- \*\*Space Complexity:\*\* See docstrings[^\n]*\n/gm, '')
      }
    }))
    const assessments = (chapterAssessments[folder] ?? []).map(a => ({
      id: a.id,
      afterNote: language === 'cpp' && a.afterNoteCpp ? a.afterNoteCpp : a.afterNote,
      title: a.title,
      difficulty: a.difficulty,
      ...(a.labIndex !== undefined ? { labIndex: a.labIndex } : {}),
      task: a.task,
      cases: a.cases,
      hints: a.hints,
      starter: language === 'cpp' ? a.cppStarter : a.pythonStarter
    }))
    return {
      id: folder,
      title: titles[index],
      sections: chapterGuide(clean(await readFile(new URL('README.md', dir), 'utf8'))),
      notes: [...noteOrder.map(stem => orderedNotes.find(note => note.name === stem + '.md')).filter(Boolean),
        ...orderedNotes.filter(note => !note.taught)],
      quizzes: quizList[index].map((item, i) => ({ ...item, note: quizNotes[language][index][i] + '.md' })),
      assessments,
      recommended: buildRecommended(folder, language),
      lab: lessonList[index] && {
        title: lessonList[index].title,
        task: lessonList[index].task
      }
    }
  }))
}

const course = await buildCourse({
  base: '', moduleFolder: folders, order: pythonOrder, lessonList: labs, quizList: quizzes,
  skip: cppOnly, language: 'python'
})
const cppCourse = await buildCourse({
  base: 'cpp/', moduleFolder: cppFolders, order: cppOrder, lessonList: cppLabs, quizList: cppQuizzes,
  skip: pythonOnly, language: 'cpp'
})

// The reference chapter gets a page that matches each NOI.PH module with the lessons here.
for (const [language, chapters] of [['python', course], ['cpp', cppCourse]]) {
  const name = 'noi_training_map.md'
  chapters.at(-1).notes.splice(1, 0, {
    name, taught: true, title: noteTitles.noi_training_map,
    markdown: noiGuide(stem => {
      const file = noteFile(stem, language)
      const chapter = chapters.find(item => item.notes.some(note => note.name === file))
      if (!chapter) throw new Error('A NOI.PH module names an unknown lesson: ' + stem + '.')
      return { path: chapter.id + '/' + file, title: chapter.notes.find(note => note.name === file).title }
    })
  })
}

// Every taught lesson belongs to exactly one stage of the training plan.
for (const [language, chapters] of [['python', course], ['cpp', cppCourse]]) {
  const planned = stages.flatMap(stage => stage.notes.map(note => noteFile(note, language))).sort()
  const taught = chapters.filter(chapter => chapter.lab).flatMap(chapter => chapter.notes.filter(note => note.taught).map(note => note.name)).sort()
  if (planned.join() !== taught.join()) throw new Error('The training plan and the ' + language + ' lessons differ.')
}

await mkdir(dist, { recursive: true })
await cp(new URL('site/public/', root), dist, { recursive: true })
await writeFile(new URL('course.json', dist), JSON.stringify(course))
await writeFile(new URL('course-cpp.json', dist), JSON.stringify(cppCourse))
await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['site/app.js'], bundle: true, format: 'esm', minify: true, outdir: 'dist',
  loader: { '.woff': 'file', '.woff2': 'file', '.ttf': 'file', '.vtt': 'text' }
})
