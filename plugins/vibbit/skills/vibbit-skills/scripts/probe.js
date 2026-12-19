#!/usr/bin/env node
'use strict'

// Local media inspection and optional clipping.
const { probeLocal } = require('./lib/media')

async function main(argv) {
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') return usage()
    if (!['--file', '--profile', '--trim-output'].includes(arg) || !argv[i + 1] || argv[i + 1].startsWith('--'))
      throw new Error(`Unknown or incomplete argument: ${arg}`)
    flags[arg.slice(2)] = argv[++i]
  }
  if (!flags.file) return usage()
  return probeLocal(flags.file, { profile: flags.profile, trimOutput: flags['trim-output'] })
}

function usage() {
  return {
    usage: 'node scripts/probe.js --file LOCAL_PATH [--profile seedance-2.5-image|audio-reference] [--trim-output NEW_WAV]',
    behavior:
      'Uses ffprobe for local checks. With audio-reference, --trim-output uses ffmpeg to trim a sample over 30 seconds and checks the new WAV.',
  }
}

main(process.argv.slice(2)).then(
  result => console.log(JSON.stringify(result, null, 2)),
  error => {
    console.error(
      JSON.stringify({ ok: false, error: String(error.message || error).slice(0, 500) })
    )
    process.exitCode = 1
  }
)
