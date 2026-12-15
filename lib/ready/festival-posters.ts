import { FESTIVAL_POSTER_ART, FESTIVAL_POSTER_DAYS_AHEAD, SPECIAL_DAY_POSTER_ART, type PosterArt } from '@/lib/config/festival-posters'
import { FESTIVALS, FESTIVAL_SLUGS } from '@/lib/config/festivals'
import { SPECIAL_DAYS } from '@/lib/config/greetings'
import { daysBetween } from '@/lib/customers/festival-offer'
import { occasionId, type Occasion } from '@/lib/ready/greeting'

/*
 * "सणांचे पोस्टर" (competitor features stage 25): which festivals and special days the library offers, soonest first.
 * Pure: works on India-time day keys ("YYYY-MM-DD"), so it is unit-tested and gives the same answer everywhere.
 * Festivals come from the checked calendar (lib/config/festivals.ts: one date each, nothing after it is invented);
 * special days are fixed dates, so their next date is this year's or next year's. Shops outside Maharashtra do not get
 * the Maharashtra days (and get Labour Day on 1 May instead), as on the greetings page.
 */

export type PosterOccasionKind = Extract<Occasion, { kind: 'festival' | 'day' }>

export interface PosterOccasion {
  id: string
  occasion: PosterOccasionKind
  /** The next date, "YYYY-MM-DD" (India time). */
  date: string
  /** 0 on the day. */
  daysLeft: number
  art: PosterArt
}

export function posterArtFor(o: PosterOccasionKind): PosterArt {
  return o.kind === 'festival' ? FESTIVAL_POSTER_ART[o.slug] : SPECIAL_DAY_POSTER_ART[o.slug]
}

const pad = (n: number) => String(n).padStart(2, '0')

/** The next date of a fixed day (month, day) on or after `todayKey`. */
export function nextFixedDate(todayKey: string, month: number, day: number): string {
  const year = Number(todayKey.slice(0, 4))
  const thisYear = `${year}-${pad(month)}-${pad(day)}`
  return thisYear >= todayKey ? thisYear : `${year + 1}-${pad(month)}-${pad(day)}`
}

/** Every festival and special day from today to `days` days ahead, soonest first (festivals first on the same day). */
export function posterOccasions(todayKey: string, maharashtra: boolean, days: number = FESTIVAL_POSTER_DAYS_AHEAD): PosterOccasion[] {
  const list: PosterOccasion[] = []
  for (const f of FESTIVALS) {
    const occasion: PosterOccasionKind = { kind: 'festival', slug: f.slug }
    list.push({ id: occasionId(occasion), occasion, date: f.date, daysLeft: daysBetween(todayKey, f.date), art: posterArtFor(occasion) })
  }
  for (const d of SPECIAL_DAYS) {
    if (d.region && d.region !== (maharashtra ? 'MH' : 'OTHER')) continue
    const occasion: PosterOccasionKind = { kind: 'day', slug: d.slug }
    const date = nextFixedDate(todayKey, d.month, d.day)
    list.push({ id: occasionId(occasion), occasion, date, daysLeft: daysBetween(todayKey, date), art: posterArtFor(occasion) })
  }
  const order = (o: PosterOccasion) =>
    o.occasion.kind === 'festival' ? FESTIVAL_SLUGS.indexOf(o.occasion.slug) : 100 + SPECIAL_DAYS.findIndex((d) => d.slug === o.occasion.slug)
  return list
    .filter((o) => Number.isFinite(o.daysLeft) && o.daysLeft >= 0 && o.daysLeft <= days)
    .sort((a, b) => a.daysLeft - b.daysLeft || order(a) - order(b))
}
