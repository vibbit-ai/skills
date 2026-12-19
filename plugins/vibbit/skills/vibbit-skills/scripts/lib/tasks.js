'use strict'

const fs = require('node:fs/promises')
const path = require('node:path')
const crypto = require('node:crypto')
const { VibbitError } = require('./client')
const { normalizeResponse, parseResult } = require('./results')
const { commands } = require('./registry')
const { readResult } = require('./openapi')
const { mergeProduct } = require('./products')
const { stringifyJson } = require('./json')
const { wireIntegers, canonicalTarget, withTranslationPackaging } = require('./translation')
const { translationAction, retryBaseline } = require('./translation-results')
const { normalizeImport, importTaskPath } = require('./material-import')
const { materialRequest } = require('./materials')
const { viralListPath, normalizeViralList, normalizeViralStructure, findViralStructure } = require('./viral-structures')
const { archiveRequest, retainImageArchive } = require('./image-archive')
const { checkSeparationMaterial } = require('./audio-separation')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
function submissionFile(submissionId, stateDir) {
  if (typeof submissionId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(submissionId)) {
    throw new VibbitError('input', 'submission-id must be 1..128 ASCII letters, digits, underscores or hyphens, starting with a letter or digit')
  }
  return path.resolve(stateDir || process.env.VIBBIT_STATE_DIR || '.vibbit/tasks', `submission-${submissionId}.json`)
}

function journalContext(record, file) {
  return { state_file: path.resolve(file), phase: record.phase,
    ...(record.submission_id ? { submission_id: record.submission_id } : {}),
    ...(record.request_id ? { request_id: record.request_id } : {}),
    ...(record.task_id ? { task_id: record.task_id } : {}),
    ...(record.structure_id ? { structure_id: record.structure_id } : {}),
  }
}

function noTaskId(record, file) {
  const message = record.phase === 'COMPLETED'
    ? 'This synchronous request completed without a task ID. Reuse the original output; repeating POST cannot recover it.'
    : record.phase === 'REJECTED'
      ? 'This submission was rejected. Resolve the original rejection before deciding on a new submission.'
      : 'No server task ID is recorded. Keep this submission ID and journal; investigate the original request instead of creating another submission.'
  return new VibbitError('cannot_resume', message, { ...journalContext(record, file),
    ambiguous: !['COMPLETED', 'REJECTED'].includes(record.phase),
  })
}

function mutationOutput(output, record) {
  if (!record?.mutation_outcome) return output
  const unknown = record.mutation_outcome === 'unknown'
  const verified = output.operation === 'resynthesize_language' && ['COMPLETED', 'FAILED'].includes(output.operation_status)
  if (record.mutation_outcome === 'rejected') return { ...output, ok: false, status: 'FAILED',
    mutation_outcome: 'rejected', operation_status: 'REJECTED', artifacts: [],
    ...((output.previous_artifacts || output.artifacts)?.length ? { previous_artifacts: output.previous_artifacts || output.artifacts } : {}),
    partial_failure: false, delivery_current: false,
    failures: [{ reason: 'The saved write was rejected. Querying the parent does not apply it; inspect the original rejection before a new operation.' }],
  }
  return { ...output, mutation_outcome: record.mutation_outcome,
    ...(unknown ? { write_acknowledged: false, ...(verified ? { operation_receipt_verified: true } : {
      ...(output.operation_status === 'ACKNOWLEDGED' ? { operation_status: 'UNKNOWN' } : {}),
      warnings: [...(output.warnings || []), 'The write outcome remains unknown; a generic GET does not prove the requested change was applied.'],
    }) } : {}),
  }
}

function journalOutput(output, record, file) {
  output = mutationOutput(output, record)
  return { ...output, state_file: path.resolve(file), command: record.command,
    ...(record.subtitle_packaging ? { subtitle_packaging: record.subtitle_packaging } : {}),
    ...(record.job_id && !output.job_id ? { job_id: record.job_id } : {}),
    ...(record.submission_id ? { submission_id: record.submission_id } : {}),
    ...(record.review_mode && !output.delivery_pending && ['PENDING', 'RUNNING'].includes(output.status)
      ? { review_context_required: true, review_visibility: output.review_visibility || 'unavailable' } : {}),
  }
}

