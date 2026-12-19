'use strict'

const { publicUrl } = require('./media')
const { long } = require('./translation')
const { VibbitError } = require('./client')

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const assert = (condition, message) => { if (!condition) throw new Error(message) }
const batchFields = ['url', 'name', 'price', 'price_unit', 'image_url', 'image_urls',
  'description', 'selling_points', 'third_product_id', 'third_product_url', 'source', 'platform', 'status']

function productFields(value, prefix) {
  if (value.name !== undefined) assert(typeof value.name === 'string' && value.name.trim(), `${prefix}.name must be nonempty text`)
  if (value.price !== undefined) assert(typeof value.price === 'number' && Number.isFinite(value.price) && value.price >= 0, `${prefix}.price must be a nonnegative number`)
  for (const key of ['price_unit', 'third_product_id', 'source', 'platform']) {
    if (value[key] !== undefined) assert(typeof value[key] === 'string' && value[key].trim(), `${prefix}.${key} must be nonempty text`)
  }
  if (value.description !== undefined) assert(typeof value.description === 'string', `${prefix}.description must be text`)
  for (const key of ['url', 'image_url', 'third_product_url']) {
    if (value[key] !== undefined) publicUrl(value[key], `${prefix}.${key}`)
  }
  if (value.image_urls !== undefined) {
    assert(Array.isArray(value.image_urls) && value.image_urls.length > 0, `${prefix}.image_urls must be a nonempty URL array; omit unknown images`)
    value.image_urls.forEach((url, index) => publicUrl(url, `${prefix}.image_urls[${index}]`))
  }
  if (value.selling_points !== undefined) {
    assert(Array.isArray(value.selling_points) && value.selling_points.every(text => typeof text === 'string' && text.trim()), `${prefix}.selling_points must contain nonempty text`)
  }
}

const profileLists = ['selling_points', 'visual_hooks', 'competitor_list']
const profileFields = [...profileLists, 'product_type', 'target_audience', 'usage_scenario',
  'emotional_appeal', 'brand_tone', 'market_language', 'marketing_suggestion']
const replaceFields = ['price', 'price_unit', 'description', 'target_market', 'source', 'third_product_url',
  'selling_points', 'forbidden_expressions']

// ECOM_PRODUCT_UPDATE replaces these values even when omitted. Read after taking the local
// submission lock, verify identity, and only carry over fields writable through this API.
function mergeProduct(current, changes) {
  if (!object(current) || !validId(current.id) || String(current.id) !== String(changes.product_id) || !current.name)
    throw new VibbitError('protocol', 'Cannot verify current product details. No update sent.')
  const pick = (value, keys) => Object.fromEntries(keys.filter(key => value?.[key] != null).map(key => [key, value[key]]))
  const update = { ...pick(current, replaceFields), ...changes }
  if (changes.product_profile) {
    if (current.product_profile != null && !object(current.product_profile))
      throw new VibbitError('protocol', 'Cannot read existing product profile. No update sent.')
    update.product_profile = { ...pick(current.product_profile, profileFields), ...changes.product_profile }
  }
  return update
}

