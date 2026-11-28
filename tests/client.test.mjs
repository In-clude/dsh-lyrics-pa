import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')

let registration
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(reg) { registration = reg },
    },
  },
  console,
  setTimeout,
  clearTimeout,
  performance,
  TextEncoder,
  TextDecoder,
  URL,
  btoa: value => Buffer.from(value, 'binary').toString('base64'),
}
vm.runInNewContext(source, sandbox, { filename: 'client.js' })

const fakeRequire = (name) => {
  if (name === 'react') {
    return {
      createElement() {},
      useState() {},
      useEffect() {},
      useRef() {},
      useCallback() {},
    }
  }
  throw new Error(`unexpected require: ${name}`)
}

const module = registration.factory(fakeRequire)
const api = module.__test

test('client module registers under the package id', () => {
  assert.equal(registration.id, '@local/dsh-lyrics')
  assert.equal(typeof module.apply, 'function')
  assert.deepEqual(Array.from(module.inject), ['remote', 'slots', 'locale'])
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
  const output = api.stripForSpeech(input)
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
  assert.equal(api.stripForSpeech(''), '')
  assert.equal(api.stripForSpeech(undefined), '')
  assert.equal(api.stripForSpeech(null), '')
})

test('takeSpeech holds an unfinished tail and flushes it when final', () => {
  const partial = api.takeSpeech('你好。这是', false)
  assert.deepEqual(Array.from(partial.sentences), ['你好。'])
  assert.equal(partial.consumed, 3)

  const final = api.takeSpeech('你好。这是', true)
  assert.deepEqual(Array.from(final.sentences), ['你好。这是'])
  assert.equal(final.consumed, 5)
})

test('takeSpeech keeps sentences within the maximum length', () => {
  const long = `${'这是一句很长的话，'.repeat(20)}结束。`
  const result = api.takeSpeech(long, true, { maxLength: 60 })
  assert.ok(result.sentences.length > 1)
  for (const sentence of result.sentences) assert.ok(sentence.length <= 61, sentence)
})

test('acknowledgements are conservative', () => {
  for (const value of ['嗯', '嗯嗯', '好的', '对', '是的', 'ok', 'OK']) assert.equal(api.isAcknowledgement(value), true, value)
  for (const value of ['好的，开始吧', '不对', '嗯？', '行']) assert.equal(api.isAcknowledgement(value), false, value)
})

test('normalizeSettings keeps known fields and clamps the rate', () => {
  const defaults = api.normalizeSettings(undefined)
  assert.deepEqual(defaults, api.DEFAULTS)

  const tuned = api.normalizeSettings({
    asrEngine: 'deepseek',
    ttsEngine: 'system',
    deepseekVoice: 'tide',
    rate: 5,
    language: 'en',
    handsFree: false,
    bargeIn: false,
    bogus: true,
  })
  assert.equal(tuned.asrEngine, 'deepseek')
  assert.equal(tuned.ttsEngine, 'system')
  assert.equal(tuned.deepseekVoice, 'tide')
  assert.equal(tuned.rate, 1.3)
  assert.equal(tuned.language, 'en')
  assert.equal(tuned.handsFree, false)
  assert.equal('bogus' in tuned, false)

  assert.equal(api.normalizeSettings({ rate: 0.1 }).rate, 0.8)
  assert.equal(api.normalizeSettings({ asrEngine: 'nope' }).asrEngine, 'auto')
  assert.equal(api.normalizeSettings({ deepseekVoice: 'nope' }).deepseekVoice, 'stella')
})

test('chooseEngines prefers DeepSeek on the official route, then local', () => {
  const settings = api.normalizeSettings(undefined)
  const official = {
    llm: { official: true },
    asr: { deepseek: { available: true } },
    tts: { deepseek: { available: true } },
    local: { sensevoice: false },
  }
  assert.deepEqual({ ...api.chooseEngines(settings, official, false) }, { asr: 'deepseek', tts: 'deepseek' })

  const local = {
    llm: { official: false },
    asr: { deepseek: { available: true } },
    tts: { deepseek: { available: false } },
    local: { sensevoice: true },
  }
  assert.deepEqual({ ...api.chooseEngines(settings, local, true) }, { asr: 'sensevoice', tts: 'system' })

  const none = {
    llm: { official: false },
    asr: { deepseek: { available: false } },
    tts: { deepseek: { available: false } },
    local: { sensevoice: false },
  }
  assert.deepEqual({ ...api.chooseEngines(settings, none, false) }, { asr: 'none', tts: 'system' })

  assert.deepEqual(
    { ...api.chooseEngines({ ...settings, asrEngine: 'sensevoice', ttsEngine: 'deepseek' }, none, true) },
    { asr: 'none', tts: 'system' },
  )

  // Unknown status: keep a usable attempt instead of claiming availability.
  assert.deepEqual({ ...api.chooseEngines(settings, null, false) }, { asr: 'deepseek', tts: 'deepseek' })
  assert.deepEqual({ ...api.chooseEngines(settings, null, true) }, { asr: 'sensevoice', tts: 'deepseek' })
  assert.deepEqual(
    { ...api.chooseEngines({ ...settings, asrEngine: 'deepseek', ttsEngine: 'system' }, null, true) },
    { asr: 'deepseek', tts: 'system' },
  )
})

test('encodeWav writes a canonical 16 kHz mono PCM header', () => {
  const samples = new Float32Array([0, 0.5, -0.5])
  const bytes = api.encodeWav(samples, 16000)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  assert.equal(String.fromCharCode(...bytes.subarray(0, 4)), 'RIFF')
  assert.equal(String.fromCharCode(...bytes.subarray(8, 12)), 'WAVE')
  assert.equal(String.fromCharCode(...bytes.subarray(36, 40)), 'data')
  assert.equal(view.getUint32(24, true), 16000)
  assert.equal(view.getUint16(22, true), 1)
  assert.equal(view.getUint16(34, true), 16)
  assert.equal(view.getUint32(40, true), 6)
  assert.equal(view.getInt16(44, true), 0)
  assert.equal(view.getInt16(46, true), 16384)
  assert.equal(view.getInt16(48, true), -16384)
})

test('VadState starts on the second loud frame and ends after silence', () => {
  const vad = new api.VadState({ threshold: 0.02, silenceMs: 700 })
  let now = 0
  assert.equal(vad.push(0.05, now, 64), null)
  now += 64
  assert.equal(vad.push(0.05, now, 64), 'start')
  assert.equal(vad.active, true)

  let event = null
  for (let index = 0; index < 13; index += 1) {
    now += 64
    event = vad.push(0.001, now, 64)
    if (event === 'end') break
  }
  assert.equal(event, 'end')
})

test('VadState ends at the maximum utterance duration', () => {
  const vad = new api.VadState({ threshold: 0.02, silenceMs: 700, maxSpeechMs: 1000 })
  let now = 0
  assert.equal(vad.push(0.05, now, 64), null)
  now += 64
  assert.equal(vad.push(0.05, now, 64), 'start')
  let event = null
  for (let index = 0; index < 40; index += 1) {
    now += 64
    event = vad.push(0.05, now, 64)
    if (event === 'end') break
  }
  assert.equal(event, 'end')
})

test('zh and en dictionaries expose the same keys', () => {
  const zh = Object.keys(api.DICT.zh).sort()
  const en = Object.keys(api.DICT.en).sort()
  assert.deepEqual(zh, en)
})
