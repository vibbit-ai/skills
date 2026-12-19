# Visual product matches: visual_matches

Task type: `GOOGLE_VISUAL_MATCH_SEARCH`. Mode: `sync`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300733e0)

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `image_url` | url | Yes |
| `hl` | string | No |
| `country` | string | No |
| `limit` | integer | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "image_url": "https://example.com/product.jpg",
  "country": "US",
  "limit": 5
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "GOOGLE_VISUAL_MATCH_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Use a real image URL. Visual similarity does not establish identical brand, specification, or authenticity.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
