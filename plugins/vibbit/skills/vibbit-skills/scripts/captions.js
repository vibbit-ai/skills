'use strict'

// Offline only. SRT times in milliseconds map to seconds on the composition timeline.
const fs = require('node:fs')
const { TextDecoder } = require('node:util')
const assert = require('node:assert/strict')
const decode = file => new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(file))
function time(value) {
  const m = /^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(value)
  assert(m, 'Invalid SRT timestamp')
  const ms = ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * 1000 + +m[4]
  assert(Number.isSafeInteger(ms), 'Timestamp out of range')
  return ms
}
function readSrt(file) {
  let end = 0
  return decode(file)
    .trim()
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)
    .map((block, i) => {
      const [number, range, ...lines] = block.split('\n')
      const bounds = range?.trim().split(/\s*-->\s*/)
      const text = lines.join('\n').trim()
      assert(
        /^\d+$/.test(number.trim()) && bounds?.length === 2 && text,
        'Invalid or empty cue ' + (i + 1)
      )
      const [start, stop] = bounds.map(time)
      assert(start >= end && stop > start, 'Overlapping or reversed cue ' + (i + 1))
      end = stop
      return { start, stop, text, range: bounds.join(' --> ').replaceAll('.', ',') }
    })
}
function main(argv) {
  const [action, ...args] = argv
  const merge = action === 'merge'
  if (!action || action === '--help')
    return {
      merge: '--source ORIGINAL.srt --translation TRANSLATED.srt --out NEW.srt',
      compose: '--source READY.srt --base VIDEO.json --out NEW.json',
    }
  assert(merge || action === 'compose', 'Use merge or compose')
  const keys = merge ? ['source', 'translation', 'out'] : ['source', 'base', 'out']
  const flags = {}
  for (let i = 0; i < args.length; i += 2) {
    const k = args[i].slice(2)
    assert(
      args[i].startsWith('--') && keys.includes(k) && !flags[k] && args[i + 1],
      'Unexpected or missing flag'
    )
    flags[k] = args[i + 1]
  }
  assert(
    keys.every(k => flags[k]),
    'Missing required option'
  )
  const cues = readSrt(flags.source)
  let out
  if (merge) {
    const other = readSrt(flags.translation)
    assert(other.length === cues.length, 'Cue counts differ. Review the original timecodes.')
    out =
      cues
        .map(({ start, stop, range, text }, i) => {
          const pair = other[i]
          assert(start === pair.start && stop === pair.stop, 'Timecode mismatch at cue ' + (i + 1))
          return [i + 1, range, text, pair.text].join('\n')
        })
        .join('\n\n') + '\n'
  } else {
    const config = JSON.parse(decode(flags.base))
    const packing = config.packing_origin
    const styles = config.video_packing_template?.subtitle_track_clips
    assert(
      styles?.filter(s => s.type === 'subtitle' && s.enabled && !s.scroll_mode).length === 1,
      'Use one enabled non-scrolling subtitle style'
    )
    const videos = packing?.video_track_list
    const clip = videos?.[0]?.VideoTrackClips?.[0]
    assert(
      videos?.length === 1 &&
        videos[0].VideoTrackClips.length === 1 &&
        clip?.Type === 'Video' &&
        clip.In === 0 &&
        !clip.TimelineIn &&
        typeof clip.MediaURL === 'string' &&
        Number.isFinite(clip.Out),
      'Use one untrimmed source clip starting at zero'
    )
    assert(cues.at(-1).stop <= Math.round(clip.Out * 1000), 'Subtitles exceed the source duration')
    packing.subtitle_tracks = [
      {
        SubtitleTrackClips: cues.map(c => ({
          Content: c.text,
          TimelineIn: c.start / 1000,
          TimelineOut: c.stop / 1000,
        })),
      },
    ]
    out = JSON.stringify(config, null, 2) + '\n'
  }
  fs.writeFileSync(flags.out, out, { flag: 'wx', mode: 0o600 })
  return { ok: true, submitted: false, action, cues: cues.length, output: flags.out }
}
if (require.main === module) {
  try {
    console.log(JSON.stringify(main(process.argv.slice(2))))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
module.exports = { main, readSrt }
