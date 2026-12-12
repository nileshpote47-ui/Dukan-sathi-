import { describe, expect, it } from 'vitest'
import { BIRTHDAY_UPCOMING_DAYS, BIRTHDAYS_PATH } from '@/lib/config/customers'
import { liteTabFor } from '@/lib/config/navigation'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { QR_PRINT_SIZE, READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import {
  birthdayOf,
  birthdaysToday,
  birthdayWish,
  formatBirthday,
  isBirthdayOn,
  isValidBirthday,
  maxDayOf,
  monthNames,
  nextBirthday,
  upcomingBirthdays,
  type BirthdayCustomer,
} from '@/lib/customers/birthdays'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import type { MeasureText, PosterOp } from '@/lib/media/poster-layout'
import { parseReturnTo, returnHref, stepHref } from '@/lib/profile/journey'
import { readyFileName } from '@/lib/ready/facts'
import { buildJoinCard, displayNumber, joinLink, joinNumber } from '@/lib/ready/join'
import { layoutGreeting, layoutQrCard } from '@/lib/ready/layouts'
import { qrMatrix } from '@/lib/setup/qr'
import { decodeMessage } from '@/lib/validation/fields'
import { contactInputSchema, contactUpdateSchema, parseBirthday } from '@/lib/validation/publishing'

const measure: MeasureText = (text, size) => [...text].length * size * 0.5
const colors = { primary: '#1f4fd1', accent: '#f59e0b' }
const texts = (ops: PosterOp[]) => ops.flatMap((op) => (op.kind === 'text' ? op.lines : []))
const insideFrame = (ops: PosterOp[], width: number, height: number) => {
  for (const op of ops) {
    if (op.kind === 'rect') {
      expect(op.x).toBeGreaterThanOrEqual(0)
      expect(op.x + op.w).toBeLessThanOrEqual(width + 0.01)
      expect(op.y + op.h).toBeLessThanOrEqual(height + 0.01)
    }
  }
}

const shop = { business_name: '  श्री  गणेश किराणा ', whatsapp_number: null, phone: '98220 12345', village: 'Shirur', taluka: null, district: 'Pune' }

describe('join-for-offers QR', () => {
  it('uses the shop WhatsApp number, else its phone, else nothing', () => {
    expect(joinNumber({ whatsapp_number: '+91 90000 11111', phone: '98220 12345' })).toBe('+919000011111')
    expect(joinNumber({ whatsapp_number: '  ', phone: '098220 12345' })).toBe('+919822012345')
    expect(joinNumber({ whatsapp_number: 'not a number', phone: '98220 12345' })).toBe('+919822012345')
    expect(joinNumber({ whatsapp_number: null, phone: null })).toBeNull()
    expect(joinNumber({ whatsapp_number: '123', phone: '' })).toBeNull()
  })

  it('writes Indian mobiles as "98220 12345" on the picture', () => {
    expect(displayNumber('+919822012345')).toBe('98220 12345')
    expect(displayNumber('+447700900123')).toBe('+447700900123')
  })

  it('opens WhatsApp to the shop with the customer asking for offers, in the shop post language', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const card = buildJoinCard(shop, t, language)
      expect(card).not.toBeNull()
      expect(card!.shopName).toBe('श्री गणेश किराणा')
      expect(card!.message).toBe(t('ready.join.message', { shop: 'श्री गणेश किराणा' }))
      expect(card!.message).toContain('WhatsApp')
      expect(card!.link).toBe(joinLink('+919822012345', card!.message))
      expect(card!.link).toBe(`https://wa.me/919822012345?text=${encodeURIComponent(card!.message)}`)
      expect(card!.numberLine).toBe(`WhatsApp: 98220 12345`)
      expect(card!.footerLine).toBe('Shirur')
    }
  })

  it('has no QR without a number', () => {
    expect(buildJoinCard({ ...shop, phone: null }, getTranslator('mr'), 'mr')).toBeNull()
  })

  it('draws the shop name, title, QR, number and help line inside the picture', () => {
    const card = buildJoinCard(shop, getTranslator('mr'), 'mr')!
    for (const [width, height] of [
      [1080, 1350],
      [1080, 1080],
      [1080, 1920],
      [QR_PRINT_SIZE.width, QR_PRINT_SIZE.height],
    ]) {
      const result = layoutQrCard({
        width,
        height,
        shopName: card.shopName,
        title: card.title,
        codeLine: card.numberLine,
        helpLine: card.helpLine,
        footerLine: card.footerLine,
        qr: qrMatrix(card.link),
        colors,
        hasLogo: false,
        measure,
      })
      const words = texts(result.ops).join(' ')
      for (const line of [card.shopName, card.title, card.numberLine, card.helpLine]) expect(words).toContain(line)
      expect(result.ops.filter((op) => op.kind === 'rect').length).toBeGreaterThan(20)
      insideFrame(result.ops, width, height)
    }
  })

  it('is a ready picture tool with its own page, file name and a way back from the profile', () => {
    expect(READY_TOOLS).toContain('join')
    expect(readyToolPath('join')).toBe('/dashboard/ready/join')
    expect(liteTabFor('/dashboard/ready/join/print')).toBe('/dashboard')
    expect(readyFileName('Shree Ganesh', 'join-qr', 'png')).toBe('Shree-Ganesh-join-qr.png')
    expect(parseReturnTo('join')).toBe('join')
    expect(returnHref('join')).toBe('/dashboard/ready/join')
    expect(stepHref('contact', 'join')).toBe('/profile/contact?back=join')
  })
})

