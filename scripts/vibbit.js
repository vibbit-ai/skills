#!/usr/bin/env node
'use strict'

const fs = require('node:fs/promises')
const { commands, models } = require('./lib/registry')
const { validate } = require('./lib/schemas')
const { redact, redactValue, VibbitError } = require('./lib/client')
const tasks = require('./lib/tasks')
const { probeLocal } = require('./lib/media')
const { parseJson, stringifyJson } = require('./lib/json')
const { displayBody } = require('./lib/translation')
const { previewUrl } = require('./lib/preview')
const { uploadLocalFile, validateReferenceAudioFile, summarizeInstructions } = require('./lib/upload')
const defaultConnection = require('./cli/standard')
const { archiveRequest } = require('./lib/image-archive')
const { readMaterials } = require('./lib/materials')
const { sourceVideoRecovery } = require('./lib/translation-results')
const { separationModels } = require('./lib/audio-separation')

const booleanFlags = new Set(['dry-run', 'wait', 'all', 'all-items', 'allow-legacy', 'allow-known-issue', 'help', 'open', 'check', 'no-open', 'no-archive', 'preview'])
const valueFlags = new Set(['input', 'state', 'submission-id', 'task-id', 'command', 'timeout-seconds', 'poll-seconds', 'file',
  'prompt', 'model', 'size', 'ref-url', 'url', 'video-url', 'sub-tasks', 'region', 'site', 'lang', 'archive-name', 'archive-group', 'profile', 'trim-output', 'since', 'limit', 'out'])

function parseArgs(argv) {
  const [command = 'help', ...tokens] = argv
  const flags = {}
  for (let i = 0; i < tokens.length; i++) {
    const name = tokens[i].replace(/^--/, '')
    if (!tokens[i].startsWith('--') || (!booleanFlags.has(name) && !valueFlags.has(name))) throw new VibbitError('input', `Unknown option: ${tokens[i]}`)
    if (Object.hasOwn(flags, name)) throw new VibbitError('input', `Duplicate option: --${name}`)
    if (booleanFlags.has(name)) flags[name] = true
    else {
      if (tokens[i + 1] === undefined || tokens[i + 1] === '' || tokens[i + 1].startsWith('--')) throw new VibbitError('input', `--${name} needs a nonempty value`)
      flags[name] = tokens[++i]
    }
  }
  return { command, flags }
}

async function readInput(file) {
  let raw
  if (file === '-') {
    const chunks = []
    let length = 0
    for await (const chunk of process.stdin) {
      length += chunk.length
      if (length > 1024 * 1024) throw new VibbitError('input', 'Input JSON exceeds 1 MB')
      chunks.push(chunk)
    }
    raw = Buffer.concat(chunks).toString('utf8')
  } else {
    const stat = await fs.stat(file)
    if (!stat.isFile() || stat.size > 1024 * 1024) throw new VibbitError('input', 'Input must be a regular JSON file of at most 1 MB')
    raw = await fs.readFile(file, 'utf8')
  }
  try { return parseJson(raw) } catch { throw new VibbitError('input', 'Input is not valid JSON') }
}

function inlineInput(command, flags) {
  const result = {}
  const map = {
    gen_image: { prompt: 'prompt', model: 'model', size: 'size', 'ref-url': 'reference_image_urls' },
    parse_url: { url: 'url' },
    transcribe_audio: { url: 'url' },
    breakdown: { 'video-url': 'video_url', 'sub-tasks': 'sub_tasks' },
    remove_subtitles: { 'video-url': 'video_url' },
  }[command] || {}
  const inlineNames = ['prompt', 'model', 'size', 'ref-url', 'url', 'video-url', 'sub-tasks']
  for (const key of inlineNames) {
    if (flags[key] === undefined) continue
    if (!map[key]) throw new VibbitError('input', `--${key} does not apply to ${command}; use --input with the documented fields`)
    result[map[key]] = key === 'sub-tasks'
      ? flags[key].split(',').map(x => x.trim()).filter(Boolean)
      : key === 'ref-url' ? [flags[key]] : flags[key]
  }
  return result
}

