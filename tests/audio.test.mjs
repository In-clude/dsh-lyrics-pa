import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VadState, encodeWav } from '../client/audio.js'

test('encodeWav writes a canonical 16 kHz mono PCM header', () => {
  const samples = new Float32Array([0, 0.5, -0.5])
  const bytes = encodeWav(samples, 16000)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  assert.equal(String.fromCharCode(...bytes.subarray(0, 4)), 'RIFF')
  assert.equal(String.fromCharCode(...bytes.subarray(8, 12)), 'WAVE')
  assert.equal(String.fromCharCode(...bytes.subarray(36, 40)), 'data')
  assert.equal(view.getUint32(24, true), 16000)
  assert.equal(view.getUint16(22, true), 1)
  assert.equal(view.getUint16(34, true), 16)
  assert.equal(view.getUint32(40, true), 6)
  assert.equal(view.getInt16(44, true), 0)
  assert.equal(view.getInt16(46, true), 16384)
  assert.equal(view.getInt16(48, true), -16384)
})

test('VadState starts on the second loud frame and ends after silence', () => {
  const vad = new VadState({ threshold: 0.02, silenceMs: 700 })
  let now = 0
  assert.equal(vad.push(0.05, now, 64), null)
  now += 64
  assert.equal(vad.push(0.05, now, 64), 'start')
  assert.equal(vad.active, true)

  let event = null
  for (let index = 0; index < 13; index += 1) {
    now += 64
    event = vad.push(0.001, now, 64)
    if (event === 'end') break
  }
  assert.equal(event, 'end')
})

test('VadState ends at the maximum utterance duration', () => {
  const vad = new VadState({ threshold: 0.02, silenceMs: 700, maxSpeechMs: 1000 })
  let now = 0
  assert.equal(vad.push(0.05, now, 64), null)
  now += 64
  assert.equal(vad.push(0.05, now, 64), 'start')
  let event = null
  for (let index = 0; index < 40; index += 1) {
    now += 64
    event = vad.push(0.05, now, 64)
    if (event === 'end') break
  }
  assert.equal(event, 'end')
})
