import 'server-only'
import { cache } from 'react'
import { getProfile, requireUser } from '@/lib/auth/dal'
import { entitlingSubscription } from '@/lib/billing/state'
import { FREE_PLAN_SLUG } from '@/lib/config/billing'
import { getSetupState } from '@/lib/data/setup'
import { isAppMode, type AppMode } from '@/lib/config/modes'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { isLiteModeOn, resolveMode } from './resolve'

export interface ModeState {
  liteEnabled: boolean
  mode: AppMode
  switchAvailable: boolean
  /**
   * The owner finished the setup and saw "सगळं तयार!" (business_setup.completed_at, written only by the server
   * after it checked the owner's rule, decision 15) — so the move to Pro happens from the celebration screen, never
   * behind their back (master prompt 6), and the switch stays from then on (decision 4), even if a step later needs
   * attention. Not computed (false) when the switch is already offered for another reason.
   */
  setupComplete: boolean
}

export const liteModeEnabled = () => isLiteModeOn(process.env.LITE_MODE)

/** Does the owner have a paid plan right now? (The database decides limits; this only offers the switch.) */
async function hasPaidPlan(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('business_subscriptions')
    .select('status, provider, current_period_start, current_period_end, cancel_at_period_end, created_at, billing_plans(slug)')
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

/**
 * The setup was finished and celebrated once (decision 4: the switch is always there from then on, even when a
 * connection later expires or a new step is added). An unreadable setup counts as not finished.
 */
async function setupFinished(): Promise<boolean> {
  try {
    const state = await getSetupState()
    return Boolean(state?.summary.celebrated)
  } catch {
    return false
  }
}

/** The signed-in owner's mode, computed on the server for this request. */
export const getModeState = cache(async (): Promise<ModeState> => {
  const liteEnabled = liteModeEnabled()
  if (!liteEnabled) return { liteEnabled, mode: 'PRO', switchAvailable: false, setupComplete: false }

  const user = await requireUser()
  const profile = await getProfile()
  const switchGranted = Boolean(profile?.pro_switch_granted_at)
  const paidPlan = switchGranted ? false : await hasPaidPlan(user.id)
  // Only needed when nothing else offers the switch (saves the setup reads on every page for those owners).
  const setupComplete = switchGranted || paidPlan ? false : await setupFinished()
  const preferred = isAppMode(profile?.preferred_mode) ? profile.preferred_mode : null
  return { liteEnabled, setupComplete, ...resolveMode({ liteEnabled, switchGranted, paidPlan, setupComplete, preferred }) }
})
