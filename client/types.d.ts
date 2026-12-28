/**
 * Shared JSDoc typedefs for the dsh-lyrics browser half.
 *
 * These describe the shapes the client already produces and consumes: persisted
 * settings, the host status payload, the engine pair, the observable store, the
 * engine's action surface, and the speech/VAD constructor options. They are
 * documentation plus a `tsc --checkJs` gate only — the build strips nothing, and
 * no type information reaches the browser.
 *
 * Modules reference them as `import('./types.js').Name`; TypeScript resolves that
 * specifier to this declaration file.
 */

/** A voice-mode phase the presence can render. */
export type Phase =
  | 'off'
  | 'requesting'
  | 'arming'
  | 'listening'
  | 'speech'
  | 'transcribing'
  | 'submitting'
  | 'speaking'
  | 'paused'
  | 'idle'
  | 'error'

/** One face of the animated orb; the four canonical voice states. */
export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking'

/** The orb's activity tone: live, dormant while voice mode is off, or alert. */
export type OrbMood = 'live' | 'dormant' | 'alert'

/** Constructor input for `OrbRenderer`; every field is optional. */
export interface OrbOptions {
  size?: number
  state?: OrbState
  mood?: OrbMood
  level?: number
  /** Synthesize the level instead of reading it from the microphone. */
  demo?: boolean
}

/** One concrete engine, or `none` when nothing can serve the request. */
export type EngineKind = 'deepseek' | 'sensevoice' | 'system' | 'none'

/** The ASR/TTS pair the engine policy selected. */
export interface EngineChoice {
  asr: EngineKind
  tts: 'deepseek' | 'system'
}

/** Settings persisted in localStorage under `dsh.lyrics.settings.v1`. */
export interface Settings {
  asrEngine: 'auto' | 'deepseek' | 'sensevoice'
  ttsEngine: 'auto' | 'deepseek' | 'system'
  deepseekVoice: 'stella' | 'tide'
  systemVoice: string
  rate: number
  language: 'auto' | 'zh' | 'en' | 'yue' | 'ja' | 'ko'
  handsFree: boolean
  speakMode: 'stream' | 'final'
  bargeIn: boolean
  bargeSensitivity: 'low' | 'medium' | 'high'
  /** Whether the Lyrics conversation view is registered; defaults on. */
  advancedMode: boolean
  /** Whether entering the Lyrics view starts voice mode; defaults off. */
  autoStartVoice: boolean
  /** Custom voice-mode guidance; empty means the host default applies. */
  prompt: string
}

/** A partial settings update: the store, the settings page, and the engine accept one. */
export type SettingsPatch = Partial<Settings>

/**
 * The `/api/lyrics` shapes are shared with the host half; re-export the two this
 * client touches so `import('./types.js').EngineStatus` keeps working unchanged.
 */
export type { EngineStatus, VoiceOption } from '../types/api.js'

/** Per-turn latency numbers shown in the settings page. */
export interface Latency {
  asr: number
  firstText: number
  firstSpeech: number
}

/** The settings page self-test row. */
export type SelftestState =
  | { status: 'running' }
  | { status: 'ok', text: string, latencyMs: number }
  | { status: 'error', message: string }

/** Everything the presence renders: the engine's single snapshot. */
export interface Snapshot {
  phase: Phase
  enabled: boolean
  error: string
  notice: string
  level: number
  running: boolean
  pending: number
  status: EngineStatus | null
  engines: EngineChoice
  settings: Settings
  latency: Latency
  selftest: SelftestState | null
  fallback: boolean
  speaking: boolean
  interrupted: boolean
}

/** One text-bearing content block inside a voice chat node. */
export interface ChatBlock {
  kind?: string
  type?: string
  text?: string
}

/** One normalized message node from the chat projection the engine reads. */
export interface ChatNode {
  key?: string
  kind?: string
  turn: number
  step: number
  /** Host event time in epoch ms; user and steering messages carry it. */
  time?: number
  content?: readonly ChatBlock[]
  blocks?: readonly ChatBlock[]
}

/** The compact chat projection handed to the engine on every update. */
export interface ChatSnapshot {
  partial?: ChatNode
  nodes: readonly ChatNode[]
}

/** The observable state `createStore` holds. */
export interface StoreSnapshot {
  settings: Settings
  status: EngineStatus | null
  selftest: SelftestState | null
  latency: Latency
  /** Sessions currently showing the Lyrics view, so the composer dock can hide. */
  lyricsViewSessions: readonly string[]
}

