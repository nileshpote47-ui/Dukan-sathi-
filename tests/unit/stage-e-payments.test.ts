import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canBuyLiteSetup,
  canRenewWebsite,
  freeMonthReminder,
  istDaysUntil,
  isWebsiteClosed,
  websiteReminder,
  websiteYear,
} from '@/lib/billing/products'
import { displayState, isEntitling, type SubscriptionLike } from '@/lib/billing/state'
import { isFreeMonth, isProductSlug, isUnpaidSubscription } from '@/lib/config/billing'
import { summarizeSetup, type SetupFacts } from '@/lib/setup/status'
import { MockBillingProvider, mockOrderEvent, productFromMockOrder } from '@/services/billing/providers/mock'
import { RazorpayProvider } from '@/services/billing/providers/razorpay'
import { getDomainProvider, getDomainProviderId } from '@/services/domains/provider'
import { MockDomainProvider } from '@/services/domains/providers/mock'
import { normalizeDomain } from '@/services/domains/names'

/*
 * Phase 10, Stage E: one-time payments (Lite fee, yearly website charge), the website's paid year, the free Starter
 * month and the domain interface. The database checks the same rules again (supabase/tests/database/lite_payment.test.sql).
 */

afterEach(() => vi.unstubAllEnvs())

const DAY = 24 * 60 * 60 * 1000
// 2026-12-11 12:00 IST.
const NOW = new Date('2026-12-11T06:30:00Z')
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY).toISOString()

describe('one-time products', () => {
  it('knows only its two products', () => {
    expect(isProductSlug('lite-setup')).toBe(true)
    expect(isProductSlug('website-yearly')).toBe(true)
    expect(isProductSlug('domain')).toBe(false)
    expect(isProductSlug(undefined)).toBe(false)
  })

  it('the Lite fee is paid once, by a shop not on the Automatic path', () => {
    expect(canBuyLiteSetup({ path: null, paidLite: false })).toBe(true)
    expect(canBuyLiteSetup({ path: 'MANUAL', paidLite: false })).toBe(true)
    expect(canBuyLiteSetup({ path: 'AUTOMATIC', paidLite: false })).toBe(false)
    expect(canBuyLiteSetup({ path: 'MANUAL', paidLite: true })).toBe(false)
  })
})

