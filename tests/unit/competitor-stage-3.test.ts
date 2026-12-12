import { describe, expect, it } from 'vitest'
import { CUSTOMER_BATCH_MAX, OFFER_MESSAGE_MAX } from '@/lib/config/customers'
import { DASHBOARD_NAV, liteTabFor, MORE_SECTIONS } from '@/lib/config/navigation'
import { READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import { normalizeReferralCode, REFERRAL_CLAIM_OUTCOMES, referralLink } from '@/lib/config/referral'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { canPickContacts, pickedCustomers } from '@/lib/customers/contacts'
import { appendPiece, messageKey, offerText, priceLines, whatsAppSendLink } from '@/lib/customers/offer'
import { getTranslator } from '@/lib/i18n'
import type { MeasureText, PosterOp } from '@/lib/media/poster-layout'
import { layoutUpiCard } from '@/lib/ready/layouts'
import { buildUpiCard } from '@/lib/ready/upi-card'
import { normalizeUpiId, payeeName, upiPayLink } from '@/lib/ready/upi'
import { qrMatrix } from '@/lib/setup/qr'
import { upiIdSchema } from '@/lib/validation/profile'
import { contactBatchSchema } from '@/lib/validation/publishing'
import { referralCodeSchema } from '@/lib/validation/referral'
import { orderLink } from '@/lib/website/content'

const measure: MeasureText = (text, size) => [...text].length * size * 0.5
const colors = { primary: '#1f4fd1', accent: '#f59e0b' }
const texts = (ops: PosterOp[]) => ops.flatMap((op) => (op.kind === 'text' ? op.lines : []))

describe('customers picked from the phone', () => {
  it('keeps the first real mobile of each contact, drops repeats and counts contacts without one', () => {
    const result = pickedCustomers([
      { name: ['  Ramesh   Patil '], tel: ['022 2345 6789', '98220 12345'] },
      { name: ['Ramesh again'], tel: ['+91 98220-12345'] },
      { name: ['No number'], tel: [] },
      { name: ['Landline only'], tel: ['12345'] },
      { tel: ['9876543210'] },
    ])
    expect(result.customers).toEqual([
      { name: 'Ramesh Patil', phone: '+919822012345' },
      // A contact saved without a name is shown under its number.
      { name: '+919876543210', phone: '+919876543210' },
    ])
    expect(result.skipped).toBe(2)
  })

  it('knows when the phone can open contacts', () => {
    expect(canPickContacts({ contacts: { select: () => Promise.resolve([]) } })).toBe(true)
    expect(canPickContacts({})).toBe(false)
    expect(canPickContacts(undefined)).toBe(false)
  })

  it('saves a batch only with the consent tick and valid numbers, at most CUSTOMER_BATCH_MAX at a time', () => {
    const one = { name: 'Ramesh', phone: '+919822012345' }
    expect(contactBatchSchema.safeParse({ customers: [one], optInSource: 'in_person', consent: true }).success).toBe(true)
    expect(contactBatchSchema.safeParse({ customers: [one], optInSource: 'in_person', consent: false }).success).toBe(false)
    expect(contactBatchSchema.safeParse({ customers: [{ ...one, phone: '123' }], optInSource: 'in_person', consent: true }).success).toBe(false)
    expect(contactBatchSchema.safeParse({ customers: [], optInSource: 'in_person', consent: true }).success).toBe(false)
    const many = Array.from({ length: CUSTOMER_BATCH_MAX + 1 }, (_, i) => ({ name: `C${i}`, phone: `+9198220${String(10000 + i)}` }))
    expect(contactBatchSchema.safeParse({ customers: many, optInSource: 'in_person', consent: true }).success).toBe(false)
    expect(contactBatchSchema.safeParse({ customers: [one], optInSource: 'bought_list', consent: true }).success).toBe(false)
  })
})

describe('offer message', () => {
  it('always ends with the stop line and is empty until the owner writes', () => {
    expect(offerText('  Diwali offer  ', 'Reply STOP.')).toBe('Diwali offer\n\nReply STOP.')
    expect(offerText('   ', 'Reply STOP.')).toBe('')
    expect(offerText('x'.repeat(OFFER_MESSAGE_MAX + 50), 'S').length).toBe(OFFER_MESSAGE_MAX + 3)
  })

  it('opens WhatsApp for one customer with the message', () => {
    expect(whatsAppSendLink('+91 98220 12345', 'नमस्कार & 10%')).toBe(`https://wa.me/919822012345?text=${encodeURIComponent('नमस्कार & 10%')}`)
  })

  it('lists only saved prices, in the owner order', () => {
    expect(priceLines([{ name: 'Rice', price: '₹60/kg' }, { name: 'Dal', price: null }, { name: ' Sugar ', price: ' ₹45 ' }], 'Today:')).toBe(
      'Today:\n• Rice: ₹60/kg\n• Sugar: ₹45',
    )
    expect(priceLines([{ name: 'Dal', price: '' }], 'Today:')).toBeNull()
  })

  it('adds a ready piece on a new line, within the limit', () => {
    expect(appendPiece('', ' Offer! ')).toBe('Offer!')
    expect(appendPiece('Hello  \n', 'Offer!')).toBe('Hello\n\nOffer!')
    expect(appendPiece('x'.repeat(OFFER_MESSAGE_MAX), 'more').length).toBe(OFFER_MESSAGE_MAX)
  })

  it('gives each message its own key', () => {
    expect(messageKey('a')).toBe(messageKey('a'))
    expect(messageKey('a')).not.toBe(messageKey('b'))
    expect(messageKey('')).toMatch(/^[0-9a-z]+$/)
  })

  it('writes the ready pieces and the stop line in every language', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      expect(t('customers.send.optOutLine')).toContain('STOP')
      expect(t('customers.send.piece.offer', { shop: 'Shree Ganesh' })).toContain('Shree Ganesh')
      expect(t('customers.send.piece.website', { url: 'https://x.dukaansathi.co.in' })).toContain('https://x.dukaansathi.co.in')
    }
  })
})

