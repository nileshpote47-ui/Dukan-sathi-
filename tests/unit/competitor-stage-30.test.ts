import { hiddenPageTarget } from '@/lib/config/hidden'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COMEBACK_LINE_MAX, COMEBACK_PATH, CUSTOMER_AWAY_DAYS } from '@/lib/config/customers'
import {
  cleanComebackLine,
  comebackCustomers,
  type ComebackContact,
  comebackGreeting,
  comebackMessage,
  greetingName,
} from '@/lib/customers/comeback'
import { offerText } from '@/lib/customers/offer'
import { LOG_OUT_PREFIXES } from '@/lib/drafts/store'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/*
 * Competitor features, stage 30 (owner's choice 2026-12-16; report feature 19 "30 ते 60 दिवस न आलेल्यांना परत या"):
 * customers who still want messages and have not come for CUSTOMER_AWAY_DAYS days get a ready "do come back"
 * message by name, the owner's own optional line word for word and the shop's name, with the stop line, one at a
 * time from the owner's own WhatsApp. The number of days and the date are never in the message.
 */

const TODAY = '2026-12-16'
const LANGS = { en, mr, hi } as const
const read = (path: string) => readFileSync(path, 'utf8')

const day = (daysAgo: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - daysAgo * 86_400_000).toISOString().slice(0, 10)
const contact = (id: string, name: string | null, lastVisit: string | null, optedOut = false): ComebackContact => ({
  id,
  name,
  phone_e164: `+9198220${id.padStart(5, '0')}`,
  customer_group: id === '2' ? 'Farmers' : null,
  last_visit_on: lastVisit,
  opted_out_at: optedOut ? '2026-12-01T00:00:00Z' : null,
})

describe('who gets the "come back" message', () => {
  const contacts = [
    contact('1', 'Asha', day(75)),
    contact('2', 'Ravi', day(CUSTOMER_AWAY_DAYS)),
    contact('3', 'Meena', day(CUSTOMER_AWAY_DAYS - 1)),
    contact('4', 'Said no', day(45), true),
    contact('5', 'Unknown', null),
    contact('6', '+91 98220 00006', day(40)),
    contact('7', null, day(40)),
  ]

  it('lists only customers away 30+ days who still want messages, the shortest time away first', () => {
    const list = comebackCustomers(contacts, TODAY, 'en')
    expect(list.map((c) => c.id)).toEqual(['2', '6', '7', '1'])
    expect(list.map((c) => c.days)).toEqual([CUSTOMER_AWAY_DAYS, 40, 40, 75])
    expect(list.find((c) => c.id === '2')?.group).toBe('Farmers')
  })

  it('never lists a customer who said no, one not yet away, or one without a noted visit', () => {
    const ids = comebackCustomers(contacts, TODAY).map((c) => c.id)
    expect(ids).not.toContain('3')
    expect(ids).not.toContain('4')
    expect(ids).not.toContain('5')
  })

  it('greets by name only when a real name is saved (not a number, not empty)', () => {
    expect(greetingName('  Asha   Patil ')).toBe('Asha Patil')
    expect(greetingName('+91 98220 00006')).toBeNull()
    expect(greetingName('')).toBeNull()
    expect(greetingName(null)).toBeNull()
    const list = comebackCustomers(contacts, TODAY, 'en')
    expect(list.find((c) => c.id === '6')).toMatchObject({ name: '+91 98220 00006', greetName: null })
    expect(list.find((c) => c.id === '7')).toMatchObject({ name: '+919822000007', greetName: null })
  })
})

describe('the "come back" message', () => {
  it('is the approved greeting, the owner’s line word for word, then the shop', () => {
    const t = getTranslator('mr')
    const body = comebackMessage({ greeting: comebackGreeting(t, 'आशा'), line: '  या   आठवड्यात 5% सूट ', shop: ' श्री  गणेश किराणा ' })
    expect(body).toBe(
      'नमस्कार आशा! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट पाहतो आहोत.\n\nया आठवड्यात 5% सूट\n\n— श्री गणेश किराणा',
    )
    expect(offerText(body, t('customers.send.optOutLine')).endsWith('हे मेसेज नको असतील तर STOP असं उत्तर द्या.')).toBe(true)
  })

  it('works without the owner’s line and without a name, and invents nothing', () => {
    const t = getTranslator('en')
    expect(comebackMessage({ greeting: comebackGreeting(t, null), line: '   ', shop: 'Shop' })).toBe(
      'Hello! We have not seen you for a while. Do come to the shop soon, we look forward to seeing you.\n\n— Shop',
    )
  })

  it('is built only from the greeting, the owner’s line and the shop (never the group, days or date)', () => {
    const source = read('lib/customers/comeback.ts')
    expect(source).toContain('export function comebackMessage({ greeting, line, shop }: { greeting: string; line: string; shop: string }): string')
  })

  it('keeps the owner’s line to one short line', () => {
    expect(cleanComebackLine('a\n\nb')).toBe('a b')
    expect(cleanComebackLine('x'.repeat(COMEBACK_LINE_MAX + 50))).toHaveLength(COMEBACK_LINE_MAX)
  })

  it('never puts a number of days, a date or an offer in the ready words, in any language', () => {
    for (const [lang, words] of Object.entries(LANGS)) {
      for (const key of ['comeback.message.named', 'comeback.message.plain'] as const) {
        const text = words[key]
        expect(text, `${lang} ${key}`).not.toMatch(/\{days\}|\{n\}|\{date\}|\d/)
        expect(text, `${lang} ${key}`).not.toMatch(/%|₹|सूट|छूट|discount|offer|ऑफर|ऑफ़र/i)
      }
      expect(words['comeback.message.named']).toContain('{name}')
      expect(words['comeback.message.plain']).not.toContain('{name}')
    }
  })
})

describe('wiring', () => {
  it('the page reads only the owner’s customers, uses the post language, and adds the stop line', () => {
    const page = read('app/dashboard/customers/comeback/page.tsx')
    expect(page).toContain('requireOnboardedBusiness()')
    expect(page).toContain('listWhatsAppContacts()')
    expect(page).toContain('pictureLanguage(business, profile)')
    expect(page).toContain("pt('customers.send.optOutLine')")
    const sender = read('components/customers/comeback-sender.tsx')
    expect(sender).toContain('offerText(comebackMessage(')
    expect(sender).not.toMatch(/fetch\(|use server|Action\(/)
  })

  it('the owner’s line and ticks stay on the phone and are removed on Log out', () => {
    const sender = read('components/customers/comeback-sender.tsx')
    expect(sender).toContain("'ds-comeback-line'")
    expect(sender).toContain("'ds-comeback-sent'")
    expect(LOG_OUT_PREFIXES).toContain('ds-comeback-')
  })

  it('is hidden (feature cleanup 2026-12-17): no link from "माझे ग्राहक", its page sends the owner back', () => {
    expect(COMEBACK_PATH).toBe('/dashboard/customers/comeback')
    expect(read('app/dashboard/customers/page.tsx')).not.toContain('COMEBACK_PATH')
    expect(hiddenPageTarget(COMEBACK_PATH)).toBe('/dashboard/customers')
  })
})
