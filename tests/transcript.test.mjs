import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MAX_REPLY_CHARS, clipText, compactTranscript, readVoiceChat } from '../client/transcript.js'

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

test('readVoiceChat reads DSH 0.4 keyed nodes in visible order and skips process rows', () => {
  const entries = [
    ['u1', {
      key: 'u1',
      kind: 'user',
      location: { kind: 'step', turn: { turn: 1 } },
      data: { kind: 'user', time: 100, content: [{ type: 'text', text: 'question' }] },
    }],
    ['a1', {
      key: 'a1',
      kind: 'assistant-step',
      data: {
        status: 'settled',
        turn: 1,
        step: 1,
        time: 200,
        blocks: [{ kind: 'reasoning', text: 'hidden' }, { kind: 'text', text: 'settled answer' }],
      },
    }],
    ['tool', { key: 'tool', kind: 'tool-call', data: { root: {} } }],
    ['hidden', {
      key: 'hidden',
      kind: 'assistant-step',
      data: { status: 'running', turn: 1, step: 2, blocks: [{ kind: 'text', text: 'not visible' }] },
    }],
  ]
  const nodes = new Map(entries)
  const chat = readVoiceChat({ order: ['u1', 'a1', 'tool'], nodes })

  assert.equal(chat.partial, undefined)
  assert.deepEqual(chat.nodes.map(node => [node.kind, node.turn, node.step]), [
    ['user', 1, 0],
    ['assistant', 1, 1],
  ])
  assert.equal(chat.nodes[0].time, 100)
  assert.deepEqual(compactTranscript(chat.nodes, chat.partial).map(row => [row.role, row.text]), [
    ['user', 'question'],
    ['assistant', 'settled answer'],
  ])
})

test('readVoiceChat turns a running assistant-step into the live partial reply', () => {
  const entries = [
    ['u1', {
      key: 'u1',
      kind: 'user',
      location: { kind: 'step', turn: { turn: 2 } },
      data: { kind: 'user', content: [{ type: 'text', text: 'next question' }] },
    }],
    ['a2', {
      key: 'a2',
      kind: 'assistant-step',
      data: { status: 'running', turn: 2, step: 1, blocks: [{ kind: 'text', text: 'streaming now' }] },
    }],
  ]
  const chat = readVoiceChat({ order: ['u1', 'a2'], nodes: new Map(entries) })

  assert.deepEqual(chat.nodes.map(node => node.kind), ['user'])
  assert.equal(chat.partial?.turn, 2)
  assert.equal(chat.partial?.step, 1)
  const rows = compactTranscript(chat.nodes, chat.partial)
  assert.deepEqual(rows.map(row => [row.role, row.text]), [
    ['user', 'next question'],
    ['assistant', 'streaming now'],
  ])
  assert.equal(rows[1].streaming, true)
})

test('readVoiceChat tolerates empty or unavailable keyed snapshots', () => {
  assert.deepEqual(readVoiceChat(undefined), { nodes: [], partial: undefined })
  assert.deepEqual(readVoiceChat({}), { nodes: [], partial: undefined })
  assert.deepEqual(readVoiceChat({ order: ['missing'], nodes: { get: () => undefined } }), { nodes: [], partial: undefined })
})