async function reuseSubmission(client, file, expected) {
  let record
  try { record = await loadState(file, client.base) } catch (error) {
    if (error instanceof SyntaxError) throw new VibbitError('cannot_resume', 'The existing submission journal is incomplete or invalid. Preserve it and retry reading; do not repeat POST.', { state_file: file, submission_id: expected.submission_id, ambiguous: true })
    throw error
  }
  if (record.command !== expected.command || record.input_sha256 !== expected.input_sha256
    || (expected.operation && record.task_id !== expected.task_id)
    || (expected.submission_id && record.submission_id !== expected.submission_id)) {
    throw new VibbitError('input', 'This submission ID or state file already belongs to a different request. Keep it for recovery; use a new ID only for an intentionally new operation.', journalContext(record, file))
  }
  const id = record.structure_id ?? record.task_id
  if (!id) throw noTaskId(record, file)
  if (record.command === 'gen_image') {
    if (expected.image_archive_policy === 'skip') record.image_archive_policy = 'skip'
    if (expected.image_archive_request && Object.keys(expected.image_archive_request).length) record.image_archive_request = expected.image_archive_request
  }
  try {
    const output = await status(client, id, { ...commands[record.command], expected_targets: record.expected_targets, operation_context: record.operation_context,
      separation_model: record.separation_model,
      image_archive_policy: record.image_archive_policy, image_archive_request: record.image_archive_request }, undefined, file + '.source.json')
    record.phase = output.status
    if (output.job_id) record.job_id = output.job_id
    record.updated_at = new Date().toISOString()
    await persistOutcome(file, record)
    return { ...journalOutput(output, record, file), reused_submission: true }
  } catch (error) {
    if (error.kind === 'task_failed') {
      record.phase = error.status || 'FAILED'; record.updated_at = new Date().toISOString()
      await persistOutcome(file, record)
    }
    Object.assign(error, journalContext(record, file))
    throw error
  }
}

function isTranslationCreation(spec) {
  return spec.task_type === 'VIDEO_VOICE_OVER_TASK' && !spec.operation
}

function wireBody(spec, input, taskId, options) {
  return encodeBody(spec, isTranslationCreation(spec) ? withTranslationPackaging(input, options) : input, taskId)
}

function encodeBody(spec, input, taskId) {
  if (spec.defaults && input.model !== 'gemini-2.5-flash-image') input = { ...spec.defaults, ...input }
  if (spec.wire === 'translation_operation') return { task_type: spec.task_type, input_info: { input: { operation: spec.operation, task_id: taskId, ...wireIntegers(input) } } }
  if (spec.operation) return wireIntegers(input)
  if (spec.wire === 'native_object') return { task_type: spec.task_type, input_info: { input: spec.preserve_input_ids ? input : wireIntegers(input) } }
  const encoded = spec.wire === 'json_text_exact' ? stringifyJson(wireIntegers(input)) : JSON.stringify(input)
  // Legacy JSON text is accepted inside input_info.input; the InputInfo envelope must stay an object.
  return { task_type: spec.task_type, input_info: { input: encoded } }
}

async function save(file, record, exclusive = false) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
  const text = JSON.stringify(record, null, 2) + '\n'
  if (exclusive) return fs.writeFile(file, text, { flag: 'wx', mode: 0o600 })
  const temporary = `${file}.${crypto.randomUUID()}.tmp`
  await fs.writeFile(temporary, text, { flag: 'wx', mode: 0o600 })
  await fs.rename(temporary, file)
}

async function persistOutcome(file, record) {
  try { await save(file, record) } catch (error) {
    throw new VibbitError('journal', 'The request outcome could not be saved. Preserve the returned identifiers and investigate the original request; do not repeat the write.', {
      ...journalContext(record, file), code: error.code, ambiguous: true,
    })
  }
}

function taskPath(taskId) {
  if (typeof taskId !== 'string' || !/^task-[A-Za-z0-9_-]{1,160}$/.test(taskId)) throw new VibbitError('input', 'Expected a complete task-... ID returned by Vibbit')
  return `/tasks/${encodeURIComponent(taskId)}`
}

