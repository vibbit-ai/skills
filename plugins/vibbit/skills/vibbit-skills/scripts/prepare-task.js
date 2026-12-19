'use strict'

// Local only. The host owns OAuth and executes exactly one selected MCP tool.
const fs = require('node:fs')
const path = require('node:path')
const { parseJson } = require('./lib/json')
const { validate } = require('./lib/schemas')
const { withTranslationPackaging } = require('./lib/translation')

const operations = new Set([
  'recognize_speakers',
  'translate_subtitles',
  'create_digital_human',
  'digital_human_broadcast',
  'register_material',
  'import_material_urls',
  'text_to_speech',
  'translate_video',
  'seedance',
  'compose',
])

function prepare(name, data, dimensions) {
  if (!operations.has(name)) throw new Error('Unsupported plugin operation')
  if (dimensions !== undefined && name !== 'translate_video')
    throw new Error('Only translate_video accepts --dimensions')
  const { spec, input } = validate(name, data)
  if (name === 'import_material_urls') {
    if (
      input.collection_name?.trim().length > 100 ||
      input.items.some(item => item.name?.length > 200)
    )
      throw new Error('Use up to 100 characters for collection_name and 200 for item names')
    return { tool: 'import_materials_from_urls', args: { auto_ingest: false, ...input } }
  }
  if (!spec.task_type || spec.preview) throw new Error('No stable MCP task type')
  const selections = []
  let body = input
  if (name === 'translate_video') {
    const materials = new Map()
    if (dimensions !== undefined) {
      if (!dimensions || Array.isArray(dimensions) || typeof dimensions !== 'object')
        throw new Error('Supply dimensions by exact material ID')
      for (const [id, size] of Object.entries(dimensions)) {
        if (
          !/^[1-9]\d*$/.test(id) ||
          ![size?.width, size?.height].every(x => Number.isSafeInteger(x) && x > 0)
        )
          throw new Error('Expected measured width and height for each material ID')
        materials.set(id, size)
      }
    }
    body = withTranslationPackaging(input, { materials, selections })
    if (selections.some(item => item.source === 'material_pending'))
      throw new Error('Read get_material and pass --dimensions or choose the template explicitly')
    validate(name, body)
  }
  return { tool: 'submit_task_data', args: { task_type: spec.task_type, input: body }, selections }
}

function read(file) {
  return parseJson(fs.readFileSync(file, 'utf8'))
}

function main([name, ...argv]) {
  if (name === '--help')
    return {
      usage:
        'OPERATION --input INPUT.json --out NEW.json [--file SOURCE.srt ...] [--dimensions SIZES.json]',
      operations: [...operations],
      submitted: false,
    }
  const files = []
  const options = new Map()
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i]
    const value = argv[i + 1]
    if (!value || value.startsWith('--')) throw new Error('Missing option value')
    if (flag === '--file' && name === 'translate_subtitles') files.push(value)
    else if (['--input', '--out', '--dimensions'].includes(flag) && !options.has(flag))
      options.set(flag, value)
    else throw new Error('Unexpected or duplicate option')
  }
  const output = options.get('--out')
  if (!output || !options.has('--input')) throw new Error('Supply --input and --out')
  const input = read(options.get('--input'))
  if (files.length) {
    if (Object.hasOwn(input, 'files')) throw new Error('Use either --file or inline files')
    input.files = files.map(file => ({
      name: path.basename(file),
      content: fs.readFileSync(file, 'utf8'),
    }))
  }
  const dimensions = options.has('--dimensions') ? read(options.get('--dimensions')) : undefined
  const { tool, args, selections } = prepare(name, input, dimensions)
  fs.writeFileSync(output, JSON.stringify(args, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  return { tool, submitted: false, output, selections }
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(main(process.argv.slice(2))))
  } catch (err) {
    console.error(err instanceof SyntaxError ? 'Invalid JSON input' : err.message)
    process.exitCode = 2
  }
}
module.exports = { prepare, main }
