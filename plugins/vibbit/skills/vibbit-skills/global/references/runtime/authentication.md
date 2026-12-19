# International API Key

Use this route only for the international account at [app.vibbit.ai](https://app.vibbit.ai). It never requires the China MCP connection. Never send a key to MCP, request it in chat, inspect its value or include it in arguments, logs, task journals or project files.

Use Node.js 18+ and the absolute path to this plugin's `skills/vibbit-skills/global` as `$VIBBIT_GLOBAL_DIR`. Keep the user's working directory for task files. Run this offline check first.

```bash
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" auth_status --region global
```

- When configured, run `auth_status --region global --check` on first use to verify with `GET /health`. This checks access only. Preserve the original task and verify resource ownership separately.
- If missing, use the host's private credential settings for `VIBBIT_GLOBAL_API_KEY` or run the command below on the user's local computer. Keep the process running while the user enters their [international API Key](https://app.vibbit.ai/api-keys) directly into the temporary browser form. If opening failed, show the returned one-time local setup URL only to this user on the same device. Never automate the key entry. For a remote runtime without accessible loopback, use the host's credential manager.
- Setup verifies before saving. On macOS or Linux the user-private file is unencrypted. On Windows setup uses DPAPI. Reuse a previously verified international `global.json`. Do not touch the saved site preference, China credentials or OAuth state.
- A dedicated environment key takes precedence. Legacy `VIBBIT_API_KEY` or `VIBBIT_OPENAPI_KEY` is accepted only when the host also sets `VIBBIT_REGION=global` or the official international `VIBBIT_BASE_URL`. Do not infer the key's site from a command flag or override environment variables to force a match. If settings conflict, stop and have the account owner check the host settings.
- Never switch to another site after an error. For 401 verify the international key. For 403 check permissions or the IP allowlist. For an uncertain write, look up the original receipt first. Never automatically replay a submission. On explicit removal, `auth_clear --region global` deletes the local international key only. This does not revoke the server key or change environment settings.

```bash
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" auth_setup --region global --open
```

Use `--lang zh-CN` for a Chinese form. Return to the [international workflow](../../guide.md) after verification. For changes of site return to the [plugin entry](../../../SKILL.md) before any other call.