describe('birthday dates', () => {
  it('knows the days of each month, with 29 February as a real birthday', () => {
    expect(maxDayOf(2)).toBe(29)
    expect(maxDayOf(4)).toBe(30)
    expect(maxDayOf(12)).toBe(31)
    expect(isValidBirthday(2, 29)).toBe(true)
    expect(isValidBirthday(2, 30)).toBe(false)
    expect(isValidBirthday(4, 31)).toBe(false)
    expect(isValidBirthday(13, 1)).toBe(false)
    expect(isValidBirthday(1, 0)).toBe(false)
    expect(isValidBirthday(1.5, 2)).toBe(false)
  })

  it('reads the saved columns, and nothing when one is missing or wrong', () => {
    expect(birthdayOf({ birthday_month: 8, birthday_day: 15 })).toEqual({ month: 8, day: 15 })
    expect(birthdayOf({ birthday_month: null, birthday_day: null })).toBeNull()
    expect(birthdayOf({ birthday_month: 8, birthday_day: null })).toBeNull()
    expect(birthdayOf({ birthday_month: 2, birthday_day: 31 })).toBeNull()
  })

  it('remembers 29 February on 28 February when the year has no 29 February', () => {
    const leapDay = { month: 2, day: 29 }
    expect(isBirthdayOn('2027-02-28', leapDay)).toBe(true)
    expect(isBirthdayOn('2028-02-28', leapDay)).toBe(false)
    expect(isBirthdayOn('2028-02-29', leapDay)).toBe(true)
    expect(isBirthdayOn('2027-03-01', leapDay)).toBe(false)
    expect(isBirthdayOn('not a day', leapDay)).toBe(false)
  })

  it('counts the days to the next birthday, across the new year', () => {
    expect(nextBirthday('2026-12-12', { month: 12, day: 12 })).toEqual({ date: '2026-12-12', inDays: 0 })
    expect(nextBirthday('2026-12-12', { month: 12, day: 13 })).toEqual({ date: '2026-12-13', inDays: 1 })
    expect(nextBirthday('2026-12-30', { month: 1, day: 2 })).toEqual({ date: '2027-01-02', inDays: 3 })
    expect(nextBirthday('2026-12-12', { month: 12, day: 11 })).toEqual({ date: '2027-12-11', inDays: 364 })
    expect(nextBirthday('2027-02-27', { month: 2, day: 29 })).toEqual({ date: '2027-02-28', inDays: 1 })
  })

  it('lists today and the next days (soonest first, today not repeated)', () => {
    const c = (id: string, name: string, month: number, day: number): BirthdayCustomer => ({ id, name, phone: `+9198220${id}`, birthday: { month, day } })
    const customers = [c('10001', 'Sunita', 12, 19), c('10002', 'Asha', 12, 12), c('10003', 'Ravi', 12, 13), c('10004', 'Anil', 12, 13), c('10005', 'Meena', 12, 20)]
    expect(birthdaysToday(customers, '2026-12-12').map((x) => x.name)).toEqual(['Asha'])
    expect(BIRTHDAY_UPCOMING_DAYS).toBe(7)
    const upcoming = upcomingBirthdays(customers, '2026-12-12')
    expect(upcoming.map((x) => [x.customer.name, x.inDays])).toEqual([
      ['Anil', 1],
      ['Ravi', 1],
      ['Sunita', 7],
    ])
    expect(upcomingBirthdays(customers, '2026-12-12', 8).map((x) => x.customer.name)).toContain('Meena')
  })

  it('shows the day and month only, in the owner language', () => {
    expect(formatBirthday({ month: 8, day: 15 }, 'en-IN')).toBe('15 August')
    expect(formatBirthday({ month: 8, day: 15 }, 'en-IN')).not.toMatch(/\d{4}/)
    expect(monthNames('en-IN')).toHaveLength(12)
    expect(monthNames('en-IN')[0]).toBe('January')
    expect(monthNames('mr-IN')[0]).not.toBe('January')
  })
})

