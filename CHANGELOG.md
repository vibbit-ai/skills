# Changelog / 更新记录

## 2.26.1 — 2026-12-25

### 爆款复刻、情感配音和字幕处理

- 标准 Skill 与插件同步更新触发描述。逐镜拆解参考视频、复刻同款、制作数字人口播和多语言译配时，按用户指定的交付物选择流程。
- 区分用样音读定稿、为旁白指定语气、保留原音色翻译和创建数字人。智能抹除字幕用于嵌入画面的文字，关闭播放器字幕无需提交处理任务。
- 补充常用模型和视频平台别名，修正插件内 Nano Banana 的参数说明。授权方式保持不变。

### Video remakes, expressive narration and subtitles

- Updated the standalone Skill and plugin descriptions for shot analysis, video remakes, digital avatars and multilingual dubbing.
- Clarified when to use a voice reference, request expressive narration, preserve a speaker's voice in translation or create a reusable avatar. Embedded captions and player subtitles now have distinct instructions.
- Expanded model and platform aliases and corrected the Nano Banana size instructions in the plugin. Sign-in methods are unchanged.

## 2.26.0 — 2026-12-25

### 数字人、参考音色与视频翻译

- 用自拍视频克隆数字人时，可以同时克隆原声，也可以为新形象选用已保存的音色或另一位数字人的声音。只需要一段旁白时，可用素材库里的 MP3 作为参考朗读新稿，生成单次配音。
- 视频翻译优先使用素材库视频。库内缺少实测时长时，可在素材 ID 旁补充备用时长，用于积分预估。粤语配音使用 Pro，多语种任务按语言核对交付结果。
- 独立 Skill 的翻译询价结果新增 `estimate_scope`。先审稿时只估准备阶段，自动成片时包含生成费用。
- 标准插件在国内站使用 MCP OAuth，国际站使用 API Key。独立 Skill 沿用国内站 CLI 浏览器授权。

### Avatars, reference voices and video translation

- Clone an avatar with its original voice or reuse a saved voice or another avatar’s voice. Use a library MP3 for one-time narration without creating a saved voice.
- Translation requests accept a fallback duration alongside a material ID when the library has no measured duration. Use Pro for batches that include Cantonese dubbing.
- The standalone Skill reports the scope of a quote in `estimate_scope`. Review mode covers preparation only. Automatic mode includes video generation.
- The standard plugin keeps MCP OAuth for China and API keys for international accounts. The standalone Skill keeps CLI browser sign-in for China.

## 2.25.0 — 2026-12-24

### 标准插件与独立 Skill 同步更新

- 用自拍视频克隆数字人分身和音色，区分单次情感配音、已有音色和数字人口播。可以逐镜拆解参考视频，按新商品改编，或为成片制作多语种配音和字幕。
- 新增 Seedance 2.6，更新 2.5 标准版的 4K 校验，单独校验 Flash。补充六款视频模型、四款图片模型及常见别名，识别微信视频号分享链接。
- 保留工作空间爆款公式查询，移除两个行业目录查询。素材与模板按小页读取，区分语义检索与文件名查询。遇到服务异常和任务失败时保留原回执，避免重复提交。
- 国内站插件使用 MCP OAuth，国际站插件使用国际站 API Key。根目录独立 Skill 现仅支持国内站 CLI 浏览器登录。此前使用国际站 CLI 的用户请改用标准插件，原凭据不会自动转移。

### Standard plugin and standalone Skill

- Break down a reference ad and adapt it to another product, create a digital avatar with its voice, or dub and caption a video in multiple languages.
- Added Seedance 2.6 and updated 4K validation for standard 2.5. Flash has separate limits. Expanded image and video model aliases and WeChat Channels share-link recognition.
- Kept workspace formulas and removed industry catalog lookups. Smaller asset and template examples, clearer search coverage and failure handling help avoid duplicate jobs.
- The plugin uses MCP OAuth in China and an API key internationally. The standalone Skill now supports CLI sign-in for China only. International CLI users should switch to the standard plugin. Credentials are not transferred.

## 2.24.0 — 2026-12-20 · Standard plugin / 标准插件

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.24.0) · zGissing

