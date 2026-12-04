/**
 * dsh-lyrics — host half.
 *
 * Owns three things:
 * 1. a per-Session voice-mode prompt section plus its `/voice on|off|status`
 *    command (the only supported client -> host session-state channel); the
 *    section is registered only while some Session has voice mode on, so a
 *    closed voice mode leaves no prompt behind, and the settings page may push
 *    custom text for it at runtime;
 * 2. browser-facing DeepSeek ASR/TTS routes on the authenticated
 *    `ctx.connection.fetch` carrier, so the page never sees the API key;
 * 3. credential/route discovery used to decide whether those engines are
 *    immediately available.
 *
 * The emitted `index.js` is a bundle-free single file: the only import here is
 * type-only and is erased by the build, so a linked profile plugin loads
 * without the DSH installation's node_modules on its resolution path.
 *
 * @module @local/dsh-lyrics
 */

import type { ApiErrorBody, AsrResult, EngineStatus, PromptResult, PromptState, SelfTestResult } from '../types/api.js'

/** The two voices the DeepSeek TTS endpoint advertises. */
type VoiceId = 'stella' | 'tide'

/** Which audio endpoint failed upstream. */
type AudioKind = 'asr' | 'tts'

/** One resolved DeepSeek credential. */
interface Auth {
  kind: 'api-key' | 'account'
  token: string
}

/** The validated loader row config. */
interface LyricsConfig {
  section: string
  baseUrl: string
}

/** Mutable per-plugin facts shared by the routes, the command, and the section. */
interface HostState {
  /** Session ids whose model sees the voice-mode guidance. */
  active: Set<string>
  /** Set once an account grant token was rejected by the audio endpoints. */
  accountRejected: boolean
  /**
   * Withdraws the live `voice:policy` section. Defined only while at least one
   * Session has voice mode on, so a closed voice mode leaves no section behind.
   */
  removeSection?: () => void
  /**
   * Guidance text the settings page pushed for this process. Absent means the
   * loader/built-in default applies; the page re-pushes on connect because this
   * host-side copy is deliberately in-memory.
   */
  customPrompt?: string
}

/** Synthesized WAV bytes plus the upstream content type. */
interface AudioBytes {
  bytes: Uint8Array
  contentType: string
}

/** Context, config, state, and cancellation one audio call needs. */
interface AudioCallOptions {
  ctx: HostContext
  settings: LyricsConfig
  state: HostState
  signal: AbortSignal | undefined
}

/** A timeout-linked abort scope: `timedOut` explains a rejected fetch. */
interface AbortScope {
  signal: AbortSignal
  timedOut(): boolean
  dispose(): void
}

/** One options bag for the prompt section service. */
interface SectionOptions {
  name: string
  order: number
  interpolate: boolean
  text(context: { agent?: unknown } | null | undefined): string
}

/** The command service behind `ctx.inject(['commands'])`. */
interface CommandService {
  register(definition: CommandDefinition): void
}

/** One `/voice` row as the command service expects it. */
interface CommandDefinition {
  definitionId: string
  name: string
  description: string
  input: { hint: string }
  recordInput: boolean
  handler(input: { agent?: unknown; rawInput?: unknown }): { kind: 'success' | 'error'; text: string }
}

/** The authenticated fetch carrier behind `ctx.inject(['connection'])`. */
interface ConnectionService {
  fetch: { register(route: RouteRegistration): unknown }
}

/** One browser-facing route on the fetch carrier. */
interface RouteRegistration {
  path: string
  methods: string[]
  requestBody: 'buffered' | 'streaming'
  fetch(request: Request): Promise<Response>
}

/** The scope handed to an `ctx.inject` callback; only the members in use are typed. */
interface InjectionScope {
  effect(factory: () => unknown, label?: string): unknown
  commands?: CommandService
  connection?: ConnectionService
}

/**
 * The Cordis host context this plugin receives. `get` stays loose on purpose:
 * those service faces are version-dependent DSH internals, so each call site
 * narrows only the members it actually touches.
 */
interface HostContext {
  effect(factory: () => unknown, label?: string): unknown
  inject(names: string[], callback: (scope: InjectionScope) => void): void
  get(service: string): any
  systemPrompt: { section(options: SectionOptions): () => void }
}

export const name = 'dsh-lyrics'

