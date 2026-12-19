'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { parseJson } = require('./lib/json')
const { validate } = require('./lib/schemas')
const { publicUrl } = require('./lib/media')
const { command, variable } = require('../examples/variants.json')
const text = s => typeof s === 'string' && s.trim()
function prepare(data) {
  if (
    data?.command !== command ||
    data.variable !== variable ||
    !text(data.shared) ||
    !Array.isArray(data.items) ||
    !data.items.length ||
    !text(data.revision) ||
    !/^[a-zA-Z0-9_-]{1,32}$/.test(data.revision)
  )
    throw new Error('Supply a unique revision, a shared brief and items')
  const ids = new Set()
  const base = data.base
  if (!base || Object.hasOwn(base, 'prompt') || Object.hasOwn(base, 'reference_image_urls'))
    throw new Error('Keep prompt and product image out of base')
  if (variable === 'product' && base.reference_video_urls?.length !== 1)
    throw new Error('Supply one authorized reference ad')
  if (variable === 'opening') publicUrl(data.image, 'fixed product image')
  return data.items.map((item, i) => {
    if (!text(item?.id) || !/^[a-zA-Z0-9_-]{1,48}$/.test(item.id) || ids.has(item.id.toLowerCase()))
      throw new Error('Invalid or duplicate item ID')
    ids.add(item.id.toLowerCase())
    if (!text(item.evidence)) throw new Error('Missing product evidence')
    if (variable === 'opening' && item.image != null) throw new Error('Use the fixed product image')
    if (variable === 'background' && item.change != null)
      throw new Error('Use the fixed background')
    if (variable !== 'background' && !text(item.change))
      throw new Error('Describe the intended variation')
    const image = variable === 'opening' ? data.image : item.image
    publicUrl(image, 'product image')
    const prompt = [data.shared, item.change].filter(Boolean).join('\n')
    const request = { ...base, prompt, reference_image_urls: [image] }
    validate(command, request)
    const id = data.revision + '-' + item.id
    const state = item.state ?? 'new'
    if (!['new', 'pending', 'done', 'failed', 'unknown'].includes(state))
      throw new Error('Unsupported state')
    if (state !== 'new' && !text(item.receipt))
      throw new Error('Retain a task or submission reference')
    return { id, state, receipt: item.receipt, request: state === 'new' ? request : undefined }
  })
}
if (require.main === module) {
  try {
    if (process.argv.length !== 5 || process.argv[2] !== '--input')
      throw new Error('Use --input MANIFEST.json NEW_DIRECTORY')
    const rows = prepare(parseJson(fs.readFileSync(process.argv[3], 'utf8')))
    const dir = process.argv[4]
    fs.mkdirSync(dir, { mode: 0o700 })
    const list = rows.map(({ request, ...row }) => {
      if (!request) return row
      const file = row.id + '.json'
      fs.writeFileSync(path.join(dir, file), JSON.stringify(request, null, 2), {
        mode: 0o600,
        flag: 'wx',
      })
      return { ...row, file }
    })
    const result = {
      submitted: false,
      command,
      planned: list.filter(r => r.file).length,
      items: list,
    }
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(result, null, 2), {
      mode: 0o600,
      flag: 'wx',
    })
    console.log(JSON.stringify(result))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 2
  }
}
module.exports = { prepare }
