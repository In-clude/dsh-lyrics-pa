// @ts-check
/**
 * dsh-lyrics — browser half, transcript: the compact conversation record shown by the
 * Lyrics view.
 *
 * The view deliberately drops the Agent process: reasoning, tool calls, commands,
 * injected context, and compaction rows never reach it. It keeps only human input
 * and the shortest useful part of each model reply.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. This module imports no React and no DOM so it can be
 * unit-tested directly under Node.
 */

import { speechPart, stripForSpeech } from './format.js'

/** One text-bearing content block on a message. @typedef {{ kind?: string, type?: string, text?: string }} TranscriptBlock */
/**
 * One DSH 0.4 keyed Chat node; only the fields this adapter reads are typed.
 * @typedef {object} KeyedChatNode
 * @property {string} [key]
 * @property {string} [kind]
 * @property {{
 *   status?: string,
 *   turn?: number,
 *   step?: number,
 *   time?: number,
 *   content?: readonly TranscriptBlock[],
 *   blocks?: readonly TranscriptBlock[],
 * }} [data]
 * @property {{ turn?: { turn?: number } }} [location]
 */
/** The visible order and keyed node store of a DSH 0.4 Chat snapshot. @typedef {{ order?: readonly string[], nodes?: { get?: (key: string) => KeyedChatNode | undefined } }} KeyedChatSnapshot */
/**
 * The compact voice transcript shape: user messages carry `content`, assistant
 * messages carry `blocks`, and the live assistant step is held separately.
 * @typedef {object} TranscriptNode
 * @property {string} [key]
 * @property {string} [kind]
 * @property {number} [turn]
 * @property {number} [step]
 * @property {number} [time]
 * @property {readonly TranscriptBlock[]} [content]
 * @property {readonly TranscriptBlock[]} [blocks]
 */
/** One normalized node with the turn coordinates the voice engine reads. @typedef {TranscriptNode & { turn: number, step: number }} VoiceChatNode */
/** @typedef {'user' | 'assistant'} TranscriptRole */
/**
 * One compact row: a human input or the shortest model reply for its turn.
 * @typedef {object} TranscriptEntry
 * @property {string} key
 * @property {TranscriptRole} role
 * @property {string} text
 * @property {boolean} [streaming]
 */

/** Hard cap for a model reply in the compact record, counted in Unicode code points. */
export const MAX_REPLY_CHARS = 100

/**
 * Concatenate the text blocks of one message.
 * @param {readonly TranscriptBlock[] | undefined} blocks
 * @param {'kind' | 'type'} marker
 * @returns {string}
 */
function textOf(blocks, marker) {
  if (!Array.isArray(blocks)) return ''
  let out = ''
  for (const block of blocks) {
    if (block !== null && typeof block === 'object' && block[marker] === 'text' && typeof block.text === 'string') {
      out += block.text
    }
  }
  return out
}

/**
 * Collapse arbitrary whitespace into single spaces.
 * @param {string} text
 * @returns {string}
 */
function collapse(text) {
  return text.replace(/\s+/gu, ' ').trim()
}

/**
 * Read the owning turn number from a keyed Chat node's location, when present.
 * @param {KeyedChatNode['location']} location
 * @returns {number | undefined}
 */
function locationTurn(location) {
  const turn = location?.turn?.turn
  return typeof turn === 'number' && Number.isFinite(turn) ? turn : undefined
}

/**
 * Project the visible rows of DSH 0.4's keyed Chat snapshot into the compact
 * voice transcript shape. Unordered, hidden, and process nodes are skipped;
 * a running `assistant-step` becomes the live partial reply.
 * @param {KeyedChatSnapshot | null | undefined} snapshot
 * @returns {{ nodes: VoiceChatNode[], partial: VoiceChatNode | undefined }}
 */
