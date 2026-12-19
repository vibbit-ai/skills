# Bounded comic image concurrency

For an authorized multi-page comic with adopted shared references and page text, use the [comic workflow](../workflows/novel-comic.md) and keep a few page images running at once instead of waiting for each one. The default is **3 unfinished image tasks**. This is a working rule for you, not a service quota or a speed guarantee. Other workflows keep their own batch rules.

## Fix references before independent pages

Reuse reviewed character, setting and style references. For a new work, generate one representative final page, inspect it and include it in delivery before expanding the rest. Do not create an extra test page or ask for confirmation for every batch. Reuse suitable adopted references and pages when available.

Only include independent pages whose references, storyboards and exact text are ready. Story order alone is not a dependency: pages that share fixed references need not form a chain. If a page really needs an earlier generated page, wait for it, review it and obtain its real URL first. Never remove necessary references or invent future output URLs to start a page early.

Keep the selected model, the authorized count and the existing 1K defaults. Each page is its own generation.

## Run

Submit a page with `submit_task_data` and `task_type: "AIGC_IMAGE_GENERATION"` (see [gen_image](../api/gen_image.md)), keep its `task_id`, and read it with `get_task_status`. Keep up to 3 submitted pages unfinished, and when one finishes start the next ready page, with at most 6 new pages per round. Never resubmit a page whose task is still running or whose submission outcome is uncertain; read the task first.

The Agent reviews completed pages and continues without asking per batch. Pause new submissions if a problem shared by several pages appears, such as a wrong character or style, and fix the shared cause before spending more.

Report the real completed, failed and running counts, and keep each page's task ID so a failed page can be redone alone.
