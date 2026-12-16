import { CUSTOMER_AWAY_DAYS, LAST_VISIT_EARLIEST } from '@/lib/config/customers'

/*
 * A customer's last visit (competitor features stage 28, owner's choice 2026-12-16). Pure: days are India-time day
 * keys ("YYYY-MM-DD", `istDateKey()`), compared as calendar days, so the answer does not depend on the hour. Nothing
 * here is saved or sent.
 */

const DAY_MS = 86_400_000

/** A real calendar day "YYYY-MM-DD" (no 31 April, no 30 February). */
function isCalendarDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const date = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
}

/** A day the owner may save as a last visit: a real day from LAST_VISIT_EARLIEST until today (the database check). */
export function isValidVisitDay(day: string, todayKey: string): boolean {
  return isCalendarDay(day) && day >= LAST_VISIT_EARLIEST && day <= todayKey
}

/** Whole days from the visit until today (0 = today); null when no visit is noted. */
export function daysSinceVisit(day: string | null | undefined, todayKey: string): number | null {
  if (!day || !isCalendarDay(day) || !isCalendarDay(todayKey)) return null
  return Math.max(0, Math.round((Date.parse(`${todayKey}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / DAY_MS))
}

/** Not come for CUSTOMER_AWAY_DAYS days or more. A customer without a noted visit is never away (we do not know). */
export function isAway(day: string | null | undefined, todayKey: string): boolean {
  const days = daysSinceVisit(day, todayKey)
  return days !== null && days >= CUSTOMER_AWAY_DAYS
}

/** How the last visit is shown under a customer (words `customers.visit.*`). */
export type VisitLabel = { kind: 'today' } | { kind: 'yesterday' } | { kind: 'days'; days: number; away: boolean }

export function visitLabel(day: string | null | undefined, todayKey: string): VisitLabel | null {
  const days = daysSinceVisit(day, todayKey)
  if (days === null) return null
  if (days === 0) return { kind: 'today' }
  if (days === 1) return { kind: 'yesterday' }
  return { kind: 'days', days, away: days >= CUSTOMER_AWAY_DAYS }
}

/**
 * A last visit written in a customer file (stage 22's file, competitor features stage 28): "YYYY-MM-DD" as the
 * download writes it, or the day first as spreadsheets in India show dates ("16-12-2026", "16/12/2026",
 * "16.12.2026"). Null when it is not a real day from LAST_VISIT_EARLIEST until today.
 */
export function visitDayFromFile(value: string, todayKey: string): string | null {
  const text = value.trim()
  let day = text
  const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text)
  if (dayFirst) day = `${dayFirst[3]}-${dayFirst[2].padStart(2, '0')}-${dayFirst[1].padStart(2, '0')}`
  return isValidVisitDay(day, todayKey) ? day : null
}
