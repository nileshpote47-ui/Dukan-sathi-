import { afterEach, describe, expect, it, vi } from 'vitest'
import { AI_CLIP, AI_VIDEO_PARTS } from '@/lib/config/ai-video'
import { FEATURE_KEYS } from '@/lib/config/billing'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { checkClipVideo } from '@/lib/media/video-file'
import { aiVideoPlanSchema, startAiClipSchema, writeAiVideoPartsSchema } from '@/lib/validation/ai-video'
import { AI_ERROR_MESSAGES, aiVideoErrorMessage } from '@/lib/ai/error-messages'
import { getVideoClipConfig } from '@/services/video/provider'
import { MockVideoClipProvider } from '@/services/video/providers/mock'
import { buildPartClipPrompt, CLIP_NEGATIVE_PROMPT } from '@/services/video/prompts'
import { splitIntoParts, storyboardKey, type PlannedPart } from '@/lib/media/ai-video-parts'
import { buildTimeline, clipRate, clipSpan, clipTime, sceneBackgrounds } from '@/lib/media/reel-timeline'
import { normalizeVideoParts, videoPartsJsonSchema } from '@/services/ai/output'
import { buildVideoPartsPrompt } from '@/services/ai/prompts'
import { GeminiProvider, type GeminiClient } from '@/services/ai/providers/gemini'
import { MockProvider } from '@/services/ai/providers/mock'
import { AIError, type VideoPartsRequest } from '@/services/ai/types'

const uuid = () => crypto.randomUUID()
const scene = (duration_seconds: number, text = 'Fresh cashews', visual = 'Close-up of cashews') => ({
  id: uuid(),
  duration_seconds,
  on_screen_text: text,
  voiceover_text: `${text} आजच घ्या`,
  visual_prompt: visual,
})

describe('AI video in parts: splitting the saved reel (owner request, 2026-12-05)', () => {
  const seconds = (parts: PlannedPart[]) => parts.map((p) => p.end - p.start)

  it('makes as few parts of whole scenes as it can, each at most 10 s and as even as possible', () => {
    expect(seconds(splitIntoParts([5, 5, 5, 5].map((d) => scene(d))))).toEqual([10, 10])
    expect(seconds(splitIntoParts([4, 4, 4, 4, 4, 4].map((d) => scene(d))))).toEqual([8, 8, 8])
    expect(seconds(splitIntoParts([3, 3, 3].map((d) => scene(d))))).toEqual([9])
    // No cut at 10 s: 6 + 6 + 8 rather than a part of 11 s.
    expect(seconds(splitIntoParts([3, 3, 3, 3, 3, 3, 2].map((d) => scene(d))))).toEqual([6, 6, 8])
    // A single scene longer than 10 s is its own part.
    expect(seconds(splitIntoParts([12, 3].map((d) => scene(d))))).toEqual([12, 3])
    expect(splitIntoParts([])).toEqual([])
  })

  it('always covers every scene once, in order, with matching times', () => {
    for (let run = 0; run < 200; run++) {
      const scenes = Array.from({ length: 3 + (run % 6) }, (_, i) => scene(1 + ((run * 7 + i * 5) % 15)))
      const parts = splitIntoParts(scenes)
      expect(parts.flatMap((p) => p.sceneIds)).toEqual(scenes.map((s) => s.id))
      expect(parts.length).toBeLessThanOrEqual(Math.min(scenes.length, AI_VIDEO_PARTS.maxParts))
      parts.forEach((p, i) => {
        expect(p.start).toBe(i ? parts[i - 1].end : 0)
        expect(p.end - p.start <= AI_VIDEO_PARTS.maxSeconds || p.sceneIds.length === 1).toBe(true)
      })
    }
  })

  it('notices when the storyboard changed after the parts were written', () => {
    const scenes = [scene(3), scene(4, 'Diwali offer', 'Lamps on the counter')]
    const key = storyboardKey(scenes)
    expect(storyboardKey(scenes.map((s) => ({ ...s })))).toBe(key)
    expect(storyboardKey([{ ...scenes[0], on_screen_text: 'Fresh almonds' }, scenes[1]])).not.toBe(key)
    expect(storyboardKey([scenes[0], { ...scenes[1], duration_seconds: 5 }])).not.toBe(key)
    expect(storyboardKey([scenes[1], scenes[0]])).not.toBe(key)
    expect(storyboardKey([scenes[0], { ...scenes[1], visual_prompt: 'Shop front' }])).not.toBe(key)
  })
})

