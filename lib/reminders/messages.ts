import type { Reminder } from '@/lib/billing/products'
import type { Translate } from '@/lib/i18n'
import type { ReminderKind } from './plan'

/*
 * The words of a reminder (competitor features stage 7). The app's Home cards, the reminder emails and the phone
 * notifications all say the same thing, in the owner's app language, from the same approved words
 * (reminder.website.*, reminder.freeMonth.*, reminder.trial.*). Prices come from the database, never from here.
 */

/** i18n group of each reminder kind. */
export const REMINDER_WORDS = { website: 'website', free_month: 'freeMonth', trial: 'trial' } as const satisfies Record<ReminderKind, string>

/** Where the reminder's button opens in the app. */
export const REMINDER_PATHS: Record<ReminderKind, string> = {
  website: '/dashboard/setup/website',
  free_month: '/dashboard/billing',
  trial: '/dashboard/billing#plans',
}

/** "Website: 7 days left" / "… last day tomorrow" / "… last day today". */
export function reminderTitle(t: Translate, kind: ReminderKind, daysLeft: number): string {
  const group = REMINDER_WORDS[kind]
  if (daysLeft <= 0) return t(`reminder.${group}.today`)
  if (daysLeft === 1) return t(`reminder.${group}.tomorrow`)
  return t(`reminder.${group}.days`, { days: daysLeft })
}

export interface ReminderText {
  title: string
  body: string
  action: string
  path: string
}

/** Title, one line and the button for a reminder. `price` is the formatted price to keep it (website year, Starter). */
export function reminderText(t: Translate, kind: ReminderKind, reminder: Reminder, price: string): ReminderText {
  const group = REMINDER_WORDS[kind]
  return {
    title: reminderTitle(t, kind, reminder.daysLeft),
    body: t(`reminder.${group}.body`, { price }),
    action: t(`reminder.${group}.action`),
    path: REMINDER_PATHS[kind],
  }
}
