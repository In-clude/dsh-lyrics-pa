# dsh-lyrics 项目说明（Agent 指南）

本文件是项目级工作区说明，DSH 会把 `AGENTS.md` 从项目根到当前工作目录逐层加载（也识别 `CLAUDE.md`）。它只做指引，不覆盖系统、开发者或用户的直接指令。

## 这是什么

`dsh-lyrics` 是 DSH Web 的语音伙伴插件：一次开启后持续聆听、可插话打断、回答简短口语化，并把多步任务交给后台子代理。它复用 DeepSeek 官方 ASR/TTS，也可切本机 SenseVoice 与系统语音。

DSH 安装版本：`0.4.0-rc.1`（`ChatSnapshot.order` / `nodes.get(key)`、`connection.fetch`、`settings.section`、`remote:<namespace>` 等接口随版本可能变化）。

## 目录

| 路径 | 职责 |
|---|---|
| `host/index.ts` | 宿主半源码（TypeScript）：`/voice` 命令、`voice:policy` 提示词 section、DeepSeek 凭据/路由探测、`/api/lyrics/{status,asr,tts,selftest}` 路由 |
| `client/` | 浏览器半源码：`dict` `format` `settings` `audio` `speaker` `engine` `store` `registry` `orb` `orbview` `transcript` `view` `ui` `actions` `index` 十五个 ESM 模块 |
| `types/api.d.ts` | `/api/lyrics` 契约：`EngineStatus`、`AsrResult`、`SelfTestResult`、`ApiErrorBody`、`TtsRequest`，宿主与浏览器半共用这一份 |
| `tsconfig.json`、`tsconfig.host.json` | 两套门禁：客户端 `checkJs`（`client/` + `types/`）与宿主 `tsc` 构建配置（`host/*.ts`，`--noEmit` 即类型检查） |
| `scripts/build-client.mjs`、`scripts/stamp-host.mjs` | 零依赖构建：前者把 `client/*.js` 合成 `client.js`，后者把 tsc 产出的 `dist/index.js` 发布成根 `index.js` 并加生成头 |
| `index.js` | **生成物**（宿主半，由 `host/index.ts` 经 tsc 产出），不要手改 |
| `client.js` | **生成物**（`window.__ModuleLoader__` 懒工厂格式），由构建脚本产出，不要手改 |
| `package.json`、`cordis.patch.yml` | 打包与 Loader 行 |
| `locale/{zh,en}.json`、`icon.svg` | 插件管理器展示 |
| `tests/` | `node:test` 单元测试（宿主 + 各客户端纯逻辑模块 + 产物冒烟） |
| `README.md`、`README.en.md` | 用户文档（中文 / 英文），插件详情页回退读取 `README.md`；改一侧要同步另一侧 |
| `.github/workflows/ci.yml` | GitHub Actions：push `main` / PR 时构建两侧、校验产物无漂移并跑 `node --test` |

## 硬约束

1. **宿主产物 `index.js` 不引入任何运行时依赖**：它由 `host/index.ts` 编译而来，`index.ts` 里唯一的 import 是 `import type`（会被擦除）；运行时只用 Node 全局 `fetch` / `FormData` / `Blob` / `AbortSignal`。这是为了让 `link:` 安装的插件不依赖安装目录的 `node_modules` 解析。
2. **浏览器半源码在 `client/` 多文件，产物 `client.js` 必须单文件**：宿主把 `exports["./client"]` 当文本原样下发，所以只有 `scripts/build-client.mjs` 能产出它；改源码后必须重建，不要手改产物。客户端只通过模块表 `require('react')`；不要 import 任何 DSH Client 包（`verification.md` 明确要求）。不使用 JSX，构建脚本只认相对 import、`react` 入口与 `export function/class/const`。
3. **视觉形象是 Canvas 2D 自绘，不引入图片/字体/绘制库**：外观在 `client/orb.js`，React 挂载在 `client/orbview.js`；四种面孔（闲置/倾听/思考/说话）由 `orbStateOf` 从引擎 phase 映射，不要另建状态源。动画必须在 `prefers-reduced-motion` 下退化为静帧，页面隐藏时停帧；画布尺寸按 `size` 设定，不允许写死像素。
4. **不手工改 profile**（`package.json` / `cordis.patch.yml`）；安装/更新用 `plugin_manager` 的 `install_bundle`（target 为项目绝对目录）。
5. **设置只放在系统设置页**：`settings.section` 的 `id: lyrics`、`label: 'Lyrics'`；输入框旁的 Presence 只做开关/状态/停止/继续朗读，不要重新加设置面板。
6. **不要另造 TTS/ASR 服务层**：DeepSeek 走宿主 `connection.fetch` 路由，本地识别走 `ctx.remote.speech`，系统语音走 `speechSynthesis`。
7. **不把密钥带到浏览器**：`DEEPSEEK_API_KEY` 只在宿主解析；日志、错误、提交信息里都不要出现 token。
8. **样式只用主题 token**（`--dsw-alias-*`），无 emoji，动效遵守 `prefers-reduced-motion`；固定浮层需 portal 到 `document.body`，但本项目不新增浮层。orb 画布里的蓝宝石/金环配色属于形象本身，容器、文字与控件仍只用 token。
9. 语音文案保持 1–3 句、口语化；不要在朗读文本里放代码块、表格、长列表。

## 常用命令

