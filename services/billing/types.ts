/**
 * Payment provider boundary (Phase 5). Billing code depends only on these types; provider
 * APIs live in services/billing/providers/* and never reach pages or components.
 * Payment and subscription STATE never comes from these calls: it changes only through
 * signed webhooks processed in the database (billing_process_webhook).
 */
import type { BillingInterval, BillingProviderId, PaidPlanSlug, ProductSlug } from '@/lib/config/billing'

export interface CreateSubscriptionInput {
  planSlug: PaidPlanSlug
  /**
   * Monthly (default) or yearly (competitor features stage 35). It picks the provider plan, is written into the
   * subscription's notes and is read back only from the signed webhook.
   */
  interval?: BillingInterval
  /** Authoritative price from billing_plans for that interval (server-side), used to verify the provider plan. */
  pricePaise: number
  currency: string
  businessId: string
  ownerId: string
  /**
   * First charge on this date instead of now (Stage E: Starter bought during the free Starter month continues when the
   * free month ends, so no free day is lost). The owner authorises the subscription now; nothing is charged before.
   */
  startAt?: Date
}

/** What the browser needs to open the provider's checkout. Contains no secrets. */
export interface CheckoutSession {
  provider: BillingProviderId
  subscriptionId: string
  /** Public key id for Razorpay Checkout (not a secret). */
  keyId?: string
}

export interface CheckoutConfirmation {
  paymentId: string
  subscriptionId: string
  signature: string
}

/** A one-time order (Stage E: the Automatic setup fee, the yearly website charge). */
export interface CreateOrderInput {
  productSlug: ProductSlug
  /** Authoritative price from billing_products (server-side); written into the order's notes and checked again by the webhook. */
  pricePaise: number
  currency: string
  businessId: string
  ownerId: string
}

/** What the browser needs to pay a one-time order. Contains no secrets. */
export interface OrderSession {
  provider: BillingProviderId
  orderId: string
  amountPaise: number
  currency: string
  /** Public key id for Razorpay Checkout (not a secret). */
  keyId?: string
}

export interface OrderConfirmation {
  paymentId: string
  orderId: string
  signature: string
}

export interface BillingProvider {
  readonly id: BillingProviderId
  /** Does this provider have a plan to sell for this plan and interval (e.g. a Razorpay yearly plan id is set)? */
  offersInterval(planSlug: PaidPlanSlug, interval: BillingInterval): boolean
  /** Create a subscription for the plan (owner pays in the provider's checkout). */
  createSubscription(input: CreateSubscriptionInput): Promise<CheckoutSession>
  /** Verify the checkout signature server-side (never trust the browser's "success"). */
  verifyCheckout(confirmation: CheckoutConfirmation): boolean
  /** Create a one-time order for a product (the owner pays in the provider's checkout). */
  createOrder(input: CreateOrderInput): Promise<OrderSession>
  /** Verify a one-time order's checkout signature server-side. The order is marked paid only by the webhook. */
  verifyOrderCheckout(confirmation: OrderConfirmation): boolean
  /** Cancel now or at the end of the current billing cycle. */
  cancelSubscription(subscriptionId: string, options: { atCycleEnd: boolean }): Promise<void>
  /** Optional fast check of a webhook signature before the database verifies it again. */
  verifyWebhookSignature(rawBody: string, signature: string | null): boolean | null
}

export type BillingErrorCode = 'not_configured' | 'plan_mismatch' | 'provider_error' | 'invalid_request'

export class BillingError extends Error {
  constructor(
    readonly code: BillingErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.name = 'BillingError'
  }
}
