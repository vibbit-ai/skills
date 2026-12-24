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

Call `submit_task` once with `{"task_type":"QUERY_DIGITAL_HUMAN_LIST","input":{}}`. This single call supplies the catalog and the picker. Wait for the user to choose. Do not download covers, build a second gallery or call again with `ui.action="open"` just to display the list.


Reuse the response for the current workspace. Preserve returned id, name, avatar, voice, and cover fields. A voice field is not proof of a standalone TTS voice ID. For a manual fallback, follow [image previews](../runtime/media-preview.md) for the returned covers and preserve the original records.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
