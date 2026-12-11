import { describe, expect, it } from 'vitest'
import { addDays, formatSlotTime, isoWeekday, isTaken, mondayOf, nextFreeSlot, slotOccurrences, sortSlots } from '@/lib/calendar/slots'
import { activeTabFor, BOTTOM_TABS, DASHBOARD_NAV, MORE_SECTIONS, navItemFor } from '@/lib/config/navigation'
import { readyPostKind } from '@/lib/ideas/ready-kind'
import { sumEngagement } from '@/lib/ideas/week'
import { adaptCaption, countHashtags } from '@/lib/publishing/compose'
import { postingSlotSchema } from '@/lib/validation/posting-slots'
import { getPosterLayout, POSTER_LAYOUTS } from '@/lib/config/poster-templates'
import { brandedLayout, contrastRatio, mixColors } from '@/lib/media/poster-brand'
import { layoutPoster, type MeasureText, type PosterTexts } from '@/lib/media/poster-layout'
import { reviseDraftSchema } from '@/lib/validation/content'

/* Dashboard redesign (owner's request 2026-12-06): bottom tabs, Home numbers, weekly posting slots, publish sheet captions. */

describe('bottom navigation', () => {
  it('has five tabs once built: Home, Create, Calendar, Inbox, My Dukaan', () => {
    expect(DASHBOARD_NAV.filter((item) => item.mobile).map((item) => item.href)).toEqual([
      '/dashboard',
      '/dashboard/create',
      '/dashboard/calendar',
      '/dashboard/inbox',
      '/dashboard/my-dukaan',
    ])
  })

  it('keeps sections that are not built yet off the bottom bar (owner, 2026-12-11)', () => {
    expect(BOTTOM_TABS.every((item) => !item.comingSoon)).toBe(true)
    expect(BOTTOM_TABS.map((item) => item.href)).toEqual(
      DASHBOARD_NAV.filter((item) => item.mobile && !item.comingSoon).map((item) => item.href),
    )
    // Inbox is "Coming soon" today: it is listed on My Dukaan, and its page highlights My Dukaan.
    const inbox = DASHBOARD_NAV.find((item) => item.href === '/dashboard/inbox')
    if (inbox?.comingSoon) {
      expect(BOTTOM_TABS.map((item) => item.href)).not.toContain('/dashboard/inbox')
      expect(MORE_SECTIONS.map((item) => item.href)).toContain('/dashboard/inbox')
      expect(activeTabFor('/dashboard/inbox')).toBe('/dashboard/my-dukaan')
    } else {
      expect(activeTabFor('/dashboard/inbox')).toBe('/dashboard/inbox')
    }
  })

  it('highlights the tab a section belongs to', () => {
    expect(activeTabFor('/dashboard')).toBe('/dashboard')
    expect(activeTabFor('/dashboard/content/123')).toBe('/dashboard/create')
    expect(activeTabFor('/dashboard/publishing')).toBe('/dashboard/calendar')
    expect(activeTabFor('/dashboard/billing')).toBe('/dashboard/my-dukaan')
    expect(activeTabFor('/pricing')).toBeNull()
    expect(navItemFor('/dashboard/business/edit')?.href).toBe('/dashboard/business')
    for (const item of DASHBOARD_NAV) expect(BOTTOM_TABS.map((tab) => tab.href)).toContain(activeTabFor(item.href))
  })

  it('reaches every other section from My Dukaan', () => {
    const tabs = new Set(BOTTOM_TABS.map((item) => item.href))
    expect(MORE_SECTIONS.every((item) => !tabs.has(item.href))).toBe(true)
    expect(MORE_SECTIONS.length + tabs.size).toBe(DASHBOARD_NAV.length)
  })
})

describe('Home numbers are real', () => {
  it('adds Instagram likes and Facebook reactions, and shows nothing (not 0) before any check', () => {
    expect(sumEngagement([])).toEqual({ likes: null, comments: null })
    expect(sumEngagement([{ metrics: { likes: 3, comments: 1 } }, { metrics: { reactions: 4, comments: 2, shares: 9 } }, { metrics: null }])).toEqual({ likes: 7, comments: 3 })
    expect(sumEngagement([{ metrics: { likes: -1, comments: 'x' } }])).toEqual({ likes: 0, comments: 0 })
  })

  it('labels today\'s post as festival, offer or product', () => {
    expect(readyPostKind({ content_type: 'FESTIVAL', offer_text: '10% off' })).toBe('festival')
    expect(readyPostKind({ content_type: 'POST', offer_text: '10% off' })).toBe('offer')
    expect(readyPostKind({ content_type: 'OFFER', offer_text: null })).toBe('offer')
    expect(readyPostKind({ content_type: 'POST', offer_text: '  ' })).toBe('product')
  })
})

