# Lyrics

[中文](README.md) | English

A voice companion that feels like talking to a person. Turn it on once and it keeps listening: it answers as soon as you finish speaking, replies briefly and conversationally (at most 100 Chinese characters), and you can interrupt it at any time. Multi-step tasks you hand over go to background subagents while the foreground keeps talking with you.

![Lyrics advanced mode view](pic/lyricspng.png)

## Install

```bash
dsh plugin add dsh-lyrics-pa
```

Built for DSH `0.4.0-rc.1`; after installing, click the **Voice** sapphire orb below the composer.

## Usage

1. There are two entry points: click the sapphire orb labeled **Voice** below the composer; before you send your first message, the new-session screen also has a **Voice** button at the right end of the workspace picker row. Clicking it lets you start talking immediately — the first utterance becomes the session's first message, and voice mode stays on into the conversation that follows (the first use asks for microphone permission). The orb has four faces — idle, listening, thinking, and speaking — and follows the voice loop automatically.
2. Turning it on runs `/voice on` once: the current session enters voice mode, and the system prompt asks for a brief spoken answer **before the separator** (at most 100 Chinese characters; it is read aloud). When a reply needs detail, put `---` on a line of its own: **everything after `---` is shown in the conversation only and is never read aloud**. Long-running work goes to the background.
3. Just talk. A pause of about 0.7 seconds submits automatically; the reply is read aloud as it is generated (DeepSeek TTS by default), and listening resumes when it finishes. Switching to another page or tab does not interrupt playback: a hidden page pauses only the microphone, the reply that is playing finishes, and listening resumes when you come back.
4. Interrupting playback: speaking interrupts it — it stops to listen, and if you only say "mm"/"okay" or it does not catch the words, it resumes and finishes what it was saying. A message you send also stops playback the moment its content actually reaches the conversation — either right away, or when a queued message finally gets its turn: the queue is dropped rather than paused, and whatever the interrupted reply generates afterwards is not read out. While it is only accepted and still waiting behind the current reply (its pending receipt), nothing is interrupted and the reply being read finishes.
5. Click the dot again to turn voice mode off: the mode ends and the voice guidance the plugin inserted into the system prompt is removed with it (rather than left as an empty section), so the model stops receiving it.

> Toggling leaves a `voice` command line in the conversation. This is DSH's supported channel for a client changing session state (the same kind as `/plan`). Runtime fault notices (playback falling back to the system voice, a denied microphone, recognition failures) use the same channel: they appear directly in the conversation as `voice` lines instead of crowding under the voice icon below the composer. The command channel only logs events and never enters the model context, so the model does not see these notices or spend extra tokens on them.

## Advanced mode / Lyrics view

Advanced mode is on by default, so each session gets a **Lyrics** tab. In that view:

- The Lyrics orb stays in the center of the main area; click it to start, resume, or close voice mode.
- Entering the view does not start voice mode by default; turn on **Start voice when opening the view** in Settings to have it ask for the microphone and start voice mode automatically (off by default). The browser permission prompt appears on first use; failures show one line under the orb.
- The standard composer is kept; the voice orb below it fades out and collapses.
- The conversation record occupies a quarter of the main area and keeps only your input and the shortest model reply (at most 100 characters). Reasoning, tool calls, commands, and context rows are hidden.
- Turn **Advanced mode** off in **Settings → Lyrics** to remove the tab. If the view is open it falls back to Chat and the dock below the composer takes voice mode back.

## Engines

| Capability | Options | Notes |
|---|---|---|
| Speech recognition | DeepSeek online / SenseVoice local / Auto | When the current session runs on the official DeepSeek API, DeepSeek ASR is selected automatically; no model download is needed |
| Speech synthesis | DeepSeek online (Stella / Tide) / System voice / Auto | DeepSeek sounds more natural; the system voice works offline |

- The online engines reuse `DEEPSEEK_API_KEY` (credential store or environment variable). If an account sign-in token is not accepted by the speech API, Settings tells you to use an API key instead.
- Local recognition requires the built-in Voice Input plugin and a model download of about 240 MB; this plugin does not require it.

## Settings

All options live in **Sidebar → Settings → Lyrics** (the section with the waveform icon). The voice entries below the composer and on the new-session screen only toggle and report status; they do not open a settings panel. The page contains:

- Speech recognition / speech synthesis engines, the DeepSeek voice (Stella / Tide), the system voice and speaking rate (system voice only)
- **Orb preview**: pick idle, listening, thinking, or speaking by hand; the live orb follows the voice loop on its own
- **Advanced mode (on by default)**: shows the Lyrics conversation view; the orb is centered and the record is a quarter-height transcript with your input and at most 100 characters of each model reply
- **Start voice when opening the view (off by default)**: when on, entering the Lyrics view asks for the microphone and starts voice mode; when off, the view only shows the orb until you click it
- Local recognition language (SenseVoice only), reading style (speak while generating / read only the final reply)
- Whether interruptions are allowed and how sensitive they are, and whether listening resumes after a reply
- **Voice prompt**: the instructions voice mode inserts into the system prompt are editable; **Save prompt** applies them from the next turn, and **Restore default** returns to the built-in version
- **Self-test TTS → ASR**, refresh engine status, last-turn latency (ASR / first token / first audio)
- Availability of the online engines and the billing/privacy notes