function requestSpec(spec, input, taskId, materials) {
  if (isTranslationCreation(spec)) {
    const selections = []
    const body = wireBody(spec, input, taskId, { materials, selections })
    return { method: 'POST', route: spec.endpoint || '/tasks', body,
      ...(selections.length ? { subtitle_packaging: selections } : {}) }
  }
  if (spec.result_kind === 'formula') {
    const query = new URLSearchParams(input).toString()
    return { method: 'GET', route: spec.endpoint + (query ? '?' + query : '') }
  }
  if (spec.result_kind === 'canvas') return { method: 'GET', route: '/tasks/' + input.node_id, body: { task_type: 'CANVAS_VIDEO' } }
  if (spec.result_kind === 'srt') return { method: 'GET', route: taskPath(input.task_id) + '/subtitle-outputs/' + input.output_id + '/download' }
  if (spec.result_kind === 'material') return materialRequest(spec, input)
  if (spec.result_kind === 'viral_structure' && spec.method === 'GET') return { method: 'GET', route: viralListPath(input) }
  if (spec.wire === 'resource') return { method: spec.method,
    route: spec.method === 'GET' ? importTaskPath(input.import_task_id) : spec.endpoint,
    body: spec.method === 'GET' ? undefined : input,
  }
  if (spec.operation && (typeof taskId !== 'string' || !/^task-\d+$/.test(taskId))) throw new VibbitError('input', 'Translation actions require the complete numeric task-... parent ID')
  const method = spec.method || 'POST'
  const route = spec.operation && spec.wire !== 'translation_operation' ? taskPath(taskId) + spec.suffix : '/tasks'
  return { method, route, body: method === 'GET' ? undefined : wireBody(spec, input, taskId) }
}

// Only query materials that actually need defaults. Dry runs and journal
// recovery stay offline with respect to source metadata.
async function resolveTranslationRequest(client, spec, request, input) {
  const pending = request.subtitle_packaging?.filter(item => item.source === 'material_pending')
  if (!pending?.length) return request
  const materials = new Map()
  for (const { item_index } of pending) {
    const id = String(input.items[item_index].material_id)
    if (materials.has(id)) continue
    const detail = await client.request('GET', '/materials/' + id)
    if (String(detail?.material_id) !== id || detail?.media_type !== 'VIDEO')
      throw new VibbitError('protocol', 'Cannot verify video material for items[' + item_index + ']. No translation sent.')
    materials.set(id, { width: detail.file_info?.width, height: detail.file_info?.height })
  }
  return requestSpec(spec, input, undefined, materials)
}

async function readTask(client, spec, request, input) {
  try {
    if (spec.result_kind === 'quote') request = await resolveTranslationRequest(client, spec, request, input)
    const data = await client.request(request.method, request.route, request.body)
    const special = readResult(data, spec, input)
    if (special) return request.subtitle_packaging ? { ...special, subtitle_packaging: request.subtitle_packaging } : special
    if (spec.result_kind === 'canvas') return { ...await normalizeResponse(data, spec), node_id: String(input.node_id), read_only: true }
    const output = spec.result_kind === 'viral_structure' ? normalizeViralList(data, input) : await normalizeResponse(data, spec)
    if (output.status !== 'COMPLETED') throw new VibbitError('protocol', 'Synchronous query did not return a completed result')
    return { ...output, read_only: true }
  } catch (error) {
    error.ambiguous = false
    error.read_only = true
    throw error
  }
}