describe('website order button', () => {
  it('opens WhatsApp to the shop with the item in the message', () => {
    expect(orderLink('+91 98220 12345', 'I want: Rice')).toBe(`https://wa.me/919822012345?text=${encodeURIComponent('I want: Rice')}`)
    expect(orderLink(null, 'x')).toBeNull()
  })

  it('names the item and the shop in every language', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const message = getTranslator(language)('site.orderMessage', { item: 'तांदूळ', shop: 'श्री गणेश' })
      expect(message).toContain('तांदूळ')
      expect(message).toContain('श्री गणेश')
    }
  })
})

describe('UPI payment QR', () => {
  it('accepts only name@bank UPI IDs, tidied', () => {
    expect(normalizeUpiId(' 98220 12345@YBL ')).toBe('9822012345@ybl')
    expect(normalizeUpiId('shree.ganesh-kirana@okaxis')).toBe('shree.ganesh-kirana@okaxis')
    expect(normalizeUpiId('9822012345')).toBeNull()
    expect(normalizeUpiId('@ybl')).toBeNull()
    expect(normalizeUpiId('a@1bank')).toBeNull()
    expect(normalizeUpiId(`${'a'.repeat(70)}@ybl`)).toBeNull()
  })

  it('saves an empty box as removing the ID and refuses anything else', () => {
    expect(upiIdSchema.parse({ upiId: ' Shop@YBL ' })).toEqual({ upiId: 'shop@ybl' })
    expect(upiIdSchema.parse({ upiId: '' })).toEqual({ upiId: '' })
    expect(upiIdSchema.safeParse({ upiId: 'not an id' }).success).toBe(false)
  })

  it('makes a plain UPI pay link with no amount and a Latin payee name', () => {
    expect(payeeName('श्री गणेश किराणा')).toBe('')
    expect(payeeName('Shree Ganesh Kirana & Sons')).toBe('Shree Ganesh Kirana Sons')
    expect(upiPayLink('shop@ybl', 'Shree Ganesh')).toBe('upi://pay?pa=shop@ybl&pn=Shree%20Ganesh&cu=INR')
    expect(upiPayLink('shop@ybl', 'श्री गणेश')).toBe('upi://pay?pa=shop@ybl&cu=INR')
    expect(upiPayLink('shop@ybl', 'Shop')).not.toContain('am=')
  })

  it('draws the shop name, the title, the QR, the UPI ID and the apps line inside the picture', () => {
    const card = buildUpiCard(
      { business_name: 'श्री गणेश किराणा', phone: '+919822012345', village: 'Shirur', taluka: null, district: 'Pune' },
      'shop@ybl',
      getTranslator('mr'),
      'mr',
    )
    expect(card.title).toBe(getTranslator('mr')('ready.upi.picture.title'))
    const result = layoutUpiCard({ width: 1080, height: 1350, ...card, qr: qrMatrix(upiPayLink(card.upiId, card.shopName)), colors, hasLogo: true, measure })
    const words = texts(result.ops)
    for (const line of [card.shopName, card.title, card.upiId, card.appsLine]) expect(words.join(' ')).toContain(line)
    expect(result.ops.some((op) => op.kind === 'logo')).toBe(true)
    for (const op of result.ops) {
      if (op.kind === 'rect') {
        expect(op.x).toBeGreaterThanOrEqual(0)
        expect(op.x + op.w).toBeLessThanOrEqual(1080 + 0.01)
        expect(op.y + op.h).toBeLessThanOrEqual(1350 + 0.01)
      }
    }
  })

  it('is a ready picture tool at its own page', () => {
    expect(READY_TOOLS).toContain('upi')
    expect(readyToolPath('upi')).toBe('/dashboard/ready/upi')
  })
})

