import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VoiceEngine } from '../client/engine.js'
import { normalizeSettings } from '../client/settings.js'

/**
 * Build an engine on a Session whose chat projection may still be empty.
 * `blank` says whether the Session had no turns when the engine started.
 * `report` stands in for the conversation channel the engine posts failures to.
 */
function harness({ blank = true, running = false, report = async () => true } = {}) {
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
      report,
      refreshStatus: async () => null,
      runSelfTest: async () => {},
    },
    store,
    sessionId: 'session-1',
    blankSession: blank,
    hintMs: 5,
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

/** Wait for the engine's asynchronous conversation post to settle. */
function tick() {
  return new Promise(resolve => setTimeout(resolve, 0))
}

/** One delivered human message; `time` follows the turn so a later one looks newer. */
function user(turn, time = turn) {
  return { kind: 'user', turn, step: 0, time, blocks: [] }
}

/** One human message injected into the running turn instead of after it. */
function steering(time = 1) {
  return { kind: 'steering', seq: time, time, blocks: [] }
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

test('a transient hint clears itself so the phase copy comes back', async () => {
  const { engine } = harness({ running: true })
  engine.submit('第一句')
  assert.equal(engine.snapshot().notice, 'notice.queued')
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(engine.snapshot().notice, '')
})

test('a failure is posted into the conversation, not under the icon', async () => {
  const reported = []
  const { engine } = harness({ report: async (_sessionId, text) => { reported.push(text); return true } })
  engine.fail('麦克风权限被拒绝，请在浏览器设置里允许。')
  await tick()
  assert.deepEqual(reported, ['麦克风权限被拒绝，请在浏览器设置里允许。'])
  assert.equal(engine.snapshot().error, '')
  assert.equal(engine.snapshot().notice, '')
  assert.equal(engine.snapshot().phase, 'error')
})

test('an unreachable command channel keeps the failure in the presence', async () => {
  const { engine } = harness({ report: async () => false })
  engine.fail('麦克风权限被拒绝，请在浏览器设置里允许。')
  await tick()
  assert.equal(engine.snapshot().error, '麦克风权限被拒绝，请在浏览器设置里允许。')
  assert.equal(engine.snapshot().notice, '')
})

test('a failed online reading is posted once and falls back to the system voice', async () => {
  const reported = []
  const { engine } = harness({ report: async (_sessionId, text) => { reported.push(text); return true } })
  engine.engines = { asr: 'deepseek', tts: 'deepseek' }
  engine.onSpeakerError(new Error('TTS_PLAYBACK'))
  await tick()
  assert.deepEqual(reported, ['error.tts'])
  assert.equal(engine.snapshot().engines.tts, 'system')
  assert.equal(engine.snapshot().notice, '')
})

test('a hidden page keeps the speech queue playing instead of pausing it', async () => {
  const { engine } = harness()
  engine.startMicrophone = async () => {}
  engine.stopMicrophone = async () => {}
  engine.setPhase('speaking')
  engine.speaker.busy = true
  await engine.suspend()
  assert.equal(engine.speaker.paused, false)
  assert.equal(engine.snapshot().phase, 'speaking')
  // The queue drained while the page stayed hidden: wait for the page instead of
  // restarting a microphone nobody is talking into.
  engine.speaker.busy = false
  engine.onSpeakerActive(false)
  assert.equal(engine.snapshot().phase, 'paused')
})

test('the engine leaves speaking when the speech queue drains', () => {
  const { engine } = harness()
  engine.setPhase('speaking')
  engine.onSpeakerActive(false)
  assert.equal(engine.snapshot().phase, 'listening')
  assert.equal(engine.snapshot().speaking, false)
})

test('a message that reaches the conversation stops the reply being read', () => {
  const { engine, spoken } = harness({ running: true })
  engine.onChat({ partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。' }] }, nodes: [user(1)] })
  assert.deepEqual(spoken, ['我正在读这一段。'])
  engine.setPhase('speaking')
  engine.speaker.busy = true
  engine.speaker.items = [{ text: '后面还有一句。' }]

  // The new message is delivered while the previous answer is still playing.
  engine.onChat({
    partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。' }] },
    nodes: [user(1), user(2, 2)],
  })
  assert.equal(engine.speaker.busy, false)
  assert.deepEqual(engine.speaker.items, [])
  assert.equal(engine.snapshot().speaking, false)
  assert.equal(engine.snapshot().phase, 'listening')

  // That turn keeps streaming; it must not start talking over the new message.
  engine.onChat({
    partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。后面还有一句。' }] },
    nodes: [user(1), user(2, 2)],
  })
  assert.deepEqual(spoken, ['我正在读这一段。'])
})

test('a queued message interrupts nothing until its turn actually starts', () => {
  const { engine, spoken } = harness({ running: true })
  engine.onChat({ partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。' }] }, nodes: [user(1)] })
  assert.deepEqual(spoken, ['我正在读这一段。'])
  engine.setPhase('speaking')
  engine.speaker.busy = true
  engine.speaker.items = [{ text: '后面还有一句。' }]

  // A receipt that only waits behind the running turn is not a send.
  engine.onSession({ running: true, pending: 1 })
  assert.equal(engine.speaker.busy, true)
  assert.equal(engine.snapshot().phase, 'speaking')

  // The running turn is still read, and its remaining text is read too.
  engine.onChat({
    partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。后面还有一句。' }] },
    nodes: [user(1)],
  })
  assert.deepEqual(spoken, ['我正在读这一段。', '后面还有一句。'])
  assert.equal(engine.speaker.busy, true)

  // Once its turn starts, the old reply's tail stops playing.
  engine.onChat({ partial: undefined, nodes: [user(1), user(2, 2)] })
  assert.equal(engine.speaker.busy, false)
  assert.deepEqual(engine.speaker.items, [])
})

test('a steered message stops the queue but keeps its own answer speakable', () => {
  const { engine, spoken } = harness({ running: true })
  engine.onChat({ partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。' }] }, nodes: [user(1)] })
  assert.deepEqual(spoken, ['我正在读这一段。'])
  engine.setPhase('speaking')
  engine.speaker.busy = true
  engine.speaker.items = [{ text: '后面还有一句。' }]

  // A steering message is injected into the running turn instead of after it.
  engine.onChat({
    partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。' }] },
    nodes: [user(1), steering(2)],
  })
  assert.equal(engine.speaker.busy, false)
  assert.deepEqual(engine.speaker.items, [])

  // That turn now answers the steer, so its new text is still read out.
  engine.onChat({
    partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '我正在读这一段。换个方向，我改成这样做。' }] },
    nodes: [user(1), steering(2)],
  })
  assert.deepEqual(spoken, ['我正在读这一段。', '换个方向，我改成这样做。'])
})

test('a new message that arrives while nothing is read leaves its reply speakable', () => {
  const { engine, spoken } = harness({ running: true })
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '这是新回答。')] })
  assert.deepEqual(spoken, ['这是新回答。'])
})

