'use strict'

const { VibbitError } = require('./upload')
const { long, validateTargets, validateFile } = require('./translation')

function check(valid, message) {
  if (!valid) throw new Error(message)
}

const timing =
  /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})[ \t]+-->[ \t]+(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})(?:[ \t]+.*)?$/
function milliseconds(match, i) {
  const hours = Number(match[i])
  check(hours <= 99999, 'SRT hours out of range')
  return hours * 3600000 + match[i + 1] * 60000 + match[i + 2] * 1000 + Number(match[i + 3])
}

function validateSrt(content) {
  check(typeof content === 'string' && !/[\0\uFFFD]/.test(content), 'Supply UTF-8 SRT text')
  const cues = content
    .trim()
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)
  check(cues.length <= 10000, 'SRT exceeds 10000 cues')
  for (const cue of cues) {
    const [index, time, ...lines] = cue.split('\n')
    const text = lines.join('\n')
    const match = timing.exec(time)
    check(
      /^\d+$/.test(index.trim()) &&
        match &&
        milliseconds(match, 1) < milliseconds(match, 5) &&
        text.trim() &&
        text.length <= 6000,
      'Invalid SRT cue or time range'
    )
  }
}

function validateSubtitles(input) {
  check(input.task_name.length <= 100, 'task_name exceeds 100 characters')
  check(input.files.length, 'Supply at least one SRT file')
  const names = new Set()
  for (const file of input.files) {
    check(
      Object.keys(file).every(k => ['name', 'content'].includes(k)),
      'Subtitle files accept only name and content'
    )
    check(
      typeof file.name === 'string' &&
        file.name.length <= 160 &&
        /^[^\\/\x00-\x1f\x7f]+\.srt$/i.test(file.name),
      'Use a .srt file name without directories'
    )
    const key = file.name.toLowerCase()
    check(!names.has(key), 'Duplicate SRT file name')
    names.add(key)
    validateSrt(file.content)
  }
  return { ...input, target_languages: validateTargets(input.target_languages, 'target_languages') }
}

function validateExtension(name, input) {
  switch (name) {
    case 'translate_subtitles':
      return validateSubtitles(input)
    case 'download_subtitle':
      check(/^task-[1-9]\d{0,18}$/.test(input.task_id), 'Use the complete subtitle task ID')
      long(input.task_id.slice(5), 'task_id')
      long(input.output_id, 'output_id')
      break
    case 'get_canvas_video':
      long(input.node_id, 'node_id')
      break
    case 'list_formula_industries':
    case 'list_viral_formulas':
      if (input.industry_id !== undefined)
        check(/^\d{4}(?:\d{2})?$/.test(input.industry_id), 'industry_id requires 4 or 6 digits')
      if (input.video_type !== undefined)
        check([1, 2].includes(input.video_type), 'video_type must be 1 or 2')
      if (input.page !== undefined) check(input.page >= 1, 'page starts at 1')
      if (input.page_size !== undefined)
        check(input.page_size >= 1 && input.page_size <= 100, 'page_size must be 1..100')
      break
    case 'recognize_speakers':
    case 'extract_subtitles':
      long(input.material_id, 'material_id')
      break
    case 'create_digital_human': {
      check(
        input.name.length <= 128 && !/[\\/\x00-\x1f\x7f]/.test(input.name),
        'Invalid avatar name'
      )
      if (input.request_idempotency_key !== undefined)
        check(input.request_idempotency_key.length <= 128, 'Idempotency key too long')
      const voice = input.selected_voice
      if (voice) {
        check(
          Object.keys(voice).length === 2 &&
            ['VOICE_CONFIG', 'DIGITAL_HUMAN'].includes(voice.source_type),
          'selected_voice requires source_type VOICE_CONFIG or DIGITAL_HUMAN and source_id'
        )
        long(voice.source_id, 'selected_voice.source_id')
      }
      break
    }
    case 'digital_human_broadcast':
      long(input.digital_human_id, 'digital_human_id')
      input.material_list?.forEach((file, i) => validateFile(file, 'material_list[' + i + ']'))
      break
    case 'register_material': {
      const url = new URL(input.object_url)
      check(
        !url.search &&
          !url.hash &&
          /^\/perm\/[^/]+\/\d{8}\/[^/]+\/[^/]+\.[a-z0-9]+$/i.test(url.pathname),
        'Use the original permanent upload URL from upload_info without query or fragment'
      )
      if (input.file_name !== undefined)
        check(
          input.file_name.length <= 255 && !/[\\/\x00-\x1f\x7f]/.test(input.file_name),
          'Invalid file_name'
        )
      break
    }
    case 'remove_subtitles':
      if (input.mode !== undefined)
        check(
          ['standard', 'enhanced'].includes(input.mode),
          'Choose standard or enhanced, or omit mode'
        )
      break
    case 'text_to_speech':
      check(
        (input.voice_id !== undefined) !== (input.reference_audio_material_id !== undefined),
        'Specify exactly one of voice_id or reference_audio_material_id'
      )
      if (input.reference_audio_material_id !== undefined)
        long(input.reference_audio_material_id, 'reference_audio_material_id')
      break
    case 'search_tiktok': {
      const normalized = { ...input }
      for (const [old, key] of [
        ['sortType', 'sort_type'],
        ['publishTime', 'publish_time'],
      ]) {
        if (input[old] !== undefined) {
          check(input[key] === undefined, 'Do not mix TikTok field aliases')
          normalized[key] = input[old]
          delete normalized[old]
        }
        if (normalized[key] !== undefined) check(normalized[key] >= 0, key + ' must be nonnegative')
      }
      if (input.region !== undefined)
        check(/^[A-Za-z]{2}$/.test(input.region), 'Use a two-letter TikTok region')
      if (input.offset !== undefined) check(input.offset >= 0, 'offset must be nonnegative')
      return normalized
    }
    case 'amazon_reviews':
      check(input.url || input.asin, 'Provide an Amazon product URL or ASIN')
      if (input.asin) check(/^[A-Za-z0-9]{1,20}$/.test(input.asin), 'Invalid ASIN')
      break
  }
  return input
}