- **China (`app.vibbit.cn`)** uses the existing Vibbit MCP connection. Authorize the China workspace in your client. The host handles OAuth and renewal at `https://mcp.vibbit.cn/mcp`. China operations ignore saved API keys. Available tools and interactive cards depend on host support.
- **International (`app.vibbit.ai`)** uses an international API Key. Reuse a previously saved international key or verify one in the local form. You can also set `VIBBIT_GLOBAL_API_KEY` in your host's credential settings. International requests go to `https://openapi.vibbit.ai/openapi/v1` and do not require China OAuth.
- If using `VIBBIT_API_KEY` or `VIBBIT_OPENAPI_KEY`, confirm the key belongs to the international account and set `VIBBIT_REGION=global` or the official international `VIBBIT_BASE_URL` in the host. Unscoped legacy variables are ignored. Keep keys out of chat.
- Tell the assistant which account to use. Credits, private assets and tasks stay with their original site. Authentication failures never trigger retries on the other site. Check the original receipt before repeating any uncertain submission.

- **国内站（`app.vibbit.cn`）** 沿用现有 MCP 连接。在客户端授权国内站工作空间，由客户端管理 `https://mcp.vibbit.cn/mcp` 的 OAuth 登录和续期。国内站不读取旧 API Key。可用工具和交互卡片取决于客户端支持。
- **国际站（`app.vibbit.ai`）** 使用国际站 API Key。可以复用已保存的国际站密钥、在本机页面验证新密钥，或在宿主凭据设置中配置 `VIBBIT_GLOBAL_API_KEY`。国际站业务直接访问 `https://openapi.vibbit.ai/openapi/v1`，无需授权国内站 MCP。
- 使用旧变量 `VIBBIT_API_KEY` 或 `VIBBIT_OPENAPI_KEY` 时，请先确认密钥属于国际站，并在宿主中指定 `VIBBIT_REGION=global` 或国际站官方 `VIBBIT_BASE_URL`。未指定站点的旧变量会被忽略。不要在对话中粘贴密钥。
- 首次使用可告诉助手使用哪个站点。积分、私有素材和任务归属原站。授权失败不会换站重试，提交结果不明时先查原站回执。

The standalone Skill remains on 2.22.0 with CLI sign-in. 独立 Skill 保持 2.22.0 和 CLI 授权。

## 2.23.0 — 2026-12-20 · Standard plugin / 标准插件

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.23.0) · zGissing

- All Vibbit account and production requests use MCP OAuth. In your client, connect the existing Vibbit server, sign in and choose the China workspace. The plugin leaves old API keys on disk and ignores them.
- The service uses `https://mcp.vibbit.cn/mcp`. Online work requires a host with remote MCP OAuth and a supported callback. Installation alone does not verify sign-in. International accounts, credits and assets do not transfer. Check workspace access before switching from [2.22.0](https://github.com/vibbit-ai/skills/releases/tag/v2.22.0).
- Poll the original task for updates. The current workflow cannot configure Webhooks. Separate translation quotes, translated SRT downloads without a result link and numeric canvas lookups depend on tools the connector exposes.
- Planning, local subtitle editing and timestamped speaker exports work offline. Use the original receipt after reconnecting. Never resubmit an uncertain write just to check its status.

- 所有 Vibbit 账号查询和制作请求统一使用 MCP OAuth。在客户端连接原有的 Vibbit 服务，登录并选择国内站工作空间。插件不再读取旧密钥，也不会删除本机配置。
- 服务地址为 `https://mcp.vibbit.cn/mcp`。在线业务需要客户端支持远程 MCP OAuth，且授权服务接受其回调地址。安装成功后仍需授权。国际站账号、积分和素材不会迁移，正在使用国际站的用户请在从 [2.22.0](https://github.com/vibbit-ai/skills/releases/tag/v2.22.0) 升级前确认工作空间。
- 进度按原任务号查询。当前流程无法配置 Webhook，单独翻译询价、无结果链接时下载翻译后的 SRT、按数字节点查询画布视频取决于连接器实际开放的工具。
- 方案、本地字幕处理和带时间码的分人稿导出可离线完成。重新连接后先查原回执，避免重复提交和扣费。

## 2.22.0 — 2026-12-20

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.22.0) · zGissing

- Estimate translation costs, review a translation before dubbing, and apply a subtitle layout based on the video's display dimensions.
- Translate SRT files, identify speakers, register library assets, and resume a canvas video from its node ID.
- The standalone Skill adds browser sign-in through the CLI, timestamped interview transcripts, bilingual caption tools and alternative ad openings. The standard plugin keeps its existing API key setup and interactive pickers.
- Fixed an installation error on Node.js 26 when saving a persistent copy of the plugin.

- 视频翻译支持先询价、先审稿再配音，并按画面宽高选择字幕包装。
- 支持翻译 SRT、识别说话人、登记素材，以及用节点 ID 查询画布视频。
- 独立 Skill 改用 CLI 浏览器授权，新增带时间码的访谈稿、双语字幕工具和多版广告片头。标准插件沿用 API Key 连接和数字人、素材、商品选择器。
- 修复 Node.js 26 下安装器保存插件副本时报目录已存在的问题。

## 2.20.1 — 2026-11-24

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.20.1) · zGissing