function seconds(value, fallback, minimum, maximum) {
  if (value === undefined) return fallback * 1000
  const number = Number(value)
  if (!Number.isFinite(number) || number < minimum || number > maximum) throw new VibbitError('input', `Time option must be ${minimum}..${maximum} seconds`)
  return number * 1000
}

const help = {
  usage: 'node scripts/vibbit.js COMMAND --input payload.json [--dry-run | --wait] [--state journal.json | --submission-id STABLE_LOCAL_ID]; upload_info --file LOCAL_PATH [--input payload.json]',
  commands: Object.keys(commands),
  utilities: {
    capabilities: '[--all] (offline registry; no account-level discovery)',
    describe: '--command NAME (input fields, examples and execution requirements)',
    health: 'authenticated GET /health',
    ...defaultConnection.utilities,
    status: '--task-id ID [--model SEPARATION_MODEL]', wait: '--task-id ID [--model SEPARATION_MODEL] [--timeout-seconds 50] [--poll-seconds 5]',
    resume: '(--state FILE | --submission-id ID) [--timeout-seconds 50] (local journal lookup, then GET only; never resubmits)',
    list_local_tasks: '[--command NAME] [--since ISO_TIMESTAMP] [--limit 20] (local journals for the selected API environment)',
    probe: '--file LOCAL_PATH [--profile seedance-2.5-image|audio-reference] [--trim-output NEW_WAV] (local inspection. With audio-reference, trim a sample over 30 seconds with ffmpeg and check the result)',
    preview_url: '--url IMAGE_URL (offline preview address mapping; preserves the original URL)',
    upload_info: '--file LOCAL_PATH [--input request.json] (gets MATERIAL_UPLOAD credentials and uploads the file)',
    upload_reference_audio: '--task-id ID [--file LOCAL_MP3] (task-scoped upload; returns a reference URL without binding or generating speech)',
  },
  ...defaultConnection.environment,
  compatibility: 'gen_image defaults to gpt-image-2.5-sunburst. --allow-known-issue applies only to commands marked known_issue. Dry-run does not submit a task.',
  submission_recovery: 'Keep one submission-id per operation and the same VIBBIT_STATE_DIR. Repeating it reuses the local journal and only queries an existing task ID. It is not sent as a server idempotency key; a lost response without a recorded task ID still needs acceptance verification.',
  image_archiving: 'Generated images default to private pending-library records; a reported material ID is verified through GET material detail. --archive-name and --archive-group record requested metadata only, not cloud changes. --no-archive skips new image archival work. These flags apply to gen_image and image task status/wait/resume. Use register_material after permanent upload or import_material_urls for external images.',
  exit_codes: { 0: 'success or accepted task', 1: 'API, task, transport or protocol error', 2: 'input or configuration error', 3: 'wait deadline reached; task may continue', 4: 'submission uncertainty / cannot resume without ID', 5: 'partial result failure' },
}

// Export only the fields needed to form requests and interpret the command.
function describeCommand(spec) {
  const keys = ['task_type', 'documentation_url', 'operation', 'preview', 'method', 'endpoint', 'suffix', 'mode', 'wire', 'status',
    'fields', 'required', 'example', 'read_only', 'material_operation', 'result_kind', 'min_poll_ms', 'defaults', 'models', 'requires_opt_in', 'note']
  return Object.fromEntries(keys.filter(key => Object.hasOwn(spec, key)).map(key => [key, spec[key]]))
}