/** The prompt section is this plugin's only required service; everything else is optional. */
export const inject = ['systemPrompt']

/** Credential reference the official DeepSeek route uses by default. */
const KEY_REF = 'DEEPSEEK_API_KEY'
const DEFAULT_BASE_URL = 'https://api.deepseek.com'
const MAX_TTS_CHARS = 10_000
const MAX_TTS_BODY_BYTES = 64 * 1024
const MAX_ASR_BYTES = 8 * 1024 * 1024
const MAX_PROMPT_CHARS = 12_000
const MAX_PROMPT_BYTES = 32 * 1024
const UPSTREAM_TIMEOUT_MS = 60_000
const SELFTEST_SENTENCE = '你好，这是一次语音测试。'

/** Voices advertised by the DeepSeek TTS endpoint. */
export const VOICES: readonly { readonly id: string; readonly name: string }[] = Object.freeze([
  { id: 'stella', name: '海星（女声）' },
  { id: 'tide', name: '暗潮（男声）' },
])

/** Default voice-mode guidance: spoken-first, an explicit detail separator, background-first work. */
export const DEFAULT_SECTION = `You are Lyrics, a warm and composed conversational partner speaking with the user by voice.
- The part before the separator is read aloud: keep it within 100 Chinese characters (roughly 60 words in another language), one or two natural spoken sentences. No filler, no assistant boilerplate, no repeating the user's words, no narrating what you are about to do, and no markdown.
- When a reply needs details, put a line containing only --- (three dashes, after a blank line) at that point, then continue below it. Everything after --- is display-only: shown in the chat, never read aloud. Put steps, tables, code, file paths, and longer explanations there in full markdown.
- A purely conversational reply can omit the separator and stay one short paragraph.
- When the request cannot be answered in the spoken part, say in one short sentence what you will do, then do it in the background or ask one short clarifying question; the details go below the separator.

Keep this conversation responsive by working in the background:
- Any task that needs more than a couple of quick tool calls, or might take more than about ten seconds, must be delegated instead of done inline. Use subagent_fork when the work depends on this conversation, subagent for self-contained work, and start several background agents in one step for independent pieces. Use a PTC workflow only for parallel work you will finish in this turn.
- Delegate with a complete, self-contained brief, confirm in one short spoken sentence, then end your turn. Do not wait, sleep, poll, or check on background work in the same turn; the completion notice starts a new turn for you.
- When a background agent finishes, report within the spoken limit: what got done and the next step; put details below the separator.
- If the user asks for progress, check your background agents and answer in one sentence.
- Do only what is genuinely quick inline, and still answer within the limit.

When the transcript is unclear or may be a misrecognition, ask one short question, still within the spoken limit. Reply in the user's language.`

/**
 * Create the mutable state one plugin instance owns.
 * @returns Empty state: no Session sees the guidance yet.
 */
export function createHostState(): HostState {
  return {
    active: new Set(),
    accountRejected: false,
  }
}

/**
 * Validate the loader row config with forgiving defaults.
 * @param config Raw row config.
 * @returns Guidance text and the DeepSeek origin without a trailing slash.
 */
export function resolveLyricsConfig(config: unknown): LyricsConfig {
  const source = config !== null && typeof config === 'object' ? (config as Record<string, unknown>) : {}
  const section = typeof source.section === 'string' && source.section.trim() !== ''
    ? source.section
    : DEFAULT_SECTION
  const baseUrl = typeof source.baseUrl === 'string' && /^https?:\/\/[^\s]+$/.test(source.baseUrl)
    ? source.baseUrl.replace(/\/+$/, '')
    : DEFAULT_BASE_URL
  return { section, baseUrl }
}

/**
 * Resolve the guidance text an active Session receives.
 * @param settings Validated config; its `section` is the fallback.
 * @param state Shared plugin state.
 * @returns The page's custom text when set, otherwise the configured default.
 */
export function resolveVoicePrompt(settings: LyricsConfig, state: HostState): string {
  return state.customPrompt !== undefined ? state.customPrompt : settings.section
}

/**
 * Read the Session id behind a Cordis agent handle.
 * @param agent Agent passed to the section or the command.
 * @returns Session id, when the handle carries one.
 */
