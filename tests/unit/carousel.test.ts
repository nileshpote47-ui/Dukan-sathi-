import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CAROUSEL_ASPECT_RATIOS, CAROUSEL_SLIDES } from '@/lib/config/media'
import { carouselDefaults, carouselFromSaved, moveSlide, slidePoints } from '@/lib/media/carousel'
import { carouselSlideSpecSchema, saveCarouselSchema, savedCarouselSchema } from '@/lib/validation/carousel'
import { generatedCopySchema, normalizeAIOutput, normalizeSlidePoints, outputJsonSchema, OUTPUT_SPEC, SLIDE_POINTS_MAX } from '@/services/ai/output'
import { MockProvider } from '@/services/ai/providers/mock'
import { buildPrompt } from '@/services/ai/prompts'
import { MetaConnector } from '@/services/publishing/providers/meta'
import type { PublishRequest } from '@/services/publishing/types'

const uuid = () => crypto.randomUUID()
const texts = (headline: string) => ({ headline, body: '', badge: '', cta: '', businessName: 'Anand Kirana', footer: 'Shirur · 9876543210' })

const item = {
  title: 'Diwali dry fruits',
  content_type: 'CAROUSEL',
  product_name: 'Cashews',
  price: '₹899/kg',
  offer_text: '20% off',
  description: 'Fresh cashews from Goa. Packed daily. Gift boxes available!',
  call_to_action: null,
  template: null,
}
const business = {
  business_name: 'Anand Kirana',
  village: 'Shirur',
  taluka: null,
  district: 'Pune',
  phone: '9876543210',
  whatsapp_number: null,
  preferred_cta: 'Visit today',
}

describe('carousel AI copy', () => {
  it('asks for a cover line, one point per slide, a caption, CTA and hashtags', () => {
    expect(OUTPUT_SPEC.CAROUSEL.map((s) => s.field)).toEqual(['headline', 'slide_points', 'primary_text', 'call_to_action', 'hashtags'])
    const schema = outputJsonSchema('CAROUSEL') as { properties: Record<string, { type: string; maxItems?: number }>; required: string[] }
    expect(schema.properties.slides).toMatchObject({ type: 'array', maxItems: SLIDE_POINTS_MAX })
    expect(schema.required).toContain('slides')
  })

  it('cleans points: list markers and numbers removed, at most 6, long lines cut, empty lines dropped', () => {
    expect(normalizeSlidePoints(['1. Fresh stock', '- Free delivery', '• **Gift boxes**', '  ', '२) देशी तूप'])).toBe('Fresh stock\nFree delivery\nGift boxes\nदेशी तूप')
    expect(normalizeSlidePoints('a\nb\nc\nd\ne\nf\ng\nh')!.split('\n')).toHaveLength(6)
    const long = normalizeSlidePoints([`${'word '.repeat(40)}end`])!
    expect(long.length).toBeLessThanOrEqual(91)
    expect(long.endsWith('…')).toBe(true)
    expect(normalizeSlidePoints([])).toBeUndefined()
    expect(normalizeSlidePoints(42)).toBeUndefined()
  })

  it('normalizes provider output and refuses a carousel without points', () => {
    const out = normalizeAIOutput('CAROUSEL', { headline: 'Diwali dry fruits', slides: ['Fresh cashews', 'Gift boxes'], caption: 'Order now.', call_to_action: 'Call us' })
    expect(out.slide_points).toBe('Fresh cashews\nGift boxes')
    expect(out.primary_text).toBe('Order now.')
    expect(() => normalizeAIOutput('CAROUSEL', { headline: 'x', caption: 'y', call_to_action: 'z' })).toThrow()
  })

  it('the prompt names the carousel and its keys', () => {
    const { user: prompt } = buildPrompt({
      context: { business: { name: 'Anand Kirana', category: 'KIRANA' }, preferences: { language: 'en' } },
      request: { type: 'CAROUSEL', title: 'Diwali dry fruits' },
      generation: { language: 'en' },
    })
    expect(prompt).toContain('carousel')
    expect(prompt).toContain('"slides"')
  })

  it('mock output uses only the owner’s details, word for word', async () => {
    const out = await new MockProvider(0).generateContent({
      context: { business: { name: 'Anand Kirana', category: 'KIRANA', location: 'Shirur' }, preferences: { language: 'en' } },
      request: { type: 'CAROUSEL', title: 'Diwali dry fruits', product: 'Cashews', offer: '20% off', price: '₹899/kg' },
      generation: { language: 'en' },
    })
    const lines = out.slide_points!.split('\n')
    expect(lines.length).toBeGreaterThanOrEqual(3)
    expect(lines).toContain('Offer: 20% off')
    expect(lines).toContain('₹899/kg')
  })

  it('edited points are cleaned when the copy is saved', () => {
    const parsed = generatedCopySchema.parse({ headline: 'Cover', slide_points: '1) First\n\n- Second\n' })
    expect(parsed.slide_points).toBe('First\nSecond')
    expect(generatedCopySchema.parse({ headline: 'Cover', slide_points: '  ' }).slide_points).toBeUndefined()
  })
})