Changes take effect immediately and are stored on this machine (`localStorage`); while a reply is playing, the next sentence follows the new settings. The prompt is also stored in the browser on this machine and is pushed to the host on page load, on connection reset, and before voice mode starts (the host keeps it in memory only and never writes it to disk).

## Self-test and latency

**Self-test TTS → ASR** in Settings makes one paid round trip — synthesize a sentence, then recognize it — to verify the key, the network, and both host routes (no microphone needed). **Last-turn latency** shows the ASR, first-token, and first-audio timings of the most recent voice turn.

## Privacy and billing

- With an online engine, audio and text are sent to `api.deepseek.com`; local engines never leave this machine.
- DeepSeek speech is billed by usage (see the official documentation for pricing). The self-test costs a very small amount.
- The API key is resolved only inside the host process; the browser never sees it.

## Limitations

- Requires a Chromium-based browser (microphone, `speechSynthesis`, `AudioContext`).
- DeepSeek ASR does not support streaming; the latency floor is pause + transcription + first token.
- Interruption depends on system/browser echo cancellation. The system voice (`speechSynthesis`) bypasses that canceller, so its own playback comes back through the microphone at full level and cannot be told apart from you: barge-in is not evaluated while the system voice is configured — the reply finishes first, and the "Allow interruptions" row in Settings is shown as locked. Switch back to a DeepSeek voice to regain interruption. The end that `speechSynthesis` reports is not the moment the speaker goes quiet — queued audio can keep playing for another second or two — so capture does not reopen right away: it waits until the microphone falls back to the noise floor for several frames (1.5 s at most), then arms. A transcript within the next 2.5 s that matches the ending of the line just read (a couple of extra leading characters allowed) is treated as that tail, dropped with a hint, and never submitted as your message.
- Whether background work really runs in parallel depends on whether `subagent` / `subagent_fork` are visible in the current preset (this machine defaults to `maxDepth=1` and at most 8 concurrent subagents).
- Voice mode is a soft prompt constraint, not a strict character limit. Reading aloud uses only the part before a standalone `---` line; details after the separator never reach TTS. The `/voice` command lines (including fault notices) stay in the conversation but never enter the model context.
- The voice icon shows only one status line: transient hints such as "Noted" or "Didn't catch that" fade in over the "Voice / Lyrics" label and restore it after a few seconds, so they never take a line of their own. Only when the command channel is unavailable (for example after a disconnect) do fault notices fall back to the space under the icon.
- Advanced mode is on by default. The Lyrics view does not start the microphone unless **Start voice when opening the view** is on (off by default); the record shows only user text and model replies trimmed to 100 characters, with no reasoning, tool calls, or command rows.
- The orb honors `prefers-reduced-motion`: with reduced motion enabled, it holds a still frame of the current face instead of breathing and flowing.
- A hidden page pauses only the microphone: playback continues after you switch away, but interruptions are unavailable during that time, and listening resumes automatically when you return.
- Opening voice mode in several tabs at once makes them cancel each other's mode; use it in one tab only.

## Development

Sources and artifacts are kept apart on both sides: the host source is `host/index.ts`, and the client sources live in `client/` (split by responsibility into fifteen modules: dict / format / settings / audio / speaker / engine / store / registry / orb / orbview / transcript / view / ui / actions / index). The root `index.js` and `client.js` are both **generated** — do not edit them by hand:

```bash
npm run build:host              # host/index.ts → index.js (tsc + stamp)
node scripts/build-client.mjs   # client/*.js → client.js
npm run build                   # both of the above
node --check index.js
node --check client.js
node --test                     # rebuilds client.js first
npm run typecheck               # two tsc programs: client checkJs + host --noEmit
```

The host half is real TypeScript (`strict`); `index.js` is emitted by `tsc -p tsconfig.host.json` and stamped with a generated header. The client half is still JS + JSDoc (`allowJs` + `checkJs`, also `strict`). Run `npm install` once (`typescript` and `@types/node` are devDependencies only; runtime needs neither). `node --test` runs the type check first (`tests/typecheck.test.mjs` checks both tsconfig programs through the TypeScript compiler API), so a type error fails the suite; when dependencies are not installed, that test skips itself. The `/api/lyrics` response shapes live in `types/api.d.ts` and are shared by both halves; client-private shapes live in `client/types.d.ts`, and `react` is declared by the minimal `client/react.d.ts` rather than `@types/react`.

Both build scripts use only Node built-ins (`node:vm` for syntax validation) and have no npm dependencies. The client build accepts only relative imports, the `react` module-table entry, and `export function / class / const`. The generated `index.js` has a single import, `import type` (already erased), and at runtime uses only the Node globals `fetch` / `FormData` / `Blob`. It targets DSH `0.4.0-rc.1` (Chat's `snapshot.order` / `nodes.get(key)`, `connection.fetch`, `systemPrompt.section`, `remote:commands`, and other experimental/internal interfaces may change between releases).

CI (`.github/workflows/ci.yml`) runs the same build and test commands on every push to `main` and every pull request, and fails when `index.js` or `client.js` is out of date with its sources.

## License

[MIT](LICENSE) © 2026 In-clude
