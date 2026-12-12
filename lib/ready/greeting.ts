import { FESTIVALS, FESTIVAL_SLUGS, type FestivalSlug } from '@/lib/config/festivals'
import { MORNING_LINE_COUNT, SPECIAL_DAYS, SPECIAL_DAY_SLUGS, type SpecialDaySlug } from '@/lib/config/greetings'
import { GREETING_LOOKAHEAD_DAYS, GREETING_UPCOMING_MAX } from '@/lib/config/ready'
import type { MessageKey, Translate } from '@/lib/i18n'

/*
 * Which greeting fits a day (competitor features stage 2). Pure: works on IST day keys ("YYYY-MM-DD"), so it is
 * unit-tested and gives the same answer on the server and in the browser. The words are owner-approved lines in
 * lib/i18n/messages (greet.*); nothing is written by AI.
 */

export type Occasion = { kind: 'festival'; slug: FestivalSlug } | { kind: 'day'; slug: SpecialDaySlug } | { kind: 'morning'; n: number }

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

function parts(dayKey: string): { year: number; month: number; day: number } | null {
  const m = DAY_KEY.exec(dayKey)
  if (!m) return null
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
}

/** The day key `days` after `dayKey` (calendar days; no time zone involved). */
export function addDays(dayKey: string, days: number): string {
  const p = parts(dayKey)
  if (!p) return dayKey
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days))
  return d.toISOString().slice(0, 10)
}

export const occasionId = (o: Occasion): string => (o.kind === 'morning' ? `morning-${o.n}` : `${o.kind}-${o.slug}`)

export function parseOccasionId(id: string | null | undefined): Occasion | null {
  if (!id) return null
  const morning = /^morning-(\d{1,2})$/.exec(id)
  if (morning) {
    const n = Number(morning[1])
    return n >= 1 && n <= MORNING_LINE_COUNT ? { kind: 'morning', n } : null
  }
  if (id.startsWith('festival-')) {
    const slug = id.slice('festival-'.length)
    return (FESTIVAL_SLUGS as readonly string[]).includes(slug) ? { kind: 'festival', slug: slug as FestivalSlug } : null
  }
  if (id.startsWith('day-')) {
    const slug = id.slice('day-'.length)
    return (SPECIAL_DAY_SLUGS as readonly string[]).includes(slug) ? { kind: 'day', slug: slug as SpecialDaySlug } : null
  }
  return null
}

/** Today's "good morning" line: one per day of the month, so it changes every day. */
export function morningFor(dayKey: string): Occasion {
  const p = parts(dayKey)
  const n = p ? Math.min(Math.max(p.day, 1), MORNING_LINE_COUNT) : 1
  return { kind: 'morning', n }
}

/** The next "good morning" line after `n` (the owner's "दुसरी ओळ"), going round after the last one. */
export const nextMorning = (n: number): Occasion => ({ kind: 'morning', n: (n % MORNING_LINE_COUNT) + 1 })

/** Festivals and special days on this day (festivals first), for a shop in or outside Maharashtra. */
export function specialOccasionsOn(dayKey: string, maharashtra: boolean): Occasion[] {
  const p = parts(dayKey)
  if (!p) return []
  const festivals: Occasion[] = FESTIVALS.filter((f) => f.date === dayKey).map((f) => ({ kind: 'festival', slug: f.slug }))
  const days: Occasion[] = SPECIAL_DAYS.filter(
    (d) => d.month === p.month && d.day === p.day && (!d.region || d.region === (maharashtra ? 'MH' : 'OTHER')),
  ).map((d) => ({ kind: 'day', slug: d.slug }))
  return [...festivals, ...days]
}

/** What the greeting page offers today: today's festivals/special days, then today's good-morning line. */
export function todaysOccasions(dayKey: string, maharashtra: boolean): Occasion[] {
  return [...specialOccasionsOn(dayKey, maharashtra), morningFor(dayKey)]
}

/** Festivals and special days in the next few days (not today), soonest first. */
export function upcomingOccasions(
  dayKey: string,
  maharashtra: boolean,
  days: number = GREETING_LOOKAHEAD_DAYS,
  max: number = GREETING_UPCOMING_MAX,
): { date: string; occasion: Occasion }[] {
  const found: { date: string; occasion: Occasion }[] = []
  for (let i = 1; i <= days && found.length < max; i++) {
    const date = addDays(dayKey, i)
    for (const occasion of specialOccasionsOn(date, maharashtra)) {
      if (found.length < max) found.push({ date, occasion })
    }
  }
  return found
}

/** The words of a greeting (in the shop's language): a big title and one line. The shop's name is in the footer. */
export function greetingTexts(o: Occasion, t: Translate): { title: string; line: string } {
  switch (o.kind) {
    case 'morning':
      return { title: t('greet.morning.title'), line: t(`greet.morning.${o.n}` as MessageKey) }
    case 'festival':
      return { title: t(`greet.festival.${o.slug}` as MessageKey), line: t('greet.festival.line') }
    case 'day':
      return { title: t(`greet.day.${o.slug}.title` as MessageKey), line: t(`greet.day.${o.slug}.line` as MessageKey) }
  }
}

/** A short name for the chip that picks this greeting (in the owner's language). */
export function occasionLabel(o: Occasion, t: Translate): string {
  switch (o.kind) {
    case 'morning':
      return t('greet.morning.title')
    case 'festival':
      return t(`festival.${o.slug}` as MessageKey)
    case 'day':
      return t(`greet.day.${o.slug}.name` as MessageKey)
  }
}
