import { describe, expect, it } from 'vitest'
import { FESTIVALS } from '@/lib/config/festivals'
import { isMaharashtra, MORNING_LINE_COUNT, SPECIAL_DAYS, SPECIAL_DAY_SLUGS } from '@/lib/config/greetings'
import { RATE_CARD_MAX_ITEMS, READY_GROUPS, READY_TILES, READY_TOOLS, readyGroupOf, readyToolPath, VISITING_CARDS_PER_SHEET, VISITING_CARD_MM } from '@/lib/config/ready'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import type { MeasureText, PosterOp } from '@/lib/media/poster-layout'
import { parseReturnTo, returnHref, stepHref } from '@/lib/profile/journey'
import {
  buildVisitingCard,
  cardAddress,
  defaultRateSelection,
  defaultRateTitle,
  footerLine,
  rateRows,
  readyFileName,
  reviewMessage,
  visitingCardFacts,
  type RateItem,
} from '@/lib/ready/facts'
import {
  addDays,
  greetingTexts,
  morningFor,
  nextMorning,
  occasionId,
  occasionLabel,
  parseOccasionId,
  specialOccasionsOn,
  todaysOccasions,
  upcomingOccasions,
} from '@/lib/ready/greeting'
import { layoutGreeting, layoutRateCard, layoutVisitingCard, qrOps } from '@/lib/ready/layouts'
import { qrMatrix } from '@/lib/setup/qr'
import { offeringPricesSchema } from '@/lib/validation/profile'

const measure: MeasureText = (text, size) => [...text].length * size * 0.5
const colors = { primary: '#1f4fd1', accent: '#f59e0b' }
const texts = (ops: PosterOp[]) => ops.flatMap((op) => (op.kind === 'text' ? op.lines : []))
const inside = (ops: PosterOp[], W: number, H: number) =>
  ops.every((op) => {
    if (op.kind === 'rect') return op.x >= -1 && op.y >= -1 && op.x + op.w <= W + 1 && op.y + op.h <= H + 1
    if (op.kind === 'text') return op.y >= 0 && op.y <= H
    return true
  })

const shop = {
  business_name: 'Shree Ganesh Kirana',
  business_category: 'grocery',
  phone: '98220 12345',
  whatsapp_number: '+91 98220 12345',
  address_line: 'Main Road',
  village: 'Shirur',
  taluka: 'Shirur',
  district: 'Pune',
  state: 'Maharashtra',
  pincode: '412210',
  description: null,
  brand_tagline: null,
  opening_hours: null,
  opening_hours_weekly: null,
  google_business_url: null as string | null,
}

describe('ready tools config', () => {
  it('has nine tools (the UPI QR since stage 3, the join QR since stage 4, the WhatsApp list since stage 20, the QR stand since stage 24, the festival posters since stage 25), each with its own page under /dashboard/ready', () => {
    expect(READY_TOOLS.map(readyToolPath)).toEqual([
      '/dashboard/ready/rate-card',
      '/dashboard/ready/list',
      '/dashboard/ready/visiting-card',
      '/dashboard/ready/greeting',
      '/dashboard/ready/festivals',
      '/dashboard/ready/review',
      '/dashboard/ready/upi',
      '/dashboard/ready/join',
      '/dashboard/ready/stand',
    ])
  })

  it('shows four ready tiles; the other tools are tabs of their group (feature cleanup stage 3)', () => {
    expect(READY_TILES).toEqual(['rate-card', 'stand', 'festivals', 'visiting-card'])
    expect(READY_TILES.flatMap((tile) => READY_GROUPS[tile]).sort()).toEqual([...READY_TOOLS].sort())
    expect(readyGroupOf('list')).toEqual(['rate-card', 'list'])
    expect(readyGroupOf('upi')).toEqual(['stand', 'upi', 'review', 'join'])
    expect(readyGroupOf('greeting')).toEqual(['festivals', 'greeting'])
    expect(readyGroupOf('visiting-card')).toEqual(['visiting-card'])
  })

  it('fits 10 visiting cards on an A4 page with 10 mm margins', () => {
    expect(VISITING_CARDS_PER_SHEET).toBe(10)
    expect(2 * VISITING_CARD_MM.width).toBeLessThanOrEqual(210 - 20)
    expect((VISITING_CARDS_PER_SHEET / 2) * VISITING_CARD_MM.height).toBeLessThanOrEqual(297 - 20)
  })
})

