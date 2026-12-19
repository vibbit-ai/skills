# Preview and choose separated tracks

Use the audio component attached to `open_audio_tracks` in the OAuth service. If this tool is not exposed, use the tracks in the task result without a card. Query the original completed AUDIO_SEPARATION_TASK, preserving its actual submitted model. If it is no longer remembered by the server, include that model in `ui:{"action":"open","model":21}`. See [interactive resources](interactive-resources.md) for the common display, selection and fallback flow.

The existing audio component supports listening, downloading and selecting multiple exact stems. Selection re-reads the same task to refresh signed URLs and returns its original task ID, model and real selected tracks. For an explicit refresh, reopen `open_audio_tracks` on that task; never submit separation again for a download. Model 10 is for musical duets, and model 21 vocals denotes backing vocals.

Continue the already authorized ASR, dubbing, avatar or editing workflow with verified selected audio. Preview and selection do not authorize additional production. Where cards are unavailable, use actual track names/files and the [local result helper](../api/separate_audio.md).
