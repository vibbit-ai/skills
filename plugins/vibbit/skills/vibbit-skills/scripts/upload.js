#!/usr/bin/env node
'use strict'

// Uploads one local file to OSS using a signature obtained through the Vibbit MCP tools.
// The signature is read from a file; no Vibbit token or key is used or sent to OSS.
const fs = require('node:fs')
const { mcpData } = require('./lib/mcp-data')
const {
  uploadLocalFile,
  validateReferenceAudioFile,
  summarizeInstructions,
} = require('./lib/upload')

function usage() {
  return {
    usage:
      'node scripts/upload.js --signature SIGNATURE.json --file LOCAL_PATH [--reference-audio]',
    signature:
      'Save the MCP tool result as a private file: call request_upload_info with {"is_temporary":false}, or get_reference_audio_upload_signature for --reference-audio. A wrapper with data.task_result.result is accepted.',
    result: 'Prints object_url. Uploading neither registers library material nor binds a voice.',
  }
}

function readSignature(file) {
  const info = fs.statSync(file)
  if (!info.isFile() || info.size > 8 * 1024 * 1024)
    throw new Error('Signature must be a bounded JSON file')
  let value = mcpData(JSON.parse(fs.readFileSync(file, 'utf8')))
  if (
    value &&
    typeof value === 'object' &&
    value.task_result &&
    typeof value.task_result.result === 'string'
  ) {
    value = JSON.parse(value.task_result.result)
  } else if (typeof value === 'string') value = JSON.parse(value)
  if (!value || typeof value !== 'object' || typeof value.host !== 'string') {
    throw new Error(
      'The signature file does not contain OSS upload instructions (host, policy, signature)'
    )
  }
  return value
}

async function main(argv) {
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') return usage()
    if (arg === '--reference-audio') {
      flags.referenceAudio = true
      continue
    }
    if (!['--signature', '--file'].includes(arg) || !argv[i + 1] || argv[i + 1].startsWith('--'))
      throw new Error(`Unknown or incomplete argument: ${arg}`)
    flags[arg.slice(2)] = argv[++i]
  }
  if (!flags.signature || !flags.file) return usage()
  const signature = readSignature(flags.signature)
  if (flags.referenceAudio) await validateReferenceAudioFile(flags.file)
  const uploaded = await uploadLocalFile(flags.file, signature, {
    referenceAudio: Boolean(flags.referenceAudio),
  })
  return {
    ok: true,
    ...uploaded,
    upload_instructions: summarizeInstructions(signature),
    library_registered: false,
  }
}

if (require.main === module)
  main(process.argv.slice(2)).then(
    result => console.log(JSON.stringify(result, null, 2)),
    error => {
      console.error(
        JSON.stringify({ ok: false, error: String(error.message || error).slice(0, 500) })
      )
      process.exitCode = 1
    }
  )

module.exports = { main, readSignature }
