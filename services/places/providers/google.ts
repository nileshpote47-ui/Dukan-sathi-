import 'server-only'
import { NEARBY_FIND_MAX, NEARBY_MAX_RESULTS, PLACES_TIMEOUT_MS } from '@/lib/config/nearby'
import { isPlaceId, safeMapsUrl, squareAround } from '@/lib/nearby/compare'
import { PlacesError, type LatLng, type OwnPlace, type PlaceCandidate, type PlaceSummary, type PlacesProvider } from '../types'

/*
 * Google Places API (New), plain HTTPS (no SDK), with the server-only GOOGLE_PLACES_API_KEY in the X-Goog-Api-Key
 * header. Every call names exactly the fields it needs (X-Goog-FieldMask decides what Google bills):
 *   finding the shop:   Text Search, id + name + address                 (Text Search Pro)
 *   the owner's shop:   Place Details, + location, rating, reviews, type  (Place Details Enterprise)
 *   nearby shops:       Nearby Search or Text Search, + rating, reviews   (Enterprise)
 * One call each, no retries. The key, the shop's words and Google's answers are never logged or stored.
 */
const BASE = 'https://places.googleapis.com/v1'
const FIND_FIELDS = 'places.id,places.displayName,places.formattedAddress'
const OWN_FIELDS = 'id,displayName,location,rating,userRatingCount,primaryType,googleMapsUri'
const NEARBY_FIELDS = 'places.id,places.displayName,places.rating,places.userRatingCount,places.googleMapsUri,places.businessStatus'

interface RawPlace {
  id?: unknown
  displayName?: { text?: unknown }
  formattedAddress?: unknown
  location?: { latitude?: unknown; longitude?: unknown }
  rating?: unknown
  userRatingCount?: unknown
  primaryType?: unknown
  googleMapsUri?: unknown
  businessStatus?: unknown
}

const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** One place from Google's answer, checked field by field; null when it lacks an ID or a name. */
export function parsePlaceSummary(raw: RawPlace): PlaceSummary | null {
  const id = raw.id
  const name = text(raw.displayName?.text)
  if (!isPlaceId(id) || !name) return null
  const rating = typeof raw.rating === 'number' && raw.rating >= 1 && raw.rating <= 5 ? Math.round(raw.rating * 10) / 10 : null
  const reviews = typeof raw.userRatingCount === 'number' && Number.isFinite(raw.userRatingCount) && raw.userRatingCount > 0 ? Math.floor(raw.userRatingCount) : 0
  return { id, name, rating, reviews, mapsUrl: safeMapsUrl(raw.googleMapsUri) }
}

/** Closed shops are left out (only shops Google says are open or that have no status). */
const isOpen = (raw: RawPlace) => raw.businessStatus === undefined || raw.businessStatus === 'OPERATIONAL'

export function googleError(status: number, body: string): PlacesError {
  let reason = ''
  try {
    reason = text((JSON.parse(body) as { error?: { status?: unknown } }).error?.status, 60)
  } catch {
    // not JSON
  }
  if (status === 429 || reason === 'RESOURCE_EXHAUSTED') return new PlacesError('quota', `Google Places quota (${status})`)
  if (status === 401 || status === 403) return new PlacesError('denied', `Google Places refused the key (${status} ${reason})`)
  if (status === 400) return new PlacesError('bad_request', `Google Places bad request (${reason || status})`)
  return new PlacesError('unavailable', `Google Places error (${status} ${reason})`)
}

export class GooglePlacesProvider implements PlacesProvider {
  readonly id = 'google'

  constructor(private readonly options: { apiKey?: string; fetchImpl?: typeof fetch } = {}) {}

