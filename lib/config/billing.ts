import type { MessageKey } from '@/lib/i18n'

/*
 * Billing (Phase 5) configuration. Lists mirrored in database check constraints must match
 * the billing migration — tests/unit/config-sync.test.ts checks this. Prices and monthly
 * limits are DATA (billing_plans / plan_entitlements), never hard-coded here or in components.
 */

/** Metered operations, mapped to the real Phase 3/4 actions and Phase 6 publishing. */
export const FEATURE_KEYS = ['ai_text_generation', 'image_generation', 'reel_generation', 'media_export', 'social_publishing', 'direct_poster', 'voiceover', 'ai_video'] as const
export type FeatureKey = (typeof FEATURE_KEYS)[number]

export const FEATURE_LABELS: Record<FeatureKey, MessageKey> = {
  ai_text_generation: 'billing.feature.ai_text_generation',
  image_generation: 'billing.feature.image_generation',
  reel_generation: 'billing.feature.reel_generation',
  media_export: 'billing.feature.media_export',
  social_publishing: 'billing.feature.social_publishing',
  direct_poster: 'billing.feature.direct_poster',
  voiceover: 'billing.feature.voiceover',
  ai_video: 'billing.feature.ai_video',
}

/** Shown when a monthly limit is reached (the server refuses the operation). */
export const LIMIT_MESSAGES: Record<FeatureKey, MessageKey> = {
  ai_text_generation: 'billing.limit.ai_text_generation',
  image_generation: 'billing.limit.image_generation',
  reel_generation: 'billing.limit.reel_generation',
  media_export: 'billing.limit.media_export',
  social_publishing: 'billing.limit.social_publishing',
  direct_poster: 'billing.limit.direct_poster',
  voiceover: 'billing.limit.voiceover',
  ai_video: 'billing.limit.ai_video',
}