async function submit(client, name, input, { stateFile, stateDir, submissionId, taskId, archiveImages = true, imageArchiveRequest = {}, onProgress = () => {} } = {}) {
  const spec = commands[name]
  if (spec.read_only) throw new VibbitError('input', 'Read-only commands do not use task submission or journals')
  if (name === 'gen_image') archiveRequest(imageArchiveRequest)
  if (stateFile !== undefined && (typeof stateFile !== 'string' || !stateFile.trim())) throw new VibbitError('input', 'state must be a nonempty file path')
  if (stateFile !== undefined && submissionId !== undefined) throw new VibbitError('input', 'Choose --state or --submission-id, not both')
  const localId = submissionId === undefined ? crypto.randomUUID() : submissionId
  const file = stateFile === undefined ? submissionFile(localId, stateDir) : path.resolve(stateFile)
  let request = requestSpec(spec, input, taskId)
  // Match the caller's original request, including pre-upgrade journals. Derived
  // templates and mutable library dimensions must never trigger another POST.
  const fingerprintBody = name === 'translate_video' ? encodeBody(spec, input, taskId) : request.body
  const reviewMode = spec.result_kind === 'translation' && (name === 'translate_video'
    ? !input.auto_translate
    : !['resynthesize_language', 'retry_sub_task'].includes(name) && (name === 'update_translation' || input.sub_task_id !== undefined))
  const record = {
    version: 1, command: name, task_type: spec.task_type, base_url: client.base,
    submission_id: localId,
    input_sha256: crypto.createHash('sha256').update(stringifyJson(fingerprintBody)).digest('hex'),
    ...(name === 'separate_audio' ? { separation_model: input.model ?? 2, material_id: String(input.material_id) } : {}),
    ...(name === 'gen_image' ? { image_archive_policy: archiveImages === false ? 'skip' : 'default', image_archive_request: imageArchiveRequest } : {}),
    ...(spec.operation ? { task_id: taskId, operation: spec.operation } : {}),
    ...(spec.wire === 'translation_operation' ? { operation_context: { operation: spec.operation, sub_task_id: String(input.sub_task_id),
      ...(input.target_language ? { target_language: input.target_language } : {}),
      ...(input.request_id ? { request_id: input.request_id } : {}) } } : {}),
    ...(name === 'translate_video' ? {
      expected_targets: input.items.map(v => ({
        ...(v.material_id !== undefined ? { material_id: String(v.material_id) }
          : { source_sha256: crypto.createHash('sha256').update(v.source_video.url).digest('hex') }),
        languages: [...new Set((v.target_languages || [input.target_language || 'zh-CN']).map(canonicalTarget))],
        ...(v.client_item_id ? { client_item_id_sha256: crypto.createHash('sha256').update(v.client_item_id).digest('hex') } : {}),
      })),
    } : {}),
    ...(spec.result_kind === 'translation' ? { review_mode: reviewMode } : {}),
    phase: 'SUBMITTING', created_at: new Date().toISOString(),
  }
  try { await save(file, record, true) } catch (error) {
    if (error.code !== 'EEXIST') throw error
    return reuseSubmission(client, file, { ...record, submission_id: submissionId })
  }
  onProgress(journalContext(record, file))
  let data, writeAttempted = false
  try {
    if (name === 'translate_video' && request.subtitle_packaging) {
      request = await resolveTranslationRequest(client, spec, request, input)
      record.subtitle_packaging = request.subtitle_packaging
      await persistOutcome(file, record)
    }
    if (name === 'update_product') {
      const before = await client.request('POST', '/tasks', wireBody(commands.get_product, { product_id: input.product_id }))
      if ((before.status && before.status !== 'COMPLETED')
        || (before.task_info?.task_type && before.task_info.task_type !== commands.get_product.task_type))
        throw new VibbitError('protocol', 'Could not verify the product detail response. No update sent.')
      const merged = mergeProduct(parseResult(before.task_result), input)
      request.body.input_info.input = wireIntegers(merged)
    }
    if (name === 'separate_audio') {
      checkSeparationMaterial(await client.request('GET', '/materials/' + encodeURIComponent(String(input.material_id))), input.material_id)
    }
    if (name === 'retry_sub_task') {
      const before = await status(client, taskId, spec)
      record.operation_context.retry_baseline = retryBaseline(before.result, record.operation_context)
      await persistOutcome(file, record)
    }
    writeAttempted = true
    data = await client.request(request.method, request.route, request.body)
    if (spec.operation && data.task_id && data.task_id !== taskId) throw new VibbitError('protocol', 'Action response has a different task_id', { task_id: taskId, ambiguous: true })
  } catch (error) {
    if (!writeAttempted) {
      error.ambiguous = false
      // A failed preflight response is never the receipt of a new write.
      delete error.task_id
    }
    if (spec.result_kind === 'material_import' && error.kind === 'api' && error.code === 404) error.ambiguous = false
    record.task_id = taskId || error.task_id
    record.request_id = error.request_id
    if (spec.operation) record.mutation_outcome = error.ambiguous === false ? 'rejected' : 'unknown'
    record.phase = spec.operation ? (error.ambiguous === false ? 'REJECTED' : 'MUTATION_UNKNOWN') : error.task_id ? 'ACKNOWLEDGED' : error.ambiguous === false ? 'REJECTED' : 'SUBMIT_UNKNOWN'
    record.updated_at = new Date().toISOString()
    await persistOutcome(file, record)
    Object.assign(error, journalContext(record, file))
    throw error
  }
  // Record the server ID before decoding results, so a schema error can still be recovered by GET.
  if (spec.operation) data = { ...data, task_id: taskId }
  if (spec.result_kind === 'viral_structure') {
    if (data.id !== undefined) record.structure_id = String(data.id)
  } else record.task_id = data.task_id
  record.request_id = data.request_id
  if (spec.operation) record.mutation_outcome = 'acknowledged'
  if (name === 'retry_sub_task') record.operation_context.retry_acknowledged = true
  // Synchronous handlers intentionally return no task_id; their result is the
  // terminal response, so the journal must not label a successful call unknown.
  record.phase = record.task_id || record.structure_id ? 'ACKNOWLEDGED' : spec.mode === 'sync' ? 'COMPLETED' : 'SUBMIT_UNKNOWN'
  await persistOutcome(file, record)
  onProgress(journalContext(record, file))
  try {
    let output = spec.result_kind === 'material_import' ? normalizeImport(data, { allowAccepted: true })
      : spec.result_kind === 'viral_structure' ? normalizeViralStructure(data) : spec.wire === 'translation_operation'
      ? await status(client, taskId, { ...spec, operation_context: record.operation_context }, undefined, file + '.source.json')
      : await normalizeResponse(data, { ...spec, separation_model: record.separation_model, expected_targets: record.expected_targets, image_archive_policy: record.image_archive_policy }, file + '.source.json')
    output = await retainImageArchive(output, { client, file: file + '.images.json', request: record.image_archive_request })
    if (spec.result_kind === 'product' && input.product_id !== undefined
      && output.product_id !== undefined && output.product_id !== String(input.product_id)) {
      throw new VibbitError('protocol', 'Returned product ID differs from the requested product; do not repeat the write', { request_id: data.request_id })
    }
    if (input.material_id !== undefined && output.material_id !== undefined && output.material_id !== String(input.material_id)) {
      throw new VibbitError('protocol', 'Returned material ID differs from the requested material; do not repeat the write', { request_id: data.request_id })
    }
    if (output.status !== 'COMPLETED' && !output.task_id && !output.structure_id) throw new VibbitError('protocol', 'Submission is missing its recovery ID; do not resubmit', { request_id: data.request_id, ambiguous: true })
    record.phase = output.status
    if (output.job_id) record.job_id = output.job_id
    record.updated_at = new Date().toISOString()
    // Results and temporary upload credentials deliberately stay out of the journal.
    await persistOutcome(file, record)
    return journalOutput(output, record, file)
  } catch (error) {
    if (error.kind === 'task_failed') {
      record.phase = error.status || 'FAILED'; record.updated_at = new Date().toISOString()
      await persistOutcome(file, record)
    }
    Object.assign(error, journalContext(record, file))
    throw error
  }
}

