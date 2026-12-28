// @ts-check
/**
 * dsh-lyrics — browser half, engine: one state machine per Session that wires capture, recognition, the speech gate,
 * barge-in, and the host voice-mode command.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import { DICT } from './dict.js'
import { chooseEngines } from './settings.js'
import { nowMs, clamp, stripForSpeech, speechPart, takeSpeech, isAcknowledgement, isSpokenTail } from './format.js'
import { VadState, Microphone, encodeWav, concatSamples, base64Of, rmsOf, median, resampleTo16k } from './audio.js'
import { Speaker } from './speaker.js'

/** @typedef {import('./types.js').EngineOptions} EngineOptions */
/** @typedef {import('./types.js').EngineActions} EngineActions */
/** @typedef {import('./types.js').EngineChoice} EngineChoice */
/** @typedef {import('./types.js').EngineStatus} EngineStatus */
/** @typedef {import('./types.js').Snapshot} Snapshot */
/** @typedef {import('./types.js').Phase} Phase */
/** @typedef {import('./types.js').Latency} Latency */
/** @typedef {import('./types.js').ChatSnapshot} ChatSnapshot */
/** @typedef {import('./types.js').ChatNode} ChatNode */
/** @typedef {import('./types.js').ChatBlock} ChatBlock */
/** @typedef {import('./types.js').Store} Store */
/** @typedef {import('./types.js').Settings} Settings */
/** @typedef {import('./types.js').SelftestState} SelftestState */
/** @typedef {import('./types.js').TranslateFn} TranslateFn */

const MODE_KEY = 'dsh.lyrics.mode.'
const MAX_SPOKEN_CHARS = 1500
const HINT_MS = 4000
/**
 * After the system voice stops, its own last syllables can still reach the
 * microphone (no echo canceller reference for it, and `onend` fires before the
 * speaker is really quiet). Capture starts at the stop, so the first window
 * refuses to start an utterance at all, and the second only accepts energy far
 * above the noise floor — the reply's tail reads as a user message otherwise.
 */
const TAIL_MUTE_MS = 150
const TAIL_SOFT_MS = 600
const TAIL_SOFT_FACTOR = 6
/** An utterance opening this soon after playback stopped may be its tail. */
const TAIL_WINDOW_MS = 2500
/** Voiced audio shorter than this inside that window is the tail, not a turn. */
const TAIL_BRIEF_MS = 1500
/**
 * `speechSynthesis` can report its end while seconds of audio are still queued
 * on the device, so playback is not over when `onend` fires. Listening therefore
 * waits for the room to actually fall quiet before arming the start gate.
 */
const SETTLE_QUIET_FRAMES = 3
const SETTLE_MAX_MS = 1500
/** Longest pause in a turn that may hold the floor without a state update. */
const FLOOR_HOLD_MAX_MS = 6000
const VOICE_FALLBACK = '（语音模式：分隔符之前用简短口语回答，不超过 100 个中文字符；单独一行的 --- 之后是细节，只显示、不朗读。）'

/**
 * One Session's voice loop: capture, recognition, the speech gate, barge-in.
 */
export class VoiceEngine {
  /**
   * @param {EngineOptions} options
   */
  constructor(options) {
    this.actions = options.actions
    this.sessionId = options.sessionId
    this.submitText = options.submitText
    this.onState = options.onState
    this.translate = /** @type {TranslateFn} */ (typeof options.translate === 'function'
      ? options.translate
      : (key) => DICT.zh[key] ?? key)
    this.store = options.store
    const initial = this.store.getSnapshot()
    this.settings = initial.settings
    this.phase = /** @type {Phase} */ ('off')
    this.enabled = false
    this.error = ''
    this.notice = ''
    this.level = 0
    this.running = false
    this.pending = 0
    this.status = initial.status
    this.engines = /** @type {EngineChoice} */ ({ asr: 'none', tts: 'system' })
    this.latency = initial.latency
    this.selftest = initial.selftest
    this.fallback = false
    this.chat = /** @type {ChatSnapshot} */ ({ partial: undefined, nodes: [] })
    this.epochTurn = 0
    this.submitted = false
    this.startedBlank = options.blankSession === true
    /** Delivery time of the newest human message already seen in the projection. */
    this.userMessageTime = 0
    this.spoken = /** @type {Map<string, { spoken: number }>} */ (new Map())
    this.truncated = /** @type {Set<string>} */ (new Set())
    this.suppressed = /** @type {Set<number>} */ (new Set())
    this.deferred = /** @type {string[]} */ ([])
    this.ring = /** @type {Float32Array[]} */ ([])
    this.utterance = /** @type {Float32Array[]} */ ([])
    this.captureRate = 16000
    this.noiseFloorValue = 0.008
    this.modeArmed = false
    this.previewSpeaker = /** @type {Speaker | undefined} */ (undefined)
    this.turnStartedAt = 0
    this.vad = new VadState({})
    this.noiseFrames = /** @type {number[]} */ ([])
    this.calibratingUntil = 0
    this.calibrating = false
    this.levelAt = 0
    this.lastLevelAt = 0
    this.speechStartedAt = 0
    this.playbackBaseline = 0
    this.playbackStartedAt = 0
    this.tailMuteUntil = 0
    this.tailSoftUntil = 0
    this.lastSpoken = ''
    this.speechStoppedAt = 0
    this.voiceAt = 0
    this.holdFloor = false
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.holdTimer = undefined
    this.settling = false
    this.settleQuiet = 0
    this.settleUntil = 0
    this.bargeFrames = 0
    this.frameMs = 64
    this.mic = /** @type {Microphone | undefined} */ (undefined)
    this.abort = new AbortController()
    this.speaker = new Speaker({
      engine: this.engines.tts,
      getSettings: () => this.settings,
      fetchSpeech: (text) => this.fetchSpeech(text),
      onActive: (active) => { this.onSpeakerActive(active) },
      onError: (error) => { this.onSpeakerError(error) },
    })
    this.destroyed = false
    this.generation = 0
    this.suspended = false
    this.hintMs = Number(options.hintMs) > 0 ? Number(options.hintMs) : HINT_MS
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.hintTimer = undefined
    this.needsCalibration = true
    this.unsubscribeStore = this.store.subscribe(() => {
      const next = this.store.getSnapshot()
      const previous = this.settings
      this.settings = next.settings
      this.status = next.status
      this.selftest = next.selftest
      this.latency = next.latency
      if (previous.ttsEngine !== next.settings.ttsEngine || previous.asrEngine !== next.settings.asrEngine) {
        this.engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
        this.speaker.setEngine(this.engines.tts)
      }
      this.emit()
    })
  }

