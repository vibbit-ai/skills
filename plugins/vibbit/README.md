# Vibbit 标准 Skill + MCP 组合包

版本：`2.26.1`，包含标准 Skill、生产 MCP 和 Codex、WorkBuddy、Claude Code、OpenClaw 安装器。生产 MCP 为 `https://mcp.vibbit.cn/mcp`。国内站使用客户端管理的 MCP OAuth，国际站使用 API Key。通过 GitHub 仓库 `vibbit-ai/skills` 的 Release 分发，无需 npm 账号。

## 安装

需要 Node.js 20+，并预先安装所选客户端。在任务结束后，从系统终端运行，避免当前任务因客户端重启中断。

通过 GitHub Release 直接安装，无需手动下载 ZIP 或 TGZ：

Codex：

```bash
npx -y --package=https://github.com/vibbit-ai/skills/releases/download/v2.26.1/vibbit-ai-plugin-installer-2.26.1.tgz vibbit-install --host codex --restart
```

WorkBuddy：

```bash
npx -y --package=https://github.com/vibbit-ai/skills/releases/download/v2.26.1/vibbit-ai-plugin-installer-2.26.1.tgz vibbit-install --host workbuddy --restart
```

同包还支持 `--host claude` 和 `--host openclaw`，省略 `--host` 自动识别，`--host all` 要求四端都存在。以上命令固定使用 2.26.1；加 `--update-channel stable` 才跟随之后的稳定版。不会从 npm registry 查找 `@vibbit-ai/plugin-installer`。

完整解压 ZIP 后，自动识别已安装的客户端：

```bash
node install.cjs install
```

只安装一个客户端时加 `--host codex|workbuddy|claude|openclaw`；`--host all` 要求四端均存在。macOS 也可双击 `install-codex.command` 或 `install-workbuddy.command`。

`--restart` 表示：先尝试连接正在运行的客户端完成热重载，不可用时正常退出并重新打开客户端。不会强制结束进程；客户端拒绝退出或系统权限阻止时会报告未完成。成功后直接进入新会话测试，无需手动填写 MCP 地址或点击刷新。

安装器将完整包校验后保存到 `~/.vibbit-installer/packages/`，再注册该持久目录；删除下载的 ZIP、解压目录或 npx 缓存不影响已注册来源。安装报告位于 `~/.vibbit-installer/reports/`。标准清单和兼容清单指向同一个 MCP，不会创建两个服务。

也可使用同次构建的本地 npm 包，不需要先发布到 npm：

```bash
npx --offline --yes --package ./vibbit-ai-plugin-installer-2.26.1.tgz vibbit-install install
```

插件 ID：`vibbit@vibbit-local`；Skill：`vibbit-skills`。旧测试插件 `vibbit-test` 是另一插件，本安装器不会删除它或其他独立 Skill。测试时明确使用 `vibbit` 插件内的 Skill，并以实际加载路径定位脚本。

## 国内站交互选择

完整插件包含数字人、素材与商品选择的 Skill 适配。素材可预览图片、视频、音频，视频详情沿用“素材信息 / 镜头拆分”两个 Tab，镜头内展示已有转录与内容分析；商品可查看详情并显式选择参考图。浏览、预览与选择均不会自行启动生成或素材分析。

国内站业务通过生产 MCP 完成。国际站通过国际站 API 获取可用资源，直接展示可选项。选择器绑定实际查询结果，客户端无法展示交互卡片时，使用同一连接返回的文字、文件和媒体供用户确认。安装成功后仍需在客户端完成授权。

## 不同客户端的生效方式

安装器会分别记录文件安装、热重载、正常重启、信任与卡片验证状态。自动刷新不代替 WorkBuddy 首次 MCP 信任；如果客户端提示未信任，在 MCP 管理页确认一次即可。安装器不改写信任记录，不读取业务账号 Key。

| 客户端 | 安装后的操作 |
| --- | --- |
| Codex 桌面 | 尝试现有 App Server proxy，确认它承载当前会话或使用显式指定的 socket 后，刷新插件、Skill 缓存与 MCP。无法定位真实运行时则用正常重启兜底。新起临时 App Server 不算桌面刷新。 |
| WorkBuddy 桌面 | 发现 WorkBuddy 进程的本机 HTTP 监听端口，调用公开插件 reload API；运行时认证不可用时用正常重启兜底。只使用继承的运行时凭据，不读取其他进程内存或业务账号。 |
| Claude Code | 用户范围安装并启用，新会话自动加载；已有会话可运行 `/reload-plugins`。 |
| OpenClaw | 安装兼容插件包，向本地 Gateway 请求插件刷新；未确认时报告待加载。 |
| 未运行的桌面应用 | 安装完成后自动启动；不会新开对话或发送业务请求。 |