async function status(client, taskId, spec = {}, budgetMs, sourceFile) {
  const deadline = typeof budgetMs === 'number' ? Date.now() + budgetMs : undefined
  if (spec.result_kind === 'viral_structure') return findViralStructure(client, taskId, budgetMs)
  if (spec.result_kind === 'material_import') {
    const data = await client.request('GET', importTaskPath(taskId), undefined, budgetMs)
    if (data.task_id !== taskId) throw new VibbitError('protocol', 'Returned material import task ID differs from the requested ID', { task_id: taskId })
    return normalizeImport(data)
  }
  const data = await client.request('GET', taskPath(taskId), undefined, budgetMs)
  if (data.task_id && data.task_id !== taskId) throw new VibbitError('protocol', 'Returned task_id differs from the requested task_id', { task_id: taskId })
  const taskType = data.task_info?.task_type
  const taskSpec = !taskType || taskType === spec.task_type ? spec
    : Object.values(commands).find(command => command.task_type === taskType) || spec
  const recordPath = sourceFile || path.resolve(process.env.VIBBIT_STATE_DIR || '.vibbit/tasks',
    'source-' + crypto.createHash('sha256').update(client.base + '\n' + taskId).digest('hex') + '.json')
  let output = await normalizeResponse({ ...data, task_id: taskId }, { ...taskSpec, expected_targets: spec.expected_targets,
    separation_model: spec.separation_model,
    image_archive_policy: spec.image_archive_policy }, recordPath)
  output = await retainImageArchive(output, { client, file: recordPath.replace(/\.source\.json$/, '') + '.images.json',
    request: spec.image_archive_request, budgetMs: deadline === undefined ? undefined : Math.max(0, deadline - Date.now()) })
  const { target_retry_active, ...action } = translationAction(output, spec.operation_context)
  if (target_retry_active && spec.operation_context?.operation === 'retry_sub_task') spec.operation_context.retry_observed_active = true
  return action
}

