import { DEFAULT_STATE } from '@/lib/config/places'

/*
 * Daily greetings (competitor features stage 2, owner's choice 2026-12-12: a fixed list the owner approves, no AI).
 * The words live in lib/i18n/messages (greet.*); this file says WHICH greeting belongs to which day.
 *
 * - Every day: one "good morning" line, picked by the day of the month (greet.morning.<1..31>).
 * - Festivals: the dates already kept in lib/config/festivals.ts (greet.festival.<slug>).
 * - Special days below: fixed dates (the same every year), checked in December 2026 against the Government of India
 *   and Government of Maharashtra lists. `region: 'MH'` days are offered only to shops in Maharashtra; `region:
 *   'OTHER'` only to shops elsewhere (1 May is Maharashtra Day in Maharashtra and Labour Day elsewhere).
 */

export const MORNING_LINE_COUNT = 31

export const SPECIAL_DAY_SLUGS = [
  'youth_day',
  'shivaji_jayanti',
  'marathi_day',
  'womens_day',
  'consumer_day',
  'ambedkar_jayanti',
  'maharashtra_day',
  'labour_day',
  'environment_day',
  'yoga_day',
  'krishi_din',
  'doctors_day',
  'teachers_day',
  'gandhi_jayanti',
  'childrens_day',
  'farmers_day',
] as const
export type SpecialDaySlug = (typeof SPECIAL_DAY_SLUGS)[number]

export type GreetingRegion = 'MH' | 'OTHER'

export interface SpecialDay {
  slug: SpecialDaySlug
  /** 1–12 */
  month: number
  /** 1–31 */
  day: number
  /** Offered only in Maharashtra ('MH') or only outside it ('OTHER'); everywhere when omitted. */
  region?: GreetingRegion
}

export const SPECIAL_DAYS: readonly SpecialDay[] = [
  { slug: 'youth_day', month: 1, day: 12 }, // National Youth Day (Swami Vivekananda Jayanti)
  { slug: 'shivaji_jayanti', month: 2, day: 19, region: 'MH' }, // Chhatrapati Shivaji Maharaj Jayanti (state date)
  { slug: 'marathi_day', month: 2, day: 27, region: 'MH' }, // Marathi Bhasha Gaurav Din
  { slug: 'womens_day', month: 3, day: 8 }, // International Women's Day
  { slug: 'consumer_day', month: 3, day: 15 }, // World Consumer Rights Day
  { slug: 'ambedkar_jayanti', month: 4, day: 14 }, // Dr. Babasaheb Ambedkar Jayanti
  { slug: 'maharashtra_day', month: 5, day: 1, region: 'MH' }, // Maharashtra Din (and Kamgar Din)
  { slug: 'labour_day', month: 5, day: 1, region: 'OTHER' }, // Labour Day
  { slug: 'environment_day', month: 6, day: 5 }, // World Environment Day
  { slug: 'yoga_day', month: 6, day: 21 }, // International Day of Yoga
  { slug: 'krishi_din', month: 7, day: 1, region: 'MH' }, // Maharashtra Krishi Din
  { slug: 'doctors_day', month: 7, day: 1 }, // National Doctors' Day
  { slug: 'teachers_day', month: 9, day: 5 }, // Teachers' Day
  { slug: 'gandhi_jayanti', month: 10, day: 2 }, // Gandhi Jayanti
  { slug: 'childrens_day', month: 11, day: 14 }, // Children's Day
  { slug: 'farmers_day', month: 12, day: 23 }, // National Farmers' Day (Kisan Diwas)
]

/**
 * The shop is in Maharashtra: the state is saved in English (older answers may be Marathi/Hindi). A state not
 * filled in yet counts as Maharashtra, the address step's suggested state (DEFAULT_STATE).
 */
export function isMaharashtra(state: string | null | undefined): boolean {
  const value = state?.trim().toLowerCase()
  if (!value) return DEFAULT_STATE === 'Maharashtra'
  return value === 'maharashtra' || value === 'महाराष्ट्र'
}
