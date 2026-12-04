import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  createHostState,
  currentProvider,
  DEFAULT_SECTION,
  handleAsr,
  handlePrompt,
  handleSelftest,
  handleStatus,
  handleTts,
  resolveDeepSeekAuth,
  resolveLyricsConfig,
  resolveVoicePrompt,
  VOICES,
} from '../index.js'

const SETTINGS = resolveLyricsConfig(undefined)

function fakeCtx(services = {}) {
  const registered = { sections: [], commands: [], routes: [] }
  const ctx = {
    systemPrompt: {
      section(definition) {
        registered.sections.push(definition)
        return () => {
          const index = registered.sections.indexOf(definition)
          if (index >= 0) registered.sections.splice(index, 1)
        }
      },
    },
    effect(run) {
      const disposer = run()
      return typeof disposer === 'function' ? disposer : () => {}
    },
    inject(_names, callback) {
      callback({
        effect: ctx.effect,
        commands: {
          register(definition) {
            registered.commands.push(definition)
            return () => {}
          },
        },
        connection: {
          fetch: {
            register(route) {
              registered.routes.push(route)
              return async () => {}
            },
          },
        },
      })
      return () => {}
    },
    get(name) {
      return services[name]
    },
    registered,
  }
  return ctx
}

async function withFetch(implementation, run) {
  const original = globalThis.fetch
  globalThis.fetch = implementation
  try {
    return await run()
  } finally {
    globalThis.fetch = original
  }
}

async function withEnv(value, run) {
  const original = process.env.DEEPSEEK_API_KEY
  if (value === undefined) delete process.env.DEEPSEEK_API_KEY
  else process.env.DEEPSEEK_API_KEY = value
  try {
    return await run()
  } finally {
    if (original === undefined) delete process.env.DEEPSEEK_API_KEY
    else process.env.DEEPSEEK_API_KEY = original
  }
}

