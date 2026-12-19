'use strict'
const { parseJson } = require('./json')
function mcpData(value) {
  if (!value || typeof value !== 'object' || value.isError)
    throw new Error('MCP did not return a successful tool result')
  if (Array.isArray(value.content)) {
    const rows = value.content.filter(row => row.type === 'text')
    if (rows.length !== 1 || typeof rows[0].text !== 'string')
      throw new Error('Expected the single JSON text returned by the Vibbit MCP')
    value = parseJson(rows[0].text)
  }
  if (value && typeof value === 'object' && Object.hasOwn(value, 'code')) {
    if (value.code !== 200) throw new Error('OpenAPI response is not successful')
    value = value.data
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected task data, not an arbitrary response')
  return value
}
function seedanceReceipt(packet) {
  const data = mcpData(packet)
  if (packet.ok === false || data.ok === false || data.isError)
    throw new Error('Seedance status request failed')
  const result = data.task_result?.result ?? data.result
  return {
    ok: true,
    task_type: data.task_info?.task_type ?? data.task_type,
    status: data.status,
    result: typeof result === 'string' ? parseJson(result) : result,
  }
}
module.exports = { mcpData, seedanceReceipt }
