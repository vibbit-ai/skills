# Approve the current storyboard: confirm_translation

Task type: `VIDEO_VOICE_OVER_TASK`. Mode: `mutation`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/515938897e0)

Requires actual reviewed storyboard context. Omitted sub_task_id confirms the whole batch, so omit it only when the user asked to approve every video.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `task_id` | string (`task-` plus digits) | Yes |
| `sub_task_id` | id | No |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "task_id": "task-2100065567327711231",
  "sub_task_id": "2100065567327711232"
}
~~~

## Call

Call the Vibbit connector tool `confirm_video_storyboard` with the fields above. Its result is returned directly; there is no local client, request file or journal.

Pass the parent `task_id` (`task-` plus digits) and optionally `sub_task_id`. Omit `sub_task_id` to approve the whole batch.



[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)

## Approval scope

Approve the current server storyboard, not supplied storyboard text, translation, or voice settings. Query actual STORYBOARD_REVIEW content first, including associated video and phase; use the user's existing authorization.

For one item, pass its actual sub_task_id. The numeric example above is a placeholder. To approve the batch:

Call `confirm_video_storyboard` with only `task_id` to approve the batch, or with `task_id` and `sub_task_id` for one video. Never mix the two intents in one call.

STORYBOARD_REVIEW is required. Approving all participants starts RENDERING and voice/composition work; one-item approval may only save its review status. Repeated approval in RENDERING/COMPLETED is documented as idempotent for this operation, not all POSTs; uncertain writes are still not automatically repeated.

Use the new returned operation record to continue after batch approval. The original creation record's review_mode is not rewritten. RUNNING without review details does not identify a particular stage.

The public schema marks sub_task_id required while its prose allows omission for batch approval; the connector follows the prose. See [translation](translate_video.md).