async function wait(client, taskId, { spec = {}, timeoutMs = 50000, intervalMs = 5000, stateFile, archiveImages, imageArchiveRequest, onProgress = () => {}, now = Date.now, delay = sleep } = {}) {
  if (intervalMs < 5000) throw new VibbitError('input', 'Polling interval must be at least 5 seconds')
  if (!(timeoutMs > 0 && timeoutMs <= 3600000)) throw new VibbitError('input', 'Wait timeout must be between 1 ms and one hour')
  const initialRecord = stateFile ? await loadState(stateFile, client.base) : undefined
  if (initialRecord?.expected_targets) spec = { ...spec, expected_targets: initialRecord.expected_targets }
  if (initialRecord?.operation_context) spec = { ...spec, operation_context: initialRecord.operation_context }
  if (initialRecord?.separation_model !== undefined) spec = { ...spec, separation_model: initialRecord.separation_model }
  if (initialRecord?.image_archive_policy) spec = { ...spec, image_archive_policy: initialRecord.image_archive_policy,
    image_archive_request: initialRecord.image_archive_request }
  if (archiveImages === false) spec = { ...spec, image_archive_policy: 'skip' }
  if (imageArchiveRequest !== undefined) spec = { ...spec, image_archive_request: archiveRequest(imageArchiveRequest) }
  const identity = spec.result_kind === 'viral_structure' ? { structure_id: taskId } : { task_id: taskId }
  const deadline = now() + timeoutMs
  let last
  let minimumInterval = spec.min_poll_ms || 10000
  while (now() < deadline) {
    try {
      last = await status(client, taskId, spec, deadline - now(), stateFile ? stateFile + '.source.json' : undefined)
      if (initialRecord?.submission_id) last.submission_id = initialRecord.submission_id
      if (initialRecord?.subtitle_packaging) last.subtitle_packaging = initialRecord.subtitle_packaging
      last = mutationOutput(last, initialRecord)
      const known = last.task_type && Object.values(commands).find(s => s.task_type === last.task_type)
      if (known) minimumInterval = known.min_poll_ms
      if (stateFile) {
        const record = await loadState(stateFile, client.base)
        record.phase = last.status
        if (spec.operation_context?.retry_observed_active && record.operation_context) record.operation_context.retry_observed_active = true
        if (last.job_id) record.job_id = last.job_id
        else if (record.job_id) last.job_id = record.job_id
        if (record.command === 'gen_image') {
          if (archiveImages === false) record.image_archive_policy = 'skip'
          if (imageArchiveRequest !== undefined) record.image_archive_request = imageArchiveRequest
        }
        record.updated_at = new Date().toISOString()
        await persistOutcome(stateFile, record)
      }
      onProgress({ ...identity, status: last.status, ...(last.progress_percent !== undefined ? { progress_percent: last.progress_percent } : {}) })
      if (initialRecord?.review_mode && !last.delivery_pending && ['PENDING', 'RUNNING'].includes(last.status)) return {
        ...last,
        state_file: path.resolve(stateFile),
        review_context_required: true,
        review_visibility: last.review_visibility || 'unavailable',
      }
      if (['COMPLETED', 'FAILED', 'INSUFFICIENT_POINTS'].includes(last.status)) return { ...last, ...(stateFile ? { state_file: path.resolve(stateFile) } : {}) }
    } catch (error) {
      if (identity.structure_id) error.structure_id ||= taskId
      else error.task_id ||= taskId
      if (stateFile) error.state_file = path.resolve(stateFile)
      if (initialRecord?.submission_id) error.submission_id = initialRecord.submission_id
      if (error.kind === 'task_failed' && stateFile) {
        const record = await loadState(stateFile, client.base)
        record.phase = error.status || 'FAILED'; record.updated_at = new Date().toISOString()
        await persistOutcome(stateFile, record)
      }
      const retryableRead = error.kind === 'transport' || error.http_status === 429 || error.http_status >= 500 || [1006, 500].includes(error.code)
      if (!retryableRead) throw error
      onProgress({ ...identity, status: 'QUERY_RETRY', code: error.code })
      const backoff = Math.max(intervalMs, minimumInterval, (error.retry_after_seconds || 0) * 1000)
      await delay(Math.min(backoff, Math.max(0, deadline - now())))
      continue
    }
    await delay(Math.min(Math.max(intervalMs, minimumInterval), Math.max(0, deadline - now())))
  }
  const retainLast = ['material_import', 'viral_structure'].includes(spec.result_kind) || last?.delivery_pending
    || spec.operation_context?.operation === 'retry_sub_task'
  return { ...(retainLast ? last : {}), ok: true, ...identity, status: last?.status || 'UNKNOWN', wait_timed_out: true, ...(initialRecord?.subtitle_packaging ? { subtitle_packaging: initialRecord.subtitle_packaging } : {}), ...(initialRecord?.submission_id ? { submission_id: initialRecord.submission_id } : {}), ...(initialRecord?.mutation_outcome ? { mutation_outcome: initialRecord.mutation_outcome } : {}), ...(stateFile ? { state_file: path.resolve(stateFile) } : {}) }
}

