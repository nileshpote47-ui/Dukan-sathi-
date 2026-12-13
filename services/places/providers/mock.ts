import type { LatLng, OwnPlace, PlaceCandidate, PlaceSummary, PlacesProvider } from '../types'
import { PlacesError } from '../types'

/*
 * Deterministic places for automated tests (PLACES_PROVIDER=mock; never in production). No network.
 * Finding: two shops (none when the words contain "nowhere"). The owner's shop has 4.2 stars from 18 reviews.
 * Within 2 km only one other shop is found, so the search widens to 5 km, where four others are (one without
 * ratings, one closed shop is never returned). A place ID ending in "Gone" is a place Google no longer knows.
 */
export const MOCK_OWN_PLACE_ID = 'ChIJmockOwnShop00000001'
export const MOCK_OTHER_PLACE_ID = 'ChIJmockOtherShop0000002'
export const MOCK_GONE_PLACE_ID = 'ChIJmockPlaceIsGone000Gone'

const maps = (n: number) => `https://maps.google.com/?cid=${n}`

const NEAR: PlaceSummary[] = [
  { id: MOCK_OWN_PLACE_ID, name: 'Test shop on Google', rating: 4.2, reviews: 18, mapsUrl: maps(1) },
  { id: 'ChIJmockNearShopA000003', name: 'Laxmi Test Stores', rating: 4.5, reviews: 64, mapsUrl: maps(3) },
]
const WIDER: PlaceSummary[] = [
  ...NEAR,
  { id: 'ChIJmockWideShopB000004', name: 'Om Test Mart', rating: 3.9, reviews: 12, mapsUrl: maps(4) },
  { id: 'ChIJmockWideShopC000005', name: 'Sai Test Traders', rating: 4.8, reviews: 230, mapsUrl: maps(5) },
  { id: 'ChIJmockWideShopD000006', name: 'New Test Corner', rating: null, reviews: 0, mapsUrl: null },
]

export class MockPlacesProvider implements PlacesProvider {
  readonly id = 'mock'

  async findShop(query: string): Promise<PlaceCandidate[]> {
    if (/nowhere/i.test(query)) return []
    if (/google-down/i.test(query)) throw new PlacesError('unavailable', 'Mock Google Places failure')
    return [
      { id: MOCK_OWN_PLACE_ID, name: 'Test shop on Google', address: 'Main Road, Test Town, Maharashtra' },
      { id: MOCK_OTHER_PLACE_ID, name: 'Another test shop', address: 'Station Road, Test Town, Maharashtra' },
    ]
  }

  async ownPlace(placeId: string): Promise<OwnPlace | null> {
    if (placeId === MOCK_GONE_PLACE_ID) return null
    const own = NEAR[0]
    return { ...own, id: placeId, location: { latitude: 18.52, longitude: 73.85 }, primaryType: 'grocery_store' }
  }

  async nearbyByTypes(_center: LatLng, radiusMeters: number): Promise<PlaceSummary[]> {
    return radiusMeters <= 2000 ? NEAR : WIDER
  }

  async nearbyByWords(_center: LatLng, radiusMeters: number): Promise<PlaceSummary[]> {
    return radiusMeters <= 2000 ? NEAR : WIDER
  }
}
