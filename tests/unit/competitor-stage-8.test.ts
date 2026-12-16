import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { hiddenPageTarget } from '@/lib/config/hidden'
import { DASHBOARD_NAV, liteTabFor, MORE_SECTIONS } from '@/lib/config/navigation'
import { NEARBY_FIND_MAX, NEARBY_KINDS, NEARBY_LIMITS, NEARBY_MAX_RESULTS, NEARBY_PATH, NEARBY_RADIUS_METERS } from '@/lib/config/nearby'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { buildComparison, isPlaceId, nearbyKind, needsWiderSearch, safeMapsUrl, shopSearchWords, squareAround } from '@/lib/nearby/compare'
import { chooseShopSchema } from '@/lib/validation/nearby'
import { getPlacesProviderId } from '@/services/places/provider'
import { GooglePlacesProvider, googleError, parsePlaceSummary } from '@/services/places/providers/google'
import { MOCK_GONE_PLACE_ID, MOCK_OTHER_PLACE_ID, MOCK_OWN_PLACE_ID, MockPlacesProvider } from '@/services/places/providers/mock'
import { PlacesError, type OwnPlace, type PlaceSummary } from '@/services/places/types'

const MIGRATION = 'supabase/migrations/20261213145208_nearby_comparison.sql'
const own: OwnPlace = {
  id: 'ChIJownShopPlaceId0001',
  name: 'My shop',
  rating: 4.2,
  reviews: 18,
  mapsUrl: 'https://maps.google.com/?cid=1',
  location: { latitude: 18.52, longitude: 73.85 },
  primaryType: 'grocery_store',
}
const place = (id: string, name: string, rating: number | null, reviews: number): PlaceSummary => ({ id, name, rating, reviews, mapsUrl: null })

