import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clamp, errorText, isAcknowledgement, isSpokenTail, speechPart, stripForSpeech, takeSpeech } from '../client/format.js'

test('speechPart keeps the spoken part and drops everything after the --- separator', () => {
  assert.equal(speechPart('已经查好了。'), '已经查好了。')
  assert.equal(speechPart('已经查好了。\n\n---\n\n| 项目 | 值 |\n| - | - |'), '已经查好了。')
  assert.equal(speechPart('已经查好了。\n---\n细节'), '已经查好了。')
  assert.equal(speechPart('  已经查好了。  '), '已经查好了。')
  assert.equal(speechPart('第一段\r\n\r\n---\r\n细节'), '第一段')
  // Without the explicit separator the whole reply is spoken.
  assert.equal(speechPart('第一句。\n\n第二句。'), '第一句。\n\n第二句。')
  // A table rule row is not the separator.
  assert.equal(speechPart('看看这个。\n\n| 项目 | 值 |\n| - | - |'), '看看这个。\n\n| 项目 | 值 |\n| - | - |')
  assert.equal(speechPart(''), '')
  assert.equal(speechPart(undefined), '')
})

test('speechPart never grows backwards while a reply streams in', () => {
  const full = '好的，我去查一下。\n\n---\n\n细节：价格 12 元。'
  let previous = ''
  for (let index = 1; index <= full.length; index += 1) {
    const part = speechPart(full.slice(0, index))
    assert.ok(part.startsWith(previous), `speechPart shrank at ${index}: ${JSON.stringify(part)}`)
    previous = part
  }
  assert.equal(previous, '好的，我去查一下。')
})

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

test('stripForSpeech keeps local paths inside code', () => {
  const inline = stripForSpeech('文件在 `D:\\zhen\\dsh_project\\dsh-lyrics\\client\\ui.js`，请查看。')
  assert.match(inline, /文件在/)
  assert.match(inline, /D:\\zhen\\dsh_project\\dsh-lyrics\\client\\ui\.js/)

  const fenced = stripForSpeech('输出目录：\n```\nC:\\Users\\真\\out.txt\n```\n完成。')
  assert.match(fenced, /C:\\Users\\真\\out\.txt/)

  assert.match(stripForSpeech('见 /home/user/app.log'), /\/home\/user\/app\.log/)
  // Non-path code is still dropped, and a URL is not mistaken for a local path.
  assert.doesNotMatch(stripForSpeech('运行 `npm run build` 即可'), /npm run build/)
  assert.doesNotMatch(stripForSpeech('https://example.com/home/user'), /home\/user/)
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

test('a transcript that is only the end of the spoken line is recognised as its tail', () => {
  const spoken = '最便宜的是白牌 1TB，337 元起。'
  assert.equal(isSpokenTail('1TB，337 元起。', spoken), true)
  assert.equal(isSpokenTail('337元起', spoken), true)
  assert.equal(isSpokenTail('二二七元起。', spoken), false)
  assert.equal(isSpokenTail('帮我查一下价格', spoken), false)
  // A full repeat is the user talking, not the tail of the announcement.
  assert.equal(isSpokenTail(spoken, spoken), false)
  assert.equal(isSpokenTail('起', spoken), false)
  assert.equal(isSpokenTail('337 元起', ''), false)
})

test('clamp and errorText stay forgiving', () => {
  assert.equal(clamp(5, 0, 1), 1)
  assert.equal(clamp(-5, 0, 1), 0)
  assert.equal(errorText(new Error('boom')), 'boom')
  assert.equal(errorText('plain'), 'plain')
  assert.equal(errorText(undefined), 'unknown')
})
