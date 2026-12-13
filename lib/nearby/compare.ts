import type { BusinessCategory } from '@/lib/config/categories'
import { NEARBY_GENERAL_TYPES, NEARBY_KINDS, NEARBY_MIN_OTHERS } from '@/lib/config/nearby'
import type { LatLng, OwnPlace, PlaceSummary } from '@/services/places/types'

/*
 * Comparing the shop with nearby shops on Google (competitor features stage 8). Pure helpers: what to search for,
 * and how the answer is shown. Google's own words and numbers are shown as they are (no score or average of ours);
 * nothing here is stored.
 */

/** A Google place ID (same rule as the businesses.google_place_id check). */
export function isPlaceId(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 16 && value.length <= 512 && /^[A-Za-z0-9_-]+$/.test(value)
}

const MAPS_HOSTS = new Set(['maps.google.com', 'www.google.com', 'google.com', 'maps.app.goo.gl', 'goo.gl', 'www.google.co.in', 'google.co.in'])

/** Google's link to a place, only when it is https on Google's own hosts (the page links to it). */
export function safeMapsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2000) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && MAPS_HOSTS.has(url.hostname.toLowerCase()) ? url.toString() : null
  } catch {
    return null
  }
}

export type NearbyKind = { types: readonly string[] } | { words: string }

/**
 * Which shops are "the same kind": the category's Google types or search words; for "other", the specific type
 * Google gives the owner's own shop. Null when there is nothing specific to compare with.
 */
export function nearbyKind(category: string, ownPrimaryType: string | null): NearbyKind | null {
  const kind = NEARBY_KINDS[category as BusinessCategory]
  if (kind) return kind
  if (ownPrimaryType && /^[a-z_]{2,60}$/.test(ownPrimaryType) && !NEARBY_GENERAL_TYPES.includes(ownPrimaryType)) {
    return { types: [ownPrimaryType] }
  }
  return null
}

/** The square around a circle (Google's word search takes a rectangle, not a circle). */
export function squareAround(center: LatLng, radiusMeters: number): { low: LatLng; high: LatLng } {
  const dLat = radiusMeters / 111_320
  const dLng = radiusMeters / (111_320 * Math.max(Math.cos((center.latitude * Math.PI) / 180), 0.01))
  return {
    low: { latitude: Math.max(center.latitude - dLat, -90), longitude: Math.max(center.longitude - dLng, -180) },
    high: { latitude: Math.min(center.latitude + dLat, 90), longitude: Math.min(center.longitude + dLng, 180) },
  }
}

/** Too few other shops at the first distance: look a little wider (owner's choice: 2 km, then 5 km). */
export function needsWiderSearch(others: readonly PlaceSummary[], ownId: string): boolean {
  return others.filter((p) => p.id !== ownId).length < NEARBY_MIN_OTHERS
}

export interface ComparisonRow extends PlaceSummary {
  own: boolean
}

export interface Comparison {
  rows: ComparisonRow[]
  /** Other shops found (the owner's shop not counted). */
  others: number
  radiusMeters: number
}

/** The owner's shop and the others in one list, most reviews first (then stars, then name). */
export function buildComparison(own: OwnPlace, found: readonly PlaceSummary[], radiusMeters: number): Comparison {
  const seen = new Set<string>([own.id])
  const others: PlaceSummary[] = []
  for (const place of found) {
    if (seen.has(place.id)) continue
    seen.add(place.id)
    others.push(place)
  }
  const ownRow: ComparisonRow = { id: own.id, name: own.name, rating: own.rating, reviews: own.reviews, mapsUrl: own.mapsUrl, own: true }
  const rows: ComparisonRow[] = [ownRow, ...others.map((p) => ({ ...p, own: false }))]
  rows.sort((a, b) => b.reviews - a.reviews || (b.rating ?? 0) - (a.rating ?? 0) || Number(b.own) - Number(a.own) || a.name.localeCompare(b.name))
  return { rows, others: others.length, radiusMeters }
}

/** Words to find the owner's own shop on Google: its name and town, as the owner saved them. */
export function shopSearchWords(business: {
  business_name: string
  village: string | null
  taluka: string | null
  district: string | null
  state: string | null
}): string {
  const parts = [business.business_name, business.village || business.taluka, business.district, business.state]
  const seen = new Set<string>()
  return parts
    .map((p) => (p ?? '').replace(/\s+/g, ' ').trim())
    .filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()))
    .join(', ')
    .slice(0, 200)
}
