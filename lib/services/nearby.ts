import 'server-only'
import { getBusiness, getProfile } from '@/lib/auth/dal'
import { NEARBY_RADIUS_METERS } from '@/lib/config/nearby'
import type { MessageKey } from '@/lib/i18n'
import { buildComparison, nearbyKind, needsWiderSearch, shopSearchWords, type Comparison, type NearbyKind } from '@/lib/nearby/compare'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { getPlacesProvider, getPlacesProviderId } from '@/services/places/provider'
import { PlacesError, type LatLng, type PlaceCandidate, type PlaceSummary, type PlacesProvider } from '@/services/places/types'
import { serverSecret } from '@/services/publishing/env'
import { dbError, type ServiceResult } from './errors'

/*
 * Comparing the shop with nearby shops on Google (competitor features stage 8; owner's decisions 2026-12-13).
 * Every Google search is claimed first in the database (nearby_begin: finding the shop 10 times a day, the comparison
 * once per India-time month) and given back when Google could not answer (nearby_release). Google's answers go back
 * to the owner's screen only: nothing but the owner's chosen place ID is stored.
 */

type Kind = 'find' | 'compare'
type Claim = { ok: true; id: string } | { ok: false; error: MessageKey; nextAt?: string }

const LANGUAGES = new Set(['mr', 'hi', 'en'])
const googleLanguage = (language: string | null | undefined) => (language && LANGUAGES.has(language) ? language : 'en')

async function claim(kind: Kind): Promise<Claim> {
  const secret = serverSecret()
  if (!secret) {
    log.error('[nearby] server secret not set')
    return { ok: false, error: 'nearby.error.google' }
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('nearby_begin', { p_secret: secret, p_kind: kind })
  if (error) {
    if (error.message.includes('nearby:no_place')) return { ok: false, error: 'nearby.compare.noShop' }
    return dbError(error)
  }
  const result = (data ?? {}) as { ok?: boolean; id?: string; reason?: string; next_at?: string }
  if (result.ok && result.id) return { ok: true, id: result.id }
  return { ok: false, error: kind === 'compare' ? 'nearby.compare.monthDone' : 'nearby.find.dayLimit', nextAt: result.next_at }
}

/** Whether the comparison is set up (a Google Places key, or the test provider outside production). Off = "लवकरच". */
export const nearbyAvailable = (): boolean => getPlacesProviderId() !== null

/** Gives a search back when Google could not answer (the owner can try again). */
async function release(id: string): Promise<void> {
  const secret = serverSecret()
  if (!secret) return
  const supabase = await createClient()
  const { error } = await supabase.rpc('nearby_release', { p_secret: secret, p_id: id })
  if (error) log.error('[nearby] release failed', error.code)
}

function googleFailure(step: string, error: unknown): { ok: false; error: MessageKey } {
  log.warn('[nearby] google failed', {
    step,
    code: error instanceof PlacesError ? error.code : 'unknown',
    reason: error instanceof Error ? error.message : 'unknown',
  })
  return { ok: false, error: 'nearby.error.google' }
}

/** Shops on Google matching the owner's shop name and town, for the owner to pick their own. */
export async function findMyShop(): Promise<ServiceResult<{ candidates: PlaceCandidate[] }> & { nextAt?: string }> {
  const provider = getPlacesProvider()
  if (!provider) return { ok: false, error: 'nearby.off' }
  const [business, profile] = await Promise.all([getBusiness(), getProfile()])
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }

  const claimed = await claim('find')
  if (!claimed.ok) return claimed
  try {
    const candidates = await provider.findShop(shopSearchWords(business), googleLanguage(profile?.preferred_language))
    return { ok: true, data: { candidates } }
  } catch (error) {
    await release(claimed.id)
    return googleFailure('find', error)
  }
}

/** "हे माझं दुकान": keeps the chosen place ID (only the ID; Google allows that). Null forgets it. */
export async function saveMyShop(placeId: string | null): Promise<ServiceResult> {
  const business = await getBusiness()
  if (!business) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('businesses').update({ google_place_id: placeId }).eq('id', business.id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

async function searchNearby(provider: PlacesProvider, kind: NearbyKind, center: LatLng, radius: number, language: string): Promise<PlaceSummary[]> {
  return 'types' in kind ? provider.nearbyByTypes(center, radius, kind.types, language) : provider.nearbyByWords(center, radius, kind.words, language)
}

export type NearbyResult = Comparison & { noKind: boolean }

/**
 * This month's comparison: the owner's shop on Google and the same kind of shops within 2 km (5 km when fewer than
 * 3 others are found), most reviews first. Shown once; nothing is stored.
 */
export async function compareNearby(): Promise<ServiceResult<NearbyResult> & { nextAt?: string }> {
  const provider = getPlacesProvider()
  if (!provider) return { ok: false, error: 'nearby.off' }
  const [business, profile] = await Promise.all([getBusiness(), getProfile()])
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!business.google_place_id) return { ok: false, error: 'nearby.compare.noShop' }
  const language = googleLanguage(profile?.preferred_language)

  // A shop of kind "other" may turn out to have nothing specific to compare with; then the month's comparison is
  // given back (the owner picks the right kind and looks again), so that look-up counts as one of the day's searches
  // instead: Google is never asked more than 10 times a day for it.
  const lookup = business.business_category === 'other' ? await claim('find') : null
  if (lookup && !lookup.ok) return lookup
  const claimed = await claim('compare')
  if (!claimed.ok) {
    if (lookup?.ok) await release(lookup.id)
    return claimed
  }
  try {
    const own = await provider.ownPlace(business.google_place_id, language)
    if (!own) {
      // Google no longer knows this place: the owner finds their shop again (the month's check is given back).
      await release(claimed.id)
      await saveMyShop(null)
      return { ok: false, error: 'nearby.compare.shopGone' }
    }
    const kind = nearbyKind(business.business_category, own.primaryType)
    if (!kind) {
      await release(claimed.id)
      return { ok: true, data: { ...buildComparison(own, [], 0), noKind: true } }
    }
    let radius: number = NEARBY_RADIUS_METERS.first
    let found = await searchNearby(provider, kind, own.location, radius, language)
    if (needsWiderSearch(found, own.id)) {
      radius = NEARBY_RADIUS_METERS.wider
      found = await searchNearby(provider, kind, own.location, radius, language)
    }
    return { ok: true, data: { ...buildComparison(own, found, radius), noKind: false } }
  } catch (error) {
    await release(claimed.id)
    if (lookup?.ok) await release(lookup.id)
    return googleFailure('compare', error)
  }
}
