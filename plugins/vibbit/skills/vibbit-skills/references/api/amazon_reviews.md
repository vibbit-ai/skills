# Amazon reviews: amazon_reviews

Task type: `AMAZON_REVIEW_SEARCH`. Mode: `unknown`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300736e0)

Use actual response fields. If results cannot be interpreted, report query status; an empty response does not establish zero reviews.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `url` | url | Supply url or asin |
| `asin` | string | Accepted in place of the product URL |
| `domain` | string | No |
| `limit` | integer | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "url": "https://www.amazon.com/dp/REPLACE_ASIN",
  "domain": "com",
  "limit": 5
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "AMAZON_REVIEW_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Use a verified product-page URL, not keywords or an invented ASIN. Successful response structure is not fully documented; an empty response does not establish zero reviews.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