export function readVoiceChat(snapshot) {
  /** @type {VoiceChatNode[]} */
  const nodes = []
  /** @type {VoiceChatNode | undefined} */
  let partial
  if (snapshot === null || snapshot === undefined || typeof snapshot !== 'object') return { nodes, partial }
  const order = Array.isArray(snapshot.order) ? snapshot.order : []
  const store = snapshot.nodes
  if (store === null || store === undefined || typeof store.get !== 'function') return { nodes, partial }

  for (const key of order) {
    if (typeof key !== 'string') continue
    const node = store.get(key)
    if (node === null || node === undefined || typeof node !== 'object') continue
    const data = node.data
    if (data === null || data === undefined || typeof data !== 'object') continue
    const nodeKey = typeof node.key === 'string' ? node.key : key
    if (node.kind === 'user' || node.kind === 'steering') {
      /** @type {VoiceChatNode} */
      const entry = {
        key: nodeKey,
        kind: node.kind,
        turn: locationTurn(node.location) ?? 0,
        step: 0,
        content: data.content,
      }
      if (typeof data.time === 'number') entry.time = data.time
      nodes.push(entry)
      continue
    }
    if (node.kind !== 'assistant-step') continue
    /** @type {VoiceChatNode} */
    const entry = {
      key: nodeKey,
      kind: 'assistant',
      turn: typeof data.turn === 'number' ? data.turn : 0,
      step: typeof data.step === 'number' ? data.step : 0,
      blocks: data.blocks,
    }
    if (typeof data.time === 'number') entry.time = data.time
    if (data.status === 'running') partial = entry
    else nodes.push(entry)
  }

  return { nodes, partial }
}

/**
 * Cut text to at most `max` Unicode code points, marking a cut with an ellipsis.
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function clipText(text, max = MAX_REPLY_CHARS) {
  const chars = Array.from(text)
  if (chars.length <= max) return text
  const keep = Math.max(0, max - 1)
  return chars.slice(0, keep).join('') + '…'
}

/**
 * The human side of one node, kept verbatim apart from whitespace folding.
 * @param {TranscriptNode} node
 * @returns {string}
 */
export function userText(node) {
  return collapse(textOf(node.content, 'type'))
}

/**
 * The shortest useful model reply: the spoken part before `---`, stripped of
 * formatting, then capped at 100 code points.
 * @param {TranscriptNode} node
 * @returns {string}
 */
export function replyText(node) {
  return clipText(collapse(stripForSpeech(speechPart(textOf(node.blocks, 'kind')))))
}

/**
 * Project the normalized voice Chat stream into the compact Lyrics record.
 *
 * Each human message opens a group; later assistant text in the same group
 * replaces earlier steps, so a turn with tools still contributes one final reply.
 * A live partial is appended to the last group (or replaces its settled reply) so
 * the record follows streaming output.
 * @param {readonly TranscriptNode[]} nodes
 * @param {TranscriptNode | null | undefined} partial
 * @returns {readonly TranscriptEntry[]}
 */
export function compactTranscript(nodes, partial) {
  /** @type {{ user: TranscriptEntry | null, assistant: TranscriptEntry | null }[]} */
  const groups = []
  let current = /** @type {{ user: TranscriptEntry | null, assistant: TranscriptEntry | null } | null} */ (null)
  const list = Array.isArray(nodes) ? nodes : []

  for (let index = 0; index < list.length; index += 1) {
    const node = list[index]
    if (node === null || typeof node !== 'object') continue
    if (node.kind === 'user' || node.kind === 'steering') {
      const text = userText(node)
      current = {
        user: text === '' ? null : { key: `u:${index}`, role: 'user', text },
        assistant: null,
      }
      groups.push(current)
      continue
    }
    if (node.kind === 'assistant') {
      const text = replyText(node)
      if (text === '') continue
      const entry = /** @type {TranscriptEntry} */ ({ key: `a:${index}`, role: 'assistant', text })
      if (current === null) {
        current = { user: null, assistant: entry }
        groups.push(current)
      } else {
        current.assistant = entry
      }
    }
  }

  if (partial !== null && partial !== undefined && typeof partial === 'object') {
    const text = replyText(partial)
    if (text !== '') {
      const entry = /** @type {TranscriptEntry} */ ({
        key: 'p:partial',
        role: 'assistant',
        text,
        streaming: true,
      })
      if (current === null) {
        current = { user: null, assistant: entry }
        groups.push(current)
      } else {
        current.assistant = entry
      }
    }
  }

  /** @type {TranscriptEntry[]} */
  const entries = []
  for (const group of groups) {
    if (group.user !== null) entries.push(group.user)
    if (group.assistant !== null) entries.push(group.assistant)
  }
  return entries
}
