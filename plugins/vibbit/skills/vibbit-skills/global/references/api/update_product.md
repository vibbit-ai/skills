# Update a product: update_product

Task type: `ECOM_PRODUCT_UPDATE`. [Public API](https://vibbit.apifox.cn/519688859e0)

## Input

These are accepted client fields and minimum requirements; the server may validate actual data further. Unknown fields and null values are not silently discarded.

| Field | Type | Required by client |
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

```bash
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" update_product --input /absolute/path/product.json --dry-run
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" update_product --input /absolute/path/product.json
```

POST /openapi/v1/tasks with input_info.input as a native object, not a JSON-encoded string. Public examples return data.request_id and data.task_result.result (a JSON string) synchronously. The client parses and preserves it. Do not invent polling/resume IDs when no task_id exists. Preserve uncertain write records and investigate the original operation rather than automatically issuing another POST.

The CLI checks current detail and product ID before updating, retaining unspecified replacement fields. Supply the current or intended name. Explicit arrays replace prior values. product_profile accepts product_type, target_audience, usage_scenario, emotional_appeal, brand_tone, market_language, marketing_suggestion and string arrays selling_points, visual_hooks and competitor_list. Dry runs skip the lookup. Recheck after saving because concurrent changes remain possible.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md) · [Authentication](../runtime/authentication.md)
