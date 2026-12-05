import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { STOCK_LINKS_MAX_AGE_MS } from '@/lib/config/stock'
import { MockStockProvider } from '@/services/stock/providers/mock'
import { searchStockPhotos } from '@/services/stock/service'
import { getTranslateProviderId } from '@/services/translate/provider'
import { MockTranslateProvider } from '@/services/translate/providers/mock'
import { SarvamTranslateProvider } from '@/services/translate/providers/sarvam'
import { cleanSearchWords, searchWordsInEnglish } from '@/services/translate/service'

/*
 * Marathi/Hindi stock-photo search (owner's request, 2026-12-05): the words are translated to English on the
 * server before Pixabay (English only) is searched. No real API is called here.
 */

// The cache is a pass-through here; `stale` makes it hand back an old result, as Next.js does once after expiry.
let stale = false
vi.mock('next/cache', () => ({
  unstable_cache:
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    async (...args: A) => {
      const value = await fn(...args)
      return stale && value && typeof value === 'object' && 'fetchedAt' in value ? { ...value, fetchedAt: Date.now() - STOCK_LINKS_MAX_AGE_MS - 1 } : value
    },
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({}) }))

beforeEach(() => {
  stale = false
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('Sarvam translate provider', () => {
  it('sends the words, the language and English as the target, with the key only in its header', async () => {
    const fetchImpl = vi.fn(async () => json({ translated_text: 'Diwali lamps', source_language_code: 'mr-IN' }))
    const provider = new SarvamTranslateProvider({ apiKey: 'sk_test', fetchImpl })
    await expect(provider.toEnglish('दिवाळी दिवे', 'mr-IN')).resolves.toBe('Diwali lamps')
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(String(url)).toBe('https://api.sarvam.ai/translate')
    expect((init!.headers as Record<string, string>)['api-subscription-key']).toBe('sk_test')
    const body = JSON.parse(String(init!.body))
    expect(body).toEqual({ input: 'दिवाळी दिवे', source_language_code: 'mr-IN', target_language_code: 'en-IN', model: 'mayura:v1', mode: 'formal' })
    expect(String(init!.body)).not.toContain('sk_test')
  })

  it('maps errors to safe codes and refuses without a key', async () => {
    const answer = (response: Response) => new SarvamTranslateProvider({ apiKey: 'k', fetchImpl: (async () => response) as unknown as typeof fetch })
    await expect(new SarvamTranslateProvider().toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'not_configured' })
    await expect(answer(json({ error: { code: 'invalid_api_key_error' } }, 403)).toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'not_configured' })
    await expect(answer(json({ error: { code: 'insufficient_quota_error' } }, 402)).toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'quota_exceeded' })
    await expect(answer(json({}, 429)).toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'rate_limited' })
    await expect(answer(json({ translated_text: '  ' })).toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'empty_response' })
    await expect(answer(new Response('not json')).toEnglish('काजू', 'auto')).rejects.toMatchObject({ code: 'invalid_response' })
  })
})

describe('search words in English', () => {
  it('keeps only plain search words', () => {
    expect(cleanSearchWords('  Diwali Lamps!  ')).toBe('diwali lamps')
    expect(cleanSearchWords('Cashew "nuts" (dry-fruit), ₹899')).toBe('cashew nuts dry-fruit 899')
    expect(cleanSearchWords('काजू')).toBe('')
  })

  it('is chosen from server-only settings; the test translator never runs in production', () => {
    vi.stubEnv('SARVAM_API_KEY', '')
    vi.stubEnv('TRANSLATE_PROVIDER', '')
    expect(getTranslateProviderId()).toBeNull()
    vi.stubEnv('SARVAM_API_KEY', 'k')
    expect(getTranslateProviderId()).toBe('sarvam')
    vi.stubEnv('TRANSLATE_PROVIDER', 'mock')
    expect(getTranslateProviderId()).toBe('mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getTranslateProviderId()).toBeNull()
  })

  it('translates Marathi/Hindi searches only; English searches are not sent anywhere', async () => {
    vi.stubEnv('TRANSLATE_PROVIDER', 'mock')
    const spy = vi.spyOn(MockTranslateProvider.prototype, 'toEnglish')
    await expect(searchWordsInEnglish('दिवाळी दिवे')).resolves.toBe('diwali lamps')
    expect(spy).toHaveBeenLastCalledWith('दिवाळी दिवे', 'mr-IN')
    // No Marathi/Hindi sign in a single word: the translator decides.
    await expect(searchWordsInEnglish('मिठाई')).resolves.toBe('sweets')
    expect(spy).toHaveBeenLastCalledWith('मिठाई', 'auto')
    await expect(searchWordsInEnglish('आमच्या दुकानात काजू मिळतात')).resolves.toBe('indian shop')
    expect(spy).toHaveBeenLastCalledWith('आमच्या दुकानात काजू मिळतात', 'mr-IN')
    spy.mockClear()
    await expect(searchWordsInEnglish('shopping bags')).resolves.toBeNull()
    expect(spy).not.toHaveBeenCalled()
  })

  it('falls back to the owner\'s own words when translation is off or fails', async () => {
    vi.stubEnv('SARVAM_API_KEY', '')
    vi.stubEnv('TRANSLATE_PROVIDER', '')
    await expect(searchWordsInEnglish('दिवाळी दिवे')).resolves.toBeNull()
    vi.stubEnv('TRANSLATE_PROVIDER', 'mock')
    await expect(searchWordsInEnglish('अयशस्वी शोध')).resolves.toBeNull()
  })
})

describe('stock search with translation and fresh links', () => {
  beforeEach(() => {
    vi.stubEnv('STOCK_PROVIDER', 'mock')
    vi.stubEnv('TRANSLATE_PROVIDER', 'mock')
  })

  it('searches Pixabay with the English words and says which words were used', async () => {
    const spy = vi.spyOn(MockStockProvider.prototype, 'search')
    const result = await searchStockPhotos('दिवाळी दिवे', 1)
    expect(spy).toHaveBeenCalledWith('diwali lamps', 1)
    expect(result.searchedFor).toBe('diwali lamps')
    expect(result.photos.length).toBeGreaterThan(0)
    expect('fetchedAt' in result).toBe(false)
    const english = await searchStockPhotos('Shopping Bags', 1)
    expect(spy).toHaveBeenLastCalledWith('shopping bags', 1)
    expect(english.searchedFor).toBeUndefined()
  })

  it('asks again when the cached result is old enough for its photo links to have expired', async () => {
    const spy = vi.spyOn(MockStockProvider.prototype, 'search')
    await searchStockPhotos('saree', 1)
    expect(spy).toHaveBeenCalledTimes(1)
    stale = true
    spy.mockClear()
    const result = await searchStockPhotos('saree', 1)
    expect(spy).toHaveBeenCalledTimes(2)
    expect('fetchedAt' in result).toBe(false)
  })

  it('gives every photo a permanent small preview to fall back on', async () => {
    const { photos } = await searchStockPhotos('expired links', 1)
    expect(photos.every((p) => p.thumbUrl)).toBe(true)
    expect(photos[0].previewUrl).not.toBe(photos[0].thumbUrl)
  })
})

describe('search texts', () => {
  it('exist in English, Marathi and Hindi and invite Marathi/Hindi words', () => {
    for (const dict of [en, mr, hi] as Record<string, string>[]) {
      expect(dict['stock.searchedFor']).toContain('{words}')
      expect(dict['stock.placeholder']).toContain('काजू')
      expect(dict['ai.error.quota']).toBeTruthy()
    }
  })
})
