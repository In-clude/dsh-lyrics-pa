// @ts-check
/**
 * dsh-lyrics — browser half, orb: the animated sapphire-and-gold identity mark.
 *
 * A dependency-free 2D-canvas renderer with four canonical faces — idle,
 * listening, thinking, and speaking — driven by the voice engine's phase and
 * microphone level. The frame loop pauses while the page is hidden; under
 * `prefers-reduced-motion` it draws one still frame per state instead of
 * animating.
 *
 * The design follows `references/artwork.md`: a cabochon-cut sapphire inside a
 * warm gold bezel with six prongs, reimagined as a small living companion.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact
 * is the generated root client.js. Imports must be relative `./x.js` files or
 * `react`.
 */

/** @typedef {import('./types.js').OrbState} OrbState */
/** @typedef {import('./types.js').OrbMood} OrbMood */
/** @typedef {import('./types.js').OrbOptions} OrbOptions */

const TAU = Math.PI * 2

/** The four faces the orb can wear; `orbStateOf` maps every engine phase onto one. */
export const ORB_STATES = ['idle', 'listening', 'thinking', 'speaking']

/**
 * Map the engine's phase (plus whether a turn is running) onto an orb face.
 * Precedence: speaking beats background work, background work beats plain
 * listening, and every "connecting" phase reads as thinking.
 * @param {import('./types.js').Phase} phase
 * @param {boolean} [running]
 * @returns {OrbState}
 */
export function orbStateOf(phase, running) {
  if (phase === 'speaking') return 'speaking'
  if (running === true) return 'thinking'
  if (phase === 'listening' || phase === 'speech') return 'listening'
  if (phase === 'requesting' || phase === 'arming' || phase === 'transcribing' || phase === 'submitting') return 'thinking'
  return 'idle'
}

/**
 * @param {number} value
 * @returns {number}
 */
function clamp01(value) {
  return value < 0 ? 0 : (value > 1 ? 1 : value)
}

/**
 * @param {number} from
 * @param {number} to
 * @param {number} k
 * @returns {number}
 */
function mix(from, to, k) {
  return from + (to - from) * k
}

/**
 * @param {number[]} from
 * @param {number[]} to
 * @param {number} k
 * @returns {number[]}
 */
function mixColor(from, to, k) {
  return [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)]
}

/**
 * @param {number[]} color
 * @param {number} alpha
 * @returns {string}
 */
function rgba(color, alpha) {
  return `rgba(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])}, ${clamp01(alpha)})`
}

/**
 * A slow, speech-like envelope: syllable tremor inside a phrase rhythm.
 * @param {number} time seconds
 * @returns {number} 0..1
 */
function speechEnvelope(time) {
  const syllable = 0.55 + 0.45 * Math.sin(time * 8.4 + 0.7) * Math.sin(time * 3.1 + 0.2)
  const phrase = 0.55 + 0.45 * Math.sin(time * 0.85 + 1.1)
  return clamp01(0.22 + 0.78 * syllable * phrase)
}

/**
 * Bengali-ish synthetic level for the settings preview, where no microphone
 * feeds the orb.
 * @param {OrbState} state
 * @param {number} time
 * @returns {number} 0..1
 */
function demoLevel(state, time) {
  if (state === 'listening') {
    const talk = Math.max(0, Math.sin(time * 1.05 + 0.4)) ** 1.7
    return 0.10 + 0.55 * talk * (0.6 + 0.4 * Math.sin(time * 7.7) ** 2)
  }
  if (state === 'thinking') return 0.10 + 0.14 * (0.5 + 0.5 * Math.sin(time * 1.6))
  if (state === 'speaking') return 0.30 + 0.62 * speechEnvelope(time)
  return 0.05 + 0.02 * Math.sin(time * 1.1)
}

/**
 * A deterministic PRNG so the grain never crawls between frames.
 * @param {number} seed
 * @returns {() => number}
 */
