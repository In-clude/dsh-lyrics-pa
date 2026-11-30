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
      useRef() {},
      useCallback() {},
      useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    }
  }
  throw new Error(`unexpected require: ${name}`)
}

test('build emits one module-loader script with no ESM syntax left', () => {
  assert.ok(result.modules >= 10, `modules: ${result.modules}`)
  assert.match(source, /^\/\*\*\n \* dsh-lyrics — browser half \(GENERATED/)
  assert.equal(registration.id, '@local/dsh-lyrics')
  assert.doesNotMatch(source, /^\s*(?:import|export)\s/m)
})

test('the factory returns the plugin face without test hooks', () => {
  const plugin = registration.factory(fakeRequire)
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual([...plugin.inject], ['remote', 'slots', 'locale'])
  assert.equal(plugin.__test, undefined)
})

test('apply registers the dock, the settings section and its icon, and the locale', () => {
  const plugin = registration.factory(fakeRequire)
  const slots = []
  const locales = []
  const ctx = {
    effect: factory => factory(),
    on: () => () => {},
    inject: (_names, callback) => callback({
      effect: factory => factory(),
      on: () => () => {},
      remote: { speech: undefined, commands: undefined },
    }),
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
  plugin.apply(ctx)
  assert.deepEqual(slots.map(({ options }) => [options.name, options.id, options.order]), [
    ['conversation.composer.dock', 'lyrics', 6],
    ['conversation.hero.options', 'lyrics', 6],
    ['settings.section', 'lyrics', 60],
    ['settings.section.icon', 'lyrics', 60],
  ])
  assert.deepEqual(locales.map(([ns, dict]) => [ns, Object.keys(dict).sort()]), [['lyrics', ['en', 'zh']]])
})
