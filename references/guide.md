## Load only what the task needs

For translation quotes, standalone SRT translation and downloads, speaker recognition, avatar creation, broadcast sessions, material registration, industry formulas or canvas videos, read [specialized operations](api/extended-operations.md).

If installation fails or the installed copy cannot load, follow [installation fallback](runtime/api-client.md#installation-fallback) to continue the authorized Vibbit installation through a marketplace supported by the current platform.

Installation guidance or opening the local client with a known editing Job ID follows [desktop draft handoff](workflows/jianying-draft.md) without signing in. Check authentication when online queries or generation are needed.

Local saving, listing, or filtering of script templates, talent, and scenes uses the [creative library](workflows/creative-library.md) without signing in. Authenticate when online parsing, transcription, or generation is needed. Saving a video as a script template ends with saving, rather than starting production automatically.

Start with this file. Select one entry, then load only the API, resource, or model guide it needs. Installed references need not all enter context.

### Existing work and revisions

| Goal | Read |
| --- | --- |
| Task ID, cloud progress, timeout | [Task lifecycle](runtime/task-lifecycle.md), then the original workflow |
| Server-side task notifications or callback integration | [Webhooks](runtime/webhooks.md), retaining task-query fallback |
| Review or revise an existing video | [Video review](capabilities/analysis/video-review.md) |
| Continue local work, adopt assets, inspect change impact | [Projects and execution](contracts/production-plan.md); use existing records without forcing a project on simple tasks |

### Workflows and creative methods

| Goal | Read |
| --- | --- |
| Save adopted scripts, extract new templates from videos, retain talent/scenes, or select saved entries for new-product variants | [Creative library and reuse](workflows/creative-library.md) |
| Try, create, continue, or revise talking-head/digital-human videos | [Talking-head videos](workflows/oral-broadcast.md) |
| Create a short drama, continue an episode, revise characters/shots | [Short dramas](workflows/short-drama.md) |
| Adapt a novel, story, or script into comic pages or a vertical comic; continue chapters or revise a page | [Novel-to-comic adaptation](workflows/novel-comic.md) |
| Replace source facial features/hair with a selected person, or correct an unchanged old face | [Facial identity replacement](workflows/face-identity-replacement.md): establish the target appearance, remove competing source identity, then generate and compare |
| Preserve an actual source video's shots/actions while replacing selected entities, optionally translating afterward | [Precise element replacement](workflows/one-to-one-remake.md) |
| Borrow a reference's structure while rewriting speech or redesigning demonstrations for the user's product | [Reference adaptation](workflows/reference-remake.md) |
| Build a product ad kit, find creative references for a selected product, choose a concept before production, or preview the stages | [Ecommerce ad production](workflows/ad-studio.md), with images, music, speech, video, and optional cards |
| Find product opportunities, evaluate candidates, combine reviews and supply research | [Product research](workflows/product-research.md) |
| Turn a product link, library item, or supplied facts into ecommerce main images, lifestyle images, feature graphics, or ad images | [Product marketing images](workflows/product-marketing-image.md) |
| Create product ads, showcases, or demonstrations from a link, such as an ad for US customers | [Product marketing videos](workflows/product-video.md) |
| Develop a goal into a concept or script | [Creative direction](creation/creative-direction.md), then the relevant workflow |
| Understand a reference's audiovisual relationships or motion | [Reference analysis](creation/reference-analysis.md) |
| Organize recordings, translate audio, find spoken passages, add visuals to original audio, or use a spoken creative brief | [Audio content workflows](workflows/audio-content.md) |
| Bind captions, graphics, or sound to speech, including after speed changes | [Scripts and timing](creation/script-and-timing.md) |

### Generation and production

| Goal | Read |
| --- | --- |
| Text/image/first-last-frame/multiple-reference video | [Video generation](capabilities/generation/video-generation.md) |
| Images with or without references | [Image generation](capabilities/generation/image-generation.md) |
| Speech, music, effects, or combined audio with up to 3 references | [Audio generation](capabilities/generation/audio-generation.md) |
| Separate vocals, accompaniment, instruments, breaths or reverb; preview and choose stems | [Audio separation](api/separate_audio.md) |
| Browse platform voices or speak fixed copy in a selected voice | [Voices and text to speech](resources/voices.md) |
| Browse cloud viral structures or save an analyzed reference video | [Viral structures](resources/viral-structures.md) |
| Avatar-only video using library audio, a file, or an audio URL | [Digital-human video](capabilities/generation/digital-human-video.md) |
| Explicitly create or clone a reusable digital human | [Digital-human creation](capabilities/generation/digital-human-creation.md) |
| Acquire share links, YouTube or other platform videos for translation, transcription or creation | [Shared external video acquisition](runtime/external-video.md), using native parsing or yt-dlp as appropriate |
| Analyze video structure or identify music | [Video breakdown](capabilities/analysis/video-breakdown.md) |
| Dub a video, translate subtitles over source audio, review a translation, or revise one language | [Video translation](capabilities/processing/video-translation.md) |
| Remove subtitles | [Subtitle removal](capabilities/processing/subtitle-removal.md) |
| Transcribe audio/video, check speech, export TXT/SRT/VTT, or obtain caption timing (ASR) | [Speech transcription](capabilities/analysis/speech-transcription.md) |
| Correct, segment, wrap, or add captions | [Subtitle processing](capabilities/processing/subtitle-addition.md) |
| Edit or extend a video | [Video editing](capabilities/processing/video-segment-edit.md) |
| Join, trim, mix, or subtitle media | [Production route](workflows/hybrid-video.md), cloud by default; [local composition](capabilities/processing/local-composition.md) for an explicit local choice |
| Animated graphics, programmatic or template-based video | [Programmatic video](capabilities/generation/programmatic-video.md) |
| Select an existing animation/video template | [Render templates](resources/render-templates.md) |
| Choose local production, cloud editing, or both | [Hybrid production](workflows/hybrid-video.md) |
| Save a Jianying draft, install or open the Jisi desktop client | [Desktop draft handoff](workflows/jianying-draft.md) and verified editing Job ID |
| Library mixcuts, learning reference editing, reusable mixcut templates, original sound/avatar/narration orchestration | [Agent semantic mixcut](workflows/semantic-mixcut.md): Agent selection, cloud editing by default |
| Library B-roll, avatar inserts, charts, or transparent overlays | [B-roll production](workflows/broll-production.md) |
| Vibbit cloud tracks, packaging, captions | [Media composition](capabilities/processing/media-composition.md) |
| Generate and assemble storyboard shots | [Storyboard production](workflows/storyboard-video.md) |
| Localize or batch-produce | [Localization](workflows/video-localization.md) / [Batches](workflows/batch-production.md) |

### Platforms, models, and resources

| Goal | Read |
| --- | --- |
| Meta/Facebook/Instagram ad strategy, audience, hooks, storyboards, roles, keyframes, or localization | [Meta methods](platforms/meta/index.md), then the relevant module |
| Platform-specific or cross-platform methods | [Platform index](platforms/index.md) |
| Model selection or input differences | [Model index](models/index.md), or the selected model directly |
| Search videos, visually similar products, suppliers, or reviews | [Resource catalog](catalog.md#resources) |
| Find library images, audio or video by collection/name/tags/content, read clips, restore references, or save videos and check imports | [Material library and reuse](resources/materials.md) |
| Query or manage products, parse product links, or find or manage linked product materials | [Product library and creative inputs](resources/products.md) |
| Query avatars, voices, templates, or capability scope | [Module catalog](catalog.md) |

Before calling Vibbit, read [API client](runtime/api-client.md), then authentication and task recording as directed. Read [media inputs](runtime/media-inputs.md) for upload/probing and [troubleshooting](runtime/troubleshooting.md) for failures.

Video translation preserves original voices by default. Only use global or speaker-specific replacements for an explicit user request, following [voice intent and scope](capabilities/processing/video-translation.md#voice-intent-and-scope). Explain affected videos, languages and speakers before submission; detected single-voice audio does not authorize replacement.

For reference audio, pass the `object_url` returned by `upload_info --file` directly in `reference_audio_urls`; library registration is unnecessary. Existing material IDs remain supported. See the [audio API](api/generate_audio.md).

When account connection, personal avatar creation, or insufficient credits needs user action, read [account continuation](runtime/account-continuation.md). Preserve progress, provide a real entry, and continue the unfinished stage on return.

Workflows connect existing inputs to deliverables. Product marketing reuses library facts and actual reference images for images/videos. Capabilities execute individual operations; resources query or manage objects through supported operations. Reference adaptation may use talking-head or short-drama production without repeating planning. Precise replacement hands the adopted video to translation. Existing audio and a selected avatar can go directly to generation.

For an actual Vibbit analysis, resource query, or production task, check [authentication](runtime/authentication.md) early. Reuse credentials already verified for the same account/environment. If disconnected, follow the installed authentication guide, verify the connection and resume the original task. Do not switch to other tools to bypass authorization. Discussion, capability explanations, dry runs, and explicitly requested local-only work need no setup. After configuration, use existing media inspection and local composition tools as production requires.

External engines have separately installed official skills. Load only the selected engine and necessary modules from the [engine index](engines/index.md).

