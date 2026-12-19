# Digital-human video: digital_human_video

Task type: `DIGITAL_HUMAN_VIDEO_GENERATION`. Mode: `async`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300728e0)

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `audio_url` | url | Yes |
| `digital_human_id` | id | Yes |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "audio_url": "https://example.com/speech.mp3",
  "digital_human_id": "replace-with-real-id"
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "DIGITAL_HUMAN_VIDEO_GENERATION"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Use an actual selected avatar ID and readable audio URL. Preserve large IDs as strings. A local audio path must be uploaded first. See [digital-human video](../capabilities/generation/digital-human-video.md).

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
