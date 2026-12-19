'use strict'

const { publicUrl } = require('./media')


function validateViralStructure(name, input) {
  if (name === 'list_viral_structures') {
    if (input.page_no !== undefined && input.page_no < 1) throw new Error('page_no starts at 1')
    if (input.page_size !== undefined && (input.page_size < 1 || input.page_size > 50)) throw new Error('page_size must be 1..50')
    return
  }
  for (const key of ['video_url', 'cover_url']) {
    if (input[key] === undefined) continue
    if (/\s/.test(input[key])) throw new Error(`${key} must not contain whitespace`)
    publicUrl(input[key], key, 4096)
  }
  if (input.request_idempotency_key?.length > 128) throw new Error('request_idempotency_key must be at most 128 characters')
}

module.exports = { validateViralStructure }
