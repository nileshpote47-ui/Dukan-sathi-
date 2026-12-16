import { isPaidPlanSlug, isProductSlug, type BillingInterval, type PaidPlanSlug, type ProductSlug } from '@/lib/config/billing'
import { hmacHex, signatureMatches } from '../signature'
import {
  BillingError,
  type BillingProvider,
  type CheckoutConfirmation,
  type CheckoutSession,
  type CreateOrderInput,
  type CreateSubscriptionInput,
  type OrderConfirmation,
  type OrderSession,
} from '../types'

/**
 * Test payment provider (BILLING_PROVIDER=mock; refused in production). No network, no money.
 * It produces Razorpay-shaped events signed with BILLING_MOCK_WEBHOOK_SECRET, which go through
 * the SAME webhook processing as real ones — the database verifies them with the Vault secret
 * 'mock_webhook_secret', which exists only while automated tests run.
 */

/** mock_sub_<plan>_<random> (monthly) or mock_sub_<plan>-yearly_<random> (competitor features stage 35). */
export const mockSubscriptionId = (planSlug: PaidPlanSlug, interval: BillingInterval = 'monthly') =>
  `mock_sub_${planSlug}${interval === 'yearly' ? '-yearly' : ''}_${globalThis.crypto.randomUUID().replaceAll('-', '')}`

/** Plan encoded in a mock subscription id. */
export function planFromMockSubscription(subscriptionId: string): PaidPlanSlug | null {
  const slug = /^mock_sub_([a-z]+)(?:-yearly)?_[0-9a-f]{32}$/.exec(subscriptionId)?.[1]
  return slug && isPaidPlanSlug(slug) ? slug : null
}

/** Interval encoded in a mock subscription id (null when the id is not a mock subscription). */
export function intervalFromMockSubscription(subscriptionId: string): BillingInterval | null {
  if (!planFromMockSubscription(subscriptionId)) return null
  return /^mock_sub_[a-z]+-yearly_/.test(subscriptionId) ? 'yearly' : 'monthly'
}

export const mockOrderId = (productSlug: ProductSlug) => `mock_order_${productSlug}_${globalThis.crypto.randomUUID().replaceAll('-', '')}`

/** Product encoded in a mock order id (mock_order_<product>_<random>). */
export function productFromMockOrder(orderId: string): ProductSlug | null {
  const slug = /^mock_order_([a-z-]+)_[0-9a-f]{32}$/.exec(orderId)?.[1]
  return slug && isProductSlug(slug) ? slug : null
}

export class MockBillingProvider implements BillingProvider {
  readonly id = 'mock' as const
  readonly cancelled: { subscriptionId: string; atCycleEnd: boolean }[] = []

  constructor(private readonly secret: string) {
    if (!secret) throw new BillingError('not_configured', 'BILLING_MOCK_WEBHOOK_SECRET is not set')
  }

  /** The test provider sells every plan monthly and yearly (the yearly price still comes from the database). */
  offersInterval(): boolean {
    return true
  }

  async createSubscription(input: CreateSubscriptionInput): Promise<CheckoutSession> {
    return { provider: 'mock', subscriptionId: mockSubscriptionId(input.planSlug, input.interval) }
  }

  /** The mock "checkout" signs like Razorpay does, with the mock secret. */
  signCheckout(paymentId: string, subscriptionId: string): string {
    return hmacHex(`${paymentId}|${subscriptionId}`, this.secret)
  }

  verifyCheckout({ paymentId, subscriptionId, signature }: CheckoutConfirmation): boolean {
    return signatureMatches(this.signCheckout(paymentId, subscriptionId), signature)
  }

  async createOrder(input: CreateOrderInput): Promise<OrderSession> {
    return { provider: 'mock', orderId: mockOrderId(input.productSlug), amountPaise: input.pricePaise, currency: input.currency }
  }

  /** The mock "checkout" of an order signs like Razorpay does (order id first), with the mock secret. */
  signOrderCheckout(orderId: string, paymentId: string): string {
    return hmacHex(`${orderId}|${paymentId}`, this.secret)
  }