  private async call(url: string, fieldMask: string, body?: unknown): Promise<{ status: number; json: unknown }> {
    const apiKey = this.options.apiKey
    if (!apiKey) throw new PlacesError('not_configured', 'GOOGLE_PLACES_API_KEY is not set')
    let response: Response
    try {
      response = await (this.options.fetchImpl ?? fetch)(url, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': fieldMask },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(PLACES_TIMEOUT_MS),
        cache: 'no-store',
      })
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new PlacesError('timeout', 'Google Places request timed out', { cause: error })
      }
      throw new PlacesError('unavailable', 'Google Places request failed', { cause: error })
    }
    const raw = await response.text()
    if (response.status === 404) return { status: 404, json: null }
    if (!response.ok) throw googleError(response.status, raw)
    try {
      return { status: response.status, json: raw ? JSON.parse(raw) : {} }
    } catch (error) {
      throw new PlacesError('invalid_response', 'Google Places returned invalid JSON', { cause: error })
    }
  }

  private static places(json: unknown): RawPlace[] {
    const places = (json as { places?: unknown } | null)?.places
    return Array.isArray(places) ? (places as RawPlace[]) : []
  }

  async findShop(query: string, language: string): Promise<PlaceCandidate[]> {
    const { json } = await this.call(`${BASE}/places:searchText`, FIND_FIELDS, {
      textQuery: query,
      languageCode: language,
      regionCode: 'IN',
      pageSize: NEARBY_FIND_MAX,
    })
    const out: PlaceCandidate[] = []
    for (const raw of GooglePlacesProvider.places(json)) {
      const name = text(raw.displayName?.text)
      if (isPlaceId(raw.id) && name) out.push({ id: raw.id, name, address: text(raw.formattedAddress, 300) })
    }
    return out.slice(0, NEARBY_FIND_MAX)
  }

  async ownPlace(placeId: string, language: string): Promise<OwnPlace | null> {
    if (!isPlaceId(placeId)) throw new PlacesError('bad_request', 'not a place ID')
    const params = new URLSearchParams({ languageCode: language, regionCode: 'IN' })
    const { status, json } = await this.call(`${BASE}/places/${encodeURIComponent(placeId)}?${params}`, OWN_FIELDS)
    if (status === 404 || !json) return null
    const raw = json as RawPlace
    const summary = parsePlaceSummary(raw)
    const lat = raw.location?.latitude
    const lng = raw.location?.longitude
    if (!summary || typeof lat !== 'number' || typeof lng !== 'number' || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new PlacesError('invalid_response', 'Google Places returned a place without a location')
    }
    const primaryType = typeof raw.primaryType === 'string' && /^[a-z_]{2,60}$/.test(raw.primaryType) ? raw.primaryType : null
    return { ...summary, location: { latitude: lat, longitude: lng }, primaryType }
  }

  async nearbyByTypes(center: LatLng, radiusMeters: number, types: readonly string[], language: string): Promise<PlaceSummary[]> {
    const { json } = await this.call(`${BASE}/places:searchNearby`, NEARBY_FIELDS, {
      includedTypes: types,
      maxResultCount: NEARBY_MAX_RESULTS,
      rankPreference: 'DISTANCE',
      locationRestriction: { circle: { center, radius: radiusMeters } },
      languageCode: language,
      regionCode: 'IN',
    })
    return GooglePlacesProvider.summaries(json)
  }

  async nearbyByWords(center: LatLng, radiusMeters: number, words: string, language: string): Promise<PlaceSummary[]> {
    const { json } = await this.call(`${BASE}/places:searchText`, NEARBY_FIELDS, {
      textQuery: words,
      locationRestriction: { rectangle: squareAround(center, radiusMeters) },
      pageSize: NEARBY_MAX_RESULTS,
      languageCode: language,
      regionCode: 'IN',
    })
    return GooglePlacesProvider.summaries(json)
  }

  private static summaries(json: unknown): PlaceSummary[] {
    const out: PlaceSummary[] = []
    for (const raw of GooglePlacesProvider.places(json)) {
      if (!isOpen(raw)) continue
      const place = parsePlaceSummary(raw)
      if (place) out.push(place)
    }
    return out.slice(0, NEARBY_MAX_RESULTS)
  }
}
