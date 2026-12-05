import { AI_VIDEO_PARTS } from '@/lib/config/ai-video'
import { REEL_DURATION, REEL_VIDEO } from '@/lib/config/media'
import type { StoryboardScene } from '@/lib/media/storyboard'

/*
 * Timing for the reel video (pure, shared by the browser renderer, the preview and tests). The video follows the
 * saved storyboard; when the voiceover is longer than the scenes, every scene is stretched by the same factor so the
 * voice stays roughly with its text and is never cut (up to the 60 s reel limit).
 */

export interface TimedScene {
  scene: Pick<StoryboardScene, 'id' | 'on_screen_text' | 'asset_id' | 'transition'>
  start: number
  end: number
}

export interface ReelTimeline {
  scenes: TimedScene[]
  duration: number
}

export function buildTimeline(scenes: Pick<StoryboardScene, 'id' | 'on_screen_text' | 'asset_id' | 'transition' | 'duration_seconds'>[], audioSeconds: number | null = null): ReelTimeline {
  const planned = scenes.reduce((total, s) => total + s.duration_seconds, 0)
  // The voice needs this long (half a second of room after it).
  const wanted = audioSeconds && audioSeconds > 0 ? Math.max(planned, Math.ceil((audioSeconds + 0.5) * 10) / 10) : planned
  const duration = Math.min(REEL_DURATION.max, Math.max(REEL_DURATION.min, wanted))
  // Stretch (or, below the minimum, lengthen) all scenes alike; never shorter than planned.
  const factor = planned > 0 ? Math.max(1, duration / planned) : 1
  const timed: TimedScene[] = []
  let at = 0
  for (const s of scenes) {
    timed.push({ scene: s, start: at, end: at + s.duration_seconds * factor })
    at += s.duration_seconds * factor
  }
  if (timed.length) timed[timed.length - 1].end = Math.max(timed[timed.length - 1].end, duration)
  // A storyboard longer than the limit is cut at the limit (cannot happen with saved storyboards, which are 8–60 s).
  return { scenes: timed.filter((t) => t.start < duration).map((t) => ({ ...t, end: Math.min(t.end, duration) })), duration }
}

/** What to draw at time t: the current scene, how far into it, and the next scene fading in near its end. */
export function frameAt(timeline: ReelTimeline, t: number): { index: number; local: number; length: number; fadeIn: number } {
  const scenes = timeline.scenes
  let index = scenes.findIndex((s) => t < s.end)
  if (index === -1) index = scenes.length - 1
  const current = scenes[index]
  const length = current.end - current.start
  const local = Math.min(1, Math.max(0, (t - current.start) / length))
  // Cross-fade into the next scene during the last moment of this one ("cut" scenes switch at once).
  const next = scenes[index + 1]
  let fadeIn = 0
  if (next && next.scene.transition !== 'cut') {
    const fade = Math.min(REEL_VIDEO.fadeSeconds, length / 2)
    const into = t - (current.end - fade)
    if (into > 0) fadeIn = Math.min(1, into / fade)
  }
  return { index, local, length, fadeIn }
}

/** Word-wrap a text to a width with a measuring function (canvas measureText in the browser). */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split(/\n+/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean)
    let line = ''
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word
      if (!line || measure(candidate) <= maxWidth) line = candidate
      else {
        lines.push(line)
        line = word
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

/** The largest font size (step 4 px) whose wrapped text fits in maxLines. */
export function fitText(text: string, maxWidth: number, maxLines: number, sizes: { max: number; min: number }, measureAt: (s: string, size: number) => number) {
  for (let size = sizes.max; size >= sizes.min; size -= 4) {
    const lines = wrapText(text, maxWidth, (s) => measureAt(s, size))
    if (lines.length <= maxLines) return { size, lines }
  }
  const lines = wrapText(text, maxWidth, (s) => measureAt(s, sizes.min))
  return { size: sizes.min, lines: lines.slice(0, maxLines) }
}

/** Letters as a reader sees them (grapheme clusters, so Marathi/Hindi letters with their marks stay together). */
export function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment)
  return Array.from(text)
}