function seededRandom(seed) {
  let value = seed >>> 0
  return function random() {
    value = (value + 0x6D2B79F5) >>> 0
    let next = value
    next = Math.imul(next ^ (next >>> 15), next | 1)
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Tileable smooth value noise, generated once and reused as the gem's internal
 * grain. Three octaves are enough at this size; per-pixel randomness looks like
 * video noise rather than stone.
 * @param {number} size
 * @param {number} seed
 * @returns {HTMLCanvasElement | undefined}
 */
function makeGrain(size, seed) {
  if (typeof document === 'undefined') return undefined
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context === null) return undefined
  const image = context.createImageData(size, size)
  const random = seededRandom(seed)
  const octaves = [4, 9, 19]
  /** @type {number[][][]} */
  const grids = octaves.map((cells) => {
    /** @type {number[][]} */
    const grid = []
    for (let y = 0; y <= cells; y += 1) {
      const row = []
      for (let x = 0; x <= cells; x += 1) row.push(random())
      grid.push(row)
    }
    return grid
  })
  /** @param {number} value @returns {number} */
  const smooth = (value) => value * value * (3 - 2 * value)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let value = 0
      let weight = 0
      for (let octave = 0; octave < octaves.length; octave += 1) {
        const cells = octaves[octave]
        const grid = grids[octave]
        const fx = x / size * cells
        const fy = y / size * cells
        const x0 = Math.floor(fx)
        const y0 = Math.floor(fy)
        const tx = smooth(fx - x0)
        const ty = smooth(fy - y0)
        const top = mix(grid[y0][x0], grid[y0][x0 + 1], tx)
        const bottom = mix(grid[y0 + 1][x0], grid[y0 + 1][x0 + 1], tx)
        const amount = 1 / (octave + 1)
        value += mix(top, bottom, ty) * amount
        weight += amount
      }
      const level = Math.round(clamp01(value / weight) * 255)
      const at = (y * size + x) * 4
      image.data[at] = level
      image.data[at + 1] = level
      image.data[at + 2] = level
      image.data[at + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

/**
 * One animated orb face bound to a canvas. The owner sizes the canvas once and
 * then feeds it state, mood, and level; the renderer owns the frame loop.
 */
export class OrbRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {OrbOptions} [options]
   */
  constructor(canvas, options) {
    const context = canvas.getContext('2d')
    if (context === null) throw new Error('dsh-lyrics: 2D canvas is unavailable')
    this.canvas = canvas
    this.context = context
    this.size = Math.max(16, Number(options?.size) > 0 ? Number(options?.size) : 32)
    this.dpr = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1))
    this.state = /** @type {OrbState} */ (options?.state ?? 'idle')
    this.mood = /** @type {OrbMood} */ (options?.mood ?? 'live')
    this.demo = options?.demo === true
    this.targetLevel = clamp01(Number(options?.level ?? 0))
    this.level = this.targetLevel
    this.energy = 0
    this.time = 0
    this.weights = /** @type {Record<OrbState, number>} */ ({ idle: 1, listening: 0, thinking: 0, speaking: 0 })
    this.weights[this.state] = 1
    this.ripples = /** @type {{ age: number }[]} */ ([])
    this.rippleClock = 0
    this.grain = this.size >= 44 ? makeGrain(128, 0x5EED1A) : undefined
    this.reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
    this.running = false
    this.frame = 0
    this.last = 0
    this.started = false
    this.onVisibility = () => {
      if (typeof document === 'undefined') return
      if (document.hidden) this.pause()
      else this.resume()
    }
    this.onMotion = () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced === this.reduced) return
      this.reduced = reduced
      this.pause()
      this.launch()
    }
    this.resize(this.size)
    this.draw(0)
  }

  /**
   * Resize the backing store while keeping the CSS box untouched.
   * @param {number} size
   */
  resize(size) {
    this.size = Math.max(16, Number(size) > 0 ? Number(size) : this.size)
    this.dpr = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1))
    this.canvas.width = Math.round(this.size * this.dpr)
    this.canvas.height = Math.round(this.size * this.dpr)
    if (this.reduced) {
      this.settle()
      this.draw(0)
    }
  }

  /** @param {OrbState} state */
  setState(state) {
    if (this.state === state) return
    this.state = state
    if (this.reduced) {
      this.settle()
      this.draw(0)
    }
  }

  /** @param {OrbMood} mood */
  setMood(mood) {
    if (this.mood === mood) return
    this.mood = mood
    if (this.reduced) this.draw(0)
  }

  /** @param {number} level */
  setLevel(level) {
    this.targetLevel = clamp01(Number(level) || 0)
    if (this.reduced) this.draw(0)
  }

  start() {
    if (this.running) return
    if (!this.started) {
      this.started = true
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility)
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', this.onMotion)
      }
    }
    this.launch()
  }

  /** Begin the frame loop unless reduced motion asks for a still frame. */
  launch() {
    if (this.reduced) {
      this.settle()
      this.draw(0)
      return
    }
    if (typeof document !== 'undefined' && document.hidden) return
    this.running = true
    this.last = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const step = (/** @type {number} */ now) => {
      if (!this.running) return
      const delta = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
      this.last = now
      this.advance(delta)
      this.draw(delta)
      this.frame = requestAnimationFrame(step)
    }
    this.frame = requestAnimationFrame(step)
  }

  stop() {
    this.pause()
    this.started = false
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility)
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      window.matchMedia('(prefers-reduced-motion: reduce)').removeEventListener?.('change', this.onMotion)
    }
  }

  pause() {
    if (!this.running) return
    this.running = false
    if (this.frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  resume() {
    if (this.running) return
    if (typeof document !== 'undefined' && document.hidden) return
    this.launch()
  }

  /** Force the state weights to their targets; used for still frames. */
  settle() {
    for (const key of /** @type {OrbState[]} */ (ORB_STATES)) this.weights[key] = key === this.state ? 1 : 0
    this.level = this.targetLevel
    this.energy = this.demo
      ? demoLevel(this.state, 0)
      : (this.state === 'listening' ? this.targetLevel : (this.state === 'speaking' ? 0.6 : 0.1))
  }

  /** @param {number} delta seconds */
  advance(delta) {
    this.time += delta
    for (const key of /** @type {OrbState[]} */ (ORB_STATES)) {
      const target = key === this.state ? 1 : 0
      this.weights[key] = mix(this.weights[key], target, Math.min(1, delta * 5))
    }
    this.level = mix(this.level, this.targetLevel, Math.min(1, delta * 12))
    let energy
    if (this.state === 'speaking') energy = 0.34 + 0.6 * speechEnvelope(this.time)
    else if (this.state === 'thinking') energy = 0.12 + 0.10 * (0.5 + 0.5 * Math.sin(this.time * 1.7))
    else if (this.demo) energy = demoLevel(this.state, this.time)
    else if (this.state === 'listening') energy = clamp01(0.05 + this.level * 1.45)
    else energy = 0.05 + 0.02 * Math.sin(this.time * 1.1)
    this.energy = mix(this.energy, energy, Math.min(1, delta * 9))

    if (this.weights.listening > 0.04) {
      this.rippleClock += delta
      const gap = 1.2 - this.energy * 0.45
      if (this.rippleClock >= gap) {
        this.rippleClock = 0
        this.ripples.push({ age: 0 })
      }
      for (const ripple of this.ripples) ripple.age += delta
      this.ripples = this.ripples.filter(ripple => ripple.age < 1.5).slice(-6)
    } else {
      this.ripples = []
      this.rippleClock = 0
    }
  }

  /** The weighted accent color of the current face blend. */
  accent() {
    let color = [62, 130, 255]
    color = mixColor(color, [82, 168, 255], this.weights.listening)
    color = mixColor(color, [110, 140, 255], this.weights.thinking)
    color = mixColor(color, [96, 206, 255], this.weights.speaking)
    if (this.mood === 'dormant') color = mixColor(color, [150, 160, 176], 0.45)
    return color
  }

  /**
   * One frame.
   * @param {number} delta seconds since the last frame
   */
  draw(delta) {
    const context = this.context
    const size = this.size
    const center = size / 2
    const accent = this.accent()
    const dormant = this.mood === 'dormant' ? 0.62 : 1
    const breathe = 0.5 + 0.5 * Math.sin(this.time * 1.15)
    const gemR = size * 0.300
    const ringIn = gemR * 1.030
    const ringOut = gemR * 1.190
    const band = ringOut - ringIn
    const detail = size >= 64 ? 2 : (size >= 36 ? 1 : 0)
    const pulse = 1 + 0.014 * breathe * this.weights.idle - 0.018 * this.energy * this.weights.speaking

    context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    context.clearRect(0, 0, size, size)

    this.drawBackdrop(context, center, size, accent, gemR, ringOut, dormant)

    context.save()
    context.translate(center, center)
    context.scale(pulse, pulse)
    this.drawBezel(context, ringIn, ringOut, band, detail, accent)
    this.drawGem(context, gemR, accent, detail, dormant)
    this.drawLip(context, ringIn, band)
    this.drawEffects(context, size, gemR, ringIn, ringOut, band, accent)
    context.restore()
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} center
   * @param {number} size
   * @param {number[]} accent
   * @param {number} gemR
   * @param {number} ringOut
   * @param {number} dormant
   */
  drawBackdrop(context, center, size, accent, gemR, ringOut, dormant) {
    context.save()
    context.translate(center, center)
    // A soft contact shadow keeps the gem readable on a light page.
    const shadow = context.createRadialGradient(0, 0, ringOut * 0.55, 0, 0, ringOut * 1.65)
    shadow.addColorStop(0, 'rgba(8, 16, 36, 0.16)')
    shadow.addColorStop(0.65, 'rgba(8, 16, 36, 0.05)')
    shadow.addColorStop(1, 'rgba(8, 16, 36, 0)')
    context.fillStyle = shadow
    context.beginPath()
    context.arc(0, 0, ringOut * 1.65, 0, TAU)
    context.fill()

    // The aura: wide, soft, and slightly stronger while the orb has energy.
    const glowColor = this.mood === 'alert' ? [255, 104, 96] : accent
    const glow = context.createRadialGradient(0, 0, gemR * 0.35, 0, 0, size * 0.5)
    glow.addColorStop(0, rgba(glowColor, (0.30 + 0.22 * this.energy) * dormant))
    glow.addColorStop(0.45, rgba(glowColor, (0.12 + 0.10 * this.energy) * dormant))
    glow.addColorStop(1, rgba(glowColor, 0))
    context.fillStyle = glow
    context.beginPath()
    context.arc(0, 0, size * 0.5, 0, TAU)
    context.fill()
    context.restore()
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} ringIn
   * @param {number} ringOut
   * @param {number} band
   * @param {number} detail
   * @param {number[]} accent
   */
  drawBezel(context, ringIn, ringOut, band, detail, accent) {
    context.save()
    context.beginPath()
    context.arc(0, 0, ringOut, 0, TAU, false)
    context.arc(0, 0, ringIn, 0, TAU, true)
    const conic = typeof context.createConicGradient === 'function'
    const gold = conic
      ? context.createConicGradient(0, 0, 0)
      : context.createLinearGradient(-ringOut, -ringOut, ringOut, ringOut)
    gold.addColorStop(0.00, '#fae9c1')
    gold.addColorStop(0.18, '#d8ab6a')
    gold.addColorStop(0.42, '#8d6029')
    gold.addColorStop(0.62, '#4c3312')
    gold.addColorStop(0.82, '#7a5222')
    gold.addColorStop(1.00, '#c19253')
    context.fillStyle = gold
    context.fill('evenodd')

    // A slow conic sheen over the fixed lighting keeps the metal alive.
    if (conic) {
      const sheen = context.createConicGradient(this.time * 0.42, 0, 0)
      sheen.addColorStop(0.00, 'rgba(255, 246, 219, 0)')
      sheen.addColorStop(0.14, 'rgba(255, 246, 219, 0.30)')
      sheen.addColorStop(0.28, 'rgba(255, 246, 219, 0)')
      sheen.addColorStop(0.50, 'rgba(0, 0, 0, 0)')
      sheen.addColorStop(0.64, 'rgba(255, 246, 219, 0.10)')
      sheen.addColorStop(0.78, 'rgba(255, 246, 219, 0)')
      sheen.addColorStop(1.00, 'rgba(255, 246, 219, 0)')
      context.fillStyle = sheen
      context.fill('evenodd')
    }

    // Bevel: the band catches light on its inner wall and falls into shadow at
    // the outer edge, instead of reading as one flat ring.
    const bevel = context.createRadialGradient(0, 0, ringIn, 0, 0, ringOut)
    bevel.addColorStop(0, 'rgba(255, 246, 219, 0.38)')
    bevel.addColorStop(0.38, 'rgba(255, 246, 219, 0.04)')
    bevel.addColorStop(0.72, 'rgba(0, 0, 0, 0.20)')
    bevel.addColorStop(1, 'rgba(0, 0, 0, 0.46)')
    context.fillStyle = bevel
    context.fill('evenodd')

    // A cool reflected light on the ring's inner wall, as if the gem lights it.
    context.beginPath()
    context.arc(0, 0, ringIn + band * 0.22, 0, TAU)
    context.strokeStyle = rgba(accent, 0.22)
    context.lineWidth = Math.max(0.7, band * 0.18)
    context.stroke()

    // Dark seam and bright outer wall.
    context.beginPath()
    context.arc(0, 0, ringIn + band * 0.06, 0, TAU)
    context.strokeStyle = 'rgba(28, 16, 6, 0.55)'
    context.lineWidth = Math.max(0.6, band * 0.12)
    context.stroke()
    context.beginPath()
    context.arc(0, 0, ringOut - band * 0.08, 0, TAU)
    context.strokeStyle = 'rgba(255, 240, 205, 0.42)'
    context.lineWidth = Math.max(0.5, band * 0.10)
    context.stroke()

    if (detail >= 1) {
      for (let index = 0; index < 4; index += 1) {
        const angle = index * TAU / 4 + Math.PI / 4
        const radius = ringOut - band * 0.06
        const x = Math.cos(angle) * radius
        const y = Math.sin(angle) * radius
        const prong = band * (index % 2 === 0 ? 0.84 : 0.72)
        const bead = context.createRadialGradient(x - prong * 0.35, y - prong * 0.35, prong * 0.08, x, y, prong)
        bead.addColorStop(0, '#fbe7bd')
        bead.addColorStop(0.42, '#d1a15f')
        bead.addColorStop(0.82, '#7a4f22')
        bead.addColorStop(1, 'rgba(50, 31, 12, 0.9)')
        context.fillStyle = bead
        context.beginPath()
        context.arc(x, y, prong, 0, TAU)
        context.fill()
      }
    }
    context.restore()
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} gemR
   * @param {number[]} accent
   * @param {number} detail
   * @param {number} dormant
   */
  drawGem(context, gemR, accent, detail, dormant) {
    context.save()
    context.beginPath()
    context.arc(0, 0, gemR * 1.02, 0, TAU)
    context.clip()

    const ice = this.mood === 'alert' ? [255, 224, 218] : [198, 236, 255]
    const deep = [6, 23, 60]
    const base = context.createRadialGradient(-gemR * 0.34, -gemR * 0.38, gemR * 0.04, 0, 0, gemR * 1.08)
    base.addColorStop(0, rgba(ice, 0.92 * dormant))
    base.addColorStop(0.18, rgba(mixColor(ice, accent, 0.70), 0.96 * dormant))
    base.addColorStop(0.46, rgba(accent, 0.98 * dormant))
    base.addColorStop(0.74, rgba(mixColor(accent, deep, 0.62), 0.98 * dormant))
    base.addColorStop(1, rgba(deep, dormant))
    context.fillStyle = base
    context.beginPath()
    context.arc(0, 0, gemR * 1.02, 0, TAU)
    context.fill()

    // A saturated core glow, so the center reads as deep blue glass rather
    // than a pale balloon.
    const core = context.createRadialGradient(gemR * 0.06, gemR * 0.08, 0, gemR * 0.06, gemR * 0.08, gemR * 0.62)
    core.addColorStop(0, rgba(mixColor(accent, [30, 110, 220], 0.55), 0.34 * dormant))
    core.addColorStop(1, rgba(accent, 0))
    context.fillStyle = core
    context.beginPath()
    context.arc(gemR * 0.06, gemR * 0.08, gemR * 0.62, 0, TAU)
    context.fill()

    // The plasma: three additive blobs drifting inside the stone.
    context.globalCompositeOperation = 'lighter'
    for (let index = 0; index < 3; index += 1) {
      const phase = this.time * (0.34 + index * 0.10) + index * 2.3
      const x = Math.cos(phase * 1.3) * gemR * 0.40
      const y = Math.sin(phase) * gemR * 0.38
      const radius = gemR * (0.52 + 0.14 * Math.sin(this.time * 0.8 + index))
      const blob = context.createRadialGradient(x, y, 0, x, y, radius)
      blob.addColorStop(0, rgba(mixColor(accent, ice, 0.45), (0.16 + 0.16 * this.energy) * dormant))
      blob.addColorStop(1, rgba(accent, 0))
      context.fillStyle = blob
      context.beginPath()
      context.arc(x, y, radius, 0, TAU)
      context.fill()
    }
    context.globalCompositeOperation = 'source-over'

    if (detail >= 2 && this.grain !== undefined) {
      context.globalCompositeOperation = 'overlay'
      context.globalAlpha = 0.21 * dormant
      context.save()
      context.rotate(this.time * 0.03)
      context.drawImage(this.grain, -gemR * 1.7, -gemR * 1.7, gemR * 3.4, gemR * 3.4)
      context.restore()
      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
    }

    // Darken the rim and add a cool inner caustic, so the stone stays round.
    const rim = context.createRadialGradient(0, 0, gemR * 0.64, 0, 0, gemR * 1.03)
    rim.addColorStop(0, 'rgba(2, 8, 24, 0)')
    rim.addColorStop(0.78, 'rgba(2, 8, 24, 0.16)')
    rim.addColorStop(1, 'rgba(2, 8, 24, 0.52)')
    context.fillStyle = rim
    context.beginPath()
    context.arc(0, 0, gemR * 1.03, 0, TAU)
    context.fill()

    const caustic = context.createRadialGradient(gemR * 0.18, gemR * 0.34, 0, gemR * 0.18, gemR * 0.34, gemR * 0.62)
    caustic.addColorStop(0, rgba(mixColor(accent, ice, 0.35), 0.16 * dormant))
    caustic.addColorStop(1, rgba(accent, 0))
    context.fillStyle = caustic
    context.beginPath()
    context.arc(gemR * 0.18, gemR * 0.34, gemR * 0.62, 0, TAU)
    context.fill()

    // Soft internal currents: three stretched glows that drift around the
    // stone, closer to Siri's clouds than to a drawn outline.
    if (detail >= 1) {
      context.save()
      context.globalCompositeOperation = 'lighter'
      for (let wisp = 0; wisp < 3; wisp += 1) {
        const angle = this.time * (0.18 + wisp * 0.07) + wisp * 2.4
        context.save()
        context.rotate(angle)
        context.scale(1, 0.38 + wisp * 0.08)
        const x = gemR * (0.30 + wisp * 0.10)
        const radius = gemR * (0.42 + 0.08 * Math.sin(this.time * 0.6 + wisp))
        const wispGlow = context.createRadialGradient(x, 0, 0, x, 0, radius)
        wispGlow.addColorStop(0, rgba(mixColor(accent, [210, 244, 255], 0.55), (0.10 + 0.10 * this.energy) * dormant))
        wispGlow.addColorStop(0.55, rgba(accent, (0.04 + 0.05 * this.energy) * dormant))
        wispGlow.addColorStop(1, rgba(accent, 0))
        context.fillStyle = wispGlow
        context.beginPath()
        context.arc(x, 0, radius, 0, TAU)
        context.fill()
        context.restore()
      }
      context.restore()
    }

    // Specular highlights: one long glass streak, one hot point of light, and
    // a cool rim crescent that suggests the stone's polished edge.
    context.save()
    context.translate(-gemR * 0.28, -gemR * 0.34)
    context.rotate(-0.9)
    const streak = context.createLinearGradient(-gemR * 0.34, 0, gemR * 0.34, 0)
    streak.addColorStop(0, 'rgba(255, 255, 255, 0)')
    streak.addColorStop(0.42, `rgba(255, 255, 255, ${0.22 * dormant})`)
    streak.addColorStop(0.58, `rgba(255, 255, 255, ${0.34 * dormant})`)
    streak.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.fillStyle = streak
    context.beginPath()
    context.ellipse(0, 0, gemR * 0.30, gemR * 0.075, 0, 0, TAU)
    context.fill()
    context.restore()

    const hot = context.createRadialGradient(-gemR * 0.30, -gemR * 0.37, 0, -gemR * 0.30, -gemR * 0.37, gemR * 0.105)
    hot.addColorStop(0, `rgba(255, 255, 255, ${0.82 * dormant})`)
    hot.addColorStop(0.35, `rgba(240, 251, 255, ${0.42 * dormant})`)
    hot.addColorStop(1, 'rgba(240, 251, 255, 0)')
    context.fillStyle = hot
    context.beginPath()
    context.arc(-gemR * 0.30, -gemR * 0.37, gemR * 0.105, 0, TAU)
    context.fill()

    context.save()
    context.beginPath()
    context.arc(0, 0, gemR * 0.88, -0.85 * Math.PI, -0.15 * Math.PI)
    context.strokeStyle = `rgba(226, 247, 255, ${0.14 * dormant})`
    context.lineWidth = gemR * 0.055
    context.stroke()
    context.restore()

    const bead = context.createRadialGradient(gemR * 0.34, gemR * 0.28, 0, gemR * 0.34, gemR * 0.28, gemR * 0.09)
    bead.addColorStop(0, `rgba(235, 250, 255, ${0.35 * dormant})`)
    bead.addColorStop(1, 'rgba(235, 250, 255, 0)')
    context.fillStyle = bead
    context.beginPath()
    context.arc(gemR * 0.34, gemR * 0.28, gemR * 0.09, 0, TAU)
    context.fill()

    // Warm light bounced from the bezel onto the stone's lower rim.
    context.save()
    context.beginPath()
    context.arc(0, 0, gemR * 0.86, 0.15 * Math.PI, 0.85 * Math.PI)
    context.strokeStyle = `rgba(255, 214, 150, ${0.16 * dormant})`
    context.lineWidth = gemR * 0.10
    context.stroke()
    context.restore()

    // A faint sheen sweeps across the stone now and then.
    const sweep = (Math.sin(this.time * 0.45) + 1) / 2
    const sheen = context.createLinearGradient(-gemR, -gemR * 0.2, gemR, gemR * 0.5)
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)')
    sheen.addColorStop(0.45, `rgba(255, 255, 255, ${0.05 * dormant})`)
    sheen.addColorStop(0.55, `rgba(255, 255, 255, ${0.09 * dormant})`)
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.globalCompositeOperation = 'lighter'
    context.globalAlpha = 0.5 + 0.5 * sweep
    context.fillStyle = sheen
    context.beginPath()
    context.arc(0, 0, gemR, 0, TAU)
    context.fill()
    context.globalAlpha = 1
    context.globalCompositeOperation = 'source-over'
    context.restore()
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} ringIn
   * @param {number} band
   */
  drawLip(context, ringIn, band) {
    context.save()
    const lip = context.createLinearGradient(0, -ringIn, 0, ringIn)
    lip.addColorStop(0, 'rgba(255, 232, 184, 0.55)')
    lip.addColorStop(0.5, 'rgba(255, 232, 184, 0.18)')
    lip.addColorStop(1, 'rgba(255, 232, 184, 0.5)')
    context.strokeStyle = lip
    context.lineWidth = Math.max(0.6, band * 0.16)
    context.beginPath()
    context.arc(0, 0, ringIn - band * 0.04, 0, TAU)
    context.stroke()
    context.restore()
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} size
   * @param {number} gemR
   * @param {number} ringIn
   * @param {number} ringOut
   * @param {number} band
   * @param {number[]} accent
   */
  drawEffects(context, size, gemR, ringIn, ringOut, band, accent) {
    const speaking = this.weights.speaking
    if (speaking > 0.02) {
      const env = 0.25 + 0.75 * speechEnvelope(this.time)
      context.save()
      context.globalCompositeOperation = 'lighter'
      // A crown of radial ticks: each bar is one voice harmonic, so the face
      // reads as "this thing is talking" without a tangled outline.
      const bars = 44
      const inner = ringOut + size * 0.016
      for (let index = 0; index < bars; index += 1) {
        const angle = index / bars * TAU + this.time * 0.18
        const harmonic = 0.35 + 0.65 * Math.abs(Math.sin(angle * 3 + this.time * 3.4) * 0.6 + Math.sin(angle * 7 - this.time * 5.2) * 0.4)
        const flicker = 0.72 + 0.28 * Math.sin(this.time * 14 + index * 1.7)
        const length = size * 0.075 * (0.40 + env * 0.95) * harmonic * flicker
        const outer = inner + length
        context.beginPath()
        context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
        context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
        context.strokeStyle = rgba([178, 240, 255], (0.18 + 0.52 * env) * speaking * (0.35 + 0.65 * harmonic))
        context.lineWidth = Math.max(0.8, size * 0.007)
        context.stroke()
      }
      context.beginPath()
      context.arc(0, 0, inner + size * 0.024 + this.energy * size * 0.012, 0, TAU)
      context.strokeStyle = rgba([178, 240, 255], 0.16 * speaking * env)
      context.lineWidth = 1.2
      context.stroke()
      context.restore()
    }

    const listening = this.weights.listening
    if (listening > 0.02) {
      context.save()
      context.globalCompositeOperation = 'lighter'
      for (const ripple of this.ripples) {
        const progress = ripple.age / 1.5
        if (progress >= 1) continue
        const radius = ringOut * 1.02 + (size * 0.5 - ringOut * 1.02) * progress
        const alpha = (1 - progress) * (1 - progress) * (0.30 + 0.38 * this.energy) * listening
        context.beginPath()
        context.arc(0, 0, radius, 0, TAU)
        context.strokeStyle = rgba(accent, alpha)
        context.lineWidth = 1.4
        context.stroke()
      }
      // A tight halo just outside the bezel swells with the voice.
      context.beginPath()
      context.arc(0, 0, ringOut + size * 0.018 + this.energy * size * 0.012, 0, TAU)
      context.strokeStyle = rgba(accent, (0.14 + 0.34 * this.energy) * listening)
      context.lineWidth = 1.6
      context.stroke()
      // Three short arcs turn around the bezel like a listening dish.
      const arcR = ringOut + size * 0.032
      for (let index = 0; index < 3; index += 1) {
        const start = this.time * 0.7 + index * TAU / 3
        context.beginPath()
        context.arc(0, 0, arcR, start, start + 0.32)
        context.strokeStyle = rgba(accent, (0.18 + 0.30 * this.energy) * listening)
        context.lineWidth = 1.2
        context.stroke()
      }
      context.restore()
    }

    const thinking = this.weights.thinking
    if (thinking > 0.02) {
      context.save()
      context.globalCompositeOperation = 'lighter'
      for (let index = 0; index < 3; index += 1) {
        const angle = this.time * (1.0 + index * 0.22) + index * TAU / 3
        const radius = ringOut + size * 0.052 + Math.sin(this.time * 1.4 + index) * size * 0.007
        const x = Math.cos(angle) * radius
        const y = Math.sin(angle) * radius
        const dot = Math.max(0.9, size * 0.013)
        const trail = context.createRadialGradient(x, y, 0, x, y, dot * 3.4)
        trail.addColorStop(0, rgba(mixColor(accent, [255, 255, 255], 0.4), 0.55 * thinking))
        trail.addColorStop(0.4, rgba(accent, 0.22 * thinking))
        trail.addColorStop(1, rgba(accent, 0))
        context.fillStyle = trail
        context.beginPath()
        context.arc(x, y, dot * 3.4, 0, TAU)
        context.fill()
        context.fillStyle = rgba([245, 250, 255], 0.85 * thinking)
        context.beginPath()
        context.arc(x, y, dot * 0.55, 0, TAU)
        context.fill()
      }
      // A dashed guide orbit marks the three thinking sparks.
      context.beginPath()
      context.arc(0, 0, ringOut + size * 0.052, 0, TAU)
      context.strokeStyle = rgba(accent, 0.14 * thinking)
      context.lineWidth = 0.8
      context.setLineDash([size * 0.012, size * 0.05])
      context.stroke()
      context.setLineDash([])
      context.restore()
    }

    if (this.mood === 'alert') {
      context.save()
      context.beginPath()
      context.arc(0, 0, ringOut + band * 0.8, 0, TAU)
      context.strokeStyle = rgba([255, 110, 100], 0.22 + 0.14 * Math.sin(this.time * 2.4))
      context.lineWidth = 1
      context.stroke()
      context.restore()
    }
  }
}