describe('nearby comparison: pure helpers', () => {
  it('accepts only Google place IDs (same rule as the database check)', () => {
    expect(isPlaceId('ChIJN1t_tDeuEmsRUsoyG83frY4')).toBe(true)
    expect(isPlaceId('short')).toBe(false)
    expect(isPlaceId('ChIJ with spaces 0000000')).toBe(false)
    expect(isPlaceId('ChIJ/../../etc/passwd000')).toBe(false)
    expect(isPlaceId('x'.repeat(513))).toBe(false)
    expect(isPlaceId(42)).toBe(false)
    const sql = readFileSync(MIGRATION, 'utf8')
    expect(sql).toContain("char_length(google_place_id) between 16 and 512")
    expect(sql).toContain("google_place_id ~ '^[A-Za-z0-9_-]+$'")
  })

  it('links only to Google Maps over https', () => {
    expect(safeMapsUrl('https://maps.google.com/?cid=123')).toBe('https://maps.google.com/?cid=123')
    expect(safeMapsUrl('https://www.google.com/maps/place/?q=place_id:abc')).not.toBeNull()
    expect(safeMapsUrl('http://maps.google.com/?cid=123')).toBeNull()
    expect(safeMapsUrl('https://maps.google.com.evil.example/?cid=1')).toBeNull()
    expect(safeMapsUrl('javascript:alert(1)')).toBeNull()
    expect(safeMapsUrl(null)).toBeNull()
  })

  it('has a kind for every category, and uses Google’s own type for "other" only when it is specific', () => {
    expect(Object.keys(NEARBY_KINDS).sort()).toEqual([...BUSINESS_CATEGORIES].sort())
    expect(nearbyKind('grocery', null)).toEqual({ types: expect.arrayContaining(['grocery_store']) })
    expect(nearbyKind('agriculture_agro_input', null)).toEqual({ words: expect.any(String) })
    expect(nearbyKind('other', 'florist')).toEqual({ types: ['florist'] })
    expect(nearbyKind('other', 'store')).toBeNull()
    expect(nearbyKind('other', 'point_of_interest')).toBeNull()
    expect(nearbyKind('other', null)).toBeNull()
    expect(nearbyKind('other', 'Bad Type!')).toBeNull()
  })

  it('searches wider when fewer than 3 other shops are found, not counting the owner’s own', () => {
    const two = [place(own.id, 'Mine', 4, 1), place('ChIJotherShopPlace0002', 'A', 4, 2), place('ChIJotherShopPlace0003', 'B', 4, 3)]
    expect(needsWiderSearch(two, own.id)).toBe(true)
    expect(needsWiderSearch([...two, place('ChIJotherShopPlace0004', 'C', 4, 4)], own.id)).toBe(false)
    expect(NEARBY_RADIUS_METERS).toEqual({ first: 2000, wider: 5000 })
  })

  it('lists the owner’s shop once with the others, most reviews first, and counts only the others', () => {
    const result = buildComparison(
      own,
      [
        place(own.id, 'My shop (again)', 4.2, 18),
        place('ChIJotherShopPlace0002', 'Big shop', 4.5, 64),
        place('ChIJotherShopPlace0003', 'Same reviews, more stars', 4.9, 18),
        place('ChIJotherShopPlace0002', 'Big shop (repeat)', 4.5, 64),
        place('ChIJotherShopPlace0004', 'New shop', null, 0),
      ],
      5000,
    )
    expect(result.others).toBe(3)
    expect(result.radiusMeters).toBe(5000)
    expect(result.rows.map((r) => r.name)).toEqual(['Big shop', 'Same reviews, more stars', 'My shop', 'New shop'])
    expect(result.rows.filter((r) => r.own)).toHaveLength(1)
    expect(result.rows.find((r) => r.own)?.name).toBe('My shop')
  })

  it('finds the shop with its own saved name and town only', () => {
    expect(
      shopSearchWords({ business_name: '  Shree   Ganesh Kirana ', village: 'Shirur', taluka: 'Shirur', district: 'Pune', state: 'Maharashtra' }),
    ).toBe('Shree Ganesh Kirana, Shirur, Pune, Maharashtra')
    expect(shopSearchWords({ business_name: 'Pune Traders', village: null, taluka: 'Pune', district: 'pune', state: null })).toBe('Pune Traders, Pune')
    expect(shopSearchWords({ business_name: 'x'.repeat(300), village: null, taluka: null, district: null, state: null })).toHaveLength(200)
  })

  it('makes a square around the circle for word searches', () => {
    const square = squareAround({ latitude: 18.52, longitude: 73.85 }, 5000)
    expect(square.low.latitude).toBeCloseTo(18.52 - 5000 / 111_320, 5)
    expect(square.high.latitude).toBeCloseTo(18.52 + 5000 / 111_320, 5)
    expect(square.high.longitude - square.low.longitude).toBeGreaterThan(square.high.latitude - square.low.latitude)
  })

  it('accepts a place ID or null when the owner chooses', () => {
    expect(chooseShopSchema.safeParse({ placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4' }).success).toBe(true)
    expect(chooseShopSchema.safeParse({ placeId: null }).success).toBe(true)
    expect(chooseShopSchema.safeParse({ placeId: 'bad id' }).success).toBe(false)
    expect(chooseShopSchema.safeParse({}).success).toBe(false)
  })
})

describe('nearby comparison: limits match the database', () => {
  it('compares once per India-time month and finds the shop at most 10 times a day', () => {
    const sql = readFileSync(MIGRATION, 'utf8')
    expect(NEARBY_LIMITS).toEqual({ comparePerMonth: 1, findPerDay: 10 })
    expect(sql).toMatch(new RegExp(`v_count >= ${NEARBY_LIMITS.comparePerMonth}\\b`))
    expect(sql).toMatch(new RegExp(`v_count >= ${NEARBY_LIMITS.findPerDay}\\b`))
    expect(sql).toContain("'Asia/Kolkata'")
    // Both functions need the server secret: owners cannot give themselves more searches.
    expect(sql).toMatch(/function public\.nearby_begin\(p_secret text, p_kind text\)/)
    expect(sql).toMatch(/function public\.nearby_release\(p_secret text, p_id uuid\)/)
    expect(sql.match(/publishing_assert_server\(p_secret\)/g)?.length).toBe(2)
  })

  it('has short-window rate limits for each action', () => {
    expect(RATE_LIMITS.nearby_find.limit).toBeLessThanOrEqual(NEARBY_LIMITS.findPerDay)
    expect(RATE_LIMITS.nearby_compare.limit).toBeGreaterThan(0)
    expect(RATE_LIMITS.nearby_choose.limit).toBeGreaterThan(0)
  })
})

describe('nearby comparison: provider choice', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is off without a key, Google with a key, and the test provider never in production', () => {
    vi.stubEnv('PLACES_PROVIDER', '')
    vi.stubEnv('GOOGLE_PLACES_API_KEY', '')
    expect(getPlacesProviderId()).toBeNull()
    vi.stubEnv('GOOGLE_PLACES_API_KEY', 'test-key')
    expect(getPlacesProviderId()).toBe('google')
    vi.stubEnv('PLACES_PROVIDER', 'google')
    vi.stubEnv('GOOGLE_PLACES_API_KEY', '')
    expect(getPlacesProviderId()).toBeNull()
    vi.stubEnv('PLACES_PROVIDER', 'mock')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(getPlacesProviderId()).toBe('mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getPlacesProviderId()).toBeNull()
  })
})

type Call = { url: string; init: RequestInit }
function fakeFetch(responses: Array<{ status: number; body: unknown }>) {
  const calls: Call[] = []
  const impl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} })
    const next = responses.shift() ?? { status: 500, body: {} }
    return new Response(typeof next.body === 'string' ? next.body : JSON.stringify(next.body), { status: next.status })
  })
  return { calls, impl: impl as unknown as typeof fetch }
}
const headers = (call: Call) => call.init.headers as Record<string, string>
const body = (call: Call) => JSON.parse(String(call.init.body)) as Record<string, unknown>

