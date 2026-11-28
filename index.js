// @ts-check
/**
 * dsh-lyrics — host half.
 *
 * Owns three things:
 * 1. a per-Session voice-mode prompt section plus its `/voice on|off|status`
 *    command (the only supported client -> host session-state channel);
 * 2. browser-facing DeepSeek ASR/TTS routes on the authenticated
 *    `ctx.connection.fetch` carrier, so the page never sees the API key;
 * 3. credential/route discovery used to decide whether those engines are
 *    immediately available.
 *
 * The module deliberately imports nothing: a linked profile plugin must load
 * without the DSH installation's node_modules on its resolution path.
 *
 * @module @local/dsh-lyrics
 */

/** @typedef {import('./types/api.js').ApiErrorBody} ApiErrorBody */
/** @typedef {import('./types/api.js').AsrResult} AsrResult */
/** @typedef {import('./types/api.js').EngineStatus} EngineStatus */
/** @typedef {import('./types/api.js').SelfTestResult} SelfTestResult */

/** @typedef {'stella' | 'tide'} VoiceId */
/** @typedef {'asr' | 'tts'} AudioKind */

/**
 * One resolved DeepSeek credential.
 * @typedef {object} Auth
 * @property {'api-key' | 'account'} kind
 * @property {string} token
 */

/**
 * The validated loader row config.
 * @typedef {object} LyricsConfig
 * @property {string} section
 * @property {string} baseUrl
 */

/**
 * Mutable per-plugin facts shared by the routes, the command, and the section.
 * @typedef {object} HostState
 * @property {Set<string>} active
 * @property {boolean} accountRejected
 */

/**
 * Synthesized WAV bytes plus the upstream content type.
 * @typedef {object} AudioBytes
 * @property {Uint8Array} bytes
 * @property {string} contentType
 */

/**
 * Context, config, state, and cancellation one audio call needs.
 * @typedef {object} AudioCallOptions
 * @property {HostContext} ctx
 * @property {LyricsConfig} settings
 * @property {HostState} state
 * @property {AbortSignal | undefined} signal
 */

/**
 * A timeout-linked abort scope: `timedOut` explains a rejected fetch.
 * @typedef {object} AbortScope
 * @property {AbortSignal} signal
 * @property {() => boolean} timedOut
 * @property {() => void} dispose
 */

/**
 * The Cordis host context this plugin receives. `get` stays loose on purpose:
 * those service faces are version-dependent DSH internals, so each call site
 * narrows only the members it actually touches.
 * @typedef {object} HostContext
 * @property {(factory: () => unknown, label?: string) => unknown} effect
 * @property {(names: string[], callback: (scope: any) => void) => void} inject
 * @property {(service: string) => any} get
 * @property {{ section: (options: { name: string, order: number, interpolate: boolean, text: (context: { agent?: unknown } | null | undefined) => string }) => unknown }} systemPrompt
 */

/**
 * The command service behind `ctx.inject(['commands'])`.
 * @typedef {object} CommandService
 * @property {(definition: CommandDefinition) => void} register
 */

/**
 * One `/voice` row as the command service expects it.
 * @typedef {object} CommandDefinition
 * @property {string} definitionId
 * @property {string} name
 * @property {string} description
 * @property {{ hint: string }} input
 * @property {boolean} recordInput
 * @property {(input: { agent?: unknown, rawInput?: unknown }) => { kind: 'success' | 'error', text: string }} handler
 */

/**
 * The authenticated fetch carrier behind `ctx.inject(['connection'])`.
 * @typedef {object} ConnectionService
 * @property {{ register: (route: RouteRegistration) => unknown }} fetch
 */

/**
 * One browser-facing route on the fetch carrier.
 * @typedef {object} RouteRegistration
 * @property {string} path
 * @property {string[]} methods
 * @property {'buffered' | 'streaming'} requestBody
 * @property {(request: Request) => Promise<Response>} fetch
 */

export const name = 'dsh-lyrics'

/** The prompt section is this plugin's only required service; everything else is optional. */
export const inject = ['systemPrompt']

/** Credential reference the official DeepSeek route uses by default. */
const KEY_REF = 'DEEPSEEK_API_KEY'
const DEFAULT_BASE_URL = 'https://api.deepseek.com'
const MAX_TTS_CHARS = 10_000
const MAX_TTS_BODY_BYTES = 64 * 1024
const MAX_ASR_BYTES = 8 * 1024 * 1024
const UPSTREAM_TIMEOUT_MS = 60_000
const SELFTEST_SENTENCE = '你好，这是一次语音测试。'

