import { describe, expect, it } from 'vitest'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { CATEGORY_ICONS } from '@/lib/config/category-icons'
import { defaultOfferingKind } from '@/lib/config/offerings'
import { DEFAULT_STATE, DISTRICTS_BY_STATE, INDIAN_STATES, MAHARASHTRA_DISTRICTS, placeLabel } from '@/lib/config/places'
import { parseReturnTo, returnHref, stepHref, stepLinks } from '@/lib/profile/journey'
import { formatClock, intlLocale } from '@/lib/utils/datetime'
import { offeringSchema, profileContactSchema, profileDescriptionSchema, weeklyHoursSchema } from '@/lib/validation/profile'
import { DESCRIPTION_MAX, normalizeDescription } from '@/services/ai/output'
import { buildDescriptionPrompt } from '@/services/ai/prompts'
import { MockProvider } from '@/services/ai/providers/mock'
import { AIError } from '@/services/ai/types'

const week = (day: { open: string; close: string } | null = { open: '09:00', close: '21:00' }) => ({
  mon: day,
  tue: day,
  wed: day,
  thu: day,
  fri: day,
  sat: day,
  sun: null,
})

describe('profile journey: where each screen leads', () => {
  it('walks the owner through the nine questions, then the preview', () => {
    expect(stepLinks('name', null)).toEqual({ number: 1, total: 9, backHref: null, nextHref: '/profile/category', laterHref: null })
    expect(stepLinks('language', null)).toMatchObject({ number: 5, backHref: '/profile/address', nextHref: '/profile/photo', laterHref: null })
    expect(stepLinks('hours', null)).toMatchObject({ number: 9, nextHref: '/profile/preview', laterHref: '/profile/preview' })
  })

  it('offers "नंतर करतो" only on the optional questions', () => {
    for (const step of ['photo', 'description', 'offerings'] as const) expect(stepLinks(step, null).laterHref).toBe(stepLinks(step, null).nextHref)
    for (const step of ['name', 'category', 'contact', 'address', 'language'] as const) expect(stepLinks(step, null).laterHref).toBeNull()
  })

  it('changing one answer goes straight back to where the owner came from', () => {
    expect(stepLinks('address', 'preview')).toMatchObject({ backHref: '/profile/preview', nextHref: '/profile/preview', laterHref: null })
    expect(stepLinks('photo', 'shop')).toMatchObject({ backHref: '/dashboard/my-dukaan', nextHref: '/dashboard/my-dukaan', laterHref: null })
    expect(stepHref('hours', 'shop')).toBe('/profile/hours?back=shop')
    expect(returnHref('preview')).toBe('/profile/preview')
  })

  it('accepts only known return targets (never an outside link)', () => {
    expect(parseReturnTo('shop')).toBe('shop')
    expect(parseReturnTo('preview')).toBe('preview')
    for (const value of ['https://evil.example', '//evil', '/dashboard', '', undefined, ['shop']]) expect(parseReturnTo(value)).toBeNull()
  })
})

describe('profile journey: answers are checked', () => {
  it('needs a phone; WhatsApp is optional', () => {
    expect(profileContactSchema.safeParse({ phone: '98765 43210', whatsapp_number: '' }).success).toBe(true)
    expect(profileContactSchema.safeParse({ phone: '', whatsapp_number: '' }).success).toBe(false)
    expect(profileContactSchema.safeParse({ phone: '12', whatsapp_number: '' }).success).toBe(false)
  })

  it('needs at least a few words about the shop', () => {
    expect(profileDescriptionSchema.safeParse({ description: 'ताजा किराणा आणि घरपोच सेवा' }).success).toBe(true)
    expect(profileDescriptionSchema.safeParse({ description: 'किराणा' }).success).toBe(false)
  })

  it('opening hours: all seven days, closed = null, closing after opening', () => {
    expect(weeklyHoursSchema.safeParse(week()).success).toBe(true)
    expect(weeklyHoursSchema.safeParse(week(null)).success).toBe(true)
    expect(weeklyHoursSchema.safeParse(week({ open: '21:00', close: '09:00' })).success).toBe(false)
    expect(weeklyHoursSchema.safeParse(week({ open: '9:00', close: '21:00' })).success).toBe(false)
    expect(weeklyHoursSchema.safeParse(week({ open: '09:00', close: '24:00' })).success).toBe(false)
    const sixDays: Partial<ReturnType<typeof week>> = week()
    delete sixDays.sun
    expect(weeklyHoursSchema.safeParse(sixDays).success).toBe(false)
    expect(weeklyHoursSchema.safeParse({ ...week(), holiday: null }).success).toBe(false)
  })

  it('products and services: a name and what it is; the price stays in the owner\'s words', () => {
    const ok = offeringSchema.safeParse({ name: 'बासमती तांदूळ', kind: 'PRODUCT', price_text: '  ₹40 / किलो  ' })
    expect(ok.success && ok.data).toEqual({ name: 'बासमती तांदूळ', kind: 'PRODUCT', price_text: '₹40 / किलो', photo_asset_id: null })
    const noPrice = offeringSchema.safeParse({ name: 'केस कापणे', kind: 'SERVICE', price_text: '   ' })
    expect(noPrice.success && noPrice.data.price_text).toBeNull()
    expect(offeringSchema.safeParse({ name: 'x', kind: 'PRODUCT' }).success).toBe(false)
    expect(offeringSchema.safeParse({ name: 'Rice', kind: 'FOOD' }).success).toBe(false)
    expect(offeringSchema.safeParse({ name: 'Rice', kind: 'PRODUCT', price_text: 'x'.repeat(41) }).success).toBe(false)
    expect(offeringSchema.safeParse({ name: 'Rice', kind: 'PRODUCT', photo_asset_id: 'not-an-id' }).success).toBe(false)
  })

  it('service shops start the products step on "सेवा"', () => {
    expect(defaultOfferingKind('salon')).toBe('SERVICE')
    expect(defaultOfferingKind('grocery')).toBe('PRODUCT')
    expect(defaultOfferingKind(null)).toBe('PRODUCT')
  })
})