  verifyOrderCheckout({ paymentId, orderId, signature }: OrderConfirmation): boolean {
    return signatureMatches(this.signOrderCheckout(orderId, paymentId), signature)
  }

  async cancelSubscription(subscriptionId: string, options: { atCycleEnd: boolean }): Promise<void> {
    this.cancelled.push({ subscriptionId, atCycleEnd: options.atCycleEnd })
  }

  signWebhook(rawBody: string): string {
    return hmacHex(rawBody, this.secret)
  }

  verifyWebhookSignature(rawBody: string, signature: string | null): boolean | null {
    return signatureMatches(this.signWebhook(rawBody), signature)
  }
}

/** A Razorpay-shaped subscription event (see https://razorpay.com/docs/webhooks/subscriptions/). */
export function mockSubscriptionEvent(input: {
  event: 'subscription.authenticated' | 'subscription.activated' | 'subscription.charged' | 'subscription.pending' | 'subscription.cancelled' | 'subscription.completed'
  subscriptionId: string
  status: 'authenticated' | 'active' | 'pending' | 'cancelled' | 'completed'
  businessId: string
  ownerId: string
  planSlug: PaidPlanSlug
  /** Written into the notes like our Razorpay subscriptions (stage 35); omitted = an older subscription without it. */
  interval?: BillingInterval
  /** Null for an authenticated subscription that starts later (start_at): no period yet. */
  periodStart: Date | null
  periodEnd: Date | null
  payment?: { id: string; amount: number; status: 'captured' | 'failed'; error?: string }
  at?: Date
}): string {
  const epoch = (d: Date) => Math.floor(d.getTime() / 1000)
  const created = epoch(input.at ?? new Date())
  return JSON.stringify({
    entity: 'event',
    event: input.event,
    contains: input.payment ? ['subscription', 'payment'] : ['subscription'],
    payload: {
      subscription: {
        entity: {
          id: input.subscriptionId,
          entity: 'subscription',
          status: input.status,
          current_start: input.periodStart ? epoch(input.periodStart) : null,
          current_end: input.periodEnd ? epoch(input.periodEnd) : null,
          notes: {
            business_id: input.businessId,
            owner_id: input.ownerId,
            plan_slug: input.planSlug,
            ...(input.interval && { billing_interval: input.interval }),
          },
        },
      },
      ...(input.payment && {
        payment: {
          entity: {
            id: input.payment.id,
            entity: 'payment',
            amount: input.payment.amount,
            currency: 'INR',
            status: input.payment.status,
            error_description: input.payment.error ?? null,
            created_at: created,
          },
        },
      }),
    },
    created_at: created,
  })
}

/** A Razorpay-shaped "order.paid" event (see https://razorpay.com/docs/webhooks/payloads/orders/). */
export function mockOrderEvent(input: {
  orderId: string
  businessId: string
  ownerId: string
  productSlug: ProductSlug
  pricePaise: number
  /** What was actually paid (defaults to the price). */
  amountPaid?: number
  paymentId: string
  at?: Date
}): string {
  const created = Math.floor((input.at ?? new Date()).getTime() / 1000)
  const paid = input.amountPaid ?? input.pricePaise
  return JSON.stringify({
    entity: 'event',
    event: 'order.paid',
    contains: ['payment', 'order'],
    payload: {
      payment: {
        entity: { id: input.paymentId, entity: 'payment', amount: paid, currency: 'INR', status: 'captured', order_id: input.orderId, created_at: created },
      },
      order: {
        entity: {
          id: input.orderId,
          entity: 'order',
          amount: input.pricePaise,
          amount_paid: paid,
          amount_due: Math.max(0, input.pricePaise - paid),
          currency: 'INR',
          status: paid >= input.pricePaise ? 'paid' : 'attempted',
          notes: { business_id: input.businessId, owner_id: input.ownerId, product_slug: input.productSlug, price_paise: String(input.pricePaise) },
          created_at: created,
        },
      },
    },
    created_at: created,
  })
}