function validateProducts(name, input) {
  if (input.product_id !== undefined) long(input.product_id, 'product_id')
  if (input.material_id !== undefined) long(input.material_id, 'material_id')
  if (name === 'list_products') {
    if (input.page !== undefined) assert(input.page >= 0, 'page starts at 0')
    if (input.size !== undefined) assert(input.size > 0, 'size must be positive')
  }
  if (input.product_profile !== undefined) {
    for (const [key, value] of Object.entries(input.product_profile)) {
      assert(profileFields.includes(key), 'Unknown or read-only product_profile field: ' + key)
      assert(profileLists.includes(key) ? Array.isArray(value) && value.every(item => typeof item === 'string')
        : typeof value === 'string', 'Invalid product_profile.' + key)
    }
  }
  if (name === 'parse_products') assert(input.links.length <= 100, 'At most 100 links per request')
  if (name === 'batch_create_products') assert(input.products.length <= 100, 'At most 100 products per request')
  if (name === 'list_products' && input.size !== undefined) assert(input.size <= 100, 'size must be at most 100')
  productFields(input, 'input')
  if (name === 'batch_create_products') {
    assert(input.products.length > 0, 'products must be nonempty')
    input.products.forEach((product, index) => {
      const prefix = `products[${index}]`
      for (const key of Object.keys(product)) assert(batchFields.includes(key), `Undocumented ${prefix}.${key}`)
      assert(typeof product.name === 'string' && product.name.trim(), `${prefix}.name is required`)
      if (product.status !== undefined) assert(product.status === 'SUCCESS', `${prefix}.status must be SUCCESS; do not save failed parse results`)
      productFields(product, prefix)
    })
  }
}

function validId(value) {
  try { long(value, 'product ID'); return true } catch { return false }
}

// Client projections retain the raw result, including business analysis states.
function productOutcome(result, taskType) {
  const protocol = message => { throw new VibbitError('protocol', message) }
  const relation = row => object(row) && validId(row.id) && validId(row.material_id)
  if (taskType === 'ECOM_PRODUCT_MATERIAL_LIST') {
    if (!Array.isArray(result) || !result.every(relation)) protocol('Product material list contains an invalid association')
    return {}
  }
  if (taskType === 'ECOM_PRODUCT_MATERIAL_ADD') {
    if (!relation(result)) protocol('Product material binding is missing a valid association')
    return { material_id: String(result.material_id) }
  }
  if (taskType === 'ECOM_PRODUCT_MATERIAL_REMOVE') {
    if (!object(result) || !validId(result.product_id) || !validId(result.material_id) || result.removed !== true) {
      protocol('Product material removal was not confirmed for valid product and material IDs')
    }
    return { product_id: String(result.product_id), material_id: String(result.material_id) }
  }
  if (taskType === 'ECOM_PRODUCT_LIST') {
    if (!object(result) || !Array.isArray(result.content)) protocol('Product list is missing content')
    if (result.content.some(row => !object(row) || !validId(row.id))) protocol('Product list contains an invalid product ID')
    for (const key of ['total_elements', 'total_pages', 'number', 'size']) {
      if (result[key] !== undefined && (!Number.isSafeInteger(result[key]) || result[key] < 0)) protocol(`Invalid product pagination: ${key}`)
    }
    return {}
  }
  if (taskType === 'ECOM_PRODUCT_PARSE_LINKS' || taskType === 'ECOM_PRODUCT_BATCH_CREATE') {
    if (!Array.isArray(result)) protocol('Expected a product result array')
    const parsing = taskType === 'ECOM_PRODUCT_PARSE_LINKS'
    const summary = { succeeded: 0, failed: 0, unknown: 0 }
    for (const row of result) {
      if (!object(row)) summary.unknown++
      else if (row.status === 'FAILED' || row.error_code) summary.failed++
      else if (parsing ? row.status === 'SUCCESS' : validId(row.id)) summary.succeeded++
      else summary.unknown++
    }
    const incomplete = summary.failed + summary.unknown > 0
    return { ok: result.length > 0 && summary.succeeded > 0,
      item_summary: summary,
      ...(incomplete && summary.succeeded > 0 ? { partial_failure: true } : {}),
    }
  }
  if (taskType === 'ECOM_PRODUCT_DELETE') {
    if (!object(result) || !validId(result.product_id) || typeof result.deleted !== 'boolean') protocol('Product deletion result is missing product_id or deleted')
    return { ok: result.deleted, product_id: String(result.product_id) }
  }
  if (!object(result) || !validId(result.id)) protocol('Product detail or save result is missing a valid product ID')
  return { product_id: String(result.id) }
}

module.exports = { validateProducts, productOutcome, mergeProduct }
