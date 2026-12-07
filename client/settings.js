// @ts-check
/**
 * dsh-lyrics — browser half, settings: defaults, validation, persistence, and the ASR/TTS engine choice policy.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import { clamp } from './format.js'

/** @typedef {import('./types.js').Settings} Settings */
/** @typedef {import('./types.js').EngineStatus} EngineStatus */
/** @typedef {import('./types.js').EngineKind} EngineKind */
/** @typedef {import('./types.js').EngineChoice} EngineChoice */

const SETTINGS_KEY = 'dsh.lyrics.settings.v1'

/** @type {Settings} */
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
  advancedMode: true,
  autoStartVoice: false,
  prompt: '',
}

/** @type {Record<string, readonly string[]>} */
export const ALLOWED = {
  asrEngine: ['auto', 'deepseek', 'sensevoice'],
  ttsEngine: ['auto', 'deepseek', 'system'],
  deepseekVoice: ['stella', 'tide'],
  language: ['auto', 'zh', 'en', 'yue', 'ja', 'ko'],
  speakMode: ['stream', 'final'],
  bargeSensitivity: ['low', 'medium', 'high'],
}

/**
 * Validate a stored or patched settings object, keeping known fields only.
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const source = raw !== null && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {}
  const next = { ...DEFAULTS }
  const writable = /** @type {Record<string, unknown>} */ (next)
  for (const key of Object.keys(ALLOWED)) {
    if ((/** @type {readonly string[]} */ (ALLOWED[key])).includes(/** @type {string} */ (source[key]))) writable[key] = source[key]
  }
  if (typeof source.systemVoice === 'string') next.systemVoice = source.systemVoice
  // Custom voice-mode guidance; an empty string means the host default is used.
  if (typeof source.prompt === 'string') next.prompt = source.prompt
  const rate = Number(source.rate)
  if (Number.isFinite(rate)) next.rate = clamp(rate, 0.8, 1.3)
  if (typeof source.handsFree === 'boolean') next.handsFree = source.handsFree
  if (typeof source.bargeIn === 'boolean') next.bargeIn = source.bargeIn
  // Missing for settings saved before the Lyrics view existed: default on.
  if (typeof source.advancedMode === 'boolean') next.advancedMode = source.advancedMode
  // Opt-in: opening the view must not grab the microphone unless asked for.
  if (typeof source.autoStartVoice === 'boolean') next.autoStartVoice = source.autoStartVoice
  return next
}

/**
 * Read the settings this browser persisted, falling back to the defaults.
 * @returns {Settings}
 */
export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw === null ? undefined : JSON.parse(raw))
  } catch (_unavailable) {
    return normalizeSettings(undefined)
  }
}

/**
 * Persist settings for this browser; a private-mode failure stays page-local.
 * @param {Settings} settings
 * @returns {void}
 */
export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (_unavailable) {
    // Private mode or a full store: settings stay for this page only.
  }
}

/**
 * Pick the ASR/TTS engines to attempt, preferring DeepSeek on the official route.
 * @param {Settings} settings
 * @param {EngineStatus | null | undefined} status Host status, or null when unknown.
 * @param {boolean} hasSpeech Whether local SenseVoice is available.
 * @returns {EngineChoice}
 */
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
  /** @type {EngineKind | 'auto'} */
  let asr = settings.asrEngine
  if (asr === 'auto') asr = deepAsr && (official || !local) ? 'deepseek' : (local ? 'sensevoice' : (deepAsr ? 'deepseek' : 'none'))
  if (asr === 'sensevoice' && !local) asr = deepAsr ? 'deepseek' : 'none'
  if (asr === 'deepseek' && !deepAsr) asr = local ? 'sensevoice' : 'none'
  let tts = settings.ttsEngine
  if (tts === 'auto') tts = deepTts ? 'deepseek' : 'system'
  if (tts === 'deepseek' && !deepTts) tts = 'system'
  return /** @type {EngineChoice} */ ({ asr, tts })
}
