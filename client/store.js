// @ts-check
/**
 * dsh-lyrics — browser half, store: one observable store for settings, service status, latency, and self-test.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import * as React from 'react'
import { loadSettings, normalizeSettings, saveSettings } from './settings.js'

/** @typedef {import('./types.js').Store} Store */
/** @typedef {import('./types.js').StoreSnapshot} StoreSnapshot */

/**
 * Create the shared store: settings, host status, self-test, and latency.
 * @returns {Store}
 */
export function createStore() {
  /** @type {StoreSnapshot} */
  let snapshot = {
    settings: loadSettings(),
    status: null,
    selftest: null,
    latency: { asr: 0, firstText: 0, firstSpeech: 0 },
    lyricsViewSessions: [],
  }
  /** @type {Set<() => void>} */
  const listeners = new Set()
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(patch) {
      snapshot = { ...snapshot, ...patch }
      for (const listener of [...listeners]) listener()
    },
    patchSettings(patch) {
      const settings = normalizeSettings({ ...snapshot.settings, ...patch })
      saveSettings(settings)
      this.set({ settings })
    },
  }
}

/**
 * Subscribe a component to the store snapshot.
 * @param {Store} store
 * @returns {StoreSnapshot}
 */
export function useStore(store) {
  return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
