# Video breakdown: breakdown

Task type: `VIDEO_BREAKDOWN`. Mode: `async`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/452941686e0)

Choose sub_tasks from asr, hot, transition, camera and bgm. Optional scene accepts general, ecom or storyboard. For storyboard include both hot and transition. Optional fields include title, prompt and video_duration.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `video_url` | url | Yes |
| `sub_tasks` | strings | Yes |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "video_url": "https://example.com/source.mp4",
  "sub_tasks": [
    "asr",
    "hot"
  ]
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "VIDEO_BREAKDOWN"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Use only the requested sub_tasks. [Input example](../../examples/breakdown.json). Inspect individual sub-results and distinguish partial failures.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
