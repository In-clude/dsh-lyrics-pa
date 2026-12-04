// @ts-check
/**
 * dsh-lyrics — browser half, actions: status, self-test, voice-mode command, and connection-reset wiring.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import { errorText } from './format.js'

/** @typedef {import('./types.js').PluginContext} PluginContext */
/** @typedef {import('./types.js').PluginActions} PluginActions */
/** @typedef {import('./types.js').EngineStatus} EngineStatus */
/** @typedef {import('./types.js').SpeechRemote} SpeechRemote */
/** @typedef {import('./types.js').CommandsRemote} CommandsRemote */
/** @typedef {import('./types.js').Store} Store */

/**
 * Wire the browser-side actions the presence and the settings page share.
 * @param {PluginContext} ctx
 * @param {Store} store
 * @returns {PluginActions}
 */
export function createActions(ctx, store) {
  /** @type {SpeechRemote | undefined} */
  let speech
  /** @type {CommandsRemote | undefined} */
  let commands
  ctx.inject(['remote.speech'], (scope) => {
    speech = scope.remote.speech
    scope.effect(() => () => { speech = undefined })
  })
  ctx.inject(['remote.commands'], (scope) => {
    commands = scope.remote.commands
    scope.effect(() => () => { commands = undefined })
  })
  /** @type {Set<() => void>} */
  const resetListeners = new Set()
  const offReset = ctx.on('connection/reset', () => {
    for (const listener of [...resetListeners]) {
      try { listener() } catch (_unavailable) { /* listener failure is contained */ }
    }
  })
  ctx.effect(() => () => {
    try { offReset?.() } catch (_unavailable) { /* noop */ }
    resetListeners.clear()
  })

  /**
   * Read the host status route for one Session (or the default route).
   * @param {string} sessionId
   * @returns {Promise<EngineStatus | null>}
   */
  const refreshStatus = async (sessionId) => {
    try {
      const response = await fetch('/api/lyrics/status?sessionId=' + encodeURIComponent(sessionId ?? ''))
      if (!response.ok) throw new Error(`status HTTP ${response.status}`)
      /** @type {EngineStatus} */
      const status = await response.json()
      store.set({ status })
      return status
    } catch (_unavailable) {
      store.set({ status: null })
      return null
    }
  }

  /**
   * Run the paid TTS → ASR round trip and publish the result for the settings page.
   * @returns {Promise<void>}
   */
  const runSelfTest = async () => {
    store.set({ selftest: { status: 'running' } })
    try {
      const response = await fetch('/api/lyrics/selftest', { method: 'POST' })
      const payload = await response.json().catch(() => undefined)
      if (!response.ok || payload?.ok !== true) {
        store.set({ selftest: { status: 'error', message: payload?.error?.message ?? `HTTP ${response.status}` } })
        return
      }
      store.set({ selftest: { status: 'ok', text: payload.text, latencyMs: payload.latencyMs } })
    } catch (error) {
      store.set({ selftest: { status: 'error', message: errorText(error) } })
    }
  }

  return {
    store,
    hasSpeech: () => speech !== undefined,
    transcribeLocal: async (audioBase64, language, signal) => {
      if (speech === undefined) throw new Error('SPEECH_UNAVAILABLE')
      const result = await speech.transcribe({ audioBase64, providerId: 'sensevoice-local', language }, signal)
      if (!result.ok) throw new Error(result.error?.message ?? 'transcription failed')
      return result.value
    },
    setVoiceMode: async (sessionId, enabled) => {
      if (commands === undefined) return { ok: false, reason: 'commands-unavailable' }
      try {
        const result = await commands.execute(sessionId, enabled ? '/voice on' : '/voice off', [])
        if (!result.ok) return { ok: false, reason: result.error?.message ?? 'command-failed' }
        return { ok: result.value !== undefined, reason: result.value === undefined ? 'command-unmatched' : undefined }
      } catch (error) {
        return { ok: false, reason: errorText(error) }
      }
    },
    report: async (sessionId, text) => {
      // One `voice` command row in the conversation; the host command settles
      // the text as its result, and command lifecycles never reach the model.
      if (commands === undefined || typeof sessionId !== 'string' || sessionId === '') return false
      const message = String(text ?? '').replace(/\s+/gu, ' ').trim()
      if (message === '') return false
      try {
        const result = await commands.execute(sessionId, '/voice notice ' + message, [])
        return result.ok && result.value !== undefined
      } catch (_unavailable) {
        return false
      }
    },
    refreshStatus,
    runSelfTest,
    updateSettings: (patch) => store.patchSettings(patch),
    onConnectionReset: (listener) => {
      resetListeners.add(listener)
      return () => { resetListeners.delete(listener) }
    },
  }
}
