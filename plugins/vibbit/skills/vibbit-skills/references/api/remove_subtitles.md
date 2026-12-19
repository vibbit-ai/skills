# Subtitle removal: remove_subtitles

Optional mode accepts standard or enhanced. Omit it to use service defaults.

Task type: `SUBTITLE_REMOVAL`. Mode: `async`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/514584287e0)

Subtitle removal may affect scene details. Compare the source and output for remaining text and damage. COMPLETED indicates task completion only.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `video_url` | url | Yes |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "video_url": "https://example.com/source.mp4"
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "SUBTITLE_REMOVAL"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


One video per task; no documented batch, cancellation, or callback. Poll at least 10 seconds apart. Read progress_percent where present and result.video_url after completion. Compare original/output for damage. [Result reference](https://vibbit.apifox.cn/514584526e0) · [Example](../../examples/remove-subtitles.json)

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
