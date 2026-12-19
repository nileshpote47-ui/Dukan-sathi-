import 'server-only'
import { cookies } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { requireUser } from '@/lib/auth/dal'
import { normalizeReferralCode, REFERRAL_CLAIM_OUTCOMES, REFERRAL_COOKIE, type ReferralClaimOutcome } from '@/lib/config/referral'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/**
 * The signed-in shop says which shop told it about DukaanSathi (competitor features stage 3). Only the database decides
 * (referral_claim(): once per shop, never its own code, not after its Automatic setup fee is paid); null when it could not ask.
 */
export async function claimReferral(code: string): Promise<ReferralClaimOutcome | null> {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('referral_claim', { p_code: code })
  if (error) {
    log.error('[referral] claim', error.code)
    return null
  }
  return (REFERRAL_CLAIM_OUTCOMES as readonly string[]).includes(data ?? '') ? (data as ReferralClaimOutcome) : null
}

/**
 * The code carried by a shared link (/r/<code>), claimed once the new shop exists: when onboarding finishes and again
 * just before the Automatic setup payment. Best effort — it never stops the owner's own step. The cookie is removed once
 * the database has answered.
 */
export async function claimReferralFromCookie(): Promise<void> {
  try {
    const store = await cookies()
    const raw = store.get(REFERRAL_COOKIE)?.value
    if (!raw) return
    const code = normalizeReferralCode(raw)
    const outcome = code ? await claimReferral(code) : 'invalid'
    // Keep the code while the shop does not exist yet; otherwise it has been answered for good.
    if (outcome && outcome !== 'no_shop') store.delete(REFERRAL_COOKIE)
  } catch (error) {
    unstable_rethrow(error)
    log.warn('[referral] cookie claim skipped', { reason: error instanceof Error ? error.name : 'unknown' })
  }
}