describe('saving a birthday', () => {
  const base = { name: 'Ramesh', phone: '9822012345', optInSource: 'in_person', consent: true } as const
  const issue = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
    result.error?.issues.map((i) => [i.path.join('.'), decodeMessage(i.message).key])

  it('is optional, and needs both the day and the month', () => {
    expect(contactInputSchema.safeParse(base).success).toBe(true)
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: '', birthdayDay: '' }).success).toBe(true)
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: '8', birthdayDay: '15' }).success).toBe(true)
    expect(issue(contactInputSchema.safeParse({ ...base, birthdayMonth: '8', birthdayDay: '' }))).toEqual([['birthdayDay', 'customers.bday.both']])
    expect(issue(contactInputSchema.safeParse({ ...base, birthdayMonth: '', birthdayDay: '15' }))).toEqual([['birthdayMonth', 'customers.bday.both']])
  })

  it('refuses dates that do not exist, and anything that is not a number', () => {
    expect(issue(contactInputSchema.safeParse({ ...base, birthdayMonth: '2', birthdayDay: '30' }))).toEqual([['birthdayDay', 'customers.bday.invalid']])
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: '2', birthdayDay: '29' }).success).toBe(true)
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: '13', birthdayDay: '1' }).success).toBe(false)
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: 'Aug', birthdayDay: '1' }).success).toBe(false)
    expect(contactInputSchema.safeParse({ ...base, birthdayMonth: '1', birthdayDay: '100' }).success).toBe(false)
  })

  it('changes only the name and birthday of one customer, never the number', () => {
    const id = '4c000000-0000-4000-8000-000000000001'
    const parsed = contactUpdateSchema.parse({ id, name: '  Ramesh Patil ', birthdayMonth: '8', birthdayDay: '15', phone: '+919999999999' })
    expect(parsed).toEqual({ id, name: 'Ramesh Patil', birthdayMonth: '8', birthdayDay: '15' })
    expect(parseBirthday(parsed)).toEqual({ month: 8, day: 15 })
    expect(parseBirthday(contactUpdateSchema.parse({ id, name: 'R', birthdayMonth: '', birthdayDay: '' }))).toBeNull()
    expect(contactUpdateSchema.safeParse({ id: 'not-a-uuid', name: 'R' }).success).toBe(false)
    expect(contactUpdateSchema.safeParse({ id, name: ' ' }).success).toBe(false)
  })

  it('is limited per owner', () => {
    expect(RATE_LIMITS.customer_edit.limit).toBeGreaterThan(0)
    expect(BIRTHDAYS_PATH).toBe('/dashboard/customers/birthdays')
    expect(liteTabFor(BIRTHDAYS_PATH)).toBe('/dashboard/my-dukaan')
  })
})

describe('birthday wish', () => {
  it('greets by name and signs with the shop, with no stop line, offer or price', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const wish = birthdayWish(t, '  Ramesh   Patil ', ' Shree  Ganesh ')
      expect(wish).toContain('Ramesh Patil')
      expect(wish).toContain('Shree Ganesh')
      expect(wish).not.toContain('STOP')
      expect(wish).not.toMatch(/₹|%/)
    }
  })

  it('does not greet a phone number as a name', () => {
    const t = getTranslator('mr')
    expect(birthdayWish(t, '+919822012345', 'Shree Ganesh')).toBe(t('customers.bday.messageNoName', { shop: 'Shree Ganesh' }))
    expect(birthdayWish(t, null, 'Shree Ganesh')).toBe(t('customers.bday.messageNoName', { shop: 'Shree Ganesh' }))
  })

  it('draws one picture for everyone, without any customer name', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const result = layoutGreeting({
        width: 1080,
        height: 1350,
        title: t('customers.bday.picture.title'),
        line: t('customers.bday.picture.line'),
        morning: false,
        shopName: 'Shree Ganesh',
        footerLine: 'Shirur',
        colors,
        hasLogo: false,
        measure,
      })
      const words = texts(result.ops).join(' ')
      expect(words).toContain('Shree Ganesh')
      expect(words).not.toContain('{')
      insideFrame(result.ops, 1080, 1350)
    }
  })
})

describe('stage 4 words', () => {
  const keys = Object.keys(en).filter((k) => /^(ready\.join\.|customers\.(bday|edit|grow)\.)/.test(k))

  it('are written in Marathi and Hindi too, with the same placeholders', () => {
    expect(keys.length).toBeGreaterThan(50)
    const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    for (const messages of [mr, hi] as Record<string, string>[]) {
      for (const key of keys) {
        expect(messages[key], key).toBeTruthy()
        expect(holes(messages[key]), key).toEqual(holes((en as Record<string, string>)[key]))
      }
    }
  })

  it('never ask for a birth year', () => {
    for (const messages of [en, mr, hi] as Record<string, string>[]) {
      for (const key of keys) expect(messages[key], key).not.toMatch(/\b(19|20)\d{2}\b/)
    }
  })
})

describe('stage 4 steps', () => {
  it('quote the customer form with its own words, so they never drift apart', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const steps = t('ready.join.next2', { question: t('publishing.contacts.source'), answer: t('publishing.contacts.source.whatsapp_message') })
      expect(steps).toContain(t('publishing.contacts.source'))
      expect(steps).toContain(t('publishing.contacts.source.whatsapp_message'))
      expect(t('ready.join.next3', { stop: t('publishing.contacts.optOut') })).toContain(t('publishing.contacts.optOut'))
      expect(t('customers.bday.emptyHelp', { edit: t('customers.edit.open') })).toContain(t('customers.edit.open'))
    }
  })
})
