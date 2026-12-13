import { describe, expect, it } from 'vitest'
import { FESTIVAL_OFFER_DAYS_BEFORE, FESTIVAL_OFFER_LINE_MAX, FESTIVAL_OFFER_PATH } from '@/lib/config/customers'
import { FESTIVALS } from '@/lib/config/festivals'
import {
  cleanOfferLine,
  daysBetween,
  festivalOfferMessage,
  festivalsForOffer,
  festivalWhen,
  isFestivalSlug,
  nextFestivalAfter,
} from '@/lib/customers/festival-offer'
import { offerText } from '@/lib/customers/offer'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { readyFileName } from '@/lib/ready/facts'

describe('festival window', () => {
  it('counts whole days between India-time day keys', () => {
    expect(daysBetween('2026-12-13', '2026-12-25')).toBe(12)
    expect(daysBetween('2026-12-25', '2026-12-25')).toBe(0)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2027-01-01', '2026-12-31')).toBe(-1)
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1)
    expect(Number.isNaN(daysBetween('13-12-2026', '2026-12-25'))).toBe(true)
  })

  it('opens 7 days before a festival and closes after the festival day', () => {
    expect(FESTIVAL_OFFER_DAYS_BEFORE).toBe(7)
    expect(festivalsForOffer('2026-12-17', 'grocery')).toEqual([])
    expect(festivalsForOffer('2026-12-18', 'grocery')).toEqual([{ slug: 'christmas', date: '2026-12-25', daysLeft: 7 }])
    expect(festivalsForOffer('2026-12-25', 'grocery')[0]).toEqual({ slug: 'christmas', date: '2026-12-25', daysLeft: 0 })
    // The day after Christmas only New Year is near.
    expect(festivalsForOffer('2026-12-26', 'grocery').map((f) => f.slug)).toEqual(['new_year'])
  })

  it('lists every near festival, soonest first', () => {
    // 2026-12-25 Christmas (0) and 2027-01-01 New Year (7).
    expect(festivalsForOffer('2026-12-25', 'grocery').map((f) => [f.slug, f.daysLeft])).toEqual([
      ['christmas', 0],
      ['new_year', 7],
    ])
  })

  it("respects the shop's group, like the ideas", () => {
    // Dhanteras is only for some groups; Diwali is for everyone.
    expect(festivalsForOffer('2027-10-25', 'general').map((f) => f.slug)).toEqual(['dhanteras', 'diwali'])
    expect(festivalsForOffer('2027-10-25', 'grocery').map((f) => f.slug)).toEqual(['diwali'])
  })

  it('names the next festival after the window, or none when the calendar ends', () => {
    expect(nextFestivalAfter('2026-12-13', 'grocery')).toEqual({ slug: 'christmas', date: '2026-12-25', daysLeft: 12 })
    expect(nextFestivalAfter('2026-12-20', 'grocery')?.slug).toBe('new_year')
    const last = FESTIVALS[FESTIVALS.length - 1]
    expect(nextFestivalAfter(last.date, 'general')).toBeNull()
  })

  it('accepts only known festival names from the link', () => {
    expect(isFestivalSlug('diwali')).toBe(true)
    expect(isFestivalSlug('not-a-festival')).toBe(false)
    expect(isFestivalSlug(undefined)).toBe(false)
    expect(FESTIVAL_OFFER_PATH).toBe('/dashboard/customers/festival')
  })

  it('says "today" or the days left in each language', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      expect(festivalWhen({ slug: 'diwali', date: '2027-10-29', daysLeft: 0 }, t)).toBe(t('festOffer.today'))
      expect(festivalWhen({ slug: 'diwali', date: '2027-10-29', daysLeft: 5 }, t)).toContain('5')
    }
  })
})

describe('festival offer message', () => {
  it("keeps the owner's words exactly, spaces tidied, within the limit", () => {
    expect(cleanOfferLine('  10% सूट\n  रविवारपर्यंत  ')).toBe('10% सूट रविवारपर्यंत')
    expect(cleanOfferLine('')).toBe('')
    expect(cleanOfferLine('x'.repeat(FESTIVAL_OFFER_LINE_MAX + 40))).toHaveLength(FESTIVAL_OFFER_LINE_MAX)
  })

  it('is the wish, the offer and the shop, with nothing added', () => {
    const body = festivalOfferMessage({ wish: 'दिवाळीच्या हार्दिक शुभेच्छा!', offer: ' सगळ्या मिठाईवर 10% सूट ', shop: 'श्री गणेश किराणा' })
    expect(body).toBe('दिवाळीच्या हार्दिक शुभेच्छा!\n\nसगळ्या मिठाईवर 10% सूट\n\n— श्री गणेश किराणा')
    // A wish ending in a full stop or danda gets one "!" (never doubled).
    expect(festivalOfferMessage({ wish: 'शुभ दीपावली।', offer: 'ऑफर', shop: 'दुकान' }).startsWith('शुभ दीपावली!\n')).toBe(true)
  })

  it('is empty without an offer, so nothing can be sent', () => {
    expect(festivalOfferMessage({ wish: 'Happy Diwali', offer: '   ', shop: 'Shop' })).toBe('')
    expect(offerText(festivalOfferMessage({ wish: 'Happy Diwali', offer: '', shop: 'Shop' }), 'Reply STOP.')).toBe('')
  })

  it('always gets the stop line when sent', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const text = offerText(festivalOfferMessage({ wish: t('greet.festival.diwali'), offer: '10% off', shop: 'Shop' }), t('customers.send.optOutLine'))
      expect(text.endsWith(t('customers.send.optOutLine'))).toBe(true)
      expect(text).toContain('STOP')
    }
  })

  it('names the picture file', () => {
    expect(readyFileName('Shree Ganesh Kirana', 'festival-offer', 'jpg')).toMatch(/festival-offer.*\.jpg$/)
  })
})

describe('stage 5 words', () => {
  const keys = [...Object.keys(en).filter((k) => k.startsWith('festOffer.')), 'legal.refund.s5']
  const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

  it('are written in Marathi and Hindi too, with the same placeholders', () => {
    expect(keys.length).toBe(25)
    for (const messages of [mr, hi] as Record<string, string>[]) {
      for (const key of keys) {
        expect(messages[key], key).toBeTruthy()
        expect(holes(messages[key]), key).toEqual(holes((en as Record<string, string>)[key]))
      }
    }
  })

  it('quote the status size chip with its own words', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const chip = t('ready.size.status').split(' (')[0]
      expect(t('festOffer.statusHint')).toContain(chip)
    }
  })

  it('never put a price in the refund line (prices are data)', () => {
    for (const messages of [en, mr, hi] as Record<string, string>[]) expect(messages['legal.refund.s5']).not.toMatch(/₹\s?\d/)
  })
})
