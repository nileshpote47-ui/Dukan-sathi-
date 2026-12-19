import { describe, expect, it } from 'vitest'
import { formatPrice } from '@/lib/billing/format'
import { formatSlotTime } from '@/lib/calendar/slots'
import { formatBirthday } from '@/lib/customers/birthdays'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import {
  MARATHI_LOCALE,
  formatClock,
  formatDate,
  formatDateTime,
  formatDayKey,
  formatDayKeyWithYear,
  formatLongDate,
  formatTime,
  intlLocale,
} from '@/lib/utils/datetime'

/*
 * Owner's choice 2026-12-19: Marathi screens use Western digits everywhere. Plain "mr-IN" makes Intl write Devanagari
 * digits ("१९ डिसेंबर", "₹१,०४९") next to app words with Western digits ("30 पैकी 30"), so every Intl date, time,
 * number and price for Marathi goes through intlLocale('mr') = "mr-IN-u-nu-latn".
 */
const DEVANAGARI_DIGIT = /[\u0966-\u096F]/
const ISO = '2026-12-19T09:05:00+05:30'

describe('Marathi dates, times and prices use Western digits', () => {
  const locale = intlLocale('mr')

  it('uses the Marathi locale with Latin numbers', () => {
    expect(locale).toBe(MARATHI_LOCALE)
    expect(new Intl.DateTimeFormat(locale).resolvedOptions().numberingSystem).toBe('latn')
    expect(new Intl.DateTimeFormat(locale).resolvedOptions().locale.startsWith('mr')).toBe(true)
  })

  it('writes dates and times in Marathi words with Western digits', () => {
    const shown = {
      date: formatDate(ISO, locale),
      long: formatLongDate(ISO, locale),
      dateTime: formatDateTime(ISO, locale),
      time: formatTime(ISO, locale),
      day: formatDayKey('2026-12-25', locale),
      dayWithYear: formatDayKeyWithYear('2026-12-25', locale),
      clock: formatClock('21:30', locale),
      slot: formatSlotTime('19:00', locale),
      birthday: formatBirthday({ month: 12, day: 19 }, locale),
    }
    for (const [name, text] of Object.entries(shown)) {
      expect(text, name).not.toMatch(DEVANAGARI_DIGIT)
      expect(text, name).toMatch(/[0-9]/)
    }
    expect(shown.long).toBe('19 डिसेंबर, 2026')
    expect(shown.day).toContain('25')
    expect(shown.clock).toContain('9:30')
    expect(shown.clock).not.toMatch(/PM/i)
  })

  it('writes prices and counts with Western digits', () => {
    expect(formatPrice(104900, 'INR', locale)).toBe('₹1,049')
    expect(formatPrice(19900, 'INR', locale)).toBe('₹199')
    expect(new Intl.NumberFormat(locale).format(12345)).toBe('12,345')
  })

  it('keeps Hindi and English as they were (already Western digits)', () => {
    expect(intlLocale('hi')).toBe('hi-IN')
    expect(intlLocale('en')).toBe('en-IN')
    expect(intlLocale(null)).toBe('en-IN')
    expect(formatLongDate(ISO, intlLocale('hi'))).not.toMatch(DEVANAGARI_DIGIT)
  })
})

describe('Marathi and Hindi words use Western digits', () => {
  for (const [lang, dict] of [['mr', mr], ['hi', hi]] as const) {
    it(`no ${lang} word has a Devanagari digit`, () => {
      for (const [key, text] of Object.entries(dict)) expect(text, `${lang} ${key}`).not.toMatch(DEVANAGARI_DIGIT)
    })
  }
})
