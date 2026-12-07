import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTS, chooseEngines, normalizeSettings } from '../client/settings.js'

test('normalizeSettings keeps known fields and clamps the rate', () => {
  const defaults = normalizeSettings(undefined)
  assert.deepEqual(defaults, DEFAULTS)
  assert.equal(defaults.advancedMode, true)
  assert.equal(defaults.autoStartVoice, false)

  const tuned = normalizeSettings({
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

  assert.equal(normalizeSettings({ rate: 0.1 }).rate, 0.8)
  assert.equal(normalizeSettings({ asrEngine: 'nope' }).asrEngine, 'auto')
  assert.equal(normalizeSettings({ deepseekVoice: 'nope' }).deepseekVoice, 'stella')
  assert.equal(normalizeSettings({ prompt: '  keep  ' }).prompt, '  keep  ')
  assert.equal(normalizeSettings({ prompt: 42 }).prompt, '')
  assert.equal(normalizeSettings({ advancedMode: false }).advancedMode, false)
  assert.equal(normalizeSettings({ advancedMode: 'no' }).advancedMode, true)
  assert.equal(normalizeSettings({ autoStartVoice: true }).autoStartVoice, true)
  assert.equal(normalizeSettings({ autoStartVoice: 'yes' }).autoStartVoice, false)
})

test('chooseEngines prefers DeepSeek on the official route, then local', () => {
  const settings = normalizeSettings(undefined)
  const official = {
    llm: { official: true },
    asr: { deepseek: { available: true } },
    tts: { deepseek: { available: true } },
    local: { sensevoice: false },
  }
  assert.deepEqual({ ...chooseEngines(settings, official, false) }, { asr: 'deepseek', tts: 'deepseek' })

  const local = {
    llm: { official: false },
    asr: { deepseek: { available: true } },
    tts: { deepseek: { available: false } },
    local: { sensevoice: true },
  }
  assert.deepEqual({ ...chooseEngines(settings, local, true) }, { asr: 'sensevoice', tts: 'system' })

  const none = {
    llm: { official: false },
    asr: { deepseek: { available: false } },
    tts: { deepseek: { available: false } },
    local: { sensevoice: false },
  }
  assert.deepEqual({ ...chooseEngines(settings, none, false) }, { asr: 'none', tts: 'system' })

  assert.deepEqual(
    { ...chooseEngines({ ...settings, asrEngine: 'sensevoice', ttsEngine: 'deepseek' }, none, true) },
    { asr: 'none', tts: 'system' },
  )

  // Unknown status: keep a usable attempt instead of claiming availability.
  assert.deepEqual({ ...chooseEngines(settings, null, false) }, { asr: 'deepseek', tts: 'deepseek' })
  assert.deepEqual({ ...chooseEngines(settings, null, true) }, { asr: 'sensevoice', tts: 'deepseek' })
  assert.deepEqual(
    { ...chooseEngines({ ...settings, asrEngine: 'deepseek', ttsEngine: 'system' }, null, true) },
    { asr: 'deepseek', tts: 'system' },
  )
})
