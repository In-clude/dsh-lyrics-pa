import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The type gate: `node --test` runs the same two `checkJs`/`tsc` programs the
 * `typecheck` script runs, through the TypeScript compiler API instead of a
 * child process. A type error therefore fails the suite, not just a separate
 * command nobody remembers to run.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONFIGS = ['tsconfig.json', 'tsconfig.host.json']

const ts = await import('typescript').then(module => module.default).catch(() => undefined)

function diagnosticsFor(configFile) {
  const configPath = join(root, configFile)
  const read = ts.readConfigFile(configPath, ts.sys.readFile)
  if (read.error !== undefined) return [read.error]
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, root)
  const program = ts.createProgram(parsed.fileNames, parsed.options)
  return ts.getPreEmitDiagnostics(program)
}

function format(diagnostic) {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  if (diagnostic.file === undefined || diagnostic.start === undefined) return message
  const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
  return `${diagnostic.file.fileName}:${line + 1}:${character + 1} — ${message}`
}

for (const configFile of CONFIGS) {
  test(`type gate: ${configFile} reports no errors`, (t) => {
    if (ts === undefined) return t.skip('typescript is not installed; run npm install to enable the gate')
    const diagnostics = diagnosticsFor(configFile).map(format)
    assert.deepEqual(diagnostics, [], diagnostics.join('\n'))
  })
}
