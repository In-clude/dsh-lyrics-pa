import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NS, DICT } from '../client/dict.js'

test('zh and en dictionaries expose the same keys', () => {
  const zh = Object.keys(DICT.zh).sort()
  const en = Object.keys(DICT.en).sort()
  assert.deepEqual(zh, en)
})

test('the locale namespace matches the plugin locale files', () => {
  assert.equal(NS, 'lyrics')
  for (const language of ['zh', 'en']) {
    const file = JSON.parse(readFileSync(new URL(`../locale/${language}.json`, import.meta.url), 'utf8'))
    assert.equal(file.meta.title, 'Lyrics')
    assert.equal(typeof file.meta.description, 'string')
    assert.ok(file.meta.description.length > 10)
  }
})