  /**
   * Adopt the chat projection and ask the host for the current status.
   * @param {ChatSnapshot} chat
   * @returns {void}
   */
  init(chat) {
    this.applyChat(chat)
    this.epochTurn = this.maxTurn()
    this.userMessageTime = this.newestMessageTime()
    this.emit()
    void this.actions.refreshStatus(this.sessionId)
  }

  async refreshStatus() {
    await this.actions.refreshStatus(this.sessionId)
  }

  /**
   * Everything the presence renders.
   * @returns {Snapshot}
   */
  snapshot() {
    return {
      phase: this.phase,
      enabled: this.enabled,
      error: this.error,
      notice: this.notice,
      level: this.level,
      running: this.running,
      pending: this.pending,
      status: this.status,
      engines: this.engines,
      settings: this.settings,
      latency: this.latency,
      selftest: this.selftest,
      fallback: this.fallback,
      speaking: this.speaker.busy || this.speaker.paused,
      interrupted: this.speaker.paused,
    }
  }

  emit() {
    if (this.destroyed) return
    this.onState(this.snapshot())
  }

  emitLevel() {
    const stamp = nowMs()
    if (stamp - this.lastLevelAt < 100) return
    this.lastLevelAt = stamp
    this.emit()
  }

  /**
   * Move the state machine and publish the new snapshot.
   * @param {Phase} phase
   * @param {{ error?: string, notice?: string }} [options]
   * @returns {void}
   */
  setPhase(phase, options) {
    const changed = this.phase !== phase
    this.phase = phase
    if (options?.error !== undefined) this.error = options.error
    if (options?.notice !== undefined) this.notice = options.notice
    if (changed && phase === 'listening' && this.needsCalibration) this.beginCalibration()
    if (changed && phase === 'speaking') this.beginPlaybackBaseline()
    this.emit()
    if (changed && (phase === 'listening' || phase === 'idle')) this.flushDeferred()
  }