describe('website paid year (starts when it first goes public)', () => {
  it('counts IST calendar days', () => {
    expect(istDaysUntil(NOW.toISOString(), NOW)).toBe(0)
    // 23:59 IST the same day is still "today".
    expect(istDaysUntil('2026-12-11T18:29:00Z', NOW)).toBe(0)
    expect(istDaysUntil('2026-12-11T18:31:00Z', NOW)).toBe(1)
    expect(istDaysUntil(inDays(-1), NOW)).toBe(-1)
  })

  it('is not started for drafts, running while paid, closed after the end or when the server closed it', () => {
    expect(websiteYear(null, NOW)).toEqual({ kind: 'not_started' })
    expect(websiteYear({ status: 'DRAFT', paid_until: null }, NOW)).toEqual({ kind: 'not_started' })
    expect(websiteYear({ status: 'PUBLISHED', paid_until: inDays(40) }, NOW)).toMatchObject({ kind: 'running', daysLeft: 40 })
    expect(websiteYear({ status: 'PUBLISHED', paid_until: inDays(-0.01) }, NOW)).toMatchObject({ kind: 'closed' })
    expect(websiteYear({ status: 'CLOSED', paid_until: inDays(100) }, NOW)).toMatchObject({ kind: 'closed' })
    expect(isWebsiteClosed({ status: 'PUBLISHED', paid_until: inDays(-3) }, NOW)).toBe(true)
    expect(isWebsiteClosed({ status: 'PUBLISHED', paid_until: inDays(3) }, NOW)).toBe(false)
  })

  it('can be renewed (₹199) only on the Automatic path, from 30 days before the end, or after it ended', () => {
    const site = (days: number) => ({ status: 'PUBLISHED', paid_until: inDays(days) })
    expect(canRenewWebsite({ path: 'AUTOMATIC', site: site(31) }, NOW)).toBe(false)
    expect(canRenewWebsite({ path: 'AUTOMATIC', site: site(30) }, NOW)).toBe(true)
    expect(canRenewWebsite({ path: 'AUTOMATIC', site: site(-5) }, NOW)).toBe(true)
    expect(canRenewWebsite({ path: 'MANUAL', site: site(5) }, NOW)).toBe(false)
    expect(canRenewWebsite({ path: 'AUTOMATIC', site: { status: 'DRAFT', paid_until: null } }, NOW)).toBe(false)
    expect(canRenewWebsite({ path: 'AUTOMATIC', site: null }, NOW)).toBe(false)
  })

  it('reminds 30, 15, 7, 1 days before and on the last day', () => {
    const at = (days: number) => websiteReminder({ status: 'PUBLISHED', paid_until: inDays(days) }, NOW)
    expect(at(45)).toBeNull()
    expect(at(30)).toEqual({ daysLeft: 30, stage: 30, urgent: false })
    expect(at(20)).toEqual({ daysLeft: 20, stage: 30, urgent: false })
    expect(at(15)).toMatchObject({ stage: 15 })
    expect(at(7)).toEqual({ daysLeft: 7, stage: 7, urgent: true })
    expect(at(1)).toMatchObject({ stage: 1, urgent: true })
    expect(websiteReminder({ status: 'PUBLISHED', paid_until: '2026-12-11T17:00:00Z' }, NOW)).toEqual({ daysLeft: 0, stage: 0, urgent: true })
    // After the end the website is closed: the closed card shows instead of a reminder.
    expect(at(-2)).toBeNull()
    expect(websiteReminder({ status: 'DRAFT', paid_until: null }, NOW)).toBeNull()
  })

  it('counts an ended paid year as "needs attention" in the setup journey', () => {
    const facts = (paidUntil: string | null): SetupFacts => ({
      profileDone: true,
      setup: { setup_path: 'AUTOMATIC', later_steps: [], google_submitted_at: null, google_review_url: null, completed_at: null },
      website: { status: 'PUBLISHED', approved_at: inDays(-400), paid_until: paidUntil },
      googleMapsUrl: null,
      accounts: [],
    })
    const website = (paidUntil: string | null) => summarizeSetup(facts(paidUntil), NOW).steps.find((s) => s.step === 'WEBSITE')
    expect(website(inDays(10))).toMatchObject({ status: 'DONE' })
    expect(website(inDays(-1))).toMatchObject({ status: 'NEEDS_ATTENTION', detail: 'closed' })
  })
})

describe('free Starter month', () => {
  const freeMonth = (over: Partial<SubscriptionLike> = {}): SubscriptionLike => ({
    status: 'ACTIVE',
    provider: 'free_month',
    current_period_start: inDays(-20),
    current_period_end: inDays(10),
    cancel_at_period_end: true,
    created_at: inDays(-20),
    ...over,
  })

  it('is never sent to Razorpay and ends exactly at its end (no grace day)', () => {
    expect(isFreeMonth({ provider: 'free_month' })).toBe(true)
    expect(isUnpaidSubscription({ provider: 'free_month' })).toBe(true)
    expect(isUnpaidSubscription({ provider: 'complimentary' })).toBe(true)
    expect(isUnpaidSubscription({ provider: 'razorpay' })).toBe(false)
    expect(isEntitling(freeMonth(), NOW.getTime())).toBe(true)
    expect(isEntitling(freeMonth({ current_period_end: inDays(-0.1) }), NOW.getTime())).toBe(false)
    // A paid plan keeps one grace day for the renewal webhook.
    expect(isEntitling(freeMonth({ provider: 'razorpay', current_period_end: inDays(-0.1) }), NOW.getTime())).toBe(true)
    expect(displayState(freeMonth(), freeMonth(), NOW.getTime())).toBe('free_month')
  })

  it('reminds 7, 3 and 1 day before it ends', () => {
    expect(freeMonthReminder(inDays(10), NOW)).toBeNull()
    expect(freeMonthReminder(inDays(7), NOW)).toEqual({ daysLeft: 7, stage: 7, urgent: false })
    expect(freeMonthReminder(inDays(3), NOW)).toMatchObject({ stage: 3 })
    expect(freeMonthReminder(inDays(1), NOW)).toEqual({ daysLeft: 1, stage: 1, urgent: true })
    expect(freeMonthReminder('2026-12-11T17:00:00Z', NOW)).toMatchObject({ daysLeft: 0, stage: 1 })
    expect(freeMonthReminder(inDays(-1), NOW)).toBeNull()
    expect(freeMonthReminder(null, NOW)).toBeNull()
  })
})