- **Ecommerce ad production** guides users from a product and creative references through a brief, concept selection, images, music, voiceover, and video.
- **Voice and audio** use a selected voice ID for text-to-speech and a checked audio preview for reference-based generation.
- **Video translation** prefers a verified library material ID, supports subtitle-only processing, and lets users revise the translation or resume the original task.
- **WorkBuddy and Doubao OAuth connectors** use the production MCP. Card availability depends on the host and the tools exposed by the service.

- **电商投放素材**从商品和创意参考出发，串联制作配置、创意选择、生图、音乐、口播和视频。
- **音色与音频**支持用音色 ID 生成配音，也支持校验音色试听片段后作为音频生成参考。
- **视频翻译**优先使用素材库 ID，支持仅翻译字幕、校对译文和沿原任务续作。
- **WorkBuddy 与豆包 OAuth 连接器**使用生产 MCP。卡片展示取决于宿主支持和服务提供的工具。

## 2.19.2 — 2026-11-11

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.19.2) · Published by / 发布账号：`zGissing`

- **Audio separation / 声伴分离：** native AUDIO_SEPARATION_TASK support with exact material IDs, source-type and 30-minute duration checks, supported model selection, dual/multitrack results, model-aware labels and GET-only journal recovery. Preserve signed links by querying the original task instead of resubmitting.
- **Audio-track component / 音轨组件：** listen, download and select multiple stems; validate task, account and snapshot membership before continuing an authorized workflow. Separated audio can feed transcription, replacement dubbing, avatars, independent audio tracks, cloud composition and Jianying draft saving.
- **Webhook：** API-Key-level callback configuration, raw-byte HMAC verification, signed-body timestamp checks, private receipt persistence before acknowledgement, and an optional loopback receiver. Polling remains the fallback; translation review still uses its existing query/confirmation workflow.
- Standard, WorkBuddy and Doubao bundles are synchronized. The short GitHub install command, complete-plugin self-check updates and standalone root Skill entry remain available.
- Validation: 459 Skill runtime tests passed, one Windows-only DPAPI test skipped; 34 release checks, 93 plugin tests, seven installer checks and 74 MCP tests passed. The website version change passed 11 guide tests. No real media job or backend deployment was performed. The new card requires a separate MCP service deployment; actual host UI acceptance is separate.

## 2.19.1 — 2026-11-09

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.19.1)

- Start local account setup on Windows from Codex. After verification, the setup helper encrypts the key for the current user with Windows DPAPI.
- Use the API Keys URL in the installation message to select the account site for a new configuration.
- Use the bundled updater for an installed plugin. Continue account setup with the usable local copy if an update cannot download.

- Windows 桌面版可由 Codex 发起本机账号配置页，验证后用 Windows DPAPI 加密保存 Key。
- 首次配置沿用安装消息里的 API Keys 地址，分别连接国内站或国际站。
- 已安装的组合插件优先使用内置更新器，下载失败时可继续使用现有版本配置账号。

## 2.19.0 — 2026-11-06

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.19.0)

- Browse material collections by hierarchy and exact group ID. Select linked materials from product details and reuse their original files.
- Link or unlink existing product materials, reuse cloud viral structures, and generate narration with a selected voice.
- Apply dynamic subtitles in video translation with a verified template ID. Compile mixcut plans into cloud composition requests with trim, gain and caption timings.
- Continue from project-local task records, or hand off a completed composition to a compatible Jianying desktop client for draft saving.

- 素材选择器支持按素材组层级筛选。商品卡片可选择已关联素材并读取原文件，Skill 支持查询、绑定和解绑。
- 支持复用云端爆款结构、使用指定音色配音，以及将混剪计划编译为保留剪切点、音量和字幕时间的合成请求。
- 视频翻译支持使用已核实的网感字幕模板 ID。
- 支持从本地项目任务记录续作，并将已完成的合成交给兼容的剪映客户端保存草稿。

The package includes the adapters for the updated cards. Those interactions become available when the corresponding MCP tools are deployed.

## 2.18.9 — 2026-10-30

### Same-version assessment correction / 同版本评测修复

