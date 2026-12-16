import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { JOIN_CODE_PATTERN, JOIN_NAME_MAX, JOIN_PATH, JOIN_RESULTS, cleanJoinName, joinPageUrl, normalizeJoinCode } from '@/lib/config/join'
import { OPT_IN_SOURCES, OWNER_OPT_IN_SOURCES } from '@/lib/config/publishing'
import { JOIN_LIMITS, RATE_LIMITS } from '@/lib/config/rate-limits'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { buildJoinCard } from '@/lib/ready/join'
import { buildQrStand } from '@/lib/ready/stand'
import { joinShopSchema } from '@/lib/validation/join'
import { contactInputSchema } from '@/lib/validation/publishing'

/*
 * Competitor features, stage 33 (owner's request 2026-12-16): a customer who scans the shop's "join for offers" QR is
 * added to "माझे ग्राहक" by themselves. WhatsApp gives the app no incoming messages, so the QR opens the shop's join
 * page, where the customer types their own number and taps "yes" (their consent); customer_join() saves them.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const MIGRATION = read('supabase/migrations/20261216152510_qr_join.sql')
const LANGS = { en, mr, hi } as const
const shop = { business_name: ' श्री  गणेश किराणा ', whatsapp_number: null, phone: '98220 12345', village: 'Shirur', taluka: null, district: 'Pune' }
const JOIN_URL = 'https://dukaansathi.co.in/j/ABCD2345'

describe('the join page matches the database', () => {
  it('code pattern, name length and list limit', () => {
    expect(MIGRATION).toContain(`check (code ~ '${JOIN_CODE_PATTERN.source}')`)
    expect(MIGRATION).toContain(`v_code !~ '${JOIN_CODE_PATTERN.source}'`)
    expect(MIGRATION).toContain(`char_length(v_name) > ${JOIN_NAME_MAX}`)
    expect(MIGRATION).toContain(`) >= ${CUSTOMER_LIST_MAX} then`)
    for (const result of JOIN_RESULTS) expect(MIGRATION).toContain(`'${result}'`)
  })

  it('only the server can add a qr_join customer; owners never pick it', () => {
    expect(OPT_IN_SOURCES).toContain('qr_join')
    expect(OWNER_OPT_IN_SOURCES).not.toContain('qr_join')
    expect([...OWNER_OPT_IN_SOURCES, 'qr_join'].sort()).toEqual([...OPT_IN_SOURCES].sort())
    expect(MIGRATION).toContain("current_user in ('anon', 'authenticated')")
    expect(MIGRATION).toContain('perform public.publishing_assert_server(p_secret);')
    expect(MIGRATION).toContain('on conflict (business_id, phone_e164) do nothing')
    const owner = { phone: '9822012345', name: 'Ramesh', consent: true }
    expect(contactInputSchema.safeParse({ ...owner, source: 'qr_join' }).success).toBe(false)
  })

  it('the join page is public; the limits are counted before saving', () => {
    expect(PUBLIC_ROUTES).toContain(JOIN_PATH)
    expect(Object.keys(JOIN_LIMITS).sort()).toEqual(['join_address', 'join_address_day', 'join_number', 'join_shop_day'])
    for (const { limit, windowSeconds } of Object.values(JOIN_LIMITS)) {
      expect(limit).toBeGreaterThan(0)
      expect(windowSeconds).toBeGreaterThan(0)
    }
    expect(RATE_LIMITS.join_link_new.limit).toBeGreaterThan(0)
  })
})

describe('join code and address', () => {
  it('reads hand-typed or scanned codes, refuses anything else', () => {
    expect(normalizeJoinCode(' abcd 2345 ')).toBe('ABCD2345')
    expect(normalizeJoinCode('ABCD2345')).toBe('ABCD2345')
    expect(normalizeJoinCode('ABCD234O')).toBeNull() // O is not in the alphabet
    expect(normalizeJoinCode('ABCD2341')).toBeNull() // nor is 1
    expect(normalizeJoinCode('ABCD234')).toBeNull()
    expect(normalizeJoinCode("ABCD2345'; --")).toBeNull()
    expect(normalizeJoinCode(null)).toBeNull()
  })

  it('builds the page address on the site', () => {
    expect(joinPageUrl('https://dukaansathi.co.in/', 'ABCD2345')).toBe(JOIN_URL)
    expect(joinPageUrl('https://dukaansathi.co.in', 'ABCD2345')).toBe(JOIN_URL)
  })
})

describe("the customer's yes", () => {
  it('accepts an Indian mobile and an optional name', () => {
    const ok = joinShopSchema.parse({ code: 'abcd2345', phone: '098220 12345', name: '  Ramesh   Patil ', website: '' })
    expect(ok).toEqual({ code: 'ABCD2345', phone: '+919822012345', name: 'Ramesh Patil', website: '' })
    expect(joinShopSchema.parse({ code: 'ABCD2345', phone: '+91 98220 12345' }).name).toBe('')
  })

  it('says which part is wrong', () => {
    const issue = (input: Record<string, string>) => joinShopSchema.safeParse({ code: 'ABCD2345', phone: '9822012345', ...input }).error?.issues[0]?.message
    expect(issue({ phone: '12345' })).toBe('bad_phone')
    expect(issue({ phone: '5822012345' })).toBe('bad_phone')
    expect(issue({ code: 'nope' })).toBe('invalid')
    expect(issue({ name: 'क'.repeat(JOIN_NAME_MAX + 1) })).toBe('bad_name')
    expect(issue({ name: 'क'.repeat(JOIN_NAME_MAX) })).toBeUndefined()
  })

  it('tidies names like the database', () => {
    expect(cleanJoinName('  a \n b  ')).toBe('a b')
    expect(cleanJoinName(undefined)).toBe('')
  })
})

describe('the QR opens the join page', () => {
  it('with a join code the QR is the page; without one it is still the WhatsApp message', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      const page = buildJoinCard(shop, t, language, JOIN_URL)!
      expect(page.joinPage).toBe(true)
      expect(page.link).toBe(JOIN_URL)
      expect(page.helpLine).toBe(t('ready.join.picture.helpPage'))
      const old = buildJoinCard(shop, t, language)!
      expect(old.joinPage).toBe(false)
      expect(old.link.startsWith('https://wa.me/919822012345?text=')).toBe(true)
    }
  })

  it('the QR stand uses the join page too', () => {
    const t = getTranslator('mr')
    const stand = buildQrStand({ ...shop, upi_id: null }, null, t, 'mr', JOIN_URL)
    expect(stand.blocks.find((block) => block.kind === 'join')?.link).toBe(JOIN_URL)
    const old = buildQrStand({ ...shop, upi_id: null }, null, t, 'mr')
    expect(old.blocks.find((block) => block.kind === 'join')?.link.startsWith('https://wa.me/')).toBe(true)
  })
})

describe('words', () => {
  const keys = Object.keys(en).filter((key) => key.startsWith('join.page.') || key.startsWith('ready.join.'))
  it('every join word is in English, Marathi and Hindi', () => {
    expect(keys.length).toBeGreaterThan(30)
    for (const dict of Object.values(LANGS)) for (const key of keys) expect((dict as Record<string, string>)[key], key).toBeTruthy()
    for (const dict of Object.values(LANGS)) expect((dict as Record<string, string>)['publishing.contacts.source.qr_join']).toBeTruthy()
  })

  it('the consent line names the shop and how to stop, in every language', () => {
    for (const [language, dict] of Object.entries(LANGS)) {
      const line = (dict as Record<string, string>)['join.page.consent']
      expect(line, language).toContain('{shop}')
      expect(line, language).toContain('STOP')
    }
  })

  it('Marathi and Hindi words use Western digits', () => {
    for (const dict of [mr, hi]) for (const key of keys) expect((dict as Record<string, string>)[key]).not.toMatch(/[०-९]/)
  })
})
