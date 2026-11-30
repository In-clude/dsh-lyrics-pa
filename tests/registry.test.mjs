import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngineRegistry } from '../client/registry.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

/** A minimal engine double: the registry only snapshots and destroys it. */
function fakeEngine() {
  return {
    destroyed: 0,
    snapshot() {
      return { phase: 'off', enabled: false }
    },
    async destroy() {
      this.destroyed += 1
    },
  }
}

test('a later seat adopts the running engine and receives its snapshot', () => {
  const registry = createEngineRegistry(5)
  const engine = fakeEngine()
  let creations = 0
  const seen = []
  const first = registry.acquire('s1', () => { creations += 1; return engine }, () => {})
  const second = registry.acquire('s1', () => { creations += 1; return fakeEngine() }, snapshot => seen.push(snapshot))
  assert.equal(first.created, true)
  assert.equal(second.created, false)
  assert.equal(second.engine, engine)
  assert.equal(creations, 1)
  assert.deepEqual(seen, [engine.snapshot()])
})

test('one broadcast reaches every bound seat', () => {
  const registry = createEngineRegistry(5)
  const engine = fakeEngine()
  let broadcast
  const first = []
  const second = []
  registry.acquire('s1', next => { broadcast = next; return engine }, snapshot => first.push(snapshot))
  registry.acquire('s1', () => fakeEngine(), snapshot => second.push(snapshot))
  broadcast({ phase: 'listening', enabled: true })
  assert.equal(first.at(-1)?.phase, 'listening')
  assert.equal(second.at(-1)?.phase, 'listening')
})

test('one failing seat never stops the engine from notifying the others', () => {
  const registry = createEngineRegistry(5)
  const engine = fakeEngine()
  let broadcast
  const seen = []
  registry.acquire('s1', next => { broadcast = next; return engine }, () => { throw new Error('seat is gone') })
  registry.acquire('s1', () => fakeEngine(), snapshot => seen.push(snapshot))
  assert.doesNotThrow(() => broadcast({ phase: 'speech', enabled: true }))
  assert.equal(seen.at(-1)?.phase, 'speech')
})

test('an unbound engine is destroyed only after the grace window', async () => {
  const registry = createEngineRegistry(10)
  const engine = fakeEngine()
  const listener = () => {}
  registry.acquire('s1', () => engine, listener)
  registry.release('s1', listener)
  assert.equal(registry.has('s1'), true)
  assert.equal(engine.destroyed, 0)
  await wait(30)
  assert.equal(registry.has('s1'), false)
  assert.equal(engine.destroyed, 1)
})

test('a seat arriving inside the grace window keeps the engine alive', async () => {
  const registry = createEngineRegistry(30)
  const engine = fakeEngine()
  const first = () => {}
  const second = () => {}
  registry.acquire('s1', () => engine, first)
  registry.release('s1', first)
  await wait(5)
  const adopted = registry.acquire('s1', () => fakeEngine(), second)
  assert.equal(adopted.engine, engine)
  await wait(40)
  assert.equal(engine.destroyed, 0)
  assert.equal(registry.has('s1'), true)
  registry.release('s1', second)
})

test('different Sessions never share an engine', () => {
  const registry = createEngineRegistry(5)
  const first = registry.acquire('s1', fakeEngine, () => {})
  const second = registry.acquire('s2', fakeEngine, () => {})
  assert.notEqual(first.engine, second.engine)
  assert.equal(registry.size(), 2)
})