/** Typing effect: starts shortly after the scene starts, at least `rate` letters a second, and is done by `maxShare` of the scene. */
export const TYPING = { startDelay: 0.25, rate: 16, maxShare: 0.55 } as const

/** How many letters of a scene's text show `seconds` into a scene that lasts `sceneSeconds`. */
export function typedCount(total: number, seconds: number, sceneSeconds: number): number {
  if (total <= 0) return 0
  const window = Math.max(0.5, sceneSeconds * TYPING.maxShare - TYPING.startDelay)
  const rate = Math.max(TYPING.rate, total / window)
  return Math.max(0, Math.min(total, Math.floor((seconds - TYPING.startDelay) * rate)))
}

/** Spread a typed letter count over wrapped lines (letters shown per line, first line first). */
export function typedPerLine(lines: string[], typed: number): number[] {
  let left = typed
  return lines.map((line) => {
    const n = Math.min(graphemes(line).length, Math.max(0, left))
    left -= n
    return n
  })
}

/** An AI video part: its video plays behind these scenes (those without their own picture). */
export interface PartClip {
  clipId: string
  sceneIds: string[]
}

/**
 * The picture behind each scene: its own picture (or an older per-scene AI clip); otherwise the video of its AI video
 * part; otherwise the shop's own photos in turn (so a reel is never a row of blank backgrounds when the shop has
 * photos). Null = brand background.
 */
export function sceneBackgrounds(scenes: { id: string; asset_id: string | null }[], shopPhotoIds: readonly string[] = [], partClips: readonly PartClip[] = []): (string | null)[] {
  let next = 0
  return scenes.map((s) => s.asset_id ?? partClips.find((p) => p.sceneIds.includes(s.id))?.clipId ?? (shopPhotoIds.length ? shopPhotoIds[next++ % shopPhotoIds.length] : null))
}

export interface ClipSpan {
  start: number
  end: number
}

/**
 * Where a video plays on the timeline: a part video from its part's first scene to its last (also when the voiceover
 * stretched the scenes); any other video (an older per-scene clip) with its own scene.
 */
export function clipSpan(timeline: ReelTimeline, index: number, clipId: string, partClips: readonly PartClip[] = []): ClipSpan {
  const part = partClips.find((p) => p.clipId === clipId)
  const scenes = part ? timeline.scenes.filter((s) => part.sceneIds.includes(s.scene.id)) : []
  if (scenes.length) return { start: Math.min(...scenes.map((s) => s.start)), end: Math.max(...scenes.map((s) => s.end)) }
  const own = timeline.scenes[index]
  return own ? { start: own.start, end: own.end } : { start: 0, end: timeline.duration }
}

/** How fast a video plays over its span: normal speed when it fits; a longer span plays it slower (never slower than minRate), then holds its last frame. */
export function clipRate(span: ClipSpan, clipSeconds: number): number {
  const length = span.end - span.start
  return length > clipSeconds ? Math.max(AI_VIDEO_PARTS.minRate, clipSeconds / length) : 1
}

/** Seconds into the video at reel time t: from its first frame at the span's start to its last frame. */
export function clipTime(t: number, span: ClipSpan, clipSeconds: number): number {
  const at = Math.max(0, (t - span.start) * clipRate(span, clipSeconds))
  return Math.min(at, Math.max(0, clipSeconds - 0.05))
}

/** Number of frames and the timestamp (µs) of frame i. */
export const frameCount = (duration: number, fps: number = REEL_VIDEO.fps) => Math.round(duration * fps)
export const frameTimestamp = (i: number, fps: number = REEL_VIDEO.fps) => Math.round((i * 1_000_000) / fps)