async function execute(argv, context, connection) {
  if (argv[0] === 'auth' && connection.auth) return connection.auth(argv, parseArgs, context)
  const { command, flags } = parseArgs(argv)
  context.command = command
  if (flags.out && command === 'download_subtitle' && !/\.srt$/i.test(flags.out))
    throw new VibbitError('input', 'Choose a .srt output path')
  if (flags.out && command !== 'download_subtitle') throw new VibbitError('input', '--out applies only to download_subtitle')
  if (flags.preview && !commands[command]?.preview) throw new VibbitError('input', '--preview applies only to preview endpoints')
  if (['help', '-h', '--help'].includes(command) || flags.help) return help
  const archiveFlags = ['no-archive', 'archive-name', 'archive-group']
  const hasArchiveFlags = archiveFlags.some(key => Object.hasOwn(flags, key))
  if (hasArchiveFlags && !['gen_image', 'status', 'wait', 'resume'].includes(command)) throw new VibbitError('input', 'Image archive flags apply only to gen_image and image task queries')
  if (flags['no-archive'] && (flags['archive-name'] || flags['archive-group'])) throw new VibbitError('input', 'Choose --no-archive or archive metadata, not both')
  let imageArchiveRequest
  if (flags['archive-name'] || flags['archive-group']) {
    try { imageArchiveRequest = archiveRequest({ ...(flags['archive-name'] ? { name: flags['archive-name'] } : {}),
      ...(flags['archive-group'] ? { collection_name: flags['archive-group'] } : {}) }) } catch (error) { throw new VibbitError('input', error.message) }
  }
  const utilityFlags = {
    capabilities: ['all'], describe: ['command'], probe: ['file', 'profile', 'trim-output'], preview_url: ['url'], health: [],
    status: ['task-id', 'model', ...archiveFlags], wait: ['task-id', 'model', 'timeout-seconds', 'poll-seconds', ...archiveFlags],
    resume: ['state', 'submission-id', 'timeout-seconds', 'poll-seconds', ...archiveFlags],
    list_local_tasks: ['command', 'since', 'limit'],
    ...connection.flags,
  }[command]
  if (utilityFlags) for (const key of Object.keys(flags)) {
    if (!utilityFlags.includes(key) && !['region', 'site'].includes(key)) throw new VibbitError('input', `--${key} does not apply to ${command}`)
  }
  if (command === 'capabilities') return {
    account_verified: false,
    commands: Object.entries(commands).filter(([, s]) => flags.all || s.status === 'documented' || (s.status === 'legacy' && s.requires_opt_in === false)).map(([name, s]) => ({ name, task_type: s.task_type, ...(s.operation ? { operation: s.operation } : {}), status: s.status, mode: s.mode, requires_opt_in: s.status === 'known_issue' || (s.status === 'legacy' && s.requires_opt_in !== false) })),
  }
  if (command === 'describe') {
    if (!commands[flags.command]) throw new VibbitError('input', 'describe requires --command with a registered command name')
    return { command: flags.command, ...describeCommand(commands[flags.command]), ...(flags.command === 'seedance' ? { models } : {}),
      ...(flags.command === 'separate_audio' ? { models: separationModels } : {}) }
  }
  if (command === 'probe') {
    if (!flags.file) throw new VibbitError('input', 'probe requires --file')
    return probeLocal(flags.file, { profile: flags.profile, trimOutput: flags['trim-output'] })
  }
  if (flags.profile) throw new VibbitError('input', '--profile applies only to probe')
  if (flags['trim-output']) throw new VibbitError('input', '--trim-output applies only to probe')
  if (command === 'preview_url') {
    let url
    try { url = new URL(flags.url) } catch { throw new VibbitError('input', 'preview_url requires --url with an HTTP(S) image URL') }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new VibbitError('input', 'preview_url requires an HTTP(S) URL without embedded credentials')
    const preview = previewUrl(flags.url)
    return { ok: true, url: flags.url, preview_url: preview, converted: preview !== flags.url }
  }
  if (flags.file && !['upload_info', 'upload_reference_audio', 'translate_subtitles'].includes(command)) throw new VibbitError('input', '--file applies only to upload_info, upload_reference_audio, translate_subtitles or probe')
  if (flags['no-open']) throw new VibbitError('input', '--no-open applies only to auth login')
  if (command !== 'list_local_tasks' && (flags.since || flags.limit)) throw new VibbitError('input', '--since and --limit apply only to list_local_tasks')
  const account = await connection.resolveAccount({ region: flags.region, site: flags.site })
  const base = account.base
  context.base = base
  if (command === 'list_local_tasks') return tasks.listLocalTasks(base, flags)
  const clientFor = options => connection.clientFor(account, options, context)
  if (Object.hasOwn(connection.flags, command))
    return connection.handle(command, flags, account, clientFor, context, seconds)
  if (flags.open || flags.lang || flags.check) throw new VibbitError('input', 'Unsupported authentication option')
  const onProgress = info => process.stderr.write(JSON.stringify(info) + '\n')
  let separationModel
  if (['status', 'wait'].includes(command) && flags.model !== undefined) {
    if (!/^(?:[1-9]|10|1[2-9]|2[01])$/.test(flags.model)) throw new VibbitError('input', '--model requires a separation model: 1..10 or 12..21')
    separationModel = Number(flags.model)
  }
  const waitOptions = {
    timeoutMs: seconds(flags['timeout-seconds'], 50, 1, 3600),
    intervalMs: seconds(flags['poll-seconds'], 5, 5, 3600), onProgress,
    ...(flags['no-archive'] ? { archiveImages: false } : {}),
    ...(imageArchiveRequest ? { imageArchiveRequest } : {}),
    ...(separationModel !== undefined ? { spec: { separation_model: separationModel } } : {}),
  }
  if (command === 'health') return { ok: true, result: await (await clientFor()).request('GET', '/health') }
  if (command === 'status') return tasks.status(await clientFor(), flags['task-id'], {
    separation_model: separationModel,
    ...(flags['no-archive'] ? { image_archive_policy: 'skip' } : {}), image_archive_request: imageArchiveRequest,
  })
  if (command === 'wait') return tasks.wait(await clientFor(), flags['task-id'], waitOptions)
  if (command === 'resume') {
    if (!!flags.state === !!flags['submission-id']) throw new VibbitError('input', 'resume requires either --state or --submission-id')
    const file = flags.state || tasks.submissionFile(flags['submission-id'])
    return tasks.resume(await clientFor(), file, waitOptions)
  }
  if (!commands[command]) throw new VibbitError('input', 'Unknown command; run help or capabilities --all')
  if (flags['all-items'] && command !== 'confirm_translation') throw new VibbitError('input', '--all-items applies only to confirm_translation')
  if (flags['task-id'] && !commands[command].operation) throw new VibbitError('input', '--task-id applies to actions or task queries, not new submissions')
  const inline = inlineInput(command, flags)
  if (flags.input && Object.keys(inline).length) throw new VibbitError('input', 'Use either --input or inline fields; mixing could override user input')
  let input = flags.input
    ? await readInput(flags.input)
    : command === 'upload_info' && flags.file ? { is_temporary: false } : inline
  if (command === 'translate_subtitles' && flags.file) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.hasOwn(input, 'files'))
      throw new VibbitError('input', 'Use --file with task_name and target_languages only, or include files in JSON')
    const stat = await fs.stat(flags.file)
    if (!stat.isFile() || stat.size > 1024 * 1024 || !/\.srt$/i.test(flags.file))
      throw new VibbitError('input', 'Choose a regular UTF-8 .srt file of at most 1 MB')
    input.files = [{ name: require('node:path').basename(flags.file), content: await fs.readFile(flags.file, 'utf8') }]
  }
  let checked
  try { checked = validate(command, input) } catch (error) { throw new VibbitError('input', error.message) }
  const { spec, warnings } = checked
  if (spec.preview && !flags['dry-run'] && !flags.preview)
    throw new VibbitError('input', 'This endpoint requires a supporting deployment and explicit --preview')
  input = checked.input
  if (spec.read_only) {
    for (const key of ['wait', 'state', 'submission-id', 'poll-seconds']) if (flags[key] !== undefined) throw new VibbitError('input', `--${key} does not apply to synchronous ${spec.result_kind === 'material' ? 'material reads' : 'queries'}`)
  }
  if (command === 'get_material_import') {
    for (const key of ['state', 'submission-id']) if (flags[key]) throw new VibbitError('input', `--${key} does not apply to a read-only import query; use resume for an existing journal`)
  }
  if (command === 'upload_reference_audio') {
    for (const key of ['wait', 'state', 'submission-id']) if (flags[key]) throw new VibbitError('input', `--${key} does not apply to a reference audio upload signature`)
    if (flags.file) await validateReferenceAudioFile(flags.file)
  }
  if (command === 'confirm_translation') {
    if (input.sub_task_id === undefined && !flags['all-items']) throw new VibbitError('input', 'Choose a sub_task_id or explicitly use --all-items to confirm the entire batch')
    if (input.sub_task_id !== undefined && flags['all-items']) throw new VibbitError('input', 'Use a sub_task_id or --all-items, never both')
  }
  const request = tasks.requestSpec(spec, input, flags['task-id'])
  const timeoutDefault = spec.request_timeout_seconds ?? (spec.read_only ? (command === 'search_materials' ? 120 : 30) : undefined)
  const requestTimeoutMs = timeoutDefault === undefined ? undefined : seconds(flags['timeout-seconds'], timeoutDefault, 1, 3600)
  if (flags.state && flags['submission-id']) throw new VibbitError('input', 'Choose --state or --submission-id, not both')
  if (flags['submission-id']) tasks.submissionFile(flags['submission-id'])
  if (flags['dry-run']) return { ok: true, dry_run: true, command, status: spec.status, method: request.method, endpoint: `${base}${request.route}`, ...(request.body !== undefined ? { body: displayBody(request.body) } : {}), ...(requestTimeoutMs !== undefined ? { request_timeout_seconds: requestTimeoutMs / 1000 } : {}), ...(flags['submission-id'] ? { submission_id: flags['submission-id'] } : {}), ...(request.subtitle_packaging ? { subtitle_packaging: request.subtitle_packaging } : {}), ...(['translation', 'quote'].includes(spec.result_kind) ? { body_json: stringifyJson(request.body) } : {}), ...(command === 'gen_image' ? { image_archive_policy: flags['no-archive'] ? 'skip' : 'default', image_archive_request: imageArchiveRequest } : {}), warnings }
  if (spec.status === 'legacy' && spec.requires_opt_in !== false && !flags['allow-legacy']) throw new VibbitError('configuration', 'Legacy contract is disabled by default. Read the capability reference and use --allow-legacy only for an account known to support it.')
  if (spec.status === 'known_issue' && !flags['allow-known-issue']) throw new VibbitError('configuration', 'This API has a recorded support issue. Read the resource reference before using --allow-known-issue for a deliberate verification.')
  const client = await clientFor(requestTimeoutMs === undefined ? {} : { timeoutMs: requestTimeoutMs })
  if (spec.read_only) {
    const output = spec.result_kind === 'material' ? await readMaterials(client, spec, input) : await tasks.readTask(client, spec, request, input)
    if (command === 'download_subtitle' && flags.out) {
      await fs.writeFile(flags.out, output.result, { flag: 'wx', mode: 0o600 })
      return { ...output, result: { file: flags.out }, command, warnings }
    }
    return { ...output, command, request_timeout_seconds: requestTimeoutMs / 1000, warnings }
  }
  if (command === 'get_material_import') return flags.wait
    ? tasks.wait(client, input.import_task_id, { ...waitOptions, spec })
    : tasks.status(client, input.import_task_id, spec)
  if (command === 'upload_reference_audio') {
    const signature = await client.request(request.method, request.route)
    if (!signature || typeof signature.host !== 'string') throw new VibbitError('protocol', 'Reference audio signature is missing the OSS host')
    if (!flags.file) return { ok: true, command, task_id: flags['task-id'], upload_instructions: summarizeInstructions(signature), file_required_for_upload: true }
    const uploaded = await uploadLocalFile(flags.file, signature, { referenceAudio: true })
    return { ...uploaded, command, task_id: flags['task-id'], reference_audio_url: uploaded.object_url, voice_binding_saved: false, speech_generated: false, warnings }
  }
  const submitted = await tasks.submit(client, command, input, { stateFile: flags.state, submissionId: flags['submission-id'], taskId: flags['task-id'],
    archiveImages: !flags['no-archive'], imageArchiveRequest, onProgress })
  if (command === 'upload_info' && flags.file) {
    if (!submitted.result || typeof submitted.result !== 'object' || Array.isArray(submitted.result)) {
      throw new VibbitError('protocol', 'MATERIAL_UPLOAD did not return upload instructions')
    }
    const uploaded = await uploadLocalFile(flags.file, submitted.result)
    return { ...uploaded, command, submission_id: submitted.submission_id, state_file: submitted.state_file, request_id: submitted.request_id, warnings: [...(submitted.warnings || []), ...warnings] }
  }
  if (flags.wait && !submitted.review_context_required && !['COMPLETED', 'FAILED', 'INSUFFICIENT_POINTS'].includes(submitted.status)) {
    const waited = await tasks.wait(client, submitted.structure_id ?? submitted.task_id, { ...waitOptions, stateFile: submitted.state_file, spec })
    return { ...waited, warnings: [...(waited.warnings || []), ...warnings] }
  }
  return { ...submitted, warnings: [...(submitted.warnings || []), ...warnings] }
}

