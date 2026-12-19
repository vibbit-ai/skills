# Create a product: create_product

Task type: `ECOM_PRODUCT_CREATE`. [Public API](https://vibbit.apifox.cn/519655769e0)

## Input

These are documented workflow fields and minimum requirements. Check service validation before claiming success.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `name` | string | Yes |
| `price` | number | No |
| `price_unit` | string | No |
| `image_url` | url | No |
| `description` | text | No |
| `source` | string | No |
| `selling_points` | strings | No |
| `image_urls` | urls | No |
| `source_url` | url | No |
| `third_product_id` | string | No |
| `third_product_url` | url | No |

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "name": "Portable projector",
  "price": 99,
  "price_unit": "USD",
  "source": "manual"
}
```

## Call and result

Call the connector tool `submit_task_data` with `task_type: "ECOM_PRODUCT_CREATE"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

Save supplied facts and omit unknown optional values. A saved record has a real id; analysis states may remain PENDING. Saving and analysis completion are separate. Use batch_create_products, even for one item, to retain parsed image_urls and third-party identity/source URLs.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
