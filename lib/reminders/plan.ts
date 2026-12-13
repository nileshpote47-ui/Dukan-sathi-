import { freeMonthReminder, trialReminder, websiteReminder, type Reminder } from '@/lib/billing/products'
import { isPushEndpoint, PUSH_AUTH, PUSH_P256DH } from './push-endpoint'

/*
 * Which reminder emails and phone notifications are due (competitor features stage 7, owner's decisions 2026-12-13):
 * the same days as the reminders in the app — the website's paid year (30, 15, 7, 1 days before and on the last
 * day), the free Starter month (7, 3, 1 days before) and a free trial (2 days before and on the last day). Each
 * reminder day is sent once per channel; the database keeps that promise (reminder_deliveries_once), this only
 * avoids asking for what was already sent. Pure: the runner reads the rows and does the sending.
 */

export const REMINDER_KINDS = ['website', 'free_month', 'trial'] as const
export type ReminderKind = (typeof REMINDER_KINDS)[number]

export const REMINDER_CHANNELS = ['email', 'push'] as const
export type ReminderChannel = (typeof REMINDER_CHANNELS)[number]

/** A row of reminders_due(). `push` and `sent` are JSON arrays. */
export interface DueRow {
  business_id: string
  owner_id: string
  business_name: string
  language: string | null
  email: string | null
  reminder_emails: boolean
  site_paid_until: string | null
  free_month_end: string | null
  trial_end: string | null
  push: unknown
  sent: unknown
}

export interface PushTarget {
  endpoint: string
  p256dh: string
  auth: string
}

interface SentMark {
  kind: string
  periodEnd: number
  stage: number
  channel: string
}

export interface DueReminder {
  kind: ReminderKind
  /** The end date the reminder is about (a renewal moves it, which starts the reminders again). */
  periodEnd: string
  reminder: Reminder
}

export interface Delivery extends DueReminder {
  channel: ReminderChannel
}

/** The reminders due today for a shop, from its saved end dates. */
export function dueReminders(row: Pick<DueRow, 'site_paid_until' | 'free_month_end' | 'trial_end'>, now: Date = new Date()): DueReminder[] {
  const out: DueReminder[] = []
  if (row.site_paid_until) {
    // reminders_due() returns the date only for a public website on the Automatic path, like the app.
    const reminder = websiteReminder({ status: 'PUBLISHED', paid_until: row.site_paid_until }, now)
    if (reminder) out.push({ kind: 'website', periodEnd: row.site_paid_until, reminder })
  }
  if (row.free_month_end) {
    const reminder = freeMonthReminder(row.free_month_end, now)
    if (reminder) out.push({ kind: 'free_month', periodEnd: row.free_month_end, reminder })
  }
  if (row.trial_end) {
    const reminder = trialReminder(row.trial_end, now)
    if (reminder) out.push({ kind: 'trial', periodEnd: row.trial_end, reminder })
  }
  return out
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** The phones to notify (only well-formed addresses at a known push service). */
export function pushTargets(value: unknown): PushTarget[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!isObject(item)) return []
    const { endpoint, p256dh, auth } = item
    if (!isPushEndpoint(endpoint) || typeof p256dh !== 'string' || typeof auth !== 'string') return []
    if (!PUSH_P256DH.test(p256dh) || !PUSH_AUTH.test(auth)) return []
    return [{ endpoint, p256dh, auth }]
  })
}

function sentMarks(value: unknown): SentMark[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!isObject(item) || typeof item.period_end !== 'string') return []
    const periodEnd = Date.parse(item.period_end)
    if (Number.isNaN(periodEnd) || typeof item.stage !== 'number') return []
    return [{ kind: String(item.kind), periodEnd, stage: item.stage, channel: String(item.channel) }]
  })
}

/**
 * The emails and phone notifications to send now. Email only to a confirmed address whose owner has not turned
 * reminder emails off (reminders_due() leaves unconfirmed addresses out); notifications only to saved phones.
 * `ready` says which senders are set up: nothing is claimed for a channel that cannot send.
 */
export function plannedDeliveries(row: DueRow, now: Date, ready: { email: boolean; push: boolean }): Delivery[] {
  const channels: ReminderChannel[] = []
  if (ready.email && row.email && row.reminder_emails) channels.push('email')
  if (ready.push && pushTargets(row.push).length > 0) channels.push('push')
  if (!channels.length) return []
  const sent = sentMarks(row.sent)
  const wasSent = (d: Delivery) =>
    sent.some((s) => s.kind === d.kind && s.channel === d.channel && s.stage === d.reminder.stage && s.periodEnd === Date.parse(d.periodEnd))
  return dueReminders(row, now)
    .flatMap((due) => channels.map((channel) => ({ ...due, channel })))
    .filter((delivery) => !wasSent(delivery))
}