async function main(argv, connection = defaultConnection) {
  const context = {}
  try {
    const output = await execute(argv, context, connection)
    const action = connection.recoveryAction?.(output, context.base)
    const sourceRecovery = (context.command === 'translate_video' || output.delivery_kind === 'translation' || output.task_type === 'VIDEO_VOICE_OVER_TASK') && sourceVideoRecovery(output)
    return redactValue({ ...output, ...(action ? { account_action: action } : {}), ...(sourceRecovery ? { source_video_recovery: sourceRecovery } : {}) }, context.key)
  } catch (error) {
    error.message = redact(error.message, context.key)
    error.account_action = connection.recoveryAction?.(error, context.base)
    if (context.command === 'translate_video') error.source_video_recovery = sourceVideoRecovery(error)
    throw error
  }
}

async function run(connection = defaultConnection) {
  const key = connection.redactionKey?.() || ''
  try {
    const output = await main(process.argv.slice(2), connection)
    process.stdout.write(redact(JSON.stringify(output, null, 2), key) + '\n')
    process.exitCode = output.wait_timed_out ? 3 : output.partial_failure ? 5 : output.ok === false ? 1 : 0
  } catch (error) {
    const kind = error.kind || (['ENOENT', 'EEXIST', 'EACCES'].includes(error.code) ? 'configuration' : 'input')
    const output = { ok: false, error: { kind, message: error.message,
      ...Object.fromEntries(['code', 'http_status', 'submission_id', 'request_id', 'task_id', 'structure_id', 'status', 'state_file', 'phase', 'ambiguous', 'read_only', 'account_action', 'source_video_recovery'].filter(k => error[k] !== undefined).map(k => [k, error[k]])),
    } }
    process.stdout.write(redact(JSON.stringify(output, null, 2), key) + '\n')
    process.exitCode = error.ambiguous || kind === 'cannot_resume' ? 4 : ['input', 'configuration', 'authentication_required'].includes(kind) ? 2 : 1
  }
}

if (require.main === module) run()
module.exports = { main, parseArgs, run }
