import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ORB_STATES, orbStateOf } from '../client/orb.js'

test('the orb exposes exactly the four canonical faces', () => {
  assert.deepEqual([...ORB_STATES], ['idle', 'listening', 'thinking', 'speaking'])
})

test('capture phases read as listening and connect phases read as thinking', () => {
  assert.equal(orbStateOf('listening'), 'listening')
  assert.equal(orbStateOf('speech'), 'listening')
  assert.equal(orbStateOf('requesting'), 'thinking')
  assert.equal(orbStateOf('arming'), 'thinking')
  assert.equal(orbStateOf('transcribing'), 'thinking')
  assert.equal(orbStateOf('submitting'), 'thinking')
})

test('speaking wins over background work and background work wins over listening', () => {
  assert.equal(orbStateOf('speaking', true), 'speaking')
  assert.equal(orbStateOf('listening', true), 'thinking')
  assert.equal(orbStateOf('speech', true), 'thinking')
})

test('idle, paused, off, and error all rest on the idle face', () => {
  for (const phase of ['idle', 'paused', 'off', 'error']) {
    assert.equal(orbStateOf(/** @type {any} */ (phase)), 'idle')
  }
})

test('every engine phase maps onto one of the four faces', () => {
  const phases = ['off', 'requesting', 'arming', 'listening', 'speech', 'transcribing', 'submitting', 'speaking', 'paused', 'idle', 'error']
  for (const phase of phases) {
    assert.ok(ORB_STATES.includes(orbStateOf(/** @type {any} */ (phase))), phase)
  }
})