function ttsRequest(body) {
  return new Request('http://localhost/api/lyrics/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function asrRequest(bytes) {
  return new Request('http://localhost/api/lyrics/asr', { method: 'POST', body: bytes })
}

function promptRequest(body) {
  return new Request('http://localhost/api/lyrics/prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

test('resolveLyricsConfig keeps defaults and normalizes overrides', () => {
  assert.equal(SETTINGS.section, DEFAULT_SECTION)
  assert.equal(SETTINGS.baseUrl, 'https://api.deepseek.com')
  const custom = resolveLyricsConfig({ section: '  Custom voice guidance.  ', baseUrl: 'https://example.test/v1///' })
  assert.equal(custom.section, '  Custom voice guidance.  ')
  assert.equal(custom.baseUrl, 'https://example.test/v1')
  assert.equal(resolveLyricsConfig({ section: '   ' }).section, DEFAULT_SECTION)
  assert.equal(resolveLyricsConfig({ baseUrl: 'not a url' }).baseUrl, 'https://api.deepseek.com')
})

test('default voice guidance speaks paragraph one and keeps details display-only', () => {
  assert.match(DEFAULT_SECTION, /100 Chinese characters/)
  assert.match(DEFAULT_SECTION, /roughly 60 words/)
  assert.match(DEFAULT_SECTION, /display-only/)
  assert.match(DEFAULT_SECTION, /never read aloud/)
  assert.match(DEFAULT_SECTION, /subagent_fork/)
  assert.match(DEFAULT_SECTION, /background/i)
  assert.match(DEFAULT_SECTION, /end your turn/)
})

test('apply registers the command and five routes without a prompt section', () => {
  const ctx = fakeCtx()
  apply(ctx, undefined)
  // Voice mode is off at load, so nothing is added to the system prompt yet.
  assert.deepEqual(ctx.registered.sections, [])

  const [command] = ctx.registered.commands
  assert.equal(command.name, 'voice')
  assert.equal(command.recordInput, false)

  assert.deepEqual(
    ctx.registered.routes.map(route => [route.path, route.methods.join(','), route.requestBody]),
    [
      ['/api/lyrics/status', 'GET', 'buffered'],
      ['/api/lyrics/asr', 'POST', 'streaming'],
      ['/api/lyrics/tts', 'POST', 'buffered'],
      ['/api/lyrics/selftest', 'POST', 'buffered'],
      ['/api/lyrics/prompt', 'POST', 'buffered'],
    ],
  )
})

test('the voice command adds the section on and withdraws it on off', () => {  const ctx = fakeCtx()
  apply(ctx, { section: 'CUSTOM GUIDANCE' })
  const [command] = ctx.registered.commands
  const agent = { session: { id: 's1' } }

  assert.equal(command.handler({ agent, rawInput: 'status' }).text, '语音模式：关')
  assert.deepEqual(ctx.registered.sections, [])

  assert.equal(command.handler({ agent, rawInput: '' }).kind, 'success')
  assert.equal(ctx.registered.sections.length, 1)
  const [section] = ctx.registered.sections
  assert.equal(section.name, 'voice:policy')
  assert.equal(section.order, 520)
  assert.equal(section.interpolate, false)
  assert.equal(section.text({ agent }), 'CUSTOM GUIDANCE')
  assert.equal(section.text({}), '')
  assert.equal(section.text({ agent: { session: { id: 'other' } } }), '')

  assert.match(command.handler({ agent, rawInput: 'on' }).text, /已经是开启状态/)
  assert.equal(ctx.registered.sections.length, 1)

  assert.equal(command.handler({ agent, rawInput: 'off' }).kind, 'success')
  assert.deepEqual(ctx.registered.sections, [])
  assert.match(command.handler({ agent, rawInput: 'off' }).text, /已经是关闭状态/)
  assert.equal(command.handler({ agent, rawInput: 'wat' }).kind, 'error')
})

test('the voice command settles a notice text as its result without touching voice mode', () => {
  const ctx = fakeCtx()
  apply(ctx, undefined)
  const [command] = ctx.registered.commands
  const agent = { session: { id: 's1' } }

  assert.deepEqual(
    command.handler({ agent, rawInput: ' notice 朗读失败，已改用系统语音。' }),
    { kind: 'success', text: '朗读失败，已改用系统语音。' },
  )
  assert.deepEqual(ctx.registered.sections, [])
  assert.match(command.handler({ agent, rawInput: '' }).text, /语音模式已开启/)
  assert.equal(command.handler({ agent, rawInput: 'notice   ' }).kind, 'error')
})

test('the section stays registered while any Session still has voice mode on', () => {
  const ctx = fakeCtx()
  apply(ctx, { section: 'CUSTOM GUIDANCE' })
  const [command] = ctx.registered.commands
  const one = { session: { id: 's1' } }
  const two = { session: { id: 's2' } }

  command.handler({ agent: one, rawInput: 'on' })
  command.handler({ agent: two, rawInput: 'on' })
  assert.equal(ctx.registered.sections.length, 1)

  command.handler({ agent: one, rawInput: 'off' })
  assert.equal(ctx.registered.sections.length, 1)
  const [section] = ctx.registered.sections
  assert.equal(section.text({ agent: one }), '')
  assert.equal(section.text({ agent: two }), 'CUSTOM GUIDANCE')

  command.handler({ agent: two, rawInput: 'off' })
  assert.deepEqual(ctx.registered.sections, [])
})

test('the prompt route swaps the live section text and restores the default', async () => {
  const ctx = fakeCtx()
  apply(ctx, { section: 'CUSTOM GUIDANCE' })
  const [command] = ctx.registered.commands
  const route = ctx.registered.routes.find(entry => entry.path === '/api/lyrics/prompt')
  const agent = { session: { id: 's1' } }

  command.handler({ agent, rawInput: 'on' })
  const [section] = ctx.registered.sections
  assert.equal(section.text({ agent }), 'CUSTOM GUIDANCE')

  const saved = await route.fetch(promptRequest({ text: 'CUSTOM FROM SETTINGS' }))
  assert.equal(saved.status, 200)
  assert.deepEqual(await saved.json(), { ok: true, custom: 'CUSTOM FROM SETTINGS' })
  assert.equal(section.text({ agent }), 'CUSTOM FROM SETTINGS')

  const cleared = await route.fetch(promptRequest({ text: '   ' }))
  assert.deepEqual(await cleared.json(), { ok: true, custom: null })
  assert.equal(section.text({ agent }), 'CUSTOM GUIDANCE')
})

test('handlePrompt validates the text and resolveVoicePrompt follows the state', async () => {
  const settings = resolveLyricsConfig({ section: 'FALLBACK' })
  const state = createHostState()
  assert.equal(resolveVoicePrompt(settings, state), 'FALLBACK')

  const saved = await handlePrompt(promptRequest({ text: 'MY PROMPT' }), settings, state)
  assert.equal(saved.status, 200)
  assert.equal(state.customPrompt, 'MY PROMPT')
  assert.equal(resolveVoicePrompt(settings, state), 'MY PROMPT')

  assert.equal((await handlePrompt(promptRequest('{not json'), settings, state)).status, 400)
  assert.equal((await handlePrompt(promptRequest({ text: 42 }), settings, state)).status, 400)
  assert.equal((await handlePrompt(promptRequest({ text: 'x'.repeat(12_001) }), settings, state)).status, 413)
  assert.equal(state.customPrompt, 'MY PROMPT')

  const cleared = await handlePrompt(promptRequest({ text: '' }), settings, state)
  assert.deepEqual(await cleared.json(), { ok: true, custom: null })
  assert.equal(state.customPrompt, undefined)
  assert.equal(resolveVoicePrompt(settings, state), 'FALLBACK')
})

test('resolveDeepSeekAuth prefers the credential store, then env, then the account token', async () => {
  const store = fakeCtx({
    credentials: {
      describe: async () => ({ configured: true }),
      resolve: async () => ({ value: 'sk-store' }),
    },
  })
  assert.deepEqual(await resolveDeepSeekAuth(store, SETTINGS, createHostState()), { kind: 'api-key', token: 'sk-store' })

  await withEnv('sk-env', async () => {
    assert.deepEqual(await resolveDeepSeekAuth(fakeCtx(), SETTINGS, createHostState()), { kind: 'api-key', token: 'sk-env' })
  })

  await withEnv(undefined, async () => {
    const account = fakeCtx({ deepseekAccount: { resolveToken: async () => 'acct-token' } })
    assert.deepEqual(await resolveDeepSeekAuth(account, SETTINGS, createHostState()), { kind: 'account', token: 'acct-token' })
    assert.equal(await resolveDeepSeekAuth(fakeCtx(), SETTINGS, createHostState()), undefined)
  })
})

test('currentProvider reads the live agent route and falls back to the default selection', () => {
  const ctx = fakeCtx({
    agents: {
      get: id => (id === 's1'
        ? { session: { id: 's1' }, model: { current: () => ({ provider: 'deepseek-official', model: 'deepseek-flash' }) } }
        : undefined),
    },
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek-account', model: 'deepseek-flash' }) },
  })
  assert.equal(currentProvider(ctx, 's1'), 'deepseek-official')
  assert.equal(currentProvider(ctx, 'missing'), 'deepseek-account')
})

test('handleTts forwards text and voice and returns WAV bytes', async () => {
  await withEnv('sk-test', async () => {
    const calls = []
    const ctx = fakeCtx()
    const response = await withFetch(async (url, init) => {
      calls.push({ url, init })
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { 'content-type': 'audio/wav' } })
    }, () => handleTts(ttsRequest({ text: '你好', voiceId: 'tide' }), ctx, SETTINGS, createHostState()))

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'audio/wav')
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3, 4])
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, 'https://api.deepseek.com/v1/tools/tts')
    assert.equal(calls[0].init.headers.Authorization, 'Bearer sk-test')
    const payload = JSON.parse(calls[0].init.body)
    assert.deepEqual(payload, { text: '你好', voice_id: 'tide', format: 'wav', filter_markdown: true })
  })
})

