// @ts-check
/**
 * dsh-lyrics — browser half, ui: the React surface — composer-dock presence, settings section, and section icon.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import * as React from 'react'
import { DICT } from './dict.js'
import { normalizeSettings } from './settings.js'
import { VoiceEngine } from './engine.js'
import { engineRegistry } from './registry.js'
import { useStore } from './store.js'

/** @typedef {import('./types.js').EngineActions} EngineActions */
/** @typedef {import('./types.js').EngineStatus} EngineStatus */
/** @typedef {import('./types.js').SettingsPatch} SettingsPatch */
/** @typedef {import('./types.js').Snapshot} Snapshot */
/** @typedef {import('./types.js').Store} Store */
/** @typedef {import('./types.js').TranslateFn} TranslateFn */

/**
 * Props a voice seat receives: the start-screen chip (`conversation.hero.options`)
 * and the composer presence (`conversation.composer.dock`) get the same standard
 * Session props plus the plugin's injected actions.
 * @typedef {object} PresenceProps
 * @property {string} sessionId
 * @property {Store} store
 * @property {{ setDraft: (text: string) => void, submit: () => void }} inputActions
 * @property {(selector: (snapshot: any) => any) => any} useChat
 * @property {(selector: (snapshot: any) => any) => any} useSession
 * @property {TranslateFn} [t]
 * @property {() => boolean} hasSpeech
 * @property {EngineActions['transcribeLocal']} transcribeLocal
 * @property {EngineActions['setVoiceMode']} setVoiceMode
 * @property {EngineActions['report']} report
 * @property {EngineActions['refreshStatus']} refreshStatus
 * @property {EngineActions['runSelfTest']} runSelfTest
 * @property {(listener: () => void) => (() => void)} [onConnectionReset]
 */

/**
 * Props the settings-section slot injects.
 * @typedef {object} SettingsProps
 * @property {Store} store
 * @property {TranslateFn} [t]
 * @property {(sessionId: string) => Promise<EngineStatus | null>} refreshStatus
 * @property {() => Promise<void>} runSelfTest
 * @property {(patch: SettingsPatch) => void} updateSettings
 * @property {(text: string) => Promise<{ ok: boolean, message?: string }>} savePrompt
 */

const h = React.createElement

/**
 * The idle snapshot the presence starts from.
 * @returns {Snapshot}
 */
export function initialSnapshot() {
  return {
    phase: 'off',
    enabled: false,
    error: '',
    notice: '',
    level: 0,
    running: false,
    pending: 0,
    status: null,
    engines: { asr: 'none', tts: 'system' },
    settings: normalizeSettings(undefined),
    latency: { asr: 0, firstText: 0, firstSpeech: 0 },
    selftest: null,
    fallback: false,
    speaking: false,
    interrupted: false,
  }
}

