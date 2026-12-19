# Query a material import: get_material_import

Use `get_material_import_task` with the original import ID. This is read-only.

```json
{"task_id": "2100065567327711232"}
```

Use the actual returned import ID, not this example. No request body or mandatory task- prefix is used.

Call the connector tool `get_material_import_task` with `task_id`. One call is one query; poll at least 5 seconds apart and keep following the original task after a long wait without asking the user to continue.

| status | Meaning |
| --- | --- |
| PENDING / RUNNING | Queued or importing |
| SUCCESS | All imported |
| PARTIAL_SUCCESS | Some imported; keep the imported items and report the failed ones |
| FAILED | All failed; report each item failure |

The raw items array contains index, source_url, status, available material_id/name/analysis_status, warnings and failure details. WAITING_PERMIT means waiting for processing capacity, not proven insufficient credits. Accept unfamiliar failure codes and show actual failure_reason.

Waiting covers import completion only. If auto_ingest=true and downstream work needs analysis, continue read-only queries of each item's analysis_status. Only COMPLETED with actual analysis content supports content retrieval. Stop on FAILED/CANCELLED. With auto_ingest=false do not wait for analysis to start by itself. Report imported and analyzing separately; never create a second import just because analysis is pending.
