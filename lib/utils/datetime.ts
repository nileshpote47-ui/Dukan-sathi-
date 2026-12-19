import { siteConfig } from '@/lib/config/site'

/*
 * Dates are stored as UTC timestamps (timestamptz) but shown and entered in
 * Indian Standard Time. IST is UTC+05:30 all year (no daylight saving),
 * so the offset can be fixed.
 */
const IST_OFFSET = '+05:30'
const TZ = siteConfig.timeZone

const pad = (n: number) => String(n).padStart(2, '0')

function istParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') }
}

/** "2026-11-20T10:30" (a datetime-local value, in IST) → ISO string, or null if invalid. */
export function istInputToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const date = new Date(`${value}:00${IST_OFFSET}`)
  if (Number.isNaN(date.getTime())) return null
  // Reject rolled-over dates like 2026-02-31.
  if (isoToIstInput(date.toISOString()) !== value) return null
  return date.toISOString()
}

/** ISO string → "YYYY-MM-DDTHH:mm" in IST (for datetime-local inputs). */
export function isoToIstInput(iso: string): string {
  const p = istParts(new Date(iso))
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`
}

/** Calendar day key "YYYY-MM-DD" in IST. */
export function istDateKey(value: string | Date): string {
  const p = istParts(typeof value === 'string' ? new Date(value) : value)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`
}

/**
 * Default posting time when the owner picks a calendar day ("YYYY-MM-DD", IST): 10:00 on a later day; today, 10:00
 * or the next quarter hour at least 30 minutes from now, whichever is later. Null for a past or invalid day.
 */
export function defaultScheduleOn(dayKey: string, now: Date = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey) || !istInputToIso(`${dayKey}T10:00`)) return null
  const today = istDateKey(now)
  if (dayKey < today) return null
  if (dayKey > today) return `${dayKey}T10:00`
  const quarter = 15 * 60_000
  const soonest = Math.ceil((now.getTime() + 30 * 60_000) / quarter) * quarter
  const tenToday = new Date(istInputToIso(`${dayKey}T10:00`)!).getTime()
  return isoToIstInput(new Date(Math.max(soonest, tenToday)).toISOString())
}

/**
 * Clock options in the owner's words: Marathi and Hindi say the part of the day ("संध्याकाळ 7:00", "शाम 7:00")
 * instead of "PM", which many owners do not read; English keeps "7:00 pm".
 */
export function clockOptions(locale: string): Intl.DateTimeFormatOptions {
  return /^(mr|hi)\b/.test(locale) ? { hour: 'numeric', minute: '2-digit', dayPeriod: 'short' } : { timeStyle: 'short' }
}

export function formatDateTime(iso: string, locale = 'en-IN'): string {
  const clock = clockOptions(locale)
  const options: Intl.DateTimeFormatOptions =
    'timeStyle' in clock ? { dateStyle: 'medium', timeStyle: 'short' } : { day: 'numeric', month: 'short', year: 'numeric', ...clock }
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, ...options }).format(new Date(iso))
}

export function formatDate(iso: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, dateStyle: 'medium' }).format(new Date(iso))
}

/** "12 December 2026" / "12 डिसेंबर, 2026" (IST), e.g. today's date on the rate card. */
export function formatLongDate(iso: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
}

/** A calendar day key ("YYYY-MM-DD") as "25 Dec" / "25 डिसें" — the day itself, whatever the time zone. */
export function formatDayKey(dayKey: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${dayKey}T12:00:00Z`))
}

/** A calendar day key ("YYYY-MM-DD") with its year, as "25 Dec 2026" / "25 डिसें, 2026" (e.g. a customer's last visit). */
export function formatDayKeyWithYear(dayKey: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(`${dayKey}T12:00:00Z`))
}

export function formatTime(iso: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, ...clockOptions(locale) }).format(new Date(iso))
}

/**
 * Marathi with Western digits ("19 डिसेंबर, 2026", "₹1,049", "सकाळी 9:00"): plain "mr-IN" writes Devanagari digits,
 * while every Marathi word in the app uses Western digits (owner's choice 2026-12-19), so one screen never mixes both.
 */
export const MARATHI_LOCALE = 'mr-IN-u-nu-latn'

/** Intl locale for an app language code. */
export const intlLocale = (language: string | null | undefined) =>
  language === 'mr' ? MARATHI_LOCALE : language === 'hi' ? 'hi-IN' : 'en-IN'

// ---------------------------------------------------------------------------
// Month calendar
// ---------------------------------------------------------------------------

export interface YearMonth {
  year: number
  month: number // 1–12
}

/** "2026-11" → { year, month }, falling back to the current month in IST. */
export function parseYearMonth(value: string | undefined, now: Date = new Date()): YearMonth {
  const match = value?.match(/^(\d{4})-(\d{2})$/)
  if (match) {
    const year = Number(match[1])
    const month = Number(match[2])
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) return { year, month }
  }
  const p = istParts(now)
  return { year: p.year, month: p.month }
}

export const yearMonthKey = ({ year, month }: YearMonth) => `${year}-${pad(month)}`

export function addMonths({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

/** UTC instants for the start of this month and the next one, measured in IST. */
export function monthRangeIso(ym: YearMonth): { start: string; end: string } {
  const next = addMonths(ym, 1)
  return {
    start: new Date(`${yearMonthKey(ym)}-01T00:00:00${IST_OFFSET}`).toISOString(),
    end: new Date(`${yearMonthKey(next)}-01T00:00:00${IST_OFFSET}`).toISOString(),
  }
}

export interface CalendarDay {
  key: string // YYYY-MM-DD
  day: number
  inMonth: boolean
}

/** Weeks (Monday first) covering the month, padded with days from neighbouring months. */
export function monthGrid(ym: YearMonth): CalendarDay[][] {
  const first = new Date(Date.UTC(ym.year, ym.month - 1, 1))
  const daysInMonth = new Date(Date.UTC(ym.year, ym.month, 0)).getUTCDate()
  const lead = (first.getUTCDay() + 6) % 7 // Monday = 0
  const totalCells = Math.ceil((lead + daysInMonth) / 7) * 7
  const days: CalendarDay[] = []
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(Date.UTC(ym.year, ym.month - 1, 1 - lead + i))
    days.push({
      key: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === ym.month - 1,
    })
  }
  const weeks: CalendarDay[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  return weeks
}

/** A shop time saved as "HH:MM" (opening hours), in the owner's words: "सकाळी 9:00", "9:00 am". */
export function formatClock(hhmm: string, locale = 'en-IN'): string {
  const [h, m] = hhmm.split(':').map(Number)
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...clockOptions(locale) }).format(new Date(Date.UTC(2000, 0, 1, h, m)))
}
