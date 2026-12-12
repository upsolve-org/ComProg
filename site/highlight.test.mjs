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