test('a second utterance starts after the first one ends', async () => {
  const { engine } = harness()
  engine.engines = { asr: 'sensevoice', tts: 'system' }
  engine.actions.transcribeLocal = async () => ({ text: '' })
  engine.needsCalibration = false
  engine.noiseFloorValue = 0.008
  engine.setPhase('listening')
  engine.vad.reset(engine.threshold())

  const loud = new Float32Array(1024).fill(0.2)
  const silence = new Float32Array(1024)
  engine.onFrame(loud, 16000)
  engine.onFrame(loud, 16000)
  assert.equal(engine.snapshot().phase, 'speech')

  // 12 x 64 ms of silence crosses the VAD end threshold.
  for (let index = 0; index < 12; index += 1) engine.onFrame(silence, 16000)
  await tick()
  await tick()
  assert.equal(engine.snapshot().phase, 'listening')

  engine.onFrame(loud, 16000)
  engine.onFrame(loud, 16000)
  assert.equal(engine.snapshot().phase, 'speech')
})

test('details after the --- separator are shown but never spoken', () => {
  const { engine, spoken } = harness()
  engine.submit('查一下价格')
  engine.onChat({
    partial: undefined,
    nodes: [user(1), assistant(1, '已经查好了，价格是 12 元。\n\n---\n\n| 项目 | 值 |\n| - | - |\n| 价格 | 12 元 |')],
  })
  assert.deepEqual(spoken, ['已经查好了，价格是 12 元。'])
})

test('a streaming reply speaks only before the separator and never repeats it', () => {
  const { engine, spoken } = harness()
  engine.submit('查一下价格')
  engine.onChat({ partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '已经查好了。' }] }, nodes: [user(1)] })
  assert.deepEqual(spoken, ['已经查好了。'])
  engine.onChat({ partial: { turn: 1, step: 1, blocks: [{ kind: 'text', text: '已经查好了。\n\n---\n\n细节一。' }] }, nodes: [user(1)] })
  assert.deepEqual(spoken, ['已经查好了。'])
})

test('a reply that arrives while the page is hidden is still spoken', async () => {  const { engine, spoken } = harness()
  engine.stopMicrophone = async () => {}
  await engine.suspend()
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '我读给你听。')] })
  assert.deepEqual(spoken, ['我读给你听。'])
})

test('coming back to the page restarts capture and leaves playback alone', async () => {
  const { engine, spoken } = harness()
  const started = []
  engine.startMicrophone = async () => { started.push(true) }
  engine.stopMicrophone = async () => {}
  engine.submit('第一句')
  engine.onChat({ partial: undefined, nodes: [user(1), assistant(1, '第一句回答。')] })
  await engine.suspend()
  engine.speaker.busy = true
  await engine.resume()
  assert.equal(started.length, 1)
  assert.equal(engine.speaker.paused, false)
  assert.equal(engine.snapshot().phase, 'speaking')
  assert.deepEqual(spoken, ['第一句回答。'])
})
