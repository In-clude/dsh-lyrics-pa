/**
 * dsh-lyrics — browser half, store: one observable store for settings, service status, latency, and self-test.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import * as React from 'react'
import { loadSettings, normalizeSettings, saveSettings } from './settings.js'

export function createStore() {
  let snapshot = {
    settings: loadSettings(),
    status: null,
    selftest: null,
    latency: { asr: 0, firstText: 0, firstSpeech: 0 },
  }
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

export function useStore(store) {
  return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
