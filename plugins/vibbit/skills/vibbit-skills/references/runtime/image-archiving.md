# Keeping generated images

Keep task IDs, actual files or URLs, revision and purpose together for reusable images, comic pages and keyframes. Skip temporary masks and caches. Honor no-archive requests. Do not generate another image to resolve a storage failure.

Vibbit automatically saves generated images to the Vibbit material library. Deliver the actual image even when the task returns only a URL. Look up the material ID in the authorized workspace only when needed. Never reimport or regenerate an output to obtain an ID.

For external images and new local edits, check for an existing associated material ID first. For requested storage follow [registration and URL imports](../api/extended-operations.md). Use one route per item.

- A local image needs a permanent upload and registration of the original object_url. Reuse an existing upload receipt.
- An accessible external image URL can go through import_materials_from_urls. Poll get_material_import_task with the exact import ID and preserve each outcome.
- Confirm the image material ID via get_material before claiming registration. Track missing records as pending and deliver the actual image independently. Do not reuse another revision's ID.

Keep source files separate from [display previews](media-preview.md). Image generation, storage transfer, library registration and analysis have independent results.
