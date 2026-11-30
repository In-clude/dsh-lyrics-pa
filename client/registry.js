// @ts-check
/**
 * dsh-lyrics — browser half, registry: one live voice engine per Session, shared by the
 * start-screen button and the composer presence.
 *
 * The blank New Session screen and the docked conversation show two different seats for
 * the same voice loop: the first utterance turns the blank draft into an active
 * conversation, which swaps the hero button for the docked presence. A short grace
 * window lets the incoming seat adopt the running engine, so the microphone, the host
 * voice mode, and the in-flight turn survive that hand-off instead of being torn down
 * and re-requested.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. This module imports nothing at runtime so the registry
 * can be unit-tested without the browser module table.
 */

/** @typedef {import('./engine.js').VoiceEngine} VoiceEngine */
/** @typedef {import('./types.js').Snapshot} Snapshot */

/** How long an engine nobody is bound to survives before it is destroyed. */
export const DESTROY_GRACE_MS = 1500

/**
 * One Session's shared engine and the seats currently bound to it.
 * @typedef {object} RegistryEntry
 * @property {VoiceEngine} engine
 * @property {Set<(snapshot: Snapshot) => void>} listeners
 * @property {number} users
 * @property {ReturnType<typeof setTimeout> | null} timer
 */

/**
 * Create an engine registry. The Session page uses the module-level instance below;
 * tests create their own with a short grace window.
 * @param {number} [graceMs] milliseconds an unbound engine survives, defaults to DESTROY_GRACE_MS.
 * @returns {{
 *   acquire: (
 *     sessionId: string,
 *     create: (broadcast: (snapshot: Snapshot) => void) => VoiceEngine,
 *     listener: (snapshot: Snapshot) => void,
 *   ) => { engine: VoiceEngine, created: boolean },
 *   release: (sessionId: string, listener: (snapshot: Snapshot) => void) => void,
 *   has: (sessionId: string) => boolean,
 *   size: () => number,
 * }}
 */
export function createEngineRegistry(graceMs = DESTROY_GRACE_MS) {
  /** @type {Map<string, RegistryEntry>} */
  const entries = new Map()

  return {
    acquire(sessionId, create, listener) {
      let entry = entries.get(sessionId)
      let created = false
      if (entry === undefined) {
        /** @type {Set<(snapshot: Snapshot) => void>} */
        const listeners = new Set()
        const engine = create((snapshot) => {
          for (const notify of [...listeners]) {
            try { notify(snapshot) } catch (_unavailable) { /* one seat's failure never stops the engine */ }
          }
        })
        entry = { engine, listeners, users: 0, timer: null }
        entries.set(sessionId, entry)
        created = true
      }
      if (entry.timer !== null) {
        clearTimeout(entry.timer)
        entry.timer = null
      }
      entry.users += 1
      entry.listeners.add(listener)
      try { listener(entry.engine.snapshot()) } catch (_unavailable) { /* a seat that cannot render the snapshot still owns no engine change */ }
      return { engine: entry.engine, created }
    },

    release(sessionId, listener) {
      const entry = entries.get(sessionId)
      if (entry === undefined) return
      entry.listeners.delete(listener)
      entry.users = Math.max(0, entry.users - 1)
      if (entry.users > 0) return
      entry.timer = setTimeout(() => {
        entry.timer = null
        entries.delete(sessionId)
        void entry.engine.destroy()
      }, Math.max(0, graceMs))
    },

    has(sessionId) {
      return entries.has(sessionId)
    },

    size() {
      return entries.size
    },
  }
}

/** The page's registry: one per browser half, not per component. */
export const engineRegistry = createEngineRegistry()