function readResult(data, spec, input) {
  const output = { ok: true, status: 'COMPLETED', read_only: true, result: data }
  const invalid = () => {
    throw new VibbitError('protocol', 'Unexpected ' + spec.result_kind + ' response')
  }
  switch (spec.result_kind) {
    case 'formula':
      if (!Array.isArray(data?.items)) invalid()
      return output
    case 'quote':
      if (!Number.isSafeInteger(data?.estimated_points) || data.estimated_points < 0) invalid()
      return { ...output, estimated_points: data.estimated_points }
    case 'srt':
      try {
        validateSrt(data)
      } catch {
        invalid()
      }
      return { ...output, task_id: input.task_id, output_id: String(input.output_id) }
    case 'canvas':
      if (
        String(data?.task_id) !== String(input.node_id) ||
        data.task_info?.task_type !== 'CANVAS_VIDEO'
      )
        invalid()
      return undefined
  }
}

function subtitleResult(base, result) {
  const failed = ['FAILED', 'INSUFFICIENT_POINTS'].includes(base.status)
  if (!['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'INSUFFICIENT_POINTS'].includes(base.status))
    throw new VibbitError('protocol', 'Unexpected subtitle task status', base)
  const rows = result?.outputs ?? []
  if (!Array.isArray(rows) || (result?.task_id && result.task_id !== base.task_id)) {
    throw new VibbitError('protocol', 'Mismatched subtitle task response', base)
  }
  const ids = new Set()
  for (const row of rows) {
    if (!['PENDING', 'RUNNING', 'COMPLETED', 'FAILED'].includes(row?.status))
      throw new VibbitError('protocol', 'Unexpected subtitle output status', base)
    if (row.output_id != null) {
      try {
        long(row.output_id, 'output_id')
      } catch {
        throw new VibbitError('protocol', 'Invalid subtitle output ID', base)
      }
      if (ids.has(String(row.output_id)))
        throw new VibbitError('protocol', 'Duplicate subtitle output ID', base)
      ids.add(String(row.output_id))
    }
  }
  const downloads = rows
    .filter(row => row?.status === 'COMPLETED')
    .map(row => {
      if (!base.task_id || row.output_id == null)
        throw new VibbitError('protocol', 'Missing subtitle download identifiers', base)
      return {
        task_id: base.task_id,
        output_id: String(row.output_id),
        file_name: row.file_name,
        language: row.language,
      }
    })
  const failures = rows.filter(row => row?.status === 'FAILED')
  if (base.status === 'COMPLETED' && !downloads.length)
    throw new VibbitError('protocol', 'Missing completed subtitle outputs', base)
  const incomplete =
    failed ||
    failures.length > 0 ||
    (base.status === 'COMPLETED' &&
      (rows.length !== downloads.length ||
        (result?.total_count != null && result.total_count !== downloads.length)))
  return {
    ...base,
    result,
    downloads,
    failures,
    ok: !incomplete,
    ...(incomplete && downloads.length ? { partial_failure: true } : {}),
    delivery_kind: 'subtitles',
  }
}

module.exports = { validateExtension, readResult, subtitleResult }
