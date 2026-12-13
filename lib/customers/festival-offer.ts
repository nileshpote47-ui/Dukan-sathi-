import type { ExampleGroup } from '@/lib/config/category-examples'
import { FESTIVAL_OFFER_DAYS_BEFORE, FESTIVAL_OFFER_LINE_MAX } from '@/lib/config/customers'
import { FESTIVALS, FESTIVAL_SLUGS, type Festival, type FestivalSlug } from '@/lib/config/festivals'
import type { Translate } from '@/lib/i18n'

/*
 * "सणाची ऑफर" (competitor features stage 5). Pure: works on India-time day keys ("YYYY-MM-DD"), so it is unit-tested
 * and gives the same answer on the server and in the browser. Which festivals are near (the shop's group respected,
 * like the ideas), and the message customers get: the festival wish, the owner's own offer words exactly as typed
 * (spaces tidied, nothing added or invented) and the shop's name. The stop line is added by offerText().
 */

export interface NearFestival {
  slug: FestivalSlug
  date: string
  /** 0 on the festival day. */
  daysLeft: number
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** Whole days from `from` to `to` (both "YYYY-MM-DD"); negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  if (!DAY_KEY.test(from) || !DAY_KEY.test(to)) return Number.NaN
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

const forGroup = (f: Festival, group: ExampleGroup) => !f.groups || f.groups.includes(group)

/** Festivals from today until `days` days ahead (today included), soonest first. */
export function festivalsForOffer(todayKey: string, group: ExampleGroup, days: number = FESTIVAL_OFFER_DAYS_BEFORE): NearFestival[] {
  return FESTIVALS.filter((f) => forGroup(f, group))
    .map((f) => ({ slug: f.slug, date: f.date, daysLeft: daysBetween(todayKey, f.date) }))
    .filter((f) => f.daysLeft >= 0 && f.daysLeft <= days)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

/** The first festival after the window (for "the next one is …"); null when the calendar has no more. */
export function nextFestivalAfter(todayKey: string, group: ExampleGroup, days: number = FESTIVAL_OFFER_DAYS_BEFORE): NearFestival | null {
  const later = FESTIVALS.filter((f) => forGroup(f, group))
    .map((f) => ({ slug: f.slug, date: f.date, daysLeft: daysBetween(todayKey, f.date) }))
    .filter((f) => f.daysLeft > days)
    .sort((a, b) => a.daysLeft - b.daysLeft)
  return later[0] ?? null
}

export function isFestivalSlug(value: unknown): value is FestivalSlug {
  return typeof value === 'string' && (FESTIVAL_SLUGS as readonly string[]).includes(value)
}

/** The owner's offer line as it goes on the picture and in the message: one line, spaces tidied, within the limit. */
export function cleanOfferLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, FESTIVAL_OFFER_LINE_MAX).trim()
}

/** The message body (before the stop line): the wish, the owner's offer, the shop. Empty while there is no offer. */
export function festivalOfferMessage({ wish, offer, shop }: { wish: string; offer: string; shop: string }): string {
  const words = cleanOfferLine(offer)
  if (!words) return ''
  const title = wish.trim().replace(/[!।.]+$/u, '')
  return `${title}!\n\n${words}\n\n— ${shop.trim()}`
}

/** "आज" or "5 दिवस बाकी", in the owner's language. */
export function festivalWhen(f: NearFestival, t: Translate): string {
  return f.daysLeft === 0 ? t('festOffer.today') : t('festOffer.daysLeft', { n: f.daysLeft })
}
