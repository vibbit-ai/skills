'use strict'

const fs = require('node:fs')
const { parseJson } = require('./lib/json')
const { validateTranscript } = require('./lib/transcript')

function timestamp(ms) {
  const two = n => String(n).padStart(2, '0')
  return (
    [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
      .map(two)
      .join(':') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}

function label(value) {
  if (value == null || value === '') return '?'
  if (typeof value !== 'string' && !Number.isSafeInteger(value))
    throw new Error('Invalid speaker or channel ID')
  if (/[\x00-\x1f\x7f]/.test(String(value))) throw new Error('Invalid speaker or channel ID')
  return String(value).trim() || '?'
}

function speakerText(record) {
  const { sentences, provenance, source_time_unit } = validateTranscript(record)
  if (
    provenance?.format !== 'vibbit_speaker_asr' ||
    source_time_unit !== 'milliseconds' ||
    !sentences.length
  )
    throw new Error('Use a normalized recognize_speakers result with original millisecond timings')
  if (!sentences.some(row => label(row.speaker_id) !== '?'))
    throw new Error('No speaker labels in this transcript')
  const rows = sentences.map(row => {
    const { begin_time: start, end_time: end } = row.original ?? {}
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start)
      throw new Error('Check the original time range for sentence ' + row.id)
    const speaker = label(row.speaker_id)
    const channel = row.channel_id == null ? '' : ' / Channel ' + label(row.channel_id)
    const text = row.text.trim().replace(/[\r\n]+/g, ' ')
    if (!text) throw new Error('Empty sentence ' + row.id)
    return {
      start,
      line:
        '[' +
        timestamp(start) +
        ' - ' +
        timestamp(end) +
        '] Speaker ' +
        speaker +
        channel +
        '  ' +
        text,
    }
  })
  return (
    rows
      .sort((a, b) => a.start - b.start)
      .map(row => row.line)
      .join('\n') + '\n'
  )
}

function main(args) {
  const usage = 'speaker-text.js --input NORMALIZED.json --out NEW.txt'
  if (args[0] === '--help') return { usage }
  if (args.length !== 4 || args[0] !== '--input' || args[2] !== '--out') throw new Error(usage)
  const record = parseJson(fs.readFileSync(args[1], 'utf8'))
  fs.writeFileSync(args[3], speakerText(record), { flag: 'wx', mode: 0o600 })
  return { submitted: false, sentences: record.sentences.length, output: args[3] }
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(main(process.argv.slice(2))))
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Invalid transcript JSON' : error.message)
    process.exitCode = 2
  }
}
module.exports = { speakerText, main }
