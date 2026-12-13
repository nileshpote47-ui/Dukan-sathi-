/**
 * Google Places boundary (competitor features stage 8). The app depends only on this interface; the vendor lives in
 * services/places/providers/* and never reaches pages or components. Nothing a provider returns is stored, except the
 * place ID the owner chooses for their own shop (Google allows keeping place IDs).
 */

export interface PlaceCandidate {
  id: string
  name: string
  address: string
}

export interface PlaceSummary {
  id: string
  name: string
  /** Google's star rating (1–5), or null when the place has no ratings. */
  rating: number | null
  /** Number of Google ratings and reviews. */
  reviews: number
  /** The place on Google Maps (https, Google's own host), or null. */
  mapsUrl: string | null
}

export interface LatLng {
  latitude: number
  longitude: number
}

export interface OwnPlace extends PlaceSummary {
  location: LatLng
  /** The main type Google gives the place (Table A), or null. */
  primaryType: string | null
}

export type PlacesErrorCode = 'not_configured' | 'timeout' | 'unavailable' | 'quota' | 'denied' | 'bad_request' | 'invalid_response'

export class PlacesError extends Error {
  constructor(
    readonly code: PlacesErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.name = 'PlacesError'
  }
}

export interface PlacesProvider {
  readonly id: string
  /** Shops matching the words (the owner's shop name and town), for the owner to pick their own. */
  findShop(query: string, language: string): Promise<PlaceCandidate[]>
  /** The owner's own place with its rating; null when Google no longer knows that place. */
  ownPlace(placeId: string, language: string): Promise<OwnPlace | null>
  /** Shops of these Google types within the circle (nearest first). */
  nearbyByTypes(center: LatLng, radiusMeters: number, types: readonly string[], language: string): Promise<PlaceSummary[]>
  /** Shops matching the words within the square around the circle (for kinds Google has no type for). */
  nearbyByWords(center: LatLng, radiusMeters: number, words: string, language: string): Promise<PlaceSummary[]>
}