describe('rate card facts', () => {
  const items: RateItem[] = [
    { id: 'a', name: 'Sugar', kind: 'PRODUCT', price: '₹44/kg' },
    { id: 'b', name: 'Tea', kind: 'PRODUCT', price: '' },
    { id: 'c', name: 'Rice', kind: 'PRODUCT', price: ' ₹60/kg ' },
  ]

  it('ticks only items with a price, in the owner order, at most the limit', () => {
    expect(defaultRateSelection(items)).toEqual(['a', 'c'])
    const many = Array.from({ length: 20 }, (_, i) => ({ id: `x${i}`, name: `Item ${i}`, kind: 'PRODUCT' as const, price: '₹1' }))
    expect(defaultRateSelection(many)).toHaveLength(RATE_CARD_MAX_ITEMS)
  })

  it('draws ticked items that have a price, trimmed', () => {
    expect(rateRows(items, ['c', 'b', 'a'])).toEqual([
      { name: 'Sugar', price: '₹44/kg' },
      { name: 'Rice', price: '₹60/kg' },
    ])
    expect(rateRows(items, [])).toEqual([])
  })

  it('picks "services and rates" when most items are services', () => {
    expect(defaultRateTitle(items)).toBe('today')
    expect(defaultRateTitle([{ id: 's', name: 'Haircut', kind: 'SERVICE', price: '₹80' }])).toBe('services')
    expect(defaultRateTitle([])).toBe('today')
  })

  it('accepts only uuid ids and the owner price words (40 characters at most)', () => {
    const id = '7b0c1f1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e'
    expect(offeringPricesSchema.safeParse([{ id, price_text: '₹40/kg' }]).success).toBe(true)
    expect(offeringPricesSchema.safeParse([{ id: 'not-a-uuid', price_text: '₹40' }]).success).toBe(false)
    expect(offeringPricesSchema.safeParse([{ id, price_text: 'x'.repeat(41) }]).success).toBe(false)
    expect(offeringPricesSchema.safeParse([{ id, price_text: '₹40', owner_id: id }]).success).toBe(false)
    expect(offeringPricesSchema.safeParse([]).success).toBe(false)
  })
})

describe('rate card layout', () => {
  it('shows the title, the date, every row and the shop name inside the picture', () => {
    const result = layoutRateCard({
      width: 1080,
      height: 1350,
      title: 'आजचे भाव',
      dateText: '12 डिसेंबर 2026',
      rows: [
        { name: 'साखर', price: '₹44 किलो' },
        { name: 'तांदूळ', price: '₹60 किलो' },
      ],
      shopName: 'श्री गणेश किराणा',
      footerLine: 'संपर्क: 98220 12345',
      colors,
      hasLogo: true,
      measure,
    })
    const words = texts(result.ops)
    for (const w of ['आजचे भाव', '12 डिसेंबर 2026', 'साखर', '₹44 किलो', 'तांदूळ', '₹60 किलो', 'श्री गणेश किराणा', 'संपर्क: 98220 12345']) expect(words).toContain(w)
    expect(result.ops.some((op) => op.kind === 'logo')).toBe(true)
    expect(inside(result.ops, 1080, 1350)).toBe(true)
  })

  it('fits 12 long rows on a status picture without leaving the frame', () => {
    const rows = Array.from({ length: RATE_CARD_MAX_ITEMS }, (_, i) => ({ name: `Very long product name number ${i} with extra words`, price: '₹1,234 per 50 kg bag' }))
    const result = layoutRateCard({ width: 1080, height: 1920, title: 'Price list', dateText: null, rows, shopName: 'Shop', footerLine: '', colors, hasLogo: false, measure })
    expect(inside(result.ops, 1080, 1920)).toBe(true)
    expect(result.ops.some((op) => op.kind === 'logo')).toBe(false)
  })
})

