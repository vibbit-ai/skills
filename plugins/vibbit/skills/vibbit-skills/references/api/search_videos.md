# Google short-video search: search_videos

Task type: `GOOGLE_SHORT_VIDEO_SEARCH`. Mode: `sync`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300732e0)

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `query` | string | Yes |
| `google_domain` | string | No |
| `gl` | string | No |
| `hl` | string | No |
| `limit` | integer | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "query": "portable projector",
  "gl": "us",
  "hl": "en",
  "limit": 5
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "GOOGLE_SHORT_VIDEO_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Respect the requested language, region, and count. Search links can be share pages rather than direct media.

## Results

The public success example encodes `task_result.result` as a JSON string containing an array. Each row has `position`, `title`, `link`, `thumbnail`, `source`, `channel`, and `duration`. Keep the actual platform; Google search is not limited to YouTube results.

The MCP returns the original result without client projection or local result-file fields. Keep actual row count and ordering, and save relevant source fields when needed. Select relevant candidates before deeper analysis; authorized analysis/creation needs no individual approval. See [external source data and execution scope](../runtime/external-content.md) for full text and future response shapes.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
