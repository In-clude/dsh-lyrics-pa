/**
 * The `/api/lyrics` contract, shared by both halves.
 *
 * The host routes in `index.js` produce these shapes and the browser half in
 * `client/` consumes them, so the shapes live here once instead of being
 * duplicated on each side. Nothing imports this file at runtime — it is a
 * declaration file, reached through JSDoc type imports
 * (`import('../types/api').EngineStatus`).
 */

/** One voice the DeepSeek TTS endpoint advertises. */
export interface VoiceOption {
  readonly id: string
  readonly name: string
}

/** `GET /api/lyrics/status` — credential availability and the resolved route. */
export interface EngineStatus {
  llm: { provider: string | null, official: boolean }
  asr: { deepseek: { available: boolean, source: string | null, reason: string | null } }
  tts: { deepseek: { available: boolean, voices: readonly VoiceOption[], reason: string | null } }
  local: { sensevoice: boolean }
}

/** `POST /api/lyrics/asr` — one complete recording's transcript. */
export interface AsrResult {
  text: string
  durationMs: number
}

/** `POST /api/lyrics/selftest` — one paid TTS-to-ASR round trip. */
export interface SelfTestResult {
  ok: true
  text: string
  ttsBytes: number
  latencyMs: number
}

/** The body every mapped failure returns. */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
}

/** `POST /api/lyrics/tts` request body; `voiceId` falls back to `stella`. */
export interface TtsRequest {
  text: string
  voiceId?: string
}
