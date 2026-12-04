/**
 * dsh-lyrics — build the browser half.
 *
 * The Host serves one bundle per client package: `exports["./client"]` in
 * package.json is read as text and registered with `window.__ModuleLoader__`, so
 * the browser half must ship as a single script in the lazy-factory form. This
 * script turns the ESM sources under `client/` into that artifact — no bundler
 * dependency, because the accepted syntax is deliberately tiny:
 *
 *   import * as Name from './mod.js'        (or a bare `react` module-table entry)
 *   import { a, b } from './mod.js'
 *   export function f / export class C / export const X =
 *
 * Anything else fails the build loudly. Run it directly or let the client test
 * call `build()` first:
 *
 *   node scripts/build-client.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_DIR = join(ROOT, 'client')
const ENTRY = join(SOURCE_DIR, 'index.js')
const OUTPUT = join(ROOT, 'client.js')
const PACKAGE_ID = '@local/dsh-lyrics'
/** Bare specifiers the module table may serve; everything else must be relative. */
const MODULE_TABLE = new Set(['react'])

const IMPORT_RE = /^import\s+(?:\*\s+as\s+([A-Za-z_$][\w$]*)|{([^}]+)})\s+from\s+'([^']+)'$/
const EXPORT_RE = /^export\s+(async\s+function|function|class|const)\s+([A-Za-z_$][\w$]*)/

/** One source module in bundle order. */
class BundleError extends Error {}

function moduleIdOf(file) {
  const rel = relative(SOURCE_DIR, file).split(sep).join('/')
  return rel.endsWith('.js') ? rel.slice(0, -3) : rel
}

/**
 * Parse one source module into a factory body plus its import/export metadata.
 * @param {string} file absolute path of the source module.
 */
function readModule(file) {
  const id = moduleIdOf(file)
  // A Windows checkout with core.autocrlf writes CRLF; normalize so the
  // line-based parser and the emitted artifact are identical on every platform.
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
  const lines = text.split('\n')
  const imports = []
  const exports = []
  const body = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const where = `${relative(ROOT, file)}:${index + 1}`
    if (line.startsWith('import ')) {
      const match = IMPORT_RE.exec(line)
      if (match === null) throw new BundleError(`${where}: unsupported import form; use \`import { a, b } from './x.js'\``)
      const [, namespace, named, specifier] = match
      if (specifier.startsWith('.')) {
        const target = resolve(dirname(file), specifier)
        if (relative(SOURCE_DIR, target).startsWith('..')) throw new BundleError(`${where}: import escapes client/`)
        const bindings = namespace !== undefined
          ? [{ name: namespace, namespace: true }]
          : named.split(',').map(part => part.trim()).filter(part => part !== '').map(name => ({ name, namespace: false }))
        imports.push({ specifier: moduleIdOf(target), file: target, bindings, where })
        body.push(namespace !== undefined
          ? `const ${namespace} = __require('${moduleIdOf(target)}')`
          : `const { ${bindings.map(binding => binding.name).join(', ')} } = __require('${moduleIdOf(target)}')`)
        continue
      }
      if (!MODULE_TABLE.has(specifier)) {
        throw new BundleError(`${where}: "${specifier}" is not in the client module table (only ${[...MODULE_TABLE].join(', ')})`)
      }
      if (namespace !== undefined) {
        imports.push({ specifier, bindings: [{ name: namespace, namespace: true }], where })
        body.push(`const ${namespace} = __require('${specifier}')`)
      } else {
        const bindings = named.split(',').map(part => part.trim()).filter(part => part !== '')
        imports.push({ specifier, bindings: bindings.map(name => ({ name, namespace: false })), where })
        body.push(`const { ${bindings.join(', ')} } = __require('${specifier}')`)
      }
      continue
    }
    if (line.startsWith('export ')) {
      const match = EXPORT_RE.exec(line)
      if (match === null) throw new BundleError(`${where}: unsupported export form; export a function, class, or const`)
      exports.push(match[2])
      body.push(line.slice('export '.length))
      continue
    }
    body.push(line)
  }
  return { id, file, imports, exports, body: body.join('\n') }
}

/** Walk the entry's import graph in discovery order. */
function collectModules() {
  const modules = new Map()
  const queue = [ENTRY]
  while (queue.length > 0) {
    const file = queue.shift()
    const id = moduleIdOf(file)
    if (modules.has(id)) continue
    const parsed = readModule(file)
    modules.set(id, parsed)
    for (const imported of parsed.imports) if (imported.file !== undefined) queue.push(imported.file)
  }
  return modules
}

/** Every relative import must name an export of its target: catch typos at build time. */
function verifyImports(modules) {
  for (const module of modules.values()) {
    for (const imported of module.imports) {
      if (imported.file === undefined) continue
      const target = modules.get(imported.specifier)
      if (target === undefined) throw new BundleError(`${imported.where}: unknown module "${imported.specifier}"`)
      for (const binding of imported.bindings) {
        if (binding.namespace) continue
        if (!target.exports.includes(binding.name)) {
          throw new BundleError(`${imported.where}: ${binding.name} is not exported by ${imported.specifier}`)
        }
      }
    }
  }
}

function emit(modules) {
  const ids = [...modules.keys()]
  const header = [
    '/**',
    ' * dsh-lyrics — browser half (GENERATED — do not edit).',
    ' *',
    ' * Built by scripts/build-client.mjs from these source modules:',
    ...ids.map(id => ` *   client/${id}.js`),
    ' *',
    ' * Edit the sources under client/, then run `node scripts/build-client.mjs`.',
    ' */',
    '',
  ].join('\n')
  const blocks = []
  for (const [id, module] of modules) {
    const body = module.body.split('\n').map(line => (line === '' ? '' : `      ${line}`)).join('\n')
    const assigned = module.exports.length > 0 ? `\n      Object.assign(exports, { ${module.exports.join(', ')} })` : ''
    blocks.push(`    modules.set('${id}', (exports) => {\n${body}${assigned}\n    })`)
  }
  const code = [
    'window.__ModuleLoader__.load({',
    `  id: '${PACKAGE_ID}',`,
    '  factory(require) {',
    '    const modules = new Map()',
    '    const cache = new Map()',
    '    const evaluating = new Set()',
    '    function __require(id) {',
    '      const body = modules.get(id)',
    '      if (body === undefined) return require(id)',
    "      if (evaluating.has(id)) throw new Error('dsh-lyrics: circular import ' + JSON.stringify(id))",
    '      const cached = cache.get(id)',
    '      if (cached !== undefined) return cached',
    '      const exports = {}',
    '      cache.set(id, exports)',
    '      evaluating.add(id)',
    '      try {',
    '        body(exports)',
    '      } finally {',
    '        evaluating.delete(id)',
    '      }',
    '      return exports',
    '    }',
    ...blocks,
    "    return __require('index')",
    '  },',
    '})',
    '',
  ].join('\n')
  return `${header}${code}`
}

/**
 * Build client.js from client/*.js.
 * @returns {{modules: number, bytes: number, path: string}} build facts.
 */
export function build() {
  const modules = collectModules()
  verifyImports(modules)
  const source = emit(modules)
  // Syntax-check the artifact itself: duplicate declarations and stray ESM syntax fail here.
  new vm.Script(source, { filename: OUTPUT })
  writeFileSync(OUTPUT, source)
  return { modules: modules.size, bytes: Buffer.byteLength(source), path: OUTPUT }
}

const invokedDirectly = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (invokedDirectly) {
  const result = build()
  console.log(`client.js: ${result.modules} modules, ${result.bytes} bytes`)
}
