import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { build } from '../scripts/build-client.mjs'

// Rebuild first, so the artifact under test is exactly these sources.
const result = build()
const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')

let registration
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(reg) { registration = reg },
    },
  },
  console,
  setTimeout,
  clearTimeout,
  performance,
  TextEncoder,
  TextDecoder,
  URL,
  btoa: value => Buffer.from(value, 'binary').toString('base64'),
}
vm.runInNewContext(source, sandbox, { filename: 'client.js' })

const fakeRequire = (name) => {
  if (name === 'react') {
    return {
      createElement() {},
      useState() {},
      useEffect() {},
      useLayoutEffect() {},
      useRef() {},
      useCallback() {},
      useMemo: factory => factory(),
      useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    }
  }
  throw new Error(`unexpected require: ${name}`)
}

function makeCtx() {
  const slots = []
  const locales = []
  const injected = []
  const ctx = {
    effect: factory => factory(),
    on: () => () => {},
    inject: (names, callback) => {
      injected.push(names)
      return callback({
        effect: factory => factory(),
        on: () => () => {},
        remote: { speech: undefined, commands: undefined },
      })
    },
    locale: {
      register: (ns, dict) => {
        locales.push([ns, dict])
        return () => {}
      },
    },
    slots: {
      inject: (_name, callback) => callback(),
      register: (options, Component) => {
        slots.push({ options, Component })
        return () => {}
      },
    },
  }
  return { ctx, slots, locales, injected }
}

test('build emits one module-loader script with no ESM syntax left', () => {
  assert.ok(result.modules >= 10, `modules: ${result.modules}`)
  assert.match(source, /^\/\*\*\n \* dsh-lyrics — browser half \(GENERATED/)
  assert.equal(registration.id, 'dsh-lyrics-pa')
  assert.doesNotMatch(source, /^\s*(?:import|export)\s/m)
})

test('the factory returns the plugin face without test hooks', () => {
  const plugin = registration.factory(fakeRequire)
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual([...plugin.inject], ['remote', 'slots', 'locale'])
  assert.equal(plugin.__test, undefined)
})

test('apply registers the dock, the settings section and its icon, the Lyrics view, and the locale', () => {
  const plugin = registration.factory(fakeRequire)
  const { ctx, slots, locales, injected } = makeCtx()
  plugin.apply(ctx)
  assert.deepEqual(slots.map(({ options }) => [options.name, options.id, options.order]), [
    ['conversation.composer.dock', 'lyrics', 6],
    ['conversation.hero.options', 'lyrics', 6],
    ['settings.section', 'lyrics', 60],
    ['settings.section.icon', 'lyrics', 60],
    ['conversation.view', 'lyrics', 20],
  ])
  const view = slots.find(({ options }) => options.name === 'conversation.view')
  assert.equal(view?.options.label, 'Lyrics')
  assert.equal(typeof view?.Component, 'function')
  assert.deepEqual(locales.map(([ns, dict]) => [ns, Object.keys(dict).sort()]), [['lyrics', ['en', 'zh']]])
  assert.deepEqual(injected.map(names => Array.from(names)), [['remote:speech'], ['remote:commands']])
  assert.doesNotMatch(source, /snapshot\.legacy/)
  assert.doesNotMatch(source, /data-conversation-composer-overlay/)
})

test('advanced mode off keeps the Lyrics view unregistered', () => {
  const previous = sandbox.window.localStorage
  sandbox.window.localStorage = {
    getItem: () => JSON.stringify({ advancedMode: false }),
    setItem() {},
  }
  try {
    const plugin = registration.factory(fakeRequire)
    const { ctx, slots } = makeCtx()
    plugin.apply(ctx)
    assert.equal(slots.some(({ options }) => options.name === 'conversation.view'), false)
    assert.deepEqual(slots.map(({ options }) => options.name), [
      'conversation.composer.dock',
      'conversation.hero.options',
      'settings.section',
      'settings.section.icon',
    ])
  } finally {
    if (previous === undefined) delete sandbox.window.localStorage
    else sandbox.window.localStorage = previous
  }
})
