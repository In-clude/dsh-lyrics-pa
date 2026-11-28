// @ts-check
/**
 * dsh-lyrics — browser half, audio: microphone capture, energy VAD, resampling, and WAV encoding. WebAudio only.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

/** @typedef {import('./types.js').VadOptions} VadOptions */
/** @typedef {import('./types.js').MicrophoneOptions} MicrophoneOptions */

/**
 * Encode float samples as a canonical 16-bit mono PCM WAV.
 * @param {Float32Array} samples
 * @param {number} [sampleRate] Defaults to 16000.
 * @returns {Uint8Array}
 */
export function encodeWav(samples, sampleRate) {
  const rate = sampleRate || 16000
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  /** @param {number} at @param {string} value */
  const text = (at, value) => { for (let index = 0; index < value.length; index += 1) bytes[at + index] = value.charCodeAt(index) }
  text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index]))
    view.setInt16(44 + index * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true)
  }
  return bytes
}

/**
 * Concatenate captured frames into one contiguous sample buffer.
 * @param {Float32Array[]} chunks
 * @returns {Float32Array}
 */
export function concatSamples(chunks) {
  let length = 0
  for (const chunk of chunks) length += chunk.length
  const output = new Float32Array(length)
  let offset = 0
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
  return output
}

/**
 * Base64-encode bytes for the local recognition bridge.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function base64Of(bytes) {
  let binary = ''
  for (let index = 0; index < bytes.length; index += 8192) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 8192))
  }
  return btoa(binary)
}

/**
 * Root-mean-square level of one frame.
 * @param {Float32Array} samples
 * @returns {number}
 */
export function rmsOf(samples) {
  let sum = 0
  for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index]
  return Math.sqrt(sum / Math.max(1, samples.length))
}

/**
 * Median of a list of levels; zero when the list is empty.
 * @param {number[]} values
 * @returns {number}
 */
export function median(values) {
  if (values.length === 0) return 0
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)]
}
/** Energy VAD over fixed frames; `push` returns `start`, `end`, or null. */
export class VadState {
  /**
   * @param {VadOptions} [options]
   */
  constructor(options) {
    this.silenceMs = options?.silenceMs ?? 700
    this.maxSpeechMs = options?.maxSpeechMs ?? 30000
    // Initialized here so every field has a type before `reset` owns the values.
    this.threshold = 0
    this.speechFrames = 0
    this.silenceElapsed = 0
    this.active = false
    this.startedAt = 0
    this.reset(options?.threshold ?? 0.012)
  }

  /** @param {number} threshold */
  reset(threshold) {
    this.threshold = threshold
    this.speechFrames = 0
    this.silenceElapsed = 0
    this.active = false
    this.startedAt = 0
  }

  /** @param {number} threshold */
  setThreshold(threshold) { this.threshold = threshold }

  /**
   * Feed one frame and report a speech boundary.
   * @param {number} rms
   * @param {number} now
   * @param {number} frameMs
   * @returns {'start' | 'end' | null}
   */
  push(rms, now, frameMs) {
    const loud = rms > this.threshold
    if (!this.active) {
      if (loud) {
        this.speechFrames += 1
        if (this.speechFrames >= 2) {
          this.active = true
          this.startedAt = now
          this.silenceElapsed = 0
          return 'start'
        }
      } else {
        this.speechFrames = 0
      }
      return null
    }
    if (loud) this.silenceElapsed = 0
    else this.silenceElapsed += frameMs
    if (this.silenceElapsed >= this.silenceMs) return 'end'
    if (now - this.startedAt >= this.maxSpeechMs) return 'end'
    return null
  }
}
// ------------------------------------------------------------------
// Microphone capture
// ------------------------------------------------------------------

export class Microphone {
  /**
   * @param {MicrophoneOptions} options
   */
  constructor(options) {
    this.onFrame = options.onFrame
    this.onLost = options.onLost
    this.stream = /** @type {MediaStream | undefined} */ (undefined)
    this.context = /** @type {AudioContext | undefined} */ (undefined)
    this.processor = /** @type {ScriptProcessorNode | undefined} */ (undefined)
    this.sink = /** @type {GainNode | undefined} */ (undefined)
    this.sampleRate = 16000
  }

  async start() {
    if (this.stream !== undefined) return
    if (typeof navigator === 'undefined' || navigator.mediaDevices?.getUserMedia === undefined) {
      throw Object.assign(new Error('MIC_UNAVAILABLE'), { kind: 'unavailable' })
    }
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
        video: false,
      })
    } catch (error) {
      if (typeof DOMException !== 'undefined' && error instanceof DOMException) {
        if (error.name === 'NotAllowedError' || error.name === 'SecurityError') throw Object.assign(new Error('MIC_PERMISSION'), { kind: 'permission' })
        if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') throw Object.assign(new Error('MIC_MISSING'), { kind: 'missing' })
      }
      throw Object.assign(new Error('MIC_UNAVAILABLE'), { kind: 'unavailable', cause: error })
    }
    this.stream = stream
    try {
      this.context = new AudioContext({ sampleRate: 16000 })
    } catch (_unsupportedRate) {
      this.context = new AudioContext()
    }
    this.sampleRate = this.context.sampleRate || 16000
    const source = this.context.createMediaStreamSource(stream)
    this.processor = this.context.createScriptProcessor(1024, 1, 1)
    this.sink = this.context.createGain()
    this.sink.gain.value = 0
    this.processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0)
      this.onFrame(new Float32Array(input), this.sampleRate)
    }
    source.connect(this.processor)
    this.processor.connect(this.sink)
    this.sink.connect(this.context.destination)
    for (const track of stream.getTracks()) {
      track.addEventListener('ended', () => { this.onLost?.() }, { once: true })
    }
  }

  async stop() {
    const context = this.context
    this.context = undefined
    this.processor = undefined
    this.sink = undefined
    if (this.stream !== undefined) {
      for (const track of this.stream.getTracks()) track.stop()
      this.stream = undefined
    }
    if (context !== undefined && context.state !== 'closed') {
      try { await context.close() } catch (_unavailable) { /* already closed */ }
    }
  }
}

/**
 * Resample captured WebAudio frames to 16 kHz through an offline context.
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {Promise<Float32Array>}
 */
export async function resampleTo16k(samples, sampleRate) {
  if (sampleRate === 16000) return samples
  const length = Math.max(1, Math.floor(samples.length * 16000 / sampleRate))
  const offline = new OfflineAudioContext(1, length, 16000)
  const buffer = offline.createBuffer(1, samples.length, sampleRate)
  buffer.copyToChannel(/** @type {Float32Array<ArrayBuffer>} */ (samples), 0)
  const source = offline.createBufferSource()
  source.buffer = buffer
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  return rendered.getChannelData(0)
}