describe('carousel defaults and editing', () => {
  it('cover → one slide per point → closing call to action; shop details on every slide', () => {
    const draft = carouselDefaults(item, { headline: 'Diwali dry fruits', slide_points: 'Fresh cashews\nGift boxes', call_to_action: 'Order on WhatsApp' }, business)
    expect(draft.aspectRatio).toBe('4:5')
    expect(draft.template).toBe('product-showcase')
    expect(draft.slides.map((s) => s.texts.headline)).toEqual(['Diwali dry fruits', 'Fresh cashews', 'Gift boxes', 'Order on WhatsApp'])
    expect(draft.slides.every((s) => s.texts.businessName === 'Anand Kirana' && s.texts.footer === 'Shirur · 9876543210')).toBe(true)
    expect(new Set(draft.slides.map((s) => s.id)).size).toBe(draft.slides.length)
  })

  it('the owner’s product, offer and price always appear word for word', () => {
    const draft = carouselDefaults(item, { headline: 'Diwali dry fruits', slide_points: 'Fresh stock', call_to_action: 'Visit' }, business)
    const all = draft.slides.map((s) => Object.values(s.texts).join('\n')).join('\n')
    for (const fact of ['Cashews', '₹899/kg', '20% off']) expect(all).toContain(fact)
  })

  it('without AI copy the description gives the points; never more than 10 slides', () => {
    expect(slidePoints(null, item.description)).toEqual(['Fresh cashews from Goa.', 'Packed daily.', 'Gift boxes available!'])
    const many = Array.from({ length: 20 }, (_, i) => `Point ${i + 1}`).join('\n')
    expect(carouselDefaults(item, { slide_points: many }, business).slides).toHaveLength(CAROUSEL_SLIDES.max)
    expect(carouselDefaults({ ...item, description: null }, null, business).slides.length).toBeGreaterThanOrEqual(CAROUSEL_SLIDES.min)
  })

  it('moves slides within bounds only', () => {
    expect(moveSlide(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveSlide(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b'])
    expect(moveSlide(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
    expect(moveSlide(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
  })

  it('a saved carousel re-opens with its slides; anything else is ignored', () => {
    const slides = [
      { texts: texts('Cover'), image_asset_id: uuid(), render_id: uuid() },
      { texts: texts(''), image_asset_id: uuid(), render_id: uuid() },
    ]
    const saved = { version: 1, template: 'basic', aspect_ratio: '1:1', slides, saved_at: new Date().toISOString() }
    const draft = carouselFromSaved(saved)!
    expect(draft.aspectRatio).toBe('1:1')
    expect(draft.slides.map((s) => s.id)).toEqual(slides.map((s) => s.render_id))
    expect(draft.slides[1].imageId).toBe(slides[1].image_asset_id)
    expect(carouselFromSaved(null)).toBeNull()
    expect(carouselFromSaved({ ...saved, slides: slides.slice(0, 1) })).toBeNull()
  })
})

describe('carousel validation', () => {
  const slide = (headline = 'Text', image: string | null = null) => ({ texts: texts(headline), image_asset_id: image, render_id: uuid() })
  const base = { content_id: uuid(), template: 'basic', aspect_ratio: '4:5' as const }

  it('accepts 2–10 slides of portrait or square size only', () => {
    expect(CAROUSEL_ASPECT_RATIOS).toEqual(['4:5', '1:1'])
    expect(saveCarouselSchema.safeParse({ ...base, slides: [slide(), slide()] }).success).toBe(true)
    expect(saveCarouselSchema.safeParse({ ...base, slides: [slide()] }).success).toBe(false)
    expect(saveCarouselSchema.safeParse({ ...base, slides: Array.from({ length: 11 }, () => slide()) }).success).toBe(false)
    expect(saveCarouselSchema.safeParse({ ...base, aspect_ratio: '9:16', slides: [slide(), slide()] }).success).toBe(false)
    expect(saveCarouselSchema.safeParse({ ...base, template: 'not-a-layout', slides: [slide(), slide()] }).success).toBe(false)
  })

  it('every slide needs text or a picture; a slide is stored only once', () => {
    expect(saveCarouselSchema.safeParse({ ...base, slides: [slide(), slide('')] }).success).toBe(false)
    expect(saveCarouselSchema.safeParse({ ...base, slides: [slide(), slide('', uuid())] }).success).toBe(true)
    const twice = slide()
    expect(saveCarouselSchema.safeParse({ ...base, slides: [twice, twice] }).success).toBe(false)
  })

  it('a slide upload names its place and the owner’s picture only by id', () => {
    const spec = { ...base, index: 0, texts: texts('Cover'), image_asset_id: null }
    expect(carouselSlideSpecSchema.safeParse(spec).success).toBe(true)
    expect(carouselSlideSpecSchema.safeParse({ ...spec, index: 10 }).success).toBe(false)
    expect(carouselSlideSpecSchema.safeParse({ ...spec, image_asset_id: 'https://evil.example/x.jpg' }).success).toBe(false)
    expect(carouselSlideSpecSchema.safeParse({ ...spec, texts: { ...texts('x'), businessName: '' } }).success).toBe(false)
  })

  it('the stored record must be version 1 with a timestamp', () => {
    const record = { version: 1, template: 'basic', aspect_ratio: '4:5', slides: [slide(), slide()], saved_at: new Date().toISOString() }
    expect(savedCarouselSchema.safeParse(record).success).toBe(true)
    expect(savedCarouselSchema.safeParse({ ...record, version: 2 }).success).toBe(false)
    expect(savedCarouselSchema.safeParse({ ...record, saved_at: 'yesterday' }).success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Publishing a carousel (stubbed Graph API, no real calls)
// ---------------------------------------------------------------------------

function stubFetch(route: (url: URL, body: string) => { status?: number; body?: unknown }) {
  const calls: { url: URL; body: string }[] = []
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input)
    const body = init.body?.toString() ?? ''
    calls.push({ url, body })
    const result = route(url, body)
    return new Response(JSON.stringify(result.body ?? {}), { status: result.status ?? 200 })
  })
  return calls
}

const slideUrls = ['https://storage.example/s1.jpg', 'https://storage.example/s2.jpg', 'https://storage.example/s3.jpg']
const publishRequest = (over: Partial<PublishRequest> = {}): PublishRequest => ({
  target: { accountId: 'acc', channel: 'INSTAGRAM', externalId: 'ig_1', parentId: 'page_1', metadata: {} },
  credentials: { accessToken: 'page-token' },
  caption: 'Diwali offer',
  mediaUrl: slideUrls[0],
  carouselUrls: slideUrls,
  previousRef: null,
  ...over,
})

describe('carousel publishing (Meta)', () => {
  beforeEach(() => {
    vi.stubEnv('META_APP_ID', '123')
    vi.stubEnv('META_APP_SECRET', 'app-secret')
    vi.stubEnv('META_LOGIN_CONFIG_ID', '456')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('Instagram: one item per slide in order, then a CAROUSEL container with the caption, then publish', async () => {
    let n = 0
    const calls = stubFetch((url, body) => {
      if (url.pathname.endsWith('/ig_1/media')) return { body: { id: body.includes('media_type=CAROUSEL') ? 'carousel_1' : `item_${++n}` } }
      if (url.pathname.endsWith('/carousel_1')) return { body: { status_code: 'FINISHED' } }
      if (url.pathname.endsWith('/ig_1/media_publish')) return { body: { id: 'media_9' } }
      if (url.pathname.endsWith('/media_9')) return { body: { permalink: 'https://www.instagram.com/p/abc/' } }
      return { status: 404 }
    })
    const result = await new MetaConnector().publish(publishRequest())
    expect(result).toMatchObject({ ok: true, externalId: 'media_9', providerRef: 'carousel_1', metadata: { format: 'carousel', slides: 3 } })
    const items = calls.filter((c) => c.url.pathname.endsWith('/ig_1/media') && c.body.includes('is_carousel_item=true'))
    expect(items.map((c) => new URLSearchParams(c.body).get('image_url'))).toEqual(slideUrls)
    const parent = calls.find((c) => c.body.includes('media_type=CAROUSEL'))!
    expect(new URLSearchParams(parent.body).get('children')).toBe('item_1,item_2,item_3')
    expect(new URLSearchParams(parent.body).get('caption')).toBe('Diwali offer')
    expect(items.every((c) => !c.body.includes('caption='))).toBe(true)
  })

  it('Instagram retry: an already published carousel is never published again', async () => {
    const calls = stubFetch((url) => (url.pathname.endsWith('/carousel_1') ? { body: { status_code: 'PUBLISHED' } } : { status: 500 }))
    const result = await new MetaConnector().publish(publishRequest({ previousRef: 'carousel_1' }))
    expect(result.ok).toBe(true)
    expect(calls.some((c) => c.url.pathname.endsWith('/media') || c.url.pathname.endsWith('/media_publish'))).toBe(false)
  })

  it('Instagram: a slide the platform cannot read stops before anything is published', async () => {
    const calls = stubFetch((url) => (url.pathname.endsWith('/ig_1/media') ? { status: 400, body: { error: { code: 9004, message: 'Only photo or video can be accepted as media type.' } } } : { status: 404 }))
    const result = await new MetaConnector().publish(publishRequest())
    expect(result.ok).toBe(false)
    expect(calls.some((c) => c.url.pathname.endsWith('/media_publish'))).toBe(false)
  })

  it('Facebook: every slide uploaded unpublished, then one Page post with all photos in order', async () => {
    let n = 0
    const calls = stubFetch((url) => {
      if (url.pathname.endsWith('/page_1/photos')) return { body: { id: `photo_${++n}` } }
      if (url.pathname.endsWith('/page_1/feed')) return { body: { id: 'page_1_post_7' } }
      return { status: 404 }
    })
    const result = await new MetaConnector().publish(publishRequest({ target: { accountId: 'a', channel: 'FACEBOOK', externalId: 'page_1', parentId: null, metadata: {} } }))
    expect(result).toMatchObject({ ok: true, externalId: 'page_1_post_7', metadata: { format: 'carousel', photos: 3 } })
    const uploads = calls.filter((c) => c.url.pathname.endsWith('/page_1/photos'))
    expect(uploads.every((c) => new URLSearchParams(c.body).get('published') === 'false')).toBe(true)
    const post = new URLSearchParams(calls.find((c) => c.url.pathname.endsWith('/page_1/feed'))!.body)
    expect(post.get('message')).toBe('Diwali offer')
    expect([0, 1, 2].map((i) => JSON.parse(post.get(`attached_media[${i}]`)!).media_fbid)).toEqual(['photo_1', 'photo_2', 'photo_3'])
  })

  it('a single picture still posts as before (no carousel)', async () => {
    const calls = stubFetch((url) => (url.pathname.endsWith('/page_1/photos') ? { body: { id: 'photo_1', post_id: 'post_1' } } : { status: 404 }))
    const result = await new MetaConnector().publish(
      publishRequest({ carouselUrls: undefined, target: { accountId: 'a', channel: 'FACEBOOK', externalId: 'page_1', parentId: null, metadata: {} } }),
    )
    expect(result).toMatchObject({ ok: true, externalId: 'post_1' })
    expect(calls).toHaveLength(1)
    expect(new URLSearchParams(calls[0].body).get('published')).toBe('true')
  })
})
