# TikTok video search: search_tiktok

Task type: `TIKTOK_VIDEO_SEARCH`. Mode: `sync`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300735e0)

Preserve the exact casing of sort_type and publish_time; do not convert them to snake_case.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `query` | string | Yes |
| `offset` | integer | No |
| `limit` | integer | No |
| `sort_type` | integer | No |
| `publish_time` | integer | No |
| `region` | string | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "query": "portable projector",
  "offset": 0,
  "limit": 5,
  "sort_type": 0,
  "publish_time": 0,
  "region": "US"
}
~~~

## Results and ranking

The public example returns video IDs, titles, authors, share links, thumbnails, and `statistics` for plays, likes, comments, saves, and shares. Counts may be numeric strings. Omit unknown counts. The example cannot distinguish paid from organic posts. Deduplicate by video ID across queries and rank only the returned sample. Omit `sort_type` or `publish_time` when their enum meanings are unverified. For use in an ad workflow, see [ad studio cards](../runtime/ad-studio.md).

## Call

Call the connector tool `submit_task_data` with `task_type: "TIKTOK_VIDEO_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Preserve sort_type/publish_time casing and pagination/sort semantics.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
