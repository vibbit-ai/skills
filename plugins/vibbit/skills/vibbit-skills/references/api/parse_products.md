# Parse product links: parse_products

Task type: `ECOM_PRODUCT_PARSE_LINKS`. [Public API](https://vibbit.apifox.cn/519694921e0)

## Input

These are documented workflow fields and minimum requirements; the server may validate actual data further. Unknown fields and null values are not silently discarded.

| Field | Type | Required by workflow |
| --- | --- | --- |
| `links` | urls | Yes |

Amazon `/dp/ASIN` and `/gp/product/ASIN` pages belong here; do not try `parse_url` first. Parsed product images may be low-resolution thumbnails, such as 254px images. Before Seedance generation, prefer an actual higher-resolution original and follow [reference checks](../runtime/media-inputs.md#seedance-25-product-reference-checks). Do not infer dimensions from URLs or rewrite CDN size markers to guess an original.

Read the actual per-item result and distinguish succeeded, failed and unknown entries. The MCP returns raw task data without CLI summary fields. Unmatched items are not confirmed saves. Public documentation does not specify every partial-failure shape, count limit, or deduplication guarantee.

The URLs, product facts, and IDs below are placeholders; replace them with actual inputs.

```json
{
  "links": [
    "https://example.com/products/projector"
  ]
}
```

## Call and result

Call the connector tool `submit_task_data` with `task_type: "ECOM_PRODUCT_PARSE_LINKS"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.

Read the returned task_result.result once if it is a JSON string. Keep the actual receipt. Do not repeat uncertain writes.

links is a nonempty product URL array. Per-link results may include url, name, price, price_unit, image_url, image_urls, description, source_asin, third_product_id, third_product_url, platform, and status. Check each status and its facts. Parsing does not save products or assign platform product IDs. This differs from video share-link parsing.

[Product library and creative inputs](../resources/products.md) · [Task records and recovery](../runtime/task-lifecycle.md)
