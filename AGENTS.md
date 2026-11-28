# dsh-lyrics 项目说明（Agent 指南）

本文件是项目级工作区说明，DSH 会把 `AGENTS.md` 从项目根到当前工作目录逐层加载（也识别 `CLAUDE.md`）。它只做指引，不覆盖系统、开发者或用户的直接指令。

## 这是什么

`dsh-lyrics` 是 DSH Web 的语音伙伴插件：一次开启后持续聆听、可插话打断、回答简短口语化，并把多步任务交给后台子代理。它复用 DeepSeek 官方 ASR/TTS，也可切本机 SenseVoice 与系统语音。

DSH 安装版本：`0.2.2-rc.5`（`connection.fetch`、`settings.section`、`remote.commands` 等接口随版本可能变化）。

## 目录

| 路径 | 职责 |
|---|---|
| `index.js` | 宿主半：`/voice` 命令、`voice:policy` 提示词 section、DeepSeek 凭据/路由探测、`/api/lyrics/{status,asr,tts,selftest}` 路由 |
| `client.js` | 浏览器半：Presence UI、采集/VAD/打断、朗读门、双 ASR/TTS、设置页 |
| `package.json`、`cordis.patch.yml` | 打包与 Loader 行 |
| `locale/{zh,en}.json`、`icon.svg` | 插件管理器展示 |
| `tests/` | `node:test` 单元测试（宿主 + 客户端纯逻辑） |
| `PLAN.md` | 已批准的实施计划；**计划变更先改这里**，再改代码 |
| `README.md` | 用户文档，插件详情页回退读取 |

## 硬约束

1. **宿主 `index.js` 不引入任何 npm 依赖**：只用 Node 全局 `fetch` / `FormData` / `Blob` / `AbortSignal`。这是为了让 `link:` 安装的插件不依赖安装目录的 `node_modules` 解析。
2. **客户端 `client.js` 是单文件**，只通过模块表 `require('react')`；不要 import 任何 DSH Client 包（`verification.md` 明确要求）。不使用 JSX。
3. **不手工改 profile**（`package.json` / `cordis.patch.yml`）；安装/更新用 `plugin_manager` 的 `install_bundle`（target 为项目绝对目录）。
4. **设置只放在系统设置页**：`settings.section` 的 `id: lyrics`、`label: 'Lyrics'`；输入框旁的 Presence 只做开关/状态/停止/继续朗读，不要重新加设置面板。
5. **不要另造 TTS/ASR 服务层**：DeepSeek 走宿主 `connection.fetch` 路由，本地识别走 `ctx.remote.speech`，系统语音走 `speechSynthesis`。
6. **不把密钥带到浏览器**：`DEEPSEEK_API_KEY` 只在宿主解析；日志、错误、提交信息里都不要出现 token。
7. **样式只用主题 token**（`--dsw-alias-*`），无 emoji，动效遵守 `prefers-reduced-motion`；固定浮层需 portal 到 `document.body`，但本项目不新增浮层。
8. 语音文案保持 1–3 句、口语化；不要在朗读文本里放代码块、表格、长列表。

## 常用命令

```bash
node --check index.js
node --check client.js
node --test
```

- 安装/重装插件：`plugin_manager` → `install_bundle`（target 传本仓库根目录的绝对路径），确认返回 `application: applied`。
- 客户端 `client.js` 改动后：硬刷新页面（Ctrl+F5）；若页面仍是旧 UI，重启 DSH 以重建 client bundle。
- 验证宿主行与客户端插槽：`cordis_inspect_query`（host `Config.listConfigs`、client `Slots.listSubTree`，根 `conversation.composer.dock` / `settings.section`）。

## 改动流程

1. 先读 `PLAN.md` 和相关源文件，再做最小改动；大范围重写前先说明。
2. 宿主与客户端分开改，改完立即跑 `node --test`。
3. 涉及语音链路时，明确区分「已在代码/单测层验证」与「需要用户在页面上实测」；不要声称听过真实音频。
4. 设置页的「自检 TTS → ASR」会真实计费，只由用户手动触发，不要自动跑。
5. 改完提交 git（仓库已在 `main` 分支初始化）。

## 已知限制

- 真实音频链路（麦克风、回声消除下的打断）只能在用户浏览器里验证。
- DeepSeek ASR 不支持流式；TTS 不支持语速。
- `/voice on|off` 会在对话里留下命令行（DSH 支持的会话状态通道）。
- 后台任务没有独立徽标，进度在对话的子代理卡片里。
- 多标签页会互相清理语音模式。
- 英文界面下宿主 `/voice` 命令文案仍是中文。
- 账号登录令牌可能不被官方语音 API 接受，此时需要 `DEEPSEEK_API_KEY`。

## 隐私与计费

在线引擎会把音频/文本发往 `api.deepseek.com` 并按量计费（价格以官方文档为准）；本地引擎不出本机。设置页与 README 必须保留这条说明。