const STYLE = `
  .lyrics-root { display: flex; flex-direction: column; gap: 6px; padding: 2px 0 4px; font-size: 12px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }
  .lyrics-bar { display: flex; align-items: center; gap: 8px; min-height: 26px; }
  .lyrics-orb { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 50%; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); cursor: pointer; transition: border-color 180ms ease, transform 180ms ease, box-shadow 180ms ease; }
  .lyrics-orb:hover { border-color: var(--dsw-alias-border-l2); }
  .lyrics-orb[data-active="true"] { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
  .lyrics-orb[data-phase="speaking"] { animation: lyrics-breathe 2.6s ease-in-out infinite; }
  .lyrics-orb[data-phase="requesting"], .lyrics-orb[data-phase="arming"], .lyrics-orb[data-phase="transcribing"] { animation: lyrics-pulse 1.4s ease-in-out infinite; }
  .lyrics-wave { display: inline-flex; align-items: center; gap: 2px; height: 12px; }
  .lyrics-wave span { display: block; width: 2px; border-radius: 1px; background: currentColor; opacity: .7; transition: height 120ms linear; }
  .lyrics-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
  .lyrics-status { color: var(--dsw-alias-label-primary); white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .lyrics-status[data-hint="true"] { color: var(--dsw-alias-label-secondary); }
  .lyrics-swap { display: inline-flex; align-items: baseline; gap: 8px; min-width: 0; overflow: hidden; transition: opacity 170ms ease, transform 170ms ease; }
  .lyrics-swap[data-visible="false"] { opacity: 0; transform: translateY(2px); }
  .lyrics-meta { color: var(--dsw-alias-label-secondary); opacity: .8; white-space: nowrap; }
  .lyrics-level { width: 54px; height: 3px; border-radius: 2px; overflow: hidden; background: var(--dsw-alias-border-l1); }
  .lyrics-level i { display: block; height: 100%; background: var(--dsw-alias-brand-primary); transform-origin: left center; transition: transform 120ms linear; }
  .lyrics-spacer { flex: 1; }
  .lyrics-action { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; min-width: 28px; min-height: 28px; padding: 4px 8px; border-radius: 6px; cursor: pointer; }
  .lyrics-action-text { min-width: 0; width: auto; }
  .lyrics-action:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
  .lyrics-action:disabled { opacity: .45; cursor: default; }
  .lyrics-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 14px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); max-height: 42vh; overflow: auto; }
  .lyrics-panel-head { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--dsw-alias-label-primary); }
  .lyrics-settings { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px 16px; padding: 2px 0 10px; }
  .lyrics-settings-head { grid-column: 1 / -1; display: flex; align-items: baseline; justify-content: space-between; gap: 10px; color: var(--dsw-alias-label-primary); }
  .lyrics-field { display: flex; flex-direction: column; gap: 3px; }
  .lyrics-field > span { color: var(--dsw-alias-label-secondary); }
  .lyrics-field select, .lyrics-field input[type="range"] { width: 100%; }
  .lyrics-field textarea { width: 100%; min-height: 150px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 6px 8px; font-size: 11px; line-height: 1.5; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; resize: vertical; }
  .lyrics-prompt { grid-column: 1 / -1; }
  .lyrics-field select { border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 3px 6px; font-size: 12px; }
  .lyrics-check { display: flex; align-items: center; gap: 6px; flex-direction: row; }
  .lyrics-note { grid-column: 1 / -1; color: var(--dsw-alias-label-secondary); opacity: .75; font-size: 11px; }
  .lyrics-buttons { grid-column: 1 / -1; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .lyrics-button { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 7px; padding: 3px 10px; font-size: 12px; cursor: pointer; }
  .lyrics-button:hover { border-color: var(--dsw-alias-border-l2); }
  .lyrics-alert { color: var(--dsw-alias-state-error-primary); }
  .lyrics-hero { display: flex; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; }
  .lyrics-hero-button { display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background-color 180ms ease, color 180ms ease; }
  .lyrics-hero-button:hover { background: var(--dsw-alias-bg-layer-2); }
  .lyrics-hero-button[data-active="true"] { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
  .lyrics-hero-icon { display: inline-flex; flex: none; }
  .lyrics-hero-button[data-active="true"] .lyrics-hero-icon { animation: lyrics-breathe 2.6s ease-in-out infinite; }
  .lyrics-hero-button[data-phase="requesting"] .lyrics-hero-icon, .lyrics-hero-button[data-phase="arming"] .lyrics-hero-icon, .lyrics-hero-button[data-phase="transcribing"] .lyrics-hero-icon { animation: lyrics-pulse 1.4s ease-in-out infinite; }
  .lyrics-hero-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .lyrics-hero-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary); animation: lyrics-pulse 1.4s ease-in-out infinite; }
  .lyrics-hero-error { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-state-error-primary); font-size: 12px; }
  @keyframes lyrics-breathe { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.9); opacity: .65; } }
  @keyframes lyrics-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }
  @media (prefers-reduced-motion: reduce) {
    .lyrics-orb, .lyrics-orb[data-phase], .lyrics-hero-button[data-phase] .lyrics-hero-icon, .lyrics-hero-dot { animation: none; }
    .lyrics-swap { transition: none; }
  }
`