describe('nearby comparison: Google Places (New) provider', () => {
  it('finds the shop with Text Search, asking only for id, name and address', async () => {
    const { calls, impl } = fakeFetch([
      {
        status: 200,
        body: {
          places: [
            { id: 'ChIJN1t_tDeuEmsRUsoyG83frY4', displayName: { text: ' Shree  Ganesh ' }, formattedAddress: 'Main Road, Shirur' },
            { id: 'bad', displayName: { text: 'No good ID' } },
            { id: 'ChIJN1t_tDeuEmsRUsoyG83frY5' },
          ],
        },
      },
    ])
    const provider = new GooglePlacesProvider({ apiKey: 'test-key', fetchImpl: impl })
    const found = await provider.findShop('Shree Ganesh Kirana, Shirur', 'mr')
    expect(found).toEqual([{ id: 'ChIJN1t_tDeuEmsRUsoyG83frY4', name: 'Shree Ganesh', address: 'Main Road, Shirur' }])
    expect(calls[0].url).toBe('https://places.googleapis.com/v1/places:searchText')
    expect(headers(calls[0])['X-Goog-Api-Key']).toBe('test-key')
    expect(headers(calls[0])['X-Goog-FieldMask']).toBe('places.id,places.displayName,places.formattedAddress')
    expect(body(calls[0])).toMatchObject({ textQuery: 'Shree Ganesh Kirana, Shirur', languageCode: 'mr', regionCode: 'IN', pageSize: NEARBY_FIND_MAX })
    expect(calls[0].init.method).toBe('POST')
  })

  it('reads the owner’s shop with Place Details, and null when Google no longer knows it', async () => {
    const { calls, impl } = fakeFetch([
      {
        status: 200,
        body: {
          id: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
          displayName: { text: 'Shree Ganesh' },
          location: { latitude: 18.52, longitude: 73.85 },
          rating: 4.26,
          userRatingCount: 18,
          primaryType: 'grocery_store',
          googleMapsUri: 'https://maps.google.com/?cid=1',
        },
      },
      { status: 404, body: { error: { status: 'NOT_FOUND' } } },
    ])
    const provider = new GooglePlacesProvider({ apiKey: 'test-key', fetchImpl: impl })
    const mine = await provider.ownPlace('ChIJN1t_tDeuEmsRUsoyG83frY4', 'en')
    expect(mine).toMatchObject({ rating: 4.3, reviews: 18, primaryType: 'grocery_store', location: { latitude: 18.52, longitude: 73.85 } })
    expect(calls[0].url).toMatch(/^https:\/\/places\.googleapis\.com\/v1\/places\/ChIJN1t_tDeuEmsRUsoyG83frY4\?/)
    expect(calls[0].init.method).toBe('GET')
    expect(headers(calls[0])['X-Goog-FieldMask']).toBe('id,displayName,location,rating,userRatingCount,primaryType,googleMapsUri')
    expect(await provider.ownPlace('ChIJN1t_tDeuEmsRUsoyG83frY4', 'en')).toBeNull()
    await expect(provider.ownPlace('../secret', 'en')).rejects.toBeInstanceOf(PlacesError)
  })

  it('searches nearby by type within the circle, nearest first, and leaves out closed shops', async () => {
    const { calls, impl } = fakeFetch([
      {
        status: 200,
        body: {
          places: [
            { id: 'ChIJotherShopPlace0002', displayName: { text: 'Open shop' }, rating: 4.5, userRatingCount: 64, businessStatus: 'OPERATIONAL' },
            { id: 'ChIJotherShopPlace0003', displayName: { text: 'Closed shop' }, rating: 5, userRatingCount: 9, businessStatus: 'CLOSED_PERMANENTLY' },
            { id: 'ChIJotherShopPlace0004', displayName: { text: 'No status' }, rating: 9, userRatingCount: -3 },
          ],
        },
      },
    ])
    const provider = new GooglePlacesProvider({ apiKey: 'test-key', fetchImpl: impl })
    const found = await provider.nearbyByTypes({ latitude: 18.52, longitude: 73.85 }, 2000, ['grocery_store'], 'hi')
    expect(found.map((p) => p.name)).toEqual(['Open shop', 'No status'])
    expect(found[1]).toMatchObject({ rating: null, reviews: 0 })
    expect(calls[0].url).toBe('https://places.googleapis.com/v1/places:searchNearby')
    expect(headers(calls[0])['X-Goog-FieldMask']).toBe(
      'places.id,places.displayName,places.rating,places.userRatingCount,places.googleMapsUri,places.businessStatus',
    )
    expect(body(calls[0])).toMatchObject({
      includedTypes: ['grocery_store'],
      maxResultCount: NEARBY_MAX_RESULTS,
      rankPreference: 'DISTANCE',
      locationRestriction: { circle: { center: { latitude: 18.52, longitude: 73.85 }, radius: 2000 } },
    })
  })

  it('searches nearby by words inside a square', async () => {
    const { calls, impl } = fakeFetch([{ status: 200, body: {} }])
    const provider = new GooglePlacesProvider({ apiKey: 'test-key', fetchImpl: impl })
    expect(await provider.nearbyByWords({ latitude: 18.52, longitude: 73.85 }, 5000, 'fertilizer and seeds shop', 'mr')).toEqual([])
    expect(body(calls[0])).toMatchObject({ textQuery: 'fertilizer and seeds shop', locationRestriction: { rectangle: expect.any(Object) } })
  })

  it('turns Google’s errors into plain codes and never calls Google without a key', async () => {
    expect(googleError(429, '').code).toBe('quota')
    expect(googleError(400, JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED' } })).code).toBe('quota')
    expect(googleError(403, '{}').code).toBe('denied')
    expect(googleError(400, '{"error":{"status":"INVALID_ARGUMENT"}}').code).toBe('bad_request')
    expect(googleError(503, 'not json').code).toBe('unavailable')
    const { calls, impl } = fakeFetch([])
    await expect(new GooglePlacesProvider({ fetchImpl: impl }).findShop('x', 'en')).rejects.toMatchObject({ code: 'not_configured' })
    expect(calls).toHaveLength(0)
  })

  it('reads one place field by field', () => {
    expect(parsePlaceSummary({ id: 'ChIJotherShopPlace0002', displayName: { text: 'A' }, rating: 0, userRatingCount: 3.7, googleMapsUri: 'http://x' })).toEqual({
      id: 'ChIJotherShopPlace0002',
      name: 'A',
      rating: null,
      reviews: 3,
      mapsUrl: null,
    })
    expect(parsePlaceSummary({ id: 'ChIJotherShopPlace0002', displayName: { text: '   ' } })).toBeNull()
  })
})

describe('nearby comparison: test provider', () => {
  const mock = new MockPlacesProvider()
  it('finds two shops, none for "nowhere", and fails for "google-down"', async () => {
    expect((await mock.findShop('Shree Ganesh Kirana')).map((c) => c.id)).toEqual([MOCK_OWN_PLACE_ID, MOCK_OTHER_PLACE_ID])
    expect(await mock.findShop('nowhere shop')).toEqual([])
    await expect(mock.findShop('google-down')).rejects.toBeInstanceOf(PlacesError)
  })
  it('needs the wider search, then shows four others', async () => {
    const mine = await mock.ownPlace(MOCK_OWN_PLACE_ID)
    expect(mine).not.toBeNull()
    expect(await mock.ownPlace(MOCK_GONE_PLACE_ID)).toBeNull()
    const near = await mock.nearbyByTypes(mine!.location, NEARBY_RADIUS_METERS.first)
    expect(needsWiderSearch(near, MOCK_OWN_PLACE_ID)).toBe(true)
    const wider = await mock.nearbyByTypes(mine!.location, NEARBY_RADIUS_METERS.wider)
    expect(buildComparison(mine!, wider, NEARBY_RADIUS_METERS.wider).others).toBe(4)
  })
})

describe('nearby comparison: page, navigation and words', () => {
  it('is hidden (feature cleanup 2026-12-17): off the menus, its page sends the owner to My Dukaan', () => {
    expect(DASHBOARD_NAV.find((item) => item.href === NEARBY_PATH)).toBeUndefined()
    expect(MORE_SECTIONS.map((item) => item.href)).not.toContain(NEARBY_PATH)
    expect(hiddenPageTarget(NEARBY_PATH)).toBe('/dashboard/my-dukaan')
    expect(liteTabFor(NEARBY_PATH)).toBe('/dashboard/my-dukaan')
  })

  it('has every word in Marathi and Hindi, and keeps "Google Maps" untranslated in the page', () => {
    const keys = Object.keys(en).filter((key) => key.startsWith('nearby.') || key === 'nav.nearby')
    expect(keys.length).toBe(38)
    for (const key of keys) {
      expect(mr).toHaveProperty(key)
      expect(hi).toHaveProperty(key)
    }
    const page = readFileSync('components/nearby/nearby-panels.tsx', 'utf8')
    expect(page).toContain('translate="no"')
    expect(page).toMatch(/>\s*Google Maps\s*</)
    expect(getTranslator('mr')('nearby.compare.within', { n: 4, km: 5 })).toContain('5 km')
  })

  it('never promises to keep Google’s list, and names no score of its own', () => {
    for (const messages of [en, mr, hi]) {
      const words = Object.entries(messages)
        .filter(([key]) => key.startsWith('nearby.'))
        .map(([, value]) => String(value))
        .join(' ')
      expect(words).not.toMatch(/%|score|स्कोअर|स्कोर|average|सरासरी|औसत/i)
    }
  })
})
