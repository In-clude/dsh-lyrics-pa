/**
 * dsh-lyrics — browser half (GENERATED — do not edit).
 *
 * Built by scripts/build-client.mjs from these source modules:
 *   client/index.js
 *   client/dict.js
 *   client/actions.js
 *   client/store.js
 *   client/ui.js
 *   client/format.js
 *   client/settings.js
 *   client/engine.js
 *   client/registry.js
 *   client/audio.js
 *   client/speaker.js
 *
 * Edit the sources under client/, then run `node scripts/build-client.mjs`.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-lyrics',
  factory(require) {
    const modules = new Map()
    const cache = new Map()
    const evaluating = new Set()
    function __require(id) {
      const body = modules.get(id)
      if (body === undefined) return require(id)
      if (evaluating.has(id)) throw new Error('dsh-lyrics: circular import ' + JSON.stringify(id))
      const cached = cache.get(id)
      if (cached !== undefined) return cached
      const exports = {}
      cache.set(id, exports)
      evaluating.add(id)
      try {
        body(exports)
      } finally {
        evaluating.delete(id)
      }
      return exports
    }
    modules.set('index', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, index, the plugin wiring itself.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const { NS, DICT } = __require('dict')
      const { createActions } = __require('actions')
      const { createStore } = __require('store')
      const { injectStyles, LyricsPresence, LyricsHeroButton, LyricsSectionIcon, LyricsSettings } = __require('ui')

      /** @typedef {import('./types.js').PluginContext} PluginContext */

      /** Browser services this plugin depends on. */
      const inject = ['remote', 'slots', 'locale']

      /**
       * Register the locale, the styles, and the four slot occupants.
       * @param {PluginContext} ctx
       * @returns {void}
       */
      function apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en }))
        ctx.effect(() => injectStyles())
        const store = createStore()
        const actions = createActions(ctx, store)
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'lyrics',
          order: 6,
          locale: NS,
          inject: () => actions,
        }, LyricsPresence))
        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
          name: 'conversation.hero.options',
          id: 'lyrics',
          order: 6,
          locale: NS,
          inject: () => actions,
        }, LyricsHeroButton))
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'lyrics',
          order: 60,
          label: 'Lyrics',
          locale: NS,
          inject: () => ({
            store,
            refreshStatus: actions.refreshStatus,
            runSelfTest: actions.runSelfTest,
            updateSettings: actions.updateSettings,
            savePrompt: actions.savePrompt,
          }),
        }, LyricsSettings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'lyrics',
          order: 60,
          inject: () => ({}),
        }, LyricsSectionIcon))
      }

      Object.assign(exports, { inject, apply })
    })
    modules.set('dict', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, dict: the locale namespace and both dictionaries registered through the Client locale service.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      /** @typedef {import('./types.js').LocaleDict} LocaleDict */

      /** Locale namespace this plugin registers and every slot carries. */
      const NS = 'lyrics'

      /** @type {LocaleDict} */
      const DICT = {
        zh: {
          open: '语音对话',
          tagline: 'Lyrics',
          startLabel: '开始语音对话（会请求麦克风）',
          close: '关闭语音',
          continue: '继续听',
          resumeSpeaking: '继续朗读',
          interrupted: '被打断',
          stopSpeaking: '停止朗读',
          'phase.off': '待机',
          'phase.requesting': '连接麦克风…',
          'phase.arming': '准备语音模式…',
          'phase.listening': '在听',
          'phase.speech': '在听你说',
          'phase.transcribing': '转写中',
          'phase.submitting': '记下了',
          'phase.speaking': '说话中',
          'phase.paused': '先停一下',
          'phase.idle': '点击继续',
          'phase.error': '出错了',
          'badge.thinking': '思考中',
          'badge.queued': '排队中',
          'settings.title': 'Lyrics',
          'settings.open': '语音设置',
          'settings.close': '关闭',
          'settings.asr': '语音识别',
          'settings.tts': '语音合成',
          'settings.auto': '自动',
          'settings.deepseek': 'DeepSeek 在线',
          'settings.sensevoice': 'SenseVoice 本地',
          'settings.system': '系统语音',
          'settings.voice': 'DeepSeek 音色',
          'settings.stella': '海星（女声）',
          'settings.tide': '暗潮（男声）',
          'settings.systemVoice': '系统声音',
          'settings.systemVoiceAuto': '自动选择',
          'settings.rate': '语速（系统语音）',
          'settings.language': '本地识别语言',
          'settings.handsFree': '读完继续听',
          'settings.speakMode': '朗读方式',
          'settings.stream': '边生成边读',
          'settings.final': '只读最终回复',
          'settings.bargeIn': '允许插话打断',
          'settings.sensitivity': '打断灵敏度',
          'settings.low': '低',
          'settings.medium': '中',
          'settings.high': '高',
          'settings.test': '试听',
          'settings.selftest': '自检 TTS → ASR',
          'settings.refresh': '刷新状态',
          'settings.testing': '自检中…',
          'settings.status': '引擎状态',
          'settings.onlineReady': 'DeepSeek 语音可用',
          'settings.onlineMissing': 'DeepSeek 语音不可用',
          'settings.localReady': 'SenseVoice 已启用',
          'settings.localMissing': 'SenseVoice 未启用',
          'settings.latency': '末轮延迟',
          'settings.firstText': '首字',
          'settings.firstAudio': '首声',
          'settings.billing': '在线语音会把音频/文本发给 DeepSeek 并按量计费（价格以官方文档为准）。本地引擎不出本机。',
          'settings.note': '语音模式只朗读回复中单独一行 --- 之前的部分（不超过 100 个中文字符）；分隔符之后的细节只显示在对话里，不会被朗读。长任务交给后台执行。',
          'settings.selftestCost': '自检会真实调用一次 TTS 与 ASR，产生极少量费用。',
          'settings.lang.auto': '自动',
          'settings.lang.zh': '中文',
          'settings.lang.en': '英语',
          'settings.lang.yue': '粤语',
          'settings.lang.ja': '日语',
          'settings.lang.ko': '韩语',
          'settings.selftestOk': '自检通过',
          'settings.selftestFail': '自检失败',
          'settings.noCredential': '没有 DeepSeek 凭据',
          'settings.accountRejected': '账号登录令牌不被语音 API 接受，请配置 API Key',
          'settings.retry': '重试',
          'settings.prompt': '语音提示词',
          'settings.promptHint': '语音模式开启时，这段文字会插入系统提示词。保存后从下一回合生效；「恢复默认」回到内置版本。',
          'settings.promptSave': '保存提示词',
          'settings.promptReset': '恢复默认',
          'settings.promptSaved': '已保存',
          'settings.promptFailed': '保存失败',
          'settings.promptUsingDefault': '内置默认',
          'settings.promptCustom': '自定义',
          'settings.promptUnavailable': '无法从宿主读取默认提示词，可先手动输入。',
          'error.mic': '无法访问麦克风，请检查浏览器权限。',
          'error.micMissing': '这个浏览器不支持麦克风录音。',
          'error.micPermission': '麦克风权限被拒绝，请在浏览器设置里允许。',
          'error.device': '麦克风被占用或已断开。',
          'error.asr': '识别失败',
          'error.tts': '朗读失败，已改用系统语音。',
          'error.noEngine': '没有可用的语音识别：请配置 DEEPSEEK_API_KEY，或启用本地语音输入。',
          'error.status': '无法读取语音服务状态。',
          'error.network': '网络连接失败',
          'error.auth': 'DeepSeek 凭据被拒绝',
          'notice.empty': '没听清，再说一次。',
          'notice.queued': '已记下，这一步做完就回答你。',
          'notice.modeFallback': '语音模式提示词未生效，改用文本指令。',
          'notice.ttsBlocked': '浏览器阻止了自动播放，请点一下页面。',
          'notice.truncated': '其余内容我放在对话里了。',
          'badge.backend': '后台',
        },
        en: {
          open: 'Voice',
          tagline: 'Lyrics',
          startLabel: 'Start a voice conversation (asks for the microphone)',
          close: 'Close voice',
          continue: 'Resume listening',
          resumeSpeaking: 'Resume reading',
          interrupted: 'Interrupted',
          stopSpeaking: 'Stop speaking',
          'phase.off': 'Idle',
          'phase.requesting': 'Connecting microphone…',
          'phase.arming': 'Preparing voice mode…',
          'phase.listening': 'Listening',
          'phase.speech': 'Hearing you',
          'phase.transcribing': 'Transcribing',
          'phase.submitting': 'Noted',
          'phase.speaking': 'Speaking',
          'phase.paused': 'Paused',
          'phase.idle': 'Click to resume',
          'phase.error': 'Error',
          'badge.thinking': 'Thinking',
          'badge.queued': 'Queued',
          'settings.title': 'Lyrics',
          'settings.open': 'Voice settings',
          'settings.close': 'Close',
          'settings.asr': 'Recognition',
          'settings.tts': 'Speech',
          'settings.auto': 'Auto',
          'settings.deepseek': 'DeepSeek',
          'settings.sensevoice': 'SenseVoice (local)',
          'settings.system': 'System voice',
          'settings.voice': 'DeepSeek voice',
          'settings.stella': 'Stella (female)',
          'settings.tide': 'Tide (male)',
          'settings.systemVoice': 'System voice',
          'settings.systemVoiceAuto': 'Automatic',
          'settings.rate': 'Rate (system voice)',
          'settings.language': 'Local recognition language',
          'settings.handsFree': 'Keep listening after speech',
          'settings.speakMode': 'Read aloud',
          'settings.stream': 'While generating',
          'settings.final': 'Final reply only',
          'settings.bargeIn': 'Allow interruptions',
          'settings.sensitivity': 'Interrupt sensitivity',
          'settings.low': 'Low',
          'settings.medium': 'Medium',
          'settings.high': 'High',
          'settings.test': 'Preview',
          'settings.selftest': 'Self-test TTS → ASR',
          'settings.refresh': 'Refresh status',
          'settings.testing': 'Testing…',
          'settings.status': 'Engines',
          'settings.onlineReady': 'DeepSeek speech available',
          'settings.onlineMissing': 'DeepSeek speech unavailable',
          'settings.localReady': 'SenseVoice enabled',
          'settings.localMissing': 'SenseVoice not enabled',
          'settings.latency': 'Last turn',
          'settings.firstText': 'first text',
          'settings.firstAudio': 'first audio',
          'settings.billing': 'Online speech sends audio/text to DeepSeek and is billed by usage (see the official pricing). Local engines stay on this machine.',
          'settings.note': 'Voice mode reads only the part before a line containing just --- (at most 100 Chinese characters); everything after that separator stays in the chat and is never read aloud. Long tasks go to the background.',
          'settings.selftestCost': 'The self-test performs one real TTS and ASR call and costs a tiny amount.',
          'settings.lang.auto': 'Auto',
          'settings.lang.zh': 'Chinese',
          'settings.lang.en': 'English',
          'settings.lang.yue': 'Cantonese',
          'settings.lang.ja': 'Japanese',
          'settings.lang.ko': 'Korean',
          'settings.selftestOk': 'Self-test passed',
          'settings.selftestFail': 'Self-test failed',
          'settings.noCredential': 'No DeepSeek credential',
          'settings.accountRejected': 'Account token is not accepted by the speech API; configure an API key',
          'settings.retry': 'Retry',
          'settings.prompt': 'Voice prompt',
          'settings.promptHint': 'While voice mode is on, this text is inserted into the system prompt. A save applies from the next turn; Restore default returns to the built-in text.',
          'settings.promptSave': 'Save prompt',
          'settings.promptReset': 'Restore default',
          'settings.promptSaved': 'Saved',
          'settings.promptFailed': 'Save failed',
          'settings.promptUsingDefault': 'Built-in default',
          'settings.promptCustom': 'Custom',
          'settings.promptUnavailable': 'The host default is unavailable; type the text you want.',
          'error.mic': 'Cannot access the microphone. Check the browser permission.',
          'error.micMissing': 'This browser cannot record audio.',
          'error.micPermission': 'Microphone permission was denied. Allow it in the browser.',
          'error.device': 'The microphone is busy or disconnected.',
          'error.asr': 'Recognition failed',
          'error.tts': 'Speech failed; falling back to the system voice.',
          'error.noEngine': 'No recognizer available: configure DEEPSEEK_API_KEY or enable local voice input.',
          'error.status': 'Cannot read the speech service status.',
          'error.network': 'Network request failed',
          'error.auth': 'DeepSeek credential rejected',
          'notice.empty': 'I did not catch that; say it again.',
          'notice.queued': 'Noted; I will answer as soon as this step finishes.',
          'notice.modeFallback': 'Voice prompt unavailable; using a text instruction instead.',
          'notice.ttsBlocked': 'The browser blocked autoplay; click the page once.',
          'notice.truncated': 'The rest is in the chat.',
          'badge.backend': 'Background',
        },
      }

      Object.assign(exports, { NS, DICT })
    })
    modules.set('actions', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, actions: status, self-test, voice-mode command, and connection-reset wiring.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const { errorText } = __require('format')

      /** @typedef {import('./types.js').PluginContext} PluginContext */
      /** @typedef {import('./types.js').PluginActions} PluginActions */
      /** @typedef {import('./types.js').EngineStatus} EngineStatus */
      /** @typedef {import('./types.js').SpeechRemote} SpeechRemote */
      /** @typedef {import('./types.js').CommandsRemote} CommandsRemote */
      /** @typedef {import('./types.js').Store} Store */

      /**
       * Wire the browser-side actions the presence and the settings page share.
       * @param {PluginContext} ctx
       * @param {Store} store
       * @returns {PluginActions}
       */
      function createActions(ctx, store) {
        /** @type {SpeechRemote | undefined} */
        let speech
        /** @type {CommandsRemote | undefined} */
        let commands
        ctx.inject(['remote.speech'], (scope) => {
          speech = scope.remote.speech
          scope.effect(() => () => { speech = undefined })
        })
        ctx.inject(['remote.commands'], (scope) => {
          commands = scope.remote.commands
          scope.effect(() => () => { commands = undefined })
        })
        /** @type {Set<() => void>} */
        const resetListeners = new Set()

        /**
         * Push the stored voice-mode guidance to the host. The host keeps it in
         * memory, so the page re-pushes on start-up, on reconnect, and right before
         * voice mode turns on.
         * @param {string} text
         * @returns {Promise<{ ok: boolean, message?: string }>}
         */
        const pushPrompt = async (text) => {
          try {
            const response = await fetch('/api/lyrics/prompt', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: typeof text === 'string' ? text : '' }),
            })
            if (!response.ok) {
              const payload = await response.json().catch(() => undefined)
              return { ok: false, message: payload?.error?.message ?? `HTTP ${response.status}` }
            }
            return { ok: true }
          } catch (error) {
            return { ok: false, message: errorText(error) }
          }
        }

        const offReset = ctx.on('connection/reset', () => {
          void pushPrompt(store.getSnapshot().settings.prompt)
          for (const listener of [...resetListeners]) {
            try { listener() } catch (_unavailable) { /* listener failure is contained */ }
          }
        })
        ctx.effect(() => () => {
          try { offReset?.() } catch (_unavailable) { /* noop */ }
          resetListeners.clear()
        })

        // The host restarted with the page (or this is a fresh load): restore the
        // custom guidance before any voice-mode turn can be assembled.
        void pushPrompt(store.getSnapshot().settings.prompt)

        /**
         * Read the host status route for one Session (or the default route).
         * @param {string} sessionId
         * @returns {Promise<EngineStatus | null>}
         */
        const refreshStatus = async (sessionId) => {
          try {
            const response = await fetch('/api/lyrics/status?sessionId=' + encodeURIComponent(sessionId ?? ''))
            if (!response.ok) throw new Error(`status HTTP ${response.status}`)
            /** @type {EngineStatus} */
            const status = await response.json()
            store.set({ status })
            return status
          } catch (_unavailable) {
            store.set({ status: null })
            return null
          }
        }

        /**
         * Run the paid TTS → ASR round trip and publish the result for the settings page.
         * @returns {Promise<void>}
         */
        const runSelfTest = async () => {
          store.set({ selftest: { status: 'running' } })
          try {
            const response = await fetch('/api/lyrics/selftest', { method: 'POST' })
            const payload = await response.json().catch(() => undefined)
            if (!response.ok || payload?.ok !== true) {
              store.set({ selftest: { status: 'error', message: payload?.error?.message ?? `HTTP ${response.status}` } })
              return
            }
            store.set({ selftest: { status: 'ok', text: payload.text, latencyMs: payload.latencyMs } })
          } catch (error) {
            store.set({ selftest: { status: 'error', message: errorText(error) } })
          }
        }

        return {
          store,
          hasSpeech: () => speech !== undefined,
          transcribeLocal: async (audioBase64, language, signal) => {
            if (speech === undefined) throw new Error('SPEECH_UNAVAILABLE')
            const result = await speech.transcribe({ audioBase64, providerId: 'sensevoice-local', language }, signal)
            if (!result.ok) throw new Error(result.error?.message ?? 'transcription failed')
            return result.value
          },
          setVoiceMode: async (sessionId, enabled) => {
            if (commands === undefined) return { ok: false, reason: 'commands-unavailable' }
            try {
              // Ship the guidance first so the section never turns on with stale text.
              if (enabled) await pushPrompt(store.getSnapshot().settings.prompt)
              const result = await commands.execute(sessionId, enabled ? '/voice on' : '/voice off', [])
              if (!result.ok) return { ok: false, reason: result.error?.message ?? 'command-failed' }
              return { ok: result.value !== undefined, reason: result.value === undefined ? 'command-unmatched' : undefined }
            } catch (error) {
              return { ok: false, reason: errorText(error) }
            }
          },
          report: async (sessionId, text) => {
            // One `voice` command row in the conversation; the host command settles
            // the text as its result, and command lifecycles never reach the model.
            if (commands === undefined || typeof sessionId !== 'string' || sessionId === '') return false
            const message = String(text ?? '').replace(/\s+/gu, ' ').trim()
            if (message === '') return false
            try {
              const result = await commands.execute(sessionId, '/voice notice ' + message, [])
              return result.ok && result.value !== undefined
            } catch (_unavailable) {
              return false
            }
          },
          refreshStatus,
          runSelfTest,
          updateSettings: (patch) => store.patchSettings(patch),
          savePrompt: async (text) => {
            const result = await pushPrompt(text)
            // Keep the persisted value and the host in step: a rejected text must not
            // leave the page claiming a guidance the host never received.
            if (result.ok) store.patchSettings({ prompt: text })
            return result
          },
          onConnectionReset: (listener) => {
            resetListeners.add(listener)
            return () => { resetListeners.delete(listener) }
          },
        }
      }

      Object.assign(exports, { createActions })
    })
    modules.set('store', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, store: one observable store for settings, service status, latency, and self-test.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const React = __require('react')
      const { loadSettings, normalizeSettings, saveSettings } = __require('settings')

      /** @typedef {import('./types.js').Store} Store */
      /** @typedef {import('./types.js').StoreSnapshot} StoreSnapshot */

      /**
       * Create the shared store: settings, host status, self-test, and latency.
       * @returns {Store}
       */
      function createStore() {
        /** @type {StoreSnapshot} */
        let snapshot = {
          settings: loadSettings(),
          status: null,
          selftest: null,
          latency: { asr: 0, firstText: 0, firstSpeech: 0 },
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
      function useStore(store) {
        return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
      }

      Object.assign(exports, { createStore, useStore })
    })
    modules.set('ui', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, ui: the React surface — composer-dock presence, settings section, and section icon.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const React = __require('react')
      const { DICT } = __require('dict')
      const { normalizeSettings } = __require('settings')
      const { VoiceEngine } = __require('engine')
      const { engineRegistry } = __require('registry')
      const { useStore } = __require('store')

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
      function initialSnapshot() {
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
      function LyricsHeroButton(props) {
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
      function LyricsPresence(props) {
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
      function injectStyles() {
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
      function LyricsSectionIcon(props) {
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
      function LyricsSettings(props) {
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

      Object.assign(exports, { initialSnapshot, LyricsHeroButton, LyricsPresence, injectStyles, LyricsSectionIcon, LyricsSettings })
    })
    modules.set('format', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, format: pure text, timing, and error-description helpers. No DOM, no React.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      /** Options for {@link takeSpeech}: sentence sizing thresholds. @typedef {{ maxLength?: number, minLength?: number }} TakeOptions */

      const ACKNOWLEDGEMENTS = new Set(['嗯', '嗯嗯', '嗯呢', '好', '好的', '好哒', '对', '对的', '是的', 'ok', 'okay'])
      const TERMINATORS = '。！？!?；;…\n'

      /**
       * Clamp a number into an inclusive range.
       * @param {number} value
       * @param {number} min
       * @param {number} max
       * @returns {number}
       */
      function clamp(value, min, max) {
        return value < min ? min : (value > max ? max : value)
      }

      /**
       * The line that separates a spoken reply from display-only details.
       * Voice-mode replies put `---` on its own line; everything after it is shown
       * in the chat but never read aloud.
       */
      const DETAIL_SEPARATOR = /^[ \t]*-{3,}[ \t\r]*$/m

      /**
       * The part of a reply a voice reads: everything before the explicit `---`
       * separator. A partial separator line still streaming in is held back, so the
       * spoken prefix never grows, shrinks, or re-appears.
       * @param {unknown} input
       * @returns {string}
       */
      function speechPart(input) {
        if (typeof input !== 'string') return ''
        const text = input.replace(/^\s+/, '')
        const found = DETAIL_SEPARATOR.exec(text)
        let head = found === null ? text : text.slice(0, found.index)
        const lineBreak = head.lastIndexOf('\n')
        const tail = head.slice(lineBreak + 1)
        // An unfinished separator ("-", "--") must not be spoken as content.
        if (/^[ \t]*-{1,2}$/.test(tail)) head = head.slice(0, head.length - tail.length)
        return head.trim()
      }

      /**
       * Strip formatting a voice should not read: code fences, markdown, URLs, emoji.
       * @param {unknown} input
       * @returns {string}
       */
      function stripForSpeech(input) {
        if (typeof input !== 'string') return ''
        let value = input
        value = value.replace(/```[\s\S]*?```/g, ' ')
        value = value.replace(/~~~[\s\S]*?~~~/g, ' ')
        value = value.replace(/`[^`\n]*`/g, ' ')
        value = value.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        value = value.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        value = value.replace(/^#{1,6}\s+/gm, '')
        value = value.replace(/^>\s?/gm, '')
        value = value.replace(/^\s*\|.*\|\s*$/gm, '')
        value = value.replace(/(^|\n)[ \t]*(?:[-*+]|\d+[.)])[ \t]+([^\n]*)/g,
          (_match, lead, item) => `${lead === '' ? '' : '；'}${String(item).trim()}`)
        value = value.replace(/<[^>]*>/g, ' ')
        value = value.replace(/https?:\/\/\S+/g, ' ')
        value = value.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
        value = value.replace(/[*_~#]/g, '')
        value = value.replace(/^[；;]+/, '')
        value = value.replace(/\s+/g, ' ').trim()
        return value
      }

      /**
       * Cut one long sentence at a punctuation boundary near the limit.
       * @param {string} sentence
       * @param {number} maxLength
       * @returns {string[]}
       */
      function splitByLength(sentence, maxLength) {
        if (sentence.length <= maxLength) return [sentence]
        const pieces = []
        let rest = sentence
        while (rest.length > maxLength) {
          let cut = -1
          for (let index = maxLength; index > maxLength / 2; index -= 1) {
            if ('，,、；; '.includes(rest[index - 1])) { cut = index; break }
          }
          if (cut < 0) cut = maxLength
          pieces.push(rest.slice(0, cut).trim())
          rest = rest.slice(cut).trim()
        }
        if (rest !== '') pieces.push(rest)
        return pieces.filter(piece => piece !== '')
      }

      /**
       * Take the sentences that are ready to speak out of a growing transcript.
       * @param {string} text
       * @param {boolean} [final] Flush the unfinished tail when true.
       * @param {TakeOptions} [options]
       * @returns {{ sentences: string[], consumed: number }}
       */
      function takeSpeech(text, final, options) {
        const maxLength = options?.maxLength ?? 120
        const minLength = options?.minLength ?? 6
        const pieces = []
        let start = 0
        let lastEnd = 0
        for (let index = 0; index < text.length; index += 1) {
          if (TERMINATORS.includes(text[index])) {
            const piece = text.slice(start, index + 1).trim()
            if (piece !== '') pieces.push(piece)
            start = index + 1
            lastEnd = start
          }
        }
        const tail = text.slice(start)
        if (final && tail.trim() !== '') {
          pieces.push(tail.trim())
          lastEnd = text.length
        }
        const merged = []
        for (let index = 0; index < pieces.length; index += 1) {
          let piece = pieces[index]
          while (piece.length < minLength && index + 1 < pieces.length) {
            index += 1
            piece += pieces[index]
          }
          merged.push(...splitByLength(piece, maxLength))
        }
        return { sentences: merged.filter(piece => piece !== ''), consumed: lastEnd }
      }

      /**
       * Whether a short transcript is just an acknowledgement ("嗯", "好的", "ok").
       * @param {unknown} text
       * @returns {boolean}
       */
      function isAcknowledgement(text) {
        const clean = String(text).replace(/[\s。，、,.]/g, '').toLowerCase()
        return clean.length > 0 && clean.length <= 4 && ACKNOWLEDGEMENTS.has(clean)
      }

      /**
       * Monotonic-ish millisecond clock for latency and level sampling.
       * @returns {number}
       */
      function nowMs() {
        return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now()
      }

      /**
       * Describe an unknown thrown value as one line of text.
       * @param {unknown} error
       * @returns {string}
       */
      function errorText(error) {
        const message = error !== null && typeof error === 'object' && 'message' in error ? error.message : String(error)
        return message === 'undefined' ? 'unknown' : /** @type {string} */ (message)
      }

      Object.assign(exports, { clamp, DETAIL_SEPARATOR, speechPart, stripForSpeech, takeSpeech, isAcknowledgement, nowMs, errorText })
    })
    modules.set('settings', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, settings: defaults, validation, persistence, and the ASR/TTS engine choice policy.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const { clamp } = __require('format')

      /** @typedef {import('./types.js').Settings} Settings */
      /** @typedef {import('./types.js').EngineStatus} EngineStatus */
      /** @typedef {import('./types.js').EngineKind} EngineKind */
      /** @typedef {import('./types.js').EngineChoice} EngineChoice */

      const SETTINGS_KEY = 'dsh.lyrics.settings.v1'

      /** @type {Settings} */
      const DEFAULTS = {
        asrEngine: 'auto',
        ttsEngine: 'auto',
        deepseekVoice: 'stella',
        systemVoice: '',
        rate: 1,
        language: 'zh',
        handsFree: true,
        speakMode: 'stream',
        bargeIn: true,
        bargeSensitivity: 'medium',
        prompt: '',
      }

      /** @type {Record<string, readonly string[]>} */
      const ALLOWED = {
        asrEngine: ['auto', 'deepseek', 'sensevoice'],
        ttsEngine: ['auto', 'deepseek', 'system'],
        deepseekVoice: ['stella', 'tide'],
        language: ['auto', 'zh', 'en', 'yue', 'ja', 'ko'],
        speakMode: ['stream', 'final'],
        bargeSensitivity: ['low', 'medium', 'high'],
      }

      /**
       * Validate a stored or patched settings object, keeping known fields only.
       * @param {unknown} raw
       * @returns {Settings}
       */
      function normalizeSettings(raw) {
        const source = raw !== null && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {}
        const next = { ...DEFAULTS }
        const writable = /** @type {Record<string, unknown>} */ (next)
        for (const key of Object.keys(ALLOWED)) {
          if ((/** @type {readonly string[]} */ (ALLOWED[key])).includes(/** @type {string} */ (source[key]))) writable[key] = source[key]
        }
        if (typeof source.systemVoice === 'string') next.systemVoice = source.systemVoice
        // Custom voice-mode guidance; an empty string means the host default is used.
        if (typeof source.prompt === 'string') next.prompt = source.prompt
        const rate = Number(source.rate)
        if (Number.isFinite(rate)) next.rate = clamp(rate, 0.8, 1.3)
        if (typeof source.handsFree === 'boolean') next.handsFree = source.handsFree
        if (typeof source.bargeIn === 'boolean') next.bargeIn = source.bargeIn
        return next
      }

      /**
       * Read the settings this browser persisted, falling back to the defaults.
       * @returns {Settings}
       */
      function loadSettings() {
        try {
          const raw = window.localStorage.getItem(SETTINGS_KEY)
          return normalizeSettings(raw === null ? undefined : JSON.parse(raw))
        } catch (_unavailable) {
          return normalizeSettings(undefined)
        }
      }

      /**
       * Persist settings for this browser; a private-mode failure stays page-local.
       * @param {Settings} settings
       * @returns {void}
       */
      function saveSettings(settings) {
        try {
          window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
        } catch (_unavailable) {
          // Private mode or a full store: settings stay for this page only.
        }
      }

      /**
       * Pick the ASR/TTS engines to attempt, preferring DeepSeek on the official route.
       * @param {Settings} settings
       * @param {EngineStatus | null | undefined} status Host status, or null when unknown.
       * @param {boolean} hasSpeech Whether local SenseVoice is available.
       * @returns {EngineChoice}
       */
      function chooseEngines(settings, status, hasSpeech) {
        if (status === null || status === undefined) {
          const asr = settings.asrEngine === 'sensevoice' && hasSpeech
            ? 'sensevoice'
            : (hasSpeech && settings.asrEngine === 'auto' ? 'sensevoice' : 'deepseek')
          return { asr, tts: settings.ttsEngine === 'system' ? 'system' : 'deepseek' }
        }
        const deepAsr = Boolean(status?.asr?.deepseek?.available)
        const deepTts = Boolean(status?.tts?.deepseek?.available)
        const local = Boolean(hasSpeech && status?.local?.sensevoice)
        const official = Boolean(status?.llm?.official)
        /** @type {EngineKind | 'auto'} */
        let asr = settings.asrEngine
        if (asr === 'auto') asr = deepAsr && (official || !local) ? 'deepseek' : (local ? 'sensevoice' : (deepAsr ? 'deepseek' : 'none'))
        if (asr === 'sensevoice' && !local) asr = deepAsr ? 'deepseek' : 'none'
        if (asr === 'deepseek' && !deepAsr) asr = local ? 'sensevoice' : 'none'
        let tts = settings.ttsEngine
        if (tts === 'auto') tts = deepTts ? 'deepseek' : 'system'
        if (tts === 'deepseek' && !deepTts) tts = 'system'
        return /** @type {EngineChoice} */ ({ asr, tts })
      }

      Object.assign(exports, { DEFAULTS, ALLOWED, normalizeSettings, loadSettings, saveSettings, chooseEngines })
    })
    modules.set('engine', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, engine: one state machine per Session that wires capture, recognition, the speech gate,
       * barge-in, and the host voice-mode command.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      const { DICT } = __require('dict')
      const { chooseEngines } = __require('settings')
      const { nowMs, clamp, stripForSpeech, speechPart, takeSpeech, isAcknowledgement } = __require('format')
      const { VadState, Microphone, encodeWav, concatSamples, base64Of, rmsOf, median, resampleTo16k } = __require('audio')
      const { Speaker } = __require('speaker')

      /** @typedef {import('./types.js').EngineOptions} EngineOptions */
      /** @typedef {import('./types.js').EngineActions} EngineActions */
      /** @typedef {import('./types.js').EngineChoice} EngineChoice */
      /** @typedef {import('./types.js').EngineStatus} EngineStatus */
      /** @typedef {import('./types.js').Snapshot} Snapshot */
      /** @typedef {import('./types.js').Phase} Phase */
      /** @typedef {import('./types.js').Latency} Latency */
      /** @typedef {import('./types.js').ChatSnapshot} ChatSnapshot */
      /** @typedef {import('./types.js').ChatNode} ChatNode */
      /** @typedef {import('./types.js').ChatBlock} ChatBlock */
      /** @typedef {import('./types.js').Store} Store */
      /** @typedef {import('./types.js').Settings} Settings */
      /** @typedef {import('./types.js').SelftestState} SelftestState */
      /** @typedef {import('./types.js').TranslateFn} TranslateFn */

      const MODE_KEY = 'dsh.lyrics.mode.'
      const MAX_SPOKEN_CHARS = 1500
      const HINT_MS = 4000
      const VOICE_FALLBACK = '（语音模式：分隔符之前用简短口语回答，不超过 100 个中文字符；单独一行的 --- 之后是细节，只显示、不朗读。）'

      /**
       * One Session's voice loop: capture, recognition, the speech gate, barge-in.
       */
      class VoiceEngine {
        /**
         * @param {EngineOptions} options
         */
        constructor(options) {
          this.actions = options.actions
          this.sessionId = options.sessionId
          this.submitText = options.submitText
          this.onState = options.onState
          this.translate = /** @type {TranslateFn} */ (typeof options.translate === 'function'
            ? options.translate
            : (key) => DICT.zh[key] ?? key)
          this.store = options.store
          const initial = this.store.getSnapshot()
          this.settings = initial.settings
          this.phase = /** @type {Phase} */ ('off')
          this.enabled = false
          this.error = ''
          this.notice = ''
          this.level = 0
          this.running = false
          this.pending = 0
          this.status = initial.status
          this.engines = /** @type {EngineChoice} */ ({ asr: 'none', tts: 'system' })
          this.latency = initial.latency
          this.selftest = initial.selftest
          this.fallback = false
          this.chat = /** @type {ChatSnapshot} */ ({ partial: undefined, nodes: [] })
          this.epochTurn = 0
          this.submitted = false
          this.startedBlank = options.blankSession === true
          this.spoken = /** @type {Map<string, { spoken: number }>} */ (new Map())
          this.truncated = /** @type {Set<string>} */ (new Set())
          this.suppressed = /** @type {Set<number>} */ (new Set())
          this.deferred = /** @type {string[]} */ ([])
          this.ring = /** @type {Float32Array[]} */ ([])
          this.utterance = /** @type {Float32Array[]} */ ([])
          this.captureRate = 16000
          this.noiseFloorValue = 0.008
          this.modeArmed = false
          this.previewSpeaker = /** @type {Speaker | undefined} */ (undefined)
          this.turnStartedAt = 0
          this.vad = new VadState({})
          this.noiseFrames = /** @type {number[]} */ ([])
          this.calibratingUntil = 0
          this.calibrating = false
          this.levelAt = 0
          this.lastLevelAt = 0
          this.speechStartedAt = 0
          this.playbackBaseline = 0
          this.playbackStartedAt = 0
          this.bargeFrames = 0
          this.frameMs = 64
          this.mic = /** @type {Microphone | undefined} */ (undefined)
          this.abort = new AbortController()
          this.speaker = new Speaker({
            engine: this.engines.tts,
            getSettings: () => this.settings,
            fetchSpeech: (text) => this.fetchSpeech(text),
            onActive: (active) => { this.onSpeakerActive(active) },
            onError: (error) => { this.onSpeakerError(error) },
          })
          this.destroyed = false
          this.generation = 0
          this.suspended = false
          this.hintMs = Number(options.hintMs) > 0 ? Number(options.hintMs) : HINT_MS
          /** @type {ReturnType<typeof setTimeout> | undefined} */
          this.hintTimer = undefined
          this.needsCalibration = true
          this.unsubscribeStore = this.store.subscribe(() => {
            const next = this.store.getSnapshot()
            const previous = this.settings
            this.settings = next.settings
            this.status = next.status
            this.selftest = next.selftest
            this.latency = next.latency
            if (previous.ttsEngine !== next.settings.ttsEngine || previous.asrEngine !== next.settings.asrEngine) {
              this.engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
              this.speaker.setEngine(this.engines.tts)
            }
            this.emit()
          })
        }

        /**
         * Adopt the chat projection and ask the host for the current status.
         * @param {ChatSnapshot} chat
         * @returns {void}
         */
        init(chat) {
          this.applyChat(chat)
          this.epochTurn = this.maxTurn()
          this.emit()
          void this.actions.refreshStatus(this.sessionId)
        }

        async refreshStatus() {
          await this.actions.refreshStatus(this.sessionId)
        }

        /**
         * Everything the presence renders.
         * @returns {Snapshot}
         */
        snapshot() {
          return {
            phase: this.phase,
            enabled: this.enabled,
            error: this.error,
            notice: this.notice,
            level: this.level,
            running: this.running,
            pending: this.pending,
            status: this.status,
            engines: this.engines,
            settings: this.settings,
            latency: this.latency,
            selftest: this.selftest,
            fallback: this.fallback,
            speaking: this.speaker.busy || this.speaker.paused,
            interrupted: this.speaker.paused,
          }
        }

        emit() {
          if (this.destroyed) return
          this.onState(this.snapshot())
        }

        emitLevel() {
          const stamp = nowMs()
          if (stamp - this.lastLevelAt < 100) return
          this.lastLevelAt = stamp
          this.emit()
        }

        /**
         * Move the state machine and publish the new snapshot.
         * @param {Phase} phase
         * @param {{ error?: string, notice?: string }} [options]
         * @returns {void}
         */
        setPhase(phase, options) {
          const changed = this.phase !== phase
          this.phase = phase
          if (options?.error !== undefined) this.error = options.error
          if (options?.notice !== undefined) this.notice = options.notice
          if (changed && phase === 'listening' && this.needsCalibration) this.beginCalibration()
          if (changed && phase === 'speaking') this.beginPlaybackBaseline()
          this.emit()
          if (changed && (phase === 'listening' || phase === 'idle')) this.flushDeferred()
        }

        flushDeferred() {
          if (this.deferred.length === 0) return
          if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting'
            || this.phase === 'off' || this.phase === 'error' || this.phase === 'paused') return
          const pending = this.deferred
          this.deferred = []
          for (const sentence of pending) this.speaker.enqueue(sentence)
        }

        async enable() {
          if (this.enabled || this.phase === 'requesting' || this.phase === 'arming') return
          this.enabled = true
          this.error = ''
          this.hint('')
          this.fallback = false
          this.generation += 1
          this.abort = new AbortController()
          this.setPhase('requesting')
          this.status = await this.actions.refreshStatus(this.sessionId)
          if (this.status === null) void this.surface(this.t('error.status'))
          this.engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
          this.speaker.setEngine(this.engines.tts)
          if (this.engines.asr === 'none') {
            this.fail(this.t('error.noEngine'))
            return
          }
          try {
            await this.startMicrophone()
          } catch (error) {
            this.fail(this.microphoneError(error))
            return
          }
          this.captureRate = this.mic?.sampleRate ?? 16000
          this.setPhase('arming')
          const mode = await this.actions.setVoiceMode(this.sessionId, true)
          if (!mode.ok) {
            this.fallback = true
            void this.surface(this.t('notice.modeFallback') + (mode.reason ? '（' + mode.reason + '）' : ''))
          }
          this.modeArmed = mode.ok
          try { window.localStorage.setItem(MODE_KEY + this.sessionId, '1') } catch (_unavailable) { /* noop */ }
          this.epochTurn = this.maxTurn()
          this.setPhase('listening')
        }

        async disable() {
          this.enabled = false
          this.generation += 1
          try { this.abort.abort() } catch (_unavailable) { /* noop */ }
          this.speaker.stop()
          await this.stopMicrophone()
          this.clearModeMarker()
          this.spoken.clear()
          this.truncated.clear()
          this.suppressed.clear()
          this.deferred = []
          this.hint('')
          this.setPhase('off')
          if (this.modeArmed) await this.actions.setVoiceMode(this.sessionId, false)
          this.modeArmed = false
        }

        /**
         * Stop everything and surface one error message in the conversation.
         * @param {string} message
         * @returns {void}
         */
        fail(message) {
          this.enabled = false
          this.error = ''
          this.hint('')
          this.setPhase('error')
          void this.surface(message)
          void this.stopMicrophone()
          if (this.modeArmed) void this.actions.setVoiceMode(this.sessionId, false)
          this.modeArmed = false
          this.clearModeMarker()
        }

        /**
         * Post one failure or degradation message into the conversation as a `voice`
         * command row. Command lifecycles are log-only, so no model turn reads the
         * copy; only a missing command channel leaves it in the presence as the last
         * resort.
         * @param {string} text
         * @returns {Promise<void>}
         */
        async surface(text) {
          const message = String(text ?? '').trim()
          if (message === '') return
          let shown = false
          try {
            shown = await this.actions.report(this.sessionId, message)
          } catch (_unavailable) {
            shown = false
          }
          if (this.destroyed) return
          if (shown) {
            this.error = ''
            this.hint('')
            return
          }
          this.error = message
          this.hint('')
        }

        /**
         * Show one transient interaction hint in the dock for a few seconds. The
         * presence swaps it into its label area and brings the phase copy back when
         * it expires, so the composer keeps one line and its width.
         * @param {string} text
         * @returns {void}
         */
        hint(text) {
          const message = String(text ?? '').trim()
          if (this.hintTimer !== undefined) {
            clearTimeout(this.hintTimer)
            this.hintTimer = undefined
          }
          this.notice = message
          if (message !== '') {
            this.hintTimer = setTimeout(() => {
              this.hintTimer = undefined
              if (this.destroyed || this.notice !== message) return
              this.notice = ''
              this.emit()
            }, this.hintMs)
          }
          this.emit()
        }

        /**
         * Translate one locale key through the injected callback.
         * @param {string} key
         * @returns {string}
         */
        t(key) {
          return this.translate(key)
        }

        async startMicrophone() {
          if (this.mic !== undefined) return
          this.mic = new Microphone({
            onFrame: (samples, rate) => { this.onFrame(samples, rate) },
            onLost: () => {
              if (!this.enabled) return
              void this.surface(this.t('error.device'))
              void this.disable()
            },
          })
          await this.mic.start()
        }

        async stopMicrophone() {
          const mic = this.mic
          this.mic = undefined
          if (mic !== undefined) await mic.stop()
        }

        /**
         * Map a microphone failure kind to its localized sentence.
         * @param {unknown} error
         * @returns {string}
         */
        microphoneError(error) {
          switch (/** @type {any} */ (error)?.kind) {
            case 'permission': return this.t('error.micPermission')
            case 'missing': return this.t('error.device')
            case 'unavailable': return this.t('error.micMissing')
            default: return this.t('error.mic')
          }
        }

        clearModeMarker() {
          try { window.localStorage.removeItem(MODE_KEY + this.sessionId) } catch (_unavailable) { /* noop */ }
        }

        /** Remove a stale host-side voice mode left by an unclean page exit. */
        async cleanupStaleMode() {
          let stale = false
          try { stale = window.localStorage.getItem(MODE_KEY + this.sessionId) === '1' } catch (_unavailable) { stale = false }
          if (!stale) return
          this.clearModeMarker()
          await this.actions.setVoiceMode(this.sessionId, false)
        }

        beginCalibration() {
          this.needsCalibration = true
          this.calibrating = true
          this.calibratingUntil = nowMs() + 400
          this.noiseFrames = []
        }

        beginPlaybackBaseline() {
          this.playbackStartedAt = nowMs()
          this.playbackBaseline = 0
          this.bargeFrames = 0
          this.level = 0
          this.emit()
        }

        threshold() {
          const floor = clamp(this.noiseFloor() * 3, 0.012, 0.08)
          return floor
        }

        noiseFloor() {
          return this.noiseFloorValue ?? 0.008
        }

        /**
         * Consume one captured frame: level, calibration, VAD, or barge-in.
         * @param {Float32Array} samples
         * @param {number} sampleRate
         * @returns {void}
         */
        onFrame(samples, sampleRate) {
          const rms = rmsOf(samples)
          const stamp = nowMs()
          this.frameMs = samples.length / sampleRate * 1000
          this.level = clamp(rms / 0.12, 0, 1)
          this.emitLevel()

          this.ring.push(samples)
          if (this.ring.length > 8) this.ring.shift()

          if (!this.enabled) return

          if (this.calibrating) {
            this.noiseFrames.push(rms)
            if (stamp >= this.calibratingUntil) {
              this.calibrating = false
              this.needsCalibration = false
              this.noiseFloorValue = median(this.noiseFrames)
              this.vad.reset(this.threshold())
            }
            return
          }

          if (this.phase === 'speaking') {
            this.detectBargeIn(rms, stamp)
            return
          }

          if (this.phase === 'listening') {
            if (rms < this.threshold()) {
              this.noiseFloorValue = (this.noiseFloorValue ?? 0.008) * 0.995 + rms * 0.005
              this.vad.setThreshold(this.threshold())
            }
            const event = this.vad.push(rms, stamp, this.frameMs)
            if (event === 'start') this.beginUtterance(false)
            return
          }

          if (this.phase === 'speech') {
            this.utterance.push(samples)
            const event = this.vad.push(rms, stamp, this.frameMs)
            if (event === 'end') void this.finishUtterance()
          }
        }

        /**
         * Detect the user talking over playback.
         * @param {number} rms
         * @param {number} stamp
         * @returns {void}
         */
        detectBargeIn(rms, stamp) {
          if (!this.settings.bargeIn) return
          const elapsed = stamp - this.playbackStartedAt
          if (elapsed < 250) {
            this.playbackBaseline = Math.max(this.playbackBaseline * 0.8, rms * 0.2)
            return
          }
          if (elapsed < 300) {
            this.playbackBaseline = Math.max(this.playbackBaseline, rms)
            return
          }
          const factor = this.settings.bargeSensitivity === 'low' ? 2.0 : (this.settings.bargeSensitivity === 'high' ? 1.3 : 1.6)
          const gate = Math.max(this.threshold(), this.playbackBaseline * factor)
          if (rms > gate) {
            this.bargeFrames += 1
            if (this.bargeFrames >= 3) {
              this.bargeFrames = 0
              this.speaker.pause()
              this.beginUtterance(true)
            }
          } else {
            this.bargeFrames = 0
          }
        }

        /**
         * Start collecting one utterance, optionally priming from the pre-roll ring.
         * @param {boolean} withRing
         * @returns {void}
         */
        beginUtterance(withRing) {
          const preroll = withRing ? 5 : 2
          this.utterance = this.ring.slice(-preroll).map(chunk => chunk.slice())
          this.captureRate = this.mic?.sampleRate ?? 16000
          this.vad.reset(this.threshold())
          this.vad.active = true
          this.vad.startedAt = nowMs()
          this.vad.silenceElapsed = 0
          this.speechStartedAt = nowMs()
          this.setPhase('speech')
        }

        async finishUtterance() {
          const chunks = this.utterance
          this.utterance = []
          const generation = this.generation
          const wasPaused = this.speaker.paused
          this.setPhase('transcribing')
          const started = nowMs()
          let text = ''
          try {
            const samples = concatSamples(chunks)
            const resampled = await resampleTo16k(samples, this.captureRate)
            const wav = encodeWav(resampled, 16000)
            text = await this.transcribe(wav)
          } catch (error) {
            if (generation !== this.generation) return
            const message = this.t('error.asr') + '：' + this.describe(error)
            this.error = ''
            this.setPhase('listening')
            void this.surface(message)
            if (this.speaker.paused) this.speaker.resume()
            return
          }
          if (generation !== this.generation) return
          this.setLatency({ asr: Math.round(nowMs() - started) })
          const value = String(text ?? '').trim()
          if (value === '') {
            this.hint(this.t('notice.empty'))
            this.setPhase(this.speaker.paused ? 'speaking' : 'listening')
            if (this.speaker.paused) this.speaker.resume()
            return
          }
          if (isAcknowledgement(value) && wasPaused) {
            this.hint('')
            this.setPhase('speaking')
            this.speaker.resume()
            return
          }
          if (wasPaused) {
            const interrupted = this.chat.partial?.turn
            if (Number.isFinite(interrupted)) this.suppressed.add(/** @type {number} */ (interrupted))
          }
          this.speaker.stop()
          this.submit(value)
        }

        /**
         * Submit the transcript, appending the text-mode fallback when needed.
         * @param {string} text
         * @returns {void}
         */
        submit(text) {
          // The turn this creates is the engine's own: the baseline adoption in
          // onChat must not mistake the user echo for pre-existing history and raise
          // the epoch above the reply it is waiting for.
          this.submitted = true
          const payload = this.fallback ? `${text}\n\n${VOICE_FALLBACK}` : text
          let failed = false
          try {
            this.submitText(payload)
          } catch (error) {
            failed = true
            void this.surface(this.t('error.asr') + '：' + this.describe(error))
          }
          this.turnStartedAt = nowMs()
          this.setLatency({ firstText: 0, firstSpeech: 0 })
          if (!failed) this.hint(this.running ? this.t('notice.queued') : '')
          this.setPhase('listening')
        }

        /**
         * Recognize one complete WAV through the selected ASR engine.
         * @param {Uint8Array} wav
         * @returns {Promise<string>}
         */
        async transcribe(wav) {
          if (this.engines.asr === 'deepseek') {
            const response = await fetch('/api/lyrics/asr?language=' + encodeURIComponent(this.settings.language), {
              method: 'POST',
              headers: { 'Content-Type': 'audio/wav' },
              body: /** @type {any} */ (wav),
              signal: this.abort.signal,
            })
            if (!response.ok) {
              const body = await response.json().catch(() => undefined)
              throw new Error(body?.error?.message ?? `ASR HTTP ${response.status}`)
            }
            const payload = await response.json()
            return String(payload?.text ?? '')
          }
          if (this.engines.asr === 'sensevoice') {
            const result = await this.actions.transcribeLocal(base64Of(wav), this.settings.language, this.abort.signal)
            return String(result?.text ?? '')
          }
          throw new Error('没有可用的语音识别引擎')
        }

        /**
         * Fetch synthesized audio for one sentence.
         * @param {string} text
         * @returns {Promise<Blob>}
         */
        async fetchSpeech(text) {
          const response = await fetch('/api/lyrics/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, voiceId: this.settings.deepseekVoice }),
            signal: this.abort.signal,
          })
          if (!response.ok) {
            const body = await response.json().catch(() => undefined)
            const error = /** @type {Error & { code?: string }} */ (new Error(body?.error?.message ?? `TTS HTTP ${response.status}`))
            error.code = body?.error?.code
            throw error
          }
          return await response.blob()
        }

        /**
         * Turn a thrown value into one localized sentence.
         * @param {unknown} error
         * @returns {string}
         */
        describe(error) {
          const message = /** @type {string} */ (error !== null && typeof error === 'object' && 'message' in error ? error.message : String(error))
          if (message === 'undefined') return 'unknown'
          if (/Failed to fetch|NetworkError|fetch failed|network/i.test(message)) return this.t('error.network')
          if (/HTTP 401|HTTP 403|auth|凭据|credential/i.test(message)) return this.t('error.auth')
          return message
        }

        /**
         * React to the speaker starting or finishing a run of sentences.
         * @param {boolean} active
         * @returns {void}
         */
        onSpeakerActive(active) {
          if (active) {
            if (this.turnStartedAt > 0 && this.latency.firstSpeech === 0) {
              this.setLatency({ firstSpeech: Math.round(nowMs() - this.turnStartedAt) })
            }
            if (this.phase === 'listening' || this.phase === 'paused') this.setPhase('speaking')
            return
          }
          if (this.phase !== 'speaking') return
          if (this.suspended) {
            // The page is hidden: the queue finished, but capture stays off until the
            // page is visible again, so do not fall back into listening here.
            this.setPhase('paused')
            return
          }
          if (this.settings.handsFree) {
            this.setPhase('listening')
            return
          }
          void this.stopMicrophone()
          this.setPhase('idle')
        }

        /**
         * React to a playback failure, falling back to the system voice.
         * @param {Error} error
         * @returns {void}
         */
        onSpeakerError(error) {
          const message = this.describe(error)
          if (message === 'TTS_BLOCKED') {
            void this.surface(this.t('notice.ttsBlocked'))
            return
          }
          if (this.settings.ttsEngine !== 'system' && this.engines.tts === 'deepseek') {
            this.engines = /** @type {EngineChoice} */ ({ ...this.engines, tts: 'system' })
            this.speaker.setEngine('system')
            void this.surface(this.t('error.tts'))
          }
        }

        /**
         * Replace the cached chat projection.
         * @param {ChatSnapshot} chat
         * @returns {void}
         */
        applyChat(chat) {
          if (chat !== undefined) this.chat = chat
        }

        /**
         * The highest turn number currently visible.
         * @returns {number}
         */
        maxTurn() {
          const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
          let max = 0
          for (const node of nodes) if (Number.isFinite(node?.turn) && node.turn > max) max = node.turn
          if (Number.isFinite(this.chat.partial?.turn) && /** @type {number} */ (this.chat.partial?.turn) > max) max = /** @type {number} */ (this.chat.partial?.turn)
          return max
        }

        /**
         * Concatenate the text blocks of one assistant node.
         * @param {ChatBlock[] | undefined} [blocks]
         * @returns {string}
         */
        assistantText(blocks) {
          if (!Array.isArray(blocks)) return ''
          let out = ''
          for (const block of blocks) {
            if (block?.kind === 'text' && typeof block.text === 'string') out += block.text + '\n'
          }
          return out
        }

        /**
         * Speak newly available assistant text, honoring stream/final mode.
         * @param {ChatSnapshot} chat
         * @returns {void}
         */
        onChat(chat) {
          this.applyChat(chat)
          // Playback is deliberately not gated on the page being visible: a reply that
          // arrives while the user reads another tab must still be read out.
          if (!this.enabled) return
          // Adopt chat that arrives after the engine started as a baseline instead
          // of reading old history aloud — but only while it is genuinely history.
          // A Session that started blank has no history to adopt: every turn it
          // sees is new, and baselining the first one would swallow its own reply.
          // A turn this engine submitted is likewise new, even when the empty
          // projection at start-up made it look like late-loaded history.
          if (!this.submitted && !this.startedBlank && this.epochTurn === 0 && this.maxTurn() > 0) {
            this.epochTurn = this.maxTurn()
          }
          const partial = this.chat.partial
          const nodes = Array.isArray(this.chat.nodes) ? this.chat.nodes.slice(-60) : []
          if (this.settings.speakMode !== 'final') {
            for (const node of nodes) {
              if (node?.kind !== 'assistant') continue
              if (!Number.isFinite(node.turn) || node.turn <= this.epochTurn) continue
              if (partial && node.turn === partial.turn && node.step === partial.step) continue
              this.speakDelta(`${node.turn}:${node.step}`, this.assistantText(node.blocks), true)
            }
          }
          if (this.settings.speakMode !== 'final' && partial !== undefined && partial !== null && partial.turn > this.epochTurn) {
            this.speakDelta(`${partial.turn}:${partial.step}`, this.assistantText(partial.blocks), false)
          }
          if (this.settings.speakMode === 'final' && !this.running) {
            const latest = new Map()
            for (const node of nodes) {
              if (node?.kind !== 'assistant') continue
              if (!Number.isFinite(node.turn) || node.turn <= this.epochTurn) continue
              const current = latest.get(node.turn)
              if (current === undefined || node.step > current.step) latest.set(node.turn, node)
            }
            for (const node of latest.values()) this.speakDelta(`${node.turn}:${node.step}`, this.assistantText(node.blocks), true)
          }
        }

        /**
         * Speak only the not-yet-spoken suffix of one node.
         * @param {string} key
         * @param {string} rawText
         * @param {boolean} final
         * @returns {void}
         */
        speakDelta(key, rawText, final) {
          const turn = Number(key.split(':')[0])
          if (Number.isFinite(turn) && this.suppressed.has(turn)) return
          // Only the first paragraph is spoken; everything after the first blank
          // line is detail the chat shows and the voice skips.
          const cleaned = stripForSpeech(speechPart(rawText))
          if (cleaned === '') return
          if (this.turnStartedAt > 0 && this.latency.firstText === 0) {
            this.setLatency({ firstText: Math.round(nowMs() - this.turnStartedAt) })
          }
          const record = this.spoken.get(key) ?? { spoken: 0 }
          if (cleaned.length < record.spoken) record.spoken = 0
          if (record.spoken >= MAX_SPOKEN_CHARS) {
            const turn = key.split(':')[0]
            if (!this.truncated.has(turn)) {
              this.truncated.add(turn)
              this.enqueueSpeech(this.t('notice.truncated'))
            }
            return
          }
          const delta = cleaned.slice(record.spoken)
          if (delta === '') return
          const { sentences, consumed } = takeSpeech(delta, final)
          for (const sentence of sentences) this.enqueueSpeech(sentence)
          record.spoken = Math.min(MAX_SPOKEN_CHARS, record.spoken + consumed)
          this.spoken.set(key, record)
        }

        /**
         * Queue one sentence, deferring it while the microphone owns the turn.
         * @param {string} sentence
         * @returns {void}
         */
        enqueueSpeech(sentence) {
          if (sentence === '') return
          if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting') {
            this.deferred.push(sentence)
            return
          }
          this.speaker.enqueue(sentence)
        }

        /**
         * Merge and publish latency numbers.
         * @param {Partial<Latency>} patch
         * @returns {void}
         */
        setLatency(patch) {
          this.latency = { ...this.latency, ...patch }
          this.store.set({ latency: this.latency })
        }

        /**
         * Mirror the Session run state for the presence badge.
         * @param {{ running?: boolean, pending?: number }} session
         * @returns {void}
         */
        onSession(session) {
          const running = Boolean(session?.running)
          const pending = Number(session?.pending ?? 0)
          const changed = running !== this.running || pending !== this.pending
          this.running = running
          this.pending = pending
          if (changed) this.emit()
        }

        /**
         * Speak one settings-page preview line with the current engines.
         * @param {string} text
         * @returns {Promise<void>}
         */
        async preview(text) {
          const engines = chooseEngines(this.settings, this.status, this.actions.hasSpeech())
          if (typeof speechSynthesis === 'undefined' && engines.tts === 'system') {
            this.hint(this.t('notice.ttsBlocked'))
            return
          }
          this.previewSpeaker?.stop()
          const speaker = new Speaker({
            engine: engines.tts,
            getSettings: () => this.settings,
            fetchSpeech: (value) => this.fetchSpeech(value),
            onActive: () => {},
            onError: (error) => { this.hint(this.t('error.tts') + '：' + this.describe(error)) },
          })
          this.previewSpeaker = speaker
          speaker.enqueue(text)
        }

        async selfTest() {
          await this.actions.runSelfTest()
        }

        async rearm() {
          if (!this.enabled || !this.modeArmed) return
          await this.actions.setVoiceMode(this.sessionId, true)
        }

        /**
         * Enter background mode when the page is hidden: capture stops, output does
         * not. Playback keeps running so a reply arriving while the user reads another
         * tab is still spoken, and onChat keeps queueing the sentences it streams in.
         * @returns {Promise<void>}
         */
        async suspend() {
          if (!this.enabled || this.suspended) return
          this.suspended = true
          // Drop capture state: the frames around the switch belong to a listening
          // session that is over, not to the next utterance.
          this.utterance = []
          this.ring = []
          this.vad.reset(this.threshold())
          await this.stopMicrophone()
          if (this.phase === 'speaking' || this.phase === 'transcribing' || this.phase === 'submitting') {
            this.emit()
            return
          }
          this.setPhase('paused')
        }

        async resume() {
          if (!this.enabled) return
          this.suspended = false
          try {
            if (this.mic === undefined) await this.startMicrophone()
            if (this.speaker.paused) {
              this.setPhase('speaking')
              this.speaker.resume()
            } else if (this.speaker.busy) {
              // The queue kept reading while hidden; stay in speaking so barge-in
              // resumes together with capture.
              this.setPhase('speaking')
            } else {
              this.setPhase('listening')
            }
            this.onChat(this.chat)
          } catch (error) {
            this.fail(this.microphoneError(error))
          }
        }

        stopSpeaking() {
          this.speaker.stop()
          if (this.phase === 'speaking') this.setPhase(this.suspended ? 'paused' : 'listening')
        }

        resumeSpeaking() {
          if (!this.speaker.paused) return
          if (this.phase === 'speech' || this.phase === 'transcribing' || this.phase === 'submitting') return
          this.setPhase('speaking')
          this.speaker.resume()
        }

        async destroy() {
          this.destroyed = true
          this.generation += 1
          if (this.hintTimer !== undefined) {
            clearTimeout(this.hintTimer)
            this.hintTimer = undefined
          }
          try { this.unsubscribeStore?.() } catch (_unavailable) { /* noop */ }
          try { this.abort.abort() } catch (_unavailable) { /* noop */ }
          this.speaker.stop()
          if (this.previewSpeaker !== undefined) this.previewSpeaker.stop()
          await this.stopMicrophone()
          this.clearModeMarker()
          if (this.modeArmed) {
            this.modeArmed = false
            await this.actions.setVoiceMode(this.sessionId, false)
          }
        }
      }

      Object.assign(exports, { VoiceEngine })
    })
    modules.set('registry', (exports) => {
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
      const DESTROY_GRACE_MS = 1500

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
      function createEngineRegistry(graceMs = DESTROY_GRACE_MS) {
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
      const engineRegistry = createEngineRegistry()

      Object.assign(exports, { DESTROY_GRACE_MS, createEngineRegistry, engineRegistry })
    })
    modules.set('audio', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, audio: microphone capture, energy VAD, resampling, and WAV encoding. WebAudio only.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      /** @typedef {import('./types.js').VadOptions} VadOptions */
      /** @typedef {import('./types.js').MicrophoneOptions} MicrophoneOptions */

      /**
       * Encode float samples as a canonical 16-bit mono PCM WAV.
       * @param {Float32Array} samples
       * @param {number} [sampleRate] Defaults to 16000.
       * @returns {Uint8Array}
       */
      function encodeWav(samples, sampleRate) {
        const rate = sampleRate || 16000
        const bytes = new Uint8Array(44 + samples.length * 2)
        const view = new DataView(bytes.buffer)
        /** @param {number} at @param {string} value */
        const text = (at, value) => { for (let index = 0; index < value.length; index += 1) bytes[at + index] = value.charCodeAt(index) }
        text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ')
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true)
        view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
        view.setUint32(40, samples.length * 2, true)
        for (let index = 0; index < samples.length; index += 1) {
          const value = Math.max(-1, Math.min(1, samples[index]))
          view.setInt16(44 + index * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true)
        }
        return bytes
      }

      /**
       * Concatenate captured frames into one contiguous sample buffer.
       * @param {Float32Array[]} chunks
       * @returns {Float32Array}
       */
      function concatSamples(chunks) {
        let length = 0
        for (const chunk of chunks) length += chunk.length
        const output = new Float32Array(length)
        let offset = 0
        for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
        return output
      }

      /**
       * Base64-encode bytes for the local recognition bridge.
       * @param {Uint8Array} bytes
       * @returns {string}
       */
      function base64Of(bytes) {
        let binary = ''
        for (let index = 0; index < bytes.length; index += 8192) {
          binary += String.fromCharCode(...bytes.subarray(index, index + 8192))
        }
        return btoa(binary)
      }

      /**
       * Root-mean-square level of one frame.
       * @param {Float32Array} samples
       * @returns {number}
       */
      function rmsOf(samples) {
        let sum = 0
        for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index]
        return Math.sqrt(sum / Math.max(1, samples.length))
      }

      /**
       * Median of a list of levels; zero when the list is empty.
       * @param {number[]} values
       * @returns {number}
       */
      function median(values) {
        if (values.length === 0) return 0
        const sorted = [...values].sort((left, right) => left - right)
        return sorted[Math.floor(sorted.length / 2)]
      }
      /** Energy VAD over fixed frames; `push` returns `start`, `end`, or null. */
      class VadState {
        /**
         * @param {VadOptions} [options]
         */
        constructor(options) {
          this.silenceMs = options?.silenceMs ?? 700
          this.maxSpeechMs = options?.maxSpeechMs ?? 30000
          // Initialized here so every field has a type before `reset` owns the values.
          this.threshold = 0
          this.speechFrames = 0
          this.silenceElapsed = 0
          this.active = false
          this.startedAt = 0
          this.reset(options?.threshold ?? 0.012)
        }

        /** @param {number} threshold */
        reset(threshold) {
          this.threshold = threshold
          this.speechFrames = 0
          this.silenceElapsed = 0
          this.active = false
          this.startedAt = 0
        }

        /** @param {number} threshold */
        setThreshold(threshold) { this.threshold = threshold }

        /**
         * Feed one frame and report a speech boundary.
         * @param {number} rms
         * @param {number} now
         * @param {number} frameMs
         * @returns {'start' | 'end' | null}
         */
        push(rms, now, frameMs) {
          const loud = rms > this.threshold
          if (!this.active) {
            if (loud) {
              this.speechFrames += 1
              if (this.speechFrames >= 2) {
                this.active = true
                this.startedAt = now
                this.silenceElapsed = 0
                return 'start'
              }
            } else {
              this.speechFrames = 0
            }
            return null
          }
          if (loud) this.silenceElapsed = 0
          else this.silenceElapsed += frameMs
          if (this.silenceElapsed >= this.silenceMs) return 'end'
          if (now - this.startedAt >= this.maxSpeechMs) return 'end'
          return null
        }
      }
      // ------------------------------------------------------------------
      // Microphone capture
      // ------------------------------------------------------------------

      class Microphone {
        /**
         * @param {MicrophoneOptions} options
         */
        constructor(options) {
          this.onFrame = options.onFrame
          this.onLost = options.onLost
          this.stream = /** @type {MediaStream | undefined} */ (undefined)
          this.context = /** @type {AudioContext | undefined} */ (undefined)
          this.processor = /** @type {ScriptProcessorNode | undefined} */ (undefined)
          this.sink = /** @type {GainNode | undefined} */ (undefined)
          this.sampleRate = 16000
        }

        async start() {
          if (this.stream !== undefined) return
          if (typeof navigator === 'undefined' || navigator.mediaDevices?.getUserMedia === undefined) {
            throw Object.assign(new Error('MIC_UNAVAILABLE'), { kind: 'unavailable' })
          }
          let stream
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
              video: false,
            })
          } catch (error) {
            if (typeof DOMException !== 'undefined' && error instanceof DOMException) {
              if (error.name === 'NotAllowedError' || error.name === 'SecurityError') throw Object.assign(new Error('MIC_PERMISSION'), { kind: 'permission' })
              if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') throw Object.assign(new Error('MIC_MISSING'), { kind: 'missing' })
            }
            throw Object.assign(new Error('MIC_UNAVAILABLE'), { kind: 'unavailable', cause: error })
          }
          this.stream = stream
          try {
            this.context = new AudioContext({ sampleRate: 16000 })
          } catch (_unsupportedRate) {
            this.context = new AudioContext()
          }
          this.sampleRate = this.context.sampleRate || 16000
          const source = this.context.createMediaStreamSource(stream)
          this.processor = this.context.createScriptProcessor(1024, 1, 1)
          this.sink = this.context.createGain()
          this.sink.gain.value = 0
          this.processor.onaudioprocess = (event) => {
            const input = event.inputBuffer.getChannelData(0)
            this.onFrame(new Float32Array(input), this.sampleRate)
          }
          source.connect(this.processor)
          this.processor.connect(this.sink)
          this.sink.connect(this.context.destination)
          for (const track of stream.getTracks()) {
            track.addEventListener('ended', () => { this.onLost?.() }, { once: true })
          }
        }

        async stop() {
          const context = this.context
          this.context = undefined
          this.processor = undefined
          this.sink = undefined
          if (this.stream !== undefined) {
            for (const track of this.stream.getTracks()) track.stop()
            this.stream = undefined
          }
          if (context !== undefined && context.state !== 'closed') {
            try { await context.close() } catch (_unavailable) { /* already closed */ }
          }
        }
      }

      /**
       * Resample captured WebAudio frames to 16 kHz through an offline context.
       * @param {Float32Array} samples
       * @param {number} sampleRate
       * @returns {Promise<Float32Array>}
       */
      async function resampleTo16k(samples, sampleRate) {
        if (sampleRate === 16000) return samples
        const length = Math.max(1, Math.floor(samples.length * 16000 / sampleRate))
        const offline = new OfflineAudioContext(1, length, 16000)
        const buffer = offline.createBuffer(1, samples.length, sampleRate)
        buffer.copyToChannel(/** @type {Float32Array<ArrayBuffer>} */ (samples), 0)
        const source = offline.createBufferSource()
        source.buffer = buffer
        source.connect(offline.destination)
        source.start()
        const rendered = await offline.startRendering()
        return rendered.getChannelData(0)
      }

      Object.assign(exports, { encodeWav, concatSamples, base64Of, rmsOf, median, VadState, Microphone, resampleTo16k })
    })
    modules.set('speaker', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, speaker: the speech queue behind both the DeepSeek WAV pipe and speechSynthesis.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. Imports must be relative `./x.js` files or `react`.
       */

      /** @typedef {import('./types.js').SpeakerOptions} SpeakerOptions */
      /** @typedef {import('./types.js').SpeakerItem} SpeakerItem */
      /** @typedef {import('./types.js').Settings} Settings */

      /**
       * Queue sentences and play them through one engine at a time.
       */
      class Speaker {
        /** @param {SpeakerOptions} options */
        constructor(options) {
          this.engine = options.engine
          this.getSettings = options.getSettings
          this.onActive = options.onActive
          this.onError = options.onError
          this.fetchSpeech = options.fetchSpeech
          this.items = /** @type {SpeakerItem[]} */ ([])
          this.busy = false
          this.paused = false
          this.audio = /** @type {HTMLAudioElement | undefined} */ (undefined)
          this.currentUrl = /** @type {string | undefined} */ (undefined)
          this.utterance = /** @type {SpeechSynthesisUtterance | undefined} */ (undefined)
          this.run = 0
          this.inflight = /** @type {Map<SpeakerItem, boolean>} */ (new Map())
          this.stopped = false
        }

        /** @param {'deepseek' | 'system'} engine */
        setEngine(engine) {
          if (this.engine === engine) return
          this.stop()
          this.engine = engine
        }

        get active() { return this.busy }

        /** @param {string} text */
        enqueue(text) {
          const value = String(text).trim()
          if (value === '') return
          this.items.push({ text: value })
          this.pump()
        }

        pump() {
          if (this.paused || this.busy || this.stopped) return
          const item = this.items.shift()
          if (item === undefined) return
          if (this.engine === 'deepseek') void this.pumpDeepSeek(item)
          else void this.pumpSystem(item)
        }

        /** @param {SpeakerItem} item */
        async pumpDeepSeek(item) {
          const run = this.run
          this.busy = true
          this.onActive?.(true)
          try {
            let url = item.url
            if (url === undefined) {
              const response = await this.fetchSpeech(item.text)
              url = URL.createObjectURL(response)
            }
            if (run !== this.run) { URL.revokeObjectURL(url); return }
            item.url = url
            if (this.paused) {
              this.busy = false
              this.items.unshift(item)
              return
            }
            const audio = new Audio(url)
            this.audio = audio
            this.currentUrl = url
            audio.onended = () => {
              if (run !== this.run) return
              this.cleanupAudio()
              this.busy = false
              this.pump()
            }
            audio.onerror = () => {
              if (run !== this.run) return
              this.onError?.(new Error('TTS_PLAYBACK'))
              this.cleanupAudio()
              this.busy = false
              this.pump()
            }
            if (this.paused) return
            try {
              await audio.play()
            } catch (_blocked) {
              this.audio = undefined
              this.busy = false
              this.paused = true
              this.items.unshift(item)
              this.onError?.(new Error('TTS_BLOCKED'))
              return
            }
            if (run !== this.run) return
            if (this.paused) { try { audio.pause() } catch (_unavailable) { /* noop */ } }
            this.prefetch()
          } catch (error) {
            if (run === this.run) {
              this.busy = false
              this.onError?.(/** @type {Error} */ (error))
              this.pump()
            }
          }
        }

        /** @param {SpeakerItem} item */
        async pumpSystem(item) {
          const run = this.run
          this.busy = true
          this.onActive?.(true)
          const settings = this.getSettings()
          try {
            await new Promise((/** @type {(value?: any) => void} */ resolve) => {
              const utterance = new SpeechSynthesisUtterance(item.text)
              utterance.lang = settings.language === 'auto' ? 'zh-CN' : (settings.language === 'yue' ? 'zh-HK' : `${settings.language}-${settings.language === 'zh' ? 'CN' : 'US'}`)
              utterance.rate = settings.rate
              const voices = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : []
              const chosen = settings.systemVoice === ''
                ? voices.find(voice => voice.lang?.toLowerCase().startsWith('zh')) ?? voices[0]
                : voices.find(voice => voice.voiceURI === settings.systemVoice)
              if (chosen !== undefined) utterance.voice = chosen
              const watchdog = setTimeout(resolve, Math.max(5000, item.text.length * 180))
              utterance.onend = () => { clearTimeout(watchdog); resolve() }
              utterance.onerror = () => { clearTimeout(watchdog); resolve() }
              this.utterance = utterance
              try {
                speechSynthesis.speak(utterance)
              } catch (_unavailable) {
                clearTimeout(watchdog)
                resolve()
              }
            })
          } finally {
            if (run === this.run) {
              this.busy = false
              this.utterance = undefined
              this.pump()
            }
          }
        }

        prefetch() {
          if (this.engine !== 'deepseek') return
          const next = this.items[0]
          if (next === undefined || next.url !== undefined || this.inflight.has(next)) return
          if (this.inflight.size >= 1) return
          const run = this.run
          this.inflight.set(next, true)
          this.fetchSpeech(next.text).then((response) => {
            this.inflight.delete(next)
            if (run !== this.run) return
            next.url = URL.createObjectURL(response)
          }).catch(() => { this.inflight.delete(next) })
        }

        pause() {
          this.paused = true
          if (this.audio !== undefined) {
            try { this.audio.pause() } catch (_unavailable) { /* noop */ }
          }
          if (this.engine === 'system' && typeof speechSynthesis !== 'undefined') {
            try { speechSynthesis.pause() } catch (_unavailable) { /* noop */ }
          }
        }

        resume() {
          this.paused = false
          if (this.engine === 'system' && typeof speechSynthesis !== 'undefined') {
            try { speechSynthesis.resume() } catch (_unavailable) { /* noop */ }
          }
          if (this.audio !== undefined && this.audio.paused) {
            this.audio.play().catch(() => { this.onError?.(new Error('TTS_BLOCKED')) })
            return
          }
          this.pump()
        }

        stop() {
          this.run += 1
          this.items = []
          this.paused = false
          this.busy = false
          this.inflight.clear()
          this.cleanupAudio()
          if (typeof speechSynthesis !== 'undefined') {
            try { speechSynthesis.cancel() } catch (_unavailable) { /* noop */ }
          }
          this.utterance = undefined
          this.onActive?.(false)
        }

        cleanupAudio() {
          if (this.audio !== undefined) {
            try { this.audio.pause() } catch (_unavailable) { /* noop */ }
            this.audio = undefined
          }
          if (this.currentUrl !== undefined) {
            try { URL.revokeObjectURL(this.currentUrl) } catch (_unavailable) { /* noop */ }
            this.currentUrl = undefined
          }
        }
      }

      Object.assign(exports, { Speaker })
    })
    return __require('index')
  },
})
