# Image generation: gen_image

Task type: `AIGC_IMAGE_GENERATION`. Mode: `async`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/517411420e0)

Default to gpt-image-2.5-sunburst at 1024x1024. Pass an ordered reference_image_urls array or a single reference_image_url. The client merges and deduplicates references. Omit mask.

## Inputs

Client fields and minimum requirements follow; the server may impose additional checks.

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

~~~bash
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" gen_image --input /absolute/path/request.json --dry-run
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" gen_image --input /absolute/path/request.json
~~~

The client sends a native object in `input_info.input`. Do not change encoding and automatically resubmit after an error.



[Authentication](../runtime/authentication.md) · [Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)

## Defaults and supported inputs

Use gpt-image-2, gpt-image-2.5-flare, gpt-image-2.5-sunburst or gemini-2.5-flash-image. Omit size for Gemini.

Verify dimensions and the rendered result before delivery.

~~~bash
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" gen_image --prompt 'A blue ceramic cup on a white background' --dry-run
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" gen_image --input /absolute/path/image.json --wait
node "$VIBBIT_GLOBAL_DIR/scripts/vibbit.js" gen_image --prompt 'Edit the reference background' --ref-url 'https://example.com/reference.png' --dry-run
~~~

Choose JSON input or inline fields, without mixing overrides. --ref-url maps to a one-element reference_image_urls array. No --allow-legacy is required.

Query the returned task ID using GET. Client polling starts conservatively at 5 seconds with a 50-second wait; no image-specific rate is documented. At completion parse the JSON string task_result.result and extract image_url. Resume timeouts without resubmitting.

Output count, quality, transparency toggles, masks, and exact pricing parameters are not defined. Check the actual image and metadata.

[Image capability](../capabilities/generation/image-generation.md) · [GPT Image guide](../models/gpt-image.md) · [Result reference](https://vibbit.apifox.cn/517413731e0).

See [image archiving](../runtime/image-archiving.md) for completed output `image_archive` and the private `STATE.images.json` record. The default retains pending registration; explicitly associated image IDs are verified through public detail and reused. `--archive-name`/`--archive-group` record local intent without changing the generation request or cloud metadata. `--no-archive` skips Skill archiving without deleting server assets; do not combine it with naming/group options. These flags also apply to `status`/`wait`/`resume`. Dry-run performs no record writes or queries.