export const SUBSCRIPTION_STATUSES = ['AUTHENTICATED', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED', 'PAUSED'] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const PAYMENT_STATUSES = ['CREATED', 'PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED', 'CANCELLED'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const LEDGER_TRANSACTION_TYPES = ['ALLOCATION', 'USAGE', 'BONUS', 'ADJUSTMENT', 'REFUND', 'EXPIRY'] as const
export const LEDGER_STATES = ['PENDING', 'COMMITTED', 'RELEASED'] as const

export const BILLING_PROVIDERS = ['razorpay', 'mock'] as const
export type BillingProviderId = (typeof BILLING_PROVIDERS)[number]
/**
 * Who a subscription row comes from: a payment provider, 'complimentary' (free of charge, added by an operator) or
 * 'free_month' (the free Starter month after an Automatic setup, Stage E; granted only by billing_grant_free_month()) or
 * 'trial' (the shop's one 7-day free trial, started by the owner through billing_start_trial(); no card, no charge).
 */
export const SUBSCRIPTION_PROVIDERS = [...BILLING_PROVIDERS, 'complimentary', 'free_month', 'trial'] as const
export const isComplimentary = (sub: { provider: string } | null | undefined) => sub?.provider === 'complimentary'
export const isFreeMonth = (sub: { provider: string } | null | undefined) => sub?.provider === 'free_month'
export const isTrial = (sub: { provider: string } | null | undefined) => sub?.provider === 'trial'
/** Subscriptions nobody pays for at a provider: nothing to cancel there, nothing is ever charged. */
export const isUnpaidSubscription = (sub: { provider: string } | null | undefined) => isComplimentary(sub) || isFreeMonth(sub) || isTrial(sub)

/** Payment history rows: monthly plan charges and one-time products (Stage E). */
export const PAYMENT_TYPES = ['SUBSCRIPTION', 'ONE_TIME'] as const

/*
 * One-time products (Phase 10, Stage E). Prices, the free plan month and the website months are DATA
 * (billing_products); only the slugs live here. Paid only through a Razorpay one-time order whose "order.paid"
 * webhook is processed in billing_process_webhook().
 *   lite-setup      the Automatic setup fee (the slug keeps its old name): Automatic setup, the website's first year,
 *                   1 free Starter month when the Automatic setup is finished
 *   website-yearly  the yearly DukaanSathi website charge from year 2 (no custom domain yet: owner's decision 2026-12-11)
 */
export const PRODUCT_SLUGS = ['lite-setup', 'website-yearly'] as const
export type ProductSlug = (typeof PRODUCT_SLUGS)[number]
export const isProductSlug = (slug: unknown): slug is ProductSlug => (PRODUCT_SLUGS as readonly unknown[]).includes(slug)
export const LITE_SETUP_PRODUCT: ProductSlug = 'lite-setup'
export const WEBSITE_YEARLY_PRODUCT: ProductSlug = 'website-yearly'

/** The yearly website charge can be paid from this many days before the paid year ends (and any time after). */
export const WEBSITE_RENEW_WINDOW_DAYS = 30
/** In-app reminders before the paid website year ends (master prompt 8): 30, 15, 7 and 1 days before, and on the day. */
export const WEBSITE_REMINDER_DAYS = [30, 15, 7, 1, 0] as const
/** In-app reminders before the free Starter month ends (master prompt 8): 7, 3 and 1 day before. */
export const FREE_MONTH_REMINDER_DAYS = [7, 3, 1] as const
/** Reminders before a 7-day free trial ends (owner's decision 2026-12-13): 2 days before, and on the last day. */
export const TRIAL_REMINDER_DAYS = [2, 0] as const

export const FREE_PLAN_SLUG = 'free'
/** Plans that can be bought, in upgrade order. */
export const PAID_PLAN_SLUGS = ['starter', 'growth', 'premium'] as const
export type PaidPlanSlug = (typeof PAID_PLAN_SLUGS)[number]
export const isPaidPlanSlug = (slug: string): slug is PaidPlanSlug => (PAID_PLAN_SLUGS as readonly string[]).includes(slug)
/** Plan rank for upgrade/downgrade decisions. */
export const planRank = (slug: string) => (slug === FREE_PLAN_SLUG ? 0 : PAID_PLAN_SLUGS.indexOf(slug as PaidPlanSlug) + 1)

/** "Low usage" warning below this share of the monthly limit. */
export const LOW_USAGE_SHARE = 0.2

/** Razorpay subscriptions: cycles to bill before the subscription completes (10 years, monthly). */
export const SUBSCRIPTION_TOTAL_COUNT = 120

/*
 * How often a paid plan is charged (competitor features stage 35, owner's choice 2026-12-16: a year for the price of
 * 10 months). Mirrors the business_subscriptions.billing_interval check (config-sync test). The yearly price is plan
 * data (billing_plans.yearly_price_paise; null = monthly only). Allowances stay monthly on every interval.
 */
export const BILLING_INTERVALS = ['monthly', 'yearly'] as const
export type BillingInterval = (typeof BILLING_INTERVALS)[number]
export const isBillingInterval = (value: unknown): value is BillingInterval => (BILLING_INTERVALS as readonly unknown[]).includes(value)
/** Razorpay cycles to bill per interval: 10 years either way (Razorpay allows up to 100 years). */
export const SUBSCRIPTION_TOTAL_COUNTS: Record<BillingInterval, number> = { monthly: SUBSCRIPTION_TOTAL_COUNT, yearly: 10 }
/** The Razorpay plan period that matches each interval (checked before checkout). */
export const RAZORPAY_PERIODS: Record<BillingInterval, string> = { monthly: 'monthly', yearly: 'yearly' }
/** Time the owner has to complete the first payment of a new subscription. */
export const CHECKOUT_EXPIRY_SECONDS = 60 * 60
export const BILLING_API_TIMEOUT_MS = 15_000

/** True when an action error is a "monthly limit reached" message (UI shows an upgrade link). */
export const isLimitError = (key: string | null | undefined) => Boolean(key?.startsWith('billing.limit.'))