describe('Razorpay orders (fake HTTP, no real API)', () => {
  const config = { keyId: 'rzp_test_key', keySecret: 'key_secret', webhookSecret: 'hook_secret', planIds: { starter: undefined, growth: undefined, premium: undefined } }
  const input = { productSlug: 'lite-setup' as const, pricePaise: 104900, currency: 'INR', businessId: 'biz-1', ownerId: 'owner-1' }

  function fakeFetch(order: unknown) {
    const calls: { url: string; init: RequestInit }[] = []
    const fetcher = async (url: string, init?: RequestInit) => {
      calls.push({ url, init: init! })
      return new Response(JSON.stringify(order), { status: 200 })
    }
    return { calls, fetcher }
  }

  it('creates an order with the server price and our notes (strings)', async () => {
    const { calls, fetcher } = fakeFetch({ id: 'order_1', amount: 104900, currency: 'INR' })
    const session = await new RazorpayProvider(config, fetcher).createOrder(input)
    expect(session).toEqual({ provider: 'razorpay', orderId: 'order_1', amountPaise: 104900, currency: 'INR', keyId: 'rzp_test_key' })
    expect(calls[0].url).toBe('https://api.razorpay.com/v1/orders')
    const body = JSON.parse(String(calls[0].init.body))
    expect(body).toMatchObject({ amount: 104900, currency: 'INR', notes: { business_id: 'biz-1', owner_id: 'owner-1', product_slug: 'lite-setup', price_paise: '104900' } })
    expect(body.receipt).toMatch(/^ds_lite-setup_\d+$/)
    expect(body.receipt.length).toBeLessThanOrEqual(40)
  })

  it('refuses an order whose amount or currency differs', async () => {
    await expect(new RazorpayProvider(config, fakeFetch({ id: 'o', amount: 100, currency: 'INR' }).fetcher).createOrder(input)).rejects.toMatchObject({ code: 'plan_mismatch' })
    await expect(new RazorpayProvider(config, fakeFetch({ id: 'o', amount: 104900, currency: 'USD' }).fetcher).createOrder(input)).rejects.toMatchObject({ code: 'plan_mismatch' })
  })

  it('verifies the checkout signature as HMAC(order_id|payment_id)', () => {
    const provider = new RazorpayProvider(config)
    const signature = createHmac('sha256', 'key_secret').update('order_1|pay_1').digest('hex')
    expect(provider.verifyOrderCheckout({ orderId: 'order_1', paymentId: 'pay_1', signature })).toBe(true)
    expect(provider.verifyOrderCheckout({ orderId: 'order_2', paymentId: 'pay_1', signature })).toBe(false)
    // The subscription form (payment|subscription) must not pass as an order signature.
    const swapped = createHmac('sha256', 'key_secret').update('pay_1|order_1').digest('hex')
    expect(provider.verifyOrderCheckout({ orderId: 'order_1', paymentId: 'pay_1', signature: swapped })).toBe(false)
  })
})

