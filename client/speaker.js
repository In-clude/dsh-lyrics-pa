// @ts-check
/**
 * dsh-lyrics — browser half, speaker: the speech queue behind both the DeepSeek WAV pipe and speechSynthesis.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

/** @typedef {import('./types.js').SpeakerOptions} SpeakerOptions */
/** @typedef {import('./types.js').SpeakerItem} SpeakerItem */
/** @typedef {import('./types.js').Settings} Settings */

/**
 * Queue sentences and play them through one engine at a time.
 */
export class Speaker {
  /** @param {SpeakerOptions} options */
  constructor(options) {
    this.engine = options.engine
    this.getSettings = options.getSettings
    this.onActive = options.onActive
    this.onError = options.onError
    this.fetchSpeech = options.fetchSpeech
    this.items = /** @type {SpeakerItem[]} */ ([])
    this.busy = false
    this.paused = false
    this.audio = /** @type {HTMLAudioElement | undefined} */ (undefined)
    this.currentUrl = /** @type {string | undefined} */ (undefined)
    this.utterance = /** @type {SpeechSynthesisUtterance | undefined} */ (undefined)
    this.run = 0
    this.inflight = /** @type {Map<SpeakerItem, boolean>} */ (new Map())
    this.stopped = false
    /** Whether the queue has announced that it owns the floor. */
    this.emitting = false
  }

  /** @param {'deepseek' | 'system'} engine */
  setEngine(engine) {
    if (this.engine === engine) return
    this.stop()
    this.engine = engine
  }

  get active() { return this.busy }

  /**
   * Announce one start/stop transition of the queue's turn holding the floor.
   * Called exactly once per transition, so the engine's phase follows natural
   * completion as well as explicit stops.
   * @param {boolean} active
   * @returns {void}
   */
  setActive(active) {
    if (this.emitting === active) return
    this.emitting = active
    this.onActive?.(active)
  }

  /** @param {string} text */
  enqueue(text) {
    const value = String(text).trim()
    if (value === '') return
    this.items.push({ text: value })
    this.pump()
  }

  pump() {
    if (this.paused || this.busy || this.stopped) return
    const item = this.items.shift()
    if (item === undefined) {
      // The last sentence finished: hand the floor back so the engine leaves
      // its speaking phase instead of staying "说话中" forever.
      this.setActive(false)
      return
    }
    if (this.engine === 'deepseek') void this.pumpDeepSeek(item)
    else void this.pumpSystem(item)
  }

  /** @param {SpeakerItem} item */
  async pumpDeepSeek(item) {
    const run = this.run
    this.busy = true
    this.setActive(true)
    try {
      let url = item.url
      if (url === undefined) {
        const response = await this.fetchSpeech(item.text)
        url = URL.createObjectURL(response)
      }
      if (run !== this.run) { URL.revokeObjectURL(url); return }
      item.url = url
      if (this.paused) {
        this.busy = false
        this.items.unshift(item)
        return
      }
      const audio = new Audio(url)
      this.audio = audio
      this.currentUrl = url
      audio.onended = () => {
        if (run !== this.run) return
        this.cleanupAudio()
        this.busy = false
        this.pump()
      }
      audio.onerror = () => {
        if (run !== this.run) return
        this.onError?.(new Error('TTS_PLAYBACK'))
        this.cleanupAudio()
        this.busy = false
        this.pump()
      }
      if (this.paused) return
      try {
        await audio.play()
      } catch (_blocked) {
        this.audio = undefined
        this.busy = false
        this.paused = true
        this.items.unshift(item)
        this.onError?.(new Error('TTS_BLOCKED'))
        return
      }
      if (run !== this.run) return
      if (this.paused) { try { audio.pause() } catch (_unavailable) { /* noop */ } }
      this.prefetch()
    } catch (error) {
      if (run === this.run) {
        this.busy = false
        this.onError?.(/** @type {Error} */ (error))
        this.pump()
      }
    }
  }

  /** @param {SpeakerItem} item */
  async pumpSystem(item) {
    const run = this.run
    this.busy = true
    this.setActive(true)
    const settings = this.getSettings()
    try {
      await new Promise((/** @type {(value?: any) => void} */ resolve) => {
        const utterance = new SpeechSynthesisUtterance(item.text)
        utterance.lang = settings.language === 'auto' ? 'zh-CN' : (settings.language === 'yue' ? 'zh-HK' : `${settings.language}-${settings.language === 'zh' ? 'CN' : 'US'}`)
        utterance.rate = settings.rate
        const voices = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : []
        const chosen = settings.systemVoice === ''
          ? voices.find(voice => voice.lang?.toLowerCase().startsWith('zh')) ?? voices[0]
          : voices.find(voice => voice.voiceURI === settings.systemVoice)
        if (chosen !== undefined) utterance.voice = chosen
        const watchdog = setTimeout(resolve, Math.max(5000, item.text.length * 180))
        utterance.onend = () => { clearTimeout(watchdog); resolve() }
        utterance.onerror = () => { clearTimeout(watchdog); resolve() }
        this.utterance = utterance
        try {
          speechSynthesis.speak(utterance)
        } catch (_unavailable) {
          clearTimeout(watchdog)
          resolve()
        }
      })
    } finally {
      if (run === this.run) {
        this.busy = false
        this.utterance = undefined
        this.pump()
      }
    }
  }

  prefetch() {
    if (this.engine !== 'deepseek') return
    const next = this.items[0]
    if (next === undefined || next.url !== undefined || this.inflight.has(next)) return
    if (this.inflight.size >= 1) return
    const run = this.run
    this.inflight.set(next, true)
    this.fetchSpeech(next.text).then((response) => {
      this.inflight.delete(next)
      if (run !== this.run) return
      next.url = URL.createObjectURL(response)
    }).catch(() => { this.inflight.delete(next) })
  }

  pause() {
    this.paused = true
    if (this.audio !== undefined) {
      try { this.audio.pause() } catch (_unavailable) { /* noop */ }
    }
    if (this.engine === 'system' && typeof speechSynthesis !== 'undefined') {
      try { speechSynthesis.pause() } catch (_unavailable) { /* noop */ }
    }
  }

  resume() {
    this.paused = false
    if (this.engine === 'system' && typeof speechSynthesis !== 'undefined') {
      try { speechSynthesis.resume() } catch (_unavailable) { /* noop */ }
    }
    if (this.audio !== undefined && this.audio.paused) {
      this.audio.play().catch(() => { this.onError?.(new Error('TTS_BLOCKED')) })
      return
    }
    this.pump()
  }

  stop() {
    this.run += 1
    this.items = []
    this.paused = false
    this.busy = false
    this.inflight.clear()
    this.cleanupAudio()
    if (typeof speechSynthesis !== 'undefined') {
      try { speechSynthesis.cancel() } catch (_unavailable) { /* noop */ }
    }
    this.utterance = undefined
    this.setActive(false)
  }

  cleanupAudio() {
    if (this.audio !== undefined) {
      try { this.audio.pause() } catch (_unavailable) { /* noop */ }
      this.audio = undefined
    }
    if (this.currentUrl !== undefined) {
      try { URL.revokeObjectURL(this.currentUrl) } catch (_unavailable) { /* noop */ }
      this.currentUrl = undefined
    }
  }
}
