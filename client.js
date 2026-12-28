/**
 * dsh-lyrics — browser half (GENERATED — do not edit).
 *
 * Built by scripts/build-client.mjs from these source modules:
 *   client/index.js
 *   client/dict.js
 *   client/actions.js
 *   client/store.js
 *   client/ui.js
 *   client/view.js
 *   client/format.js
 *   client/settings.js
 *   client/engine.js
 *   client/registry.js
 *   client/orb.js
 *   client/orbview.js
 *   client/transcript.js
 *   client/audio.js
 *   client/speaker.js
 *
 * Edit the sources under client/, then run `node scripts/build-client.mjs`.
 */
window.__ModuleLoader__.load({
  id: 'dsh-lyrics-pa',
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
      const { LyricsView } = __require('view')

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

        // The Lyrics view is an opt-out advanced feature: registered while its
        // setting is on, disposed immediately when the user turns it off. The slot
        // declaration may not exist yet (no Session), so the whole lifecycle waits
        // inside the injection callback.
        ctx.slots.inject('conversation.view', () => {
          /** @type {(() => void) | null} */
          let disposeView = null
          let registered = false
          const sync = () => {
            const wanted = store.getSnapshot().settings.advancedMode === true
            if (wanted === registered) return
            registered = wanted
            if (wanted) {
              disposeView = ctx.slots.register({
                name: 'conversation.view',
                id: 'lyrics',
                order: 20,
                label: 'Lyrics',
                locale: NS,
                inject: () => actions,
              }, LyricsView)
            } else {
              disposeView?.()
              disposeView = null
            }
          }
          sync()
          const off = store.subscribe(sync)
          return () => {
            off()
            disposeView?.()
            disposeView = null
          }
        })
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
          'settings.orb': '形象预览',
          'settings.orbHint': '闲置、倾听、思考、说话四种状态；语音对话时自动切换。',
          'settings.advancedMode': '高级模式',
          'settings.advancedModeHint': '默认开启。开启后会话顶部出现 Lyrics 标签；记录区只保留你的输入和不超过 100 字的最简回复，高度为主区的四分之一，输入框下方的形象会淡出。',
          'settings.autoStartVoice': '进入视图自动开启语音',
          'settings.autoStartVoiceHint': '默认关闭。开启后进入 Lyrics 视图会立即请求麦克风并开启语音模式；关闭时进入视图只显示形象，点一下形象才开始（首次仍会弹浏览器权限）。',
          'view.transcript': '对话记录',
          'orb.idle': '闲置',
          'orb.listening': '倾听',
          'orb.thinking': '思考',
          'orb.speaking': '说话',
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
          'settings.bargeInSystem': '系统语音不经过浏览器的回声消除，朗读时无法区分你的声音和它自己的声音，所以这条通道不判定打断；回复会先读完。',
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
          'error.modeOff': '语音模式没有完全关闭：提示词可能仍留在系统提示词里，重新开关一次即可。',
          'error.network': '网络连接失败',
          'error.auth': 'DeepSeek 凭据被拒绝',
          'notice.empty': '没听清，再说一次。',
          'notice.echo': '这句听着像是我自己刚读完的尾音，已忽略。',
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
          'settings.orb': 'Orb preview',
          'settings.orbHint': 'Idle, listening, thinking, and speaking; it follows the voice loop automatically.',
          'settings.advancedMode': 'Advanced mode',
          'settings.advancedModeHint': 'On by default. When on, each session shows a Lyrics tab; the transcript keeps only your input and replies trimmed to 100 characters at a quarter of the main area, and the orb below the composer fades out.',
          'settings.autoStartVoice': 'Start voice when opening the view',
          'settings.autoStartVoiceHint': 'Off by default. When on, entering the Lyrics view asks for the microphone and starts voice mode; when off, the view only shows the orb until you click it (the browser still asks for permission on first use).',
          'view.transcript': 'Transcript',
          'orb.idle': 'Idle',
          'orb.listening': 'Listening',
          'orb.thinking': 'Thinking',
          'orb.speaking': 'Speaking',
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
          'settings.bargeInSystem': 'The system voice bypasses the browser echo canceller, so its own playback cannot be told apart from your voice; interruption stays off on that channel and the reply finishes first.',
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
          'error.modeOff': 'Voice mode did not fully close: the guidance may still sit in the system prompt. Toggle voice mode once more.',
          'error.network': 'Network request failed',
          'error.auth': 'DeepSeek credential rejected',
          'notice.empty': 'I did not catch that; say it again.',
          'notice.echo': 'That sounded like the tail of what I just read; ignored.',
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
        ctx.inject(['remote:speech'], (scope) => {
          speech = scope.remote.speech
          scope.effect(() => () => { speech = undefined })
        })
        ctx.inject(['remote:commands'], (scope) => {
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
          lyricsViewSessions: [],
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
      const { orbStateOf, ORB_STATES } = __require('orb')
      const { VoiceOrb } = __require('orbview')
      const { readVoiceChat } = __require('transcript')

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
        .lyrics-root { display: grid; grid-template-rows: 1fr; font-size: 12px; line-height: 1.4; color: var(--dsw-alias-label-secondary); min-width: 36px; transition: grid-template-rows 220ms ease, opacity 180ms ease; }
        .lyrics-root-inner { display: flex; flex-direction: column; gap: 6px; padding: 2px 0 4px; min-height: 0; overflow: hidden; transition: padding 220ms ease; }
        .lyrics-root[data-hidden="true"] { grid-template-rows: 0fr; opacity: 0; pointer-events: none; }
        .lyrics-root[data-hidden="true"] .lyrics-root-inner { padding-top: 0; padding-bottom: 0; }
        .lyrics-bar { display: flex; align-items: center; gap: 8px; min-height: 26px; min-width: 0; }
        /* Keep the hit target exactly 28px: no outer ring or hover plate, or the
           orb looks larger than the composer row after voice mode turns on. The orb
           never flexes, so a narrow composer truncates the copy around it instead of
           squashing the artwork. */
        .lyrics-orb { position: relative; display: inline-flex; flex: none; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; corner-shape: round; background: transparent; cursor: pointer; transition: filter 180ms ease; }
        .lyrics-orb:hover { filter: brightness(1.06); }
        .lyrics-orb:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
        .lyrics-orb-canvas { display: block; width: 100%; height: 100%; }
        .lyrics-status { color: var(--dsw-alias-label-primary); white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        .lyrics-status[data-hint="true"] { color: var(--dsw-alias-label-secondary); }
        .lyrics-swap { display: inline-flex; align-items: baseline; gap: 8px; min-width: 0; overflow: hidden; transition: opacity 170ms ease, transform 170ms ease; }
        .lyrics-swap[data-visible="false"] { opacity: 0; transform: translateY(2px); }
        .lyrics-meta { color: var(--dsw-alias-label-secondary); opacity: .8; white-space: nowrap; }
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
        .lyrics-hero-icon { display: inline-flex; flex: none; width: 22px; height: 22px; }
        .lyrics-hero-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        .lyrics-hero-error { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-state-error-primary); font-size: 12px; }
        .lyrics-orb-stage { grid-column: 1 / -1; display: flex; align-items: center; gap: 16px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
        .lyrics-orb-stage-art { flex: none; width: 116px; height: 116px; }
        .lyrics-orb-stage-copy { display: flex; flex-direction: column; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); }
        .lyrics-orb-states { display: flex; flex-wrap: wrap; gap: 6px; }
        .lyrics-orb-state[data-active="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
        .lyrics-view { position: relative; display: flex; flex-direction: column; box-sizing: border-box; z-index: 1; flex: 1 1 0; min-height: 0; margin-block: 1px calc(-1 * var(--dsh-composer-height, 152px)); padding: 16px calc(var(--dsh-composer-side-clearance) + 16px) calc(var(--dsh-composer-height, 152px) + 16px); overflow: hidden; color: var(--dsw-alias-label-primary); }
        .lyrics-view-content { position: relative; display: flex; flex-direction: column; flex: 1 1 0; min-height: 0; }
        .lyrics-view-stage { position: relative; display: flex; flex: 1 1 0; align-items: center; justify-content: center; min-height: 0; container-type: size; }
        .lyrics-view-orb { display: block; flex: none; width: min(44cqh, 70cqw, 320px); height: min(44cqh, 70cqw, 320px); padding: 0; border: 0; border-radius: 50%; corner-shape: round; background: transparent; cursor: pointer; transition: transform 180ms ease; }
        .lyrics-view-orb:hover { transform: scale(1.02); }
        .lyrics-view-orb:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 6px; }
        .lyrics-view-error { position: absolute; left: 50%; bottom: calc(25% + 28px); width: min(480px, 80%); max-height: 2.8em; overflow: hidden; transform: translateX(-50%); text-align: center; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.45; }
        .lyrics-view-log { position: absolute; right: 0; bottom: 0; left: 0; box-sizing: border-box; height: 25%; max-width: var(--dsh-chat-content-width); margin: 0 auto; padding: 8px 12px; overflow-y: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); scrollbar-width: thin; scrollbar-color: var(--dsw-alias-scrollbar-bg-l1) transparent; }
        .lyrics-view-entry { display: flex; padding: 2px 0; font-size: 12px; line-height: 1.5; }
        .lyrics-view-entry[data-role="user"] { justify-content: flex-end; }
        .lyrics-view-entry-text { max-width: 86%; overflow-wrap: anywhere; white-space: pre-wrap; }
        .lyrics-view-entry[data-role="user"] .lyrics-view-entry-text { color: var(--dsw-alias-label-primary); }
        .lyrics-view-entry[data-role="assistant"] .lyrics-view-entry-text { color: var(--dsw-alias-label-secondary); }
        @media (prefers-reduced-motion: reduce) {
          .lyrics-swap, .lyrics-root, .lyrics-root-inner, .lyrics-view-orb { transition: none; }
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

      /**
       * The start-screen chip: the same voice loop as the docked presence, compact
       * enough to share the New Session row with the workspace and preset chips.
       * @param {PresenceProps} props
       * @returns {any}
       */
      function LyricsHeroButton(props) {
        const { useChat, useSession } = props
        const chatSnapshot = useChat(snapshot => snapshot)
        const chat = React.useMemo(() => readVoiceChat(chatSnapshot), [chatSnapshot])
        const running = useSession(snapshot => snapshot.running)
        const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
        const blank = useSession(snapshot => snapshot.blank)
        const translate = React.useCallback(
          (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
          [props.t],
        )
        const { snap, engineRef } = useVoice(props, { ...chat, running, pending, blank }, { startScreen: true })
        const active = snap.enabled
        const phase = snap.phase
        const label = active ? translate('phase.' + phase) : translate('open')
        const title = !active ? translate('startLabel') : (phase === 'idle' ? translate('continue') : translate('close'))
        const orbState = orbStateOf(phase, running)
        const mood = !active ? 'dormant' : (phase === 'error' || snap.error !== '' ? 'alert' : 'live')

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
          h('span', { className: 'lyrics-hero-icon' }, h(VoiceOrb, { size: 22, state: orbState, mood, level: snap.level })),
          h('span', { className: 'lyrics-hero-label' }, label),
          ),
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

      /** How long the dock body stays mounted for its exit transition. */
      const PRESENCE_EXIT_MS = 240

      /**
       * Hold the dock body mounted through its height/opacity transition, then drop it.
       * @param {boolean} active
       * @param {number} delay
       * @returns {boolean}
       */
      function useGone(active, delay) {
        const [gone, setGone] = React.useState(active)
        React.useEffect(() => {
          if (!active) {
            setGone(false)
            return undefined
          }
          const timer = setTimeout(() => { setGone(true) }, delay)
          return () => { clearTimeout(timer) }
        }, [active, delay])
        return active && gone
      }

      /**
       * The composer-dock shell: hides the seat while the Lyrics view owns this
       * Session's orb, then unmounts the body so its engine seat is released.
       * @param {PresenceProps} props
       * @returns {any}
       */
      function LyricsPresence(props) {
        const active = useStore(props.store).lyricsViewSessions.includes(props.sessionId)
        const gone = useGone(active, PRESENCE_EXIT_MS)
        if (gone) return null
        return h(LyricsPresenceBody, { ...props, hidden: active })
      }

      /**
       * The mounted dock body: the Session's voice state plus its full controls.
       * @param {PresenceProps & { hidden: boolean }} props
       * @returns {any}
       */
      function LyricsPresenceBody(props) {
        const { useChat, useSession } = props
        const chatSnapshot = useChat(snapshot => snapshot)
        const chat = React.useMemo(() => readVoiceChat(chatSnapshot), [chatSnapshot])
        const running = useSession(snapshot => snapshot.running)
        const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
        const blank = useSession(snapshot => snapshot.blank)
        const translate = React.useCallback(
          (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
          [props.t],
        )
        const { snap, engineRef } = useVoice(props, { ...chat, running, pending, blank })

        const phase = snap.phase
        const active = snap.enabled
        const phaseLabel = translate('phase.' + phase)
        const badge = running ? (pending > 0 ? translate('badge.queued') : translate('badge.thinking')) : ''
        const orbLabel = !active ? translate('startLabel') : (phase === 'idle' ? translate('continue') : translate('close'))
        const orbState = orbStateOf(phase, running)
        const mood = !active ? 'dormant' : (phase === 'error' || snap.error !== '' ? 'alert' : 'live')

        const toggle = () => {
          const engine = engineRef.current
          if (engine === null) return
          if (!active) { void engine.enable(); return }
          if (phase === 'idle') { void engine.resume(); return }
          void engine.disable()
        }

        return h('div', {
          className: 'lyrics-root',
          'data-hidden': String(props.hidden),
          'aria-hidden': props.hidden ? 'true' : undefined,
        },
        h('div', { className: 'lyrics-root-inner' },
          h('div', { className: 'lyrics-bar' },
            h('button', {
              type: 'button',
              className: 'lyrics-orb',
              'data-phase': phase,
              'aria-pressed': active,
              'aria-label': orbLabel,
              title: orbLabel,
              onClick: toggle,
            }, h(VoiceOrb, { size: 28, state: orbState, mood, level: snap.level })),
            h(LyricsStatus, {
              label: active ? phaseLabel : translate('open'),
              tagline: active ? '' : translate('tagline'),
              hint: snap.notice,
            }),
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
        ),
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
       * The settings-page orb stage: one live orb plus a chip per face, so the look
       * can be judged without starting the microphone or a turn.
       * @param {{ translate: TranslateFn }} props
       * @returns {any}
       */
      function OrbPreview(props) {
        const translate = props.translate
        const [state, setState] = React.useState('idle')
        return h('div', { className: 'lyrics-orb-stage' },
          h('span', { className: 'lyrics-orb-stage-art' }, h(VoiceOrb, { size: 116, state, mood: 'live', demo: true })),
          h('span', { className: 'lyrics-orb-stage-copy' },
            h('strong', null, translate('settings.orb')),
            h('span', { className: 'lyrics-meta' }, translate('settings.orbHint')),
            h('span', { className: 'lyrics-orb-states' }, ORB_STATES.map(option => h('button', {
              key: option,
              type: 'button',
              className: 'lyrics-button lyrics-orb-state',
              'data-active': String(state === option),
              onClick: () => setState(option),
            }, translate('orb.' + option)))),
          ),
        )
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
        // The system voice is not echo-cancelled, so barge-in is forced off while it
        // reads; the settings row shows that instead of silently ignoring the toggle.
        const systemVoiceTts = settings.ttsEngine === 'system'
          || (settings.ttsEngine === 'auto' && snap.status !== null && snap.status.tts?.deepseek?.available !== true)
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
          h(OrbPreview, { translate }),
          h('label', { className: 'lyrics-field lyrics-check' },
            h('input', {
              type: 'checkbox',
              checked: settings.advancedMode,
              onChange: (event) => update({ advancedMode: event.target.checked }),
            }),
            h('span', null, translate('settings.advancedMode')),
          ),
          h('div', { className: 'lyrics-note' }, translate('settings.advancedModeHint')),
          h('label', { className: 'lyrics-field lyrics-check' },
            h('input', {
              type: 'checkbox',
              checked: settings.autoStartVoice,
              onChange: (event) => update({ autoStartVoice: event.target.checked }),
            }),
            h('span', null, translate('settings.autoStartVoice')),
          ),
          h('div', { className: 'lyrics-note' }, translate('settings.autoStartVoiceHint')),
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
            h('input', {
              type: 'checkbox',
              checked: settings.bargeIn,
              disabled: systemVoiceTts,
              onChange: (event) => update({ bargeIn: event.target.checked }),
            }),
            h('span', null, translate('settings.bargeIn')),
          ),
          systemVoiceTts ? h('div', { className: 'lyrics-note' }, translate('settings.bargeInSystem')) : null,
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

      Object.assign(exports, { initialSnapshot, useVoice, toggleVoice, LyricsHeroButton, LyricsPresence, injectStyles, LyricsSectionIcon, LyricsSettings })
    })
    modules.set('view', (exports) => {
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

      const React = __require('react')
      const { DICT } = __require('dict')
      const { orbStateOf } = __require('orb')
      const { VoiceOrb } = __require('orbview')
      const { compactTranscript, readVoiceChat } = __require('transcript')
      const { toggleVoice, useVoice } = __require('ui')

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
      function LyricsView(props) {
        const { useChat, useSession, sessionId, store } = props
        const chatSnapshot = useChat(snapshot => snapshot)
        const chat = React.useMemo(() => readVoiceChat(chatSnapshot), [chatSnapshot])
        const running = useSession(snapshot => snapshot.running)
        const pending = useSession(snapshot => snapshot.pendingSubmissions.length)
        const blank = useSession(snapshot => snapshot.blank)
        const translate = React.useCallback(
          (/** @type {string} */ key) => (typeof props.t === 'function' ? props.t(key) : (DICT.zh[key] ?? key)),
          [props.t],
        )
        const { snap, engineRef } = useVoice(props, { ...chat, running, pending, blank })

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

        const entries = React.useMemo(() => compactTranscript(chat.nodes, chat.partial), [chat])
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
        },
        h('div', { className: 'lyrics-view-content' },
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
          ),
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

      Object.assign(exports, { LyricsView })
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

      /** Local filesystem paths that must survive code stripping for TTS and the compact view. */
      const LOCAL_PATH = /(?<![\w/])(?:[A-Za-z]:[\\/]|\\\\)[^\s`"'<>|]+|(?<![\w.])\/(?:Users|home|var|tmp|opt|etc|mnt|Volumes|private|usr)\/[^\s`"'<>|]+/g
      /** Fenced and inline code regions; paths inside them are kept as spoken text. */
      const CODE_SEGMENT = /```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g
      /** Held path placeholders; the control characters cannot collide with reply text. */
      const PATH_TOKEN = /\u0001(\d+)\u0001/g

      /**
       * Replace local paths inside code with placeholders, then protect the remaining
       * paths, so the formatting pass cannot delete or reshape them.
       * @param {string} text
       * @returns {{ text: string, paths: string[] }}
       */
      function protectLocalPaths(text) {
        /** @type {string[]} */
        const paths = []
        /** @param {string} path */
        const hold = (path) => {
          paths.push(path)
          return `\u0001${paths.length - 1}\u0001`
        }
        // A code block or inline snippet that carries a path contributes just that
        // path; unrelated code is still dropped from speech.
        let value = text.replace(CODE_SEGMENT, (segment) => {
          const found = segment.match(LOCAL_PATH)
          return found === null ? ' ' : ' ' + found.map(hold).join(' ') + ' '
        })
        value = value.replace(LOCAL_PATH, (path) => hold(path))
        return { text: value, paths }
      }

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
        const protectedPaths = protectLocalPaths(input)
        let value = protectedPaths.text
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
        value = value.replace(PATH_TOKEN, (_match, index) => protectedPaths.paths[Number(index)] ?? '')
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
       * Whether a transcript is just the ending of the line that was read aloud.
       *
       * The system voice has no echo canceller reference, so a capture that opens
       * while its last syllables are still in the room transcribes as a suffix of the
       * announcement. Punctuation and spacing vary between engines, so both sides are
       * reduced to letters and digits first. A full repeat of the sentence is not a
       * tail: that is the user talking.
       * @param {unknown} text
       * @param {unknown} spoken
       * @returns {boolean}
       */
      function isSpokenTail(text, spoken) {
        /** @param {unknown} value */
        const strip = (value) => String(value ?? '').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
        const said = strip(text)
        const line = strip(spoken)
        if (said.length < 4 || line.length === 0) return false
        if (said.length >= line.length) return false
        // A degraded tail often comes back with one or two extra leading characters
        // (a captured "…是否突然多出一条" recognised as "你是否突然多出一条"), so a
        // few offsets are tried before giving up.
        for (let offset = 0; offset <= 3 && offset < said.length; offset += 1) {
          const tail = said.slice(offset)
          if (tail.length >= 4 && tail.length < line.length && line.endsWith(tail)) return true
        }
        return false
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

      Object.assign(exports, { clamp, DETAIL_SEPARATOR, speechPart, stripForSpeech, takeSpeech, isAcknowledgement, isSpokenTail, nowMs, errorText })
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
        advancedMode: true,
        autoStartVoice: false,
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
        // Missing for settings saved before the Lyrics view existed: default on.
        if (typeof source.advancedMode === 'boolean') next.advancedMode = source.advancedMode
        // Opt-in: opening the view must not grab the microphone unless asked for.
        if (typeof source.autoStartVoice === 'boolean') next.autoStartVoice = source.autoStartVoice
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
      const { nowMs, clamp, stripForSpeech, speechPart, takeSpeech, isAcknowledgement, isSpokenTail } = __require('format')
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
      /**
       * After the system voice stops, its own last syllables can still reach the
       * microphone (no echo canceller reference for it, and `onend` fires before the
       * speaker is really quiet). Capture starts at the stop, so the first window
       * refuses to start an utterance at all, and the second only accepts energy far
       * above the noise floor — the reply's tail reads as a user message otherwise.
       */
      const TAIL_MUTE_MS = 150
      const TAIL_SOFT_MS = 600
      const TAIL_SOFT_FACTOR = 6
      /** An utterance opening this soon after playback stopped may be its tail. */
      const TAIL_WINDOW_MS = 2500
      /** Voiced audio shorter than this inside that window is the tail, not a turn. */
      const TAIL_BRIEF_MS = 1500
      /**
       * `speechSynthesis` can report its end while seconds of audio are still queued
       * on the device, so playback is not over when `onend` fires. Listening therefore
       * waits for the room to actually fall quiet before arming the start gate.
       */
      const SETTLE_QUIET_FRAMES = 3
      const SETTLE_MAX_MS = 1500
      /** Longest pause in a turn that may hold the floor without a state update. */
      const FLOOR_HOLD_MAX_MS = 6000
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
          /** Delivery time of the newest human message already seen in the projection. */
          this.userMessageTime = 0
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
          this.tailMuteUntil = 0
          this.tailSoftUntil = 0
          this.lastSpoken = ''
          this.speechStoppedAt = 0
          this.voiceAt = 0
          this.holdFloor = false
          /** @type {ReturnType<typeof setTimeout> | undefined} */
          this.holdTimer = undefined
          this.settling = false
          this.settleQuiet = 0
          this.settleUntil = 0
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
          this.userMessageTime = this.newestMessageTime()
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
          for (const sentence of pending) {
            this.lastSpoken = sentence
            this.speaker.enqueue(sentence)
          }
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
          this.holdFloor = false
          if (this.holdTimer !== undefined) {
            clearTimeout(this.holdTimer)
            this.holdTimer = undefined
          }
          try { this.abort.abort() } catch (_unavailable) { /* noop */ }
          this.speaker.stop()
          await this.stopMicrophone()
          this.vad.reset(this.threshold())
          this.spoken.clear()
          this.truncated.clear()
          this.suppressed.clear()
          this.deferred = []
          this.hint('')
          this.setPhase('off')
          await this.releaseVoiceMode()
          this.modeArmed = false
        }

        /**
         * Withdraw the host-side voice mode and keep the local marker honest.
         *
         * The marker is what lets the next page load clean up after an unclean exit,
         * so it may only be dropped once the host actually reports the section gone.
         * Dropping it first would strand an unreachable `/voice off` forever.
         * @returns {Promise<void>}
         */
        async releaseVoiceMode() {
          if (!this.modeArmed) {
            this.clearModeMarker()
            return
          }
          const result = await this.actions.setVoiceMode(this.sessionId, false)
          this.modeArmed = false
          if (result?.ok === false) {
            void this.surface(this.t('error.modeOff'))
            return
          }
          this.clearModeMarker()
        }

        /**
         * Stop everything and surface one error message in the conversation.
         * @param {string} message
         * @returns {void}
         */
        fail(message) {
          this.enabled = false
          this.holdFloor = false
          if (this.holdTimer !== undefined) {
            clearTimeout(this.holdTimer)
            this.holdTimer = undefined
          }
          this.error = ''
          this.hint('')
          this.setPhase('error')
          void this.surface(message)
          void this.stopMicrophone()
          this.vad.reset(this.threshold())
          void this.releaseVoiceMode()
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
          const result = await this.actions.setVoiceMode(this.sessionId, false)
          // Keep the marker on failure so the next mount retries the cleanup.
          if (result?.ok !== false) this.clearModeMarker()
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
            // The reset just moved to `listening`, so the reply's own tail is still in
            // the room. The mute window is enough for a normal decay, but a voice that
            // reports `onend` early keeps the tail at full level, and no energy factor
            // can tell that from a person — the transcript guard in `finishUtterance`
            // is what catches those.
            if (stamp < this.tailMuteUntil) return
            if (this.ringing(rms, stamp)) return
            if (stamp < this.tailSoftUntil && rms <= this.threshold() * TAIL_SOFT_FACTOR) return
            const event = this.vad.push(rms, stamp, this.frameMs)
            if (event === 'start') this.beginUtterance(false)
            return
          }

          if (this.phase === 'speech') {
            this.utterance.push(samples)
            if (rms > this.threshold()) this.voiceAt = stamp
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
          // The system voice plays outside this page's audio graph, so the browser's
          // echo canceller has no reference for it: the reply's own audio comes back
          // through the microphone at full level and reads as a user interruption.
          // Energy cannot separate the two, so barge-in stays off while the system
          // voice reads — the reply finishes before capture listens again.
          if (this.engines.tts === 'system') {
            this.bargeFrames = 0
            return
          }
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
          this.voiceAt = 0
          this.settling = false
          this.setPhase('speech')
        }

        async finishUtterance() {
          const chunks = this.utterance
          this.utterance = []
          // The VAD stays "active" past the end event that brought us here. Hand it
          // back to idle now, or the next listening frames can never report a new
          // start and the second utterance is silently dropped.
          this.vad.reset(this.threshold())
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
          // The system voice has no echo canceller, so a capture that opened while it
          // was still audible is its own tail. Text alone is too brittle — a degraded
          // tail comes back with homophones — so any brief capture that opens inside
          // the window is dropped, and longer ones still need to read as that tail.
          if (this.engines.tts === 'system' && this.speechStartedAt - this.speechStoppedAt < TAIL_WINDOW_MS) {
            const voiced = this.voiceAt > 0 ? this.voiceAt - this.speechStartedAt : 0
            if (voiced < TAIL_BRIEF_MS || isSpokenTail(value, this.lastSpoken)) {
              this.hint(this.t('notice.echo'))
              this.setPhase(this.speaker.paused ? 'speaking' : 'listening')
              if (this.speaker.paused) this.speaker.resume()
              return
            }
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
          // Sentences the interrupted reply queued while the user was talking belong
          // to the answer that is being replaced, so they die with it instead of
          // being flushed back into the queue once this turn listens again.
          this.deferred = []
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
            if (this.holdTimer !== undefined) {
              clearTimeout(this.holdTimer)
              this.holdTimer = undefined
            }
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
          if (this.engines.tts === 'system') {
            // The queue drains between streamed sentences, and a drain is not the end
            // of the turn: listening now would let the last sentence's tail open a
            // capture that cancels the rest of the reply. Hold the floor until the
            // turn actually finishes; the tail gate arms when it does.
            //
            // Only `running` decides — a lingering `partial` after the last drain
            // would otherwise hold the floor with no event left to release it.
            if (this.running) {
              this.holdFloor = true
              this.watchHold()
              return
            }
            this.armTail()
            this.holdFloor = false
          }
          if (this.settings.handsFree) {
            this.setPhase('listening')
            return
          }
          void this.stopMicrophone()
          this.setPhase('idle')
        }

        /**
         * Close the post-playback start gate for the system voice.
         * @returns {void}
         */
        armTail() {
          const now = nowMs()
          this.speechStoppedAt = now
          this.tailMuteUntil = now + TAIL_MUTE_MS
          this.tailSoftUntil = now + TAIL_SOFT_MS
          this.settling = true
          this.settleQuiet = 0
          this.settleUntil = now + SETTLE_MAX_MS
        }

        /**
         * Whether the room is still carrying the reply's audio.
         *
         * The system voice has no echo canceller reference and reports its end before
         * the queued audio drains, so the microphone keeps hearing it for a while.
         * Capture stays closed until a few consecutive quiet frames prove the room is
         * silent (or the cap expires, in case the user started talking at once).
         * @param {number} rms
         * @param {number} stamp
         * @returns {boolean} True while capture must stay closed.
         */
        ringing(rms, stamp) {
          if (!this.settling) return false
          if (stamp >= this.settleUntil) {
            this.settling = false
            return false
          }
          if (rms < this.threshold() * 1.5) {
            this.settleQuiet += 1
            if (this.settleQuiet >= SETTLE_QUIET_FRAMES) {
              this.settling = false
              return false
            }
            return true
          }
          this.settleQuiet = 0
          return true
        }

        /**
         * Hand the floor back once the held turn finishes and its queue is empty.
         * @returns {void}
         */
        releaseFloor() {
          if (!this.holdFloor || this.running || this.speaker.busy) return
          this.holdFloor = false
          if (this.holdTimer !== undefined) {
            clearTimeout(this.holdTimer)
            this.holdTimer = undefined
          }
          if (this.phase === 'speaking') {
            this.armTail()
            this.setPhase('listening')
          }
        }

        /**
         * Guard the held floor against a turn state that never reports its end.
         *
         * Every hold is released by `releaseFloor`, but that needs a run-state or
         * chat update to fire. If one is missed the engine would stay in "speaking"
         * with no microphone, so a one-shot watchdog takes the floor back after the
         * longest plausible pause in a turn.
         * @returns {void}
         */
        watchHold() {
          if (this.holdTimer !== undefined) return
          this.holdTimer = setTimeout(() => {
            this.holdTimer = undefined
            if (!this.holdFloor || this.speaker.busy || this.phase !== 'speaking') return
            this.holdFloor = false
            this.armTail()
            this.setPhase('listening')
          }, FLOOR_HOLD_MAX_MS)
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
          // A turn can finish without another queue drain, so release the held floor
          // here as well instead of waiting for a speaking event that never comes.
          this.releaseFloor()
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
         * @param {readonly ChatBlock[] | undefined} [blocks]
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
            // History is not a message the user just sent.
            this.userMessageTime = this.newestMessageTime()
          }
          this.noteNewMessage()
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
          this.lastSpoken = sentence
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
          if (changed) {
            if (!running) this.releaseFloor()
            this.emit()
          }
        }

        /**
         * Delivery time of the newest human input in the projection. User and steering
         * messages carry the host clock of the event, so older history loaded later
         * never looks newer than what is already known.
         * @returns {number}
         */
        newestMessageTime() {
          const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
          let newest = 0
          for (const node of nodes) {
            if (node?.kind !== 'user' && node?.kind !== 'steering') continue
            const time = Number(node.time)
            if (Number.isFinite(time) && time > newest) newest = time
          }
          return newest
        }

        /**
         * React to a message the user just sent once its content is actually
         * delivered: the projection gains a new `user` node when a new turn starts and
         * a `steering` node when the message is injected into the running turn. The
         * receipt that can precede delivery — a pending submission waiting behind the
         * running turn — is not a send, so it interrupts nothing.
         * @returns {void}
         */
        noteNewMessage() {
          const nodes = Array.isArray(this.chat?.nodes) ? this.chat.nodes : []
          let newest = this.userMessageTime
          let steering = false
          for (const node of nodes) {
            if (node?.kind !== 'user' && node?.kind !== 'steering') continue
            const time = Number(node.time)
            if (!Number.isFinite(time) || time <= newest) continue
            newest = time
            steering = node.kind === 'steering'
          }
          if (newest <= this.userMessageTime) return
          this.userMessageTime = newest
          this.interruptForNewMessage(steering)
        }

        /**
         * Silence playback when the user's new message is delivered. The queue is
         * emptied rather than paused, so the interrupted answer never resumes.
         * @param {boolean} steering Whether the message was injected into the running
         * turn: that turn then answers the new question, so only its already-queued
         * speech is dropped. Otherwise a new turn supersedes the old one, and its
         * remaining streaming text is suppressed too, or the next delta would start it
         * talking again.
         * @returns {void}
         */
        interruptForNewMessage(steering) {
          const interrupted = this.chat.partial?.turn
          // A sentence may sit in the queue while nothing is audible (the gap between
          // two items); that queued work still counts as speech to stop.
          const reading = this.speaker.busy || this.speaker.paused || this.speaker.items.length > 0
          if (!reading && this.deferred.length === 0) return
          if (!steering && reading && Number.isFinite(interrupted)) this.suppressed.add(/** @type {number} */ (interrupted))
          this.deferred = []
          this.speaker.stop()
          if (this.phase === 'speaking') this.setPhase(this.suspended ? 'paused' : 'listening')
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
          await this.releaseVoiceMode()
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
    modules.set('orb', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, orb: the animated sapphire-and-gold identity mark.
       *
       * A dependency-free 2D-canvas renderer with four canonical faces — idle,
       * listening, thinking, and speaking — driven by the voice engine's phase and
       * microphone level. The frame loop pauses while the page is hidden; under
       * `prefers-reduced-motion` it draws one still frame per state instead of
       * animating.
       *
       * The design follows `references/artwork.md`: a cabochon-cut sapphire inside a
       * warm gold bezel with six prongs, reimagined as a small living companion.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact
       * is the generated root client.js. Imports must be relative `./x.js` files or
       * `react`.
       */

      /** @typedef {import('./types.js').OrbState} OrbState */
      /** @typedef {import('./types.js').OrbMood} OrbMood */
      /** @typedef {import('./types.js').OrbOptions} OrbOptions */

      const TAU = Math.PI * 2

      /** The four faces the orb can wear; `orbStateOf` maps every engine phase onto one. */
      const ORB_STATES = ['idle', 'listening', 'thinking', 'speaking']

      /**
       * Map the engine's phase (plus whether a turn is running) onto an orb face.
       * Precedence: speaking beats background work, background work beats plain
       * listening, and every "connecting" phase reads as thinking.
       * @param {import('./types.js').Phase} phase
       * @param {boolean} [running]
       * @returns {OrbState}
       */
      function orbStateOf(phase, running) {
        if (phase === 'speaking') return 'speaking'
        if (running === true) return 'thinking'
        if (phase === 'listening' || phase === 'speech') return 'listening'
        if (phase === 'requesting' || phase === 'arming' || phase === 'transcribing' || phase === 'submitting') return 'thinking'
        return 'idle'
      }

      /**
       * @param {number} value
       * @returns {number}
       */
      function clamp01(value) {
        return value < 0 ? 0 : (value > 1 ? 1 : value)
      }

      /**
       * @param {number} from
       * @param {number} to
       * @param {number} k
       * @returns {number}
       */
      function mix(from, to, k) {
        return from + (to - from) * k
      }

      /**
       * @param {number[]} from
       * @param {number[]} to
       * @param {number} k
       * @returns {number[]}
       */
      function mixColor(from, to, k) {
        return [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)]
      }

      /**
       * @param {number[]} color
       * @param {number} alpha
       * @returns {string}
       */
      function rgba(color, alpha) {
        return `rgba(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])}, ${clamp01(alpha)})`
      }

      /**
       * A slow, speech-like envelope: syllable tremor inside a phrase rhythm.
       * @param {number} time seconds
       * @returns {number} 0..1
       */
      function speechEnvelope(time) {
        const syllable = 0.55 + 0.45 * Math.sin(time * 8.4 + 0.7) * Math.sin(time * 3.1 + 0.2)
        const phrase = 0.55 + 0.45 * Math.sin(time * 0.85 + 1.1)
        return clamp01(0.22 + 0.78 * syllable * phrase)
      }

      /**
       * Bengali-ish synthetic level for the settings preview, where no microphone
       * feeds the orb.
       * @param {OrbState} state
       * @param {number} time
       * @returns {number} 0..1
       */
      function demoLevel(state, time) {
        if (state === 'listening') {
          const talk = Math.max(0, Math.sin(time * 1.05 + 0.4)) ** 1.7
          return 0.10 + 0.55 * talk * (0.6 + 0.4 * Math.sin(time * 7.7) ** 2)
        }
        if (state === 'thinking') return 0.10 + 0.14 * (0.5 + 0.5 * Math.sin(time * 1.6))
        if (state === 'speaking') return 0.30 + 0.62 * speechEnvelope(time)
        return 0.05 + 0.02 * Math.sin(time * 1.1)
      }

      /**
       * A deterministic PRNG so the grain never crawls between frames.
       * @param {number} seed
       * @returns {() => number}
       */
      function seededRandom(seed) {
        let value = seed >>> 0
        return function random() {
          value = (value + 0x6D2B79F5) >>> 0
          let next = value
          next = Math.imul(next ^ (next >>> 15), next | 1)
          next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
          return ((next ^ (next >>> 14)) >>> 0) / 4294967296
        }
      }

      /**
       * Tileable smooth value noise, generated once and reused as the gem's internal
       * grain. Three octaves are enough at this size; per-pixel randomness looks like
       * video noise rather than stone.
       * @param {number} size
       * @param {number} seed
       * @returns {HTMLCanvasElement | undefined}
       */
      function makeGrain(size, seed) {
        if (typeof document === 'undefined') return undefined
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const context = canvas.getContext('2d')
        if (context === null) return undefined
        const image = context.createImageData(size, size)
        const random = seededRandom(seed)
        const octaves = [4, 9, 19]
        /** @type {number[][][]} */
        const grids = octaves.map((cells) => {
          /** @type {number[][]} */
          const grid = []
          for (let y = 0; y <= cells; y += 1) {
            const row = []
            for (let x = 0; x <= cells; x += 1) row.push(random())
            grid.push(row)
          }
          return grid
        })
        /** @param {number} value @returns {number} */
        const smooth = (value) => value * value * (3 - 2 * value)
        for (let y = 0; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            let value = 0
            let weight = 0
            for (let octave = 0; octave < octaves.length; octave += 1) {
              const cells = octaves[octave]
              const grid = grids[octave]
              const fx = x / size * cells
              const fy = y / size * cells
              const x0 = Math.floor(fx)
              const y0 = Math.floor(fy)
              const tx = smooth(fx - x0)
              const ty = smooth(fy - y0)
              const top = mix(grid[y0][x0], grid[y0][x0 + 1], tx)
              const bottom = mix(grid[y0 + 1][x0], grid[y0 + 1][x0 + 1], tx)
              const amount = 1 / (octave + 1)
              value += mix(top, bottom, ty) * amount
              weight += amount
            }
            const level = Math.round(clamp01(value / weight) * 255)
            const at = (y * size + x) * 4
            image.data[at] = level
            image.data[at + 1] = level
            image.data[at + 2] = level
            image.data[at + 3] = 255
          }
        }
        context.putImageData(image, 0, 0)
        return canvas
      }

      /**
       * One animated orb face bound to a canvas. The owner sizes the canvas once and
       * then feeds it state, mood, and level; the renderer owns the frame loop.
       */
      class OrbRenderer {
        /**
         * @param {HTMLCanvasElement} canvas
         * @param {OrbOptions} [options]
         */
        constructor(canvas, options) {
          const context = canvas.getContext('2d')
          if (context === null) throw new Error('dsh-lyrics: 2D canvas is unavailable')
          this.canvas = canvas
          this.context = context
          this.size = Math.max(16, Number(options?.size) > 0 ? Number(options?.size) : 32)
          this.dpr = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1))
          this.state = /** @type {OrbState} */ (options?.state ?? 'idle')
          this.mood = /** @type {OrbMood} */ (options?.mood ?? 'live')
          this.demo = options?.demo === true
          this.targetLevel = clamp01(Number(options?.level ?? 0))
          this.level = this.targetLevel
          this.energy = 0
          this.time = 0
          this.weights = /** @type {Record<OrbState, number>} */ ({ idle: 1, listening: 0, thinking: 0, speaking: 0 })
          this.weights[this.state] = 1
          this.ripples = /** @type {{ age: number }[]} */ ([])
          this.rippleClock = 0
          this.grain = this.size >= 44 ? makeGrain(128, 0x5EED1A) : undefined
          this.reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
            : false
          this.running = false
          this.frame = 0
          this.last = 0
          this.started = false
          this.onVisibility = () => {
            if (typeof document === 'undefined') return
            if (document.hidden) this.pause()
            else this.resume()
          }
          this.onMotion = () => {
            if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            if (reduced === this.reduced) return
            this.reduced = reduced
            this.pause()
            this.launch()
          }
          this.resize(this.size)
          this.draw(0)
        }

        /**
         * Resize the backing store while keeping the CSS box untouched.
         * @param {number} size
         */
        resize(size) {
          this.size = Math.max(16, Number(size) > 0 ? Number(size) : this.size)
          this.dpr = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1))
          this.canvas.width = Math.round(this.size * this.dpr)
          this.canvas.height = Math.round(this.size * this.dpr)
          if (this.reduced) {
            this.settle()
            this.draw(0)
          }
        }

        /** @param {OrbState} state */
        setState(state) {
          if (this.state === state) return
          this.state = state
          if (this.reduced) {
            this.settle()
            this.draw(0)
          }
        }

        /** @param {OrbMood} mood */
        setMood(mood) {
          if (this.mood === mood) return
          this.mood = mood
          if (this.reduced) this.draw(0)
        }

        /** @param {number} level */
        setLevel(level) {
          this.targetLevel = clamp01(Number(level) || 0)
          if (this.reduced) this.draw(0)
        }

        start() {
          if (this.running) return
          if (!this.started) {
            this.started = true
            if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility)
            if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
              window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', this.onMotion)
            }
          }
          this.launch()
        }

        /** Begin the frame loop unless reduced motion asks for a still frame. */
        launch() {
          if (this.reduced) {
            this.settle()
            this.draw(0)
            return
          }
          if (typeof document !== 'undefined' && document.hidden) return
          this.running = true
          this.last = typeof performance !== 'undefined' ? performance.now() : Date.now()
          const step = (/** @type {number} */ now) => {
            if (!this.running) return
            const delta = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
            this.last = now
            this.advance(delta)
            this.draw(delta)
            this.frame = requestAnimationFrame(step)
          }
          this.frame = requestAnimationFrame(step)
        }

        stop() {
          this.pause()
          this.started = false
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility)
          if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            window.matchMedia('(prefers-reduced-motion: reduce)').removeEventListener?.('change', this.onMotion)
          }
        }

        pause() {
          if (!this.running) return
          this.running = false
          if (this.frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.frame)
          this.frame = 0
        }

        resume() {
          if (this.running) return
          if (typeof document !== 'undefined' && document.hidden) return
          this.launch()
        }

        /** Force the state weights to their targets; used for still frames. */
        settle() {
          for (const key of /** @type {OrbState[]} */ (ORB_STATES)) this.weights[key] = key === this.state ? 1 : 0
          this.level = this.targetLevel
          this.energy = this.demo
            ? demoLevel(this.state, 0)
            : (this.state === 'listening' ? this.targetLevel : (this.state === 'speaking' ? 0.6 : 0.1))
        }

        /** @param {number} delta seconds */
        advance(delta) {
          this.time += delta
          for (const key of /** @type {OrbState[]} */ (ORB_STATES)) {
            const target = key === this.state ? 1 : 0
            this.weights[key] = mix(this.weights[key], target, Math.min(1, delta * 5))
          }
          this.level = mix(this.level, this.targetLevel, Math.min(1, delta * 12))
          let energy
          if (this.state === 'speaking') energy = 0.34 + 0.6 * speechEnvelope(this.time)
          else if (this.state === 'thinking') energy = 0.12 + 0.10 * (0.5 + 0.5 * Math.sin(this.time * 1.7))
          else if (this.demo) energy = demoLevel(this.state, this.time)
          else if (this.state === 'listening') energy = clamp01(0.05 + this.level * 1.45)
          else energy = 0.05 + 0.02 * Math.sin(this.time * 1.1)
          this.energy = mix(this.energy, energy, Math.min(1, delta * 9))

          if (this.weights.listening > 0.04) {
            this.rippleClock += delta
            const gap = 1.2 - this.energy * 0.45
            if (this.rippleClock >= gap) {
              this.rippleClock = 0
              this.ripples.push({ age: 0 })
            }
            for (const ripple of this.ripples) ripple.age += delta
            this.ripples = this.ripples.filter(ripple => ripple.age < 1.5).slice(-6)
          } else {
            this.ripples = []
            this.rippleClock = 0
          }
        }

        /** The weighted accent color of the current face blend. */
        accent() {
          let color = [62, 130, 255]
          color = mixColor(color, [82, 168, 255], this.weights.listening)
          color = mixColor(color, [110, 140, 255], this.weights.thinking)
          color = mixColor(color, [96, 206, 255], this.weights.speaking)
          if (this.mood === 'dormant') color = mixColor(color, [150, 160, 176], 0.45)
          return color
        }

        /**
         * One frame.
         * @param {number} delta seconds since the last frame
         */
        draw(delta) {
          const context = this.context
          const size = this.size
          const center = size / 2
          const accent = this.accent()
          const dormant = this.mood === 'dormant' ? 0.62 : 1
          const breathe = 0.5 + 0.5 * Math.sin(this.time * 1.15)
          const gemR = size * 0.300
          const ringIn = gemR * 1.030
          const ringOut = gemR * 1.190
          const band = ringOut - ringIn
          const detail = size >= 64 ? 2 : (size >= 36 ? 1 : 0)
          const pulse = 1 + 0.014 * breathe * this.weights.idle - 0.018 * this.energy * this.weights.speaking

          context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
          context.clearRect(0, 0, size, size)

          this.drawBackdrop(context, center, size, accent, gemR, dormant)

          context.save()
          context.translate(center, center)
          context.scale(pulse, pulse)
          this.drawBezel(context, ringIn, ringOut, band, detail, accent)
          this.drawGem(context, gemR, accent, detail, dormant)
          this.drawLip(context, ringIn, band)
          this.drawEffects(context, size, gemR, ringIn, ringOut, band, accent)
          context.restore()
        }

        /**
         * @param {CanvasRenderingContext2D} context
         * @param {number} center
         * @param {number} size
         * @param {number[]} accent
         * @param {number} gemR
         * @param {number} dormant
         */
        drawBackdrop(context, center, size, accent, gemR, dormant) {
          context.save()
          context.translate(center, center)
          // The aura: wide, soft, and slightly stronger while the orb has energy.
          const glowColor = this.mood === 'alert' ? [255, 104, 96] : accent
          const glow = context.createRadialGradient(0, 0, gemR * 0.35, 0, 0, size * 0.5)
          glow.addColorStop(0, rgba(glowColor, (0.30 + 0.22 * this.energy) * dormant))
          glow.addColorStop(0.45, rgba(glowColor, (0.12 + 0.10 * this.energy) * dormant))
          glow.addColorStop(1, rgba(glowColor, 0))
          context.fillStyle = glow
          context.beginPath()
          context.arc(0, 0, size * 0.5, 0, TAU)
          context.fill()
          context.restore()
        }

        /**
         * @param {CanvasRenderingContext2D} context
         * @param {number} ringIn
         * @param {number} ringOut
         * @param {number} band
         * @param {number} detail
         * @param {number[]} accent
         */
        drawBezel(context, ringIn, ringOut, band, detail, accent) {
          context.save()
          context.beginPath()
          context.arc(0, 0, ringOut, 0, TAU, false)
          context.arc(0, 0, ringIn, 0, TAU, true)
          const conic = typeof context.createConicGradient === 'function'
          const gold = conic
            ? context.createConicGradient(0, 0, 0)
            : context.createLinearGradient(-ringOut, -ringOut, ringOut, ringOut)
          gold.addColorStop(0.00, '#fae9c1')
          gold.addColorStop(0.18, '#d8ab6a')
          gold.addColorStop(0.42, '#8d6029')
          gold.addColorStop(0.62, '#4c3312')
          gold.addColorStop(0.82, '#7a5222')
          gold.addColorStop(1.00, '#c19253')
          context.fillStyle = gold
          context.fill('evenodd')

          // A slow conic sheen over the fixed lighting keeps the metal alive.
          if (conic) {
            const sheen = context.createConicGradient(this.time * 0.42, 0, 0)
            sheen.addColorStop(0.00, 'rgba(255, 246, 219, 0)')
            sheen.addColorStop(0.14, 'rgba(255, 246, 219, 0.30)')
            sheen.addColorStop(0.28, 'rgba(255, 246, 219, 0)')
            sheen.addColorStop(0.50, 'rgba(0, 0, 0, 0)')
            sheen.addColorStop(0.64, 'rgba(255, 246, 219, 0.10)')
            sheen.addColorStop(0.78, 'rgba(255, 246, 219, 0)')
            sheen.addColorStop(1.00, 'rgba(255, 246, 219, 0)')
            context.fillStyle = sheen
            context.fill('evenodd')
          }

          // Bevel: the band catches light on its inner wall and falls into shadow at
          // the outer edge, instead of reading as one flat ring.
          const bevel = context.createRadialGradient(0, 0, ringIn, 0, 0, ringOut)
          bevel.addColorStop(0, 'rgba(255, 246, 219, 0.38)')
          bevel.addColorStop(0.38, 'rgba(255, 246, 219, 0.04)')
          bevel.addColorStop(0.72, 'rgba(0, 0, 0, 0.20)')
          bevel.addColorStop(1, 'rgba(0, 0, 0, 0.46)')
          context.fillStyle = bevel
          context.fill('evenodd')

          // A cool reflected light on the ring's inner wall, as if the gem lights it.
          context.beginPath()
          context.arc(0, 0, ringIn + band * 0.22, 0, TAU)
          context.strokeStyle = rgba(accent, 0.22)
          context.lineWidth = Math.max(0.7, band * 0.18)
          context.stroke()

          // Dark seam and bright outer wall.
          context.beginPath()
          context.arc(0, 0, ringIn + band * 0.06, 0, TAU)
          context.strokeStyle = 'rgba(28, 16, 6, 0.55)'
          context.lineWidth = Math.max(0.6, band * 0.12)
          context.stroke()
          context.beginPath()
          context.arc(0, 0, ringOut - band * 0.08, 0, TAU)
          context.strokeStyle = 'rgba(255, 240, 205, 0.42)'
          context.lineWidth = Math.max(0.5, band * 0.10)
          context.stroke()

          if (detail >= 1) {
            for (let index = 0; index < 4; index += 1) {
              const angle = index * TAU / 4 + Math.PI / 4
              const radius = ringOut - band * 0.06
              const x = Math.cos(angle) * radius
              const y = Math.sin(angle) * radius
              const prong = band * (index % 2 === 0 ? 0.84 : 0.72)
              const bead = context.createRadialGradient(x - prong * 0.35, y - prong * 0.35, prong * 0.08, x, y, prong)
              bead.addColorStop(0, '#fbe7bd')
              bead.addColorStop(0.42, '#d1a15f')
              bead.addColorStop(0.82, '#7a4f22')
              bead.addColorStop(1, 'rgba(50, 31, 12, 0.9)')
              context.fillStyle = bead
              context.beginPath()
              context.arc(x, y, prong, 0, TAU)
              context.fill()
            }
          }
          context.restore()
        }

        /**
         * @param {CanvasRenderingContext2D} context
         * @param {number} gemR
         * @param {number[]} accent
         * @param {number} detail
         * @param {number} dormant
         */
        drawGem(context, gemR, accent, detail, dormant) {
          context.save()
          context.beginPath()
          context.arc(0, 0, gemR * 1.02, 0, TAU)
          context.clip()

          const ice = this.mood === 'alert' ? [255, 224, 218] : [198, 236, 255]
          const deep = [6, 23, 60]
          const base = context.createRadialGradient(-gemR * 0.34, -gemR * 0.38, gemR * 0.04, 0, 0, gemR * 1.08)
          base.addColorStop(0, rgba(ice, 0.92 * dormant))
          base.addColorStop(0.18, rgba(mixColor(ice, accent, 0.70), 0.96 * dormant))
          base.addColorStop(0.46, rgba(accent, 0.98 * dormant))
          base.addColorStop(0.74, rgba(mixColor(accent, deep, 0.62), 0.98 * dormant))
          base.addColorStop(1, rgba(deep, dormant))
          context.fillStyle = base
          context.beginPath()
          context.arc(0, 0, gemR * 1.02, 0, TAU)
          context.fill()

          // A saturated core glow, so the center reads as deep blue glass rather
          // than a pale balloon.
          const core = context.createRadialGradient(gemR * 0.06, gemR * 0.08, 0, gemR * 0.06, gemR * 0.08, gemR * 0.62)
          core.addColorStop(0, rgba(mixColor(accent, [30, 110, 220], 0.55), 0.34 * dormant))
          core.addColorStop(1, rgba(accent, 0))
          context.fillStyle = core
          context.beginPath()
          context.arc(gemR * 0.06, gemR * 0.08, gemR * 0.62, 0, TAU)
          context.fill()

          // The plasma: three additive blobs drifting inside the stone.
          context.globalCompositeOperation = 'lighter'
          for (let index = 0; index < 3; index += 1) {
            const phase = this.time * (0.34 + index * 0.10) + index * 2.3
            const x = Math.cos(phase * 1.3) * gemR * 0.40
            const y = Math.sin(phase) * gemR * 0.38
            const radius = gemR * (0.52 + 0.14 * Math.sin(this.time * 0.8 + index))
            const blob = context.createRadialGradient(x, y, 0, x, y, radius)
            blob.addColorStop(0, rgba(mixColor(accent, ice, 0.45), (0.16 + 0.16 * this.energy) * dormant))
            blob.addColorStop(1, rgba(accent, 0))
            context.fillStyle = blob
            context.beginPath()
            context.arc(x, y, radius, 0, TAU)
            context.fill()
          }
          context.globalCompositeOperation = 'source-over'

          if (detail >= 2 && this.grain !== undefined) {
            context.globalCompositeOperation = 'overlay'
            context.globalAlpha = 0.21 * dormant
            context.save()
            context.rotate(this.time * 0.03)
            context.drawImage(this.grain, -gemR * 1.7, -gemR * 1.7, gemR * 3.4, gemR * 3.4)
            context.restore()
            context.globalAlpha = 1
            context.globalCompositeOperation = 'source-over'
          }

          // Darken the rim and add a cool inner caustic, so the stone stays round.
          const rim = context.createRadialGradient(0, 0, gemR * 0.64, 0, 0, gemR * 1.03)
          rim.addColorStop(0, 'rgba(2, 8, 24, 0)')
          rim.addColorStop(0.78, 'rgba(2, 8, 24, 0.16)')
          rim.addColorStop(1, 'rgba(2, 8, 24, 0.52)')
          context.fillStyle = rim
          context.beginPath()
          context.arc(0, 0, gemR * 1.03, 0, TAU)
          context.fill()

          const caustic = context.createRadialGradient(gemR * 0.18, gemR * 0.34, 0, gemR * 0.18, gemR * 0.34, gemR * 0.62)
          caustic.addColorStop(0, rgba(mixColor(accent, ice, 0.35), 0.16 * dormant))
          caustic.addColorStop(1, rgba(accent, 0))
          context.fillStyle = caustic
          context.beginPath()
          context.arc(gemR * 0.18, gemR * 0.34, gemR * 0.62, 0, TAU)
          context.fill()

          // Soft internal currents: three stretched glows that drift around the
          // stone, closer to Siri's clouds than to a drawn outline.
          if (detail >= 1) {
            context.save()
            context.globalCompositeOperation = 'lighter'
            for (let wisp = 0; wisp < 3; wisp += 1) {
              const angle = this.time * (0.18 + wisp * 0.07) + wisp * 2.4
              context.save()
              context.rotate(angle)
              context.scale(1, 0.38 + wisp * 0.08)
              const x = gemR * (0.30 + wisp * 0.10)
              const radius = gemR * (0.42 + 0.08 * Math.sin(this.time * 0.6 + wisp))
              const wispGlow = context.createRadialGradient(x, 0, 0, x, 0, radius)
              wispGlow.addColorStop(0, rgba(mixColor(accent, [210, 244, 255], 0.55), (0.10 + 0.10 * this.energy) * dormant))
              wispGlow.addColorStop(0.55, rgba(accent, (0.04 + 0.05 * this.energy) * dormant))
              wispGlow.addColorStop(1, rgba(accent, 0))
              context.fillStyle = wispGlow
              context.beginPath()
              context.arc(x, 0, radius, 0, TAU)
              context.fill()
              context.restore()
            }
            context.restore()
          }

          // Specular highlights: one long glass streak, one hot point of light, and
          // a cool rim crescent that suggests the stone's polished edge.
          context.save()
          context.translate(-gemR * 0.28, -gemR * 0.34)
          context.rotate(-0.9)
          const streak = context.createLinearGradient(-gemR * 0.34, 0, gemR * 0.34, 0)
          streak.addColorStop(0, 'rgba(255, 255, 255, 0)')
          streak.addColorStop(0.42, `rgba(255, 255, 255, ${0.22 * dormant})`)
          streak.addColorStop(0.58, `rgba(255, 255, 255, ${0.34 * dormant})`)
          streak.addColorStop(1, 'rgba(255, 255, 255, 0)')
          context.fillStyle = streak
          context.beginPath()
          context.ellipse(0, 0, gemR * 0.30, gemR * 0.075, 0, 0, TAU)
          context.fill()
          context.restore()

          const hot = context.createRadialGradient(-gemR * 0.30, -gemR * 0.37, 0, -gemR * 0.30, -gemR * 0.37, gemR * 0.105)
          hot.addColorStop(0, `rgba(255, 255, 255, ${0.82 * dormant})`)
          hot.addColorStop(0.35, `rgba(240, 251, 255, ${0.42 * dormant})`)
          hot.addColorStop(1, 'rgba(240, 251, 255, 0)')
          context.fillStyle = hot
          context.beginPath()
          context.arc(-gemR * 0.30, -gemR * 0.37, gemR * 0.105, 0, TAU)
          context.fill()

          context.save()
          context.beginPath()
          context.arc(0, 0, gemR * 0.88, -0.85 * Math.PI, -0.15 * Math.PI)
          context.strokeStyle = `rgba(226, 247, 255, ${0.14 * dormant})`
          context.lineWidth = gemR * 0.055
          context.stroke()
          context.restore()

          const bead = context.createRadialGradient(gemR * 0.34, gemR * 0.28, 0, gemR * 0.34, gemR * 0.28, gemR * 0.09)
          bead.addColorStop(0, `rgba(235, 250, 255, ${0.35 * dormant})`)
          bead.addColorStop(1, 'rgba(235, 250, 255, 0)')
          context.fillStyle = bead
          context.beginPath()
          context.arc(gemR * 0.34, gemR * 0.28, gemR * 0.09, 0, TAU)
          context.fill()

          // Warm light bounced from the bezel onto the stone's lower rim.
          context.save()
          context.beginPath()
          context.arc(0, 0, gemR * 0.86, 0.15 * Math.PI, 0.85 * Math.PI)
          context.strokeStyle = `rgba(255, 214, 150, ${0.16 * dormant})`
          context.lineWidth = gemR * 0.10
          context.stroke()
          context.restore()

          // A faint sheen sweeps across the stone now and then.
          const sweep = (Math.sin(this.time * 0.45) + 1) / 2
          const sheen = context.createLinearGradient(-gemR, -gemR * 0.2, gemR, gemR * 0.5)
          sheen.addColorStop(0, 'rgba(255, 255, 255, 0)')
          sheen.addColorStop(0.45, `rgba(255, 255, 255, ${0.05 * dormant})`)
          sheen.addColorStop(0.55, `rgba(255, 255, 255, ${0.09 * dormant})`)
          sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
          context.globalCompositeOperation = 'lighter'
          context.globalAlpha = 0.5 + 0.5 * sweep
          context.fillStyle = sheen
          context.beginPath()
          context.arc(0, 0, gemR, 0, TAU)
          context.fill()
          context.globalAlpha = 1
          context.globalCompositeOperation = 'source-over'
          context.restore()
        }

        /**
         * @param {CanvasRenderingContext2D} context
         * @param {number} ringIn
         * @param {number} band
         */
        drawLip(context, ringIn, band) {
          context.save()
          const lip = context.createLinearGradient(0, -ringIn, 0, ringIn)
          lip.addColorStop(0, 'rgba(255, 232, 184, 0.55)')
          lip.addColorStop(0.5, 'rgba(255, 232, 184, 0.18)')
          lip.addColorStop(1, 'rgba(255, 232, 184, 0.5)')
          context.strokeStyle = lip
          context.lineWidth = Math.max(0.6, band * 0.16)
          context.beginPath()
          context.arc(0, 0, ringIn - band * 0.04, 0, TAU)
          context.stroke()
          context.restore()
        }

        /**
         * @param {CanvasRenderingContext2D} context
         * @param {number} size
         * @param {number} gemR
         * @param {number} ringIn
         * @param {number} ringOut
         * @param {number} band
         * @param {number[]} accent
         */
        drawEffects(context, size, gemR, ringIn, ringOut, band, accent) {
          const speaking = this.weights.speaking
          if (speaking > 0.02) {
            const env = 0.25 + 0.75 * speechEnvelope(this.time)
            context.save()
            context.globalCompositeOperation = 'lighter'
            // A crown of radial ticks: each bar is one voice harmonic, so the face
            // reads as "this thing is talking" without a tangled outline.
            const bars = 44
            const inner = ringOut + size * 0.016
            for (let index = 0; index < bars; index += 1) {
              const angle = index / bars * TAU + this.time * 0.18
              const harmonic = 0.35 + 0.65 * Math.abs(Math.sin(angle * 3 + this.time * 3.4) * 0.6 + Math.sin(angle * 7 - this.time * 5.2) * 0.4)
              const flicker = 0.72 + 0.28 * Math.sin(this.time * 14 + index * 1.7)
              const length = size * 0.075 * (0.40 + env * 0.95) * harmonic * flicker
              const outer = inner + length
              context.beginPath()
              context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
              context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
              context.strokeStyle = rgba([178, 240, 255], (0.18 + 0.52 * env) * speaking * (0.35 + 0.65 * harmonic))
              context.lineWidth = Math.max(0.8, size * 0.007)
              context.stroke()
            }
            context.beginPath()
            context.arc(0, 0, inner + size * 0.024 + this.energy * size * 0.012, 0, TAU)
            context.strokeStyle = rgba([178, 240, 255], 0.16 * speaking * env)
            context.lineWidth = 1.2
            context.stroke()
            context.restore()
          }

          const listening = this.weights.listening
          if (listening > 0.02) {
            context.save()
            context.globalCompositeOperation = 'lighter'
            for (const ripple of this.ripples) {
              const progress = ripple.age / 1.5
              if (progress >= 1) continue
              const radius = ringOut * 1.02 + (size * 0.5 - ringOut * 1.02) * progress
              const alpha = (1 - progress) * (1 - progress) * (0.30 + 0.38 * this.energy) * listening
              context.beginPath()
              context.arc(0, 0, radius, 0, TAU)
              context.strokeStyle = rgba(accent, alpha)
              context.lineWidth = 1.4
              context.stroke()
            }
            // A tight halo just outside the bezel swells with the voice.
            context.beginPath()
            context.arc(0, 0, ringOut + size * 0.018 + this.energy * size * 0.012, 0, TAU)
            context.strokeStyle = rgba(accent, (0.14 + 0.34 * this.energy) * listening)
            context.lineWidth = 1.6
            context.stroke()
            // Three short arcs turn around the bezel like a listening dish.
            const arcR = ringOut + size * 0.032
            for (let index = 0; index < 3; index += 1) {
              const start = this.time * 0.7 + index * TAU / 3
              context.beginPath()
              context.arc(0, 0, arcR, start, start + 0.32)
              context.strokeStyle = rgba(accent, (0.18 + 0.30 * this.energy) * listening)
              context.lineWidth = 1.2
              context.stroke()
            }
            context.restore()
          }

          const thinking = this.weights.thinking
          if (thinking > 0.02) {
            context.save()
            context.globalCompositeOperation = 'lighter'
            for (let index = 0; index < 3; index += 1) {
              const angle = this.time * (1.0 + index * 0.22) + index * TAU / 3
              const radius = ringOut + size * 0.052 + Math.sin(this.time * 1.4 + index) * size * 0.007
              const x = Math.cos(angle) * radius
              const y = Math.sin(angle) * radius
              const dot = Math.max(0.9, size * 0.013)
              const trail = context.createRadialGradient(x, y, 0, x, y, dot * 3.4)
              trail.addColorStop(0, rgba(mixColor(accent, [255, 255, 255], 0.4), 0.55 * thinking))
              trail.addColorStop(0.4, rgba(accent, 0.22 * thinking))
              trail.addColorStop(1, rgba(accent, 0))
              context.fillStyle = trail
              context.beginPath()
              context.arc(x, y, dot * 3.4, 0, TAU)
              context.fill()
              context.fillStyle = rgba([245, 250, 255], 0.85 * thinking)
              context.beginPath()
              context.arc(x, y, dot * 0.55, 0, TAU)
              context.fill()
            }
            // A dashed guide orbit marks the three thinking sparks.
            context.beginPath()
            context.arc(0, 0, ringOut + size * 0.052, 0, TAU)
            context.strokeStyle = rgba(accent, 0.14 * thinking)
            context.lineWidth = 0.8
            context.setLineDash([size * 0.012, size * 0.05])
            context.stroke()
            context.setLineDash([])
            context.restore()
          }

          if (this.mood === 'alert') {
            context.save()
            context.beginPath()
            context.arc(0, 0, ringOut + band * 0.8, 0, TAU)
            context.strokeStyle = rgba([255, 110, 100], 0.22 + 0.14 * Math.sin(this.time * 2.4))
            context.lineWidth = 1
            context.stroke()
            context.restore()
          }
        }
      }

      Object.assign(exports, { ORB_STATES, orbStateOf, OrbRenderer })
    })
    modules.set('orbview', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, orbview: the React mount for one orb canvas.
       *
       * Keeps the renderer's lifecycle (create once, feed state, stop on unmount)
       * away from the UI components that place the orb in the composer, the start
       * screen, and the settings preview.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact
       * is the generated root client.js. Imports must be relative `./x.js` files or
       * `react`.
       */

      const React = __require('react')
      const { OrbRenderer, ORB_STATES } = __require('orb')

      /** @typedef {import('./types.js').OrbState} OrbState */
      /** @typedef {import('./types.js').OrbMood} OrbMood */

      const h = React.createElement
      const MOODS = /** @type {OrbMood[]} */ (['live', 'dormant', 'alert'])

      /**
       * One orb canvas. Geometry is owned by the renderer; CSS stretches the canvas
       * to its container, so `size` is the backing-store size in CSS pixels.
       * @param {{ size?: number, state?: OrbState, mood?: OrbMood, level?: number, demo?: boolean }} props
       * @returns {any}
       */
      function VoiceOrb(props) {
        const canvasRef = React.useRef(null)
        const rendererRef = React.useRef(null)
        const size = Number(props.size) > 0 ? Number(props.size) : 32
        const state = /** @type {OrbState} */ (ORB_STATES.includes(/** @type {any} */ (props.state)) ? props.state : 'idle')
        const mood = /** @type {OrbMood} */ (MOODS.includes(/** @type {any} */ (props.mood)) ? props.mood : 'live')
        const level = clampLevel(props.level)

        React.useEffect(() => {
          const canvas = canvasRef.current
          if (!(canvas instanceof HTMLCanvasElement)) return undefined
          const renderer = new OrbRenderer(canvas, {
            size,
            state,
            mood,
            level,
            demo: props.demo === true,
          })
          rendererRef.current = renderer
          renderer.start()
          return () => {
            renderer.stop()
            rendererRef.current = null
          }
          // Mount-only: state, mood, level, and size follow through their own effects.
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])

        React.useEffect(() => {
          rendererRef.current?.resize(size)
        }, [size])

        React.useEffect(() => {
          rendererRef.current?.setState(state)
        }, [state])

        React.useEffect(() => {
          rendererRef.current?.setMood(mood)
        }, [mood])

        React.useEffect(() => {
          rendererRef.current?.setLevel(level)
        }, [level])

        return h('canvas', { ref: canvasRef, className: 'lyrics-orb-canvas', 'aria-hidden': 'true' })
      }

      /**
       * @param {unknown} value
       * @returns {number}
       */
      function clampLevel(value) {
        const number = Number(value)
        if (!Number.isFinite(number)) return 0
        return number < 0 ? 0 : (number > 1 ? 1 : number)
      }

      Object.assign(exports, { VoiceOrb })
    })
    modules.set('transcript', (exports) => {
      // @ts-check
      /**
       * dsh-lyrics — browser half, transcript: the compact conversation record shown by the
       * Lyrics view.
       *
       * The view deliberately drops the Agent process: reasoning, tool calls, commands,
       * injected context, and compaction rows never reach it. It keeps only human input
       * and the shortest useful part of each model reply.
       *
       * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
       * the generated root client.js. This module imports no React and no DOM so it can be
       * unit-tested directly under Node.
       */

      const { speechPart, stripForSpeech } = __require('format')

      /** One text-bearing content block on a message. @typedef {{ kind?: string, type?: string, text?: string }} TranscriptBlock */
      /**
       * One DSH 0.4 keyed Chat node; only the fields this adapter reads are typed.
       * @typedef {object} KeyedChatNode
       * @property {string} [key]
       * @property {string} [kind]
       * @property {{
       *   status?: string,
       *   turn?: number,
       *   step?: number,
       *   time?: number,
       *   content?: readonly TranscriptBlock[],
       *   blocks?: readonly TranscriptBlock[],
       * }} [data]
       * @property {{ turn?: { turn?: number } }} [location]
       */
      /** The visible order and keyed node store of a DSH 0.4 Chat snapshot. @typedef {{ order?: readonly string[], nodes?: { get?: (key: string) => KeyedChatNode | undefined } }} KeyedChatSnapshot */
      /**
       * The compact voice transcript shape: user messages carry `content`, assistant
       * messages carry `blocks`, and the live assistant step is held separately.
       * @typedef {object} TranscriptNode
       * @property {string} [key]
       * @property {string} [kind]
       * @property {number} [turn]
       * @property {number} [step]
       * @property {number} [time]
       * @property {readonly TranscriptBlock[]} [content]
       * @property {readonly TranscriptBlock[]} [blocks]
       */
      /** One normalized node with the turn coordinates the voice engine reads. @typedef {TranscriptNode & { turn: number, step: number }} VoiceChatNode */
      /** @typedef {'user' | 'assistant'} TranscriptRole */
      /**
       * One compact row: a human input or the shortest model reply for its turn.
       * @typedef {object} TranscriptEntry
       * @property {string} key
       * @property {TranscriptRole} role
       * @property {string} text
       * @property {boolean} [streaming]
       */

      /** Hard cap for a model reply in the compact record, counted in Unicode code points. */
      const MAX_REPLY_CHARS = 100

      /**
       * Concatenate the text blocks of one message.
       * @param {readonly TranscriptBlock[] | undefined} blocks
       * @param {'kind' | 'type'} marker
       * @returns {string}
       */
      function textOf(blocks, marker) {
        if (!Array.isArray(blocks)) return ''
        let out = ''
        for (const block of blocks) {
          if (block !== null && typeof block === 'object' && block[marker] === 'text' && typeof block.text === 'string') {
            out += block.text
          }
        }
        return out
      }

      /**
       * Collapse arbitrary whitespace into single spaces.
       * @param {string} text
       * @returns {string}
       */
      function collapse(text) {
        return text.replace(/\s+/gu, ' ').trim()
      }

      /**
       * Read the owning turn number from a keyed Chat node's location, when present.
       * @param {KeyedChatNode['location']} location
       * @returns {number | undefined}
       */
      function locationTurn(location) {
        const turn = location?.turn?.turn
        return typeof turn === 'number' && Number.isFinite(turn) ? turn : undefined
      }

      /**
       * Project the visible rows of DSH 0.4's keyed Chat snapshot into the compact
       * voice transcript shape. Unordered, hidden, and process nodes are skipped;
       * a running `assistant-step` becomes the live partial reply.
       * @param {KeyedChatSnapshot | null | undefined} snapshot
       * @returns {{ nodes: VoiceChatNode[], partial: VoiceChatNode | undefined }}
       */
      function readVoiceChat(snapshot) {
        /** @type {VoiceChatNode[]} */
        const nodes = []
        /** @type {VoiceChatNode | undefined} */
        let partial
        if (snapshot === null || snapshot === undefined || typeof snapshot !== 'object') return { nodes, partial }
        const order = Array.isArray(snapshot.order) ? snapshot.order : []
        const store = snapshot.nodes
        if (store === null || store === undefined || typeof store.get !== 'function') return { nodes, partial }

        for (const key of order) {
          if (typeof key !== 'string') continue
          const node = store.get(key)
          if (node === null || node === undefined || typeof node !== 'object') continue
          const data = node.data
          if (data === null || data === undefined || typeof data !== 'object') continue
          const nodeKey = typeof node.key === 'string' ? node.key : key
          if (node.kind === 'user' || node.kind === 'steering') {
            /** @type {VoiceChatNode} */
            const entry = {
              key: nodeKey,
              kind: node.kind,
              turn: locationTurn(node.location) ?? 0,
              step: 0,
              content: data.content,
            }
            if (typeof data.time === 'number') entry.time = data.time
            nodes.push(entry)
            continue
          }
          if (node.kind !== 'assistant-step') continue
          /** @type {VoiceChatNode} */
          const entry = {
            key: nodeKey,
            kind: 'assistant',
            turn: typeof data.turn === 'number' ? data.turn : 0,
            step: typeof data.step === 'number' ? data.step : 0,
            blocks: data.blocks,
          }
          if (typeof data.time === 'number') entry.time = data.time
          if (data.status === 'running') partial = entry
          else nodes.push(entry)
        }

        return { nodes, partial }
      }

      /**
       * Cut text to at most `max` Unicode code points, marking a cut with an ellipsis.
       * @param {string} text
       * @param {number} [max]
       * @returns {string}
       */
      function clipText(text, max = MAX_REPLY_CHARS) {
        const chars = Array.from(text)
        if (chars.length <= max) return text
        const keep = Math.max(0, max - 1)
        return chars.slice(0, keep).join('') + '…'
      }

      /**
       * The human side of one node, kept verbatim apart from whitespace folding.
       * @param {TranscriptNode} node
       * @returns {string}
       */
      function userText(node) {
        return collapse(textOf(node.content, 'type'))
      }

      /**
       * The shortest useful model reply: the spoken part before `---`, stripped of
       * formatting, then capped at 100 code points.
       * @param {TranscriptNode} node
       * @returns {string}
       */
      function replyText(node) {
        return clipText(collapse(stripForSpeech(speechPart(textOf(node.blocks, 'kind')))))
      }

      /**
       * Project the normalized voice Chat stream into the compact Lyrics record.
       *
       * Each human message opens a group; later assistant text in the same group
       * replaces earlier steps, so a turn with tools still contributes one final reply.
       * A live partial is appended to the last group (or replaces its settled reply) so
       * the record follows streaming output.
       * @param {readonly TranscriptNode[]} nodes
       * @param {TranscriptNode | null | undefined} partial
       * @returns {readonly TranscriptEntry[]}
       */
      function compactTranscript(nodes, partial) {
        /** @type {{ user: TranscriptEntry | null, assistant: TranscriptEntry | null }[]} */
        const groups = []
        let current = /** @type {{ user: TranscriptEntry | null, assistant: TranscriptEntry | null } | null} */ (null)
        const list = Array.isArray(nodes) ? nodes : []

        for (let index = 0; index < list.length; index += 1) {
          const node = list[index]
          if (node === null || typeof node !== 'object') continue
          if (node.kind === 'user' || node.kind === 'steering') {
            const text = userText(node)
            current = {
              user: text === '' ? null : { key: `u:${index}`, role: 'user', text },
              assistant: null,
            }
            groups.push(current)
            continue
          }
          if (node.kind === 'assistant') {
            const text = replyText(node)
            if (text === '') continue
            const entry = /** @type {TranscriptEntry} */ ({ key: `a:${index}`, role: 'assistant', text })
            if (current === null) {
              current = { user: null, assistant: entry }
              groups.push(current)
            } else {
              current.assistant = entry
            }
          }
        }

        if (partial !== null && partial !== undefined && typeof partial === 'object') {
          const text = replyText(partial)
          if (text !== '') {
            const entry = /** @type {TranscriptEntry} */ ({
              key: 'p:partial',
              role: 'assistant',
              text,
              streaming: true,
            })
            if (current === null) {
              current = { user: null, assistant: entry }
              groups.push(current)
            } else {
              current.assistant = entry
            }
          }
        }

        /** @type {TranscriptEntry[]} */
        const entries = []
        for (const group of groups) {
          if (group.user !== null) entries.push(group.user)
          if (group.assistant !== null) entries.push(group.assistant)
        }
        return entries
      }

      Object.assign(exports, { MAX_REPLY_CHARS, readVoiceChat, clipText, userText, replyText, compactTranscript })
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
          /** Whether the queue has announced that it owns the floor. */
          this.emitting = false
        }

        /** @param {'deepseek' | 'system'} engine */
        setEngine(engine) {
          if (this.engine === engine) return
          this.stop()
          this.engine = engine
        }

        get active() { return this.busy }

        /**
         * Announce one start/stop transition of the queue's turn holding the floor.
         * Called exactly once per transition, so the engine's phase follows natural
         * completion as well as explicit stops.
         * @param {boolean} active
         * @returns {void}
         */
        setActive(active) {
          if (this.emitting === active) return
          this.emitting = active
          this.onActive?.(active)
        }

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
          if (item === undefined) {
            // The last sentence finished: hand the floor back so the engine leaves
            // its speaking phase instead of staying "说话中" forever.
            this.setActive(false)
            return
          }
          if (this.engine === 'deepseek') void this.pumpDeepSeek(item)
          else void this.pumpSystem(item)
        }

        /** @param {SpeakerItem} item */
        async pumpDeepSeek(item) {
          const run = this.run
          this.busy = true
          this.setActive(true)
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
          this.setActive(true)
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
          this.setActive(false)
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