test('handleTts validates input before any network call', async () => {
  const ctx = fakeCtx()
  const state = createHostState()
  let called = false
  await withFetch(async () => { called = true; return new Response('', { status: 500 }) }, async () => {
    assert.equal((await handleTts(ttsRequest('{not json'), ctx, SETTINGS, state)).status, 400)
    assert.equal((await handleTts(ttsRequest({ text: '   ' }), ctx, SETTINGS, state)).status, 400)
    assert.equal((await handleTts(ttsRequest({ text: 'x'.repeat(10_001) }), ctx, SETTINGS, state)).status, 413)
  })
  assert.equal(called, false)
})

test('handleTts maps upstream failures and retries busy once', async () => {
  await withEnv('sk-test', async () => {
    const ctx = fakeCtx()
    const state = createHostState()

    const rejected = await withFetch(
      async () => new Response(JSON.stringify({ error: { message: 'Content Exists Risk' } }), { status: 400 }),
      () => handleTts(ttsRequest({ text: '你好' }), ctx, SETTINGS, state),
    )
    assert.equal(rejected.status, 422)
    assert.equal((await rejected.json()).error.code, 'content-risk')

    let attempts = 0
    const retried = await withFetch(async () => {
      attempts += 1
      return attempts === 1
        ? new Response('busy', { status: 503 })
        : new Response(new Uint8Array([7]), { status: 200, headers: { 'content-type': 'audio/wav' } })
    }, () => handleTts(ttsRequest({ text: '你好' }), ctx, SETTINGS, state))
    assert.equal(attempts, 2)
    assert.equal(retried.status, 200)

    const busy = await withFetch(async () => new Response('busy', { status: 503 }), () => handleTts(ttsRequest({ text: '你好' }), ctx, SETTINGS, state))
    assert.equal(busy.status, 503)
    assert.equal((await busy.json()).error.code, 'busy')
  })
})

