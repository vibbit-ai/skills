# China workspace with MCP OAuth

All China workspace business calls use the production MCP at `https://mcp.vibbit.cn/mcp` and its authorized China workspace. The historical server name `vibbit-avatar-picker` identifies this connection even for generation and editing. Tool names may have a host prefix. Never use the standalone CLI, local account files, a different connector, or direct HTTP for Vibbit business requests. Never request a password, key, token, callback URL or browser cookie. The host manages OAuth, including refresh. Installation, trust and successful authorization are separate states.

## Connect and resume

1. Check which tools the host exposes for this plugin. If sign-in is needed, use the host's connection settings for the existing Vibbit server. Sign in to the intended account, select the workspace and approve the requested `vibbit:openapi` access. If the host lacks remote MCP OAuth or the callback is rejected, report the connection issue. Preserve work and stop online operations. Do not add a second server or alter trust records.
2. Check connectivity with one requested read, or when asked to test the connection use `list_materials` with `{"page":1,"page_size":1}`. An empty successful result is valid. Avoid displaying private data during a connection check. Never create a task as a connectivity test.
3. If tools are missing, verify that this plugin is enabled, reload the supported host or start a fresh conversation, and check again. If the workspace or account changes, recheck private assets and exact IDs. Leave pending work in its original workspace. Do not copy old credentials or send international workspace data to the China service without the user's agreement.
4. On 401 allow the host to renew the session or reconnect. On 403 check permissions in the selected workspace. After a failed or uncertain write, first check the original receipt. Do not replay a write, change submission tools or create another job automatically. Only proceed with requested work and quantities. Online operations can spend credits.

## Select a route before submission

- Consult the actual tool list first. For non-interactive requests the guides use `submit_task_data`. If this tool is absent **before the first attempt** and the host exposes `submit_task` with `task_type` and `input`, send those same two arguments to `submit_task` once. This also applies to the output of `prepare-task.js`. Prefer dedicated tools for resource reads, uploads, imports and translation review. If no matching tool exists, stop there.
- Use `get_task_status` or the available `get_task` for an original `task-` ID. For imports use `get_material_import_task`. Without `open_audio_tracks` read the actual track data from the task result. If cards are unsupported, provide the same authorized data as text or media and wait for the user's selection.
- Webhook configuration, a separate translation quotation, downloading a translated SRT without a returned URL and polling numeric canvas nodes have no guaranteed MCP route. Use only documented tools actually available. Stop at the requested boundary and preserve IDs. Never submit a paid translation to estimate its cost or claim an undelivered file is ready.
- Local planning and validation do not need login. Upload bytes only to storage authorized by `request_upload_info` or `get_reference_audio_upload_signature` for that file. Keep signed instructions private. Upload, library registration and task creation are distinct steps.

## Tools

Use the [MCP tool reference](mcp-tool-reference.md) for inputs, results and examples. See [specialized operations](../api/extended-operations.md) for voice, avatar, SRT and storage requests.

| Tool | Use |
| --- | --- |
| `list_materials`, `search_materials`, `get_material` | Open a library picker, search results or a requested detail card. See [material queries](../api/material-queries.md) |
| `batch_get_materials`, `get_material_data` | Read summaries in bulk or fetch missing details for one material without a card. Reuse confirmed records first. |
| `list_collections`, `get_collection`, `get_collection_tree` | Read material collections |
| `import_materials_from_urls`, `get_material_import_task` | Import videos, images or SRT by URL and check each result |
| `list_viral_structures`, `create_viral_structure` | Browse saved workspace formulas. Create a new structure only when explicitly requested. |
| `submit_task_data` | Submit non-interactive tasks such as image/video generation and translation without a UI resource |
| `submit_task` | Open interactive product and avatar pickers; use for audio separation when track selection is needed |
| `request_upload_info` | Get upload instructions for a local file. Use [media upload](../api/upload_info.md) to send the bytes |
| `get_task_status` | Read all available details, including progress, phase, errors and results, on the original `task-` ID without opening a card |
| `get_task` | Compatibility reader for the same task data; no card |
| `open_audio_tracks` | Listen to or select tracks after audio separation completes, using the original task ID |
| `update_video_translation`, `confirm_video_storyboard` | Review steps of a video translation task |
| `get_reference_audio_upload_signature` | Upload instructions for a translation reference voice |

