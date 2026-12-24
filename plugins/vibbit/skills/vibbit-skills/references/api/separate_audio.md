# Audio separation: separate_audio

Separate a library AUDIO or VIDEO material into reusable WAV tracks. This is distinct from ASR and arbitrary speaker diarization; model 10 targets musical duets.

[Create](https://vibbit.apifox.cn/533904466e0) · [Query and model/stem table](https://vibbit.apifox.cn/533904556e0)

## Preflight and submit

Read `get_material` for the exact current-workspace material ID. Require media_type AUDIO or VIDEO and a server-reported `file_info.duration` greater than zero and at most 1800 seconds. Missing/invalid duration prevents submission. Uploading a file is not library registration. The public import tool accepts videos, not audio; for external audio without a registration operation, reuse a library audio material or explain the limitation.

Call `submit_task` with this shape, using the real material ID and an explicit integer model (default 2):

```json
{"task_type":"AUDIO_SEPARATION_TASK","input":{"material_id":"2100065567327711232","model":2}}
```

The MCP constructs `input_info.input` as a native object. Model numbers are 1–10 and 12–21, excluding 11. The creation page retains old 2–9 wording; use the expanded query table. A rejection does not authorize changing the model and repeating a paid submission.

Save the original input/model and returned task ID as described in [task lifecycle](../runtime/task-lifecycle.md). Poll `get_task_status` for progress; use `open_audio_tracks` to display completed tracks. Space reads at least 10 seconds apart, with at most five account-wide separation jobs. RUNNING includes extraction, transfer and settlement and can last several minutes. Each accepted submission is independently billed; the documented price is 10 points per started minute, subject to actual service billing. Never resubmit to refresh progress or downloads.

## Results and model context

| Model | Exact stems / purpose |
| --- | --- |
| 2–9 | Legacy `vocal_audio_url` and `background_audio_url`; default 2 |
| 1 | `vocals / drums / bass / guitar / piano / other` |
| 10 | Duet `male / female` |
| 12, 13 | `aspiration / other` |
| 14, 18 | `noreverb / reverb` |
| 15, 16 | `dry / other` |
| 17 | `dry / no dry` |
| 19 | `no drum-bass / drum-bass` |
| 20 | `kick / snare / toms / hh / ride / crash` |
| 21 | `vocals / instrumental`: backing vocals and the part without backing vocals |

Require COMPLETED before decoding the JSON string at `task_result.result`. Preserve spaces and match by stem, never array order. `vocals` means main vocals for model 1 and backing vocals for model 21. The model comes from the original submission, not a guess from output names.

When local execution is available, save the task data or full MCP tool result from the read you already made as a private JSON file, then normalize both result layouts using the bundled local helper:

```bash
node "$VIBBIT_SKILL_DIR/scripts/audio-result.js" --input /absolute/private/result.json --state /absolute/private/task.json
```

Alternatively supply `--task-id ORIGINAL_TASK_ID --model ORIGINAL_MODEL` instead of `--state`. The helper validates task/type/status and exact stems; it makes no network request and never creates a task. It emits `tracks` and audio `artifacts` for local continuation. These fields are helper output, not extra fields returned by the MCP service.

Signed links expire: query the original task to refresh them, download needed tracks promptly and preserve source/track mapping. Vibbit automatically saves the output tracks to the material library. See [audio preview](../runtime/audio-tracks.md) for current host capability. Use selected real audio for ASR/captions, avatar video, dubbing or independent audio tracks. Follow [mixcut](../workflows/semantic-mixcut.md) for timing/gain checks, cloud composition and [Jianying drafts](../workflows/jianying-draft.md). Review sound quality separately from task status.
