import {
  CROP_REMINDER_LATE_DAYS,
  CROP_SOWN_EARLIEST,
  CROP_STEP_DAY_MAX,
  CROP_STEP_TEXT_MAX,
  CROP_STEP_TEXT_MIN,
  CROP_UPCOMING_DAYS,
  type CropKind,
} from '@/lib/config/crops'
import { exampleGroupFor } from '@/lib/config/category-examples'
import type { Translate } from '@/lib/i18n'

/*
 * Farmers' crops and the shop's crop reminders (competitor features stage 29, owner's choice 2026-12-16). Pure: days
 * are India-time day keys ("YYYY-MM-DD", `istDateKey()`), counted as calendar days, so the server and the browser
 * agree whatever the hour. The reminder line is always the owner's own words from the shop's plan; the frame around it
 * (greeting, crop, days since sowing, shop name) is approved words only. Nothing here is saved or sent.
 */

const DAY_MS = 86_400_000

/** Farm shops (agro inputs, nursery, farm equipment) see the crops card and "पीक जोडा" on "माझे ग्राहक". */
export const isFarmShop = (category: string | null | undefined) => exampleGroupFor(category) === 'agri'

/** A real calendar day "YYYY-MM-DD" (no 31 April, no 30 February). */
function isCalendarDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const date = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
}

/** A sowing or planting day the owner may save: a real day from CROP_SOWN_EARLIEST until today (the database check). */
export function isValidSowingDay(day: string, todayKey: string): boolean {
  return isCalendarDay(day) && day >= CROP_SOWN_EARLIEST && day <= todayKey
}

/** The day `days` calendar days after `dayKey`. */
export function addDays(dayKey: string, days: number): string {
  return new Date(Date.parse(`${dayKey}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

/** Whole days from sowing until today (0 = sown today); null for a day that is not real or after today. */
export function daysSinceSowing(sownOn: string, todayKey: string): number | null {
  if (!isCalendarDay(sownOn) || !isCalendarDay(todayKey) || sownOn > todayKey) return null
  return Math.round((Date.parse(`${todayKey}T00:00:00Z`) - Date.parse(`${sownOn}T00:00:00Z`)) / DAY_MS)
}

/** A reminder line as it is saved: the owner's words on one line, spaces tidied (the database refuses line breaks). */
export function cleanStepLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, CROP_STEP_TEXT_MAX).trim()
}

export function isValidStepLine(text: string): boolean {
  const clean = cleanStepLine(text)
  return clean.length >= CROP_STEP_TEXT_MIN && clean.length <= CROP_STEP_TEXT_MAX
}

export function isValidStepDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= CROP_STEP_DAY_MAX
}

export interface CustomerCrop {
  id: string
  contactId: string
  crop: CropKind
  /** "YYYY-MM-DD", India time. */
  sownOn: string
}

export interface CropStep {
  id: string
  crop: CropKind
  /** Days after sowing, 1–CROP_STEP_DAY_MAX. */
  dayAfter: number
  /** The owner's own words. */
  message: string
}

export interface CropReminder {
  /** One reminder = one crop of one customer and one step of the plan, on its day. */
  key: string
  crop: CustomerCrop
  step: CropStep
  /** The reminder's day: sowing day + step.dayAfter. */
  date: string
  /** Days since sowing, today. */
  daysToday: number
}

/** The "sent" tick on the owner's phone belongs to one crop, one step and its day. */
export const reminderKey = (cropId: string, stepId: string, date: string) => `${cropId}.${stepId}.${date}`

function remindersBetween(crops: readonly CustomerCrop[], steps: readonly CropStep[], todayKey: string, from: string, to: string): CropReminder[] {
  const byCrop = new Map<CropKind, CropStep[]>()
  for (const step of steps) byCrop.set(step.crop, [...(byCrop.get(step.crop) ?? []), step])
  const found: CropReminder[] = []
  for (const crop of crops) {
    const daysToday = daysSinceSowing(crop.sownOn, todayKey)
    if (daysToday === null) continue
    for (const step of byCrop.get(crop.crop) ?? []) {
      const date = addDays(crop.sownOn, step.dayAfter)
      if (date >= from && date <= to) found.push({ key: reminderKey(crop.id, step.id, date), crop, step, date, daysToday })
    }
  }
  return found.sort((a, b) => a.date.localeCompare(b.date) || a.step.dayAfter - b.step.dayAfter || a.crop.id.localeCompare(b.crop.id))
}

/**
 * Reminders to send now: their day is today or up to CROP_REMINDER_LATE_DAYS days ago (an owner who missed a day can
 * still send it), oldest first. Only the owner decides to send; nothing goes by itself.
 */
export function dueReminders(crops: readonly CustomerCrop[], steps: readonly CropStep[], todayKey: string): CropReminder[] {
  return remindersBetween(crops, steps, todayKey, addDays(todayKey, -CROP_REMINDER_LATE_DAYS), todayKey)
}

/** Reminders of the next CROP_UPCOMING_DAYS days (after today), soonest first, shown read only. */
export function upcomingReminders(crops: readonly CustomerCrop[], steps: readonly CropStep[], todayKey: string): CropReminder[] {
  return remindersBetween(crops, steps, todayKey, addDays(todayKey, 1), addDays(todayKey, CROP_UPCOMING_DAYS))
}

/**
 * The reminder as the farmer gets it (before the stop line, which `offerText()` adds): the approved greeting, which
 * crop and how many days since sowing, then the owner's own line word for word, then the shop's name. A customer saved
 * without a name, or under their number, is greeted without one; "other" crops are not named.
 */
export function cropReminderMessage(
  t: Translate,
  { name, crop, days, line, shop }: { name: string | null; crop: CropKind; days: number; line: string; shop: string },
): string {
  const who = (name ?? '').replace(/\s+/g, ' ').trim()
  const named = who !== '' && !/^[+\d\s()-]+$/.test(who)
  const values = { name: who, crop: t(`crops.kind.${crop}`), days, line: cleanStepLine(line), shop: shop.replace(/\s+/g, ' ').trim() }
  if (crop === 'other') return named ? t('crops.message.otherNamed', values) : t('crops.message.other', values)
  return named ? t('crops.message.named', values) : t('crops.message.plain', values)
}
