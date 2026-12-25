# Image generation: gen_image

Task type: `AIGC_IMAGE_GENERATION`. Mode: `async`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/517411420e0)

Default to gpt-image-2.5-sunburst at 1024x1024. Pass an ordered reference_image_urls array or a single reference_image_url. The client merges and deduplicates references. Omit mask.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `prompt` | string | Yes |
| `model` | string | Yes |
| `size` | string | Omit for gemini-2.5-flash-image |
| `reference_image_urls` | urls | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "prompt": "A blue ceramic cup on a white background",
  "model": "gpt-image-2.5-sunburst",
  "size": "1024x1024"
}
~~~

## Call

Call the connector tool `submit_task_data` with `task_type: "AIGC_IMAGE_GENERATION"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.




[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)

## Defaults and supported inputs

Preserve explicit choices. For GPT Image use `gpt-image-2`, `gpt-image-2.5-flare` or `gpt-image-2.5-sunburst` (default), with size `1024x1024` unless specified. For Nano Banana use `gemini-2.5-flash-image` and omit `size`. Reject empty or unsupported values and unknown fields.

Verify dimensions and the rendered result before delivery.

For an edit with one reference, send `reference_image_urls` with a single URL.

Query the returned task ID with `get_task_status`, at least 5 seconds apart; no image-specific rate is documented. At completion parse the JSON string task_result.result and extract image_url. Resume timeouts without resubmitting.

Output count, quality, transparency toggles, masks, and exact pricing parameters are not defined. Check the actual image and metadata.

[Image capability](../capabilities/generation/image-generation.md) · [GPT Image guide](../models/gpt-image.md) · [Result reference](https://vibbit.apifox.cn/517413731e0).

See [image archiving](../runtime/image-archiving.md) for keeping generated images.