describe('referral', () => {
  it('accepts 6-letter codes without 0, O, 1 and I, tidied', () => {
    expect(normalizeReferralCode(' k7p 2qx ')).toBe('K7P2QX')
    expect(normalizeReferralCode('K7P2Q')).toBeNull()
    expect(normalizeReferralCode('K7P2Q0')).toBeNull()
    expect(normalizeReferralCode('KIP2QX')).toBeNull()
    expect(normalizeReferralCode(null)).toBeNull()
    expect(referralCodeSchema.parse({ code: 'k7p2qx' })).toEqual({ code: 'K7P2QX' })
    expect(referralCodeSchema.safeParse({ code: 'nope' }).success).toBe(false)
  })

  it('shares a public /r/<code> link that opens sign-up', () => {
    expect(referralLink('K7P2QX')).toMatch(/\/r\/K7P2QX$/)
    expect(PUBLIC_ROUTES).toContain('/r')
  })

  it('has a message for every answer of the database', () => {
    expect(REFERRAL_CLAIM_OUTCOMES).toEqual(['claimed', 'already', 'own', 'invalid', 'too_late', 'no_shop'])
  })

  it('never puts a number in the words: the amount, the limit and the days come from the database', () => {
    for (const language of ['en', 'mr', 'hi'] as const) {
      const t = getTranslator(language)
      expect(t('refer.ruleReward', { credits: 20, price: '₹1,049' })).toContain('20')
      expect(t('refer.ruleLimit', { max: 5 })).toContain('5')
      expect(t('refer.ruleMonth', { days: 10 })).toContain('10')
    }
  })
})

describe('navigation', () => {
  it('lists customers and the referral page on My Dukaan in both modes', () => {
    for (const href of ['/dashboard/customers', '/dashboard/refer']) {
      expect(DASHBOARD_NAV.map((item) => item.href)).toContain(href)
      expect(MORE_SECTIONS.map((item) => item.href)).toContain(href)
      expect(liteTabFor(href)).toBe('/dashboard/my-dukaan')
    }
    expect(liteTabFor('/dashboard/customers/send')).toBe('/dashboard/my-dukaan')
  })
})
