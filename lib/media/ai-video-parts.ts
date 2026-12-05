import { AI_CLIP, AI_VIDEO_PARTS } from '@/lib/config/ai-video'
import type { StoryboardScene } from '@/lib/media/storyboard'

/*
 * AI video in parts (owner's request, 2026-12-05). One short AI video made for a whole reel comes out rushed. The saved storyboard is split into parts of whole scenes, about 8-10 seconds each; AI writes
 * what each part shows and the owner makes the parts' videos one by one. Pure: shared by the server and tests.
 */

export interface PlannedPart {
  /** The part's scenes, in order (StoryboardScene.id). */
  sceneIds: string[]
  /** Planned seconds from the start of the reel (the saved scene durations). */
  start: number
  end: number
}

type TimedSource = Pick<StoryboardScene, 'id' | 'duration_seconds'>

/**
 * Whole scenes in parts of at most `maxSeconds` (a single longer scene is its own part), as even as possible and as
 * few as possible: 20 s → 10 + 10, 24 s → 8 + 8 + 8, 9 s → one part.
 */
export function splitIntoParts(scenes: TimedSource[], maxSeconds: number = AI_VIDEO_PARTS.maxSeconds): PlannedPart[] {
  if (!scenes.length) return []
  const ends: number[] = []
  let total = 0
  for (const scene of scenes) ends.push((total += scene.duration_seconds))

  const build = (cuts: number[]): PlannedPart[] => {
    const bounds = [0, ...cuts, scenes.length]
    return bounds.slice(1).map((to, i) => {
      const from = bounds[i]
      return { sceneIds: scenes.slice(from, to).map((s) => s.id), start: from ? ends[from - 1] : 0, end: ends[to - 1] }
    })
  }

  for (let n = Math.max(1, Math.ceil(total / maxSeconds)); n <= scenes.length; n++) {
    // Cut after the scene whose end is nearest to k/n of the reel, keeping at least one scene for every later part.
    const cuts: number[] = []
    let before = 0
    for (let k = 1; k < n; k++) {
      const target = (total * k) / n
      let best = before + 1
      for (let count = before + 1; count <= scenes.length - (n - k); count++) {
        if (Math.abs(ends[count - 1] - target) < Math.abs(ends[best - 1] - target)) best = count
      }
      cuts.push(best)
      before = best
    }
    const parts = build(cuts)
    if (parts.every((p) => p.end - p.start <= maxSeconds || p.sceneIds.length === 1)) return parts
  }
  return build(scenes.slice(1).map((_, i) => i + 1))
}

/** How long a part's AI video is made: the part's own length in whole seconds, within what the model makes (3-10 s). */
export function partClipSeconds(part: { start: number; end: number }): number {
  const seconds = Math.round(part.end - part.start)
  return Math.min(AI_CLIP.maxSeconds, Math.max(AI_CLIP.minSeconds, Number.isFinite(seconds) ? seconds : AI_CLIP.seconds))
}

/**
 * A fingerprint of what the parts were written from (scene order, times, texts and "what to show"). When the owner
 * changes the storyboard after the parts were written, the parts no longer fit and are written again.
 * Change detection only (FNV-1a), not security.
 */
export function storyboardKey(scenes: Pick<StoryboardScene, 'id' | 'duration_seconds' | 'on_screen_text' | 'voiceover_text' | 'visual_prompt'>[]): string {
  const text = JSON.stringify(scenes.map((s) => [s.id, s.duration_seconds, s.on_screen_text, s.voiceover_text, s.visual_prompt]))
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `v1-${scenes.length}-${hash.toString(16).padStart(8, '0')}`
}
