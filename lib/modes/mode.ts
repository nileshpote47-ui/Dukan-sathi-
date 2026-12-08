import 'server-only'
import { cache } from 'react'
import { getProfile, requireUser } from '@/lib/auth/dal'
import { entitlingSubscription } from '@/lib/billing/state'
import { FREE_PLAN_SLUG } from '@/lib/config/billing'
import { isAppMode, type AppMode } from '@/lib/config/modes'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { isLiteModeOn, resolveMode } from './resolve'

export interface ModeState {
  liteEnabled: boolean
  mode: AppMode
  switchAvailable: boolean
  /** Always false until Stage D builds the setup steps (decision 15 needs real Done statuses). */
  setupComplete: boolean
}

export const liteModeEnabled = () => isLiteModeOn(process.env.LITE_MODE)

/** Does the owner have a paid plan right now? (The database decides limits; this only offers the switch.) */
async function hasPaidPlan(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('business_subscriptions')
    .select('status, current_period_start, current_period_end, cancel_at_period_end, created_at, billing_plans(slug)')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false })
    .limit(10)
  if (error) {
    // Fail towards what the owner already has: an unreadable plan must not hide Pro from a paying owner.
    log.error('[mode] subscriptions', error.code)
    return true
  }
  const current = entitlingSubscription(data ?? [])
  return Boolean(current && current.billing_plans?.slug !== FREE_PLAN_SLUG)
}

/** The signed-in owner's mode, computed on the server for this request. */
export const getModeState = cache(async (): Promise<ModeState> => {
  const liteEnabled = liteModeEnabled()
  if (!liteEnabled) return { liteEnabled, mode: 'PRO', switchAvailable: false, setupComplete: false }

  const user = await requireUser()
  const profile = await getProfile()
  const switchGranted = Boolean(profile?.pro_switch_granted_at)
  const paidPlan = switchGranted ? false : await hasPaidPlan(user.id)
  const setupComplete = false
  const preferred = isAppMode(profile?.preferred_mode) ? profile.preferred_mode : null
  return { liteEnabled, setupComplete, ...resolveMode({ liteEnabled, switchGranted, paidPlan, setupComplete, preferred }) }
})
