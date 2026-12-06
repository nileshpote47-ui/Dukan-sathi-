import { describe, expect, it } from 'vitest'
import { addDays, formatSlotTime, isoWeekday, isTaken, mondayOf, nextFreeSlot, slotOccurrences, sortSlots } from '@/lib/calendar/slots'
import { activeTabFor, DASHBOARD_NAV, MORE_SECTIONS, navItemFor } from '@/lib/config/navigation'
import { readyPostKind } from '@/lib/ideas/ready-kind'
import { sumEngagement } from '@/lib/ideas/week'
import { adaptCaption, countHashtags } from '@/lib/publishing/compose'
import { postingSlotSchema } from '@/lib/validation/posting-slots'

/* Dashboard redesign (owner's request 2026-12-06): bottom tabs, Home numbers, weekly posting slots, publish sheet captions. */

describe('bottom navigation', () => {
  it('has exactly five tabs: Home, Create, Calendar, Inbox, My Dukaan', () => {
    expect(DASHBOARD_NAV.filter((item) => item.mobile).map((item) => item.href)).toEqual([
      '/dashboard',
      '/dashboard/create',
      '/dashboard/calendar',
      '/dashboard/inbox',
      '/dashboard/my-dukaan',
    ])
  })

  it('highlights the tab a section belongs to', () => {
    expect(activeTabFor('/dashboard')).toBe('/dashboard')
    expect(activeTabFor('/dashboard/content/123')).toBe('/dashboard/create')
    expect(activeTabFor('/dashboard/publishing')).toBe('/dashboard/calendar')
    expect(activeTabFor('/dashboard/billing')).toBe('/dashboard/my-dukaan')
    expect(navItemFor('/dashboard/business/edit')?.href).toBe('/dashboard/business')
  })

  it('reaches every other section from My Dukaan', () => {
    const tabs = new Set(DASHBOARD_NAV.filter((item) => item.mobile).map((item) => item.href))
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