```bash
node scripts/build-client.mjs   # client/*.js → client.js（改过客户端源码就必须跑）
npm run build:host              # host/index.ts → index.js（tsc + stamp）
npm run build                   # 两条都跑
node --check index.js
node --check client.js
node --test                     # 冒烟测试会先重建 client.js
node node_modules/typescript/bin/tsc -p tsconfig.json                    # 类型检查：客户端半
node node_modules/typescript/bin/tsc -p tsconfig.host.json --noEmit     # 类型检查：宿主半
```

- 类型检查分两套：`tsconfig.json` 对 `client/**` + `types/**` 做 `allowJs` + `checkJs` + `strict` + `noEmit`；`tsconfig.host.json` 是宿主 `host/**/*.ts` 的构建配置（`strict`、`outDir: dist`、`types: ["node"]`），加 `--noEmit` 即纯检查。`types/api.d.ts` 是两边共用的 `/api/lyrics` 契约；`client/types.d.ts` 只放客户端私有形状并 re-export 契约里用到的两个类型，`client/react.d.ts` 是最小 ambient `react` 声明（项目不装 `@types/react`）。`npm run typecheck` 一次跑两套。
- **类型检查是测试门禁**：`tests/typecheck.test.mjs` 用 TypeScript 编译器 API 跑这两套 tsconfig，`node --test` 就会执行；有类型错误测试直接失败（没装 `node_modules` 时该测试 skip 而不是失败）。
- 宿主产物为什么不直接 `outDir: "."`：tsc 会无条件排除 `outDir`，所以先出到 `dist/`，再由 `scripts/stamp-host.mjs` 发布成根 `index.js` 并补生成头（`dist/` 已 gitignore，发布后删除）。

- 安装/重装插件：`plugin_manager` → `install_bundle`（target 传本仓库根目录的绝对路径），确认返回 `application: applied`。
- 客户端源码（`client/*.js`）改动后：先重建，硬刷新页面（Ctrl+F5）；若页面仍是旧 UI，重启 DSH 以重建 client bundle。
- 宿主源码（`host/index.ts`）改动后：`npm run build:host` 生成 `index.js`；DSH 会重启该 Loader 行，必要时重启 DSH。
- 验证宿主行与客户端插槽：`cordis_inspect_query`（host `Config.listConfigs`、client `Slots.listSubTree`，根 `conversation.composer.dock` / `conversation.hero.options` / `settings.section`）。

## 发布

1. 改 `package.json` 的 `version`（`package-lock.json` 同步），提交到 `main`。
2. 打 tag 并推送：`git tag vX.Y.Z && git push origin vX.Y.Z`。`Publish` workflow 会构建、跑测试、`npm pack`，然后执行 `npm stage publish`——这一步只把包放进 npm 待审区，npm 上的公开版本不会变。
3. 本地审核（需要 npm 2FA）：`npm stage list dsh-lyrics-pa` 取 stage-id，`npm stage approve <stage-id>` 正式发布；不通过就 `npm stage reject <stage-id>`。
4. 审批后核对 `registry.npmjs.org/dsh-lyrics-pa` 的 `latest` 和 tarball；国内镜像可执行 `curl -X PUT https://registry.npmmirror.com/dsh-lyrics-pa/sync` 触发同步。
5. workflow 用 npm trusted publishing（GitHub OIDC），不需要 `NPM_TOKEN`。一次性配置（需要 npm 2FA）：`npm trust github dsh-lyrics-pa --file publish.yml --repo In-clude/dsh-lyrics-pa --allow-stage-publish -y`。只授权 `npm stage publish`，不授权直接 `npm publish`；审批仍由维护者手动完成。

## 改动流程

1. 先读相关源文件，再做最小改动；大范围重写前先说明。
2. 宿主与客户端分开改：宿主改 `host/index.ts` 后跑 `npm run build:host`（`index.js` 是产物）；客户端改 `client/*.js` 后跑 `node scripts/build-client.mjs`。然后跑两条 `tsc`（或 `npm run typecheck`），最后 `node --test`。改到 `/api/lyrics` 的响应形状时先改 `types/api.d.ts`，两边会一起被检查到。
3. 涉及语音链路时，明确区分「已在代码/单测层验证」与「需要用户在页面上实测」；不要声称听过真实音频。
4. 设置页的「自检 TTS → ASR」会真实计费，只由用户手动触发，不要自动跑。
5. 改完提交 git（仓库已在 `main` 分支初始化）。

## 已知限制

- 真实音频链路（麦克风、回声消除下的打断）只能在用户浏览器里验证。
- DeepSeek ASR 不支持流式；TTS 不支持语速。
- `/voice on|off` 与运行期故障提示（`/voice notice …`）都会在对话里留下命令行——DSH 支持的状态通道，只记日志、不进模型上下文；语音图标旁只留一行状态，「已记下 / 没听清」这类瞬时提示会淡出淡入地临时替换「语音对话 / Lyrics」标签并在几秒后还原（`engine.hint()`），命令通道不可用时故障提示才回退到图标下方。
- 后台任务没有独立徽标，进度在对话的子代理卡片里。
- 多标签页会互相清理语音模式。
- 英文界面下宿主 `/voice` 命令文案仍是中文。
- 账号登录令牌可能不被官方语音 API 接受，此时需要 `DEEPSEEK_API_KEY`。

## 隐私与计费

在线引擎会把音频/文本发往 `api.deepseek.com` 并按量计费（价格以官方文档为准）；本地引擎不出本机。设置页与 README 必须保留这条说明。
