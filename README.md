# Lyrics

中文 | [English](README.en.md)

像和人聊天一样自然的语音伙伴。开启一次之后，它会一直听着：你说完就接，回答简短口语、控制在 100 个中文字符以内，你可以随时打断它；交代的多步任务会交给后台子代理去办，前台继续陪你说话。

## 安装

```bash
dsh plugin add dsh-lyrics-pa
```

针对 DSH `0.2.2-rc.5` 开发；装好后在输入框下方点「语音对话」入口即可。

## 使用

1. 两个入口都能开启：输入框下方点「语音对话」的蓝宝石圆球；还没发第一句话时，新会话界面工作区选择那一行的右侧也有一个「语音对话」按钮，点它可以直接开口，第一句语音会成为这个会话的第一条消息，语音模式会一直延续到对话开始之后（首次需要允许麦克风）。圆球有闲置、倾听、思考、说话四种状态，会跟着语音流程自动切换。
2. 开启时会自动执行一次 `/voice on`：当前会话进入语音模式，系统提示词会要求把**分隔符之前**写成简短口语回答（不超过 100 个中文字符，会被朗读）；回复需要细节时，单独一行写 `---`，**`---` 之后的内容只显示在对话里、不会朗读**。长任务交给后台。
3. 直接说话即可。停顿约 0.7 秒自动提交；回答边生成边朗读（默认 DeepSeek TTS），读完自动继续听。切到别的网页或标签页时朗读不会中断：页面隐藏只暂停麦克风，正在读的回答会继续播完，回来后自动接着听。
4. 说话可以打断朗读：它先停下来听你；如果你只是「嗯/好」或没听清，它会接着把刚才的话读完。
5. 再点一次圆点关闭语音模式：语音模式结束，插件加进系统提示词的那段语音指引也会一起撤下（不是留一个空段），之后模型不会再收到它。

> 开启/关闭会在对话里留下一条 `voice` 命令行，这是 DSH 里客户端切换会话状态的受支持通道（与 `/plan` 同类）。运行中的故障提示（朗读失败转系统语音、麦克风被拒绝、识别失败等）也走这条通道：它们直接作为 `voice` 行出现在对话里，不再挤在输入框下方的语音图标下面。命令行走的是只记日志、不进模型上下文的事件，所以模型看不到这些提示，也不会因此多花 token。

## 引擎

| 能力 | 选项 | 说明 |
|---|---|---|
| 语音识别 | DeepSeek 在线 / SenseVoice 本地 / 自动 | 检测到当前会话走 DeepSeek 官方 API 时，自动选 DeepSeek ASR，无需下载模型 |
| 语音合成 | DeepSeek 在线（stella / tide）/ 系统语音 / 自动 | DeepSeek 音质更自然；系统语音离线可用 |

- 在线能力复用 `DEEPSEEK_API_KEY`（凭据存储或环境变量）；账号登录的令牌若不适用于语音 API，会在设置里提示改用 API Key。
- 本地识别需要启用内置的 Voice Input 插件并下载约 240MB 模型；本插件不强制。

## 设置

所有选项都在 **侧边栏 → 设置 → Lyrics**（带波形图标的那一栏），输入框下方与新会话页的语音入口只负责开关与状态，不再展开设置面板。这一页包含：

- 语音识别 / 语音合成引擎，DeepSeek 音色（海星 / 暗潮），系统声音与语速（仅系统语音）
- **形象预览**：闲置、倾听、思考、说话四种状态可手动点选；语音对话时自动切换
- 本地识别语言（仅 SenseVoice），朗读方式（边生成边读 / 只读最终回复）
- 允许插话打断与灵敏度，读完是否继续听
- **语音提示词**：可编辑语音模式插入系统提示词的那段指令，「保存提示词」后从下一回合生效，「恢复默认」回到内置版本
- **自检 TTS → ASR**、刷新引擎状态、末轮延迟（ASR / 首字 / 首声）
- 在线能力的可用性与计费/隐私说明

改动即时生效并保存在本机（`localStorage`）；正在朗读时会按新设置处理下一句。提示词也保存在本机浏览器，页面加载、连接重置和开启语音模式前会推给宿主（宿主只在内存里保留它，不落盘）。

