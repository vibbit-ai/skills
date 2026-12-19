#!/usr/bin/env node
'use strict'
const fs = require('node:fs/promises')
const { constants } = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { parseJson, stringifyJson } = require('./lib/json')
const { mcpData } = require('./lib/mcp-data')
async function readJson(file) {
  const info = await fs.stat(file)
  if (!info.isFile() || info.size > 8 * 1024 * 1024) throw new Error('Expected a bounded JSON file')
  return parseJson(await fs.readFile(file, 'utf8'))
}
async function readPrivate(file) {
  if (!path.isAbsolute(file)) throw new Error('Use an absolute private state path')
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const stat = await handle.stat()
    if (
      !stat.isFile() ||
      stat.size > 8 * 1024 * 1024 ||
      (process.platform !== 'win32' && (stat.uid !== process.getuid() || stat.mode & 0o077))
    )
      throw new Error('Journal must be a private regular file')
    const value = parseJson(await handle.readFile('utf8'))
    if (value.version !== 1 || value.kind !== 'oauth_task_note' || (value.site !== undefined && value.site !== 'cn'))
      throw new Error('Unexpected journal format')
    return value
  } finally {
    await handle.close()
  }
}
function noCredentials(value) {
  if (!value || typeof value !== 'object') return
  for (const [key, item] of Object.entries(value)) {
    if (
      /^(?:api_?key|access_?token|refresh_?token|client_?secret|authorization|cookie|headers)$/i.test(
        key
      )
    )
      throw new Error('Do not store account credentials in task notes')
    noCredentials(item)
  }
}
async function statePath(file) {
  if (!file || !path.isAbsolute(file)) throw new Error('Use an absolute private state path')
  const parent = await fs.realpath(path.dirname(file)),
    root = await fs.realpath(path.resolve(__dirname, '..'))
  const rel = path.relative(root, parent)
  if (!(rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)))
    throw new Error('Keep state outside the installed Skill')
  const info = await fs.stat(parent)
  if (process.platform !== 'win32' && (info.uid !== process.getuid() || info.mode & 0o077))
    throw new Error('Journal directory must be private')
}
async function main(argv) {
  const [command, ...args] = argv
  if (!command || command === '--help')
    return {
      usage: [
        'begin --state NEW_FILE --request REQUEST_JSON',
        'record --state FILE --result MCP_RESULT_JSON',
        'read --state FILE',
      ],
      network: false,
      note: 'Only records local receipts. It never calls MCP, reads credentials or resubmits a task.',
    }
  if (!['begin', 'record', 'read'].includes(command)) throw new Error('Use begin, record or read')
  const flags = {}
  for (let i = 0; i < args.length; i += 2) {
    if (!['--state', '--request', '--result'].includes(args[i]) || !args[i + 1] || flags[args[i]])
      throw new Error('Invalid task-note option')
    flags[args[i]] = args[i + 1]
  }
  if (
    (command === 'begin' && (!flags['--request'] || flags['--result'])) ||
    (command === 'record' && (!flags['--result'] || flags['--request'])) ||
    (command === 'read' && (flags['--request'] || flags['--result']))
  )
    throw new Error('Unexpected journal arguments')
  const file = flags['--state']
  await statePath(file)
  if (command === 'begin') {
    const request = await readJson(flags['--request'])
    noCredentials(request)
    if (
      !request ||
      Object.keys(request).some(k => !['task_type', 'input'].includes(k)) ||
      !/^[A-Z0-9_]{1,64}$/.test(request.task_type) ||
      !request.input ||
      typeof request.input !== 'object' ||
      Array.isArray(request.input)
    )
      throw new Error('Use the exact submit_task request: task_type and input object')
    if (request.task_type === 'AUDIO_SEPARATION_TASK' && !Number.isInteger(request.input.model))
      throw new Error('Record the explicit separation model before submitting')
    const record = {
      version: 1,
      kind: 'oauth_task_note',
      site: 'cn',
      phase: 'PREPARED',
      request,
      request_sha256: crypto.createHash('sha256').update(stringifyJson(request)).digest('hex'),
      created_at: new Date().toISOString(),
    }
    await fs.writeFile(file, stringifyJson(record) + '\n', { flag: 'wx', mode: 0o600 })
    return {
      created: true,
      state_file: file,
      phase: record.phase,
      instruction:
        'Submit this intended operation once, then record its receipt. An existing PREPARED file does not prove the tool was never called.',
    }
  }
  const record = await readPrivate(file)
  if (command === 'read') return record
  const packet = await readJson(flags['--result'])
  let data,
    uncertain = false
  try {
    data = mcpData(packet)
  } catch {
    data = {}
    uncertain = true
  }
  if (
    data.task_id !== undefined &&
    (typeof data.task_id !== 'string' || !/^task-\d+$/.test(data.task_id))
  )
    throw new Error('Invalid task ID')
  if (record.task_id && data.task_id && record.task_id !== data.task_id)
    throw new Error('Receipt belongs to a different task')
  if (data.task_info?.task_type && data.task_info.task_type !== record.request.task_type)
    throw new Error('Receipt task type differs')
  if (data.task_id) record.task_id = data.task_id
  if (typeof data.request_id === 'string') record.request_id = data.request_id
  if (record.request.task_type === 'MEDIA_PRODUCTION') {
    let jobId = data.job_id
    if (!jobId && typeof data.task_result?.result === 'string') {
      try {
        jobId = parseJson(data.task_result.result)?.job_id
      } catch {}
    }
    if (typeof jobId === 'string' && jobId && !jobId.startsWith('task-')) record.job_id = jobId
  }
  if (uncertain) {
    record.phase = 'UNKNOWN'
  } else if (record.request.input.operation) {
    record.phase = record.task_id ? 'ACKNOWLEDGED' : 'UNKNOWN'
    record.operation_completion_verified = false
  } else if (
    ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'INSUFFICIENT_POINTS'].includes(data.status)
  )
    record.phase = data.status
  else if (record.task_id) record.phase = 'ACKNOWLEDGED'
  else if (data.task_result?.result !== undefined) record.phase = 'COMPLETED'
  else record.phase = 'UNKNOWN'
  record.updated_at = new Date().toISOString()
  const tmp = file + '.' + crypto.randomUUID() + '.tmp'
  try {
    await fs.writeFile(tmp, stringifyJson(record) + '\n', { flag: 'wx', mode: 0o600 })
    await fs.rename(tmp, file)
  } finally {
    await fs.rm(tmp, { force: true }).catch(() => {})
  }
  return {
    state_file: file,
    phase: record.phase,
    ...(record.task_id ? { task_id: record.task_id } : {}),
    ...(record.job_id ? { job_id: record.job_id } : {}),
  }
}
if (require.main === module)
  main(process.argv.slice(2))
    .then(value => console.log(stringifyJson(value)))
    .catch(() => {
      console.error(
        'Task note could not be read or saved. Preserve the original receipt; an uncertain write must not be resubmitted.'
      )
      process.exitCode = 1
    })
module.exports = { main, readPrivate }
