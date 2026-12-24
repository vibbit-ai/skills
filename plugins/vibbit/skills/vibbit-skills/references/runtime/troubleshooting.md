# Troubleshooting

Read the error text a connector tool returns: the Vibbit business code, the HTTP status and the message. Explain the impact and next step without exposing keys, full requests or upload credentials.

| Signal | Action |
| --- | --- |
| Authorization needed, HTTP 401 | The user must authorize the connector again. See [connector](connector.md), then continue the original step |
| HTTP 403 | The account or workspace is not allowed to do this, or the task belongs to someone else. Do not retry with other settings |
| Code 1000 | Fix the specific parameter or media problem and keep the user's intent |
| Code 1001 or an invalid task type | The task type is not available here; do not try invented types |
| Code 1006 or HTTP 429 | Slow down. Back off on reads; never repeat a submission automatically |
| Code 1007 | Credits are insufficient. Keep finished results, tell the user to add credits, and continue the unfinished step afterward |
| Code 1008 | Check the specific quota; buying credits may not resolve it |
| Code 1200 | Verify the ID and the workspace; a missing task does not authorize a replacement |
| Business code is not 200 | A failure, even if some data came back |
| Timeout or server error on a submission | It may have been accepted. Do not resubmit; say the outcome is uncertain and check the next related read |
| `COMPLETED` without a result, or an unknown status | Keep the IDs and report a problem; do not guess |
| `FAILED` | Report the real cause and IDs; do not claim a refund |
| `INSUFFICIENT_POINTS` | Terminal: stop polling, keep the record and let the user resolve the balance |
| The tool is not offered by the host | The connector is not connected or loaded. See [connector](connector.md) |

Subtitle removal can damage scene details. Compare the source and the output; keep the original and its ID when quality fails, and do not automatically pay for another attempt.

Example: "The task is still processing. I kept its ID so we can keep checking." For uncertainty: "The request may have been accepted. I will not send it again until I have checked."

[Task lifecycle](task-lifecycle.md) · [Connector](connector.md)


## Reads, service errors and stalled tasks

- Search matches only COMPLETED analysis with indexed text. An empty search does not establish absence. On a bare error retain the tool, time and available trace ID. Check the name or ID in the library. Never cycle through keywords to diagnose a service failure.
- Inspect the business code even when HTTP is 200. For a synchronous 500 from TikTok, Google short video, Reddit, Amazon or 1688 research, mark that source unavailable for this run. Do not infer a permission or quota issue, change the request to resubmit, or present unrelated web results as connector data. Keep successful sections and cite their actual sources.
- For FAILED, including SPEAKER_ASR, stop even if the message suggests retrying. Preserve the receipt, reported reason and available error code. Do not invent a cause. For unchanged progress, including 10%, respect the polling budget and return the original ID for later status checks. Never submit a second job automatically.
