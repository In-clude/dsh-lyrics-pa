import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clamp, errorText, isAcknowledgement, stripForSpeech, takeSpeech } from '../client/format.js'

test('stripForSpeech removes formatting and keeps readable text', () => {
  const input = [
    '## 结论',
    '这是一段**说明**，包含 `inline` 代码与 [文档](https://example.com)。',
    '```js',
    'console.log(1)',
    '```',
    '- 第一项',
    '- 第二项',
    '| a | b |',
    '| - | - |',
    '访问 https://example.com 看看 😀',
  ].join('\n')
  const output = stripForSpeech(input)
  assert.match(output, /结论/)
  assert.match(output, /说明/)
  assert.match(output, /文档/)
  assert.match(output, /第一项；第二项/)
  assert.doesNotMatch(output, /console\.log/)
  assert.doesNotMatch(output, /https?:/)
  assert.doesNotMatch(output, /```/)
  assert.doesNotMatch(output, /\|/)
  assert.doesNotMatch(output, /\*\*/)
})

test('stripForSpeech survives empty and non-string input', () => {
  assert.equal(stripForSpeech(''), '')
  assert.equal(stripForSpeech(undefined), '')
  assert.equal(stripForSpeech(null), '')
})

test('takeSpeech holds an unfinished tail and flushes it when final', () => {
  const partial = takeSpeech('你好。这是', false)
  assert.deepEqual(Array.from(partial.sentences), ['你好。'])
  assert.equal(partial.consumed, 3)

  const final = takeSpeech('你好。这是', true)
  assert.deepEqual(Array.from(final.sentences), ['你好。这是'])
  assert.equal(final.consumed, 5)
})

test('takeSpeech keeps sentences within the maximum length', () => {
  const long = `${'这是一句很长的话，'.repeat(20)}结束。`
  const result = takeSpeech(long, true, { maxLength: 60 })
  assert.ok(result.sentences.length > 1)
  for (const sentence of result.sentences) assert.ok(sentence.length <= 61, sentence)
})

test('acknowledgements are conservative', () => {
  for (const value of ['嗯', '嗯嗯', '好的', '对', '是的', 'ok', 'OK']) assert.equal(isAcknowledgement(value), true, value)
  for (const value of ['好的，开始吧', '不对', '嗯？', '行']) assert.equal(isAcknowledgement(value), false, value)
})

test('clamp and errorText stay forgiving', () => {
  assert.equal(clamp(5, 0, 1), 1)
  assert.equal(clamp(-5, 0, 1), 0)
  assert.equal(errorText(new Error('boom')), 'boom')
  assert.equal(errorText('plain'), 'plain')
  assert.equal(errorText(undefined), 'unknown')
})
