'use strict'
const fs = require('node:fs')
const { parseJson } = require('./lib/json')

const { seedanceReceipt } = require('./lib/mcp-data')

function settings(packet) {
  const receipt = seedanceReceipt(packet)
  const r = receipt?.result
  if (
    receipt?.ok !== true ||
    receipt.status !== 'COMPLETED' ||
    receipt.task_type !== 'SEEDANCE_VIDEO_GENERATION' ||
    !r?.video_url
  )
    throw new Error('Use a completed Seedance status receipt')
  const recorded = {}
  for (const key of ['model', 'prompt', 'resolution'])
    if (typeof r[key] === 'string' && r[key].trim()) recorded[key] = r[key]
  if (
    Number.isSafeInteger(r.duration_seconds) &&
    (r.duration_seconds > 0 || r.duration_seconds === -1)
  )
    recorded.duration_seconds = r.duration_seconds
  const references = {}
  for (const type of ['image', 'video', 'audio']) {
    const list = r['reference_' + type + '_urls']
    if (Array.isArray(list)) references[type + '_count'] = list.length
  }
  for (const key of ['image_url', 'first_frame_image_url', 'last_frame_image_url'])
    if (typeof r[key] === 'string' && r[key]) references[key.replace('_url', '_present')] = true
  return { recorded, references, has_prompt: !!recorded.prompt, submitted: false }
}
if (require.main === module) {
  try {
    if (process.argv.length !== 4 || process.argv[2] !== '--input')
      throw new Error('Use --input STATUS.json')
    console.log(JSON.stringify(settings(parseJson(fs.readFileSync(process.argv[3], 'utf8')))))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 2
  }
}
module.exports = { settings }
