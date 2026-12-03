import { describe, expect, it } from 'vitest'
import { REEL_VIDEO } from '@/lib/config/media'
import { acceptsVideo, needsVideo } from '@/lib/config/publishing'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { buildTimeline, fitText, frameAt, frameCount, frameTimestamp, wrapText } from '@/lib/media/reel-timeline'
import { checkReelVideo } from '@/lib/media/video-file'
import { validateDraft } from '@/lib/publishing/compose'
import { saveReelVideoSchema } from '@/lib/validation/reel-video'
import { youtubeText } from '@/services/publishing/providers/google'

const scene = (id: string, seconds: number, transition: 'cut' | 'fade' | 'slide' = 'fade') => ({
  id,
  on_screen_text: `Scene ${id}`,
  asset_id: null,
  transition,
  duration_seconds: seconds,
})

describe('reel video timeline', () => {
  it('follows the storyboard and stretches every scene alike until the voice ends (within 60 s)', () => {
    const t = buildTimeline([scene('a', 4), scene('b', 4), scene('c', 4)])
    expect(t.duration).toBe(12)
    expect(t.scenes.map((s) => [s.start, s.end])).toEqual([[0, 4], [4, 8], [8, 12]])
    // A 15.2 s voice: the reel lasts 15.7 s and each scene gets the same share, so the voice stays with its text.
    const long = buildTimeline([scene('a', 4), scene('b', 4), scene('c', 4)], 15.2)
    expect(long.duration).toBe(15.7)
    expect(long.scenes[0].end).toBeCloseTo(15.7 / 3)
    expect(long.scenes[1].end).toBeCloseTo((2 * 15.7) / 3)
    expect(long.scenes[2].end).toBe(15.7)
    // Never longer than a reel may be; a short voice never shortens the video.
    expect(buildTimeline([scene('a', 10), scene('b', 10)], 90).duration).toBe(60)
    expect(buildTimeline([scene('a', 6), scene('b', 6)], 3).duration).toBe(12)
  })

  it('cross-fades into the next scene near the end, except into a "cut" scene', () => {
    const t = buildTimeline([scene('a', 4), scene('b', 4), scene('c', 4, 'cut')])
    expect(frameAt(t, 1)).toMatchObject({ index: 0, fadeIn: 0 })
    expect(frameAt(t, 4 - REEL_VIDEO.fadeSeconds / 2).fadeIn).toBeCloseTo(0.5)
    expect(frameAt(t, 7.9)).toMatchObject({ index: 1, fadeIn: 0 }) // next is a cut
    expect(frameAt(t, 11.99).index).toBe(2)
    expect(frameAt(t, 99).index).toBe(2)
    expect(frameCount(12)).toBe(360)
    expect(frameTimestamp(30)).toBe(1_000_000)
  })

  it('wraps and fits on-screen text (Marathi words included)', () => {
    const measure = (s: string, size = 10) => s.length * size
    expect(wrapText('दिवाळी ऑफर काजू ₹899', 100, (s) => measure(s))).toEqual(['दिवाळी ऑफर', 'काजू ₹899'])
    expect(wrapText('one\ntwo', 1000, (s) => measure(s))).toEqual(['one', 'two'])
    const fitted = fitText('a b c d e f g h', 40, 2, { max: 20, min: 8 }, measure)
    expect(fitted.lines.length).toBeLessThanOrEqual(2)
    expect(fitted.size).toBeLessThan(20)
  })
})

