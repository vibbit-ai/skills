# Task lifecycle and recovery

Check [tool availability](connector.md) first. When available use `submit_task_data` for non-interactive work, including generation and video translation. A preceding material-selection step may still use its own picker. Use `get_task_status` for task details, progress, review phase, failure reasons and output links. Both readers return the same task data without a card. Use `get_task` if tool discovery shows the connector does not expose `get_task_status`. To audition or select tracks after completed audio separation, use `open_audio_tracks`. Translation review uses `update_video_translation` and `confirm_video_storyboard` on the existing task. Decide whether a call was synchronous or asynchronous from its response, and require both a successful call and a successful business result.

## Submitting once

Resolve the essential inputs and downstream dependencies first. A submission may cost credits, so submit each intended operation once. Keep the returned `task_id`, tool, `task_type`, original input and request receipt in the working notes. When local Node/file execution is available, use the optional private task note below for recovery across conversations. Otherwise retain those IDs and inputs in the host's task notes; do not pretend a local file was saved.

A tool error does not always mean nothing was created. If a call fails with a timeout or a server error and no `task_id` came back, the request may still have been accepted. Do not submit it again. Tell the user the outcome is uncertain, and check by other means, such as the result of the next related query, before deciding. Repeating a paid submission can charge twice, and identical prompts do not merge into one task.

| State | Action |
| --- | --- |
| Rejected with a parameter error | Correct the cause and submit a new request within the original scope and cost |
| `PENDING` / `RUNNING` | Keep the `task_id` and only query it |
| `COMPLETED` | Parse `task_result.result` and check the actual result and media |
| `FAILED` | Report the real cause and IDs; do not regenerate automatically |
| `INSUFFICIENT_POINTS` | Terminal failure: stop polling, keep the state and IDs, and let the user add credits first |
| Submission outcome unknown, no `task_id` | Do not resubmit; explain the uncertainty |

## Waiting

Query the exact returned `task-` ID. Poll Seedance at least 5 seconds apart, subtitle removal and audio separation at least 10 seconds, and unknown types every 10 seconds. Retry a read that fails for a transient reason. A 429 or business code 1006 means slow down. Keep the original submission.

For video translation, acknowledge acceptance with the task ID and any reported phase. A running task with 0% or no phase or output yet is not evidence of failure. Keep using `get_task_status` on the original ID, including after a transient read error. Do not switch to `get_task` for details, diagnose a stall or resubmit.

Space background reads 5–10 seconds apart. Report a changed phase, a review that needs user input, a terminal result or an actual failure in the conversation; do not narrate identical polls. For an ordinary request still running after about 50 seconds, report the latest observed state and the ID for a later check. If the user explicitly asks you to wait for the result, continue monitoring it. If they ask for one status check, return the observed state without polling again.

For other long-running tasks, keep following the same task while the host lets you run. After about 10 minutes of waiting, briefly report the last status and elapsed time, then carry on.

If the host cannot keep running, give the user the `task_id` and the next step. Stopping to wait does not cancel the task on the server, and no cancellation or webhook configuration is available through the connector; see [notifications](webhooks.md).

For authorized work, once a task completes, check the result, finish the downstream steps the user asked for and deliver. Continuing does not widen the count, budget or revision scope. Never resubmit generation while the original task is still running.

## Results

`task_result.result` may be a JSON string. Decode it once and check the child results of a batch. For translation, read each language's final `output_video_url` from `results_by_language`. For split videos, wait for the matching `split_outputs[group_id][language]` to complete and deliver its full video. Keep successful videos even when the parent task is `FAILED` or `INSUFFICIENT_POINTS`. Report the failed videos and their actual reason separately.

A project URL is an entry point, not a finished video. A generated file still needs a quality check even when the task says `COMPLETED`. An unknown status, a non-JSON result or `COMPLETED` without a result is a protocol problem: keep the IDs and say so.

Synchronous responses may carry no task ID. Save any output you still need from the response in the current task; repeating the call is not recovery.

## Translation review and edits

Set `auto_translate` explicitly. With `auto_translate: false`, read the task until `task_result.result` shows the review phase and details before editing or approving. A running status or progress number alone does not prove it is ready, and 100% progress can include failures. Do not probe the confirm tool to guess the stage. See [video translation](../capabilities/processing/video-translation.md).

`update_video_translation` saves text and clears earlier audio and render results. `confirm_video_storyboard` approves what the server holds now. Neither is ever repeated after an uncertain response; read the task first. Voice changes, segment retries and one-language renders are `submit_task_data` operations; see [translation revisions](../api/translation-revision.md). A parent that stays `COMPLETED` with old URLs does not prove a new render; match the request_id receipt.

Large integers in results arrive as strings. Pass them back as strings.

## Material imports

A material import is not a generation task. Use `get_material_import_task` with the import task ID exactly as returned, with no `task-` prefix. `SUCCESS` does not prove analysis finished; read each imported `material_id` and its `analysis_status`. Waiting for an import is separate from waiting for analysis.

[Limits and credits](limits-and-credits.md) · [Troubleshooting](troubleshooting.md)

## Optional private local task note

Keep task files outside the installed Skill and source control in a private directory (POSIX mode 700, files 600). Save the exact submission arguments as request JSON, excluding credentials and temporary upload signatures. Before the intended write, create one new note:

```bash
node "$VIBBIT_SKILL_DIR/scripts/task-note.js" begin --state /absolute/private/task.json --request /absolute/private/request.json
```

`begin` refuses to overwrite an existing note. Submit the intended operation once through MCP, save its real receipt, and record it:

```bash
node "$VIBBIT_SKILL_DIR/scripts/task-note.js" record --state /absolute/private/task.json --result /absolute/private/receipt.json
node "$VIBBIT_SKILL_DIR/scripts/task-note.js" read --state /absolute/private/task.json
```

The helper records the original request and receipts locally. A PREPARED or UNKNOWN note can correspond to an accepted submission. Recover by querying the original task ID and record later receipts in the same note. After account or workspace changes, verify access to the original task through the connector before continuing. Keep the full note private.

For `MEDIA_PRODUCTION`, retain the actual composition `job_id` from the result for [Jianying](../workflows/jianying-draft.md); a `task-` ID is not a job ID. Translation mutations must retain their individual request receipts. The helper never treats an old parent COMPLETED status as proof that a new translation render finished. Audio separation notes retain the explicit submitted model for [result interpretation](../api/separate_audio.md).