- Product/share-link routing guidance and Amazon misuse guard; measured Seedance reference-image checks and thumbnail preparation guidance.
- Translation source-duration recovery instructions without replaying writes or discarding successful outputs; permanent-URL backend compatibility remains pending.
- Visible 120-second material-search timeout and a verified Reddit limit=5 default with local rejection of unconfirmed values.
- 标准组合包、WorkBuddy 连接器与豆包插件统一为 2.18.9；附件与校验值同步替换，根目录独立 Skill 也同步修复并保留原安装方式。
- Stable self-updates now compare content revisions as well as versions. Existing earlier 2.18.9 installations need one run of `npx -y vibbit-ai/skills install` to obtain the new checker.
- Validation: 444 Skill runtime tests, 34 Skill release checks, 91 plugin tests (including same-version revision checks), and platform packaging checks. No real media generation or backend deployment.


[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.18.9) · Published by / 发布账号：`zGissing`

- **素材选择：** 新增图片、视频、音频浏览与选择适配，支持真实筛选、分页、私有快照和选中后刷新原文件。
- **素材详情：** 视频使用“素材信息 / 镜头拆分”两个 Tab；内容分析和转录属于每个镜头。镜头分页保留当前选择，独立片段可播放，有真实源时间时可在原片预览。
- **商品选择：** 新增商品浏览、详情与显式参考图选择；按真实零基页查询，保留商品 ID、图片归属与异步查询恢复。
- **Account and identity checks:** picker events resolve against private account-bound snapshots, preserve exact IDs and re-read original records. Previewing does not authorize generation or trigger analysis.
- Four-client installation, complete-plugin self-updates and the standalone root Skill entry remain available. The original picker-adapter publication preserved the 31 business scripts; the assessment correction above updates the shared client and guidance.
- **MCP rollout:** at the original picker-adapter publication, production exposed the avatar picker. Material/product UI requires a separate service deployment; the installed Skill retains the complete text/file fallback until those tools are exposed. This release does not deploy the remote service.

## 2.18.8 — 2026-10-29

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.18.8) · Published by / 发布账号：`zGissing`

- **Complete plugin self-check:** before the first actual operation in each conversation, check the stable manifest once; download and checksum-verify a newer complete package and update only the recorded client/profile. Skill and MCP update together.
- **完整插件自动更新：** 保留单会话防重复、失败后继续本地版本、关闭自动更新、固定版本、制作中跳过与账号配置保留；自动更新不触发客户端重启，无法热加载时报告待加载。
- Stable installs carry explicit host/profile tracking. Local copies without tracking are not automatically reinstalled. Fixed archives remain pinned unless `--update-channel stable` is selected.
- 新增真正的远端版本检查：已安装插件的 `plugin-update.cjs check`；安装入口的 `--check-updates` 检查其携带包版本。原 `--check` 环境预检查继续保留。
- **迁移：** 2.18.7 及更早组合插件先执行一次 `npx -y vibbit-ai/skills install`，随后新会话使用自检流程。旧版独立 Skill 入口保留。
- Validation includes checksum and complete-archive tests, session de-duplication after success/failure, pinned/disabled/offline behavior, timeout process-tree cleanup, concurrent updates, native Claude Code 2.18.7 → 2.18.8 update with a fixture feed, WorkBuddy fresh/repeat/status and isolated runtime reload, and OpenClaw package upgrade. No media generation or card re-testing.

## 2.18.7 — 2026-10-29

