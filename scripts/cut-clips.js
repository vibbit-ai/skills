'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { parseJson } = require('./lib/json')
const { validate } = require('./lib/schemas')
const { publicUrl } = require('./lib/media')

function clips(plan) {
  const { url, duration_seconds: duration, cuts, cues = [], width, height } = plan
  publicUrl(url, 'url')
  const time = v =>
    Number.isFinite(v) &&
    v >= 0 &&
    Number.isSafeInteger(Math.round(v * 1000)) &&
    Math.abs(Math.round(v * 1000) / 1000 - v) < 1e-8
  if (
    !time(duration) ||
    !duration ||
    ![width, height].every(v => Number.isSafeInteger(v) && v > 0) ||
    !Array.isArray(cuts) ||
    !cuts.length ||
    !Array.isArray(cues)
  )
    throw new Error('Need real dimensions, duration and cut list')
  const range = r => r && time(r.start) && time(r.end) && r.end > r.start && r.end <= duration
  const seen = new Set()
  cues.forEach((cue, i) => {
    if (
      !range(cue) ||
      typeof cue.text !== 'string' ||
      !cue.text.trim() ||
      (i && cue.start < cues[i - 1].end)
    )
      throw new Error('Invalid or overlapping source cue ' + (i + 1))
  })
  return cuts.map((c, i) => {
    const key = c?.start + '-' + c?.end
    if (!range(c) || seen.has(key) || typeof c.reason !== 'string' || !c.reason.trim())
      throw new Error('Invalid or duplicate cut ' + (i + 1))
    seen.add(key)
    const lines = cues.filter(q => q.end > c.start && q.start < c.end)
    const local = t => Math.round((t - c.start) * 1000) / 1000
    if (lines.some(q => q.start < c.start || q.end > c.end))
      throw new Error('Cut crosses a cue, adjust the boundary of cut ' + (i + 1))
    if (cues.length && !lines.length) throw new Error('Missing captions for cut ' + (i + 1))
    const items = lines.map(q => ({
      Content: q.text,
      TimelineIn: local(q.start),
      TimelineOut: local(q.end),
    }))
    const payload = structuredClone(require('../examples/compose.json'))
    const { packing_origin: tracks, video_packing_template: layout } = payload
    Object.assign(layout.background, { width, height })
    Object.assign(tracks.video_track_list[0].VideoTrackClips[0], {
      MediaURL: url,
      In: c.start,
      Out: c.end,
    })
    if (items.length) tracks.subtitle_tracks[0].SubtitleTrackClips = items
    else {
      delete tracks.subtitle_tracks
      delete layout.subtitle_track_clips
    }
    validate('compose', payload)
    return {
      file: 'clip-' + String(i + 1).padStart(2, '0') + '.json',
      duration: local(c.end),
      reason: c.reason,
      request: payload,
    }
  })
}
if (require.main === module) {
  try {
    if (process.argv.length !== 5 || process.argv[2] !== '--input')
      throw new Error('Use --input PLAN.json NEW_DIRECTORY')
    const rows = clips(parseJson(fs.readFileSync(process.argv[3], 'utf8')))
    const dir = process.argv[4]
    fs.mkdirSync(dir, { mode: 0o700 })
    for (const row of rows)
      fs.writeFileSync(path.join(dir, row.file), JSON.stringify(row.request, null, 2), {
        mode: 0o600,
        flag: 'wx',
      })
    console.log(
      JSON.stringify({ submitted: false, clips: rows.map(({ request, ...item }) => item) })
    )
  } catch (e) {
    console.error(e.message)
    process.exitCode = 2
  }
}
module.exports = { clips }