/* A tiny MP4 made of boxes, enough for the checker: ftyp, moov(mvhd, trak(tkhd, mdia(hdlr, minf(stbl(stsd))))). */
function box(type: string, ...parts: Uint8Array[]): Uint8Array {
  const size = 8 + parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(size)
  new DataView(out.buffer).setUint32(0, size)
  out.set([...type].map((c) => c.charCodeAt(0)), 4)
  let at = 8
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
const bytes = (n: number, fill: (v: DataView) => void = () => undefined) => {
  const b = new Uint8Array(n)
  fill(new DataView(b.buffer))
  return b
}
function track(handler: 'vide' | 'soun', codec: string, width = 0, height = 0) {
  const tkhd = box('tkhd', bytes(84, (v) => {
    v.setUint32(76, width << 16)
    v.setUint32(80, height << 16)
  }))
  const hdlr = box('hdlr', bytes(24, (v) => [...handler].forEach((c, i) => v.setUint8(8 + i, c.charCodeAt(0)))))
  const stsd = box('stsd', bytes(8, (v) => v.setUint32(4, 1)), box(codec, bytes(16)))
  return box('trak', tkhd, box('mdia', hdlr, box('minf', box('stbl', stsd))))
}
function mp4(opts: { seconds?: number; width?: number; height?: number; video?: string; audio?: string | null; noMoov?: boolean } = {}) {
  const { seconds = 12, width = 720, height = 1280, video = 'avc1', audio = 'mp4a' } = opts
  const ftyp = box('ftyp', new Uint8Array([...'isom'].map((c) => c.charCodeAt(0))), bytes(4))
  if (opts.noMoov) return box('ftyp', bytes(8))
  const mvhd = box('mvhd', bytes(100, (v) => {
    v.setUint32(12, 1000)
    v.setUint32(16, Math.round(seconds * 1000))
  }))
  const tracks = [track('vide', video, width, height), ...(audio ? [track('soun', audio)] : [])]
  const moov = box('moov', mvhd, ...tracks)
  const out = new Uint8Array(ftyp.length + moov.length)
  out.set(ftyp)
  out.set(moov, ftyp.length)
  return out
}

describe('reel video file check (by content)', () => {
  it('accepts a 9:16 H.264 MP4 of 8–60 s with AAC, Opus or no sound', () => {
    expect(checkReelVideo(mp4())).toEqual({ ok: true, info: { duration: 12, width: 720, height: 1280, videoCodec: 'avc1', audioCodec: 'mp4a' } })
    expect(checkReelVideo(mp4({ audio: 'Opus' }))).toMatchObject({ ok: true, info: { audioCodec: 'Opus' } })
    expect(checkReelVideo(mp4({ audio: null }))).toMatchObject({ ok: true, info: { audioCodec: null } })
    expect(checkReelVideo(mp4({ width: 1080, height: 1920 })).ok).toBe(true)
  })

  it('refuses anything else', () => {
    expect(checkReelVideo(new TextEncoder().encode('<html>not a video</html>'))).toMatchObject({ ok: false, reason: 'not_mp4' })
    expect(checkReelVideo(mp4({ noMoov: true }))).toMatchObject({ ok: false, reason: 'no_index' })
    expect(checkReelVideo(mp4({ video: 'hvc1' }))).toMatchObject({ ok: false, reason: 'codec' })
    expect(checkReelVideo(mp4({ audio: 'ac-3' }))).toMatchObject({ ok: false, reason: 'codec' })
    expect(checkReelVideo(mp4({ width: 1280, height: 720 }))).toMatchObject({ ok: false, reason: 'size' })
    expect(checkReelVideo(mp4({ width: 2160, height: 3840 }))).toMatchObject({ ok: false, reason: 'size' })
    expect(checkReelVideo(mp4({ seconds: 3 }))).toMatchObject({ ok: false, reason: 'duration' })
    expect(checkReelVideo(mp4({ seconds: 75 }))).toMatchObject({ ok: false, reason: 'duration' })
  })

  it('takes only the item and the path from the browser', () => {
    const id = crypto.randomUUID()
    expect(saveReelVideoSchema.safeParse({ content_id: id, path: `x/videos/${id}/a.mp4` }).success).toBe(true)
    expect(saveReelVideoSchema.safeParse({ content_id: id, path: 'x/videos/a.mp4', owner_id: 'y' }).success).toBe(false)
  })
})

describe('publishing reel videos', () => {
  const video = { width: 720, height: 1280, mimeType: 'video/mp4', kind: 'video' as const, audioCodec: 'mp4a' }
  const picture = { width: 1080, height: 1350, mimeType: 'image/png' }
  const keys = (issues: { key: string }[]) => issues.map((i) => i.key)

  it('Instagram and Facebook take the video as a Reel, YouTube only takes the video', () => {
    expect(acceptsVideo('INSTAGRAM') && acceptsVideo('FACEBOOK') && acceptsVideo('YOUTUBE')).toBe(true)
    expect(acceptsVideo('WHATSAPP') || acceptsVideo('GOOGLE_BUSINESS_PROFILE')).toBe(false)
    expect(needsVideo('YOUTUBE')).toBe(true)
    // 9:16 is outside Instagram's picture aspect range, but fine for a Reel.
    expect(validateDraft({ channel: 'INSTAGRAM', caption: 'Diwali offer', media: video, scheduledFor: null })).toEqual([])
    expect(validateDraft({ channel: 'FACEBOOK', caption: '', media: video, scheduledFor: null })).toEqual([])
    expect(validateDraft({ channel: 'YOUTUBE', caption: 'Diwali offer', media: video, scheduledFor: null })).toEqual([])
    expect(keys(validateDraft({ channel: 'YOUTUBE', caption: 'x', media: picture, scheduledFor: null }))).toEqual(['publishing.validation.needsVideo'])
    expect(keys(validateDraft({ channel: 'GOOGLE_BUSINESS_PROFILE', caption: 'x', media: video, scheduledFor: null }))).toEqual(['publishing.validation.noVideo'])
  })

  it('Instagram refuses a video whose sound is not AAC', () => {
    expect(keys(validateDraft({ channel: 'INSTAGRAM', caption: 'x', media: { ...video, audioCodec: 'Opus' }, scheduledFor: null }))).toContain('publishing.validation.instagramSound')
    expect(validateDraft({ channel: 'INSTAGRAM', caption: 'x', media: { ...video, audioCodec: null }, scheduledFor: null })).toEqual([])
    expect(validateDraft({ channel: 'FACEBOOK', caption: 'x', media: { ...video, audioCodec: 'Opus' }, scheduledFor: null })).toEqual([])
  })

  it('YouTube title is the first caption line (≤ 100 characters, no < >)', () => {
    expect(youtubeText('\nDiwali offer <today>\nCashews ₹899/kg #diwali')).toEqual({ title: 'Diwali offer today', description: 'Diwali offer today\nCashews ₹899/kg #diwali' })
    expect(youtubeText('x'.repeat(150)).title).toHaveLength(100)
    expect(youtubeText('').title).toBe('Reel')
  })

  it('every reel video text exists in Marathi and Hindi', () => {
    const wanted = Object.keys(en).filter((k) => k.startsWith('reelVideo.') || ['media.type.VIDEO', 'publishing.form.pictureOrVideo', 'publishing.form.videoBadge', 'publishing.form.youtubePrivate', 'publishing.validation.noVideo', 'publishing.validation.instagramSound', 'publishing.form.needsVideo'].includes(k))
    expect(wanted.length).toBeGreaterThan(30)
    for (const dict of [mr, hi] as Record<string, string>[]) for (const key of wanted) expect(dict[key], key).toBeTruthy()
  })
})
