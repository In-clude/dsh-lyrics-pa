import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VoiceEngine } from '../client/engine.js'
import { normalizeSettings } from '../client/settings.js'

/**
 * Build an engine on a Session whose chat projection may still be empty.
 * `blank` says whether the Session had no turns when the engine started.
 */
function harness({ blank = true, running = false } = {}) {
  const settings = normalizeSettings(undefined)
  const store = {
    getSnapshot: () => ({ settings, status: null, latency: { asr: 0, firstText: 0, firstSpeech: 0 }, selftest: null }),
    subscribe: () => () => {},
    set() {},
    patchSettings() {},
  }
  const engine = new VoiceEngine({
    actions: {
      hasSpeech: () => false,
      transcribeLocal: async () => null,
      setVoiceMode: async () => ({ ok: true }),
      refreshStatus: async () => null,
      runSelfTest: async () => {},
    },
    store,
    sessionId: 'session-1',
    blankSession: blank,
    submitText: () => {},
    onState: () => {},
    translate: key => key,
  })
  const spoken = []
  engine.enqueueSpeech = sentence => { spoken.push(sentence) }
  engine.init({ partial: undefined, nodes: [] })
  engine.enabled = true
  engine.onSession({ running, pending: 0 })
  return { engine, spoken }
}

/** One user echo. */
function user(turn) {
  return { kind: 'user', turn, step: 0, blocks: [] }
}

/** One assistant text node. */
function assistant(turn, text, step = 1) {
  return { kind: 'assistant', turn, step, blocks: [{ kind: 'text', text }] }
}

test('the reply to the engine\'s own first turn is spoken on a blank Session', () => {
  const { engine, spoken } = harness()
  engine.submit('第一句')
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '好的，我先看看。')] })
  assert.deepEqual(spoken, ['好的，我先看看。'])
  assert.equal(engine.epochTurn, 0)
})

test('the first turn typed on a blank Session is spoken too', () => {
  const { engine, spoken } = harness()
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '好，我直接开始。')] })
  assert.deepEqual(spoken, ['好，我直接开始。'])
})

test('a fresh engine keeps speaking every later reply', () => {
  const { engine, spoken } = harness()
  engine.submit('第一句')
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '第一句回答。')] })
  engine.submit('第二句')
  engine.onChat({
    partial: undefined,
    nodes: [user(1), assistant(1, '第一句回答。'), user(2), assistant(2, '第二句回答。')],
  })
  assert.deepEqual(spoken, ['第一句回答。', '第二句回答。'])
})

test('history that loads after a non-blank engine starts is adopted, not read aloud', () => {
  const { engine, spoken } = harness({ blank: false })
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '旧回答。'), user(2), assistant(2, '另一条旧回答。')] })
  assert.deepEqual(spoken, [])
  assert.equal(engine.epochTurn, 2)
  // A turn after the baseline is new conversation again.
  engine.onChat({
    partial: undefined,
    nodes: [user(1), assistant(1, '旧回答。'), user(2), assistant(2, '另一条旧回答。'), user(3), assistant(3, '新回答。')],
  })
  assert.deepEqual(spoken, ['新回答。'])
})

test('a running turn does not stop loaded history from being adopted', () => {
  const { engine, spoken } = harness({ blank: false, running: true })
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '旧回答。'), user(2), assistant(2, '另一条旧回答。')] })
  assert.deepEqual(spoken, [])
  assert.equal(engine.epochTurn, 2)
})