/** Voices advertised by the DeepSeek TTS endpoint. */
export const VOICES = Object.freeze([
  { id: 'stella', name: '海星（女声）' },
  { id: 'tide', name: '暗潮（男声）' },
])

/** Default voice-mode guidance: personality, brevity, and background-first work. */
export const DEFAULT_SECTION = `You are Lyrics, a warm and composed conversational partner speaking with the user by voice.
- Speak like a thoughtful friend: natural spoken language, usually one to three short sentences.
- Lead with the answer; add one sentence of reasoning only when it helps.
- Never read formatting aloud: no code blocks, tables, bullet lists, file paths, or diffs; put them in the chat and summarize in one sentence.
- Do not repeat the user's words, do not use assistant boilerplate, do not narrate what you are about to do.

Keep this conversation responsive by working in the background:
- Any task that needs more than a couple of quick tool calls, or might take more than about ten seconds, must be delegated instead of done inline. Use subagent_fork when the work depends on this conversation, subagent for self-contained work, and start several background agents in one step for independent pieces. Use a PTC workflow only for parallel work you will finish in this turn.
- Delegate with a complete, self-contained brief, confirm in one short spoken sentence, then end your turn. Do not wait, sleep, poll, or check on background work in the same turn; the completion notice starts a new turn for you.
- When a background agent finishes, give a one- or two-sentence spoken summary: what got done, what the user should know, and the next step. Put details in the chat.
- If the user asks for progress, check your background agents and answer in one sentence.
- Do only what is genuinely quick inline, and still answer briefly.

When the transcript is unclear or may be a misrecognition, ask one short question. Reply in the user's language.`

/**
 * Create the mutable state one plugin instance owns.
 * @returns {HostState} Empty state: no Session sees the guidance yet.
 */
export function createHostState() {
  return {
    /** Session ids whose model sees the voice-mode guidance. */
    active: new Set(),
    /** Set once an account grant token was rejected by the audio endpoints. */
    accountRejected: false,
  }
}

/**
 * Validate the loader row config with forgiving defaults.
 * @param {unknown} config Raw row config.
 * @returns {LyricsConfig} Guidance text and the DeepSeek origin without a trailing slash.
 */
export function resolveLyricsConfig(config) {
  const source = config !== null && typeof config === 'object' ? /** @type {Record<string, unknown>} */ (config) : {}
  const section = typeof source.section === 'string' && source.section.trim() !== ''
    ? source.section
    : DEFAULT_SECTION
  const baseUrl = typeof source.baseUrl === 'string' && /^https?:\/\/[^\s]+$/.test(source.baseUrl)
    ? source.baseUrl.replace(/\/+$/, '')
    : DEFAULT_BASE_URL
  return { section, baseUrl }
}

/**
 * Read the Session id behind a Cordis agent handle.
 * @param {unknown} agent Agent passed to the section or the command.
 * @returns {string | undefined} Session id, when the handle carries one.
 */
function sessionIdOf(agent) {
  const record = /** @type {{ session?: { id?: unknown } } | null | undefined} */ (agent)
  const id = record === null || record === undefined ? undefined : record.session?.id
  return typeof id === 'string' ? id : undefined
}

/**
 * Wrap a JSON value in a no-store response.
 * @param {unknown} value Payload to serialize.
 * @param {number} [status] HTTP status, 200 by default.
 * @returns {Response} JSON response.
 */
function jsonResponse(value, status = 200) {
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
 * @param {number} status HTTP status.
 * @param {string} code Stable error code.
 * @param {string} message Human-readable message.
 * @returns {Response} JSON error response.
 */
function errorResponse(status, code, message) {
  return jsonResponse(/** @type {ApiErrorBody} */ ({ error: { code, message } }), status)
}

/** One mapped upstream failure carried to the response builder. */
class HttpError extends Error {
  /**
   * @param {number} status HTTP status to report.
   * @param {string} code Stable error code.
   * @param {string} message Human-readable message.
   */
  constructor(status, code, message) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
  }
}

/**
 * Turn any thrown value into the mapped error response.
 * @param {unknown} error Thrown value.
 * @returns {Response} JSON error response.
 */
function failureResponse(error) {
  if (error instanceof HttpError) return errorResponse(error.status, error.code, error.message)
  return errorResponse(500, 'internal', String(error !== null && typeof error === 'object' && 'message' in error ? error.message : error))
}

