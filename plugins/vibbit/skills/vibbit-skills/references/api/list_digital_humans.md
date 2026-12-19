# Digital-human listing: list_digital_humans

Task type: `QUERY_DIGITAL_HUMAN_LIST`. Mode: `sync`; actual behavior and account access depend on the response.

Query directly; resource counts, IDs, and access scope come from the current account response.

The [public contract](https://vibbit.apifox.cn/517439849e0) defines no creation timestamp, sort/pagination input, or voice-preview field. Do not send guessed parameters. Follow [digital humans](../resources/digital-humans.md) for complete display and binding a selection to its original record.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| None | Empty object | - |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{}
~~~

## Call

Call the connector tool `submit_task` with `task_type: "QUERY_DIGITAL_HUMAN_LIST"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Query avatars for the currently authorized account with the documented submit_task type. Preserve returned id, name, avatar, voice, and cover fields. A voice field is not proof of a standalone TTS voice ID. There is no additional previews[] field from this MCP. Convert actual cover URLs according to [image previews](../runtime/media-preview.md) for display, keeping source fields unchanged.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
