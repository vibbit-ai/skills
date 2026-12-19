# Standalone Skill installation and updates

## English

Use this standalone Skill with an agent that supports Skills and Node.js 18 or later. For an interactive MCP connection, see the [separate plugin](README.md#install-skill--interactive-mcp).

Install on the computer where the agent runs, then select your agent.

```bash
npx skills add vibbit-ai/skills
```

To update an existing installation, run `npx --yes skills@latest update vibbit-skills` and check the target before confirming.

Version 2.22.0 uses browser sign-in. In the directory containing `SKILL.md`, run `node scripts/vibbit.js auth status` to check the session. Use `node scripts/vibbit.js auth login --region global` for the international site or replace `global` with `cn` for China. Follow the [account guide](references/runtime/authentication.md) to switch sites. An old API key cannot sign you in.

Additional listings on [SkillHub](https://skillhub.cn/skills/vibbit-skills) and [ClawHub](https://clawhub.ai/zgissing/skills/vibbit-skills) have their own release schedules.

## 中文

独立 Skill 需要支持 Skill 的助手以及 Node.js 18 或更高版本。需要交互 MCP 时可使用[组合插件](README.zh-CN.md#安装-skill--交互-mcp)。

在运行助手的电脑上安装，按提示选择目标助手。

```bash
npx skills add vibbit-ai/skills
```

更新已有安装时运行 `npx --yes skills@latest update vibbit-skills`，确认目标后再继续。

2.22.0 采用浏览器授权。在包含 `SKILL.md` 的目录中运行 `node scripts/vibbit.js auth status` 查看当前状态。国内站使用 `node scripts/vibbit.js auth login --region cn`，国际站把 `cn` 换成 `global`。旧版 API Key 无法代替登录。详见[账号授权与站点切换](references/runtime/authentication.md)。

[SkillHub](https://skillhub.cn/skills/vibbit-skills) 和 [ClawHub](https://clawhub.ai/zgissing/skills/vibbit-skills) 上的版本由各平台单独更新。
