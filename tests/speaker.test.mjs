import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Speaker } from '../client/speaker.js'

/**
 * The system-voice path is the one a Node test can drive end to end: the fake
 * utterance fires `onend` on the next tick, so the queue drains naturally.
 */
class FakeUtterance {
  constructor(text) {
    this.text = text
    this.lang = ''
    this.rate = 1
    this.voice = undefined
    this.onend = undefined
    this.onerror = undefined
  }
}

globalThis.SpeechSynthesisUtterance = /** @type {any} */ (FakeUtterance)
globalThis.speechSynthesis = /** @type {any} */ ({
  getVoices: () => [],
  speak: (utterance) => { setTimeout(() => utterance.onend?.(), 0) },
  cancel() {},
  pause() {},
  resume() {},
})

/** Settings the system-voice path reads. */
function settings() {
  return { language: 'zh', rate: 1, systemVoice: '' }
}

function harness() {
  const events = []
  const speaker = new Speaker({
    engine: 'system',
    getSettings: settings,
    fetchSpeech: async () => new Blob(),
    onActive: (active) => { events.push(active) },
    onError: () => {},
  })
  return { speaker, events }
}

/** Wait for the fake utterance and the queue's follow-up pump. */
function tick() {
  return new Promise(resolve => setTimeout(resolve, 20))
}

test('a naturally drained queue announces the end of its turn', async () => {
  const { speaker, events } = harness()
  speaker.enqueue('第一句')
  assert.deepEqual(events, [true])
  await tick()
  assert.deepEqual(events, [true, false])
  assert.equal(speaker.busy, false)
})

test('queued sentences keep one active span without flickering', async () => {
  const { speaker, events } = harness()
  speaker.enqueue('第一句')
  speaker.enqueue('第二句')
  await tick()
  assert.deepEqual(events, [true, false])
})

test('stopping mid-queue announces the end once', async () => {
  const { speaker, events } = harness()
  speaker.enqueue('第一句')
  speaker.enqueue('第二句')
  speaker.stop()
  assert.deepEqual(events, [true, false])
  await tick()
  assert.deepEqual(events, [true, false])
})
