'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireOnboardedBusiness, requireUser } from '@/lib/auth/dal'
import { isBillingInterval, isFreeMonth, isPaidPlanSlug, isTrial, isUnpaidSubscription, planRank, type PaidPlanSlug } from '@/lib/config/billing'
import { getBillingOverview } from '@/lib/data/billing'
import { createClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/validation/result'
import { getBillingProvider, getBillingProviderId } from '@/services/billing/provider'
import { intervalFromMockSubscription, MockBillingProvider, mockSubscriptionEvent, planFromMockSubscription } from '@/services/billing/providers/mock'
import type { CheckoutSession } from '@/services/billing/types'
import { billingFailure } from '@/lib/billing/errors'
import { processBillingWebhook } from '@/services/billing/webhook'
import { log } from '@/lib/observability/log'

/*
 * Billing Server Actions. The client may only name a plan; price, currency, plan limits and
 * the business always come from the server. Payment success is never taken from the browser:
 * the checkout signature is verified here, and the plan is activated only by the provider's
 * signed webhook (processed in the database).
 */

export type StartCheckoutResult = CheckoutSession & { planName: string; prefill: { email?: string; contact?: string } }

/**
 * Create a provider subscription for a paid plan and return what the checkout needs. The client names only the plan
 * and monthly or yearly (competitor features stage 35); the yearly price is plan data and needs a provider plan.
 */
export async function startCheckout(planSlug: unknown, interval: unknown = 'monthly'): Promise<ActionResult<StartCheckoutResult>> {
  const { business, profile } = await requireOnboardedBusiness()
  const user = await requireUser()
  if (typeof planSlug !== 'string' || !isPaidPlanSlug(planSlug) || !isBillingInterval(interval)) return { ok: false, error: 'errors.validation' }
  if (!getBillingProviderId()) return { ok: false, error: 'billing.error.notConfigured' }

  const overview = await getBillingOverview()
  const plan = overview.plans.find((p) => p.slug === planSlug)
  if (!plan) return { ok: false, error: 'errors.validation' }
  const pricePaise = interval === 'yearly' ? plan.yearly_price_paise : plan.price_paise
  if (pricePaise == null || (interval === 'yearly' && !getBillingProvider().offersInterval(planSlug, 'yearly'))) {
    return { ok: false, error: 'billing.error.yearlyUnavailable' }
  }
  const current = overview.current
  const paid = Boolean(current && !isUnpaidSubscription(current))
  // A paid year is never cut short by a new checkout (the webhook would stop the old subscription at once).
  if (paid && current!.billing_interval === 'yearly') return { ok: false, error: 'billing.error.yearlyActive' }
  // Only upgrades (or a first paid plan). Downgrades: cancel, then choose after the period ends.
  // During the free Starter month (Stage E) the owner may choose to keep Starter: it starts when the free month ends,
  // so no free day is lost and nothing is charged before then (master prompt 8: "Paying uses the existing checkout").
  const freeMonth = isFreeMonth(current) ? current : null
  const continueStarter = Boolean(freeMonth && plan.slug === overview.currentPlan.slug)
  // A paid monthly plan may move to a year of the same plan (it replaces the monthly one, like an upgrade).
  const toYearly = paid && interval === 'yearly' && plan.slug === overview.currentPlan.slug
  // During a free trial any paid plan can be bought (the trial is not a payment; nothing to cancel).
  if (current && !continueStarter && !toYearly && !isTrial(current) && planRank(overview.currentPlan.slug) >= planRank(plan.slug)) {
    return { ok: false, error: overview.currentPlan.slug === plan.slug ? 'billing.error.alreadyOnPlan' : 'billing.error.downgrade' }
  }
  if (continueStarter && overview.continuing) return { ok: false, error: 'billing.error.alreadyOnPlan' }
  const startAt = continueStarter && freeMonth?.current_period_end ? new Date(freeMonth.current_period_end) : undefined

  try {
    const session = await getBillingProvider().createSubscription({
      planSlug: plan.slug as PaidPlanSlug,
      interval,
      pricePaise, // authoritative price for this interval, from the database
      currency: plan.currency,
      businessId: business.id,
      ownerId: user.id,
      startAt: startAt && startAt.getTime() > Date.now() + 60_000 ? startAt : undefined,
    })
    log.info('[billing] checkout started', { provider: session.provider, plan: plan.slug, interval, later: Boolean(startAt) })
    return {
      ok: true,
      data: {
        ...session,
        planName: plan.name,
        prefill: { email: user.email ?? undefined, contact: business.phone ?? profile?.phone ?? undefined },
      },
    }
  } catch (error) {
    return billingFailure(error, 'checkout failed')
  }
}

const confirmationSchema = z.object({
  paymentId: z.string().min(1).max(100),
  subscriptionId: z.string().min(1).max(100),
  signature: z.string().regex(/^[0-9a-f]{64}$/i),
})

/**
 * Verify the checkout result server-side. A valid signature proves the payment came from the
 * provider; the plan itself is activated by the provider's webhook (we only report progress).
 */
export async function confirmCheckout(input: unknown): Promise<ActionResult<{ verified: true }>> {
  await requireOnboardedBusiness()
  const parsed = confirmationSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'billing.error.verification' }
  const providerId = parsed.data.subscriptionId.startsWith('mock_sub_') ? 'mock' : getBillingProviderId()
  try {
    if (!getBillingProvider(providerId).verifyCheckout(parsed.data)) {
      log.warn('[billing] checkout signature mismatch')
      return { ok: false, error: 'billing.error.verification' }
    }
  } catch (error) {
    return billingFailure(error, 'verify failed')
  }
  revalidatePath('/dashboard/billing')
  return { ok: true, data: { verified: true }, message: 'billing.paymentVerified' }
}

