# Product library list: list_products

Task type: `ECOM_PRODUCT_LIST`. [Public API](https://vibbit.apifox.cn/519653477e0)

## Input

These are documented workflow fields and minimum requirements; the server may validate actual data further. Unknown fields and null values are not silently discarded.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `keyword` | text | No |
| `page` | integer | No |
| `size` | integer | No |

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "keyword": "",
  "page": 0,
  "size": 20
}
```

## Call and result

Call the connector tool `submit_task` with `task_type: "ECOM_PRODUCT_LIST"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

Returns summaries in content with total_elements, total_pages, number, and size. Pages start at 0; size must be positive. Read selected detail before production; the first page is not the entire library.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
