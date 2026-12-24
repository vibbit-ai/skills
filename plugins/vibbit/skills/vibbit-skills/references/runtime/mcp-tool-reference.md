# Vibbit MCP tools in the current host

Authorize Vibbit in the current host and choose the workspace before calling its tools. Use the schema exposed by the active connection, including any host prefix on the tool name. Pass entity IDs as exact strings. The tables show top-level MCP arguments. Arguments marked optional can be omitted. Business results are the Vibbit OpenAPI data in JSON text. UI-capable tools can also return a card or selection under `structuredContent.vibbit_ui`.

## Materials and collections

| Tool | Use | Arguments | Result |
| --- | --- | --- | --- |
| `list_materials` | Browse materials using names, filters and pages. | Optional `name` (up to 200 characters), `media_type`, [shared filters](#material-filters), `page` (one-based), `page_size` (integer 1–100, MCP default 10). | Material summaries, page information and `has_more`. Use detail for original media and analysis. |
| `get_material_data` | Fetch a selected record without a card when exposed by the host. | Required `material_id` as a decimal string. Optional `segment_page` and `segment_page_size` (1–100). | File details, analysis and scene clips. |
| `get_material` | Show a detail card or read detail when no data tool is available. | Required `material_id` (decimal ID string). Optional `segment_page` (one-based) and `segment_page_size` (integer 1–100). | Summary, original media in `file_info`, and available analysis. Each video scene has its own clip page and `has_more`. |
| `search_materials` | Search only COMPLETED analysis with indexed descriptions or transcripts. For names or empty results check `list_materials` with `page_size: 2`. | Required `query` (1–2,000 characters). Optional `media_types` (up to 3 types), [shared filters](#material-filters), `top_k` (integer 1–100, default 20). | Ranked material summaries and available matches. This tool uses `top_k` instead of page arguments, with up to 120 seconds of upstream request time. |
| `batch_get_materials` | Refresh summaries for known materials. | Required `material_ids` (1–100 decimal ID strings). | Material summaries for accessible IDs. Compare requested and returned IDs. |
| `list_collections` | Browse accessible material collections or the direct children of a parent. | Optional `parent_id` (`root` or a decimal ID string), `name` (up to 255 characters), `page` (one-based), `page_size` (integer 1–100). | Paginated collection records with real IDs. Omitted page arguments use the backend defaults. |
| `get_collection` | Read one collection. | Required `collection_id` (decimal ID string). | Collection details and direct parent ID when present. |
| `get_collection_tree` | Read the current workspace's collection hierarchy. | Empty argument object. | Tree of accessible collections. If code 2300 indicates too many nodes, browse one level at a time with `list_collections`. |
| `import_materials_from_urls` | Import accessible videos, images or SRT URLs into the material library. | Required `items` (1–20 objects with `url` and optional `name`). Optional `collection_name` (existing group, up to 100 characters), `auto_ingest` (boolean, explicitly set to match the request). | Import receipt with a numeric-string `task_id` for `get_material_import_task`. |
| `get_material_import_task` | Check the original import and its items. | Required `task_id` (original decimal ID string). | Import status and per-item results. Keep imported `material_id` values and report failures separately. |

### Material filters

Media types are `VIDEO`, `IMAGE`, and `AUDIO`. For list/search, choose either `collection_id` (positive decimal ID string) or `collection_name` (up to 255 characters). Other optional filters are `tag_names` (up to 50 nonblank strings of at most 300 characters each), `tag_match_mode` (`AND` or `OR`, required for multiple distinct tags), `category` (`ROLE`, `SCENE` or `PROP`), and `classification_source` (`ANY`, `AI` or `MANUAL`).

Example for a first read after authorization: `list_materials({"page":1,"page_size":2})`. Read further pages only as needed. For scene details, use `segment_page` instead of `page`. See [material queries](../api/material-queries.md) for result handling and [video import](../api/import_material_videos.md) for write behavior.

## Workspace viral formulas

| Tool | Use | Arguments | Result |
| --- | --- | --- | --- |
| `list_viral_structures` | Browse the workspace's saved video structures and open the formula gallery or batch remake panel. | Optional `page_no` (one-based), `page_size` (integer 1–50). See [card arguments](interactive-resources.md) for `ui`. | Workspace structure records and pagination. Use the returned structure `id` for a workspace selection. |
| `create_viral_structure` | Submit a public video for analysis and save a structure in the workspace. | Required `video_url` (HTTP(S), up to 4,096 characters). Optional `name`, `cover_url`, `category`, `tags`, `scene`, `remark`, `request_idempotency_key`. | Creation receipt with a structure ID. Query the same ID through `list_viral_structures` to check analysis status. |

Choose a saved workspace formula with `list_viral_structures` using `{"page_no":1,"page_size":12}`. Keep the returned structure ID. See [reference structures](../resources/viral-structures.md).


## Tasks and translation

| Tool | Use | Arguments | Result |
| --- | --- | --- | --- |
| `request_upload_info` | Get instructions for uploading a local file. | Required `is_temporary` boolean, e.g. `{"is_temporary":false}`. | Save the result privately and pass it to the [upload helper](../api/upload_info.md) to transfer the file. |
| `submit_task_data` | Submit once without a UI (e.g. image/video generation or translation). Never switch tools to retry an uncertain write. | Required `task_type` (documented uppercase name) and `input` (JSON object shaped for that task type). | Synchronous result or a task receipt with a `task_id`. Generation can consume credits. |
| `submit_task` | Interactive product and avatar queries, or audio separation with later track selection. | Same `task_type` and `input`; optional `ui`. | Business receipt and interactive view when available. |
| `get_task_status` | Read task details without a card. Poll only while `PENDING` or `RUNNING`, even at 0% or with no reported phase; stop on a terminal status. | Original `task_id` (`task-` plus digits). | Available status, phase, failure reason and outputs. Parse `task_result.result` once if it is a JSON string. |
| `get_task` | Compatibility reader when `get_task_status` is absent. | Same original `task_id`. | Same task data without a card. |
| `open_audio_tracks` | Listen to or select completed separated tracks. | Original `task_id`; optional `ui` (including the actual submitted model if needed). | Audio track picker with selection and refresh. |
| `update_video_translation` | Save edited translation text for one video during review. | Required `task_id` (`task-` plus digits), `sub_task_id` (decimal ID string), `target_language` (1–32 characters), `segments` (1–1,000 objects with the actual segment IDs, timing and edited text as applicable). See [text edit payload](../api/update_translation.md). | Save result. Re-read the draft before approval since saving can clear earlier preview state. |
| `confirm_video_storyboard` | Approve an existing storyboard and let the task advance when approvals are complete. | Required `task_id` (`task-` plus digits). Optional `sub_task_id` (decimal ID string). Omit only for authorized batch approval. | Operation record and ensuing review or render state. Continue from the returned record. |
| `get_reference_audio_upload_signature` | Request a storage upload signature for translation reference audio. | Required `task_id` (`task-` plus digits). | Temporary storage upload policy. Use it with the [reference audio helper](../api/translation-revision.md#upload-a-reference-mp3) and keep it out of chat. |

See [specialized operations](../api/extended-operations.md) for speaker recognition, SRT translation, voice references, avatar creation, editable broadcasts, permanent registration and URL imports.

For a product URL, call `submit_task_data` with `task_type: "ECOM_PRODUCT_PARSE_LINKS"` and `input: {"links":["PRODUCT_URL"]}`. For a video share link, use `task_type: "PARSE_CONTENT_URL"` and `input: {"url":"SHARE_URL"}`. Product list pagination belongs inside the task `input`; `ECOM_PRODUCT_LIST` uses zero-based `page` and `size`. Poll general tasks through `get_task_status`; import receipts use the import tool and their original ID.

## Recovery

- If the current host reports that authorization is missing or expired, use its reconnect flow for Vibbit, then recheck access. Resolve any pending write by receipt before taking further action. A workspace permission error needs the appropriate workspace access before retrying.
- Correct invalid fields using the active tool schema. For example, send `page_no` for workspace structures, `page` for materials or the catalog, and `top_k` for material search.
- Use [task lifecycle](task-lifecycle.md) for pending operations, uncertain writes and insufficient credits. Report business errors separately from a valid empty result.
- When the host cannot render a card, continue using real results from the tool. See [interactive resources](interactive-resources.md) for card arguments, input limits, verified selections and plain-result fallback.