[GitHub Release](https://github.com/vibbit-ai/skills/releases/tag/v2.18.7) · Published by / 发布账号：`zGissing`

### Four-client launcher / 四端统一安装入口

- The short command now detects Codex, WorkBuddy, Claude Code and OpenClaw, installing the same 2.18.7 Skill and production MCP for every detected client. Other clients are reported as unsupported instead of silently receiving an older Skill.
- 短命令增加 Claude Code 用户插件与 OpenClaw 兼容插件包适配，四端统一安装 Skill + MCP；支持 `--host claude` 和 `--host openclaw`。所有目标预检查完成后才开始安装。
- Claude Code loads the enabled plugin in new sessions; existing sessions can use `/reload-plugins`. OpenClaw requests a Gateway plugin reload and reports pending activation honestly when unavailable. Existing host policies and trust prompts remain in effect.
- 修复短入口在 Node.js 24 下准备桌面插件持久副本的目录复制问题。原 2.18.7 的 223 个发行文件、Release 标签、TGZ/ZIP 附件和独立 Skill 入口保持不变。
- Validation: launcher tests plus isolated native fresh/repeat installation on Claude Code 2.1.185 and OpenClaw 2026.10.8; installed Skill and MCP bytes checked against the release. These checks do not run media jobs or repeat card-interaction acceptance testing.

### Short GitHub installation command / GitHub 短命令安装

```bash
npx -y vibbit-ai/skills install
```

- Added a GitHub executable entry that detects Codex and WorkBuddy and installs the complete Skill + MCP plugin in every detected client. No npm registry publication is required.
- 新增 GitHub 运行入口，自动识别已安装的 Codex／WorkBuddy；单端安装单端，双端一起安装 Skill 和 MCP，并尝试刷新或正常重启。支持 `--host` 指定客户端、`--check` 只读检查、`--no-restart` 禁用重启兜底。
- This entry reuses the unchanged 2.18.7 release source. The original tag, assets, standalone Skill and `npx skills add vibbit-ai/skills` compatibility remain available.
- 根目录新增命令入口；原 2.18.7 发行包、标签、业务脚本和独立 Skill 入口不变。需要 Node.js 20+、Git 和对应客户端；WorkBuddy 首次信任按客户端提示确认。

### Source synchronization / 源码补齐

- Added the complete 223-file release source under [`plugins/vibbit/`](plugins/vibbit/), plus a public hash manifest and read-only verification command. Files and executable flags match the published 2.18.7 TGZ.
- 补齐安装器、Codex / WorkBuddy 插件清单、生产 MCP 配置和适配后的完整 Skill；根目录独立 Skill 与 `npx skills add vibbit-ai/skills` 入口继续保留。
- The original release tag and assets remain unchanged. The release notes identify the matching follow-up source commit.

### 中文

本次发布为 **Codex / WorkBuddy 的 Skill + MCP 组合插件与安装器 2.18.7**。组合包沿用独立 Skill 2.18.6 的 31 个业务脚本；仓库根目录的独立 Skill 仍为 2.18.6。

- **一键安装：** 通过 GitHub Release 的 TGZ 直接运行安装器，同时安装 Skill 并注册生产 MCP，无需手动下载或登录 npm。
- **双客户端支持：** 支持 Codex、WorkBuddy，或在两个客户端均已安装时使用 `--host all`。
- **自动刷新：** 安装后尝试热重载；使用 `--restart` 时，无法热重载则正常退出并重新打开客户端，拒绝退出时不强制结束进程。
- **持久安装来源：** 安装器保存经校验的持久副本，清理 npx 缓存不会删除该来源。
- **生产数字人选择器：** MCP 使用 `https://mcp.vibbit.cn/mcp`，保留标准 Skill 的国内／国际站业务账号选择。
- **发行文件：** 提供完整 TGZ、标准 ZIP 和各自的 SHA-256 校验文件。

安装需要 Node.js 20+ 和对应桌面客户端；执行前先结束活动任务。WorkBuddy 首次 MCP 信任仍需用户确认。安装命令见 [中文说明](README.zh-CN.md#安装-skill--交互-mcp)。

验证：29 项自动化测试通过，WorkBuddy 官方 CLI 在隔离配置中通过首次安装、重复安装和 HTTP reload 验证；发布后通过匿名下载、附件哈希校验，以及全新 npx 缓存下两个客户端的只读预检查。真实桌面重启、Windows 实机和内嵌卡片点击回传仍需客户端验收。

### English

This release provides the **2.18.7 combined Skill + MCP plugin and installer for Codex and WorkBuddy**. It retains the 31 business scripts from standalone Skill 2.18.6; the standalone Skill at this repository's root remains 2.18.6.

- Install the Skill and register the production MCP together, directly from a GitHub Release TGZ through npx.
- Select Codex, WorkBuddy, or both installed clients with `--host all`.
- Attempt hot reload after installation. With `--restart`, fall back to a normal desktop quit and reopen without force-killing clients.
- Keep a verified persistent package source independent of npx's download cache.
- Use the production avatar-picker MCP at `https://mcp.vibbit.cn/mcp`, while retaining the standard Skill's China/international business account selection.
- Distribute complete TGZ and ZIP packages with SHA-256 checksum files.

Requires Node.js 20+ and the selected desktop client. Finish active tasks before installation. WorkBuddy's initial MCP trust confirmation remains a user action. Commands are in the [English installation guide](README.md#install-skill--interactive-mcp).

Validation includes 29 automated tests, WorkBuddy native fresh/repeat installation and HTTP reload in an isolated profile, anonymous asset downloads and matching hashes, and read-only checks through fresh npx caches for both clients. Actual desktop restarts, Windows machines, and native card selection/callback still require client acceptance testing.
