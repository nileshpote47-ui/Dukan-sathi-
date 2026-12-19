import 'server-only'
import { cache } from 'react'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { FEATURE_KEYS, isFreeMonth, type FeatureKey, type ProductSlug } from '@/lib/config/billing'
import { canStartTrial, displayState, entitlingSubscription } from '@/lib/billing/state'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'
import { log } from '@/lib/observability/log'

/*
 * Billing reads. Plans are public reference data; subscriptions, payments and usage are read
 * as the signed-in owner (RLS: owner only). The only write is settling an ended free trial
 * (billing_settle_my_trial: trial credits end with the trial) so the numbers shown are the real ones.
 */

export type Plan = Tables<'billing_plans'> & { entitlements: Record<FeatureKey, number> }
export type Subscription = Tables<'business_subscriptions'>
export type Payment = Tables<'billing_payments'>
/** One-time products (Stage E): the Automatic setup fee and the yearly website charge. Prices are data. */
export type Product = Tables<'billing_products'>
export type Order = Tables<'billing_orders'>
export interface UsageRow {
  feature_key: FeatureKey
  monthly_limit: number
  used: number
  reserved: number
  remaining: number
  period_start: string
}

function fail(what: string, error: { code?: string; message: string }): never {
  log.error(`[db] ${what}`, error.code, error.message)
  throw new Error(`Could not load ${what}`)
}

/** Active plans with their monthly limits, in display order (works signed in or out). */
export const getPlans = cache(async (): Promise<Plan[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('billing_plans')
    .select('*, plan_entitlements(feature_key, monthly_limit)')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) fail('plans', error)
  return (data ?? []).map(({ plan_entitlements, ...plan }) => ({
    ...plan,
    entitlements: Object.fromEntries(
      FEATURE_KEYS.map((key) => [key, plan_entitlements.find((e) => e.feature_key === key)?.monthly_limit ?? 0]),
    ) as Record<FeatureKey, number>,
  }))
})

/** Active one-time products in display order (works signed in or out). */
export const getProducts = cache(async (): Promise<Product[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase.from('billing_products').select('*').eq('is_active', true).order('sort_order', { ascending: true })
  if (error) fail('products', error)
  return data ?? []
})

export async function getProduct(slug: ProductSlug): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null
}

/**
 * The paid one-time orders of the owner's current shop, newest first (RLS: owner only; written only by the webhook).
 * Orders of a deleted shop stay with the owner (business_id null) but never count for a new shop.
 */
export const getPaidOrders = cache(async (): Promise<Order[]> => {
  const [user, business] = await Promise.all([requireUser(), getBusiness()])
  if (!business) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('billing_orders')
    .select('*')
    .eq('owner_id', user.id)
    .eq('business_id', business.id)
    .order('paid_at', { ascending: false })
    .limit(50)
  if (error) fail('orders', error)
  return data ?? []
})

/** Has the owner's current shop paid for this product (any time)? */
export async function hasPaidFor(slug: ProductSlug): Promise<boolean> {
  const [orders, product] = await Promise.all([getPaidOrders(), getProduct(slug)])
  return Boolean(product && orders.some((o) => o.product_id === product.id && o.status === 'PAID'))
}

export interface BillingOverview {
  plans: Plan[]
  currentPlan: Plan
  current: Subscription | null
  latest: Subscription | null
  state: ReturnType<typeof displayState>
  usage: UsageRow[]
  payments: Payment[]
  products: Product[]
  /** During the free Starter month: a paid plan already chosen to start when it ends (AUTHENTICATED at the provider). */
  continuing: Subscription | null
  /** Plans this shop may try free once (never had a trial or a paid plan; trial days are plan data). */
  trialPlans: Plan[]
}

export async function getBillingOverview(): Promise<BillingOverview> {
  const user = await requireUser()
  const supabase = await createClient()
  // An ended free trial: its extra credits end with it (runs once; nothing to do for most shops).
  const settled = await supabase.rpc('billing_settle_my_trial')
  if (settled.error) log.error('[billing] settle trial', settled.error.code)
  const [plans, products, subs, payments, usage] = await Promise.all([
    getPlans(),
    getProducts(),
    supabase.from('business_subscriptions').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('billing_payments').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(24),
    supabase.rpc('billing_usage_summary'),
  ])
  if (subs.error) fail('subscriptions', subs.error)
  if (payments.error) fail('payments', payments.error)
  if (usage.error) fail('usage', usage.error)

  const current = entitlingSubscription(subs.data ?? [])
  const latest = subs.data?.[0] ?? null
  const free = plans.find((p) => p.slug === 'free') ?? plans[0]
  const currentPlan = (current && plans.find((p) => p.id === current.plan_id)) || free
  return {
    plans,
    currentPlan,
    current,
    latest,
    state: displayState(current, latest),
    usage: (usage.data ?? []) as UsageRow[],
    payments: payments.data ?? [],
    products,
    continuing: isFreeMonth(current) ? ((subs.data ?? []).find((s) => s.status === 'AUTHENTICATED' && s.id !== current?.id) ?? null) : null,
    trialPlans: canStartTrial(subs.data ?? []) ? plans.filter((p) => p.price_paise > 0 && p.trial_days > 0) : [],
  }
}