describe('visiting card', () => {
  it('leaves out a WhatsApp number that is the same as the phone, and uses the website for the QR first', () => {
    const facts = visitingCardFacts({ ...shop, google_business_url: 'https://maps.app.goo.gl/abc123' }, { websiteUrl: 'https://ganesh.dukaansathi.co.in' })
    expect(facts.whatsapp).toBeNull()
    expect(facts.qr).toEqual({ url: 'https://ganesh.dukaansathi.co.in', kind: 'website' })
    expect(facts.address).toContain('Main Road')
  })

  it('writes the address for customers in the picture language, without the state', () => {
    expect(cardAddress(shop, 'mr')).toBe('Main Road, Shirur, पुणे 412210')
    expect(cardAddress({ ...shop, district: 'Ahilyanagar', taluka: null }, 'hi')).toBe('Main Road, Shirur, अहिल्यानगर 412210')
    expect(cardAddress({ ...shop, district: 'Some Typed Place' }, 'mr')).toBe('Main Road, Shirur, Some Typed Place 412210')
    expect(cardAddress({ ...shop, address_line: null, village: null, taluka: null, district: null, pincode: null }, 'mr')).toBeNull()
    expect(footerLine({ ...shop, phone: null, village: null, taluka: null }, getTranslator('mr'), 'mr')).toBe('पुणे')
  })

  it('falls back to the Google Maps link, and never uses a link from another site', () => {
    expect(visitingCardFacts({ ...shop, google_business_url: 'https://maps.app.goo.gl/abc123' }, { websiteUrl: null }).qr?.kind).toBe('maps')
    expect(visitingCardFacts({ ...shop, google_business_url: 'https://evil.example/maps' }, { websiteUrl: null }).qr).toBeNull()
  })

  it('lists what is missing so the page can link to it', () => {
    const t = getTranslator('mr')
    const { card, missing } = buildVisitingCard({ ...shop, phone: null, whatsapp_number: '9822099999', address_line: null, village: null, taluka: null, district: null, state: null, pincode: null }, null, t, 'mr')
    expect(missing).toEqual(['contact', 'address', 'qr'])
    expect(card.lines.map((l) => l.label)).toEqual([t('ready.card.whatsapp')])
    expect(card.category).toBe(t('category.grocery'))
    expect(card.qrUrl).toBeNull()
  })

  it('draws the name, lines and a QR inside the card', () => {
    const qr = qrMatrix('https://ganesh.dukaansathi.co.in')
    const result = layoutVisitingCard({
      width: 1050,
      height: 680,
      name: 'Shree Ganesh Kirana and General Stores',
      category: 'Grocery',
      lines: [
        { label: 'Phone', value: '98220 12345' },
        { label: 'Address', value: 'Main Road, near the bus stand, Shirur, Pune, Maharashtra 412210', maxLines: 2 },
      ],
      qr,
      qrLabel: 'Scan for our website',
      colors,
      hasLogo: false,
      measure,
    })
    const words = texts(result.ops).join(' ')
    expect(words).toContain('98220 12345')
    expect(words).toContain('Scan for our website')
    expect(inside(result.ops, 1050, 680)).toBe(true)
  })

  it('draws the QR as dark squares only, with a quiet zone', () => {
    const qr = qrMatrix('https://example.com')
    const ops = qrOps(qr, 10, 10, 200)
    expect(ops.length).toBeGreaterThan(1)
    expect(ops.every((op) => op.kind === 'rect')).toBe(true)
  })
})

