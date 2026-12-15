import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { liteTabFor } from '@/lib/config/navigation'
import { ITEM_LIST_MESSAGE_MAX, READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import { whatsAppSendLink } from '@/lib/customers/offer'
import { LOG_OUT_PREFIXES } from '@/lib/drafts/store'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { PROFILE_RETURN_TARGETS, returnHref, stepHref } from '@/lib/profile/journey'
import { buildItemList, customerListText, defaultListSelection, itemLine, type ItemListWords, type ListItem } from '@/lib/ready/item-list'

/*
 * Competitor features, stage 20 (owner's choice 2026-12-15): "WhatsApp वस्तूंची यादी". A numbered WhatsApp message of
 * the shop's own products and services, built only from what the shop saved and approved words. No AI, no credit,
 * nothing stored, nothing sent by the app.
 */

const items: ListItem[] = [
  { id: 'a', name: 'Basmati rice', kind: 'PRODUCT', price: '₹80/kg' },
  { id: 'b', name: '  Sugar   ', kind: 'PRODUCT', price: '₹45 / kg' },
  { id: 'c', name: 'Home delivery', kind: 'SERVICE', price: '₹20' },
  { id: 'd', name: 'Wheat', kind: 'PRODUCT', price: '' },
]

const words: ItemListWords = {
  shop: 'Shree *Ganesh* Kirana',
  heading: "Today's prices (15 December)",
  products: 'Items',
  services: 'Services',
  orderLine: 'To order, send the item number and how much you want (for example: 2 - 3).',
  websiteLine: 'Our website: https://ganesh.dukaansathi.co.in',
  footerLine: 'Contact: 9876543210',
}

describe('the numbered WhatsApp list', () => {
  it('ticks every product and service at first (with or without a price)', () => {
    expect(defaultListSelection(items)).toEqual(['a', 'b', 'c', 'd'])
    expect(defaultListSelection([...items, { id: 'e', name: '   ', kind: 'PRODUCT', price: '₹1' }])).toEqual(['a', 'b', 'c', 'd'])
  })

  it('numbers products first, then services, across both groups, with the owner’s own price words', () => {
    const list = buildItemList(items, ['a', 'b', 'c', 'd'], words)
    expect(list.shown).toBe(4)
    expect(list.left).toBe(0)
    expect(list.text).toBe(
      [
        '*Shree Ganesh Kirana*',
        "Today's prices (15 December)",
        '',
        '*Items*',
        '1. Basmati rice — ₹80/kg',
        '2. Sugar — ₹45 / kg',
        '3. Wheat',
        '',
        '*Services*',
        '4. Home delivery — ₹20',
        '',
        words.orderLine,
        words.websiteLine,
        words.footerLine,
      ].join('\n'),
    )
  })

  it('leaves out the group headings when the list has only products (or only services)', () => {
    const list = buildItemList(items, ['b', 'a'], words)
    // The owner's order, not the tick order.
    expect(list.text).toContain('1. Basmati rice — ₹80/kg\n2. Sugar — ₹45 / kg')
    expect(list.text).not.toContain('*Items*')
    expect(list.text).not.toContain('*Services*')
  })

  it('never invents a price: an item without one shows only its name', () => {
    expect(itemLine(3, { name: 'Wheat', price: '  ' })).toBe('3. Wheat')
    const list = buildItemList(items, ['d'], words)
    expect(list.text).toContain('1. Wheat')
    expect(list.text).not.toMatch(/1\. Wheat —/)
    expect(list.text).not.toMatch(/₹(?!80|45|20)/)
  })

  it('leaves out empty lines (no order line, no website, no footer)', () => {
    const list = buildItemList(items, ['a'], { ...words, orderLine: '', websiteLine: '', footerLine: ' ' })
    expect(list.text).toBe("*Shree Ganesh Kirana*\nToday's prices (15 December)\n\n1. Basmati rice — ₹80/kg")
  })

  it('is empty when nothing is ticked', () => {
    expect(buildItemList(items, [], words)).toEqual({ text: '', shown: 0, left: 0 })
    expect(buildItemList(items, ['missing'], words)).toEqual({ text: '', shown: 0, left: 0 })
  })

  it('keeps the shop name and headings plain inside WhatsApp bold marks', () => {
    const list = buildItemList(items, ['a', 'c'], { ...words, products: 'It*ems', services: '_Services_' })
    expect(list.text.startsWith('*Shree Ganesh Kirana*\n')).toBe(true)
    expect(list.text).toContain('*Items*')
    expect(list.text).toContain('*Services*')
  })

  it('stays within the message limit and counts the items left out, in order', () => {
    const many: ListItem[] = Array.from({ length: 50 }, (_, i) => ({
      id: `i${i}`,
      name: `Item number ${i + 1} with a long descriptive name for the shop list`,
      kind: i % 5 === 4 ? 'SERVICE' : 'PRODUCT',
      price: '₹1,234 for one full packet',
    }))
    const list = buildItemList(many, defaultListSelection(many), words)
    expect(list.text.length).toBeLessThanOrEqual(ITEM_LIST_MESSAGE_MAX)
    expect(list.shown).toBeGreaterThan(0)
    expect(list.shown + list.left).toBe(50)
    expect(list.left).toBeGreaterThan(0)
    // Numbers stay 1, 2, 3… without gaps.
    const numbers = [...list.text.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]))
    expect(numbers).toEqual(Array.from({ length: list.shown }, (_, i) => i + 1))
    // A tiny limit fits nothing: no half message.
    expect(buildItemList(items, ['a'], words, 10)).toEqual({ text: '', shown: 0, left: 1 })
  })

  it('always adds the stop line for customers, and the wa.me link carries the whole list', () => {
    const list = buildItemList(items, ['a', 'c'], words)
    const optOut = "If you don't want these messages, reply STOP."
    const text = customerListText(list.text, optOut)
    expect(text.endsWith(`\n\n${optOut}`)).toBe(true)
    expect(text.startsWith(list.text)).toBe(true)
    expect(customerListText('', optOut)).toBe('')
    const link = whatsAppSendLink('+919876543210', text)
    expect(link.startsWith('https://wa.me/919876543210?text=')).toBe(true)
    expect(decodeURIComponent(link.split('?text=')[1])).toBe(text)
  })
})

