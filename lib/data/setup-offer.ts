import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { canBuyLiteSetup } from '@/lib/billing/products'
import { isFreeMonth, isTrial } from '@/lib/config/billing'
import { getBillingOverview, getProducts, hasPaidFor, type Product } from '@/lib/data/billing'
import { getSetupState } from '@/lib/data/setup'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { isBillingConfigured } from '@/services/billing/provider'

/*
 * What the Automatic setup offer shows (Phase 10, Stage E): prices from billing_products (never hard-coded),
 * whether online payment is on, whether this shop can still pay the Automatic setup fee, and whether the free Starter month
 * applies (owner's decision 2026-12-11: only shops on the Free plan, said on the screen before payment).
 */
export interface SetupOffer {
  lite: Product | null
  yearly: Product | null
  /** Online payment is configured (otherwise the card says "लवकरच"). */
  payable: boolean
  canBuyLite: boolean
  /** The shop's paid plan name, when the free Starter month does not apply; null on the Free plan. */
  paidPlanName: string | null
  /** The free Starter month can still be given when this shop finishes an Automatic setup. */
  freeMonthAvailable: boolean
  /** The plan the shop is trying free right now (7-day trial), or null. Starting the free month ends the trial. */
  trialPlanName: string | null
}

/** Has this shop had its free Starter month already? (Owner-only read; written only by billing_grant_free_month.) */
async function freeMonthUsed(): Promise<boolean> {
  const user = await requireUser()
  const supabase = await createClient()
  // The table's key is business_id (one free month per shop); it has no id column.
  const { count, error } = await supabase.from('billing_free_months').select('business_id', { count: 'exact', head: true }).eq('owner_id', user.id)
  if (error) log.error('[billing] free month read', error.code)
  return Boolean(error) || (count ?? 0) > 0
}

export const getSetupOffer = cache(async (): Promise<SetupOffer> => {
  const [products, overview, state, paidLite, used] = await Promise.all([getProducts(), getBillingOverview(), getSetupState(), hasPaidFor('lite-setup'), freeMonthUsed()])
  // A free trial is not a paid plan (owner's decision 2026-12-12): the free month replaces it when the setup is finished.
  const trial = isTrial(overview.current)
  const onPaidPlan = overview.currentPlan.slug !== 'free' && !isFreeMonth(overview.current) && !trial
  return {
    lite: products.find((p) => p.slug === 'lite-setup') ?? null,
    yearly: products.find((p) => p.slug === 'website-yearly') ?? null,
    payable: isBillingConfigured(),
    canBuyLite: canBuyLiteSetup({ path: state?.setup?.setup_path ?? null, paidLite }),
    paidPlanName: onPaidPlan ? overview.currentPlan.name : null,
    freeMonthAvailable: !onPaidPlan && !used,
    trialPlanName: trial ? overview.currentPlan.name : null,
  }
})
