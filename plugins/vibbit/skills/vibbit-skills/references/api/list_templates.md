# Packaging templates: list_templates

Task type: `VIDEO_PACKING_TEMPLATE_LIST`. Mode: `sync`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/513300738e0)

Query the list directly and use returned detail; template application must match the destination operation.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required | Usage |
| --- | --- | --- | --- |
| `business_type` | string | No | Exact business category; use `mixed_cut` for ordinary packaging matching the current translation page; omit to search all categories |
| `template_type` | string | No | Exact template type; video editor templates use `video-editor` |
| `scope` | string | No | `common` public, `tenant` team shared, or `private` current user's personal templates; omission includes all visible scopes |
| `keyword` | text | No | Fuzzy template-name search; omission or an empty string leaves names unfiltered |
| `page` | integer | No | Request pages start at 1; default 1 |
| `size` | integer | No | Default 10; 1–100 items per page |

Query ordinary translation packaging templates visible to the current account:

~~~json
{
  "business_type": "mixed_cut",
  "template_type": "video-editor",
  "page": 1,
  "size": 100
}
~~~

Omit `scope` unless the user restricts it, so team and personal templates remain discoverable. Do not send the undefined value `scope: "all"`. `scrolling_subtitle` is a separate business category, not the default for ordinary translation packaging. Use the relevant actual category for other workflows; do not force `mixed_cut` onto every template query.

The raw API returns a JSON-encoded string at `data.task_result.result`. Decode that string once, then read its content, totalElements and totalPages fields. The MCP does not decode this inner string for you. Follow `totalPages` when listing all templates or building a complete candidate set; the first page is not the whole library. An unparseable response is an error, not evidence of zero templates.

If a user-named template is missing from this category, omit `business_type` while retaining `template_type: "video-editor"` and the name filter to search all visible categories. Check the actual configuration against the destination operation. See [translation template selection](../resources/packaging-templates.md#translation-template-selection) for selection and application.

## Call

Call the connector tool `submit_task_data` with `task_type: "VIDEO_PACKING_TEMPLATE_LIST"` and the fields above as `input` (a JSON object, not a JSON string). Synchronous types return the result in the response; asynchronous types return a `task_id` for `get_task_status`.


Use returned detail directly; when only an ID or incomplete detail is available, query [get_template](get_template.md).

[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)
