import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { WEEK_SUMMARY_PATH } from '@/lib/config/weekly-summary'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { intlLocale } from '@/lib/utils/datetime'
import type { PushPayload } from '@/services/push/types'

/*
 * "आठवड्याचा हिशोब" (competitor features stage 18, owner's choice 2026-12-14): last week's real numbers of the shop,
 * sent every Monday morning as a phone notification and shown on /dashboard/week. Pure. The numbers come only from
 * week_summary() in the database (the one definition, supabase/migrations/20261214095158_weekly_summary.sql): website
 * visits (stage 16), posts made, posts published through the app, new customers. Nothing is estimated or invented;
 * a quiet week says so honestly. No AI, no credits.
 */

/** One shop's numbers for a week (a row of week_summary()). */
export interface WeekNumbers {
  has_website: boolean
  visits: number
  posts_made: number
  posts_published: number
  new_customers: number
}

/** One row of weekly_summary_due(). `push` is a JSON array of the owner's phones. */
export interface WeeklySummaryRow extends WeekNumbers {
  business_id: string
  owner_id: string
  language: string | null
  week_start: string
  week_end: string
  push: unknown
}

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Last week, India time: Monday 00:00 to the next Monday 00:00 before `now`'s week, as UTC instants (the same as
 * weekly_summary_due()). `lastDay` is the Sunday's day key, for showing the dates.
 */
export function lastWeekRange(now: Date): { from: string; to: string; firstDay: string; lastDay: string } {
  const local = new Date(now.getTime() + IST_OFFSET_MS)
  const sinceMonday = (local.getUTCDay() + 6) % 7
  const mondayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - sinceMonday * DAY_MS
  const to = mondayLocal - IST_OFFSET_MS
  const from = to - 7 * DAY_MS
  const key = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  return { from: new Date(from).toISOString(), to: new Date(to).toISOString(), firstDay: key(mondayLocal - 7 * DAY_MS), lastDay: key(mondayLocal - DAY_MS) }
}

/** A quiet week: nothing to count at all. */
export const isQuietWeek = (n: WeekNumbers) => n.visits + n.posts_made + n.posts_published + n.new_customers === 0

export interface SummaryLine {
  key: 'visits' | 'made' | 'published' | 'customers'
  labelKey: MessageKey
  value: number
}

/**
 * The lines to show, in order. Website visits only when the shop has a website; posts published only when some were
 * (most shops publish through the app only once Facebook approves the app, so a "0" there would mislead).
 */
export function summaryLines(n: WeekNumbers): SummaryLine[] {
  const lines: SummaryLine[] = []
  if (n.has_website) lines.push({ key: 'visits', labelKey: 'week.visits', value: n.visits })
  lines.push({ key: 'made', labelKey: 'week.made', value: n.posts_made })
  if (n.posts_published > 0) lines.push({ key: 'published', labelKey: 'week.published', value: n.posts_published })
  lines.push({ key: 'customers', labelKey: 'week.customers', value: n.new_customers })
  return lines
}

export function weeklySummaryMessage(row: Pick<WeeklySummaryRow, 'language'> & WeekNumbers): PushPayload {
  const language: LanguageCode = row.language && isLanguageCode(row.language) ? row.language : DEFAULT_LANGUAGE
  const t = getTranslator(language)
  const number = new Intl.NumberFormat(intlLocale(language))
  const body = isQuietWeek(row)
    ? t('week.quiet')
    : summaryLines(row)
        .map((line) => `${t(line.labelKey)}: ${number.format(line.value)}`)
        .join(' · ')
  return { title: t('week.title'), body, url: WEEK_SUMMARY_PATH, tag: 'weekly-summary', lang: language }
}
