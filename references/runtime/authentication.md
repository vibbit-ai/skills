# Sign in to the standalone Skill

Discussion, local work and dry runs need no login. Use the installed [API client](api-client.md). The standalone Skill uses browser authorization. Credentials from earlier versions and plugin sessions stay separate.

## Connect

```bash
node "$VIBBIT_SKILL_DIR/scripts/vibbit.js" auth status
node "$VIBBIT_SKILL_DIR/scripts/vibbit.js" auth login
```

1. Check `region` and `logged_in` with `auth status`. This is a local check. Reuse the session when signed in. Use `auth status --check` for an authenticated health check.
2. Run `auth login` only when signed out, on `authentication_required`, or when the user wants to change accounts or workspaces. Keep the process running while the user chooses their account and workspace and approves access in the browser. Continue only on success. Stop on cancellation or the five-minute timeout. The previous session stays intact.
3. If the browser does not open, use the current process's `verification_url` on the same computer. For manual opening use `auth login --no-open`. The browser must reach the CLI loopback address. Never expose the callback port publicly, request credentials in chat, or record authorization links, callback URLs, codes or tokens.
4. Follow [account continuation](account-continuation.md) to resume the original step. Refresh private resource IDs after changing account, site or workspace.

## Sites, renewal and sign-out

- Choose `--region cn` or `--region global` per command. Otherwise the CLI uses `VIBBIT_REGION`, the last successful site selection, the previous installation's site preference, the website hint, then the international default. Carry `--site https://app.vibbit.cn` or `--site https://app.vibbit.ai` from website installation instructions into both the initial status and login commands. Sign in separately at each site. Verify and switch to an existing session with `account_select --region cn` or `account_select --region global`.
- Standalone installations for the same OS user share each site's session in `.vibbit/credentials/oauth/<environment>/standard.json` under the home directory. Task directories, environment keys and custom API addresses cannot override the session. Tokens renew automatically. GET requests can retry once after a 401. Writes are never replayed automatically. Check account, workspace and permissions on a 403. Preserve the journal and follow [task recovery](task-lifecycle.md).
- Only on request, run `node "$VIBBIT_SKILL_DIR/scripts/vibbit.js" auth logout` to remove the selected site's local standalone session. Other sites and plugins remain connected.
