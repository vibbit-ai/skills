# Save translated text: update_translation

Task type: `VIDEO_VOICE_OVER_TASK`. Mode: `mutation`; actual behavior and account access depend on the response.

[API reference](https://vibbit.apifox.cn/515712723e0)

Requires real review context. Saves text only and clears previous audio/render checkpoints; never approves review.

## Inputs

Workflow fields and minimum requirements follow; the server may impose additional checks.

| Field | Type | Required |
| --- | --- | --- |
| `task_id` | string (`task-` plus digits) | Yes |
| `sub_task_id` | id | Yes |
| `target_language` | string | Yes |
| `segments` | objects | Yes |

Replace example URLs/IDs with real accessible assets and resources before submitting.

~~~json
{
  "task_id": "task-2100065567327711231",
  "sub_task_id": "2100065567327711232",
  "target_language": "en",
  "segments": [
    {
      "from": 0,
      "to": 2.4,
      "translated_text": "Hello."
    }
  ]
}
~~~

## Call

Call the Vibbit connector tool `update_video_translation` with the fields above. Its result is returned directly; there is no local client, request file or journal.

Use the connector arguments directly without an input_info wrapper.



[Task lifecycle](../runtime/task-lifecycle.md) · [Troubleshooting](../runtime/troubleshooting.md)

## Review requirements

Query the original task first and obtain actual review content in TRANSLATION_REVIEW or STORYBOARD_REVIEW. Do not infer a review stage from RUNNING or invent IDs. Follow existing user authorization.

Example IDs are placeholders. Parent IDs must be complete task-<digits>; sub_task_id must be a positive long belonging to that parent. target_language must be selected for that video, nonempty, and at most 32 characters.

segments must contain 1-1000 objects with from >= 0, to > from (seconds), and nonempty translated_text. Optional fields: id (stable ASR segment ID), source_text, confidence, speaker_id, confirmed, audio_url, audio_duration, over_duration, audio_group_id, audio_fingerprint, lip_sync, lip_sync_video_url. Historical lip_sync_video_url is not a delivered-media replacement field. Provide only real existing values; do not invent confidence/speakers or add historical audio fields unnecessarily.

Saving clears old audio, group/fingerprint, and render checkpoints. The MCP tool does not accept a top-level `confirmed` field. Segment confirmed does not approve review. This operation neither starts rendering nor changes templates.

Uncertain write responses must not be replayed; reading the parent does not prove the edit succeeded. Verify actual task state. After a definite save, query review/phase again before [storyboard approval](confirm_translation.md). See [translation inputs](translate_video.md).
