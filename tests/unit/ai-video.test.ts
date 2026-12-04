import { afterEach, describe, expect, it, vi } from 'vitest'
import { AI_CLIP } from '@/lib/config/ai-video'
import { FEATURE_KEYS } from '@/lib/config/billing'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { checkClipVideo } from '@/lib/media/video-file'
import { startAiClipSchema } from '@/lib/validation/ai-video'
import { getVideoClipConfig } from '@/services/video/provider'
import { MockVideoClipProvider } from '@/services/video/providers/mock'
import { buildReelClipPrompt, CLIP_NEGATIVE_PROMPT } from '@/services/video/prompts'
import { reelClipShots, type StoryboardScene } from '@/lib/media/storyboard'

describe('AI video clip prompt (one per reel)', () => {
  it('asks for visuals only, follows the scenes in order, quotes the owner text and never invents text, prices or logos', () => {
    const prompt = buildReelClipPrompt({
      businessCategory: 'grocery',
      location: 'Karmala',
      subject: 'Cashews ₹899/kg',
      shots: ['Close-up of cashews in a steel bowl', 'Inside the shop: shelves and products'],
    })
    expect(prompt).toContain('8-second vertical (9:16)')
    expect(prompt).toContain('"""Cashews ₹899/kg"""')
    expect(prompt).toContain('1. """Close-up of cashews in a steel bowl"""')
    expect(prompt).toContain('2. """Inside the shop: shelves and products"""')
    expect(prompt).toContain('kirana')
    expect(prompt).toMatch(/No words, letters, numbers, prices, logos/)
    expect(CLIP_NEGATIVE_PROMPT).toMatch(/text.*prices.*logos/)
    // Owner text cannot break out of its quotes; no shots → calm shots of the shop.
    const bare = buildReelClipPrompt({ businessCategory: 'x', location: null, subject: 'a"""b', shots: [] })
    expect(bare).toContain('"""a"b"""')
    expect(bare).toContain('calm shots of the shop')
  })

  it('takes the scenes\' "what to show" in order, without repeats or the default text/name-board directions', () => {
    const scene = (scene_type: StoryboardScene['scene_type'], visual_prompt: string) => ({ scene_type, visual_prompt })
    const shots = reelClipShots(
      [
        scene('TEXT', 'Bold opening text on a clean, colourful background.'),
        scene('PRODUCT', 'Close-up of cashews'),
        scene('IMAGE', 'Inside the shop: shelves and products, bright and welcoming.'),
        scene('IMAGE', 'Inside the shop: shelves and products, bright and welcoming.'),
        scene('BRAND', 'The shop front with its name board clearly visible.'),
        scene('TEXT', 'Farmer smiling in a green field'),
        scene('CTA', ''),
      ],
      'Cashews',
      4,
    )
    expect(shots).toEqual(['Close-up of cashews', 'Inside the shop: shelves and products, bright and welcoming.', 'Farmer smiling in a green field'])
    expect(reelClipShots([scene('IMAGE', 'a'), scene('IMAGE', 'b'), scene('IMAGE', 'c')], null, 2)).toEqual(['a', 'b'])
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
    expect(startAiClipSchema.safeParse({ content_id: id }).success).toBe(true)
    // Only the reel: no scene, prompt or owner id from the browser.
    expect(startAiClipSchema.safeParse({ content_id: id, scene_id: id }).success).toBe(false)
    expect(startAiClipSchema.safeParse({ content_id: id, prompt: 'x' }).success).toBe(false)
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