describe('greetings', () => {
  it('has a good-morning line for every day of the month, going round', () => {
    expect(morningFor('2026-12-01')).toEqual({ kind: 'morning', n: 1 })
    expect(morningFor('2026-12-31')).toEqual({ kind: 'morning', n: 31 })
    expect(nextMorning(MORNING_LINE_COUNT)).toEqual({ kind: 'morning', n: 1 })
  })

  it('finds festivals and Maharashtra-only days on their date', () => {
    expect(specialOccasionsOn('2026-12-25', true)).toEqual([{ kind: 'festival', slug: 'christmas' }])
    expect(specialOccasionsOn('2027-05-01', true)).toEqual([{ kind: 'day', slug: 'maharashtra_day' }])
    expect(specialOccasionsOn('2027-05-01', false)).toEqual([{ kind: 'day', slug: 'labour_day' }])
    expect(specialOccasionsOn('2027-02-19', false)).toEqual([])
    expect(todaysOccasions('2026-12-23', true).map(occasionId)).toEqual(['day-farmers_day', 'morning-23'])
  })

  it('looks ahead a few days, soonest first, without today', () => {
    const upcoming = upcomingOccasions('2026-12-22', true)
    expect(upcoming.map((u) => u.date)).toEqual(['2026-12-23', '2026-12-25', '2027-01-01'])
    expect(upcomingOccasions('2026-12-25', true, 1, 3)).toEqual([])
  })

  it('counts an unanswered state as Maharashtra', () => {
    expect(isMaharashtra('Maharashtra')).toBe(true)
    expect(isMaharashtra('महाराष्ट्र')).toBe(true)
    expect(isMaharashtra(null)).toBe(true)
    expect(isMaharashtra('Gujarat')).toBe(false)
  })

  it('round-trips occasion ids and rejects unknown ones', () => {
    for (const id of ['morning-7', 'festival-diwali', 'day-yoga_day']) expect(occasionId(parseOccasionId(id)!)).toBe(id)
    for (const id of ['morning-0', 'morning-32', 'festival-nope', 'day-x', '', null]) expect(parseOccasionId(id)).toBeNull()
  })

  it('has every greeting line in English, Marathi and Hindi', () => {
    const keys: string[] = ['greet.morning.title', 'greet.festival.line']
    for (let n = 1; n <= MORNING_LINE_COUNT; n++) keys.push(`greet.morning.${n}`)
    for (const f of FESTIVALS) keys.push(`greet.festival.${f.slug}`)
    for (const slug of SPECIAL_DAY_SLUGS) keys.push(`greet.day.${slug}.name`, `greet.day.${slug}.title`, `greet.day.${slug}.line`)
    for (const dict of [en, mr, hi] as Record<string, string>[]) expect(keys.filter((k) => !dict[k]?.trim())).toEqual([])
    expect(SPECIAL_DAYS.map((d) => d.slug).sort()).toEqual([...SPECIAL_DAY_SLUGS].sort())
  })

  it('writes the words in the picture language and the chip name in the app language', () => {
    const mrT = getTranslator('mr')
    const enT = getTranslator('en')
    expect(greetingTexts({ kind: 'festival', slug: 'diwali' }, mrT)).toEqual({ title: mr['greet.festival.diwali' as MessageKey], line: mr['greet.festival.line' as MessageKey] })
    expect(occasionLabel({ kind: 'day', slug: 'farmers_day' }, enT)).toBe(en['greet.day.farmers_day.name'])
  })

  it('draws a greeting inside the picture, with a sun only in the morning', () => {
    const base = { width: 1080, height: 1350, title: 'शुभ सकाळ', line: 'नवा दिवस, नवी सुरुवात.', shopName: 'श्री गणेश किराणा', footerLine: 'संपर्क: 98220 12345', colors, hasLogo: false, measure }
    const morning = layoutGreeting({ ...base, morning: true })
    const festival = layoutGreeting({ ...base, morning: false })
    expect(texts(morning.ops)).toEqual(expect.arrayContaining(['शुभ सकाळ', 'श्री गणेश किराणा']))
    expect(inside(morning.ops, 1080, 1350)).toBe(true)
    expect(morning.ops.length).toBeGreaterThan(festival.ops.length)
  })

  it('moves calendar days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
})

describe('review message and footer', () => {
  it('puts the shop name and the saved link in the message, in every language', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const text = reviewMessage(getTranslator(lang), '  Shree Ganesh Kirana ', 'https://g.page/r/abc/review')
      expect(text).toContain('Shree Ganesh Kirana')
      expect(text).toContain('https://g.page/r/abc/review')
    }
  })

  it('shows the phone, else the village', () => {
    const t = getTranslator('en')
    expect(footerLine(shop, t)).toBe('Call: 98220 12345')
    expect(footerLine({ ...shop, phone: ' ' }, t)).toBe('Shirur')
    expect(footerLine({ ...shop, phone: null, village: null, taluka: null, district: null }, t)).toBe('')
  })

  it('makes safe file names, keeping Devanagari', () => {
    expect(readyFileName('Shree Ganesh / Kirana', 'greeting', 'jpg')).toBe('Shree-Ganesh-Kirana-greeting.jpg')
    expect(readyFileName('श्री गणेश किराणा', 'greeting', 'jpg')).toBe('dukaan-greeting.jpg')
    expect(readyFileName('***', 'rate-card', 'png')).toBe('dukaan-rate-card.png')
  })
})

describe('profile journey returns to the ready pages', () => {
  it('comes back to the rate card or the visiting card after one answer', () => {
    expect(stepHref('offerings', 'rates')).toBe('/profile/offerings?back=rates')
    expect(returnHref('rates')).toBe('/dashboard/ready/rate-card')
    expect(returnHref('card')).toBe('/dashboard/ready/visiting-card')
    expect(parseReturnTo('card')).toBe('card')
    expect(parseReturnTo('https://evil.example')).toBeNull()
  })
})
