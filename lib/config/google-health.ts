import type { ProfileStep } from '@/lib/config/profile-steps'
import type { SetupStep } from '@/lib/config/setup'

/*
 * Google profile health score (competitor feature list, stage 1). What counts and how much, in one place.
 * The score is built ONLY from what the shop has saved in DukaanSathi (lib/setup/google-health.ts): Google's own
 * profile is not read (the Business Profile API is not approved for the app yet), and the page says so.
 * Points add up to 100.
 */

export const GOOGLE_HEALTH_CHECKS = ['mapsLink', 'reviewLink', 'nameCategory', 'phone', 'address', 'hours', 'description', 'photo'] as const
export type GoogleHealthCheck = (typeof GOOGLE_HEALTH_CHECKS)[number]

export const GOOGLE_HEALTH_POINTS: Record<GoogleHealthCheck, number> = {
  mapsLink: 25,
  reviewLink: 15,
  nameCategory: 10,
  phone: 10,
  address: 10,
  hours: 10,
  description: 10,
  photo: 10,
}

/** Where the owner fixes each check: a setup step, or a question of the shop profile. */
export const GOOGLE_HEALTH_FIX: Record<GoogleHealthCheck, { setup: SetupStep } | { profile: ProfileStep }> = {
  mapsLink: { setup: 'GOOGLE_PROFILE' },
  reviewLink: { setup: 'REVIEW_QR' },
  nameCategory: { profile: 'category' },
  phone: { profile: 'contact' },
  address: { profile: 'address' },
  hours: { profile: 'hours' },
  description: { profile: 'description' },
  photo: { profile: 'photo' },
}

/** Google suggests a description that says what the shop sells and where; shorter than this is "too short". */
export const GOOGLE_DESCRIPTION_MIN_CHARS = 80

/** Score bands shown with words and an icon, never colour alone. */
export const GOOGLE_HEALTH_BANDS = [
  { band: 'good', min: 80 },
  { band: 'fair', min: 50 },
  { band: 'weak', min: 0 },
] as const
export type GoogleHealthBand = (typeof GOOGLE_HEALTH_BANDS)[number]['band']

/** Things to check by hand on Google itself (not scored: DukaanSathi cannot see them). */
export const GOOGLE_HAND_CHECKS = ['samePhoneHours', 'photos', 'replyReviews', 'weeklyPost'] as const
