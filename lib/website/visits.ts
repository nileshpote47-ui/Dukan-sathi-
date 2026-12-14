import { siteUrlFor } from '@/lib/config/website'
import {
  OWNER_MARK_PARAM,
  OWNER_MARK_VALUE,
  VISIT_WEEK_DAYS,
  WEBSITE_VISITS_SINCE,
  ownerPhoneKey,
  visitDayKey,
} from '@/lib/config/website-visits'

/*
 * Website visits (competitor features stage 16): pure rules, shared by the visitor's browser (when to count), the
 * counting route (what looks like a real visit) and the owner's card (today, last 7 days, this month).
 */

export interface VisitRow {
  /** India-time day, "YYYY-MM-DD". */
  day: string
  visits: number
}

export interface VisitSummary {
  today: number
  week: number
  month: number
  /** The day counting started for this website, when it is later than the start of the numbers shown; else null. */
  since: string | null
}

/** Moves a "YYYY-MM-DD" day key by whole days. */
export function shiftDayKey(dayKey: string, days: number): string {
  const date = new Date(`${dayKey}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const monthStartKey = (dayKey: string) => `${dayKey.slice(0, 8)}01`

/** The first day the owner's numbers need: the 1st of this month or 6 days ago, whichever is earlier. */
export function visitsFromKey(todayKey: string): string {
  const week = shiftDayKey(todayKey, -(VISIT_WEEK_DAYS - 1))
  const month = monthStartKey(todayKey)
  return week < month ? week : month
}

/**
 * Today, the last 7 days (today included) and this calendar month, all India-time days. `firstDayKey` is the day the
 * website first went online; counting started on the later of that day and WEBSITE_VISITS_SINCE.
 */
export function summarizeVisits(rows: readonly VisitRow[], todayKey: string, firstDayKey: string | null): VisitSummary {
  const weekFrom = shiftDayKey(todayKey, -(VISIT_WEEK_DAYS - 1))
  const monthFrom = monthStartKey(todayKey)
  let today = 0
  let week = 0
  let month = 0
  for (const row of rows) {
    if (row.day > todayKey) continue
    const n = Math.max(0, Math.trunc(row.visits))
    if (row.day === todayKey) today += n
    if (row.day >= weekFrom) week += n
    if (row.day >= monthFrom) month += n
  }
  const started = firstDayKey && firstDayKey > WEBSITE_VISITS_SINCE ? firstDayKey : WEBSITE_VISITS_SINCE
  return { today, week, month, since: started > visitsFromKey(todayKey) ? started : null }
}

const BOT_AGENT = /bot|crawl|spider|slurp|preview|scan|monitor|headless|lighthouse|facebookexternalhit|whatsapp|telegram|python|curl|wget|httpclient|okhttp|java\/|node-fetch|axios/i

/**
 * Whether a counting request looks like a person's browser that opened the page: a normal browser name (no robots or
 * link previews), sent from the shop's own page, and not a page loaded ahead of time. Nothing here is stored.
 */
export function isLikelyVisit(headers: { get(name: string): string | null }): boolean {
  const agent = headers.get('user-agent') ?? ''
  if (!agent || agent.length > 512 || BOT_AGENT.test(agent)) return false
  const site = headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return false
  const purpose = `${headers.get('sec-purpose') ?? ''} ${headers.get('purpose') ?? ''} ${headers.get('x-purpose') ?? ''}`.toLowerCase()
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return false
  return true
}

/** The website link used inside the app: opening it marks that phone as the owner's, so it is not counted. */
export function ownerSiteUrl(slug: string): string {
  return `${siteUrlFor(slug)}/?${OWNER_MARK_PARAM}=${OWNER_MARK_VALUE}`
}

/** Browser storage as the visitor's page sees it (may throw when blocked; callers pass a safe wrapper). */
export interface VisitStore {
  get(key: string): string | null
  set(key: string, value: string): void
}

export type VisitDecision = 'owner-marked' | 'owner' | 'already' | 'count'

/**
 * What the visitor's page does once it is shown: the owner's own link marks this phone (never counted); the owner's
 * phone is never counted; a phone already counted today is not counted again; otherwise it is counted once for today.
 */
export function decideVisit(slug: string, search: string, todayKey: string, store: VisitStore): VisitDecision {
  if (new URLSearchParams(search).get(OWNER_MARK_PARAM) === OWNER_MARK_VALUE) {
    store.set(ownerPhoneKey(slug), '1')
    return 'owner-marked'
  }
  if (store.get(ownerPhoneKey(slug)) === '1') return 'owner'
  if (store.get(visitDayKey(slug)) === todayKey) return 'already'
  store.set(visitDayKey(slug), todayKey)
  return 'count'
}