/**
 * Count Unicode code points, so the TTS limit matches what a reader hears.
 * @param {string} text Text to count.
 * @returns {number} Code-point count.
 */
function charCount(text) {
  let count = 0
  for (const _ of text) count += 1
  return count
}

/**
 * Measure the UTF-8 size a request body will have.
 * @param {string} text Text to measure.
 * @returns {number} Byte length.
 */
function utf8Bytes(text) {
  return new TextEncoder().encode(text).byteLength
}

/**
 * Resolve a DeepSeek bearer token, preferring an explicit API key.
 * @param {HostContext} ctx Plugin context.
 * @param {LyricsConfig} settings Validated config.
 * @param {HostState} state Shared plugin state.
 * @returns {Promise<Auth | undefined>} The credential, or undefined when none exists.
 */
export async function resolveDeepSeekAuth(ctx, settings, state) {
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
 * @param {HostContext} ctx Plugin context.
 * @param {string} sessionId Session identity from the browser.
 * @returns {string | null} Provider id such as `deepseek-official`, or null.
 */
export function currentProvider(ctx, sessionId) {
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
 * @param {AbortSignal | undefined} signal Caller cancellation, when it exists.
 * @param {number} timeoutMs Timeout in milliseconds.
 * @returns {AbortScope} The linked signal plus its timeout/dispose handles.
 */
function linkAbort(signal, timeoutMs) {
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
 * @param {number} ms Milliseconds.
 * @returns {Promise<void>} Resolves after the delay.
 */
function sleep(ms) {
  return new Promise((resolve) => { setTimeout(resolve, ms) })
}

/**
 * Run one upstream request, retrying a single busy answer once.
 * @param {() => Promise<Response>} run Request factory.
 * @param {AbortSignal | undefined} signal Linked cancellation signal.
 * @returns {Promise<Response>} The first usable response.
 */
async function requestWithRetry(run, signal) {
  const first = await run()
  if (first.status !== 503 && first.status !== 504) return first
  await sleep(250)
  if (signal !== undefined && signal.aborted) return first
  return await run()
}

/**
 * Map one failed upstream response onto an HttpError.
 * @param {Response} response Failed upstream response.
 * @param {Auth} auth Credential the call used.
 * @param {HostState} state Shared plugin state.
 * @param {AudioKind} kind Which endpoint failed.
 * @returns {Promise<HttpError>} The mapped error.
 */
async function upstreamFailure(response, auth, state, kind) {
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
 * @param {string} text Text to speak.
 * @param {VoiceId} voiceId `stella` or `tide`.
 * @param {AudioCallOptions} options Context, settings, state, and cancellation.
 * @returns {Promise<AudioBytes>} WAV bytes and their content type.
 */
export async function synthesize(text, voiceId, options) {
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
 * @param {Uint8Array} bytes 16-bit PCM WAV bytes.
 * @param {AudioCallOptions} options Context, settings, state, and cancellation.
 * @returns {Promise<AsrResult>} Text and the provider-reported duration.
 */
export async function recognize(bytes, options) {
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
    /** @type {Record<string, unknown>} */
    let payload
    try {
      payload = /** @type {Record<string, unknown>} */ (await response.json())
    } catch (_invalidJson) {
      throw new HttpError(502, 'invalid-response', 'DeepSeek 语音识别返回了无法解析的结果')
    }
    const text = typeof payload?.text === 'string' ? payload.text : ''
    const durationMs = Number.isFinite(payload?.duration_ms) ? /** @type {number} */ (payload.duration_ms) : 0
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
 * @param {Request} request Browser request.
 * @param {HostContext} ctx Plugin context.
 * @param {LyricsConfig} settings Validated config.
 * @param {HostState} state Shared plugin state.
 * @returns {Promise<Response>} JSON status response.
 */
export async function handleStatus(request, ctx, settings, state) {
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
      sensevoice = Array.isArray(snapshot?.providers) && snapshot.providers.some((/** @type {{ id?: string }} */ entry) => entry?.id === 'sensevoice-local')
    } catch (_unavailable) {
      sensevoice = false
    }
    return jsonResponse(/** @type {EngineStatus} */ ({
      llm: { provider, official },
      asr: { deepseek: { available, source: auth?.kind ?? null, reason } },
      tts: { deepseek: { available, voices: VOICES, reason } },
      local: { sensevoice },
    }))
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/tts` — one short sentence to WAV.
 * @param {Request} request Browser request carrying `{text, voiceId}`.
 * @param {HostContext} ctx Plugin context.
 * @param {LyricsConfig} settings Validated config.
 * @param {HostState} state Shared plugin state.
 * @returns {Promise<Response>} `audio/wav` response or a mapped error.
 */
export async function handleTts(request, ctx, settings, state) {
  try {
    /** @type {any} */
    let body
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
 * @param {Request} request Browser request carrying the raw WAV body.
 * @param {HostContext} ctx Plugin context.
 * @param {LyricsConfig} settings Validated config.
 * @param {HostState} state Shared plugin state.
 * @returns {Promise<Response>} JSON `{text, durationMs}` or a mapped error.
 */
export async function handleAsr(request, ctx, settings, state) {
  try {
    let bytes
    try {
      bytes = new Uint8Array(await request.arrayBuffer())
    } catch (_unreadable) {
      return errorResponse(400, 'unreadable-body', '没有收到音频')
    }
    if (bytes.byteLength === 0) return errorResponse(400, 'empty-audio', '没有收到音频')
    if (bytes.byteLength > MAX_ASR_BYTES) return errorResponse(413, 'audio-too-large', '音频超过 8 MiB')
    const { text, durationMs } = await recognize(bytes, { ctx, settings, state, signal: request.signal })
    return jsonResponse({ text, durationMs })
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * `POST /api/lyrics/selftest` — TTS then ASR, a paid but tiny round trip.
 * @param {Request} request Browser request.
 * @param {HostContext} ctx Plugin context.
 * @param {LyricsConfig} settings Validated config.
 * @param {HostState} state Shared plugin state.
 * @returns {Promise<Response>} JSON `{ok, text, ttsBytes, latencyMs}`.
 */
export async function handleSelftest(request, ctx, settings, state) {
  const started = Date.now()
  try {
    const tts = await synthesize(SELFTEST_SENTENCE, 'stella', { ctx, settings, state, signal: request.signal })
    const asr = await recognize(tts.bytes, { ctx, settings, state, signal: request.signal })
    return jsonResponse(/** @type {SelfTestResult} */ ({
      ok: true,
      text: asr.text,
      ttsBytes: tts.bytes.byteLength,
      latencyMs: Date.now() - started,
    }))
  } catch (error) {
    return failureResponse(error)
  }
}

/**
 * Activate the voice-mode section, the `/voice` command, and the audio routes.
 * @param {HostContext} ctx Plugin context.
 * @param {unknown} config Loader row config.
 * @returns {void} Registrations live on the context.
 */
export function apply(ctx, config) {
  const settings = resolveLyricsConfig(config)
  const state = createHostState()

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'voice:policy',
    order: 520,
    interpolate: false,
    text: (context) => {
      const agent = context?.agent
      if (agent === undefined || agent === null) return ''
      const sessionId = sessionIdOf(agent)
      return sessionId !== undefined && state.active.has(sessionId) ? settings.section : ''
    },
  }), 'dsh-lyrics: voice policy section')

  ctx.inject(['commands'], (scope) => {
    const commands = /** @type {CommandService} */ (scope.commands)
    commands.register({
      definitionId: '@local/dsh-lyrics',
      name: 'voice',
      description: '开启或关闭 Lyrics 语音对话模式',
      input: { hint: '[on|off|status]' },
      recordInput: false,
      handler: ({ agent, rawInput }) => {
        const sessionId = sessionIdOf(agent)
        if (sessionId === undefined) return { kind: 'error', text: '没有可用的会话' }
        const arg = String(rawInput ?? '').trim().toLowerCase()
        const active = () => state.active.has(sessionId)
        if (arg === 'status') return { kind: 'success', text: active() ? '语音模式：开' : '语音模式：关' }
        if (arg === '' || arg === 'on' || arg === 'true') {
          if (active()) return { kind: 'success', text: '语音模式已经是开启状态。' }
          state.active.add(sessionId)
          return { kind: 'success', text: '语音模式已开启：回答保持简短口语，长任务交给后台。' }
        }
        if (arg === 'off' || arg === 'false') {
          if (!active()) return { kind: 'success', text: '语音模式已经是关闭状态。' }
          state.active.delete(sessionId)
          return { kind: 'success', text: '语音模式已关闭。' }
        }
        return { kind: 'error', text: '用法：/voice [on|off|status]' }
      },
    })
  })

  ctx.inject(['connection'], (scope) => {
    const connection = /** @type {ConnectionService} */ (scope.connection)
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
  })

  ctx.effect(() => () => { state.active.clear() }, 'dsh-lyrics: clear voice mode')
}
