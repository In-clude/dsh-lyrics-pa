/**
 * dsh-lyrics — browser half, settings: defaults, validation, persistence, and the ASR/TTS engine choice policy.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import { clamp } from './format.js'

const SETTINGS_KEY = 'dsh.lyrics.settings.v1'
export const DEFAULTS = {
  asrEngine: 'auto',
  ttsEngine: 'auto',
  deepseekVoice: 'stella',
  systemVoice: '',
  rate: 1,
  language: 'zh',
  handsFree: true,
  speakMode: 'stream',
  bargeIn: true,
  bargeSensitivity: 'medium',
}

export const ALLOWED = {
  asrEngine: ['auto', 'deepseek', 'sensevoice'],
  ttsEngine: ['auto', 'deepseek', 'system'],
  deepseekVoice: ['stella', 'tide'],
  language: ['auto', 'zh', 'en', 'yue', 'ja', 'ko'],
  speakMode: ['stream', 'final'],
  bargeSensitivity: ['low', 'medium', 'high'],
}
export function normalizeSettings(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const next = { ...DEFAULTS }
  for (const key of Object.keys(ALLOWED)) {
    if (ALLOWED[key].includes(source[key])) next[key] = source[key]
  }
  if (typeof source.systemVoice === 'string') next.systemVoice = source.systemVoice
  const rate = Number(source.rate)
  if (Number.isFinite(rate)) next.rate = clamp(rate, 0.8, 1.3)
  if (typeof source.handsFree === 'boolean') next.handsFree = source.handsFree
  if (typeof source.bargeIn === 'boolean') next.bargeIn = source.bargeIn
  return next
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw === null ? undefined : JSON.parse(raw))
  } catch (_unavailable) {
    return normalizeSettings(undefined)
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (_unavailable) {
    // Private mode or a full store: settings stay for this page only.
  }
}
export function chooseEngines(settings, status, hasSpeech) {
  if (status === null || status === undefined) {
    const asr = settings.asrEngine === 'sensevoice' && hasSpeech
      ? 'sensevoice'
      : (hasSpeech && settings.asrEngine === 'auto' ? 'sensevoice' : 'deepseek')
    return { asr, tts: settings.ttsEngine === 'system' ? 'system' : 'deepseek' }
  }
  const deepAsr = Boolean(status?.asr?.deepseek?.available)
  const deepTts = Boolean(status?.tts?.deepseek?.available)
  const local = Boolean(hasSpeech && status?.local?.sensevoice)
  const official = Boolean(status?.llm?.official)
  let asr = settings.asrEngine
  if (asr === 'auto') asr = deepAsr && (official || !local) ? 'deepseek' : (local ? 'sensevoice' : (deepAsr ? 'deepseek' : 'none'))
  if (asr === 'sensevoice' && !local) asr = deepAsr ? 'deepseek' : 'none'
  if (asr === 'deepseek' && !deepAsr) asr = local ? 'sensevoice' : 'none'
  let tts = settings.ttsEngine
  if (tts === 'auto') tts = deepTts ? 'deepseek' : 'system'
  if (tts === 'deepseek' && !deepTts) tts = 'system'
  return { asr, tts }
}
