import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BILLING_INTERVALS, RAZORPAY_PERIODS, SUBSCRIPTION_TOTAL_COUNTS, isBillingInterval } from '@/lib/config/billing'
import { yearlyOffer } from '@/lib/billing/yearly'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { MockBillingProvider, intervalFromMockSubscription, mockSubscriptionEvent, mockSubscriptionId, planFromMockSubscription } from '@/services/billing/providers/mock'
import { RazorpayProvider } from '@/services/billing/providers/razorpay'

/*
 * Competitor features, stage 35 (report feature 30, owner's choice 2026-12-16): paid plans can be bought for a year,
 * 12 months for the price of 10. The yearly price is plan data; the webhook reads the interval from the notes our
 * server wrote; allowances stay monthly.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const MIGRATION = read('supabase/migrations/20261216180348_yearly_plans.sql')
const LANGS = { en, mr, hi } as const

describe('yearly prices are plan data', () => {
  it('the migration sets the owner-approved prices (10 x monthly)', () => {
    expect(MIGRATION).toContain("set yearly_price_paise = 199000 where slug = 'starter'")
    expect(MIGRATION).toContain("set yearly_price_paise = 499000 where slug = 'growth'")
    expect(MIGRATION).toContain("set yearly_price_paise = 999000 where slug = 'premium'")
  })

  it('the webhook reads the interval from the notes and compares the right price', () => {
    expect(MIGRATION).toContain("v_notes ->> 'billing_interval' = 'yearly'")
    expect(MIGRATION).toContain("when v_row.billing_interval = 'yearly' then v_plan.yearly_price_paise else v_plan.price_paise")
    expect(MIGRATION).toContain('revoke execute on function public.billing_apply_subscription_event(text, jsonb) from public, anon, authenticated')
  })

  it('the words come from the numbers', () => {
    expect(yearlyOffer({ price_paise: 19900, yearly_price_paise: 199000 })).toEqual({ yearlyPaise: 199000, savingsPaise: 39800, paidMonths: 10 })
    expect(yearlyOffer({ price_paise: 99900, yearly_price_paise: 999000 })).toEqual({ yearlyPaise: 999000, savingsPaise: 199800, paidMonths: 10 })
    // Not a whole number of months: only the saving is shown.
    expect(yearlyOffer({ price_paise: 19900, yearly_price_paise: 200000 })?.paidMonths).toBeNull()
    // Dearer than 12 months: no saving claimed.
    expect(yearlyOffer({ price_paise: 100, yearly_price_paise: 1300 })).toEqual({ yearlyPaise: 1300, savingsPaise: 0, paidMonths: null })
    expect(yearlyOffer({ price_paise: 19900, yearly_price_paise: null })).toBeNull()
    expect(yearlyOffer({ price_paise: 0, yearly_price_paise: 1000 })).toBeNull()
  })
})

describe('intervals', () => {
  it('monthly and yearly, ten years of cycles each, Razorpay periods', () => {
    expect([...BILLING_INTERVALS]).toEqual(['monthly', 'yearly'])
    expect(SUBSCRIPTION_TOTAL_COUNTS).toEqual({ monthly: 120, yearly: 10 })
    expect(RAZORPAY_PERIODS).toEqual({ monthly: 'monthly', yearly: 'yearly' })
    expect(isBillingInterval('yearly')).toBe(true)
    expect(isBillingInterval('weekly')).toBe(false)
    expect(isBillingInterval(undefined)).toBe(false)
  })
})

describe('Razorpay yearly plans (fake HTTP, no real API)', () => {
  const config = {
    keyId: 'rzp_test_key',
    keySecret: 'key_secret',
    planIds: { starter: 'plan_S', growth: 'plan_G', premium: 'plan_P' },
    yearlyPlanIds: { starter: 'plan_SY', growth: undefined, premium: 'plan_PY' },
  }
  const input = { planSlug: 'starter' as const, interval: 'yearly' as const, pricePaise: 199000, currency: 'INR', businessId: 'biz-1', ownerId: 'owner-1' }

  function fakeFetch(plan: unknown) {
    const calls: { url: string; init: RequestInit }[] = []
    const fetcher = async (url: string, init?: RequestInit) => {
      calls.push({ url, init: init! })
      return new Response(JSON.stringify(url.includes('/plans/') ? plan : { id: 'sub_year' }), { status: 200 })
    }
    return { calls, fetcher }
  }

  it('knows which plans can be sold yearly', () => {
    const provider = new RazorpayProvider(config)
    expect(provider.offersInterval('starter', 'yearly')).toBe(true)
    expect(provider.offersInterval('growth', 'yearly')).toBe(false)
    expect(provider.offersInterval('growth', 'monthly')).toBe(true)
    expect(new RazorpayProvider({ ...config, yearlyPlanIds: undefined }).offersInterval('starter', 'yearly')).toBe(false)
  })

  it('checks the yearly plan, then subscribes for 10 years with the interval in the notes', async () => {
    const { calls, fetcher } = fakeFetch({ id: 'plan_SY', period: 'yearly', interval: 1, item: { amount: 199000, currency: 'INR' } })
    const session = await new RazorpayProvider(config, fetcher).createSubscription(input)
    expect(session.subscriptionId).toBe('sub_year')
    expect(calls[0].url).toBe('https://api.razorpay.com/v1/plans/plan_SY')
    const body = JSON.parse(String(calls[1].init.body))
    expect(body).toMatchObject({ plan_id: 'plan_SY', total_count: 10, notes: { plan_slug: 'starter', billing_interval: 'yearly' } })
  })

  it('refuses a yearly plan with the wrong period or price, and a missing yearly plan', async () => {
    for (const plan of [
      { period: 'monthly', interval: 1, item: { amount: 199000, currency: 'INR' } },
      { period: 'yearly', interval: 1, item: { amount: 19900, currency: 'INR' } },
      { period: 'yearly', interval: 2, item: { amount: 199000, currency: 'INR' } },
    ]) {
      const { calls, fetcher } = fakeFetch(plan)
      await expect(new RazorpayProvider(config, fetcher).createSubscription(input)).rejects.toMatchObject({ code: 'plan_mismatch' })
      expect(calls).toHaveLength(1)
    }
    await expect(new RazorpayProvider(config).createSubscription({ ...input, planSlug: 'growth' })).rejects.toMatchObject({ code: 'not_configured' })
  })

  it('monthly subscriptions still say monthly in their notes', async () => {
    const { calls, fetcher } = fakeFetch({ id: 'plan_S', period: 'monthly', interval: 1, item: { amount: 19900, currency: 'INR' } })
    await new RazorpayProvider(config, fetcher).createSubscription({ ...input, interval: undefined, pricePaise: 19900 })
    expect(JSON.parse(String(calls[1].init.body))).toMatchObject({ plan_id: 'plan_S', total_count: 120, notes: { billing_interval: 'monthly' } })
  })
})

describe('test provider', () => {
  it('encodes the interval in the subscription id and the notes', async () => {
    const yearly = mockSubscriptionId('growth', 'yearly')
    const monthly = mockSubscriptionId('growth')
    expect(planFromMockSubscription(yearly)).toBe('growth')
    expect(intervalFromMockSubscription(yearly)).toBe('yearly')
    expect(intervalFromMockSubscription(monthly)).toBe('monthly')
    expect(intervalFromMockSubscription('mock_sub_free-yearly_' + '0'.repeat(32))).toBeNull()
    const session = await new MockBillingProvider('secret').createSubscription({ planSlug: 'premium', interval: 'yearly', pricePaise: 999000, currency: 'INR', businessId: 'b', ownerId: 'o' })
    expect(intervalFromMockSubscription(session.subscriptionId)).toBe('yearly')
    const body = JSON.parse(mockSubscriptionEvent({ event: 'subscription.activated', subscriptionId: yearly, status: 'active', businessId: 'b', ownerId: 'o', planSlug: 'growth', interval: 'yearly', periodStart: new Date(), periodEnd: new Date() }))
    expect(body.payload.subscription.entity.notes.billing_interval).toBe('yearly')
    const old = JSON.parse(mockSubscriptionEvent({ event: 'subscription.activated', subscriptionId: monthly, status: 'active', businessId: 'b', ownerId: 'o', planSlug: 'growth', periodStart: new Date(), periodEnd: new Date() }))
    expect(old.payload.subscription.entity.notes).not.toHaveProperty('billing_interval')
  })
})

describe('words', () => {
  const keys = [
    'billing.year',
    'billing.interval.label',
    'billing.interval.monthly',
    'billing.interval.yearly',
    'billing.yearly.deal',
    'billing.yearly.save',
    'billing.yearly.monthlyCredits',
    'billing.yearly.choose',
    'billing.yearly.soon',
    'billing.yearly.switchHint',
    'billing.yearly.activeHint',
    'billing.yearly.renewHint',
    'billing.freeMonthContinueYearly',
    'billing.freeMonthContinueYearlyHint',
    'billing.error.yearlyUnavailable',
    'billing.error.yearlyActive',
    'legal.refund.s6',
  ] as const

  it('every language has them, with the same placeholders and Western digits', () => {
    for (const [lang, dict] of Object.entries(LANGS)) {
      for (const key of keys) {
        const text = (dict as Record<string, string>)[key]
        expect(text, `${lang} ${key}`).toBeTruthy()
        expect([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), `${lang} ${key}`).toEqual([...en[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort())
        expect(text, `${lang} ${key}`).not.toMatch(/[०-९]/)
      }
    }
  })

  it('the policy pages and the terms mention yearly plans', () => {
    expect(read('app/refund-policy/page.tsx')).toContain("'legal.refund.s6'")
    expect(read('app/refund-policy/page.tsx')).toContain('A yearly payment is not refunded after that year has started')
    expect(read('app/terms/page.tsx')).toContain('once a year')
    expect(en['legal.terms.s4']).toContain('every year')
  })
})