/** The store the presence and the engine share. */
export interface Store {
  getSnapshot(): StoreSnapshot
  subscribe(listener: () => void): () => void
  set(patch: Partial<StoreSnapshot>): void
  patchSettings(patch: SettingsPatch): void
}

/** A host command or voice-mode outcome. */
export interface VoiceModeResult {
  ok: boolean
  reason?: string
}

/** The remote speech service the actions read for local recognition. */
export interface SpeechRemote {
  transcribe(
    input: { audioBase64: string, providerId: string, language: string },
    signal?: AbortSignal,
  ): Promise<{ ok: boolean, value?: { text?: string } | null, error?: { message?: string } }>
}

/** The remote command service used to toggle the host voice-mode section. */
export interface CommandsRemote {
  execute(
    sessionId: string,
    text: string,
    args: string[],
  ): Promise<{ ok: boolean, value?: unknown, error?: { message?: string } }>
}

/** What `VoiceEngine` needs from `createActions`. */
export interface EngineActions {
  hasSpeech(): boolean
  transcribeLocal(audioBase64: string, language: string, signal?: AbortSignal): Promise<{ text?: string } | null | undefined>
  setVoiceMode(sessionId: string, enabled: boolean): Promise<VoiceModeResult>
  /**
   * Route one failure or degradation message into the conversation as a
   * log-only `voice` command row; resolves to whether the row was accepted.
   */
  report(sessionId: string, text: string): Promise<boolean>
  refreshStatus(sessionId: string): Promise<EngineStatus | null>
  runSelfTest(): Promise<void>
}

/** Outcome of writing the custom voice-mode guidance to the host. */
export interface PromptSave {
  ok: boolean
  message?: string
}

/** The full action surface `createActions` returns and the slot injects. */
export interface PluginActions extends EngineActions {
  store: Store
  updateSettings(patch: SettingsPatch): void
  savePrompt(text: string): Promise<PromptSave>
  onConnectionReset(listener: () => void): () => void
}

/** Constructor input for `VoiceEngine`. */
export interface EngineOptions {
  actions: EngineActions
  store: Store
  sessionId: string
  submitText(text: string): void
  onState(snapshot: Snapshot): void
  translate?: TranslateFn
  /**
   * Whether the Session had no turns when this engine started (the start
   * screen). A blank Session never has late-loaded history to adopt, so its
   * first turn must be spoken like any later one.
   */
  blankSession?: boolean
  /**
   * How long one transient dock hint stays before the phase copy returns;
   * defaults to 4000 ms.
   */
  hintMs?: number
}

/** The `t(key)` callback the UI and the engine share. */
export type TranslateFn = (key: string) => string

/** Constructor input for `Speaker`. */
export interface SpeakerOptions {
  engine: 'deepseek' | 'system'
  getSettings(): Settings
  fetchSpeech(text: string): Promise<Blob>
  onActive?(active: boolean): void
  onError?(error: Error): void
}

/** One queued sentence; `url` is cached once the WAV is prefetched. */
export interface SpeakerItem {
  text: string
  url?: string
}

/** Constructor input for `VadState`. */
export interface VadOptions {
  silenceMs?: number
  maxSpeechMs?: number
  threshold?: number
}

/** Constructor input for `Microphone`. */
export interface MicrophoneOptions {
  onFrame(samples: Float32Array, sampleRate: number): void
  onLost?(): void
}

/** The locale dictionaries registered through the Client locale service. */
export interface LocaleDict {
  zh: Record<string, string>
  en: Record<string, string>
}

/** Slot registration options accepted by `ctx.slots.register`. */
export interface SlotRegistration {
  name: string
  id: string
  order?: number
  label?: string
  locale?: string
  inject?: () => unknown
}

/** The scope handed to `ctx.inject` callbacks. */
export interface InjectedScope {
  effect(factory: () => unknown): unknown
  on(event: string, listener: (...args: any[]) => void): (() => void) | void
  remote: { speech?: SpeechRemote, commands?: CommandsRemote }
}

/** The Cordis-style client context this plugin receives; services stay loose. */
export interface PluginContext {
  effect(factory: () => unknown): unknown
  on(event: string, listener: (...args: any[]) => void): (() => void) | void
  inject(names: string[], callback: (scope: InjectedScope) => void): void
  locale: { register(namespace: string, dict: LocaleDict): unknown }
  slots: {
    inject(slot: string, callback: () => unknown): void
    register(options: SlotRegistration, component: unknown): () => void
  }
}
