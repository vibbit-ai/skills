# Delete a product: delete_product

Task type: `ECOM_PRODUCT_DELETE`. [Public API](https://vibbit.apifox.cn/519690178e0)

## Input

These are documented workflow fields and minimum requirements; the server may validate actual data further. Unknown fields and null values are not silently discarded.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `product_id` | id | Yes |

Use real positive platform ID strings for product_id, preserving integer precision. Third-party IDs/ASINs are not platform IDs.

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "product_id": "2102324709335007232"
}
```

## Call and result

Call the connector tool `submit_task_data` with `task_type: "ECOM_PRODUCT_DELETE"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

Call only for an explicit deletion request with an identified target. Do not automatically clean up candidates or duplicates. Verify product_id and deleted; report deletion only for a matching ID and deleted=true. A false value yields ok=false even when the request is COMPLETED.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