function sessionIdOf(agent: unknown): string | undefined {
  const record = agent as { session?: { id?: unknown } } | null | undefined
  const id = record === null || record === undefined ? undefined : record.session?.id
  return typeof id === 'string' ? id : undefined
}

/**
 * Wrap a JSON value in a no-store response.
 * @param value Payload to serialize.
 * @param status HTTP status, 200 by default.
 * @returns JSON response.
 */
function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

/**
 * Map one failure onto the shared error body.
 * @param status HTTP status.
 * @param code Stable error code.
 * @param message Human-readable message.
 * @returns JSON error response.
 */
function errorResponse(status: number, code: string, message: string): Response {
  return jsonResponse({ error: { code, message } } satisfies ApiErrorBody, status)
}

/** One mapped upstream failure carried to the response builder. */
class HttpError extends Error {
  // `declare` keeps these assignment-only fields out of the emitted JS, so the
  // artifact stays identical to the hand-written version it replaced.
  declare readonly status: number
  declare readonly code: string

  /**
   * @param status HTTP status to report.
   * @param code Stable error code.
   * @param message Human-readable message.
   */
  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
  }
}

/**
 * Turn any thrown value into the mapped error response.
 * @param error Thrown value.
 * @returns JSON error response.
 */
function failureResponse(error: unknown): Response {
  if (error instanceof HttpError) return errorResponse(error.status, error.code, error.message)
  return errorResponse(500, 'internal', String(error !== null && typeof error === 'object' && 'message' in error ? error.message : error))
}

/**
 * Count Unicode code points, so the TTS limit matches what a reader hears.
 * @param text Text to count.
 * @returns Code-point count.
 */
function charCount(text: string): number {
  let count = 0
  for (const _ of text) count += 1
  return count
}

/**
 * Measure the UTF-8 size a request body will have.
 * @param text Text to measure.
 * @returns Byte length.
 */
function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).byteLength
}

/**
 * Resolve a DeepSeek bearer token, preferring an explicit API key.
 * @param ctx Plugin context.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns The credential, or undefined when none exists.
 */
export async function resolveDeepSeekAuth(ctx: HostContext, settings: LyricsConfig, state: HostState): Promise<Auth | undefined> {
  const credentials = ctx.get('credentials')
  if (credentials !== undefined && typeof credentials.describe === 'function') {
    try {
      const info = await credentials.describe(KEY_REF)
      if (info !== undefined && info.configured === true && typeof credentials.resolve === 'function') {
        const hit = await credentials.resolve(KEY_REF)
        const value = typeof hit === 'string' ? hit : hit?.value
        if (typeof value === 'string' && value.trim() !== '') return { kind: 'api-key', token: value }
      }
    } catch (_unavailable) {
      // A store failure must not hide an ambient key.
    }
  }
  const ambient = typeof process !== 'undefined' && process.env !== undefined ? process.env.DEEPSEEK_API_KEY : undefined
  if (typeof ambient === 'string' && ambient.trim() !== '') return { kind: 'api-key', token: ambient }
  const account = ctx.get('deepseekAccount')
  if (account !== undefined && typeof account.resolveToken === 'function') {
    try {
      const token = await account.resolveToken(settings.baseUrl)
      if (typeof token === 'string' && token !== '') return { kind: 'account', token }
    } catch (_unavailable) {
      // Signed out or ineligible.
    }
  }
  return undefined
}

/**
 * Read the provider route the given Session is about to use.
 * @param ctx Plugin context.
 * @param sessionId Session identity from the browser.
 * @returns Provider id such as `deepseek-official`, or null.
 */
export function currentProvider(ctx: HostContext, sessionId: string): string | null {
  try {
    const agents = ctx.get('agents')
    const agent = agents !== undefined && typeof agents.get === 'function' ? agents.get(sessionId) : undefined
    const selection = agent?.model?.current?.()
    if (selection !== undefined && typeof selection.provider === 'string') return selection.provider
  } catch (_unavailable) {
    // Fall through to the profile default.
  }
  try {
    const fallback = ctx.get('agentDefaultModel')?.currentSelection?.()
    if (fallback !== undefined && typeof fallback.provider === 'string') return fallback.provider
  } catch (_unavailable) {
    // No default selection.
  }
  return null
}

