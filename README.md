# Vibbit Skills

<img src="assets/vibbit-logo.png" alt="Vibbit" width="80" height="80" />

[中文说明](README.zh-CN.md)

Clone a digital avatar and its voice from a recording, adapt a reference ad to your product, or dub and caption a video in multiple languages.

**[Vibbit 2.26.1](https://github.com/vibbit-ai/skills/releases/tag/v2.26.1)** · 2026-12-25 · [Changelog](CHANGELOG.md)

**China uses MCP OAuth. International accounts use API Keys.** The [standalone Skill 2.26.1](LEGACY-INSTALL.md#english) uses CLI browser sign-in for Vibbit China.

## Install Skill + interactive MCP

The standard plugin includes one Skill for both sites and the China MCP connection.

```bash
npx -y vibbit-ai/skills install
```

The installer detects **Codex, WorkBuddy, Claude Code and OpenClaw**, then installs or updates the complete **2.26.1 Skill + MCP** in every detected client. It registers `https://mcp.vibbit.cn/mcp` automatically. All four clients use the same published Skill and production MCP configuration.

Requires **Node.js 20+** with npm/npx, **Git**, and at least one supported client. Also satisfy your client's own Node.js requirements; the tested OpenClaw 2026.10.8 requires Node.js 24.22.1–24.x or 26.12.1+. Finish active tasks before installation.

- **Codex / WorkBuddy:** attempts runtime refresh, then a normal quit and reopen when necessary. Confirm WorkBuddy's initial MCP trust prompt in the client if it appears.
- **Claude Code:** installs and enables the plugin at user scope. New sessions load it automatically; an already-open session can use `/reload-plugins`. Its CLI does not provide an external reload API for that session.
- **OpenClaw:** installs and enables a compatible bundle, then requests `plugins reload` from the local Gateway. If the Gateway is stopped or declines the reload, the installer reports activation as pending instead of claiming success.

The command runs directly from this public GitHub repository. No npm account, npm package publication or manual MCP configuration is required. Other agents can use this same entry to check detection, but automatic registration currently supports the four clients above; an unsupported client is reported explicitly.

To install only in one client, append `--host codex`, `--host workbuddy`, `--host claude` or `--host openclaw`. The default `auto` selects detected clients; `--host all` requires all four. `--check` performs a read-only preflight and `--status` verifies installed files and enablement. `--no-restart` disables the Codex/WorkBuddy restart fallback; `--no-reload` skips the installer's additional refresh step. For nonstandard locations, use `--codex-cli FILE`, `--workbuddy-cli FILE`, `--claude-cli FILE` or `--openclaw-cli FILE`.

The launcher uses the current release content in [`plugins/vibbit/`](plugins/vibbit/). For Claude Code and OpenClaw, it adds host manifests in a verified persistent copy; the Skill and MCP files remain identical. The [2.26.1 TGZ/ZIP assets](https://github.com/vibbit-ai/skills/releases/tag/v2.26.1) contain the four-client installer and self-updater. The short command opts into stable automatic updates; fixed assets remain pinned unless `--update-channel stable` is supplied.

## Choose your account site

- **China (`app.vibbit.cn`)** uses the existing Vibbit MCP connection. Authorize the China workspace in your client. The host handles OAuth and renewal at `https://mcp.vibbit.cn/mcp`. China operations ignore saved API keys. Available tools and interactive cards depend on host support.
- **International (`app.vibbit.ai`)** uses an international API Key. Reuse a previously saved international key or verify one in the local form. You can also set `VIBBIT_GLOBAL_API_KEY` in your host's credential settings. International requests go to `https://openapi.vibbit.ai/openapi/v1` and do not require China OAuth.
- If using `VIBBIT_API_KEY` or `VIBBIT_OPENAPI_KEY`, confirm the key belongs to the international account and set `VIBBIT_REGION=global` or the official international `VIBBIT_BASE_URL` in the host. Unscoped legacy variables are ignored. Keep keys out of chat.
- Tell the assistant which account to use. Credits, private assets and tasks stay with their original site. Authentication failures never trigger retries on the other site. Check the original receipt before repeating any uncertain submission.

For a read-only check, ask “Use my international account to list one library item without uploading or generating anything.” A successful empty result counts. [China authorization](plugins/vibbit/skills/vibbit-skills/references/runtime/connector.md) · [International setup](plugins/vibbit/skills/vibbit-skills/global/references/runtime/authentication.md)

## What you can do

- **Ad remakes** — Break down camera motion, copy and timing, reuse saved workspace formulas and adapt the shots to your product.
- **AI video and images** — Generate clips with Seedance 2.6, 2.5, 2.5 Flash, 2.0, 2.0 Fast or 2.0 Mini. Make product photos and storyboards with GPT Image 2, GPT Image 2.5 Flare, GPT Image 2.5 Sunburst or Gemini 2.5 Flash Image (Nano Banana).
- **Ecommerce marketing:** Extract information from a product link, save it to your product library, and use product details and reference images to create ecommerce hero images, marketing visuals, and advertising videos.
- **Avatar videos** — Clone a digital double with its voice, reuse a saved voice or borrow another avatar’s voice. Drive the performance with a script or an existing recording. For one-time narration, use a library MP3 as a reference.
- **Video creation:** Turn ideas, scripts, and references into plans, storyboards, generated content, and revisions.
- **Person replacement:** Use your model photos to replace facial features and hairstyles in reference videos while retaining the selected outfit, scene, and presentation.
- **Comics:** Adapt novels, stories, or scripts into comic pages with consistent characters, settings, and props, then continue chapters or revise individual pages.
- **Creative reuse:** Save scripts, talent, and scenes in private persistent storage, extract new script templates from videos, and reuse selected entries for new-product video variants.
- **Video translation** — Dub one video into several languages or keep the original audio and add translated captions. Choose Pro for Cantonese. The standalone Skill distinguishes preparation-only quotes from estimates that include generation.
- **Audio and subtitles:** Separate vocals, accompaniment and supported stems, transcribe recordings, export subtitles, check voiceovers, and locate keyword passages.
- **Semantic mixcuts:** Analyze reference edits and save reusable rules. The Agent matches library footage and arranges original sound, avatars, and narration, with cloud editing by default.
- **Material reuse:** Find library images, audio and video by name, tags or content; retrieve original files and matching clips for scripts, editing, references and continued production.
- **Video storage:** Save local or linked videos in your Vibbit material library, choose a name and an existing group, and optionally enable analysis.
- **Video links:** Use platform videos for translation, transcription and reference-based creation; additional platforms can use the optional yt-dlp downloader when the Agent environment supports it.

## Start creating

- “Here is a product link. Make an ad for US customers.”
- “Use the product details and reference images to create an ecommerce hero image.”
- “Adapt this reference video into an ad for my product, then make an English version.”
- “Turn this story into a comic, keeping the characters and settings consistent.”
- “Save this video as a reusable script template for future products.”
- “Use my saved scripts and talent to make three videos for this new product.”

## Automatic updates

Before the first actual Vibbit operation in each conversation, the installed Skill attempts one complete-plugin check. A newer stable version is downloaded and SHA-256 verified, then the Skill and MCP are updated together for the recorded client/profile. Failed checks continue with the usable local version and are not retried in that conversation. Discussion, dry runs, local-only work and in-progress production skip the check.

Automatic updates do not restart clients. They try the supported runtime reload and report pending activation when a new session or host reload is required. Account/site selection, credentials and task snapshots remain outside the package. Set `VIBBIT_AUTO_UPDATE=0` to disable this behavior.

**Already on 2.18.7 or earlier? Run the installation command once to migrate.** The old installed plugin cannot acquire this new checker without that first update. Fixed TGZ/ZIP installs stay pinned by default; opt into stable updates with `--update-channel stable`.

For a read-only check of the loaded plugin, run `node "$VIBBIT_SKILL_DIR/scripts/plugin-update.cjs" check`. `npx -y vibbit-ai/skills install --check-updates` compares the remote stable release with the package carried by that command; `--check` still performs an environment preflight.

## Manual update

Run `npx -y vibbit-ai/skills install` to update the standard plugin. For a fixed version, use the assets on [Releases](https://github.com/vibbit-ai/skills/releases). The [standalone Skill](LEGACY-INSTALL.md#english) updates separately.

## Published plugin source

The complete [2.26.1 plugin source](plugins/vibbit/) is tracked in this repository. Its 451 files match the published Release package byte for byte, including the installer, MCP manifests and adapted Skill. See [verification and packaging](plugins/README.md) and the [file checksum manifest](plugins/release-2.26.1.json).

The historical 2.18.7 tag, assets and checksum manifest remain unchanged. Its matching source is available in [commit 28dc67a](https://github.com/vibbit-ai/skills/tree/28dc67ae4463ec36002d982b3e1912803449589f/plugins/vibbit).

## Links

- [Releases](https://github.com/vibbit-ai/skills/releases)
- [Changelog](CHANGELOG.md)
- [Standalone Skill installation and updates](LEGACY-INSTALL.md#english)
- [Vibbit](https://vibbit.ai/)
- [API documentation](https://vibbit.apifox.cn/)
