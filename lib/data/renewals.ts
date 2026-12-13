import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { freeMonthReminder, trialReminder, websiteReminder, websiteYear, type Reminder } from '@/lib/billing/products'
import { entitlingSubscription } from '@/lib/billing/state'
import { isFreeMonth, isTrial } from '@/lib/config/billing'
import { getPlans, getProducts } from '@/lib/data/billing'
import { getSetupRow, getWebsiteRow } from '@/lib/data/setup'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/*
 * In-app renewal reminders (Phase 10, Stage E), computed from saved dates only: the website's paid year (30, 15, 7,
 * 1 days before and on the last day; closed after it), the free Starter month (7, 3, 1 days before it ends) and
 * (competitor features stage 7) a free trial (2 days before and on its last day). Shown on Home and counted in the
 * bell. The same reminders also go out by email and phone notification (lib/reminders/runner.ts).
 */

export interface Renewals {
  website: { kind: 'due'; reminder: Reminder; paidUntil: string } | { kind: 'closed'; paidUntil: string | null } | null
  /** Null once Starter is set to continue after the free month. */
  freeMonth: { reminder: Reminder; endsAt: string } | null
  /** A free trial ending (2 days before and on the last day). */
  trial: { reminder: Reminder; endsAt: string } | null
  websitePricePaise: number | null
  starterPricePaise: number | null
  currency: string
  /** How many reminders to count in the bell. */
  count: number
}

/** The owner's recent subscriptions (a light read for the bell; the billing page reads more). */
async function recentSubscriptions() {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('business_subscriptions')
    .select('id, plan_id, status, provider, current_period_start, current_period_end, cancel_at_period_end, created_at')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)
  // Reminders are a convenience: on a read error show none rather than failing the page.
  if (error) log.error('[billing] renewals read', error.code)
  return data ?? []
}

export const getRenewals = cache(async (): Promise<Renewals> => {
  const now = new Date()
  const [site, setup, subs, plans, products] = await Promise.all([getWebsiteRow(), getSetupRow(), recentSubscriptions(), getPlans(), getProducts()])
  let website: Renewals['website'] = null
  // Only an Automatic website that went public has a paid year; one closed by the server is not a renewal.
  if (site && setup?.setup_path === 'AUTOMATIC' && site.status === 'PUBLISHED') {
    const year = websiteYear(site, now)
    const reminder = websiteReminder(site, now)
    if (year.kind === 'closed') website = { kind: 'closed', paidUntil: year.paidUntil }
    else if (reminder && year.kind === 'running') website = { kind: 'due', reminder, paidUntil: year.paidUntil }
  }
  const current = entitlingSubscription(subs)
  // Starter already set to continue after the free month (AUTHENTICATED at the provider): no reminder.
  const continuing = subs.some((s) => s.status === 'AUTHENTICATED' && s.id !== current?.id)
  const endsAt = isFreeMonth(current) && !continuing ? (current?.current_period_end ?? null) : null
  const reminder = freeMonthReminder(endsAt, now)
  const freeMonth = reminder && endsAt ? { reminder, endsAt } : null
  const trialEnds = isTrial(current) && !continuing ? (current?.current_period_end ?? null) : null
  const trialDue = trialReminder(trialEnds, now)
  const trial = trialDue && trialEnds ? { reminder: trialDue, endsAt: trialEnds } : null
  const yearly = products.find((p) => p.slug === 'website-yearly')
  const freeMonthPlan = current ? plans.find((p) => p.id === current.plan_id) : undefined
  return {
    website,
    freeMonth,
    trial,
    websitePricePaise: yearly?.price_paise ?? null,
    starterPricePaise: freeMonth && freeMonthPlan ? freeMonthPlan.price_paise : null,
    currency: yearly?.currency ?? freeMonthPlan?.currency ?? 'INR',
    count: (website ? 1 : 0) + (freeMonth ? 1 : 0) + (trial ? 1 : 0),
  }
})
