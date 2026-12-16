import test from 'node:test'
import assert from 'node:assert/strict'
import { highlight } from './highlight.mjs'

test('cpp #include is a keyword directive, not a comment', () => {
  const tokens = highlight('#include <bits/stdc++.h>\n', 'cpp')
  assert.deepEqual(tokens[0], { type: 'keyword', text: '#include' })
  assert.ok(!tokens.some(token => token.type === 'comment'), 'no part of an include line is a comment')
  assert.ok(tokens.some(token => token.text === 'bits'), 'the header path is tokenized normally')
  assert.deepEqual(tokens.at(-1), { type: null, text: '\n' })
})

test('cpp #define keeps the rest of the line as code', () => {
  const tokens = highlight('#define MAX 10\n', 'cpp')
  assert.deepEqual(tokens[0], { type: 'keyword', text: '#define' })
  assert.ok(tokens.some(token => token.text === 'MAX' && token.type !== 'comment'))
  assert.ok(tokens.some(token => token.text === '10' && token.type === 'number'))
  assert.ok(!tokens.some(token => token.type === 'comment'))
})

test('python # starts a line comment', () => {
  const tokens = highlight('x = 1  # comment\n', 'python')
  assert.ok(tokens.some(token => token.type === 'comment' && token.text === '# comment'))
  assert.ok(!tokens.some(token => token.type === 'keyword'), 'python has no preprocessor directives')
})

test('unknown languages still treat # as a comment', () => {
  const tokens = highlight('#include <x>\n', 'code')
  assert.deepEqual(tokens, [{ type: 'comment', text: '#include <x>' }, { type: null, text: '\n' }])
})

test('python triple quotes become one string', () => {
  const tokens = highlight('"""doc"""', 'python')
  assert.deepEqual(tokens, [{ type: 'string', text: '"""doc"""' }])
})

test('cpp triple quotes stay separate strings', () => {
  const tokens = highlight('"""doc"""', 'cpp')
  // '""' is a string, then the unterminated '"doc"""' runs to the end: never one Python-style docstring.
  assert.ok(tokens.length >= 2)
  assert.ok(tokens.every(token => token.type === 'string'))
  assert.notEqual(tokens.length, 1)
})

test('python // is integer division, not a comment', () => {
  const tokens = highlight('a = b // 2 + c', 'python')
  assert.ok(!tokens.some(token => token.type === 'comment'))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === '2'))
})

test('cpp digit separators and suffixes tokenize as numbers, not strings', () => {
  const tokens = highlight("constexpr long long MOD = 1'000'000'007;\nint mask = 0xFF'FF;\nlong long hi = 1e9 + 1LL;\n", 'cpp')
  assert.ok(!tokens.some(token => token.type === 'string'), 'digit separator quotes must not start a string')
  assert.ok(tokens.some(token => token.type === 'number' && token.text === "1'000'000'007"))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === "0xFF'FF"))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === '1e9'))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === '1LL'))
})

test('unclosed single-line quotes stop at newline instead of swallowing subsequent lines', () => {
  const tokens = highlight('const char* s = "oops\nint x = 42;\n', 'cpp')
  assert.ok(tokens.some(token => token.type === 'string' && token.text === '"oops'))
  assert.ok(tokens.some(token => token.type === 'keyword' && token.text === 'int'))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === '42'))
})

test('python and cpp highlighting is case-sensitive', () => {
  const pyTokens = highlight('if flag is True or other is False or x is None:\n    c = Counter()\n    MAX = 10\n    raise ValueError(Exception)\n', 'python')
  for (const name of ['True', 'False', 'None', 'Counter', 'ValueError', 'Exception']) {
    assert.ok(pyTokens.some(token => token.type === 'builtin' && token.text === name), `Python ${name} should be a builtin`)
  }
  assert.ok(pyTokens.some(token => token.type === null && token.text === 'MAX'), 'uppercase MAX must not highlight as builtin max')

  const cppTokens = highlight('const int MAX = 10;\nint x = max(1, 2);\n', 'cpp')
  assert.ok(cppTokens.some(token => token.type === null && token.text === 'MAX'), 'C++ MAX must not highlight as builtin max')
  assert.ok(cppTokens.some(token => token.type === 'builtin' && token.text === 'max'))
})

test('python does not treat /* as a block comment', () => {
  const tokens = highlight('x = a / *b\ny = 2\n', 'python')
  assert.ok(!tokens.some(token => token.type === 'comment'))
  assert.ok(tokens.some(token => token.type === 'number' && token.text === '2'))

  const compact = highlight('x = a/*b\ny = 2\n', 'python')
  assert.ok(!compact.some(token => token.type === 'comment'))
  assert.ok(compact.some(token => token.type === 'number' && token.text === '2'))

  const cppComment = highlight('int x = 1; /* block\ncomment */ int y = 2;\n', 'cpp')
  assert.ok(cppComment.some(token => token.type === 'comment' && token.text === '/* block\ncomment */'))
  assert.ok(cppComment.some(token => token.type === 'number' && token.text === '2'))
})
