'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireOnboardedBusiness, requireUser } from '@/lib/auth/dal'
import { billingFailure } from '@/lib/billing/errors'
import { canBuyLiteSetup, canRenewWebsite } from '@/lib/billing/products'
import { isProductSlug, type ProductSlug } from '@/lib/config/billing'
import { getProduct, hasPaidFor } from '@/lib/data/billing'
import { getSetupState } from '@/lib/data/setup'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { claimReferralFromCookie } from '@/lib/services/referral'
import type { ActionResult } from '@/lib/validation/result'
import { getBillingProvider, getBillingProviderId } from '@/services/billing/provider'
import { MockBillingProvider, mockOrderEvent, productFromMockOrder } from '@/services/billing/providers/mock'
import type { OrderSession } from '@/services/billing/types'
import { processBillingWebhook } from '@/services/billing/webhook'

/*
 * One-time payments (Phase 10, Stage E): the Automatic setup fee and the yearly website charge. The browser
 * names only the product; the price, the shop and the owner come from the server and are written into the
 * provider's order. Nothing is marked paid here: the provider's signed "order.paid" webhook does that in the
 * database (billing_process_webhook), which checks the price and the shop again.
 */

/** Why this product cannot be bought by this shop right now (null = it can). Checked again by the database. */
async function orderRefusal(slug: ProductSlug): Promise<MessageKey | null> {
  const state = await getSetupState()
  if (!state) return 'errors.saveFailed'
  const path = state.setup?.setup_path ?? null
  if (slug === 'lite-setup') {
    return canBuyLiteSetup({ path, paidLite: await hasPaidFor('lite-setup') }) ? null : 'billing.order.alreadyPaid'
  }
  return canRenewWebsite({ path, site: state.website }) ? null : 'billing.order.notDue'
}

export type StartOrderResult = OrderSession & { productName: string; prefill: { email?: string; contact?: string } }

/** Create a provider order for a one-time product and return what the checkout needs. */
export async function startOrderCheckout(productSlug: unknown): Promise<ActionResult<StartOrderResult>> {
  const { business, profile } = await requireOnboardedBusiness()
  const user = await requireUser()
  if (!isProductSlug(productSlug)) return { ok: false, error: 'errors.validation' }
  if (!getBillingProviderId()) return { ok: false, error: 'billing.error.notConfigured' }
  const product = await getProduct(productSlug)
  if (!product) return { ok: false, error: 'errors.validation' }
  const refusal = await orderRefusal(productSlug)
  if (refusal) return { ok: false, error: refusal }
  // Competitor features stage 3: a shared link's code is recorded before the Automatic setup fee is paid (after paying it is too
  // late), so the shop that told this one gets its reward from the payment webhook.
  if (productSlug === 'lite-setup') await claimReferralFromCookie()

  try {
    const session = await getBillingProvider().createOrder({
      productSlug,
      pricePaise: product.price_paise, // authoritative price, from the database
      currency: product.currency,
      businessId: business.id,
      ownerId: user.id,
    })
    log.info('[billing] order started', { provider: session.provider, product: productSlug })
    return {
      ok: true,
      data: { ...session, productName: product.name, prefill: { email: user.email ?? undefined, contact: business.phone ?? profile?.phone ?? undefined } },
    }
  } catch (error) {
    return billingFailure(error, 'order failed')
  }
}

const confirmationSchema = z.object({
  paymentId: z.string().min(1).max(100),
  orderId: z.string().min(1).max(100),
  signature: z.string().regex(/^[0-9a-f]{64}$/i),
})

/**
 * Verify the checkout result server-side. A valid signature proves the payment came from the provider; the product
 * itself (Automatic setup, one more website year) is applied by the provider's webhook. The page then waits for it.
 */
export async function confirmOrderCheckout(input: unknown): Promise<ActionResult<{ verified: true }>> {
  await requireOnboardedBusiness()
  const parsed = confirmationSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'billing.error.verification' }
  const providerId = parsed.data.orderId.startsWith('mock_order_') ? 'mock' : getBillingProviderId()
  try {
    if (!getBillingProvider(providerId).verifyOrderCheckout(parsed.data)) {
      log.warn('[billing] order signature mismatch')
      return { ok: false, error: 'billing.error.verification' }
    }
  } catch (error) {
    return billingFailure(error, 'order verify failed')
  }
  revalidatePath('/dashboard', 'layout')
  return { ok: true, data: { verified: true }, message: 'billing.paymentVerified' }
}

const mockSchema = z.object({ orderId: z.string().max(100), outcome: z.enum(['success', 'failure']) })

/**
 * TEST PROVIDER ONLY (BILLING_PROVIDER=mock, never in production): plays the provider's checkout for a one-time
 * order. On success it sends a signed "order.paid" webhook through the normal processing path and returns a checkout
 * signature, exactly like Razorpay Checkout would.
 */
export async function completeMockOrder(input: unknown): Promise<ActionResult<{ paymentId: string; orderId: string; signature: string }>> {
  const { business } = await requireOnboardedBusiness()
  const user = await requireUser()
  if (getBillingProviderId() !== 'mock') return { ok: false, error: 'billing.error.notConfigured' }
  const parsed = mockSchema.safeParse(input)
  const productSlug = parsed.success ? productFromMockOrder(parsed.data.orderId) : null
  if (!parsed.success || !productSlug) return { ok: false, error: 'errors.validation' }
  if (parsed.data.outcome === 'failure') return { ok: false, error: 'billing.paymentFailed' }

  const product = await getProduct(productSlug)
  if (!product) return { ok: false, error: 'errors.validation' }
  const provider = getBillingProvider('mock') as MockBillingProvider
  const paymentId = `mock_pay_${globalThis.crypto.randomUUID().replaceAll('-', '')}`
  const body = mockOrderEvent({
    orderId: parsed.data.orderId,
    businessId: business.id,
    ownerId: user.id,
    productSlug,
    pricePaise: product.price_paise,
    paymentId,
  })
  const outcome = await processBillingWebhook({ provider: 'mock', eventId: `mock_evt_${globalThis.crypto.randomUUID()}`, rawBody: body, signature: provider.signWebhook(body) })
  if (outcome !== 'processed') return { ok: false, error: 'billing.error.provider' }
  return { ok: true, data: { paymentId, orderId: parsed.data.orderId, signature: provider.signOrderCheckout(parsed.data.orderId, paymentId) } }
}