describe('AI video in parts: what AI writes', () => {
  const context = { business: { name: 'Bharat Nutri Foods', category: 'grocery', location: 'Karmala' }, preferences: { language: 'mr' as const } }
  const request = (count: number, visual = 'Close-up of cashews'): VideoPartsRequest => ({
    context,
    reel: { title: 'काजू ऑफर', product: 'Cashews', language: 'mr' },
    parts: Array.from({ length: count }, (_, i) => ({ seconds: 8, scenes: [{ onScreenText: `ओळ ${i + 1}`, voiceover: 'आजच घ्या', visual }] })),
  })

  it('asks for one visual direction per part, from the owner text as data, with no words, prices or invented offers', () => {
    const prompt = buildVideoPartsPrompt(request(3))
    expect(prompt.user).toContain('PART 1 OF 3 (about 8 seconds of the reel; OWNER TEXT)')
    expect(prompt.user).toContain('PART 3 OF 3')
    expect(prompt.user).toContain('"""ओळ 2"""')
    expect(prompt.user).toContain('exactly 3 objects')
    expect(prompt.user).toContain('Marathi')
    expect(prompt.system).toMatch(/no text, letters, numbers, prices/)
    expect(prompt.system).toMatch(/Never invent offers/)
    expect(prompt.system).toContain('8-second')
  })

  it('keeps exactly one note and direction per part, on one line and within the limits', () => {
    const raw = { look: 'Warm light', parts: [{ summary: 'काजू  मिळ_तात', video_prompt: 'Slow push-in\non cashews' }, { summary: 'दुकान', video_prompt: 'x'.repeat(900) }] }
    const out = normalizeVideoParts('```json\n' + JSON.stringify(raw) + '\n```', 2)
    expect(out.look).toBe('Warm light')
    expect(out.parts[0]).toEqual({ summary: 'काजू मिळतात', prompt: 'Slow push-in on cashews' })
    expect(out.parts[1].prompt.length).toBeLessThanOrEqual(AI_VIDEO_PARTS.promptMax + 1)
    expect(() => normalizeVideoParts(JSON.stringify(raw), 3)).toThrow(/Expected 3/)
    expect(() => normalizeVideoParts(JSON.stringify({ parts: [{ summary: 'a' }] }), 1)).toThrow(/incomplete/)
    expect(() => normalizeVideoParts('not json', 1)).toThrow(AIError)
    expect(videoPartsJsonSchema(4).properties.parts).toMatchObject({ minItems: 4, maxItems: 4 })
  })

  it('the test writer answers every part and passes the video test markers through', async () => {
    const out = await new MockProvider(0).writeVideoParts(request(2, 'Cashews [mock:blocked]'))
    expect(out.parts).toHaveLength(2)
    expect(out.parts[0].summary).toBe('भाग 1: ओळ 1')
    expect(out.parts[1].prompt).toContain('[mock:blocked]')
    await expect(new MockProvider(0).writeVideoParts(request(1, '[mock:parts-fail]'))).rejects.toMatchObject({ code: 'unavailable' })
  })

  it('Gemini: one structured call with exactly as many parts as asked, no retries', async () => {
    const reply = { look: 'Warm light', parts: [{ summary: 'काजू', video_prompt: 'Cashews in a steel bowl' }] }
    const generateContent = vi.fn(async () => ({ text: JSON.stringify(reply), candidates: [{ finishReason: 'STOP' }] }))
    const provider = new GeminiProvider('gemini-3.5-flash', { client: { models: { generateContent } } as unknown as GeminiClient })
    await expect(provider.writeVideoParts(request(1))).resolves.toEqual({ look: 'Warm light', parts: [{ summary: 'काजू', prompt: 'Cashews in a steel bowl' }] })
    const params = (generateContent.mock.calls[0] as unknown as [{ config: Record<string, unknown> }])[0]
    expect(params.config).toMatchObject({ responseMimeType: 'application/json', responseJsonSchema: videoPartsJsonSchema(1), httpOptions: { retryOptions: { attempts: 1 } } })
    const blocked = new GeminiProvider('m', { client: { models: { generateContent: async () => ({ text: '', candidates: [{ finishReason: 'SAFETY' }] }) } } })
    await expect(blocked.writeVideoParts(request(1))).rejects.toMatchObject({ code: 'blocked' })
  })
})