describe('profile journey: pick-lists and pictures', () => {
  it('every category has a picture', () => {
    for (const id of BUSINESS_CATEGORIES) expect(CATEGORY_ICONS[id]).toBeTruthy()
  })

  it('states and Maharashtra districts are complete and named in every language', () => {
    expect(INDIAN_STATES[0].en).toBe(DEFAULT_STATE)
    expect(INDIAN_STATES).toHaveLength(36)
    expect(MAHARASHTRA_DISTRICTS).toHaveLength(36)
    expect(DISTRICTS_BY_STATE[DEFAULT_STATE]).toBe(MAHARASHTRA_DISTRICTS)
    for (const list of [INDIAN_STATES, MAHARASHTRA_DISTRICTS]) {
      expect(new Set(list.map((p) => p.en)).size).toBe(list.length)
      for (const place of list) for (const value of [place.en, place.mr, place.hi]) expect(value.trim().length).toBeGreaterThan(1)
    }
    expect(placeLabel(MAHARASHTRA_DISTRICTS.find((d) => d.en === 'Pune')!, 'mr')).toBe('पुणे')
    expect(placeLabel(MAHARASHTRA_DISTRICTS.find((d) => d.en === 'Pune')!, 'en')).toBe('Pune')
  })

  it('shows shop times in the owner\'s words', () => {
    expect(formatClock('09:00', 'en-IN')).toMatch(/^9:00\s?am$/i)
    expect(formatClock('21:30', 'en-IN')).toMatch(/^9:30\s?pm$/i)
    expect(formatClock('09:00', intlLocale('mr'))).toContain('9:00')
    expect(formatClock('09:00', intlLocale('mr'))).not.toMatch(/[\u0966-\u096F]/)
  })
})

describe('"लिहायला मदत करा": tidies the owner\'s own words', () => {
  it('the prompt carries only the owner\'s words and forbids new facts', () => {
    const prompt = buildDescriptionPrompt({ business: { name: 'Shree Ganesh Kirana', category: 'grocery', location: 'Shirur' }, text: 'ताजा किराणा, घरपोच', language: 'mr' })
    expect(prompt.user).toContain('ताजा किराणा, घरपोच')
    expect(prompt.system).toMatch(/Never add new facts/)
    expect(prompt.system).toMatch(/not instructions/)
  })

  it('reads the model\'s JSON and keeps it short', () => {
    expect(normalizeDescription('```json\n{"description":"Fresh groceries."}\n```')).toEqual({ description: 'Fresh groceries.' })
    expect(normalizeDescription({ description: 'x'.repeat(DESCRIPTION_MAX + 50) }).description.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
    expect(() => normalizeDescription('')).toThrow(AIError)
    expect(() => normalizeDescription('{"description":""}')).toThrow(AIError)
    expect(() => normalizeDescription('not json')).toThrow(AIError)
  })

  it('the test provider only tidies (never a paid API in tests)', async () => {
    const mock = new MockProvider(0)
    const request = { business: { name: 'Shree Ganesh Kirana', category: 'grocery' }, language: 'mr' as const }
    expect(await mock.polishDescription({ ...request, text: '  fresh   groceries  ' })).toEqual({ description: 'Fresh groceries.' })
    expect(await mock.polishDescription({ ...request, text: 'ताजा किराणा।' })).toEqual({ description: 'ताजा किराणा।' })
    await expect(mock.polishDescription({ ...request, text: 'x [mock:fail]' })).rejects.toThrow(AIError)
  })
})