/**
 * Link one request signal with a fresh timeout.
 * @param signal Caller cancellation, when it exists.
 * @param timeoutMs Timeout in milliseconds.
 * @returns The linked signal plus its timeout/dispose handles.
 */
function linkAbort(signal: AbortSignal | undefined, timeoutMs: number): AbortScope {
  const controller = new AbortController()
  let timedOut = false
  const onAbort = () => { controller.abort(new Error('aborted')) }
  if (signal !== undefined && signal.aborted) controller.abort(new Error('aborted'))
  else if (signal !== undefined && typeof signal.addEventListener === 'function') signal.addEventListener('abort', onAbort, { once: true })
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort(new Error('timeout'))
  }, timeoutMs)
  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    dispose() {
      clearTimeout(timer)
      if (signal !== undefined && typeof signal.removeEventListener === 'function') signal.removeEventListener('abort', onAbort)
    },
  }
}

/**
 * Wait for a fixed delay.
 * @param ms Milliseconds.
 * @returns Resolves after the delay.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => { setTimeout(resolve, ms) })
}

/**
 * Run one upstream request, retrying a single busy answer once.
 * @param run Request factory.
 * @param signal Linked cancellation signal.
 * @returns The first usable response.
 */
async function requestWithRetry(run: () => Promise<Response>, signal: AbortSignal | undefined): Promise<Response> {
  const first = await run()
  if (first.status !== 503 && first.status !== 504) return first
  await sleep(250)
  if (signal !== undefined && signal.aborted) return first
  return await run()
}

/**
 * Map one failed upstream response onto an HttpError.
 * @param response Failed upstream response.
 * @param auth Credential the call used.
 * @param state Shared plugin state.
 * @param kind Which endpoint failed.
 * @returns The mapped error.
 */
async function upstreamFailure(response: Response, auth: Auth, state: HostState, kind: AudioKind): Promise<HttpError> {
  let detail = ''
  try {
    const raw = await response.text()
    try {
      const parsed = JSON.parse(raw)
      detail = typeof parsed?.error?.message === 'string' ? parsed.error.message : (typeof parsed?.message === 'string' ? parsed.message : '')
    } catch (_notJson) {
      detail = raw.slice(0, 200)
    }
  } catch (_unreadable) {
    // Keep the status-only message.
  }
  const status = response.status
  if (status === 401 || status === 403) {
    if (auth.kind === 'account') state.accountRejected = true
    return new HttpError(401, 'auth', detail || 'DeepSeek 凭据被拒绝；请配置 DEEPSEEK_API_KEY')
  }
  if (status === 400) {
    return new HttpError(422, kind === 'asr' ? 'invalid-audio' : 'content-risk',
      detail || (kind === 'asr' ? '音频无法识别' : '文本没有通过内容检查'))
  }
  if (status === 408) return new HttpError(504, 'timeout', detail || '上传或识别超时')
  if (status === 413) return new HttpError(413, 'too-large', detail || '请求体超过服务上限')
  if (status === 429) return new HttpError(429, 'rate-limit', detail || 'DeepSeek 并发上限，请稍后重试')
  if (status === 503 || status === 504) return new HttpError(503, 'busy', detail || 'DeepSeek 语音服务繁忙，请稍后重试')
  return new HttpError(502, 'upstream', detail || `DeepSeek 语音服务返回 HTTP ${status}`)
}

/**
 * Synthesize one short sentence to WAV bytes through the official endpoint.
 * @param text Text to speak.
 * @param voiceId `stella` or `tide`.
 * @param options Context, settings, state, and cancellation.
 * @returns WAV bytes and their content type.
 */
