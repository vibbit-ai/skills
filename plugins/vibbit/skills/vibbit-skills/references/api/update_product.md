# Update a product: update_product

Task type: `ECOM_PRODUCT_UPDATE`. [Public API](https://vibbit.apifox.cn/519688859e0)

## Input

These are documented workflow fields and minimum requirements. Check service validation before claiming success.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `product_id` | id | Yes |
| `name` | string | Yes |
| `price` | number | No |
| `price_unit` | string | No |
| `description` | text | No |
| `selling_points` | string_array | No |
| `image_url` | url | No |
| `image_urls` | urls | No |
| `target_market` | string | No |
| `source` | string | No |
| `third_product_url` | url | No |
| `forbidden_expressions` | string_array | No |
| `product_profile` | object | No |

Use real positive platform ID strings for product_id, preserving integer precision. Third-party IDs/ASINs are not platform IDs.

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "product_id": "2102324709335007232",
  "name": "Portable projector",
  "price": 89,
  "price_unit": "USD"
}
```

## Call and result

Call the connector tool `submit_task_data` with `task_type: "ECOM_PRODUCT_UPDATE"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

Read current product detail, retain all writable values the user wants to keep and verify the returned ID after the write.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
