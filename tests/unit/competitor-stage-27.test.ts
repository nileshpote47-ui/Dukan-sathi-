import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PROMISE_PATH, PROMISE_SECTIONS } from '@/lib/config/promise'
import { LEGAL_LINKS, PUBLIC_ROUTES, SITEMAP_ROUTES } from '@/lib/config/site'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { upiPayLink } from '@/lib/ready/upi'
import { orderLink } from '@/lib/website/content'

// Competitor features stage 27 (owner's report 2026-12-15, feature 33): "आमची हमी", a public page promising that the
// shop's customers and money stay the shop's. Every line must state only how the app already works, so each promise
// is checked here against the code or the policy page that already says it.

const root = process.cwd()
const source = (path: string) => readFileSync(join(root, path), 'utf8')
const dictionaries = { en, mr, hi } as const
const promiseKeys = [
  'legal.link.promise',
  'promise.intro',
  'promise.landing',
  'promise.customersLink',
  ...PROMISE_SECTIONS.flatMap((section) => [section.title, ...section.lines]),
] as const
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

describe('the promise page', () => {
  it('is public, in the sitemap and in the footer of every public page', () => {
    expect(PROMISE_PATH).toBe('/promise')
    expect(PUBLIC_ROUTES).toContain(PROMISE_PATH)
    expect(SITEMAP_ROUTES).toContain(PROMISE_PATH)
    expect(LEGAL_LINKS.find((link) => link.key === 'promise')?.href).toBe(PROMISE_PATH)
    expect(existsSync(join(root, 'app/promise/page.tsx'))).toBe(true)
  })

  it('is linked from the landing page and from "माझे ग्राहक"', () => {
    expect(source('app/page.tsx')).toContain('href={PROMISE_PATH}')
    expect(source('app/dashboard/customers/page.tsx')).toContain('href={PROMISE_PATH}')
  })

  it('has five sections and every word in English, Marathi and Hindi, with the same placeholders', () => {
    expect(PROMISE_SECTIONS).toHaveLength(5)
    for (const key of promiseKeys) {
      for (const [lang, words] of Object.entries(dictionaries)) {
        const text = (words as Record<string, string>)[key]
        expect(text, `${lang} ${key}`).toBeTruthy()
        expect(placeholders(text), `${lang} ${key}`).toEqual(placeholders(en[key]))
      }
    }
  })
})

describe('every promise is how the app already works', () => {
  const all = (key: (typeof promiseKeys)[number]) => Object.values(dictionaries).map((words) => (words as Record<string, string>)[key])

  it('customers: the whole list downloads as a CSV file on every plan, and a customer can be removed', () => {
    for (const text of [...all('promise.customers2'), ...all('promise.leave2')]) expect(text).toMatch(/CSV/)
    const download = source('app/dashboard/customers/file/download/route.ts')
    expect(download).not.toMatch(/proOnly|hasFeature|entitlement|requirePlan/)
    expect(source('app/dashboard/accounts/actions.ts')).toMatch(/export async function deleteContactAction/)
    expect(source('components/publishing/contact-actions.tsx')).toContain('deleteContactAction')
  })

  it('customers: the business study never reads the customer list', () => {
    for (const path of ['lib/synqora/intake.ts', 'lib/services/synqora.ts']) expect(source(path)).not.toMatch(/whatsapp_contacts|listWhatsAppContacts/)
    for (const text of all('promise.customers5')) expect(text).toContain('Synqora')
  })

  it('money: the UPI QR pays the shop\'s own ID with no amount, and website orders open the shop\'s own WhatsApp', () => {
    const link = upiPayLink('shop@okbank', 'Sample Shop')
    expect(link).toContain('pa=shop@okbank')
    expect(link).not.toMatch(/[?&]am=/)
    expect(orderLink('98765 43210', 'Rice')).toMatch(/^https:\/\/wa\.me\/919876543210\?/)
    for (const key of ['promise.money1', 'promise.money2', 'promise.money3'] as const) {
      for (const text of all(key)) expect(text).not.toMatch(/%/)
    }
  })

  it('messages: never claims every message goes one at a time (the shop\'s own WhatsApp Business number can send too)', () => {
    for (const text of all('promise.messages1')) expect(text).toContain('WhatsApp Business')
  })

  it('leaving: matches the Cancellation & Refund and Privacy pages (no fee, posts stay, account deleted within 30 days)', () => {
    const refund = source('app/refund-policy/page.tsx')
    expect(refund).toContain('There is no cancellation fee')
    expect(refund).toContain('stay in your account after you cancel')
    const privacy = source('app/privacy/page.tsx')
    expect(privacy).toContain('We do not sell your data, we do not use it for advertising')
    expect(privacy).toMatch(/within 30 days/)
    for (const text of all('promise.leave3')) expect(text).toContain('30')
  })

  it('never promises more than the app does', () => {
    for (const key of promiseKeys) {
      for (const text of all(key)) {
        expect(text).not.toMatch(/forever|lifetime|100\s*%|हमेशा मुफ़्त|कायम मोफत|nobody else|no one else/i)
      }
    }
  })
})
