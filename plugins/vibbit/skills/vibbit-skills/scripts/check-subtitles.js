'use strict'

const fs = require('node:fs')
const { readResult } = require('./lib/openapi')

// Use the same UTF-8, cue, range and size checks as the CLI download path.
function cues(content) {
  readResult(content, { result_kind: 'srt' }, {})
  return content
    .trim()
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)
    .map(block => {
      const [number, timing, ...text] = block.split('\n')
      const [start, , end] = timing.split(/[ \t]+/)
      return { number: number.trim(), start, end, text: text.join('\n').trim() }
    })
}

function compare(original, translation) {
  const a = cues(original)
  const b = cues(translation)
  const differences = []
  const unchanged = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const source = a[i]
    const target = b[i]
    if (!source || !target) {
      differences.push({ row: i + 1, issue: source ? 'missing' : 'extra' })
      continue
    }
    const changed = ['number', 'start', 'end'].filter(k => source[k] !== target[k])
    if (changed.length) differences.push({ row: i + 1, changed })
    if (source.text === target.text) unchanged.push(i + 1)
  }
  return {
    timeline_matches: differences.length === 0,
    source_cues: a.length,
    translated_cues: b.length,
    differences,
    unchanged,
  }
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2)
    if (args.length !== 2) throw new Error('Usage: check-subtitles.js ORIGINAL.srt TRANSLATED.srt')
    const result = compare(...args.map(name => fs.readFileSync(name, 'utf8')))
    console.log(JSON.stringify(result))
    if (!result.timeline_matches) process.exitCode = 2
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
module.exports = { compare }