/** Cancel the current paid plan at the end of the billing period. */
export async function cancelSubscription(): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const overview = await getBillingOverview()
  const sub = overview.current
  if (!sub || sub.cancel_at_period_end || isUnpaidSubscription(sub)) return { ok: false, error: 'billing.error.nothingToCancel' }
  try {
    await getBillingProvider(sub.provider as 'razorpay' | 'mock').cancelSubscription(sub.provider_subscription_id, { atCycleEnd: true })
  } catch (error) {
    return billingFailure(error, 'cancel failed')
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('billing_mark_cancel_requested', { p_subscription_id: sub.id })
  if (error) log.error('[billing] mark cancel failed', { code: error.code })
  revalidatePath('/dashboard/billing')
  return { ok: true, message: 'billing.cancelRequested' }
}

/**
 * Start the shop's one free trial of a paid plan (competitor feature list, stage 1). The client names only the
 * plan; the database decides everything else in billing_start_trial(): which plans have a trial and how long
 * (plan data), one trial per shop that never paid, a plain row with no payment provider. No card is asked for and
 * nothing is ever charged: when the trial ends the shop is back on Free unless the owner buys a plan.
 */
export async function startTrial(planSlug: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  if (typeof planSlug !== 'string' || !isPaidPlanSlug(planSlug)) return { ok: false, error: 'errors.validation' }
  const supabase = await createClient()
  const { error } = await supabase.rpc('billing_start_trial', { p_plan_slug: planSlug })
  if (error) {
    if (error.message.includes('billing:trial_used')) return { ok: false, error: 'billing.trial.used' }
    if (error.message.includes('billing:trial_not_offered')) return { ok: false, error: 'billing.trial.notOffered' }
    log.error('[billing] start trial', { code: error.code })
    return { ok: false, error: 'errors.generic' }
  }
  log.info('[billing] trial started', { plan: planSlug })
  revalidatePath('/dashboard', 'layout')
  return { ok: true, message: 'billing.trial.started' }
}

const mockSchema = z.object({ subscriptionId: z.string().max(100), outcome: z.enum(['success', 'failure']) })

/**
 * TEST PROVIDER ONLY (BILLING_PROVIDER=mock, never in production): plays the role of the
 * provider's checkout. On success it sends a signed activation webhook through the normal
 * processing path and returns a checkout signature, exactly like Razorpay Checkout would.
 */
export async function completeMockCheckout(
  input: unknown,
): Promise<ActionResult<{ paymentId: string; subscriptionId: string; signature: string }>> {
  const { business } = await requireOnboardedBusiness()
  const user = await requireUser()
  if (getBillingProviderId() !== 'mock') return { ok: false, error: 'billing.error.notConfigured' }
  const parsed = mockSchema.safeParse(input)
  const planSlug = parsed.success ? planFromMockSubscription(parsed.data.subscriptionId) : null
  const interval = parsed.success ? intervalFromMockSubscription(parsed.data.subscriptionId) : null
  if (!parsed.success || !planSlug || !interval) return { ok: false, error: 'errors.validation' }
  if (parsed.data.outcome === 'failure') return { ok: false, error: 'billing.paymentFailed' }

  const provider = getBillingProvider('mock') as MockBillingProvider
  const overview = await getBillingOverview()
  const plan = overview.plans.find((p) => p.slug === planSlug)!
  const paymentId = `mock_pay_${globalThis.crypto.randomUUID().replaceAll('-', '')}`
  const now = new Date()
  const end = new Date(now)
  end.setMonth(end.getMonth() + (interval === 'yearly' ? 12 : 1))
  // Keeping Starter during the free month: like Razorpay with start_at, the subscription is only authorised now
  // and becomes active (and is charged) when the free month ends.
  const later = isFreeMonth(overview.current) && overview.currentPlan.slug === planSlug
  const body = later
    ? mockSubscriptionEvent({
        event: 'subscription.authenticated',
        subscriptionId: parsed.data.subscriptionId,
        status: 'authenticated',
        businessId: business.id,
        ownerId: user.id,
        planSlug,
        interval,
        periodStart: null,
        periodEnd: null,
      })
    : mockSubscriptionEvent({
        event: 'subscription.activated',
        subscriptionId: parsed.data.subscriptionId,
        status: 'active',
        businessId: business.id,
        ownerId: user.id,
        planSlug,
        interval,
        periodStart: now,
        periodEnd: end,
        payment: { id: paymentId, amount: (interval === 'yearly' ? plan.yearly_price_paise : null) ?? plan.price_paise, status: 'captured' },
      })
  const eventId = `mock_evt_${globalThis.crypto.randomUUID()}`
  const outcome = await processBillingWebhook({ provider: 'mock', eventId, rawBody: body, signature: provider.signWebhook(body) })
  if (outcome !== 'processed') return { ok: false, error: 'billing.error.provider' }
  return { ok: true, data: { paymentId, subscriptionId: parsed.data.subscriptionId, signature: provider.signCheckout(paymentId, parsed.data.subscriptionId) } }
}