describe('weekly posting slots', () => {
  const slots = sortSlots([
    { id: 'fri', weekday: 5, time: '19:00' },
    { id: 'mon', weekday: 1, time: '19:00' },
    { id: 'mon-am', weekday: 1, time: '09:30' },
  ])

  it('works in India time weeks starting on Monday', () => {
    expect(isoWeekday('2026-12-07')).toBe(1) // Monday
    expect(isoWeekday('2026-12-13')).toBe(7) // Sunday
    expect(mondayOf('2026-12-10')).toBe('2026-12-07')
    expect(mondayOf('2026-12-07')).toBe('2026-12-07')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(slots.map((s) => s.id)).toEqual(['mon-am', 'mon', 'fri'])
  })

  it('lists each slot on its day, in time order, as India time', () => {
    const week = slotOccurrences(slots, '2026-12-07', 7)
    expect(week.map((o) => o.input)).toEqual(['2026-12-07T09:30', '2026-12-07T19:00', '2026-12-11T19:00'])
    expect(week[1].iso).toBe('2026-12-07T13:30:00.000Z')
  })

  it('a slot is taken when a post is planned within an hour of it', () => {
    expect(isTaken('2026-12-07T13:30:00.000Z', ['2026-12-07T14:00:00.000Z'])).toBe(true)
    expect(isTaken('2026-12-07T13:30:00.000Z', ['2026-12-07T15:00:00.000Z'])).toBe(false)
  })

  it('"Next free slot" skips taken and too-soon slots and needs at least one slot', () => {
    const now = new Date('2026-12-07T04:00:00.000Z') // Monday 09:30 IST: the 09:30 slot is too soon
    expect(nextFreeSlot(slots, [], now)?.input).toBe('2026-12-07T19:00')
    expect(nextFreeSlot(slots, ['2026-12-07T13:45:00.000Z'], now)?.input).toBe('2026-12-11T19:00')
    expect(nextFreeSlot([], [], now)).toBeNull()
    // Every slot in the publishing window taken → none.
    const busy = slotOccurrences(slots, '2026-12-07', 40).map((o) => o.iso)
    expect(nextFreeSlot(slots, busy, now)).toBeNull()
  })

  it('validates new slots', () => {
    expect(postingSlotSchema.safeParse({ weekday: '3', time: '07:05' }).success).toBe(true)
    expect(postingSlotSchema.safeParse({ weekday: 8, time: '07:05' }).success).toBe(false)
    expect(postingSlotSchema.safeParse({ weekday: 1, time: '24:00' }).success).toBe(false)
    expect(postingSlotSchema.safeParse({ weekday: 1, time: '7pm' }).success).toBe(false)
  })

  it('shows slot times in the owner\'s language', () => {
    expect(formatSlotTime('19:00', 'en-IN').toLowerCase()).toContain('7:00')
    expect(formatSlotTime('19:00', 'mr-IN')).toMatch(/[७7]/)
  })
})

describe('publish sheet: the same post written for each platform', () => {
  const item = {
    title: 'Diwali dry fruits',
    product_name: 'Cashews',
    offer_text: '20% off',
    description: 'Fresh stock for Diwali.',
    call_to_action: 'Visit today',
    price: '₹899/kg',
  }
  const copy = {
    headline: 'Diwali dry fruits sale',
    primary_text: 'Make your Diwali sweeter with fresh dry fruits from our shop. '.repeat(10).trim(),
    short_text: 'Fresh dry fruits for Diwali.',
    call_to_action: 'Visit us today',
    hashtags: Array.from({ length: 12 }, (_, i) => `#tag${i}`),
  }
  const shop = { name: 'Shree Ganesh Kirana', phone: '+919876543210' }

  it('Facebook keeps the full text with a few hashtags', () => {
    const text = adaptCaption('FACEBOOK', item, copy, shop)
    expect(text).toContain(copy.primary_text)
    expect(countHashtags(text)).toBe(5)
  })

  it('Instagram keeps every hashtag', () => {
    expect(countHashtags(adaptCaption('INSTAGRAM', item, copy, shop))).toBe(12)
  })

  it('WhatsApp is short, bold first line, owner facts exactly as typed, shop name, no hashtags', () => {
    const text = adaptCaption('WHATSAPP', item, copy, shop)
    expect(text.startsWith('*Diwali dry fruits sale*')).toBe(true)
    expect(text).toContain('Fresh dry fruits for Diwali.')
    expect(text).toContain('20% off')
    expect(text).toContain('₹899/kg')
    expect(text).toContain('— Shree Ganesh Kirana · +919876543210')
    expect(countHashtags(text)).toBe(0)
    expect(text.length).toBeLessThan(600)
  })

  it('without AI copy, uses only the owner\'s own details', () => {
    const text = adaptCaption('WHATSAPP', item, null, { name: 'Shop' })
    expect(text).toContain('*Cashews*')
    expect(text).toContain('Fresh stock for Diwali.')
    expect(text).toContain('Visit today')
    expect(adaptCaption('FACEBOOK', item, null, shop)).toContain('Cashews')
  })
})