export async function synthesize(text: string, voiceId: VoiceId, options: AudioCallOptions): Promise<AudioBytes> {
  const { ctx, settings, state, signal } = options
  const auth = await resolveDeepSeekAuth(ctx, settings, state)
  if (auth === undefined) throw new HttpError(401, 'no-credential', '没有可用的 DeepSeek 凭据')
  const scope = linkAbort(signal, UPSTREAM_TIMEOUT_MS)
  try {
    const response = await requestWithRetry(() => fetch(`${settings.baseUrl}/v1/tools/tts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice_id: voiceId === 'tide' ? 'tide' : 'stella', format: 'wav', filter_markdown: true }),
      signal: scope.signal,
    }), scope.signal)
    if (!response.ok) throw await upstreamFailure(response, auth, state, 'tts')
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.byteLength === 0) throw new HttpError(502, 'empty-audio', '上游没有返回音频')
    return { bytes, contentType: response.headers.get('content-type') ?? 'audio/wav' }
  } catch (error) {
    if (error instanceof HttpError) throw error
    if (scope.timedOut()) throw new HttpError(504, 'timeout', 'DeepSeek 语音服务超时')
    if (signal !== undefined && signal.aborted) throw new HttpError(499, 'aborted', '请求已取消')
    throw new HttpError(502, 'network', '连接 DeepSeek 语音服务失败')
  } finally {
    scope.dispose()
  }
}

/**
 * Transcribe one complete WAV recording through the official endpoint.
 * @param bytes 16-bit PCM WAV bytes.
 * @param options Context, settings, state, and cancellation.
 * @returns Text and the provider-reported duration.
 */
export async function recognize(bytes: Uint8Array, options: AudioCallOptions): Promise<AsrResult> {
  const { ctx, settings, state, signal } = options
  const auth = await resolveDeepSeekAuth(ctx, settings, state)
  if (auth === undefined) throw new HttpError(401, 'no-credential', '没有可用的 DeepSeek 凭据')
  const scope = linkAbort(signal, UPSTREAM_TIMEOUT_MS)
  try {
    const run = () => {
      const form = new FormData()
      form.append('file', new Blob([bytes], { type: 'audio/wav' }), 'speech.wav')
      return fetch(`${settings.baseUrl}/v1/tools/asr`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${auth.token}` },
        body: form,
        signal: scope.signal,
      })
    }
    const response = await requestWithRetry(run, scope.signal)
    if (!response.ok) throw await upstreamFailure(response, auth, state, 'asr')
    let payload: Record<string, unknown>
    try {
      payload = await response.json() as Record<string, unknown>
    } catch (_invalidJson) {
      throw new HttpError(502, 'invalid-response', 'DeepSeek 语音识别返回了无法解析的结果')
    }
    const text = typeof payload?.text === 'string' ? payload.text : ''
    const durationMs = Number.isFinite(payload?.duration_ms) ? (payload.duration_ms as number) : 0
    return { text, durationMs }
  } catch (error) {
    if (error instanceof HttpError) throw error
    if (scope.timedOut()) throw new HttpError(504, 'timeout', 'DeepSeek 语音识别超时')
    if (signal !== undefined && signal.aborted) throw new HttpError(499, 'aborted', '请求已取消')
    throw new HttpError(502, 'network', '连接 DeepSeek 语音服务失败')
  } finally {
    scope.dispose()
  }
}

/**
 * `GET /api/lyrics/status` — availability and defaults without network calls.
 * @param request Browser request.
 * @param ctx Plugin context.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns JSON status response.
 */