/**
 * Render a list of <option> elements through the locale.
 * @param {string[]} values
 * @param {TranslateFn} translate
 * @returns {any[]}
 */
function options(values, translate) {
  return values.map(value => h('option', { key: value, value }, translate(value)))
}

/**
 * The chat projection plus the Session facts a seat mirrors onto the engine.
 * @typedef {import('./types.js').ChatSnapshot & { running: boolean, pending: number, blank: boolean }} VoiceView
 */

/**
 * Bind one seat to the Session's shared engine: the first seat creates it, any
 * later seat adopts it, and the engine's chat/Session view stays current.
 * @param {PresenceProps} props
 * @param {VoiceView} view
 * @param {{ startScreen?: boolean }} [options] whether this seat is the blank New Session screen.
 * @returns {{ snap: Snapshot, engineRef: { current: VoiceEngine | null } }}
 */
function useVoice(props, view, options) {
  const { sessionId } = props
  const [snap, setSnap] = React.useState(initialSnapshot)
  /** @type {{ current: VoiceEngine | null }} */
  const engineRef = React.useRef(null)
  const translate = React.useCallback(
    (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
    [props.t],
  )
  const latest = React.useRef({ props, view, translate })
  latest.current = { props, view, translate }

  React.useEffect(() => {
    /** @param {Snapshot} next */
    const listener = (next) => { setSnap(next) }
    const acquired = engineRegistry.acquire(sessionId, (broadcast) => new VoiceEngine({
      sessionId,
      store: props.store,
      // The start screen can only mean a Session without turns, and its first
      // turn must be spoken rather than mistaken for late-loaded history.
      blankSession: options?.startScreen === true || latest.current.view.blank === true,
      actions: {
        hasSpeech: props.hasSpeech,
        transcribeLocal: props.transcribeLocal,
        setVoiceMode: props.setVoiceMode,
        report: props.report,
        refreshStatus: props.refreshStatus,
        runSelfTest: props.runSelfTest,
      },
      translate: (key) => latest.current.translate(key),
      submitText: (text) => {
        const actions = latest.current.props.inputActions
        actions.setDraft(text)
        actions.submit()
      },
      onState: broadcast,
    }), listener)
    engineRef.current = acquired.engine
    if (acquired.created) {
      const current = latest.current.view
      acquired.engine.init({ partial: current.partial, nodes: current.nodes })
      void acquired.engine.cleanupStaleMode()
    }
    const offReset = props.onConnectionReset?.(() => { void acquired.engine.rearm() })
    return () => {
      offReset?.()
      engineRef.current = null
      engineRegistry.release(sessionId, listener)
    }
    // The Session owns the engine; the registry hands it between seats.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId])

  React.useEffect(() => {
    engineRef.current?.onSession({ running: view.running, pending: view.pending })
  }, [view.running, view.pending])

  React.useEffect(() => {
    engineRef.current?.onChat({ partial: view.partial, nodes: view.nodes })
  }, [view.partial, view.nodes])

  React.useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) void engineRef.current?.suspend()
      else void engineRef.current?.resume()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  React.useEffect(() => {
    /** @param {KeyboardEvent} event */
    const onKey = (event) => {
      if (event.key === 'Escape') engineRef.current?.stopSpeaking()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return { snap, engineRef }
}

/**
 * Start, continue, or close the shared engine from whichever seat is showing.
 * @param {{ current: VoiceEngine | null }} engineRef
 * @param {Snapshot} snap
 * @returns {void}
 */
function toggleVoice(engineRef, snap) {
  const engine = engineRef.current
  if (engine === null) return
  if (!snap.enabled) { void engine.enable(); return }
  if (snap.phase === 'idle') { void engine.resume(); return }
  void engine.disable()
}

/** The desktop microphone glyph of the start-screen chip. */
const MIC_ICON = h('svg', {
  viewBox: '0 0 24 24',
  width: 16,
  height: 16,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  'aria-hidden': 'true',
},
h('rect', { x: 9, y: 3.5, width: 6, height: 10, rx: 3 }),
h('path', { d: 'M5.5 11.5a6.5 6.5 0 0 0 13 0', strokeLinecap: 'round' }),
h('path', { d: 'M12 18v3', strokeLinecap: 'round' }))

/**
 * The start-screen chip: the same voice loop as the docked presence, compact
 * enough to share the New Session row with the workspace and preset chips.
 * @param {PresenceProps} props
 * @returns {any}
 */
export function LyricsHeroButton(props) {
  const { useChat, useSession } = props
  const partial = useChat(snapshot => snapshot.legacy.partial)
  const nodes = useChat(snapshot => snapshot.legacy.nodes)
  const running = useSession(snapshot => snapshot.running)
  const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
  const blank = useSession(snapshot => snapshot.blank)
  const translate = React.useCallback(
    (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
    [props.t],
  )
  const { snap, engineRef } = useVoice(props, { partial, nodes, running, pending, blank }, { startScreen: true })
  const active = snap.enabled
  const phase = snap.phase
  const label = active ? translate('phase.' + phase) : translate('open')
  const title = !active ? translate('startLabel') : (phase === 'idle' ? translate('continue') : translate('close'))

  return h('div', { className: 'lyrics-hero' },
    h('button', {
      type: 'button',
      className: 'lyrics-hero-button',
      'data-active': String(active),
      'data-phase': phase,
      'aria-pressed': active,
      'aria-label': title,
      title,
      onClick: () => toggleVoice(engineRef, snap),
    },
    h('span', { className: 'lyrics-hero-icon' }, MIC_ICON),
    h('span', { className: 'lyrics-hero-label' }, label),
    ),
    active ? h('span', { className: 'lyrics-hero-dot', 'aria-hidden': 'true' }) : null,
    snap.error !== '' ? h('span', { className: 'lyrics-hero-error', role: 'alert', title: snap.error }, snap.error) : null,
  )
}

/**
 * Crossfade one piece of dock copy: the visible copy fades out, the pending one
 * fades in, and returning to the copy already shown cancels the pending swap.
 * The bar keeps one line and its width instead of growing a second row.
 * @param {{ key: string, text: string, tagline: string, hint: boolean }} value
 * @returns {{ shown: { key: string, text: string, tagline: string, hint: boolean }, visible: boolean }}
 */
function useSwap(value) {
  const [shown, setShown] = React.useState(value)
  const [visible, setVisible] = React.useState(true)
  const key = value.key
  React.useEffect(() => {
    if (key === shown.key) {
      setVisible(true)
      return undefined
    }
    setVisible(false)
    const timer = setTimeout(() => {
      setShown(value)
      setVisible(true)
    }, 140)
    return () => clearTimeout(timer)
  }, [key, shown])
  return { shown, visible }
}

/**
 * The dock's copy area: the phase phrase with the Lyrics tagline while idle, or
 * one transient hint in their place, swapped with a crossfade and truncated to
 * the bar's width.
 * @param {{ label: string, tagline: string, hint: string }} props
 * @returns {any}
 */
function LyricsStatus(props) {
  const hint = props.hint
  const target = hint !== ''
    ? { key: 'hint:' + hint, text: hint, tagline: '', hint: true }
    : { key: 'label:' + props.label, text: props.label, tagline: props.tagline, hint: false }
  const { shown, visible } = useSwap(target)
  return h('span', { className: 'lyrics-swap', 'data-visible': String(visible) },
    h('span', {
      className: 'lyrics-status',
      'data-hint': String(shown.hint),
      role: 'status',
      'aria-live': 'polite',
    }, shown.text),
    shown.tagline !== '' ? h('span', { className: 'lyrics-meta' }, shown.tagline) : null,
  )
}

/**
 * The composer-dock presence: the Session's voice state plus its full controls.
 * @param {PresenceProps} props
 * @returns {any}
 */
export function LyricsPresence(props) {
  const { useChat, useSession } = props
  const partial = useChat(snapshot => snapshot.legacy.partial)
  const nodes = useChat(snapshot => snapshot.legacy.nodes)
  const running = useSession(snapshot => snapshot.running)
  const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
  const blank = useSession(snapshot => snapshot.blank)
  const translate = React.useCallback(
    (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
    [props.t],
  )
  const { snap, engineRef } = useVoice(props, { partial, nodes, running, pending, blank })

  const phase = snap.phase
  const active = snap.enabled
  const phaseLabel = translate('phase.' + phase)
  const badge = running ? (pending > 0 ? translate('badge.queued') : translate('badge.thinking')) : ''
  const orbLabel = !active ? translate('startLabel') : (phase === 'idle' ? translate('continue') : translate('close'))

  const toggle = () => {
    const engine = engineRef.current
    if (engine === null) return
    if (!active) { void engine.enable(); return }
    if (phase === 'idle') { void engine.resume(); return }
    void engine.disable()
  }

  return h('div', { className: 'lyrics-root' },
    h('div', { className: 'lyrics-bar' },
      h('button', {
        type: 'button',
        className: 'lyrics-orb',
        'data-active': String(active),
        'data-phase': phase,
        'aria-pressed': active,
        'aria-label': orbLabel,
        title: orbLabel,
        onClick: toggle,
      }, h('span', { className: 'lyrics-wave' },
        h('span', { style: { height: 4 + Math.round(snap.level * 8) } }),
        h('span', { style: { height: 8 + Math.round(snap.level * 4) } }),
        h('span', { style: { height: 5 + Math.round(snap.level * 6) } }),
      )),
      h(LyricsStatus, {
        label: active ? phaseLabel : translate('open'),
        tagline: active ? '' : translate('tagline'),
        hint: snap.notice,
      }),
      active ? h('span', { className: 'lyrics-level', 'aria-hidden': 'true' }, h('i', { style: { transform: `scaleX(${snap.level})` } })) : null,
      badge !== '' ? h('span', { className: 'lyrics-meta' }, badge) : null,
      h('span', { className: 'lyrics-spacer' }),
      snap.speaking ? h('button', {
        type: 'button',
        className: 'lyrics-action',
        'aria-label': translate('stopSpeaking'),
        title: translate('stopSpeaking'),
        onClick: () => engineRef.current?.stopSpeaking(),
      }, '■') : null,
      snap.interrupted ? h('button', {
        type: 'button',
        className: 'lyrics-action lyrics-action-text',
        onClick: () => engineRef.current?.resumeSpeaking(),
      }, translate('resumeSpeaking')) : null,
    ),
    snap.error !== '' ? h('div', { className: 'lyrics-alert', role: 'alert' }, snap.error) : null,
  )
}
/**
 * Add the plugin stylesheet once; the returned disposer removes it.
 * @returns {() => void}
 */
export function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById('dsh-lyrics-style') !== null) return () => {}
  const element = document.createElement('style')
  element.id = 'dsh-lyrics-style'
  element.textContent = STYLE
  document.head.appendChild(element)
  return () => { element.remove() }
}
/**
 * The settings-section icon: a small waveform mark.
 * @param {{ size?: number | string }} props
 * @returns {any}
 */
export function LyricsSectionIcon(props) {
  const size = Number(props.size) > 0 ? Number(props.size) : 18
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    'aria-hidden': 'true',
  },
  h('circle', { cx: 12, cy: 12, r: 9, opacity: 0.5 }),
  h('path', { d: 'M8.4 13.4v-2.8M12 15.2V8.8M15.6 13.4v-2.8', strokeLinecap: 'round' }))
}

/**
 * The settings page: engines, voices, language, barge-in, and the self-test.
 * @param {SettingsProps} props
 * @returns {any}
 */
export function LyricsSettings(props) {
  const snap = useStore(props.store)
  const settings = snap.settings
  const [voices, setVoices] = React.useState([])
  /** @type {[string | null, (value: string | null) => void]} */
  const promptDraftState = React.useState(/** @type {string | null} */ (null))
  const [promptDraft, setPromptDraft] = promptDraftState
  const [promptNote, setPromptNote] = React.useState('')
  const translate = React.useCallback((key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)), [props.t])

  const promptDefault = snap.status?.prompt?.default ?? ''
  const effectivePrompt = settings.prompt !== '' ? settings.prompt : promptDefault
  const shownPrompt = promptDraft ?? effectivePrompt

  // A save (or a status refresh) replaces the source text: drop the local draft.
  React.useEffect(() => {
    setPromptDraft(null)
  }, [settings.prompt, promptDefault, setPromptDraft])

  /** @param {string} text */
  const savePrompt = (text) => {
    setPromptNote('')
    void (async () => {
      const result = await props.savePrompt(text)
      if (!result.ok) {
        setPromptNote(translate('settings.promptFailed') + '：' + (result.message ?? ''))
        return
      }
      setPromptDraft(null)
      setPromptNote(translate('settings.promptSaved'))
    })()
  }

  React.useEffect(() => {
    void props.refreshStatus('')
    // The settings page has no Session; the host reports the default route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    const update = () => {
      try { setVoices(window.speechSynthesis?.getVoices?.() ?? []) } catch (_unavailable) { setVoices([]) }
    }
    update()
    if (typeof window !== 'undefined' && window.speechSynthesis !== undefined) {
      window.speechSynthesis.addEventListener?.('voiceschanged', update)
      return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', update)
    }
    return undefined
  }, [])

  /** @param {SettingsPatch} patch */
  const update = (patch) => props.updateSettings(patch)
  const systemVoices = voices.filter((/** @type {any} */ voice) => {
    if (typeof voice.lang !== 'string') return false
    const wanted = settings.language === 'auto' || settings.language === 'yue' ? 'zh' : settings.language
    return voice.lang.toLowerCase().startsWith(wanted)
  })
  const onlineReason = snap.status?.tts?.deepseek?.reason
  const onlineState = snap.status === null
    ? '—'
    : (snap.status.tts.deepseek.available
        ? translate('settings.onlineReady')
        : translate('settings.onlineMissing') + (onlineReason === 'no-credential'
            ? '（' + translate('settings.noCredential') + '）'
            : (onlineReason === 'account-token-rejected' ? '（' + translate('settings.accountRejected') + '）' : '')))
  const localState = snap.status === null
    ? '—'
    : (snap.status.local.sensevoice ? translate('settings.localReady') : translate('settings.localMissing'))

  return h('div', { className: 'lyrics-settings' },
    h('div', { className: 'lyrics-settings-head' },
      h('strong', null, translate('settings.title')),
      h('span', { className: 'lyrics-meta' }, onlineState + ' · ' + localState),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.asr')),
      h('select', {
        value: settings.asrEngine,
        onChange: (event) => update({ asrEngine: event.target.value }),
      }, options(['auto', 'deepseek', 'sensevoice'], (value) => translate(value === 'auto' ? 'settings.auto' : (value === 'deepseek' ? 'settings.deepseek' : 'settings.sensevoice')))),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.tts')),
      h('select', {
        value: settings.ttsEngine,
        onChange: (event) => update({ ttsEngine: event.target.value }),
      }, options(['auto', 'deepseek', 'system'], (value) => translate(value === 'auto' ? 'settings.auto' : (value === 'deepseek' ? 'settings.deepseek' : 'settings.system')))),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.voice')),
      h('select', {
        value: settings.deepseekVoice,
        onChange: (event) => update({ deepseekVoice: event.target.value }),
      }, options(['stella', 'tide'], (value) => translate(value === 'stella' ? 'settings.stella' : 'settings.tide'))),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.systemVoice')),
      h('select', {
        value: settings.systemVoice,
        onChange: (event) => update({ systemVoice: event.target.value }),
      },
      h('option', { value: '' }, translate('settings.systemVoiceAuto')),
      systemVoices.map((/** @type {any} */ voice) => h('option', { key: voice.voiceURI, value: voice.voiceURI }, voice.name)),
      ),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.rate') + ' ' + settings.rate.toFixed(2)),
      h('input', {
        type: 'range', min: '0.8', max: '1.3', step: '0.05',
        value: String(settings.rate),
        onChange: (event) => update({ rate: Number(event.target.value) }),
      }),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.language')),
      h('select', {
        value: settings.language,
        onChange: (event) => update({ language: event.target.value }),
      }, options(['auto', 'zh', 'en', 'yue', 'ja', 'ko'], (value) => translate('settings.lang.' + value))),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.speakMode')),
      h('select', {
        value: settings.speakMode,
        onChange: (event) => update({ speakMode: event.target.value }),
      }, options(['stream', 'final'], (value) => translate(value === 'stream' ? 'settings.stream' : 'settings.final'))),
    ),
    h('label', { className: 'lyrics-field' }, h('span', null, translate('settings.sensitivity')),
      h('select', {
        value: settings.bargeSensitivity,
        onChange: (event) => update({ bargeSensitivity: event.target.value }),
      }, options(['low', 'medium', 'high'], (value) => translate(value === 'low' ? 'settings.low' : (value === 'high' ? 'settings.high' : 'settings.medium')))),
    ),
    h('label', { className: 'lyrics-field lyrics-check' },
      h('input', { type: 'checkbox', checked: settings.bargeIn, onChange: (event) => update({ bargeIn: event.target.checked }) }),
      h('span', null, translate('settings.bargeIn')),
    ),
    h('label', { className: 'lyrics-field lyrics-check' },
      h('input', { type: 'checkbox', checked: settings.handsFree, onChange: (event) => update({ handsFree: event.target.checked }) }),
      h('span', null, translate('settings.handsFree')),
    ),
    h('label', { className: 'lyrics-field lyrics-prompt' },
      h('span', null, translate('settings.prompt')),
      h('textarea', {
        rows: 9,
        spellCheck: false,
        value: shownPrompt,
        placeholder: translate('settings.promptUnavailable'),
        onChange: (event) => {
          setPromptDraft(event.target.value)
          if (promptNote !== '') setPromptNote('')
        },
      }),
    ),
    h('div', { className: 'lyrics-buttons' },
      h('button', { type: 'button', className: 'lyrics-button', onClick: () => savePrompt(shownPrompt === promptDefault ? '' : shownPrompt) }, translate('settings.promptSave')),
      h('button', { type: 'button', className: 'lyrics-button', onClick: () => savePrompt('') }, translate('settings.promptReset')),
      h('span', { className: 'lyrics-meta' }, settings.prompt === '' ? translate('settings.promptUsingDefault') : translate('settings.promptCustom')),
      promptNote !== '' ? h('span', { className: 'lyrics-meta', role: 'status' }, promptNote) : null,
    ),
    h('div', { className: 'lyrics-note' }, translate('settings.promptHint')),
    h('div', { className: 'lyrics-buttons' },
      h('button', { type: 'button', className: 'lyrics-button', disabled: snap.selftest?.status === 'running', onClick: () => void props.runSelfTest() }, snap.selftest?.status === 'running' ? translate('settings.testing') : translate('settings.selftest')),
      h('button', { type: 'button', className: 'lyrics-button', onClick: () => void props.refreshStatus('') }, translate('settings.refresh')),
    ),
    snap.selftest?.status === 'ok' ? h('div', { className: 'lyrics-note' }, translate('settings.selftestOk') + '：' + snap.selftest.text + '（' + snap.selftest.latencyMs + 'ms）') : null,
    snap.selftest?.status === 'error' ? h('div', { className: 'lyrics-alert' }, translate('settings.selftestFail') + '：' + snap.selftest.message) : null,
    h('div', { className: 'lyrics-note' }, translate('settings.selftestCost')),
    h('div', { className: 'lyrics-note' },
      translate('settings.latency') + '：ASR ' + snap.latency.asr + 'ms · '
      + translate('settings.firstText') + ' ' + snap.latency.firstText + 'ms · '
      + translate('settings.firstAudio') + ' ' + snap.latency.firstSpeech + 'ms',
    ),
    h('div', { className: 'lyrics-note' }, translate('settings.note')),
    h('div', { className: 'lyrics-note' }, translate('settings.billing')),
  )
}