async function loadState(file, base) {
  const record = JSON.parse(await fs.readFile(file, 'utf8'))
  if (record?.version !== 1 || !Object.hasOwn(commands, record.command)) throw new VibbitError('input', 'Unrecognized task journal')
  if (record.base_url !== base) throw new VibbitError('configuration', 'Journal belongs to a different API environment; use its original VIBBIT_BASE_URL')
  return record
}

async function listLocalTasks(base, { command, since, limit = '20' }) {
  if (command && !Object.hasOwn(commands, command)) throw new VibbitError('input', 'Unknown task command')
  if (!/^[1-9]\d*$/.test(limit) || Number(limit) > 100) throw new VibbitError('input', '--limit must be an integer from 1 to 100')
  const sinceTime = since ? Date.parse(since) : -Infinity
  if (since && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(since) || !Number.isFinite(sinceTime))) {
    throw new VibbitError('input', '--since needs an ISO timestamp with a time zone')
  }
  const directory = path.resolve(process.env.VIBBIT_STATE_DIR || '.vibbit/tasks')
  const files = await fs.readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  const results = []
  for (const entry of files) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue
    const file = path.join(directory, entry.name)
    let record
    try {
      const info = await fs.lstat(file)
      if (!info.isFile() || info.size > 1024 * 1024) continue
      record = await loadState(file, base)
    } catch (error) {
      if (error instanceof SyntaxError || ['input', 'configuration'].includes(error.kind) || error.code === 'ENOENT') continue
      throw error
    }
    const { command: name, created_at, updated_at, phase, task_id, structure_id } = record
    const time = Date.parse(created_at)
    if ((command && command !== name) || !Number.isFinite(time) || time < sinceTime) continue
    results.push({ command: name, created_at, updated_at, phase, task_id, structure_id, state_file: file })
  }
  results.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || a.state_file.localeCompare(b.state_file))
  return { ok: true, scope: 'local', directory, total: results.length, tasks: results.slice(0, Number(limit)) }
}

async function resume(client, file, options = {}) {
  const record = await loadState(file, client.base)
  const id = record.structure_id ?? record.task_id
  if (!id) throw noTaskId(record, file)
  return wait(client, id, { ...options, spec: commands[record.command], stateFile: file })
}

module.exports = { wireBody, requestSpec, readTask, submit, status, wait, resume, loadState, submissionFile, listLocalTasks }