describe('where the list lives', () => {
  it('is a ready tool next to the rate card, on the Lite Home tab, and the item list step comes back to it', () => {
    expect(READY_TOOLS.indexOf('list')).toBe(READY_TOOLS.indexOf('rate-card') + 1)
    expect(readyToolPath('list')).toBe('/dashboard/ready/list')
    expect(liteTabFor('/dashboard/ready/list')).toBe('/dashboard')
    expect(PROFILE_RETURN_TARGETS).toContain('list')
    expect(returnHref('list')).toBe('/dashboard/ready/list')
    expect(stepHref('offerings', 'list')).toBe('/profile/offerings?back=list')
  })

  it('forgets the "sent" ticks on Log out', () => {
    expect(LOG_OUT_PREFIXES).toContain('ds-list-sent')
    expect(readFileSync('components/ready/item-list-maker.tsx', 'utf8')).toContain("const SENT_KEY = 'ds-list-sent'")
  })

  it('uses no AI, no credit, no server action and no storage of the list', () => {
    const page = readFileSync('app/dashboard/ready/list/page.tsx', 'utf8')
    const maker = readFileSync('components/ready/item-list-maker.tsx', 'utf8')
    const lib = readFileSync('lib/ready/item-list.ts', 'utf8')
    for (const source of [page, maker, lib]) {
      expect(source).not.toMatch(/services\/ai|generateMarketingContent|withUsage|reserveUsage|use server|\.insert\(|\.update\(|\.rpc\(/)
    }
    expect(page).toContain('requireOnboardedBusiness()')
    // Only customers who still want messages get a send button.
    expect(page).toContain('.filter((c) => !c.opted_out_at)')
  })
})

describe('words', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('ready.list.'))
  it('has every word in Marathi, Hindi and English', () => {
    expect(keys.length).toBeGreaterThanOrEqual(20)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], `mr ${key}`).toBeTruthy()
      expect(hi[key as keyof typeof hi], `hi ${key}`).toBeTruthy()
    }
  })

  it('keeps the placeholders in every language', () => {
    for (const key of keys) {
      const want = (en[key as keyof typeof en].match(/\{\w+\}/g) ?? []).sort()
      expect(((mr[key as keyof typeof mr] ?? '').match(/\{\w+\}/g) ?? []).sort(), `mr ${key}`).toEqual(want)
      expect(((hi[key as keyof typeof hi] ?? '').match(/\{\w+\}/g) ?? []).sort(), `hi ${key}`).toEqual(want)
    }
  })

  it('never promises delivery, discounts or payment in the customer lines', () => {
    for (const dict of [en, mr, hi]) {
      const customerLines = [dict['ready.list.orderLine'], dict['ready.list.websiteLine'], dict['ready.list.todayHeading']].join(' ')
      expect(customerLines).not.toMatch(/free|discount|offer|pay|delivery|मोफत|सूट|ऑफर|डिलिव्हरी|फ्री|छूट|पेमेंट/i)
    }
  })
})