describe("Create: poster templates in the shop's Brand Kit colours", () => {
  const brands = [
    { primary: '#023f2e', accent: '#f4b400' }, // the default dark green + gold
    { primary: '#ffeb3b', accent: '#ffffff' }, // a very light main colour, white second colour
    { primary: '#1d4ed8', accent: '#111827' },
  ]

  it('mixes colours and measures contrast like WCAG', () => {
    expect(mixColors('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mixColors('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#023f2e', '#023f2e')).toBeCloseTo(1, 5)
  })

  it('keeps every template readable whatever colours the owner picked', () => {
    for (const slug of Object.keys(POSTER_LAYOUTS)) {
      for (const brand of brands) {
        const { colors } = brandedLayout(getPosterLayout(slug), brand)
        expect(contrastRatio(colors.text, colors.background[0]), `${slug} text`).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(colors.accentText, colors.accent), `${slug} button`).toBeGreaterThanOrEqual(3)
        expect(contrastRatio(colors.badgeText!, colors.badge!), `${slug} badge`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('light templates turn white with the main colour; dark templates take the main colour as background', () => {
    const light = brandedLayout(getPosterLayout('special-offer'), brands[0])
    expect(light.colors.background[0]).toBe('#ffffff')
    expect(light.colors.accent).toBe('#023f2e')
    expect(light.colors.text).toBe('#023f2e')
    expect(light.colors.badge).toBe('#f4b400')
    const dark = brandedLayout(getPosterLayout('festival-offer'), brands[0])
    expect(dark.colors.background[0]).toBe('#023f2e')
    expect(dark.colors.text).toBe('#ffffff')
    expect(dark.colors.accent).toBe('#f4b400')
    // A white second colour would vanish on a white poster: the badge uses the main colour instead.
    expect(brandedLayout(getPosterLayout('special-offer'), brands[1]).colors.badge).toBe('#ffeb3b')
  })

  it("keeps the template's shape: only the colours change", () => {
    const layout = getPosterLayout('special-offer')
    const { colors: branded, ...rest } = brandedLayout(layout, brands[2])
    const { colors: original, ...shape } = layout
    expect(rest).toEqual(shape)
    expect(branded).not.toEqual(original)
  })

  it('puts the logo in the footer and keeps the footer text clear of it', () => {
    const measure: MeasureText = (text, size) => [...text].length * size * 0.5
    const texts: PosterTexts = { headline: 'Diwali offer', body: 'Dry fruits for the festival', cta: 'Visit today', businessName: 'Shree Ganesh Kirana General and Provision Stores', footer: 'Main road, near the bus stand, Shirur · 98765 43210', badge: '20% off' }
    for (const slug of Object.keys(POSTER_LAYOUTS)) {
      const input = { layout: getPosterLayout(slug), width: 1080, height: 1350, texts, hasPhoto: false, measure }
      expect(layoutPoster(input).ops.some((op) => op.kind === 'logo')).toBe(false)
      const withLogo = layoutPoster({ ...input, hasLogo: true })
      const logo = withLogo.ops.find((op) => op.kind === 'logo')
      expect(logo, slug).toBeDefined()
      if (!logo || logo.kind !== 'logo') continue
      expect(logo.w).toBe(logo.h)
      expect(logo.x + logo.w).toBeLessThanOrEqual(1080)
      expect(logo.y + logo.h).toBeLessThanOrEqual(1350)
      let checked = 0
      for (const op of withLogo.ops) {
        if (op.kind !== 'text' || op.y < logo.y - logo.h) continue
        for (const line of op.lines) {
          const width = measure(line, op.size, op.weight)
          const right = op.align === 'center' ? op.x + width / 2 : op.x + width
          expect(right, `${slug}: "${line}"`).toBeLessThanOrEqual(logo.x)
          checked++
        }
      }
      expect(checked, `${slug}: footer lines`).toBeGreaterThanOrEqual(2)
    }
  })
})

describe('Create: chat-style change to a draft', () => {
  it('needs a message of at least two letters and accepts Marathi', () => {
    const id = '00000000-0000-4000-8000-000000000001'
    expect(reviseDraftSchema.safeParse({ id, message: ' ' }).success).toBe(false)
    expect(reviseDraftSchema.safeParse({ id, message: 'a' }).success).toBe(false)
    expect(reviseDraftSchema.safeParse({ id, message: 'x'.repeat(1000) }).success).toBe(false)
    expect(reviseDraftSchema.safeParse({ id: 'not-an-id', message: 'Make it shorter' }).success).toBe(false)
    expect(reviseDraftSchema.parse({ id, message: '  लहान कर  ' })).toEqual({ id, message: 'लहान कर' })
  })
})