## 自检与延迟

设置页的 **自检 TTS → ASR** 会走一次「合成一句 → 识别回来」的付费往返，用来验证 Key、网络与两条宿主路由（不需要麦克风）。「末轮延迟」显示最近一次语音轮的 ASR、首字、首声耗时。

## 隐私与计费

- 选在线引擎时，音频/文本会发送到 `api.deepseek.com`；本地引擎不出本机。
- DeepSeek 语音按量计费（价格以官方文档为准）。自检会产生极少量费用。
- API Key 只在宿主进程内解析，浏览器拿不到。

## 限制

- 需要 Chromium 内核浏览器（麦克风、`speechSynthesis`、`AudioContext`）。
- DeepSeek ASR 不支持流式识别；延迟下限是「停顿 + 转写 + 首字」。
- 打断依赖系统/浏览器回声消除；误触发会自动提示，可在设置页降低灵敏度或关闭。
- 后台任务是否真正并行，取决于当前预设里是否可见 `subagent` / `subagent_fork`（本机默认 `maxDepth=1`、最多 8 个并发子代理）。
- 语音模式是提示词软约束，不保证严格字数；朗读只取单独一行 `---` 之前的部分，分隔符之后的细节不会进 TTS；`/voice` 命令行（含故障提示）会保留在对话里，但不进入模型上下文。
- 语音图标旁边只显示一行状态：「已记下」「没听清」这类瞬时提示会淡出淡入地临时替换「语音对话 / Lyrics」标签，几秒后自动还原，不会额外占一行；只有命令通道不可用（例如连接断开）时，故障提示才会回退显示在图标下方。
- 圆球的动效遵守 `prefers-reduced-motion`：系统开启「减少动态效果」时，它停在当前状态的静帧，不再呼吸或流动。
- 页面隐藏时只暂停麦克风：切到其他页面后朗读会继续，但那段时间不能插话打断，回到页面后自动恢复聆听。
- 多标签页同时开启会互相清理语音模式，请只在一个标签页使用。

## 开发

两侧源码与产物分开：宿主源码是 `host/index.ts`，客户端源码在 `client/`（按职责拆成 dict / format / settings / audio / speaker / engine / store / registry / orb / orbview / ui / actions / index 十三个模块）。根目录的 `index.js` 与 `client.js` 都是**生成物**，不要手改：

```bash
npm run build:host              # host/index.ts → index.js（tsc + stamp）
node scripts/build-client.mjs   # client/*.js → client.js
npm run build                   # 两条都跑
node --check index.js
node --check client.js
node --test                     # 会先重建 client.js
npm run typecheck               # 两套 tsc：客户端 checkJs + 宿主 --noEmit
```

宿主是真正的 TypeScript（`strict`），`index.js` 由 `tsc -p tsconfig.host.json` 产出并加上生成头；客户端仍是 JS + JSDoc（`allowJs` + `checkJs`，同样 `strict`）。需要 `npm install` 一次（`typescript`、`@types/node` 只在 devDependencies，运行时不用）。`node --test` 会先跑类型检查（`tests/typecheck.test.mjs` 用 TypeScript 编译器 API 检查两套 tsconfig），类型不过测试直接失败；没装依赖时该测试会自动跳过。`/api/lyrics` 的响应形状写在 `types/api.d.ts` 里，两边共用同一份定义；客户端私有形状在 `client/types.d.ts`，`react` 由最小的 `client/react.d.ts` 声明，不引入 `@types/react`。

两个构建脚本只用 Node 内置模块（`node:vm` 做语法校验），没有 npm 依赖；客户端构建接受的语法只有相对 import、`react` 模块表入口，以及 `export function / class / const`。生成的 `index.js` 唯一一个 import 是 `import type`（已被擦除），运行时只用 Node 全局 `fetch` / `FormData` / `Blob`。适配 DSH `0.2.2-rc.5`（`connection.fetch`、`systemPrompt.section`、`remote.commands` 等实验性/内部接口可能随版本变化）。

## 许可

[MIT](LICENSE) © 2026 In-clude