test('a rejected account token is reported once and then surfaced', async () => {
  await withEnv(undefined, async () => {
    const ctx = fakeCtx({ deepseekAccount: { resolveToken: async () => 'acct-token' } })
    const state = createHostState()
    const response = await withFetch(
      async () => new Response(JSON.stringify({ error: { message: 'bad token' } }), { status: 401 }),
      () => handleTts(ttsRequest({ text: '你好' }), ctx, SETTINGS, state),
    )
    assert.equal(response.status, 401)
    assert.equal(state.accountRejected, true)

    const status = await withFetch(async () => { throw new Error('status must not use the network') }, () => handleStatus(
      new Request('http://localhost/api/lyrics/status?sessionId=s1'),
      ctx,
      SETTINGS,
      state,
    ))
    const payload = await status.json()
    assert.equal(payload.asr.deepseek.available, false)
    assert.equal(payload.asr.deepseek.reason, 'account-token-rejected')
  })
})

test('handleAsr validates size and forwards a multipart WAV', async () => {
  await withEnv('sk-test', async () => {
    const ctx = fakeCtx()
    assert.equal((await handleAsr(asrRequest(new Uint8Array(0)), ctx, SETTINGS, createHostState())).status, 400)
    assert.equal((await handleAsr(asrRequest(new Uint8Array(8 * 1024 * 1024 + 1)), ctx, SETTINGS, createHostState())).status, 413)

    let seen
    const response = await withFetch(async (url, init) => {
      seen = { url, init }
      return Response.json({ text: '你好，世界', duration_ms: 3200 })
    }, () => handleAsr(asrRequest(new Uint8Array([82, 73, 70, 70])), ctx, SETTINGS, createHostState()))

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { text: '你好，世界', durationMs: 3200 })
    assert.equal(seen.url, 'https://api.deepseek.com/v1/tools/asr')
    assert.equal(seen.init.headers.Authorization, 'Bearer sk-test')
    assert.ok(seen.init.body instanceof FormData)
    const file = seen.init.body.get('file')
    assert.ok(file instanceof Blob)
    assert.equal(file.size, 4)
  })
})

test('handleStatus reports availability, route, and local recognition without network', async () => {
  await withEnv('sk-test', async () => {
    const ctx = fakeCtx({
      agents: {
        get: () => ({ session: { id: 's1' }, model: { current: () => ({ provider: 'deepseek-official', model: 'deepseek-flash' }) } }),
      },
      speechToText: { snapshot: () => ({ providers: [{ id: 'sensevoice-local' }] }) },
    })
    const response = await withFetch(async () => { throw new Error('status must not use the network') }, () => handleStatus(
      new Request('http://localhost/api/lyrics/status?sessionId=s1'),
      ctx,
      SETTINGS,
      createHostState(),
    ))
    const payload = await response.json()
    assert.deepEqual(payload.llm, { provider: 'deepseek-official', official: true })
    assert.equal(payload.asr.deepseek.available, true)
    assert.equal(payload.asr.deepseek.source, 'api-key')
    assert.equal(payload.tts.deepseek.available, true)
    assert.deepEqual(payload.tts.deepseek.voices, VOICES)
    assert.equal(payload.local.sensevoice, true)
    assert.equal(payload.prompt.default, DEFAULT_SECTION)
    assert.equal(payload.prompt.custom, null)
  })
})

test('handleSelftest runs TTS then ASR and reports the transcript', async () => {
  await withEnv('sk-test', async () => {
    const urls = []
    const ctx = fakeCtx()
    const response = await withFetch(async (url) => {
      urls.push(url)
      if (url.endsWith('/tts')) {
        return new Response(new Uint8Array([82, 73, 70, 70]), { status: 200, headers: { 'content-type': 'audio/wav' } })
      }
      return Response.json({ text: '你好，这是一次语音测试。', duration_ms: 1500 })
    }, () => handleSelftest(new Request('http://localhost/api/lyrics/selftest', { method: 'POST' }), ctx, SETTINGS, createHostState()))
    const payload = await response.json()
    assert.equal(payload.ok, true)
    assert.equal(payload.text, '你好，这是一次语音测试。')
    assert.equal(payload.ttsBytes, 4)
    assert.equal(urls.length, 2)
    assert.ok(urls[0].endsWith('/v1/tools/tts'))
    assert.ok(urls[1].endsWith('/v1/tools/asr'))
  })
})
