import { PUBLISHING_LIMITS } from '@/lib/config/publishing'
import { clockOptions, istDateKey, istInputToIso } from '@/lib/utils/datetime'

/*
 * Weekly posting slots (dashboard redesign, owner's request 2026-12-06): times the owner chose, such as
 * "every Monday 7 PM" (India time). Pure helpers shared by the calendar week view and the publish sheet's
 * "Next free slot". A slot never posts anything by itself.
 */

export interface PostingSlot {
  id: string
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: number
  /** India time "HH:MM". */
  time: string
}

export interface SlotOccurrence {
  slotId: string
  dayKey: string
  /** India time "YYYY-MM-DDTHH:mm" (the publish form's schedule value). */
  input: string
  iso: string
}

/** At most this many slots per shop (also enforced by the database). */
export const MAX_POSTING_SLOTS = 21
/** A slot counts as taken when a post is already planned this close to it. */
export const SLOT_WINDOW_MINUTES = 60
/** Offered when the owner has no slots yet: evenings, when most customers scroll (they can change them). */
export const SUGGESTED_SLOTS: readonly { weekday: number; time: string }[] = [
  { weekday: 1, time: '19:00' },
  { weekday: 3, time: '19:00' },
  { weekday: 5, time: '19:00' },
  { weekday: 7, time: '11:00' },
]

const DAY = 86_400_000

/** "YYYY-MM-DD" → ISO weekday (1 = Monday). */
export const isoWeekday = (dayKey: string) => ((new Date(`${dayKey}T00:00:00Z`).getUTCDay() + 6) % 7) + 1

export const addDays = (dayKey: string, n: number) => new Date(Date.parse(`${dayKey}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

/** Postgres "19:00:00" → "19:00". */
export const slotTime = (value: string) => value.slice(0, 5)

export const sortSlots = <T extends { weekday: number; time: string }>(slots: T[]) =>
  [...slots].sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time))

/** Every slot time from startDayKey for `days` days, in time order. */
export function slotOccurrences(slots: PostingSlot[], startDayKey: string, days: number): SlotOccurrence[] {
  const out: SlotOccurrence[] = []
  for (let i = 0; i < days; i++) {
    const dayKey = addDays(startDayKey, i)
    const weekday = isoWeekday(dayKey)
    for (const slot of slots) {
      if (slot.weekday !== weekday) continue
      const input = `${dayKey}T${slot.time}`
      const iso = istInputToIso(input)
      if (iso) out.push({ slotId: slot.id, dayKey, input, iso })
    }
  }
  return out.sort((a, b) => a.iso.localeCompare(b.iso))
}

/** True when a planned post (ISO time) is within SLOT_WINDOW_MINUTES of this slot time. */
export const isTaken = (iso: string, busy: readonly string[]) => {
  const at = Date.parse(iso)
  return busy.some((b) => Math.abs(Date.parse(b) - at) < SLOT_WINDOW_MINUTES * 60_000)
}

/**
 * The next slot with no post planned near it, far enough ahead to be scheduled (the scheduler's lead time)
 * and within the publishing window. Null when the owner has no slots or all are taken.
 */
export function nextFreeSlot(slots: PostingSlot[], busy: readonly string[], now: Date = new Date()): SlotOccurrence | null {
  if (!slots.length) return null
  const earliest = now.getTime() + (PUBLISHING_LIMITS.minLeadMinutes + 5) * 60_000
  const latest = now.getTime() + PUBLISHING_LIMITS.maxDaysAhead * DAY
  return (
    slotOccurrences(slots, istDateKey(now), PUBLISHING_LIMITS.maxDaysAhead + 1).find((o) => {
      const at = Date.parse(o.iso)
      return at >= earliest && at <= latest && !isTaken(o.iso, busy)
    }) ?? null
  )
}

/** "19:00" → "7:00 pm" / "संध्याकाळ ७:००" / "शाम 7:00" in the owner's language. */
export const formatSlotTime = (time: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...clockOptions(locale) }).format(new Date(`1970-01-01T${time}:00Z`))

/** Monday "YYYY-MM-DD" of the week containing dayKey. */
export const mondayOf = (dayKey: string) => addDays(dayKey, 1 - isoWeekday(dayKey))
