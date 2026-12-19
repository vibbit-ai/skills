# Save parsed products: batch_create_products

Task type: `ECOM_PRODUCT_BATCH_CREATE`. [Public API](https://vibbit.apifox.cn/519696014e0)

## Input

These are documented workflow fields and minimum requirements; the server may validate actual data further. Unknown fields and null values are not silently discarded.Writable fields are conservatively limited to the public example, not a complete server model.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `products` | objects | Yes |

Accepted item fields: `url / name / price / price_unit / image_url / image_urls / description / selling_points / third_product_id / third_product_url / source / platform / status`. Require a nonempty name before submitting; a supplied status must be SUCCESS. Image arrays must be nonempty, URLs public, and prices nonnegative. source_asin, error_code, and profile fields are rejected. Do not forward whole parse objects.

Read the actual per-item result and distinguish succeeded, failed and unknown entries. The MCP returns raw task data without CLI summary fields. Unmatched items are not confirmed saves. Public documentation does not specify every partial-failure shape, count limit, or deduplication guarantee.

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "products": [
    {
      "url": "https://example.com/products/projector",
      "name": "Portable projector",
      "price": 99,
      "price_unit": "USD",
      "image_url": "https://example.com/projector.jpg",
      "image_urls": [
        "https://example.com/projector.jpg"
      ],
      "description": "A portable projector",
      "selling_points": [
        "Compact design"
      ],
      "third_product_id": "projector-001",
      "third_product_url": "https://example.com/products/projector",
      "source": "shopline",
      "platform": "shopline",
      "status": "SUCCESS"
    }
  ]
}
```

## Call and result

Call the connector tool `submit_task_data` with `task_type: "ECOM_PRODUCT_BATCH_CREATE"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

products is a nonempty object array and may contain one parsed product. Submit selected successful items using documented fields, omitting unknown/null values. Match returned records by real id and source identity, not array position. Do not assume server deduplication. Analysis states may remain PENDING.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
