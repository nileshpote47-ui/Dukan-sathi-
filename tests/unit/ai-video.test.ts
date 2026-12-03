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
import { buildClipPrompt, CLIP_NEGATIVE_PROMPT } from '@/services/video/prompts'

describe('AI video clip prompt', () => {
  it('asks for visuals only, quotes the owner text and never invents text, prices or logos', () => {
    const prompt = buildClipPrompt({ businessCategory: 'grocery', location: 'Karmala', subject: 'Cashews ₹899/kg', visual: 'Close-up of cashews in a steel bowl' })
    expect(prompt).toContain('8-second vertical (9:16)')
    expect(prompt).toContain('"""Cashews ₹899/kg"""')
    expect(prompt).toContain('"""Close-up of cashews in a steel bowl"""')
    expect(prompt).toContain('kirana')
    expect(prompt).toMatch(/No words, letters, numbers, prices, logos/)
    expect(CLIP_NEGATIVE_PROMPT).toMatch(/text.*prices.*logos/)
    // Owner text cannot break out of its quotes.
    expect(buildClipPrompt({ businessCategory: 'x', location: null, subject: 'a"""b', visual: null })).toContain('"""a"b"""')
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
    expect(startAiClipSchema.safeParse({ content_id: id, scene_id: id }).success).toBe(true)
    expect(startAiClipSchema.safeParse({ content_id: id, scene_id: id, prompt: 'x' }).success).toBe(false)
    const keys = Object.keys(en).filter((k) => k.startsWith('aiVideo.') || k.endsWith('.ai_video'))
    expect(keys.length).toBeGreaterThanOrEqual(18)
    for (const dict of [mr, hi] as Record<string, string>[]) for (const key of keys) expect(dict[key], key).toBeTruthy()
  })
})
