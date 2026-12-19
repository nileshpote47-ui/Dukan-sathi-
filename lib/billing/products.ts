import { FREE_MONTH_REMINDER_DAYS, TRIAL_REMINDER_DAYS, WEBSITE_REMINDER_DAYS, WEBSITE_RENEW_WINDOW_DAYS } from '@/lib/config/billing'
import { istDateKey } from '@/lib/utils/datetime'

/*
 * Pure rules for the one-time products and their reminders (Phase 10, Stage E). The server applies them before
 * creating an order, and the screens use them to decide what to show; the database checks the same things again
 * (billing_apply_order_event, shop_websites_guard, billing_grant_free_month).
 */

const DAY = 24 * 60 * 60 * 1000

/** Whole IST calendar days from today to the day of `iso` (0 = today, negative = already past). */
export function istDaysUntil(iso: string, now: Date = new Date()): number {
  return Math.round((Date.parse(istDateKey(iso)) - Date.parse(istDateKey(now))) / DAY)
}

/** The Automatic setup fee can be paid once, by a shop that is not on the Automatic path yet. */
export function canBuyLiteSetup(input: { path: string | null; paidLite: boolean }): boolean {
  return input.path !== 'AUTOMATIC' && !input.paidLite
}

export interface WebsiteYearFacts {
  status: string
  paid_until: string | null
}

export type WebsiteYearState =
  /** Not public yet: the paid year starts the day it first goes public. */
  | { kind: 'not_started' }
  /** Public, paid year running. `daysLeft` counts IST days to the end. */
  | { kind: 'running'; paidUntil: string; daysLeft: number }
  /** The paid year is over, or the server closed it: visitors see "closed". */
  | { kind: 'closed'; paidUntil: string | null }

/** Where the website is in its paid year (owner's decision 2026-12-11: the year starts when it first goes public). */
export function websiteYear(site: WebsiteYearFacts | null, now: Date = new Date()): WebsiteYearState {
  if (!site || site.status === 'DRAFT') return { kind: 'not_started' }
  if (site.status === 'CLOSED') return { kind: 'closed', paidUntil: site.paid_until }
  if (!site.paid_until) return { kind: 'not_started' }
  if (Date.parse(site.paid_until) <= now.getTime()) return { kind: 'closed', paidUntil: site.paid_until }
  return { kind: 'running', paidUntil: site.paid_until, daysLeft: istDaysUntil(site.paid_until, now) }
}

/** Is the paid year over (or closed by the server)? Visitors then see only "this website is closed". */
export const isWebsiteClosed = (site: WebsiteYearFacts | null, now: Date = new Date()) => websiteYear(site, now).kind === 'closed'

/**
 * The yearly website charge can be paid on the Automatic path, once the website has been public, from
 * WEBSITE_RENEW_WINDOW_DAYS before the paid year ends, and any time after it ended (that reopens it).
 */
export function canRenewWebsite(input: { path: string | null; site: WebsiteYearFacts | null }, now: Date = new Date()): boolean {
  if (input.path !== 'AUTOMATIC' || !input.site?.paid_until) return false
  const year = websiteYear(input.site, now)
  if (year.kind === 'closed') return true
  return year.kind === 'running' && year.daysLeft <= WEBSITE_RENEW_WINDOW_DAYS
}

/** The reminder stage reached (the largest reminder day not yet passed), or null before the first one. */
function reminderStage(daysLeft: number, days: readonly number[]): number | null {
  if (daysLeft < 0) return null
  const reached = days.filter((d) => daysLeft <= d)
  return reached.length ? Math.min(...reached) : null
}

export interface Reminder {
  /** Days left (IST); 0 = the last day. */
  daysLeft: number
  /** Which reminder day was reached (30, 15, 7, 1 or 0 for the website; 7, 3 or 1 for the free month; 2 or 0 for a trial). */
  stage: number
  /** Shown more strongly in the last week. */
  urgent: boolean
}

/** The website reminder: from 30 days before the paid year ends (30, 15, 7, 1, then on the day). */
export function websiteReminder(site: WebsiteYearFacts | null, now: Date = new Date()): Reminder | null {
  const year = websiteYear(site, now)
  if (year.kind !== 'running') return null
  const stage = reminderStage(year.daysLeft, WEBSITE_REMINDER_DAYS)
  return stage === null ? null : { daysLeft: year.daysLeft, stage, urgent: year.daysLeft <= 7 }
}

/** The free Starter month reminder: 7, 3 and 1 day before it ends ("Starter चालू ठेवायचा?"). */
export function freeMonthReminder(endsAt: string | null, now: Date = new Date()): Reminder | null {
  if (!endsAt || Date.parse(endsAt) <= now.getTime()) return null
  const daysLeft = istDaysUntil(endsAt, now)
  // On the free month's last day (0) the 1-day reminder stays.
  const stage = reminderStage(daysLeft, FREE_MONTH_REMINDER_DAYS)
  return stage === null ? null : { daysLeft, stage, urgent: daysLeft <= 1 }
}

/** The free trial reminder (owner's decision 2026-12-13): 2 days before it ends, and on its last day. */
export function trialReminder(endsAt: string | null, now: Date = new Date()): Reminder | null {
  if (!endsAt || Date.parse(endsAt) <= now.getTime()) return null
  const daysLeft = istDaysUntil(endsAt, now)
  const stage = reminderStage(daysLeft, TRIAL_REMINDER_DAYS)
  return stage === null ? null : { daysLeft, stage, urgent: daysLeft <= 1 }
}