describe('AI video in parts: one part video', () => {
  it('asks Veo for this part only: the shared look and the part direction quoted, visuals only', () => {
    const prompt = buildPartClipPrompt({
      businessCategory: 'grocery',
      location: 'Karmala',
      subject: 'Cashews ₹899/kg',
      look: 'Warm morning light in a small kirana shop',
      direction: 'Slow push-in on cashews in a steel bowl',
      part: 2,
      parts: 3,
    })
    expect(prompt).toContain('8-second vertical (9:16)')
    expect(prompt).toContain('part 2 of 3')
    expect(prompt).toContain('"""Cashews ₹899/kg"""')
    expect(prompt).toContain('LOOK (the same in every part of the reel): """Warm morning light in a small kirana shop"""')
    expect(prompt).toContain('THIS PART: """Slow push-in on cashews in a steel bowl"""')
    expect(prompt).toMatch(/No words, letters, numbers, prices, logos/)
    expect(CLIP_NEGATIVE_PROMPT).toMatch(/text.*prices.*logos/)
    const bare = buildPartClipPrompt({ businessCategory: 'x', location: null, subject: 'a"""b', look: '', direction: 'd', part: 1, parts: 1 })
    expect(bare).toContain('"""a"b"""')
    expect(bare).not.toContain('LOOK')
  })

  it('plays behind its own scenes, from the part start, a little slower for a longer part, then holds', () => {
    const scenes = [scene(4), scene(5), scene(4)].map((s) => ({ ...s, asset_id: null, transition: 'fade' as const }))
    const parts = [{ clipId: 'c1', sceneIds: [scenes[0].id, scenes[1].id] }]
    expect(sceneBackgrounds(scenes, ['photo'], parts)).toEqual(['c1', 'c1', 'photo'])
    // A voiceover of 18 s stretches the 13 s reel to 18.5 s: part 1 (9 s planned) now lasts 12.8 s.
    const timeline = buildTimeline(scenes, 18)
    const span = clipSpan(timeline, 1, 'c1', parts)
    expect(span.start).toBe(0)
    expect(span.end).toBeCloseTo((9 * 18.5) / 13)
    expect(clipRate(span, 8)).toBe(AI_VIDEO_PARTS.minRate)
    expect(clipTime(4, span, 8)).toBeCloseTo(3)
    expect(clipTime(12, span, 8)).toBeCloseTo(7.95)
    // A 9 s part plays the 8 s video at 8/9 speed, ending on its last frame.
    expect(clipRate({ start: 0, end: 9 }, 8)).toBeCloseTo(8 / 9)
    expect(clipRate({ start: 0, end: 6 }, 8)).toBe(1)
  })
})

describe('AI video clip files and config', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('the test clip is a valid portrait H.264 MP4 the reel maker can use', async () => {
    const provider = new MockVideoClipProvider()
    const { operation } = await provider.start({ prompt: 'shop', negativePrompt: CLIP_NEGATIVE_PROMPT })
    const status = await provider.check(operation)
    expect(status.done).toBe(true)
    const checked = checkClipVideo((status as { bytes: Uint8Array }).bytes)
    expect(checked).toMatchObject({ ok: true, info: { width: 720, height: 1280, videoCodec: 'avc1', duration: AI_CLIP.seconds } })
    await expect(provider.start({ prompt: '[mock:fail]', negativePrompt: '' })).rejects.toMatchObject({ code: 'unavailable' })
    const blocked = await provider.start({ prompt: '[mock:blocked]', negativePrompt: '' })
    await expect(provider.check(blocked.operation)).rejects.toMatchObject({ code: 'blocked' })
  })

  it('refuses files that are not a playable portrait clip', () => {
    expect(checkClipVideo(new TextEncoder().encode('<html>'))).toMatchObject({ ok: false, reason: 'not_mp4' })
  })

  it('uses Veo only with the Gemini key, and the test provider never in production', () => {
    vi.stubEnv('VIDEO_PROVIDER', '')
    vi.stubEnv('GEMINI_API_KEY', '')
    expect(getVideoClipConfig()).toBeNull()
    vi.stubEnv('GEMINI_API_KEY', 'k')
    expect(getVideoClipConfig()).toEqual({ provider: 'veo', model: null })
    vi.stubEnv('VIDEO_MODEL', 'veo-x-lite')
    expect(getVideoClipConfig()).toEqual({ provider: 'veo', model: 'veo-x-lite' })
    vi.stubEnv('VIDEO_PROVIDER', 'mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getVideoClipConfig()).toBeNull()
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(getVideoClipConfig()).toMatchObject({ provider: 'mock' })
  })

  it('is metered and rate limited, takes only ids from the browser, and has texts in mr/hi', () => {
    expect(FEATURE_KEYS).toContain('ai_video')
    expect(RATE_LIMITS.ai_video.limit).toBeGreaterThanOrEqual(5)
    const id = crypto.randomUUID()
    expect(startAiClipSchema.safeParse({ content_id: id, part_id: id }).success).toBe(true)
    expect(writeAiVideoPartsSchema.safeParse({ content_id: id }).success).toBe(true)
    // Only ids: no prompt, scene or owner id from the browser (the direction is read from the saved parts).
    expect(startAiClipSchema.safeParse({ content_id: id }).success).toBe(false)
    expect(startAiClipSchema.safeParse({ content_id: id, part_id: id, prompt: 'x' }).success).toBe(false)
    expect(writeAiVideoPartsSchema.safeParse({ content_id: id, owner_id: id }).success).toBe(false)
    const plan = {
      version: 1,
      key: 'v1-2-abcd',
      written_at: new Date().toISOString(),
      look: 'Warm light',
      parts: [{ id, scene_ids: [id], start: 0, end: 8, summary: 'भाग 1', prompt: 'Cashews' }],
    }
    expect(aiVideoPlanSchema.safeParse(plan).success).toBe(true)
    expect(aiVideoPlanSchema.safeParse({ ...plan, parts: [] }).success).toBe(false)
    expect(aiVideoPlanSchema.safeParse({ ...plan, parts: Array(9).fill(plan.parts[0]) }).success).toBe(false)
    const keys = Object.keys(en).filter((k) => k.startsWith('aiVideo.') || k.endsWith('.ai_video'))
    expect(keys.length).toBeGreaterThanOrEqual(18)
    for (const dict of [mr, hi] as Record<string, string>[]) for (const key of keys) expect(dict[key], key).toBeTruthy()
  })
})

