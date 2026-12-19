'use strict'

const { long } = require('./translation')

const check = (condition, message) => { if (!condition) throw new Error(message) }
const mediaTypes = ['VIDEO', 'IMAGE', 'AUDIO']

function validateMaterials(name, input) {
  for (const key of ['page', 'segment_page']) if (input[key] !== undefined) check(input[key] >= 1, `${key} starts at 1`)
  for (const key of ['page_size', 'segment_page_size', 'top_k']) {
    if (input[key] !== undefined) check(input[key] >= 1 && input[key] <= 100, `${key} must be 1..100`)
  }
  for (const [key, values] of Object.entries({ media_type: [...mediaTypes, 'DOCUMENT'], tag_match_mode: ['AND', 'OR'],
    category: ['ROLE', 'SCENE', 'PROP'], classification_source: ['ANY', 'AI', 'MANUAL'] })) {
    if (input[key] !== undefined) check(values.includes(input[key]), `Unsupported ${key}`)
  }
  if (input.media_types !== undefined) check(input.media_types.every(type => mediaTypes.includes(type)), 'Unsupported media_types value')
  if (input.tag_names !== undefined) {
    check(input.tag_names.length <= 50 && input.tag_names.every(tag => tag.trim()), 'tag_names must contain at most 50 nonblank names')
    if (new Set(input.tag_names).size >= 2) check(input.tag_match_mode !== undefined, 'tag_match_mode is required for two or more distinct tags')
  }
  if (name === 'search_materials') check(input.query.length <= 2000, 'query must be at most 2000 characters')
  if (name === 'get_material') long(input.material_id, 'material_id')
  if (name === 'batch_get_materials') check(input.material_ids.length <= 100, 'material_ids accepts 1..100 IDs before deduplication')
  if (input.collection_id !== undefined) {
    long(input.collection_id, 'collection_id')
    check(input.collection_name === undefined, 'Choose collection_id or collection_name, not both')
  }
  if (name === 'list_collections') {
    if (input.parent_id !== undefined && input.parent_id !== 'root') long(input.parent_id, 'parent_id')
    if (input.name !== undefined) check(input.name.length <= 255, 'Collection name must be at most 255 characters')
    if (input.page !== undefined) check(input.page <= 2147483647, 'Collection page must be at most 2147483647')
  }
}

module.exports = { validateMaterials }
