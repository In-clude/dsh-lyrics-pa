// @ts-check
/**
 * dsh-lyrics — browser half, format: pure text, timing, and error-description helpers. No DOM, no React.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

/** Options for {@link takeSpeech}: sentence sizing thresholds. @typedef {{ maxLength?: number, minLength?: number }} TakeOptions */

const ACKNOWLEDGEMENTS = new Set(['嗯', '嗯嗯', '嗯呢', '好', '好的', '好哒', '对', '对的', '是的', 'ok', 'okay'])
const TERMINATORS = '。！？!?；;…\n'

/**
 * Clamp a number into an inclusive range.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return value < min ? min : (value > max ? max : value)
}

/**
 * The line that separates a spoken reply from display-only details.
 * Voice-mode replies put `---` on its own line; everything after it is shown
 * in the chat but never read aloud.
 */
export const DETAIL_SEPARATOR = /^[ \t]*-{3,}[ \t\r]*$/m

/** Local filesystem paths that must survive code stripping for TTS and the compact view. */
const LOCAL_PATH = /(?<![\w/])(?:[A-Za-z]:[\\/]|\\\\)[^\s`"'<>|]+|(?<![\w.])\/(?:Users|home|var|tmp|opt|etc|mnt|Volumes|private|usr)\/[^\s`"'<>|]+/g
/** Fenced and inline code regions; paths inside them are kept as spoken text. */
const CODE_SEGMENT = /```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g
/** Held path placeholders; the control characters cannot collide with reply text. */
const PATH_TOKEN = /\u0001(\d+)\u0001/g

/**
 * Replace local paths inside code with placeholders, then protect the remaining
 * paths, so the formatting pass cannot delete or reshape them.
 * @param {string} text
 * @returns {{ text: string, paths: string[] }}
 */
function protectLocalPaths(text) {
  /** @type {string[]} */
  const paths = []
  /** @param {string} path */
  const hold = (path) => {
    paths.push(path)
    return `\u0001${paths.length - 1}\u0001`
  }
  // A code block or inline snippet that carries a path contributes just that
  // path; unrelated code is still dropped from speech.
  let value = text.replace(CODE_SEGMENT, (segment) => {
    const found = segment.match(LOCAL_PATH)
    return found === null ? ' ' : ' ' + found.map(hold).join(' ') + ' '
  })
  value = value.replace(LOCAL_PATH, (path) => hold(path))
  return { text: value, paths }
}

/**
 * The part of a reply a voice reads: everything before the explicit `---`
 * separator. A partial separator line still streaming in is held back, so the
 * spoken prefix never grows, shrinks, or re-appears.
 * @param {unknown} input
 * @returns {string}
 */
export function speechPart(input) {
  if (typeof input !== 'string') return ''
  const text = input.replace(/^\s+/, '')
  const found = DETAIL_SEPARATOR.exec(text)
  let head = found === null ? text : text.slice(0, found.index)
  const lineBreak = head.lastIndexOf('\n')
  const tail = head.slice(lineBreak + 1)
  // An unfinished separator ("-", "--") must not be spoken as content.
  if (/^[ \t]*-{1,2}$/.test(tail)) head = head.slice(0, head.length - tail.length)
  return head.trim()
}

/**
 * Strip formatting a voice should not read: code fences, markdown, URLs, emoji.
 * @param {unknown} input
 * @returns {string}
 */
export function stripForSpeech(input) {
  if (typeof input !== 'string') return ''
  const protectedPaths = protectLocalPaths(input)
  let value = protectedPaths.text
  value = value.replace(/```[\s\S]*?```/g, ' ')
  value = value.replace(/~~~[\s\S]*?~~~/g, ' ')
  value = value.replace(/`[^`\n]*`/g, ' ')
  value = value.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  value = value.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  value = value.replace(/^#{1,6}\s+/gm, '')
  value = value.replace(/^>\s?/gm, '')
  value = value.replace(/^\s*\|.*\|\s*$/gm, '')
  value = value.replace(/(^|\n)[ \t]*(?:[-*+]|\d+[.)])[ \t]+([^\n]*)/g,
    (_match, lead, item) => `${lead === '' ? '' : '；'}${String(item).trim()}`)
  value = value.replace(/<[^>]*>/g, ' ')
  value = value.replace(/https?:\/\/\S+/g, ' ')
  value = value.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
  value = value.replace(/[*_~#]/g, '')
  value = value.replace(/^[；;]+/, '')
  value = value.replace(PATH_TOKEN, (_match, index) => protectedPaths.paths[Number(index)] ?? '')
  value = value.replace(/\s+/g, ' ').trim()
  return value
}

/**
 * Cut one long sentence at a punctuation boundary near the limit.
 * @param {string} sentence
 * @param {number} maxLength
 * @returns {string[]}
 */
function splitByLength(sentence, maxLength) {
  if (sentence.length <= maxLength) return [sentence]
  const pieces = []
  let rest = sentence
  while (rest.length > maxLength) {
    let cut = -1
    for (let index = maxLength; index > maxLength / 2; index -= 1) {
      if ('，,、；; '.includes(rest[index - 1])) { cut = index; break }
    }
    if (cut < 0) cut = maxLength
    pieces.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest !== '') pieces.push(rest)
  return pieces.filter(piece => piece !== '')
}

/**
 * Take the sentences that are ready to speak out of a growing transcript.
 * @param {string} text
 * @param {boolean} [final] Flush the unfinished tail when true.
 * @param {TakeOptions} [options]
 * @returns {{ sentences: string[], consumed: number }}
 */
export function takeSpeech(text, final, options) {
  const maxLength = options?.maxLength ?? 120
  const minLength = options?.minLength ?? 6
  const pieces = []
  let start = 0
  let lastEnd = 0
  for (let index = 0; index < text.length; index += 1) {
    if (TERMINATORS.includes(text[index])) {
      const piece = text.slice(start, index + 1).trim()
      if (piece !== '') pieces.push(piece)
      start = index + 1
      lastEnd = start
    }
  }
  const tail = text.slice(start)
  if (final && tail.trim() !== '') {
    pieces.push(tail.trim())
    lastEnd = text.length
  }
  const merged = []
  for (let index = 0; index < pieces.length; index += 1) {
    let piece = pieces[index]
    while (piece.length < minLength && index + 1 < pieces.length) {
      index += 1
      piece += pieces[index]
    }
    merged.push(...splitByLength(piece, maxLength))
  }
  return { sentences: merged.filter(piece => piece !== ''), consumed: lastEnd }
}

/**
 * Whether a short transcript is just an acknowledgement ("嗯", "好的", "ok").
 * @param {unknown} text
 * @returns {boolean}
 */
export function isAcknowledgement(text) {
  const clean = String(text).replace(/[\s。，、,.]/g, '').toLowerCase()
  return clean.length > 0 && clean.length <= 4 && ACKNOWLEDGEMENTS.has(clean)
}

/**
 * Whether a transcript is just the ending of the line that was read aloud.
 *
 * The system voice has no echo canceller reference, so a capture that opens
 * while its last syllables are still in the room transcribes as a suffix of the
 * announcement. Punctuation and spacing vary between engines, so both sides are
 * reduced to letters and digits first. A full repeat of the sentence is not a
 * tail: that is the user talking.
 * @param {unknown} text
 * @param {unknown} spoken
 * @returns {boolean}
 */
export function isSpokenTail(text, spoken) {
  /** @param {unknown} value */
  const strip = (value) => String(value ?? '').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
  const said = strip(text)
  const line = strip(spoken)
  if (said.length < 4 || line.length === 0) return false
  if (said.length >= line.length) return false
  // A degraded tail often comes back with one or two extra leading characters
  // (a captured "…是否突然多出一条" recognised as "你是否突然多出一条"), so a
  // few offsets are tried before giving up.
  for (let offset = 0; offset <= 3 && offset < said.length; offset += 1) {
    const tail = said.slice(offset)
    if (tail.length >= 4 && tail.length < line.length && line.endsWith(tail)) return true
  }
  return false
}

/**
 * Monotonic-ish millisecond clock for latency and level sampling.
 * @returns {number}
 */
export function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now()
}

/**
 * Describe an unknown thrown value as one line of text.
 * @param {unknown} error
 * @returns {string}
 */
export function errorText(error) {
  const message = error !== null && typeof error === 'object' && 'message' in error ? error.message : String(error)
  return message === 'undefined' ? 'unknown' : /** @type {string} */ (message)
}
