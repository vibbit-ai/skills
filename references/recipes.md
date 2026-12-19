# Local video and subtitle tools

Set S to the directory containing SKILL.md and use private absolute paths outside the installation for inputs and new outputs. These Node.js tools do not submit tasks. Use the [client](runtime/api-client.md) for any authorized online work. Replace all sample assets, dimensions and timings with real ones.

## Prepare ad openings

Copy the [manifest](../examples/variants.json). Keep a shared product image, facts and constraints. Give each opening a distinct ID, evidence and one change. Use a fresh revision. Run `node "$S/scripts/variants.js" --input "$MANIFEST" "$NEW_DIR"`. Review index.json. Only new rows yield requests. Keep receipts for accepted, failed and uncertain rows. Check each candidate with `seedance --input FILE --dry-run` and submit only the authorized versions.

## Clip an interview

Use a [cut list](../examples/cuts.json) with verified source URL, duration, display dimensions, complete sentences and original second-based times. Include cues when requested. Run `node "$S/scripts/cut-clips.js" --input "$PLAN" "$NEW_DIR"`. Check the rebased timing in each clip. Run `node "$S/scripts/vibbit.js" compose --input "$NEW_DIR/clip-01.json" --dry-run` for each planned request. Only a successful render and review establish delivery.

## Check and merge SRT files

If one language is missing see [standalone subtitle translation](api/extended-operations.md). Reuse a translated file if already available. Check that cue numbers, count and times agree. Review differences against the source before merging.

~~~sh
node "$S/scripts/check-subtitles.js" "$ORIGINAL" "$TRANSLATED" &&
  node "$S/scripts/captions.js" merge --source "$ORIGINAL" --translation "$TRANSLATED" --out "$BILINGUAL"
~~~

Deliver the SRT if that is the requested result. For burned-in captions, adapt the [single-clip layout](../examples/compose.json). Supply the real URL, dimensions, full source duration, zero in-point and one enabled non-scrolling subtitle style. Run `node "$S/scripts/captions.js" compose --source "$BILINGUAL" --base "$BASE" --out "$REQUEST"`. Validate the resulting compose input. Inspect the rendered lines, speech timing and occlusion.

## Reuse a completed video

Run `node "$S/scripts/video-settings.js" --input "$STATUS"` with a complete, successful Seedance status receipt. Report only recorded values. Recover missing inputs from the original submission when available. The summary is not a generation request. A query ends here.