  flushDeferred() {
    if (this.deferred.length === 0) return
    if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting'
      || this.phase === 'off' || this.phase === 'error' || this.phase === 'paused') return
    const pending = this.deferred
    this.deferred = []
    for (const sentence of pending) {
      this.lastSpoken = sentence
      this.speaker.enqueue(sentence)
    }
  }

  async enable() {
    if (this.enabled || this.phase === 'requesting' || this.phase === 'arming') return
    this.enabled = true
    this.error = ''
    this.hint('')
    this.fallback = false
    this.generation += 1
    this.abort = new AbortController()
    this.setPhase('requesting')
    this.status = await this.actions.refreshStatus(this.sessionId)
    if (this.status === null) void this.surface(this.t('error.status'))
    this.engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
    this.speaker.setEngine(this.engines.tts)
    if (this.engines.asr === 'none') {
      this.fail(this.t('error.noEngine'))
      return
    }
    try {
      await this.startMicrophone()
    } catch (error) {
      this.fail(this.microphoneError(error))
      return
    }
    this.captureRate = this.mic?.sampleRate ?? 16000
    this.setPhase('arming')
    const mode = await this.actions.setVoiceMode(this.sessionId, true)
    if (!mode.ok) {
      this.fallback = true
      void this.surface(this.t('notice.modeFallback') + (mode.reason ? '（' + mode.reason + '）' : ''))
    }
    this.modeArmed = mode.ok
    try { window.localStorage.setItem(MODE_KEY + this.sessionId, '1') } catch (_unavailable) { /* noop */ }
    this.epochTurn = this.maxTurn()
    this.setPhase('listening')
  }

  async disable() {
    this.enabled = false
    this.generation += 1
    this.holdFloor = false
    if (this.holdTimer !== undefined) {
      clearTimeout(this.holdTimer)
      this.holdTimer = undefined
    }
    try { this.abort.abort() } catch (_unavailable) { /* noop */ }
    this.speaker.stop()
    await this.stopMicrophone()
    this.vad.reset(this.threshold())
    this.spoken.clear()
    this.truncated.clear()
    this.suppressed.clear()
    this.deferred = []
    this.hint('')
    this.setPhase('off')
    await this.releaseVoiceMode()
    this.modeArmed = false
  }

  /**
   * Withdraw the host-side voice mode and keep the local marker honest.
   *
   * The marker is what lets the next page load clean up after an unclean exit,
   * so it may only be dropped once the host actually reports the section gone.
   * Dropping it first would strand an unreachable `/voice off` forever.
   * @returns {Promise<void>}
   */
  async releaseVoiceMode() {
    if (!this.modeArmed) {
      this.clearModeMarker()
      return
    }
    const result = await this.actions.setVoiceMode(this.sessionId, false)
    this.modeArmed = false
    if (result?.ok === false) {
      void this.surface(this.t('error.modeOff'))
      return
    }
    this.clearModeMarker()
  }

  /**
   * Stop everything and surface one error message in the conversation.
   * @param {string} message
   * @returns {void}
   */
  fail(message) {
    this.enabled = false
    this.holdFloor = false
    if (this.holdTimer !== undefined) {
      clearTimeout(this.holdTimer)
      this.holdTimer = undefined
    }
    this.error = ''
    this.hint('')
    this.setPhase('error')
    void this.surface(message)
    void this.stopMicrophone()
    this.vad.reset(this.threshold())
    void this.releaseVoiceMode()
  }

  /**
   * Post one failure or degradation message into the conversation as a `voice`
   * command row. Command lifecycles are log-only, so no model turn reads the
   * copy; only a missing command channel leaves it in the presence as the last
   * resort.
   * @param {string} text
   * @returns {Promise<void>}
   */
  async surface(text) {
    const message = String(text ?? '').trim()
    if (message === '') return
    let shown = false
    try {
      shown = await this.actions.report(this.sessionId, message)
    } catch (_unavailable) {
      shown = false
    }
    if (this.destroyed) return
    if (shown) {
      this.error = ''
      this.hint('')
      return
    }
    this.error = message
    this.hint('')
  }

  /**
   * Show one transient interaction hint in the dock for a few seconds. The
   * presence swaps it into its label area and brings the phase copy back when
   * it expires, so the composer keeps one line and its width.
   * @param {string} text
   * @returns {void}
   */
  hint(text) {
    const message = String(text ?? '').trim()
    if (this.hintTimer !== undefined) {
      clearTimeout(this.hintTimer)
      this.hintTimer = undefined
    }
    this.notice = message
    if (message !== '') {
      this.hintTimer = setTimeout(() => {
        this.hintTimer = undefined
        if (this.destroyed || this.notice !== message) return
        this.notice = ''
        this.emit()
      }, this.hintMs)
    }
    this.emit()
  }

  /**
   * Translate one locale key through the injected callback.
   * @param {string} key
   * @returns {string}
   */
  t(key) {
    return this.translate(key)
  }

  async startMicrophone() {
    if (this.mic !== undefined) return
    this.mic = new Microphone({
      onFrame: (samples, rate) => { this.onFrame(samples, rate) },
      onLost: () => {
        if (!this.enabled) return
        void this.surface(this.t('error.device'))
        void this.disable()
      },
    })
    await this.mic.start()
  }

  async stopMicrophone() {
    const mic = this.mic
    this.mic = undefined
    if (mic !== undefined) await mic.stop()
  }

  /**
   * Map a microphone failure kind to its localized sentence.
   * @param {unknown} error
   * @returns {string}
   */
  microphoneError(error) {
    switch (/** @type {any} */ (error)?.kind) {
      case 'permission': return this.t('error.micPermission')
      case 'missing': return this.t('error.device')
      case 'unavailable': return this.t('error.micMissing')
      default: return this.t('error.mic')
    }
  }

  clearModeMarker() {
    try { window.localStorage.removeItem(MODE_KEY + this.sessionId) } catch (_unavailable) { /* noop */ }
  }

  /** Remove a stale host-side voice mode left by an unclean page exit. */
  async cleanupStaleMode() {
    let stale = false
    try { stale = window.localStorage.getItem(MODE_KEY + this.sessionId) === '1' } catch (_unavailable) { stale = false }
    if (!stale) return
    const result = await this.actions.setVoiceMode(this.sessionId, false)
    // Keep the marker on failure so the next mount retries the cleanup.
    if (result?.ok !== false) this.clearModeMarker()
  }

  beginCalibration() {
    this.needsCalibration = true
    this.calibrating = true
    this.calibratingUntil = nowMs() + 400
    this.noiseFrames = []
  }

  beginPlaybackBaseline() {
    this.playbackStartedAt = nowMs()
    this.playbackBaseline = 0
    this.bargeFrames = 0
    this.level = 0
    this.emit()
  }

  threshold() {
    const floor = clamp(this.noiseFloor() * 3, 0.012, 0.08)
    return floor
  }

  noiseFloor() {
    return this.noiseFloorValue ?? 0.008
  }

  /**
   * Consume one captured frame: level, calibration, VAD, or barge-in.
   * @param {Float32Array} samples
   * @param {number} sampleRate
   * @returns {void}
   */
  onFrame(samples, sampleRate) {
    const rms = rmsOf(samples)
    const stamp = nowMs()
    this.frameMs = samples.length / sampleRate * 1000
    this.level = clamp(rms / 0.12, 0, 1)
    this.emitLevel()

    this.ring.push(samples)
    if (this.ring.length > 8) this.ring.shift()

    if (!this.enabled) return

    if (this.calibrating) {
      this.noiseFrames.push(rms)
      if (stamp >= this.calibratingUntil) {
        this.calibrating = false
        this.needsCalibration = false
        this.noiseFloorValue = median(this.noiseFrames)
        this.vad.reset(this.threshold())
      }
      return
    }

    if (this.phase === 'speaking') {
      this.detectBargeIn(rms, stamp)
      return
    }

    if (this.phase === 'listening') {
      if (rms < this.threshold()) {
        this.noiseFloorValue = (this.noiseFloorValue ?? 0.008) * 0.995 + rms * 0.005
        this.vad.setThreshold(this.threshold())
      }
      // The reset just moved to `listening`, so the reply's own tail is still in
      // the room. The mute window is enough for a normal decay, but a voice that
      // reports `onend` early keeps the tail at full level, and no energy factor
      // can tell that from a person — the transcript guard in `finishUtterance`
      // is what catches those.
      if (stamp < this.tailMuteUntil) return
      if (this.ringing(rms, stamp)) return
      if (stamp < this.tailSoftUntil && rms <= this.threshold() * TAIL_SOFT_FACTOR) return
      const event = this.vad.push(rms, stamp, this.frameMs)
      if (event === 'start') this.beginUtterance(false)
      return
    }

    if (this.phase === 'speech') {
      this.utterance.push(samples)
      if (rms > this.threshold()) this.voiceAt = stamp
      const event = this.vad.push(rms, stamp, this.frameMs)
      if (event === 'end') void this.finishUtterance()
    }
  }

  /**
   * Detect the user talking over playback.
   * @param {number} rms
   * @param {number} stamp
   * @returns {void}
   */
  detectBargeIn(rms, stamp) {
    if (!this.settings.bargeIn) return
    // The system voice plays outside this page's audio graph, so the browser's
    // echo canceller has no reference for it: the reply's own audio comes back
    // through the microphone at full level and reads as a user interruption.
    // Energy cannot separate the two, so barge-in stays off while the system
    // voice reads — the reply finishes before capture listens again.
    if (this.engines.tts === 'system') {
      this.bargeFrames = 0
      return
    }
    const elapsed = stamp - this.playbackStartedAt
    if (elapsed < 250) {
      this.playbackBaseline = Math.max(this.playbackBaseline * 0.8, rms * 0.2)
      return
    }
    if (elapsed < 300) {
      this.playbackBaseline = Math.max(this.playbackBaseline, rms)
      return
    }
    const factor = this.settings.bargeSensitivity === 'low' ? 2.0 : (this.settings.bargeSensitivity === 'high' ? 1.3 : 1.6)
    const gate = Math.max(this.threshold(), this.playbackBaseline * factor)
    if (rms > gate) {
      this.bargeFrames += 1
      if (this.bargeFrames >= 3) {
        this.bargeFrames = 0
        this.speaker.pause()
        this.beginUtterance(true)
      }
    } else {
      this.bargeFrames = 0
    }
  }

  /**
   * Start collecting one utterance, optionally priming from the pre-roll ring.
   * @param {boolean} withRing
   * @returns {void}
   */
  beginUtterance(withRing) {
    const preroll = withRing ? 5 : 2
    this.utterance = this.ring.slice(-preroll).map(chunk => chunk.slice())
    this.captureRate = this.mic?.sampleRate ?? 16000
    this.vad.reset(this.threshold())
    this.vad.active = true
    this.vad.startedAt = nowMs()
    this.vad.silenceElapsed = 0
    this.speechStartedAt = nowMs()
    this.voiceAt = 0
    this.settling = false
    this.setPhase('speech')
  }

  async finishUtterance() {
    const chunks = this.utterance
    this.utterance = []
    // The VAD stays "active" past the end event that brought us here. Hand it
    // back to idle now, or the next listening frames can never report a new
    // start and the second utterance is silently dropped.
    this.vad.reset(this.threshold())
    const generation = this.generation
    const wasPaused = this.speaker.paused
    this.setPhase('transcribing')
    const started = nowMs()
    let text = ''
    try {
      const samples = concatSamples(chunks)
      const resampled = await resampleTo16k(samples, this.captureRate)
      const wav = encodeWav(resampled, 16000)
      text = await this.transcribe(wav)
    } catch (error) {
      if (generation !== this.generation) return
      const message = this.t('error.asr') + '：' + this.describe(error)
      this.error = ''
      this.setPhase('listening')
      void this.surface(message)
      if (this.speaker.paused) this.speaker.resume()
      return
    }
    if (generation !== this.generation) return
    this.setLatency({ asr: Math.round(nowMs() - started) })
    const value = String(text ?? '').trim()
    if (value === '') {
      this.hint(this.t('notice.empty'))
      this.setPhase(this.speaker.paused ? 'speaking' : 'listening')
      if (this.speaker.paused) this.speaker.resume()
      return
    }
    // The system voice has no echo canceller, so a capture that opened while it
    // was still audible is its own tail. Text alone is too brittle — a degraded
    // tail comes back with homophones — so any brief capture that opens inside
    // the window is dropped, and longer ones still need to read as that tail.
    if (this.engines.tts === 'system' && this.speechStartedAt - this.speechStoppedAt < TAIL_WINDOW_MS) {
      const voiced = this.voiceAt > 0 ? this.voiceAt - this.speechStartedAt : 0
      if (voiced < TAIL_BRIEF_MS || isSpokenTail(value, this.lastSpoken)) {
        this.hint(this.t('notice.echo'))
        this.setPhase(this.speaker.paused ? 'speaking' : 'listening')
        if (this.speaker.paused) this.speaker.resume()
        return
      }
    }
    if (isAcknowledgement(value) && wasPaused) {
      this.hint('')
      this.setPhase('speaking')
      this.speaker.resume()
      return
    }
    if (wasPaused) {
      const interrupted = this.chat.partial?.turn
      if (Number.isFinite(interrupted)) this.suppressed.add(/** @type {number} */ (interrupted))
    }
    this.speaker.stop()
    // Sentences the interrupted reply queued while the user was talking belong
    // to the answer that is being replaced, so they die with it instead of
    // being flushed back into the queue once this turn listens again.
    this.deferred = []
    this.submit(value)
  }

  /**
   * Submit the transcript, appending the text-mode fallback when needed.
   * @param {string} text
   * @returns {void}
   */
  submit(text) {
    // The turn this creates is the engine's own: the baseline adoption in
    // onChat must not mistake the user echo for pre-existing history and raise
    // the epoch above the reply it is waiting for.
    this.submitted = true
    const payload = this.fallback ? `${text}\n\n${VOICE_FALLBACK}` : text
    let failed = false
    try {
      this.submitText(payload)
    } catch (error) {
      failed = true
      void this.surface(this.t('error.asr') + '：' + this.describe(error))
    }
    this.turnStartedAt = nowMs()
    this.setLatency({ firstText: 0, firstSpeech: 0 })
    if (!failed) this.hint(this.running ? this.t('notice.queued') : '')
    this.setPhase('listening')
  }

  /**
   * Recognize one complete WAV through the selected ASR engine.
   * @param {Uint8Array} wav
   * @returns {Promise<string>}
   */
  async transcribe(wav) {
    if (this.engines.asr === 'deepseek') {
      const response = await fetch('/api/lyrics/asr?language=' + encodeURIComponent(this.settings.language), {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: /** @type {any} */ (wav),
        signal: this.abort.signal,
      })
      if (!response.ok) {
        const body = await response.json().catch(() => undefined)
        throw new Error(body?.error?.message ?? `ASR HTTP ${response.status}`)
      }
      const payload = await response.json()
      return String(payload?.text ?? '')
    }
    if (this.engines.asr === 'sensevoice') {
      const result = await this.actions.transcribeLocal(base64Of(wav), this.settings.language, this.abort.signal)
      return String(result?.text ?? '')
    }
    throw new Error('没有可用的语音识别引擎')
  }

  /**
   * Fetch synthesized audio for one sentence.
   * @param {string} text
   * @returns {Promise<Blob>}
   */
  async fetchSpeech(text) {
    const response = await fetch('/api/lyrics/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId: this.settings.deepseekVoice }),
      signal: this.abort.signal,
    })
    if (!response.ok) {
      const body = await response.json().catch(() => undefined)
      const error = /** @type {Error & { code?: string }} */ (new Error(body?.error?.message ?? `TTS HTTP ${response.status}`))
      error.code = body?.error?.code
      throw error
    }
    return await response.blob()
  }

  /**
   * Turn a thrown value into one localized sentence.
   * @param {unknown} error
   * @returns {string}
   */
  describe(error) {
    const message = /** @type {string} */ (error !== null && typeof error === 'object' && 'message' in error ? error.message : String(error))
    if (message === 'undefined') return 'unknown'
    if (/Failed to fetch|NetworkError|fetch failed|network/i.test(message)) return this.t('error.network')
    if (/HTTP 401|HTTP 403|auth|凭据|credential/i.test(message)) return this.t('error.auth')
    return message
  }

  /**
   * React to the speaker starting or finishing a run of sentences.
   * @param {boolean} active
   * @returns {void}
   */
  onSpeakerActive(active) {
    if (active) {
      if (this.holdTimer !== undefined) {
        clearTimeout(this.holdTimer)
        this.holdTimer = undefined
      }
      if (this.turnStartedAt > 0 && this.latency.firstSpeech === 0) {
        this.setLatency({ firstSpeech: Math.round(nowMs() - this.turnStartedAt) })
      }
      if (this.phase === 'listening' || this.phase === 'paused') this.setPhase('speaking')
      return
    }
    if (this.phase !== 'speaking') return
    if (this.suspended) {
      // The page is hidden: the queue finished, but capture stays off until the
      // page is visible again, so do not fall back into listening here.
      this.setPhase('paused')
      return
    }
    if (this.engines.tts === 'system') {
      // The queue drains between streamed sentences, and a drain is not the end
      // of the turn: listening now would let the last sentence's tail open a
      // capture that cancels the rest of the reply. Hold the floor until the
      // turn actually finishes; the tail gate arms when it does.
      //
      // Only `running` decides — a lingering `partial` after the last drain
      // would otherwise hold the floor with no event left to release it.
      if (this.running) {
        this.holdFloor = true
        this.watchHold()
        return
      }
      this.armTail()
      this.holdFloor = false
    }
    if (this.settings.handsFree) {
      this.setPhase('listening')
      return
    }
    void this.stopMicrophone()
    this.setPhase('idle')
  }

  /**
   * Close the post-playback start gate for the system voice.
   * @returns {void}
   */
  armTail() {
    const now = nowMs()
    this.speechStoppedAt = now
    this.tailMuteUntil = now + TAIL_MUTE_MS
    this.tailSoftUntil = now + TAIL_SOFT_MS
    this.settling = true
    this.settleQuiet = 0
    this.settleUntil = now + SETTLE_MAX_MS
  }

  /**
   * Whether the room is still carrying the reply's audio.
   *
   * The system voice has no echo canceller reference and reports its end before
   * the queued audio drains, so the microphone keeps hearing it for a while.
   * Capture stays closed until a few consecutive quiet frames prove the room is
   * silent (or the cap expires, in case the user started talking at once).
   * @param {number} rms
   * @param {number} stamp
   * @returns {boolean} True while capture must stay closed.
   */
  ringing(rms, stamp) {
    if (!this.settling) return false
    if (stamp >= this.settleUntil) {
      this.settling = false
      return false
    }
    if (rms < this.threshold() * 1.5) {
      this.settleQuiet += 1
      if (this.settleQuiet >= SETTLE_QUIET_FRAMES) {
        this.settling = false
        return false
      }
      return true
    }
    this.settleQuiet = 0
    return true
  }

  /**
   * Hand the floor back once the held turn finishes and its queue is empty.
   * @returns {void}
   */
  releaseFloor() {
    if (!this.holdFloor || this.running || this.speaker.busy) return
    this.holdFloor = false
    if (this.holdTimer !== undefined) {
      clearTimeout(this.holdTimer)
      this.holdTimer = undefined
    }
    if (this.phase === 'speaking') {
      this.armTail()
      this.setPhase('listening')
    }
  }

  /**
   * Guard the held floor against a turn state that never reports its end.
   *
   * Every hold is released by `releaseFloor`, but that needs a run-state or
   * chat update to fire. If one is missed the engine would stay in "speaking"
   * with no microphone, so a one-shot watchdog takes the floor back after the
   * longest plausible pause in a turn.
   * @returns {void}
   */
  watchHold() {
    if (this.holdTimer !== undefined) return
    this.holdTimer = setTimeout(() => {
      this.holdTimer = undefined
      if (!this.holdFloor || this.speaker.busy || this.phase !== 'speaking') return
      this.holdFloor = false
      this.armTail()
      this.setPhase('listening')
    }, FLOOR_HOLD_MAX_MS)
  }

  /**
   * React to a playback failure, falling back to the system voice.
   * @param {Error} error
   * @returns {void}
   */
  onSpeakerError(error) {
    const message = this.describe(error)
    if (message === 'TTS_BLOCKED') {
      void this.surface(this.t('notice.ttsBlocked'))
      return
    }
    if (this.settings.ttsEngine !== 'system' && this.engines.tts === 'deepseek') {
      this.engines = /** @type {EngineChoice} */ ({ ...this.engines, tts: 'system' })
      this.speaker.setEngine('system')
      void this.surface(this.t('error.tts'))
    }
  }

  /**
   * Replace the cached chat projection.
   * @param {ChatSnapshot} chat
   * @returns {void}
   */
  applyChat(chat) {
    if (chat !== undefined) this.chat = chat
    // A turn can finish without another queue drain, so release the held floor
    // here as well instead of waiting for a speaking event that never comes.
    this.releaseFloor()
  }

  /**
   * The highest turn number currently visible.
   * @returns {number}
   */
  maxTurn() {
    const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
    let max = 0
    for (const node of nodes) if (Number.isFinite(node?.turn) && node.turn > max) max = node.turn
    if (Number.isFinite(this.chat.partial?.turn) && /** @type {number} */ (this.chat.partial?.turn) > max) max = /** @type {number} */ (this.chat.partial?.turn)
    return max
  }

  /**
   * Concatenate the text blocks of one assistant node.
   * @param {readonly ChatBlock[] | undefined} [blocks]
   * @returns {string}
   */
  assistantText(blocks) {
    if (!Array.isArray(blocks)) return ''
    let out = ''
    for (const block of blocks) {
      if (block?.kind === 'text' && typeof block.text === 'string') out += block.text + '\n'
    }
    return out
  }

  /**
   * Speak newly available assistant text, honoring stream/final mode.
   * @param {ChatSnapshot} chat
   * @returns {void}
   */
  onChat(chat) {
    this.applyChat(chat)
    // Playback is deliberately not gated on the page being visible: a reply that
    // arrives while the user reads another tab must still be read out.
    if (!this.enabled) return
    // Adopt chat that arrives after the engine started as a baseline instead
    // of reading old history aloud — but only while it is genuinely history.
    // A Session that started blank has no history to adopt: every turn it
    // sees is new, and baselining the first one would swallow its own reply.
    // A turn this engine submitted is likewise new, even when the empty
    // projection at start-up made it look like late-loaded history.
    if (!this.submitted && !this.startedBlank && this.epochTurn === 0 && this.maxTurn() > 0) {
      this.epochTurn = this.maxTurn()
      // History is not a message the user just sent.
      this.userMessageTime = this.newestMessageTime()
    }
    this.noteNewMessage()
    const partial = this.chat.partial
    const nodes = Array.isArray(this.chat.nodes) ? this.chat.nodes.slice(-60) : []
    if (this.settings.speakMode !== 'final') {
      for (const node of nodes) {
        if (node?.kind !== 'assistant') continue
        if (!Number.isFinite(node.turn) || node.turn <= this.epochTurn) continue
        if (partial && node.turn === partial.turn && node.step === partial.step) continue
        this.speakDelta(`${node.turn}:${node.step}`, this.assistantText(node.blocks), true)
      }
    }
    if (this.settings.speakMode !== 'final' && partial !== undefined && partial !== null && partial.turn > this.epochTurn) {
      this.speakDelta(`${partial.turn}:${partial.step}`, this.assistantText(partial.blocks), false)
    }
    if (this.settings.speakMode === 'final' && !this.running) {
      const latest = new Map()
      for (const node of nodes) {
        if (node?.kind !== 'assistant') continue
        if (!Number.isFinite(node.turn) || node.turn <= this.epochTurn) continue
        const current = latest.get(node.turn)
        if (current === undefined || node.step > current.step) latest.set(node.turn, node)
      }
      for (const node of latest.values()) this.speakDelta(`${node.turn}:${node.step}`, this.assistantText(node.blocks), true)
    }
  }

  /**
   * Speak only the not-yet-spoken suffix of one node.
   * @param {string} key
   * @param {string} rawText
   * @param {boolean} final
   * @returns {void}
   */
  speakDelta(key, rawText, final) {
    const turn = Number(key.split(':')[0])
    if (Number.isFinite(turn) && this.suppressed.has(turn)) return
    // Only the first paragraph is spoken; everything after the first blank
    // line is detail the chat shows and the voice skips.
    const cleaned = stripForSpeech(speechPart(rawText))
    if (cleaned === '') return
    if (this.turnStartedAt > 0 && this.latency.firstText === 0) {
      this.setLatency({ firstText: Math.round(nowMs() - this.turnStartedAt) })
    }
    const record = this.spoken.get(key) ?? { spoken: 0 }
    if (cleaned.length < record.spoken) record.spoken = 0
    if (record.spoken >= MAX_SPOKEN_CHARS) {
      const turn = key.split(':')[0]
      if (!this.truncated.has(turn)) {
        this.truncated.add(turn)
        this.enqueueSpeech(this.t('notice.truncated'))
      }
      return
    }
    const delta = cleaned.slice(record.spoken)
    if (delta === '') return
    const { sentences, consumed } = takeSpeech(delta, final)
    for (const sentence of sentences) this.enqueueSpeech(sentence)
    record.spoken = Math.min(MAX_SPOKEN_CHARS, record.spoken + consumed)
    this.spoken.set(key, record)
  }

  /**
   * Queue one sentence, deferring it while the microphone owns the turn.
   * @param {string} sentence
   * @returns {void}
   */
  enqueueSpeech(sentence) {
    if (sentence === '') return
    if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting') {
      this.deferred.push(sentence)
      return
    }
    this.lastSpoken = sentence
    this.speaker.enqueue(sentence)
  }

  /**
   * Merge and publish latency numbers.
   * @param {Partial<Latency>} patch
   * @returns {void}
   */
  setLatency(patch) {
    this.latency = { ...this.latency, ...patch }
    this.store.set({ latency: this.latency })
  }

  /**
   * Mirror the Session run state for the presence badge.
   * @param {{ running?: boolean, pending?: number }} session
   * @returns {void}
   */
  onSession(session) {
    const running = Boolean(session?.running)
    const pending = Number(session?.pending ?? 0)
    const changed = running !== this.running || pending !== this.pending
    this.running = running
    this.pending = pending
    if (changed) {
      if (!running) this.releaseFloor()
      this.emit()
    }
  }

  /**
   * Delivery time of the newest human input in the projection. User and steering
   * messages carry the host clock of the event, so older history loaded later
   * never looks newer than what is already known.
   * @returns {number}
   */
  newestMessageTime() {
    const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
    let newest = 0
    for (const node of nodes) {
      if (node?.kind !== 'user' && node?.kind !== 'steering') continue
      const time = Number(node.time)
      if (Number.isFinite(time) && time > newest) newest = time
    }
    return newest
  }

  /**
   * React to a message the user just sent once its content is actually
   * delivered: the projection gains a new `user` node when a new turn starts and
   * a `steering` node when the message is injected into the running turn. The
   * receipt that can precede delivery — a pending submission waiting behind the
   * running turn — is not a send, so it interrupts nothing.
   * @returns {void}
   */
  noteNewMessage() {
    const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
    let newest = this.userMessageTime
    let steering = false
    for (const node of nodes) {
      if (node?.kind !== 'user' && node?.kind !== 'steering') continue
      const time = Number(node.time)
      if (!Number.isFinite(time) || time <= newest) continue
      newest = time
      steering = node.kind === 'steering'
    }
    if (newest <= this.userMessageTime) return
    this.userMessageTime = newest
    this.interruptForNewMessage(steering)
  }

  /**
   * Silence playback when the user's new message is delivered. The queue is
   * emptied rather than paused, so the interrupted answer never resumes.
   * @param {boolean} steering Whether the message was injected into the running
   * turn: that turn then answers the new question, so only its already-queued
   * speech is dropped. Otherwise a new turn supersedes the old one, and its
   * remaining streaming text is suppressed too, or the next delta would start it
   * talking again.
   * @returns {void}
   */
  interruptForNewMessage(steering) {
    const interrupted = this.chat.partial?.turn
    // A sentence may sit in the queue while nothing is audible (the gap between
    // two items); that queued work still counts as speech to stop.
    const reading = this.speaker.busy || this.speaker.paused || this.speaker.items.length > 0
    if (!reading && this.deferred.length === 0) return
    if (!steering && reading && Number.isFinite(interrupted)) this.suppressed.add(/** @type {number} */ (interrupted))
    this.deferred = []
    this.speaker.stop()
    if (this.phase === 'speaking') this.setPhase(this.suspended ? 'paused' : 'listening')
  }

  /**
   * Speak one settings-page preview line with the current engines.
   * @param {string} text
   * @returns {Promise<void>}
   */
  async preview(text) {
    const engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
    if (typeof speechSynthesis === 'undefined' && engines.tts === 'system') {
      this.hint(this.t('notice.ttsBlocked'))
      return
    }
    this.previewSpeaker?.stop()
    const speaker = new Speaker({
      engine: engines.tts,
      getSettings: () => this.settings,
      fetchSpeech: (value) => this.fetchSpeech(value),
      onActive: () => {},
      onError: (error) => { this.hint(this.t('error.tts') + '：' + this.describe(error)) },
    })
    this.previewSpeaker = speaker
    speaker.enqueue(text)
  }

  async selfTest() {
    await this.actions.runSelfTest()
  }

  async rearm() {
    if (!this.enabled || !this.modeArmed) return
    await this.actions.setVoiceMode(this.sessionId, true)
  }

  /**
   * Enter background mode when the page is hidden: capture stops, output does
   * not. Playback keeps running so a reply arriving while the user reads another
   * tab is still spoken, and onChat keeps queueing the sentences it streams in.
   * @returns {Promise<void>}
   */
  async suspend() {
    if (!this.enabled || this.suspended) return
    this.suspended = true
    // Drop capture state: the frames around the switch belong to a listening
    // session that is over, not to the next utterance.
    this.utterance = []
    this.ring = []
    this.vad.reset(this.threshold())
    await this.stopMicrophone()
    if (this.phase === 'speaking' || this.phase === 'transcribing' || this.phase === 'submitting') {
      this.emit()
      return
    }
    this.setPhase('paused')
  }

  async resume() {
    if (!this.enabled) return
    this.suspended = false
    try {
      if (this.mic === undefined) await this.startMicrophone()
      if (this.speaker.paused) {
        this.setPhase('speaking')
        this.speaker.resume()
      } else if (this.speaker.busy) {
        // The queue kept reading while hidden; stay in speaking so barge-in
        // resumes together with capture.
        this.setPhase('speaking')
      } else {
        this.setPhase('listening')
      }
      this.onChat(this.chat)
    } catch (error) {
      this.fail(this.microphoneError(error))
    }
  }

  stopSpeaking() {
    this.speaker.stop()
    if (this.phase === 'speaking') this.setPhase(this.suspended ? 'paused' : 'listening')
  }

  resumeSpeaking() {
    if (!this.speaker.paused) return
    if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting') return
    this.setPhase('speaking')
    this.speaker.resume()
  }

  async destroy() {
    this.destroyed = true
    this.generation += 1
    if (this.hintTimer !== undefined) {
      clearTimeout(this.hintTimer)
      this.hintTimer = undefined
    }
    try { this.unsubscribeStore?.() } catch (_unavailable) { /* noop */ }
    try { this.abort.abort() } catch (_unavailable) { /* noop */ }
    this.speaker.stop()
    if (this.previewSpeaker !== undefined) this.previewSpeaker.stop()
    await this.stopMicrophone()
    await this.releaseVoiceMode()
  }
}