macOS 提供正常退出与重新启动适配；Windows 普通桌面安装路径也有适配代码，尚未做 Windows 实机验证。商店安装或其他路径无法自动识别时会明确返回待处理状态，不报刷新成功。

依据：[Codex App Server](https://learn.chatgpt.com/docs/app-server)、[CodeBuddy HTTP API](https://www.codebuddy.cn/docs/cli/http-api)、[WorkBuddy MCP 信任引导](https://www.codebuddy.cn/docs/workbuddy/Changelog)。

## 自检更新

GitHub 短命令 `npx -y vibbit-ai/skills install` 安装的插件默认跟随稳定版。每会话首次实际使用前，Skill 尝试一次远端自检，有新版本时校验 SHA-256 并整体更新当前宿主的 Skill + MCP。失败后继续使用可用的本地版本，不重复重试，不覆盖站点、凭据和任务记录。自动更新只尝试热加载，不重启客户端；当前会话无法加载时明确报告。

固定 TGZ/ZIP 安装默认保持固定版本，明确加 `--update-channel stable` 可启用稳定版自检。`VIBBIT_AUTO_UPDATE=0` 关闭自动更新。原 2.18.7 及更早组合插件需要先运行一次新安装命令迁移，然后后续会话才有自检入口。

## 检查与恢复

- `node install.cjs --host all --check`：只读预检查，不安装、不启动或刷新客户端。
- `node install.cjs --check-updates`：读取远端稳定版，并与此安装器携带的版本比较；当前已安装 Skill 可运行其 `scripts/plugin-update.cjs check` 检查自身更新。
- `node install.cjs --host all --status`：只读核对当前版本安装文件/状态，不触发刷新。
- `node install.cjs --host all --reload-only --restart`：核对已安装版本后重试刷新，不重装插件。
- `--no-reload`：仅安装；`--no-restart` 禁用普通安装的桌面重启兜底。自动自检更新始终不重启。
- 退出码 `0` 表示所请求步骤完成，`1` 表示安装/校验失败，`2` 表示安装完成但刷新仍待处理。报告中的 `restarted` 只证明客户端重新启动，不证明首次信任或内嵌卡片已通过。

高级路径参数：`--codex-cli FILE`、`--workbuddy-cli FILE`、`--workbuddy-config DIR`、`--store DIR`。已有明确运行时地址时可用 `--codex-socket FILE` 或 `--workbuddy-url http://127.0.0.1:PORT`；不会把任意远程地址当作本机刷新接口。所有客户端完成安装后才安排重启，独立后台助手会写入重启回执。

## 首次使用与升级

请告诉助手你使用的账号站点。只做分镜和本地校验时无需登录。安装检查只核对文件和配置。

- **国内站**（`app.vibbit.cn`）在客户端信任并授权 `https://mcp.vibbit.cn/mcp`，选择国内账号和工作空间。原连接标识仍为 `vibbit-avatar-picker`。客户端负责 OAuth 登录和续期。国内站不读取旧密钥。需要客户端支持远程 MCP OAuth，交互卡片和具体工具以客户端实际提供为准。
- **国际站**（`app.vibbit.ai`）可复用已保存的国际站密钥。首次使用按[国际站授权说明](skills/vibbit-skills/global/references/runtime/authentication.md)在本机页面验证，或在宿主凭据设置中配置 `VIBBIT_GLOBAL_API_KEY`。仅在已明确指定国际站环境时才识别旧版通用密钥变量。国际站业务无需授权国内 MCP。
- 首次验证可说「用国际站列出第一条素材，不要上传或生成」或「用国内站列出第一条素材，不要上传或生成」。不要在对话中填写密钥或令牌。

## 适用范围

两站的账号、积分、素材和任务相互独立。切换后重新核实可用资源，任务状态不明时先查原站回执。授权失败时不会跨站重试。国内站按回执查询任务进度，不配置 Webhook。国际站按国际站 Open API 的支持范围执行。插件更新从 GitHub 取回完整发行包，独立 Skill 与市场包分别更新。

## 包结构与验证范围

根目录 `plugin.json`、`mcp.json` 为标准插件声明；`.codex-plugin/plugin.json`、`.mcp.json` 为兼容声明。`.agents/plugins/marketplace.json` 提供本地安装源，`skills/vibbit-skills/` 包含正式 Skill 与选人适配脚本。

保留已验证的 MCP 服务器字段 `type` 与 `url`，避免旧客户端因服务器 `extensions` 字段跳过服务。MCP 服务与卡片前端部署在远端，不包含在 ZIP 中。

协议连通、插件文件解析与原生 UI 交互是不同检查项。具体离线检查见维护记录；真实账号生成和桌面卡片显示、点击回传需安装后验证。

打包结构参考：[OpenAI 官方插件文档](https://developers.openai.com/plugins/build/plugins)。
