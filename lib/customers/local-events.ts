import { FESTIVAL_OFFER_DAYS_BEFORE } from '@/lib/config/customers'
import { LOCAL_EVENT_AHEAD_DAYS, LOCAL_EVENT_DAYS_MAX, LOCAL_EVENT_EARLIEST } from '@/lib/config/local-events'
import { daysBetween } from '@/lib/customers/festival-offer'
import type { MessageKey, Translate } from '@/lib/i18n'

/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32). Pure: works on India-time day keys ("YYYY-MM-DD"), so it is
 * unit-tested and gives the same answer on the server and in the browser. The app knows nothing about a local fair but
 * what the owner noted (its name in their own words and its days): it never suggests fairs, dates or offers.
 */

export interface LocalEvent {
  id: string
  /** The owner's own words ("खंडोबा यात्रा"). */
  name: string
  startsOn: string
  endsOn: string
}

export interface NearLocalEvent extends LocalEvent {
  /** Days until the first day: 0 when it starts today, negative while it is on (it started earlier). */
  daysLeft: number
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar day "YYYY-MM-DD" (not 2026-02-30). */
export function isCalendarDay(day: string): boolean {
  if (!DAY_KEY.test(day)) return false
  const time = Date.parse(`${day}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === day
}

/** The last day a new event may start on: LOCAL_EVENT_AHEAD_DAYS after India-time today (for the date picker). */
export function lastStartDay(todayKey: string): string {
  return new Date(Date.parse(`${todayKey}T00:00:00Z`) + LOCAL_EVENT_AHEAD_DAYS * 86_400_000).toISOString().slice(0, 10)
}

/** The name as it is saved: one line, spaces tidied (the database refuses anything else). */
export function cleanEventName(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** How many days the event lasts, the first and the last day included. */
export function eventLength(startsOn: string, endsOn: string): number {
  return daysBetween(startsOn, endsOn) + 1
}

export type EventRangeProblem = { field: 'startsOn' | 'endsOn'; key: MessageKey }

/**
 * Why these days cannot be noted (the same rules as the database), or null when they can: real days, the last day not
 * before the first, at most LOCAL_EVENT_DAYS_MAX days, not over yet, and starting at most LOCAL_EVENT_AHEAD_DAYS ahead.
 */
export function eventRangeProblem(startsOn: string, endsOn: string, todayKey: string): EventRangeProblem | null {
  if (!isCalendarDay(startsOn) || startsOn < LOCAL_EVENT_EARLIEST) return { field: 'startsOn', key: 'jatra.add.dayInvalid' }
  if (!isCalendarDay(endsOn)) return { field: 'endsOn', key: 'jatra.add.dayInvalid' }
  if (endsOn < startsOn) return { field: 'endsOn', key: 'jatra.add.endBeforeStart' }
  if (eventLength(startsOn, endsOn) > LOCAL_EVENT_DAYS_MAX) return { field: 'endsOn', key: 'jatra.add.tooLong' }
  if (endsOn < todayKey) return { field: 'endsOn', key: 'jatra.add.over' }
  if (daysBetween(todayKey, startsOn) > LOCAL_EVENT_AHEAD_DAYS) return { field: 'startsOn', key: 'jatra.add.tooFar' }
  return null
}

const byStart = (a: LocalEvent, b: LocalEvent) => a.startsOn.localeCompare(b.startsOn) || a.endsOn.localeCompare(b.endsOn) || a.name.localeCompare(b.name)

/** Events that are not over yet, soonest first. */
export function upcomingEvents<T extends LocalEvent>(events: T[], todayKey: string): T[] {
  return events.filter((e) => e.endsOn >= todayKey).sort(byStart)
}

/** Events whose offer can be made today: from `days` days before the first day until the last day, soonest first. */
export function eventsForOffer<T extends LocalEvent>(events: T[], todayKey: string, days: number = FESTIVAL_OFFER_DAYS_BEFORE): (T & NearLocalEvent)[] {
  return upcomingEvents(events, todayKey)
    .map((e) => ({ ...e, daysLeft: daysBetween(todayKey, e.startsOn) }))
    .filter((e) => e.daysLeft <= days)
}

/** "आज", "सुरू आहे" or "5 दिवस बाकी", in the owner's language. */
export function eventWhen(e: NearLocalEvent, t: Translate): string {
  if (e.daysLeft < 0) return t('jatra.ongoing')
  return e.daysLeft === 0 ? t('festOffer.today') : t('festOffer.daysLeft', { n: e.daysLeft })
}
