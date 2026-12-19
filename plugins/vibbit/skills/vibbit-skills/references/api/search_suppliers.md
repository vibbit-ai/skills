# 1688 supplier search: search_suppliers

Task type: `ALIBABA_1688_SUPPLIER_SEARCH`. Mode: `unknown`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300734e0)

Use the actual returned fields. If results cannot be interpreted, report the query status without inventing supplier details.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `image_url` | url | Yes |
| `sort` | string | No |
| `limit` | integer | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "image_url": "https://example.com/product.jpg",
  "sort": "default",
  "limit": 5
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "ALIBABA_1688_SUPPLIER_SEARCH"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


A successful response schema is not fully documented. Preserve actual results; an empty or unrecognized response does not mean no supplier exists. A real product image is required, not a keyword substituted for image_url.

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