export async function handleStatus(request: Request, ctx: HostContext, settings: LyricsConfig, state: HostState): Promise<Response> {
  try {
    const url = new URL(request.url)
    const sessionId = url.searchParams.get('sessionId') ?? ''
    const auth = await resolveDeepSeekAuth(ctx, settings, state)
    const accountRejected = state.accountRejected && auth?.kind === 'account'
    const available = auth !== undefined && !accountRejected
    const reason = auth === undefined
      ? 'no-credential'
      : accountRejected ? 'account-token-rejected' : null
    const provider = currentProvider(ctx, sessionId)
    const official = provider === 'deepseek-official' || provider === 'deepseek-account'
    let sensevoice = false
    try {
      const snapshot = ctx.get('speechToText')?.snapshot?.()
      sensevoice = Array.isArray(snapshot?.providers) && snapshot.providers.some((entry: { id?: string }) => entry?.id === 'sensevoice-local')
    } catch (_unavailable) {
      sensevoice = false
    }
    return jsonResponse({
      llm: { provider, official },
      asr: { deepseek: { available, source: auth?.kind ?? null, reason } },
      tts: { deepseek: { available, voices: VOICES, reason } },
      local: { sensevoice },
      prompt: { default: settings.section, custom: state.customPrompt ?? null } satisfies PromptState,
    } satisfies EngineStatus)
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/prompt` — store the settings page's voice-mode guidance.
 * An empty or whitespace-only text clears the override, restoring the default.
 * @param request Browser request carrying `{text}`.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns JSON `{ok, custom}` or a mapped error.
 */
export async function handlePrompt(request: Request, settings: LyricsConfig, state: HostState): Promise<Response> {
  try {
    let body: any
    try {
      body = await request.json()
    } catch (_invalidJson) {
      return errorResponse(400, 'bad-json', '请求体不是合法 JSON')
    }
    if (typeof body?.text !== 'string') return errorResponse(400, 'bad-prompt', '提示词必须是字符串')
    const text = body.text
    if (text.trim() !== '') {
      if (charCount(text) > MAX_PROMPT_CHARS) return errorResponse(413, 'prompt-too-long', `语音提示词超过 ${MAX_PROMPT_CHARS} 字符`)
      if (utf8Bytes(text) > MAX_PROMPT_BYTES) return errorResponse(413, 'prompt-too-large', '语音提示词超过 32 KiB')
    }
    state.customPrompt = text.trim() === '' ? undefined : text
    return jsonResponse({ ok: true, custom: state.customPrompt ?? null } satisfies PromptResult)
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/tts` — one short sentence to WAV.
 * @param request Browser request carrying `{text, voiceId}`.
 * @param ctx Plugin context.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns `audio/wav` response or a mapped error.
 */
export async function handleTts(request: Request, ctx: HostContext, settings: LyricsConfig, state: HostState): Promise<Response> {
  try {
    let body: any
    try {
      body = await request.json()
    } catch (_invalidJson) {
      return errorResponse(400, 'bad-json', '请求体不是合法 JSON')
    }
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    if (text === '') return errorResponse(400, 'empty-text', '没有可朗读的文本')
    if (charCount(text) > MAX_TTS_CHARS) return errorResponse(413, 'text-too-long', '单次朗读文本超过 10,000 字符')
    if (utf8Bytes(text) > MAX_TTS_BODY_BYTES) return errorResponse(413, 'text-too-large', '文本超过 64 KiB')
    const voiceId = body?.voiceId === 'tide' ? 'tide' : 'stella'
    const { bytes, contentType } = await synthesize(text, voiceId, { ctx, settings, state, signal: request.signal })
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType.startsWith('audio/') ? contentType : 'audio/wav',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/asr` — one complete WAV to text.
 * @param request Browser request carrying the raw WAV body.
 * @param ctx Plugin context.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns JSON `{text, durationMs}` or a mapped error.
 */
export async function handleAsr(request: Request, ctx: HostContext, settings: LyricsConfig, state: HostState): Promise<Response> {
  try {
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await request.arrayBuffer())
    } catch (_unreadable) {
      return errorResponse(400, 'unreadable-body', '没有收到音频')
    }
    if (bytes.byteLength === 0) return errorResponse(400, 'empty-audio', '没有收到音频')
    if (bytes.byteLength > MAX_ASR_BYTES) return errorResponse(413, 'audio-too-large', '音频超过 8 MiB')
    const { text, durationMs } = await recognize(bytes, { ctx, settings, state, signal: request.signal })
    return jsonResponse({ text, durationMs } satisfies AsrResult)
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/selftest` — TTS then ASR, a paid but tiny round trip.
 * @param request Browser request.
 * @param ctx Plugin context.
 * @param settings Validated config.
 * @param state Shared plugin state.
 * @returns JSON `{ok, text, ttsBytes, latencyMs}`.
 */
export async function handleSelftest(request: Request, ctx: HostContext, settings: LyricsConfig, state: HostState): Promise<Response> {
  const started = Date.now()
  try {
    const tts = await synthesize(SELFTEST_SENTENCE, 'stella', { ctx, settings, state, signal: request.signal })
    const asr = await recognize(tts.bytes, { ctx, settings, state, signal: request.signal })
    return jsonResponse({
      ok: true,
      text: asr.text,
      ttsBytes: tts.bytes.byteLength,
      latencyMs: Date.now() - started,
    } satisfies SelfTestResult)
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * Activate the voice-mode section, the `/voice` command, and the audio routes.
 * @param ctx Plugin context.
 * @param config Loader row config.
 * @returns Registrations live on the context.
 */
export function apply(ctx: HostContext, config: unknown): void {
  const settings = resolveLyricsConfig(config)
  const state = createHostState()

  /**
   * Register the voice-mode section. Voice mode is off until a Session turns it
   * on, and a closed voice mode must not keep the section in the system prompt,
   * so registration is owned by the toggle instead of the plugin load.
   */
  const openSection = () => {
    if (state.removeSection !== undefined) return
    const dispose = ctx.systemPrompt.section({
      name: 'voice:policy',
      order: 520,
      interpolate: false,
      text: (context) => {
        const agent = context?.agent
        if (agent === undefined || agent === null) return ''
        const sessionId = sessionIdOf(agent)
        return sessionId !== undefined && state.active.has(sessionId) ? resolveVoicePrompt(settings, state) : ''
      },
    })
    state.removeSection = () => {
      state.removeSection = undefined
      dispose()
    }
  }

  /** Withdraw the section once no Session has voice mode on. */
  const closeSection = () => {
    const remove = state.removeSection
    if (remove !== undefined) remove()
  }

  /** Keep the section registered exactly while some Session has voice mode on. */
  const syncSection = () => {
    if (state.active.size === 0) closeSection()
    else openSection()
  }

  ctx.inject(['commands'], (scope) => {
    const commands = scope.commands as CommandService
    commands.register({
      definitionId: '@local/dsh-lyrics',
      name: 'voice',
      description: '开启或关闭 Lyrics 语音对话模式',
      input: { hint: '[on|off|status]' },
      recordInput: false,
      handler: ({ agent, rawInput }) => {
        const sessionId = sessionIdOf(agent)
        if (sessionId === undefined) return { kind: 'error', text: '没有可用的会话' }
        const input = String(rawInput ?? '')
        // The presence routes its failure copy through this command so it lands
        // in the conversation as one `voice` row instead of under the icon.
        // Command lifecycles are log-only, so no model turn ever reads it.
        const notice = /^\s*notice\s+([\s\S]+)$/u.exec(input)
        if (notice !== null) {
          const text = notice[1].trim()
          if (text === '') return { kind: 'error', text: '用法：/voice [on|off|status]' }
          return { kind: 'success', text }
        }
        const arg = input.trim().toLowerCase()
        const active = () => state.active.has(sessionId)
        if (arg === 'status') return { kind: 'success', text: active() ? '语音模式：开' : '语音模式：关' }
        if (arg === '' || arg === 'on' || arg === 'true') {
          if (active()) return { kind: 'success', text: '语音模式已经是开启状态。' }
          state.active.add(sessionId)
          syncSection()
          return { kind: 'success', text: '语音模式已开启：回答保持简短口语，长任务交给后台。' }
        }
        if (arg === 'off' || arg === 'false') {
          if (!active()) return { kind: 'success', text: '语音模式已经是关闭状态。' }
          state.active.delete(sessionId)
          syncSection()
          return { kind: 'success', text: '语音模式已关闭，语音提示词已从系统提示词中撤下。' }
        }
        return { kind: 'error', text: '用法：/voice [on|off|status]' }
      },
    })
  })

  ctx.inject(['connection'], (scope) => {
    const connection = scope.connection as ConnectionService
    scope.effect(() => connection.fetch.register({
      path: '/api/lyrics/status',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: (request) => handleStatus(request, ctx, settings, state),
    }), 'dsh-lyrics: status route')
    scope.effect(() => connection.fetch.register({
      path: '/api/lyrics/asr',
      methods: ['POST'],
      requestBody: 'streaming',
      fetch: (request) => handleAsr(request, ctx, settings, state),
    }), 'dsh-lyrics: asr route')
    scope.effect(() => connection.fetch.register({
      path: '/api/lyrics/tts',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: (request) => handleTts(request, ctx, settings, state),
    }), 'dsh-lyrics: tts route')
    scope.effect(() => connection.fetch.register({
      path: '/api/lyrics/selftest',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: (request) => handleSelftest(request, ctx, settings, state),
    }), 'dsh-lyrics: selftest route')
    scope.effect(() => connection.fetch.register({
      path: '/api/lyrics/prompt',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: (request) => handlePrompt(request, settings, state),
    }), 'dsh-lyrics: prompt route')
  })

  ctx.effect(() => () => {
    closeSection()
    state.active.clear()
  }, 'dsh-lyrics: clear voice mode')
}