describe('mock orders (tests only)', () => {
  it('tags order ids with the product and signs like Razorpay', async () => {
    const provider = new MockBillingProvider('mock-secret')
    const session = await provider.createOrder({ productSlug: 'website-yearly', pricePaise: 19900, currency: 'INR', businessId: 'b', ownerId: 'o' })
    expect(session).toMatchObject({ provider: 'mock', amountPaise: 19900, currency: 'INR' })
    expect(productFromMockOrder(session.orderId)).toBe('website-yearly')
    expect(productFromMockOrder('mock_order_domain_' + 'a'.repeat(32))).toBeNull()
    expect(productFromMockOrder('order_real')).toBeNull()
    const signature = provider.signOrderCheckout(session.orderId, 'pay_1')
    expect(provider.verifyOrderCheckout({ orderId: session.orderId, paymentId: 'pay_1', signature })).toBe(true)
    expect(provider.verifyOrderCheckout({ orderId: session.orderId, paymentId: 'pay_2', signature })).toBe(false)
  })

  it('builds a Razorpay-shaped order.paid event (paid only when fully paid)', () => {
    const event = (amountPaid?: number) =>
      JSON.parse(
        mockOrderEvent({ orderId: 'mock_order_x', businessId: 'b', ownerId: 'o', productSlug: 'lite-setup', pricePaise: 104900, amountPaid, paymentId: 'pay_1', at: NOW }),
      )
    const full = event()
    expect(full.event).toBe('order.paid')
    expect(full.payload.order.entity).toMatchObject({ id: 'mock_order_x', amount: 104900, amount_paid: 104900, status: 'paid', notes: { product_slug: 'lite-setup', price_paise: '104900' } })
    expect(full.payload.payment.entity).toMatchObject({ id: 'pay_1', amount: 104900, status: 'captured', order_id: 'mock_order_x' })
    expect(event(100).payload.order.entity).toMatchObject({ amount_paid: 100, amount_due: 104800, status: 'attempted' })
  })
})

describe('domains (interface only; no registrar connected yet)', () => {
  it('normalizes and checks names', () => {
    expect(normalizeDomain(' ShreeGanesh.IN ')).toBe('shreeganesh.in')
    expect(normalizeDomain('shree-ganesh.co.in')).toBe('shree-ganesh.co.in')
    expect(normalizeDomain('shop.example')).toBeNull()
    expect(normalizeDomain('-bad.in')).toBeNull()
    expect(normalizeDomain('a--b.in')).toBeNull()
    expect(normalizeDomain('sub.shop.in')).toBeNull()
    expect(normalizeDomain('श्री.in')).toBeNull()
  })

  it('mock: availability with first-year and renewal prices, owner-name registration with privacy, renew, transfer code, DNS', async () => {
    const provider = new MockDomainProvider(() => NOW)
    expect(await provider.checkAvailability('taken-shop.in')).toEqual({ domain: 'taken-shop.in', available: false, price: null })
    const free = await provider.checkAvailability('shreeganesh.in')
    expect(free.available).toBe(true)
    expect(free.price!.renewalPaise).toBeGreaterThan(free.price!.firstYearPaise)
    const owner = { name: 'Test Owner', email: null, phone: '+919999999999', city: null, state: null, country: 'IN' as const }
    const reg = await provider.register({ domain: 'shreeganesh.in', years: 1, owner })
    expect(reg).toMatchObject({ domain: 'shreeganesh.in', privacy: true, expiresAt: '2027-12-11T06:30:00.000Z' })
    await expect(provider.register({ domain: 'shreeganesh.in', years: 1, owner })).rejects.toMatchObject({ code: 'unavailable' })
    await expect(provider.register({ domain: 'other.in', years: 0, owner })).rejects.toMatchObject({ code: 'invalid_domain' })
    expect((await provider.renew({ providerDomainId: reg.providerDomainId, years: 1 })).expiresAt).toBe('2028-12-11T06:30:00.000Z')
    expect(await provider.transferCode(reg.providerDomainId)).toMatch(/^MOCK-/)
    await expect(provider.setDns({ providerDomainId: reg.providerDomainId, records: [{ type: 'CNAME', name: 'www', value: 'cname.vercel-dns.com' }] })).resolves.toBeUndefined()
    await expect(provider.checkAvailability('not a domain')).rejects.toMatchObject({ code: 'invalid_domain' })
  })

  it('is off unless DOMAIN_PROVIDER=mock outside production', () => {
    vi.stubEnv('DOMAIN_PROVIDER', '')
    vi.stubEnv('VERCEL_ENV', '')
    expect(getDomainProviderId()).toBeNull()
    expect(getDomainProvider()).toBeNull()
    vi.stubEnv('DOMAIN_PROVIDER', 'mock')
    expect(getDomainProviderId()).toBe('mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getDomainProviderId()).toBeNull()
  })
})
