import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MAX_REPLY_CHARS, clipText, compactTranscript } from '../client/transcript.js'

/** @param {readonly { role: string, text: string }[]} entries */
const rows = entries => entries.map(entry => [entry.role, entry.text])

test('compactTranscript keeps human input and model text only', () => {
  const nodes = [
    { kind: 'user', content: [{ type: 'text', text: '  hello   world ' }] },
    { kind: 'context', content: [{ type: 'text', text: 'ignored context' }] },
    {
      kind: 'assistant',
      blocks: [
        { kind: 'reasoning', text: 'hidden thinking' },
        { kind: 'text', text: 'the answer' },
      ],
    },
    { kind: 'tool-call', root: { name: 'grep' } },
    { kind: 'command', command: '/voice on' },
  ]
  assert.deepEqual(rows(compactTranscript(nodes, null)), [
    ['user', 'hello world'],
    ['assistant', 'the answer'],
  ])
})

test('compactTranscript keeps only the last assistant text per human turn', () => {
  const nodes = [
    { kind: 'user', content: [{ type: 'text', text: 'first' }] },
    { kind: 'assistant', blocks: [{ kind: 'text', text: 'working on it' }] },
    { kind: 'assistant', blocks: [{ kind: 'text', text: 'final one' }] },
    { kind: 'user', content: [{ type: 'text', text: 'second' }] },
    { kind: 'assistant', blocks: [{ kind: 'text', text: 'final two' }] },
  ]
  assert.deepEqual(rows(compactTranscript(nodes, null)), [
    ['user', 'first'],
    ['assistant', 'final one'],
    ['user', 'second'],
    ['assistant', 'final two'],
  ])
})

test('a live partial replaces the current turn reply and is marked streaming', () => {
  const nodes = [
    { kind: 'user', content: [{ type: 'text', text: 'question' }] },
    { kind: 'assistant', blocks: [{ kind: 'text', text: 'settled prefix' }] },
  ]
  const entries = compactTranscript(nodes, { blocks: [{ kind: 'text', text: 'streaming now' }] })
  assert.deepEqual(rows(entries), [
    ['user', 'question'],
    ['assistant', 'streaming now'],
  ])
  assert.equal(entries[1].streaming, true)
})

test('replyText takes the spoken prefix before --- and strips formatting', () => {
  const nodes = [
    { kind: 'user', content: [{ type: 'text', text: 'tell me' }] },
    {
      kind: 'assistant',
      blocks: [{ kind: 'text', text: '## Short\n\n**answer** with [link](https://x.test)\n---\nlong details' }],
    },
  ]
  assert.deepEqual(rows(compactTranscript(nodes, null)), [
    ['user', 'tell me'],
    ['assistant', 'Short answer with link'],
  ])
})

test('replyText keeps local paths wrapped in code', () => {
  const nodes = [
    { kind: 'user', content: [{ type: 'text', text: 'where is it' }] },
    { kind: 'assistant', blocks: [{ kind: 'text', text: '文件在 `D:\\zhen\\dsh_project\\dsh-lyrics\\client\\ui.js`。' }] },
  ]
  const entries = compactTranscript(nodes, null)
  assert.equal(entries[1].role, 'assistant')
  assert.match(entries[1].text, /D:\\zhen\\dsh_project\\dsh-lyrics\\client\\ui\.js/)
})

test('clipText counts code points and never returns more than the cap', () => {
  const atLimit = 'a'.repeat(MAX_REPLY_CHARS)
  assert.equal(clipText(atLimit), atLimit)
  assert.equal(clipText('a'.repeat(MAX_REPLY_CHARS + 1)), 'a'.repeat(MAX_REPLY_CHARS - 1) + '…')

  const emoji = '😀'.repeat(MAX_REPLY_CHARS + 1)
  const clipped = clipText(emoji)
  assert.equal(Array.from(clipped).length, MAX_REPLY_CHARS)
  assert.equal(clipped.endsWith('…'), true)
})

test('human input is kept longer than the model cap', () => {
  const long = 'x'.repeat(MAX_REPLY_CHARS + 50)
  const entries = compactTranscript([{ kind: 'user', content: [{ type: 'text', text: long }] }], null)
  assert.equal(entries[0].text, long)
  assert.equal(entries[0].text.length, MAX_REPLY_CHARS + 50)
})

test('empty and process-only streams produce no rows', () => {
  assert.deepEqual(compactTranscript([], null), [])
  assert.deepEqual(compactTranscript([
    { kind: 'assistant', blocks: [{ kind: 'reasoning', text: 'only thinking' }] },
    { kind: 'context', content: [{ type: 'text', text: 'ignored' }] },
  ], null), [])
})
