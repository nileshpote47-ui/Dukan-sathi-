/**
 * Products and services of a shop (Phase 10, Stage C; owner approved 2026-12-08).
 * Mirrors the `business_offerings` checks in supabase/migrations/20261208200300_lite_modes_profile.sql
 * (tests/unit/config-sync.test.ts).
 */
export const OFFERING_KINDS = ['PRODUCT', 'SERVICE'] as const
export type OfferingKind = (typeof OFFERING_KINDS)[number]

/** At most this many products and services per shop (enforced by the database trigger too). */
export const OFFERINGS_MAX = 50
export const OFFERING_NAME_MIN = 2
export const OFFERING_NAME_MAX = 80
/** The price in the owner's own words, e.g. "₹40 / किलो" or "₹150 पासून". Never written by AI. */
export const OFFERING_PRICE_MAX = 40

export function isOfferingKind(value: unknown): value is OfferingKind {
  return typeof value === 'string' && (OFFERING_KINDS as readonly string[]).includes(value)
}

/** Shops that mostly sell a service start the products step on "सेवा"; the owner can change it per item. */
const SERVICE_CATEGORIES: readonly string[] = ['salon', 'repair_services', 'coaching_education']

export const defaultOfferingKind = (category: string | null | undefined): OfferingKind =>
  category && SERVICE_CATEGORIES.includes(category) ? 'SERVICE' : 'PRODUCT'
