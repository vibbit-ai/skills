# Standalone Skill installation and updates

## English

Use this standalone Skill with an agent that supports Skills and Node.js 18 or later. For an interactive MCP connection, see the [separate plugin](README.md#install-skill--interactive-mcp).

Install on the computer where the agent runs, then select your agent.

```bash
npx skills add vibbit-ai/skills
```

To update an existing installation, run `npx --yes skills@latest update vibbit-skills` and check the target before confirming.

The standalone Skill 2.26.0 supports Vibbit China. In the directory containing `SKILL.md`, check the session with `node scripts/vibbit.js auth status` and sign in with `node scripts/vibbit.js auth login` as needed. See [CLI sign-in](references/runtime/authentication.md). For international accounts, use the [standard plugin](README.md) with an international API key.

Additional listings on [SkillHub](https://skillhub.cn/skills/vibbit-skills) and [ClawHub](https://clawhub.ai/zgissing/skills/vibbit-skills) have their own release schedules.

## 中文

独立 Skill 需要支持 Skill 的助手以及 Node.js 18 或更高版本。需要交互 MCP 时可使用[组合插件](README.zh-CN.md#安装-skill--交互-mcp)。

在运行助手的电脑上安装，按提示选择目标助手。

```bash
npx skills add vibbit-ai/skills
```

更新已有安装时运行 `npx --yes skills@latest update vibbit-skills`，确认目标后再继续。

独立 Skill 2.26.0 支持国内站。在包含 `SKILL.md` 的目录中用 `node scripts/vibbit.js auth status` 查看状态，需要登录时运行 `node scripts/vibbit.js auth login`。详见[浏览器授权](references/runtime/authentication.md)。国际站请使用[标准插件](README.zh-CN.md)和国际站 API Key。

[SkillHub](https://skillhub.cn/skills/vibbit-skills) 和 [ClawHub](https://clawhub.ai/zgissing/skills/vibbit-skills) 上的版本由各平台单独更新。
