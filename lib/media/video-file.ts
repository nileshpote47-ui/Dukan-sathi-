import { REEL_DURATION } from '@/lib/config/media'

/*
 * Checks an uploaded reel video by its content (never by name or the browser's type): reads the MP4 box
 * structure from the start of the file (our renderer writes "fast start" files, so the index is at the start)
 * and returns what the file really is. Pure; no dependencies.
 */

export interface VideoFileInfo {
  duration: number
  width: number
  height: number
  videoCodec: string
  audioCodec: string | null
}

export type VideoCheck = { ok: true; info: VideoFileInfo } | { ok: false; reason: 'not_mp4' | 'no_index' | 'no_video' | 'size' | 'duration' | 'codec' }

interface Box {
  type: string
  start: number
  /** First byte after the header. */
  body: number
  end: number
}

function* boxes(view: DataView, from: number, to: number): Generator<Box> {
  let at = from
  while (at + 8 <= to) {
    let size = view.getUint32(at)
    const type = String.fromCharCode(view.getUint8(at + 4), view.getUint8(at + 5), view.getUint8(at + 6), view.getUint8(at + 7))
    let body = at + 8
    if (size === 1) {
      if (at + 16 > to) return
      size = Number(view.getBigUint64(at + 8))
      body = at + 16
    } else if (size === 0) {
      size = to - at
    }
    if (size < body - at) return
    yield { type, start: at, body, end: Math.min(at + size, to) }
    if (at + size > to) return
    at += size
  }
}

const child = (view: DataView, parent: Box, type: string) => {
  for (const b of boxes(view, parent.body, parent.end)) if (b.type === type) return b
  return null
}
const path = (view: DataView, parent: Box, ...types: string[]) => {
  let current: Box | null = parent
  for (const t of types) {
    if (!current) return null
    current = child(view, current, t)
  }
  return current
}

/** Duration (s) from mvhd: version 0 = 32-bit fields, version 1 = 64-bit. */
function movieDuration(view: DataView, mvhd: Box): number {
  const version = view.getUint8(mvhd.body)
  if (version === 1) {
    const timescale = view.getUint32(mvhd.body + 20)
    const duration = Number(view.getBigUint64(mvhd.body + 24))
    return timescale ? duration / timescale : 0
  }
  const timescale = view.getUint32(mvhd.body + 12)
  const duration = view.getUint32(mvhd.body + 16)
  return timescale ? duration / timescale : 0
}

/** What the MP4 is (no policy): duration, size and codecs from its index. */
export function inspectMp4(bytes: Uint8Array): VideoCheck {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const top = [...boxes(view, 0, bytes.byteLength)]
  if (top[0]?.type !== 'ftyp') return { ok: false, reason: 'not_mp4' }
  const moov = top.find((b) => b.type === 'moov')
  if (!moov) return { ok: false, reason: 'no_index' }
  const mvhd = child(view, moov, 'mvhd')
  if (!mvhd) return { ok: false, reason: 'no_index' }
  const duration = movieDuration(view, mvhd)

  let video: { width: number; height: number; codec: string } | null = null
  let audioCodec: string | null = null
  for (const trak of boxes(view, moov.body, moov.end)) {
    if (trak.type !== 'trak') continue
    const hdlr = path(view, trak, 'mdia', 'hdlr')
    const stsd = path(view, trak, 'mdia', 'minf', 'stbl', 'stsd')
    if (!hdlr || !stsd) continue
    const handler = String.fromCharCode(...bytes.subarray(hdlr.body + 8, hdlr.body + 12))
    // stsd: version/flags (4) + entry count (4), then the first sample entry box.
    const entry = boxes(view, stsd.body + 8, stsd.end).next().value
    if (!entry) continue
    if (handler === 'vide' && !video) {
      const tkhd = child(view, trak, 'tkhd')
      if (!tkhd) continue
      const version = view.getUint8(tkhd.body)
      const offset = tkhd.body + (version === 1 ? 88 : 76)
      video = { width: view.getUint32(offset) >>> 16, height: view.getUint32(offset + 4) >>> 16, codec: entry.type }
    } else if (handler === 'soun' && !audioCodec) {
      audioCodec = entry.type
    }
  }
  if (!video) return { ok: false, reason: 'no_video' }
  return { ok: true, info: { duration: Math.round(duration * 10) / 10, width: video.width, height: video.height, videoCodec: video.codec, audioCodec } }
}

/** Reads the file start and decides whether it is an acceptable 9:16 H.264 reel (8–60 s). */
export function checkReelVideo(bytes: Uint8Array): VideoCheck {
  const inspected = inspectMp4(bytes)
  if (!inspected.ok) return inspected
  const { duration, audioCodec } = inspected.info
  const video = { width: inspected.info.width, height: inspected.info.height, codec: inspected.info.videoCodec }
  if (video.codec !== 'avc1' || (audioCodec !== null && audioCodec !== 'mp4a' && audioCodec !== 'Opus')) return { ok: false, reason: 'codec' }
  // Portrait 9:16 (±2 %), at most 1080×1920.
  const ratio = video.width / video.height
  if (!video.width || !video.height || video.width > 1080 || video.height > 1920 || Math.abs(ratio - 9 / 16) > 0.02) return { ok: false, reason: 'size' }
  if (duration < REEL_DURATION.min - 0.5 || duration > REEL_DURATION.max + 0.5) return { ok: false, reason: 'duration' }
  return { ok: true, info: { duration, width: video.width, height: video.height, videoCodec: video.codec, audioCodec } }
}

/**
 * An AI clip (Gemini Omni Flash) used as a scene background: an MP4 the browser can play and draw — H.264, portrait, 2–20 s.
 * Its own sound is never used (the reel's voiceover is).
 */
export function checkClipVideo(bytes: Uint8Array): VideoCheck {
  const inspected = inspectMp4(bytes)
  if (!inspected.ok) return inspected
  const { width, height, videoCodec, duration } = inspected.info
  if (videoCodec !== 'avc1') return { ok: false, reason: 'codec' }
  if (!width || !height || width > 1920 || height > 1920 || width >= height) return { ok: false, reason: 'size' }
  if (duration < 2 || duration > 20) return { ok: false, reason: 'duration' }
  return inspected
}
