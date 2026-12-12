import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/*
 * The signed-in shop's referral numbers (competitor features stage 3), read only through the database functions:
 * the rules are data and the counts are the shop's own (RLS + security definer functions that use auth.uid()).
 */

export interface ReferralSummary {
  code: string | null
  joined: number
  paid: number
  rewardedThisYear: number
  creditsThisYear: number
  maxPerYear: number
  bonusCredits: number
  nextMonthInLastDays: number
  referredBySomeone: boolean
  canClaim: boolean
}

export async function getReferralSummary(): Promise<ReferralSummary | null> {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('referral_summary')
  const row = Array.isArray(data) ? data[0] : null
  if (error || !row) {
    if (error) log.error('[referral] summary', error.code)
    return null
  }
  return {
    code: row.code,
    joined: row.joined,
    paid: row.paid,
    rewardedThisYear: row.rewarded_this_year,
    creditsThisYear: row.credits_this_year,
    maxPerYear: row.max_per_year,
    bonusCredits: row.bonus_credits,
    nextMonthInLastDays: row.next_month_in_last_days,
    referredBySomeone: row.referred_by_someone,
    canClaim: row.can_claim,
  }
}

/** The shop's code, made the first time it is asked for (one per shop). */
export async function getMyReferralCode(): Promise<string | null> {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('referral_my_code')
  if (error) {
    log.error('[referral] code', error.code)
    return null
  }
  return data ?? null
}
