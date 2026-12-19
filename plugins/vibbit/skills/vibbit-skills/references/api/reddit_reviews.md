# Reddit discussions: reddit_reviews

Task type: `REDDIT_REVIEW_SEARCH`. Mode: `sync`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300737e0)

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `query` | string | Yes |
| `limit` | integer | No |

Use limit=5 unless the user requests fewer results. Do not repeat paid queries to inflate sample size.

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "query": "portable projector",
  "limit": 5
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "REDDIT_REVIEW_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Keep links to the actual discussions. Separate quoted opinions from your interpretation and do not claim small samples represent the whole market.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
