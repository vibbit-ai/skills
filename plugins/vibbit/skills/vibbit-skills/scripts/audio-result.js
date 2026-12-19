#!/usr/bin/env node
'use strict'
const fs = require('node:fs/promises')
const { parseJson } = require('./lib/json')
const { mcpData } = require('./lib/mcp-data')
const { separationResult, validateSeparation } = require('./lib/audio-separation')
const { readPrivate } = require('./task-note')
async function main(argv) {
  if (!argv.length || argv.includes('--help'))
    return {
      usage:
        'node scripts/audio-result.js --input RESULT.json (--state ORIGINAL_JOURNAL | --task-id ORIGINAL_ID --model MODEL)',
      network: false,
    }
  const flags = {}
  for (let i = 0; i < argv.length; i += 2) {
    if (
      !['--input', '--state', '--task-id', '--model'].includes(argv[i]) ||
      !argv[i + 1] ||
      flags[argv[i]]
    )
      throw new Error('Invalid or duplicate audio-result option')
    flags[argv[i]] = argv[i + 1]
  }
  let id = flags['--task-id'],
    model = Number(flags['--model'])
  if (flags['--state']) {
    if (flags['--task-id'] || flags['--model'])
      throw new Error('Use a journal or an explicit task/model pair')
    const journal = await readPrivate(flags['--state'])
    if (journal.request?.task_type !== 'AUDIO_SEPARATION_TASK')
      throw new Error('Use the original separation journal')
    id = journal.task_id
    model = journal.request.input.model
  }
  if (!/^task-\d+$/.test(id || '')) throw new Error('Use the original separation task ID')
  validateSeparation({ material_id: '1', model })
  const info = await fs.stat(flags['--input'])
  if (!info.isFile() || info.size > 8 * 1024 * 1024)
    throw new Error('Result must be a JSON file of at most 8 MiB')
  const data = mcpData(parseJson(await fs.readFile(flags['--input'], 'utf8')))
  if (data.task_id !== id || data.task_info?.task_type !== 'AUDIO_SEPARATION_TASK')
    throw new Error('Result belongs to a different task or type')
  if (data.status !== 'COMPLETED')
    throw new Error('Separation is not completed; keep querying the original task')
  if (typeof data.task_result?.result !== 'string')
    throw new Error('Expected task_result.result as a JSON string')
  const separation = separationResult(parseJson(data.task_result.result), model)
  return {
    ok: true,
    task_id: id,
    ...separation,
    artifacts: separation.tracks.map(track => ({ kind: 'audio', role: 'separated', ...track })),
  }
}
if (require.main === module)
  main(process.argv.slice(2))
    .then(value => console.log(JSON.stringify(value)))
    .catch(() => {
      console.error(
        'Audio result could not be interpreted. Check the original task, model and saved JSON; do not resubmit.'
      )
      process.exitCode = 1
    })
module.exports = { main }