Each reference under [api](../catalog.md#resources) names the tool and `task_type` to use. Fields are sent as documented there. Pass IDs as strings so large integers are not rounded.

Both submission tools take an uppercase `task_type` and a JSON object as `input`. Synchronous types, such as product, voice, search and text-to-speech operations, return their result in the response. For asynchronous types, use the returned `task_id` as described in [task lifecycle](task-lifecycle.md).

## What stays local

Bundled helpers do not make Vibbit business API calls or read OAuth tokens. Storage upload and optional external-video downloading still use their documented network destinations:

- `scripts/upload.js` uploads one local file to storage using a signature obtained through a tool, and prints `object_url`.
- `scripts/prepare-task.js` validates [supported operations](../api/extended-operations.md) offline. [Editing helpers](../workflows/local-edits.md) prepare cuts, captions, ad variants and video settings.
- `scripts/probe.js` inspects a local media file.
- `scripts/task-note.js` preserves private task receipts; `scripts/audio-result.js` validates completed separation results and model-specific tracks.
- `scripts/transcript.js`, `scripts/production.js`, `scripts/mixcut.js`, `scripts/external-video.js` and `scripts/render-doctor.js` work on local files.

`$VIBBIT_SKILL_DIR` is the absolute directory containing this `SKILL.md`. Scripts need Node.js 18 or later.

## Billing and permissions

The connector exposes the Vibbit OpenAPI. Its existing business tools can show [interactive resource components](interactive-resources.md). Use the host for authorization and the Vibbit account for billing. A request to create a [reusable avatar](../capabilities/generation/digital-human-creation.md) or [save images](image-archiving.md) requires a separate workspace write.

When credits are insufficient, the tool returns error code 1007 or status `INSUFFICIENT_POINTS`. Stop polling, keep the task ID and any finished results, and tell the user to add credits in their Vibbit account and say so when done. Do not submit the work again to test the balance.

[Task lifecycle](task-lifecycle.md) · [Troubleshooting](troubleshooting.md) · [Media inputs](media-inputs.md)

## Actual tool contract

Call only names and schemas exposed by the connected host, allowing host prefixes. Do not switch submission tools after a timeout or error. For local file uploads, use `request_upload_info`; if it is missing, refresh connector discovery before uploading. If `get_task_status` is absent, query the same ID with `get_task`. `list_materials`/`get_material` page sizes are at most 100. Material list/search accept collection, tags with explicit AND/OR for multiple tags, category and classification-source filters. Semantic search also accepts query, media_types and top_k (1–100). The search service uses a 120-second request timeout after the companion server update. Hosts may impose their own deadline.

Normal business calls return one JSON text block containing OpenAPI `data`, not a local CLI envelope. UI-enabled results additionally carry structuredContent.vibbit_ui; card-only actions return a view or a verified selection, without executing the original business write. Decode this data, then decode `task_result.result` once when it is a JSON string. The MCP does not add CLI `ok`, `artifacts`, `item_summary`, `partial_failure`, `source_content`, or `full_result_file` fields. Inspect actual per-item and per-language results. Material and task IDs are exact strings; there is no automatic local normalization unless a specifically documented local helper is used.

`AUDIO_SEPARATION_TASK` is supported by `submit_task`; see [audio separation](../api/separate_audio.md). The server internally exchanges the MCP token for an OpenAPI token. The Skill does not access that token. OAuth mode attaches the resource, workspace-formula and batch-remake components to those same business tools. Follow [interactive resources](interactive-resources.md); no additional display tools or local picker adapters are needed. Use real results/files and host media previews when the host cannot render cards. Webhook configuration is outside this OAuth contract; see [notifications](webhooks.md).

Material list accepts name (up to 200), media_type, collection_id or collection_name (mutually exclusive), up to 50 tag_names, tag_match_mode AND/OR, category ROLE/SCENE/PROP, classification_source ANY/AI/MANUAL, page and page_size (up to 100, default 10). Search accepts the shared filters plus query, media_types and top_k. Keep exact tag text. The MCP rejects incompatible/unsupported fields instead of silently dropping requested filters. These additions require the companion MCP deployment.
