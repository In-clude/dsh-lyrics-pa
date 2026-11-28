/**
 * dsh-lyrics — browser half, format: pure text, timing, and error-description helpers. No DOM, no React.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */
const ACKNOWLEDGEMENTS = new Set(['嗯', '嗯嗯', '嗯呢', '好', '好的', '好哒', '对', '对的', '是的', 'ok', 'okay'])
const TERMINATORS = '。！？!?；;…\n'
export function clamp(value, min, max) {
  return value < min ? min : (value > max ? max : value)
}
export function stripForSpeech(input) {
  if (typeof input !== 'string') return ''
  let value = input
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
  value = value.replace(/\s+/g, ' ').trim()
  return value
}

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

export function isAcknowledgement(text) {
  const clean = String(text).replace(/[\s。，、,.]/g, '').toLowerCase()
  return clean.length > 0 && clean.length <= 4 && ACKNOWLEDGEMENTS.has(clean)
}
export function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now()
}
export function errorText(error) {
  const message = error !== null && typeof error === 'object' && 'message' in error ? error.message : String(error)
  return message === 'undefined' ? 'unknown' : message
}
