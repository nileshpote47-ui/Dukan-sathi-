import { BILLING_API_TIMEOUT_MS, CHECKOUT_EXPIRY_SECONDS, RAZORPAY_PERIODS, SUBSCRIPTION_TOTAL_COUNTS, type BillingInterval, type PaidPlanSlug } from '@/lib/config/billing'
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
 * Razorpay Subscriptions (https://razorpay.com/docs/payments/subscriptions/), REST API with
 * Basic auth (key id : key secret), no SDK. Everything Razorpay-specific stays in this file.
 *   POST /v1/subscriptions                 create (plan_id, total_count, customer_notify, expire_by, start_at, notes)
 *   POST /v1/subscriptions/:id/cancel      cancel_at_cycle_end true|false
 *   GET  /v1/plans/:id                     used to check the plan's amount/period before checkout
 *   POST /v1/orders                        one-time order (Stage E): amount, currency, receipt, notes
 * Checkout signature: HMAC-SHA256(razorpay_payment_id + "|" + subscription_id, key_secret);
 * for orders HMAC-SHA256(order_id + "|" + razorpay_payment_id, key_secret).
 * Webhook signature: HMAC-SHA256(raw body, webhook secret) in X-Razorpay-Signature.
 */

const API = 'https://api.razorpay.com/v1'

export interface RazorpayConfig {
  keyId: string
  keySecret: string
  webhookSecret?: string
  /** Monthly Razorpay plan ids. */
  planIds: Record<PaidPlanSlug, string | undefined>
  /** Yearly Razorpay plan ids (competitor features stage 35); a plan without one has no yearly checkout. */
  yearlyPlanIds?: Partial<Record<PaidPlanSlug, string | undefined>>
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

interface RazorpayPlan {
  id: string
  period: string
  interval: number
  item?: { amount?: number; currency?: string }
}

export class RazorpayProvider implements BillingProvider {
  readonly id = 'razorpay' as const

  constructor(
    private readonly config: RazorpayConfig,
    private readonly fetcher: FetchLike = (input, init) => fetch(input, init),
  ) {}

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    let response: Response
    try {
      response = await this.fetcher(`${API}${path}`, {
        method,
        headers: {
          Authorization: `Basic ${Buffer.from(`${this.config.keyId}:${this.config.keySecret}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(BILLING_API_TIMEOUT_MS),
        cache: 'no-store',
      })
    } catch (error) {
      throw new BillingError('provider_error', 'Could not reach Razorpay', { cause: error })
    }
    const text = await response.text()
    if (!response.ok) {
      // Razorpay error bodies contain a code and description, never secrets.
      const detail = text.slice(0, 300)
      if (response.status === 401) throw new BillingError('not_configured', `Razorpay rejected the API key: ${detail}`)
      if (response.status === 400) throw new BillingError('invalid_request', `Razorpay rejected the request: ${detail}`)
      throw new BillingError('provider_error', `Razorpay error ${response.status}: ${detail}`)
    }
    return JSON.parse(text) as T
  }

  private planId(planSlug: PaidPlanSlug, interval: BillingInterval): string | undefined {
    return interval === 'yearly' ? this.config.yearlyPlanIds?.[planSlug] : this.config.planIds[planSlug]
  }

  offersInterval(planSlug: PaidPlanSlug, interval: BillingInterval): boolean {
    return Boolean(this.planId(planSlug, interval))
  }

  async createSubscription(input: CreateSubscriptionInput): Promise<CheckoutSession> {
    const interval = input.interval ?? 'monthly'
    const planId = this.planId(input.planSlug, interval)
    if (!planId) throw new BillingError('not_configured', `No Razorpay ${interval} plan id for ${input.planSlug}`)

    // The provider plan must charge exactly our price, once per month (or per year) — otherwise refuse.
    const plan = await this.call<RazorpayPlan>('GET', `/plans/${encodeURIComponent(planId)}`)
    if (
      plan.period !== RAZORPAY_PERIODS[interval] ||
      plan.interval !== 1 ||
      plan.item?.amount !== input.pricePaise ||
      (plan.item?.currency ?? 'INR').toUpperCase() !== input.currency
    ) {
      throw new BillingError('plan_mismatch', `Razorpay plan ${planId} does not match ${input.planSlug} (${input.pricePaise} ${input.currency} ${interval})`)
    }

    const subscription = await this.call<{ id: string }>('POST', '/subscriptions', {
      plan_id: planId,
      total_count: SUBSCRIPTION_TOTAL_COUNTS[interval],
      quantity: 1,
      customer_notify: true,
      expire_by: Math.floor(Date.now() / 1000) + CHECKOUT_EXPIRY_SECONDS,
      ...(input.startAt && { start_at: Math.floor(input.startAt.getTime() / 1000) }),
      // Signed back to us in every webhook: the business, plan and interval this subscription is for.
      notes: { business_id: input.businessId, owner_id: input.ownerId, plan_slug: input.planSlug, billing_interval: interval },
    })
    return { provider: 'razorpay', subscriptionId: subscription.id, keyId: this.config.keyId }
  }

  verifyCheckout({ paymentId, subscriptionId, signature }: CheckoutConfirmation): boolean {
    return signatureMatches(hmacHex(`${paymentId}|${subscriptionId}`, this.config.keySecret), signature)
  }

  async createOrder(input: CreateOrderInput): Promise<OrderSession> {
    const order = await this.call<{ id: string; amount: number; currency: string }>('POST', '/orders', {
      amount: input.pricePaise,
      currency: input.currency,
      receipt: `ds_${input.productSlug}_${Date.now()}`,
      // Signed back to us in the "order.paid" webhook: the business, product and price this order is for.
      // Razorpay notes are strings; the database compares price_paise with the paid amount.
      notes: { business_id: input.businessId, owner_id: input.ownerId, product_slug: input.productSlug, price_paise: String(input.pricePaise) },
    })
    if (order.amount !== input.pricePaise || order.currency?.toUpperCase() !== input.currency) {
      throw new BillingError('plan_mismatch', `Razorpay order ${order.id} does not match ${input.productSlug} (${input.pricePaise} ${input.currency})`)
    }
    return { provider: 'razorpay', orderId: order.id, amountPaise: order.amount, currency: input.currency, keyId: this.config.keyId }
  }

  verifyOrderCheckout({ paymentId, orderId, signature }: OrderConfirmation): boolean {
    return signatureMatches(hmacHex(`${orderId}|${paymentId}`, this.config.keySecret), signature)
  }

  async cancelSubscription(subscriptionId: string, { atCycleEnd }: { atCycleEnd: boolean }): Promise<void> {
    await this.call('POST', `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, { cancel_at_cycle_end: atCycleEnd })
  }

  verifyWebhookSignature(rawBody: string, signature: string | null): boolean | null {
    if (!this.config.webhookSecret) return null
    return signatureMatches(hmacHex(rawBody, this.config.webhookSecret), signature)
  }
}