describe('Veo clip start (Gemini API, not Vertex AI)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('starts the clip with predictLongRunning, the key in a header and the clip settings, and returns the operation', async () => {
    const { VeoClipProvider } = await import('@/services/video/providers/veo')
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ name: 'models/veo-lite/operations/op1' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const started = await new VeoClipProvider('test-key', 'veo-lite').start({ prompt: 'A shop', negativePrompt: 'text' })
    expect(started).toEqual({ operation: 'models/veo-lite/operations/op1', model: 'veo-lite' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/veo-lite:predictLongRunning')
    expect(url).not.toContain('test-key')
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key')
    expect(JSON.parse(String(init.body))).toEqual({
      instances: [{ prompt: 'A shop' }],
      parameters: { aspectRatio: AI_CLIP.aspectRatio, resolution: AI_CLIP.resolution, durationSeconds: AI_CLIP.seconds, negativePrompt: 'text' },
    })
  })

  it('turns a refused start into a friendly error (429 → rate_limited, 403 → not_configured)', async () => {
    const { VeoClipProvider } = await import('@/services/video/providers/veo')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{}}', { status: 429 })))
    await expect(new VeoClipProvider('k', 'veo-lite').start({ prompt: 'p', negativePrompt: '' })).rejects.toMatchObject({ code: 'rate_limited' })
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{}}', { status: 403 })))
    await expect(new VeoClipProvider('k', 'veo-lite').start({ prompt: 'p', negativePrompt: '' })).rejects.toMatchObject({ code: 'not_configured' })
  })
})

describe('AI video paused message (owner\'s request, 2026-12-05)', () => {
  it('shows "paused, nothing taken" when the video AI is not open for the key or its limit is used up', () => {
    expect(aiVideoErrorMessage('not_configured', AI_ERROR_MESSAGES.not_configured)).toBe('aiVideo.error.paused')
    expect(aiVideoErrorMessage('quota_exceeded', 'aiVideo.error.failed')).toBe('aiVideo.error.paused')
  })
  it('keeps the other messages', () => {
    expect(aiVideoErrorMessage('unavailable', AI_ERROR_MESSAGES.unavailable)).toBe('ai.error.failed')
    expect(aiVideoErrorMessage('rate_limited', AI_ERROR_MESSAGES.rate_limited)).toBe('ai.error.rateLimited')
    expect(aiVideoErrorMessage('timeout', 'aiVideo.error.failed')).toBe('aiVideo.error.failed')
  })
  it('is written in all three languages and says nothing was taken', () => {
    expect(en['aiVideo.error.paused']).toMatch(/Nothing was taken from your plan/)
    expect(mr['aiVideo.error.paused']).toMatch(/काहीही कापलं गेलं नाही/)
    expect(hi['aiVideo.error.paused']).toMatch(/कुछ नहीं काटा गया/)
    expect(en['aiVideo.error.paused']).not.toMatch(/administrator/)
  })
})
