# Import videos, images or SRT by URL

[API reference](https://vibbit.apifox.cn/526975082e0): the connector tool `import_materials_from_urls` posts the object below. It is not a `submit_task_data` type.

## Input and execution

```json
{
  "items": [{"url": "https://example.com/source.mp4", "name": "Product-showcase-v1.mp4"}],
  "auto_ingest": false
}
```

Send 1–20 items; deployment limits may be smaller. Each item accepts only a required url and optional nonblank name. Use a server-accessible HTTP(S) video, image or SRT URL of at most 4096 characters without embedded credentials. Preserve signed query parameters and never change a URL extension based on the display name.

Optional collection_name is the full name of an existing, uniquely matched group and applies to the whole batch. Submit different groups separately. Omit it when unspecified; do not invent a group, send whitespace or claim a new group was created. Find an existing group with `list_collections`. The import tool does not create groups.

Send auto_ingest false for storage only, and true when content search or analysis is needed. The service defaults omission to true, so always send the choice explicitly. Tags, categories, product binding and collection_id are not creation fields.

Call `import_materials_from_urls` with the object above. For a local video, first upload it as described in [upload_info](upload_info.md) and use the returned object_url in this request. Import an external video URL or confirmed unregistered new output directly without uploading it again. Seedance generation is registered by the service: do not import it again even when no material ID was returned; follow [material resources](../resources/materials.md). The import service resolves platform share links; do not pay for a separate parsing call first. Uploading a reference alone does not request library storage. Follow [material resources](../resources/materials.md) for intent rules.

## Completion and recovery

Save the original import task_id without adding or removing a task- prefix. Use [get_material_import](get_material_import.md) ; ordinary generation-task status rules and the `task-` prefix do not apply.

The result carries the service's status: PENDING, RUNNING, SUCCESS, PARTIAL_SUCCESS or FAILED. Each successful item must have status IMPORTED and a real material_id. material_ids contains successful IDs only. Check the raw status and per-item records. See [URL imports and registration](extended-operations.md).

Keep successful items and failure reasons on partial success; do not import the entire batch again. Repeating a URL in a new request creates another import. Never repeat the import after an uncertain response: query the saved task ID and investigate acceptance when no ID exists. Journals store hashes and identifiers, not upload credentials or complete request URLs; retain resumable input/upload receipts separately in private production records.

Imported media and analysis have separate outcomes. Preserve imported material IDs even if analysis fails. For an explicit request to associate a product, use [product binding](../resources/products.md#linked-product-materials) after obtaining the actual material ID. Independent analysis triggers, permanent upload registration, manual tags/categories and changing an existing material's group are outside this import contract.

The service downloads supported video-extension URLs directly without link-parsing credits. Share URLs, extensionless URLs and m3u8 use link parsing under existing billing. Storage and analysis are not thereby established as free.
