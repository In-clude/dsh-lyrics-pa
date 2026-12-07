// @ts-check
/**
 * dsh-lyrics — browser half, view: the Lyrics conversation view.
 *
 * The view keeps the orb as the only process signal: reasoning, tool calls, and
 * every other Agent step stay out of the record. The standard composer remains
 * below, and the transcript is the compact user/assistant projection from
 * `transcript.js`.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import * as React from 'react'
import { DICT } from './dict.js'
import { orbStateOf } from './orb.js'
import { VoiceOrb } from './orbview.js'
import { compactTranscript } from './transcript.js'
import { newestSubmissionPlacement, toggleVoice, useVoice } from './ui.js'

/** @typedef {import('./types.js').EngineActions} EngineActions */
/** @typedef {import('./types.js').Store} Store */
/** @typedef {import('./types.js').TranslateFn} TranslateFn */

/**
 * The standard Session props and injected actions this view reads. The slot
 * owner passes more (view focus callbacks and chat helpers), which are unused.
 * @typedef {object} LyricsViewProps
 * @property {string} sessionId
 * @property {Store} store
 * @property {(selector: (snapshot: any) => any) => any} useChat
 * @property {(selector: (snapshot: any) => any) => any} useSession
 * @property {{ setDraft: (text: string) => void, submit: () => void }} inputActions
 * @property {TranslateFn} [t]
 * @property {() => boolean} hasSpeech
 * @property {EngineActions['transcribeLocal']} transcribeLocal
 * @property {EngineActions['setVoiceMode']} setVoiceMode
 * @property {EngineActions['report']} report
 * @property {EngineActions['refreshStatus']} refreshStatus
 * @property {EngineActions['runSelfTest']} runSelfTest
 * @property {(listener: () => void) => (() => void)} [onConnectionReset]
 */

const h = React.createElement

/** How close to the floor the reader must be before new rows follow. */
const STICK_SLACK_PX = 24

/**
 * The Lyrics view: one persistent orb and a quarter-height, process-free record.
 * @param {LyricsViewProps} props
 * @returns {any}
 */
export function LyricsView(props) {
  const { useChat, useSession, sessionId, store } = props
  const partial = useChat(snapshot => snapshot.legacy.partial)
  const nodes = useChat(snapshot => snapshot.legacy.nodes)
  const running = useSession(snapshot => snapshot.running)
  const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
  const placement = useSession(newestSubmissionPlacement)
  const blank = useSession(snapshot => snapshot.blank)
  const translate = React.useCallback(
    (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
    [props.t],
  )
  const { snap, engineRef } = useVoice(props, { partial, nodes, running, pending, placement, blank })

  // Entering the view arms voice once, and only when the "start voice when
  // opening the view" setting is on. enable() and resume() are idempotent, so
  // the 240 ms overlap with the dock seat cannot double-start the microphone.
  const opened = React.useRef(false)
  React.useEffect(() => {
    if (opened.current) return undefined
    opened.current = true
    const engine = engineRef.current
    if (engine === null) return undefined
    const current = engine.snapshot()
    if (!current.enabled) {
      // Off by default: the view shows the orb and waits for a click.
      if (store.getSnapshot().settings.autoStartVoice !== true) return undefined
      void engine.enable()
    } else if (current.phase === 'idle') void engine.resume()
    return undefined
  }, [engineRef, store])

  // The composer dock reads this set to fade its own orb out for this Session.
  React.useLayoutEffect(() => {
    const current = store.getSnapshot().lyricsViewSessions
    if (!current.includes(sessionId)) store.set({ lyricsViewSessions: [...current, sessionId] })
    return () => {
      store.set({
        lyricsViewSessions: store.getSnapshot().lyricsViewSessions.filter(id => id !== sessionId),
      })
    }
  }, [store, sessionId])

  const entries = React.useMemo(() => compactTranscript(nodes, partial), [nodes, partial])
  const logRef = React.useRef(null)
  const stick = React.useRef(true)
  React.useEffect(() => {
    const element = logRef.current
    if (element !== null && stick.current) element.scrollTop = element.scrollHeight
  }, [entries])

  const active = snap.enabled
  const phase = snap.phase
  const orbState = orbStateOf(phase, running)
  const mood = snap.error !== '' ? 'alert' : 'live'
  const orbLabel = !active
    ? translate('startLabel')
    : (phase === 'idle' ? translate('continue') : translate('close'))

  return h('div', {
    className: 'lyrics-view',
    'data-lyrics-view': '',
    'data-conversation-composer-overlay': '',
  },
  h('div', { className: 'lyrics-view-stage' },
    h('button', {
      type: 'button',
      className: 'lyrics-view-orb',
      'data-phase': phase,
      'aria-pressed': active,
      'aria-label': orbLabel,
      title: orbLabel,
      onClick: () => toggleVoice(engineRef, snap),
    }, h(VoiceOrb, { size: 320, state: orbState, mood, level: snap.level })),
    snap.error !== '' ? h('div', { className: 'lyrics-view-error', role: 'alert' }, snap.error) : null,
    h('div', {
      className: 'lyrics-view-log',
      ref: logRef,
      role: 'log',
      'aria-live': 'off',
      'aria-label': translate('view.transcript'),
      onScroll: () => {
        const element = logRef.current
        if (element === null) return
        stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < STICK_SLACK_PX
      },
    }, entries.map(entry => h('div', {
      key: entry.key,
      className: 'lyrics-view-entry',
      'data-role': entry.role,
      'data-streaming': entry.streaming === true ? 'true' : undefined,
    }, h('span', { className: 'lyrics-view-entry-text' }, entry.text)))),
  ),
  )
}
