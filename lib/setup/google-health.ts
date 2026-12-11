import {
  GOOGLE_DESCRIPTION_MIN_CHARS,
  GOOGLE_HEALTH_BANDS,
  GOOGLE_HEALTH_CHECKS,
  GOOGLE_HEALTH_POINTS,
  type GoogleHealthBand,
  type GoogleHealthCheck,
} from '@/lib/config/google-health'
import { isGoogleMapsLink, isGoogleReviewLink } from '@/lib/validation/setup'
import type { Tables } from '@/types/database'

/*
 * Google profile health score (competitor feature list, stage 1). Pure: computed only from what the shop saved in
 * DukaanSathi, so every point shown is real. It tells the owner how ready their details are for Google and what to
 * fix next; it does not claim to read Google's own profile (the page says so).
 */

export type GoogleHealthBusiness = Pick<
  Tables<'businesses'>,
  | 'business_name'
  | 'business_category'
  | 'phone'
  | 'address_line'
  | 'village'
  | 'district'
  | 'state'
  | 'pincode'
  | 'opening_hours'
  | 'opening_hours_weekly'
  | 'description'
  | 'logo_asset_id'
  | 'google_business_url'
>

export interface GoogleHealthFacts {
  business: GoogleHealthBusiness
  reviewUrl: string | null
}

export interface GoogleHealthItem {
  check: GoogleHealthCheck
  done: boolean
  points: number
}

export interface GoogleHealth {
  score: number
  band: GoogleHealthBand
  items: GoogleHealthItem[]
  /** The open check worth the most points (fix this first), or null when everything is done. */
  next: GoogleHealthCheck | null
}

const filled = (value: string | null | undefined) => Boolean(value && value.trim())

function checkDone(check: GoogleHealthCheck, { business: b, reviewUrl }: GoogleHealthFacts): boolean {
  switch (check) {
    case 'mapsLink':
      return isGoogleMapsLink(b.google_business_url)
    case 'reviewLink':
      return isGoogleReviewLink(reviewUrl)
    case 'nameCategory':
      return filled(b.business_name) && filled(b.business_category)
    case 'phone':
      return filled(b.phone)
    case 'address':
      // Google shows the full address: street, village/town, district, state and PIN code.
      return filled(b.address_line) && filled(b.village) && filled(b.district) && filled(b.state) && filled(b.pincode)
    case 'hours':
      return b.opening_hours_weekly != null || filled(b.opening_hours)
    case 'description':
      return Array.from((b.description ?? '').trim()).length >= GOOGLE_DESCRIPTION_MIN_CHARS
    case 'photo':
      return Boolean(b.logo_asset_id)
  }
}

export function bandFor(score: number): GoogleHealthBand {
  return GOOGLE_HEALTH_BANDS.find((b) => score >= b.min)?.band ?? 'weak'
}

export function googleProfileHealth(facts: GoogleHealthFacts): GoogleHealth {
  const items = GOOGLE_HEALTH_CHECKS.map((check) => ({ check, done: checkDone(check, facts), points: GOOGLE_HEALTH_POINTS[check] }))
  const score = items.filter((i) => i.done).reduce((sum, i) => sum + i.points, 0)
  // Ties keep the list order (the order owners fix things in).
  const open = items.filter((i) => !i.done)
  const next = open.reduce<GoogleHealthItem | null>((best, i) => (!best || i.points > best.points ? i : best), null)
  return { score, band: bandFor(score), items, next: next?.check ?? null }
}
