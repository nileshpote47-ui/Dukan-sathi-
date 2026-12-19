'use server'

import { revalidatePath } from 'next/cache'
import { getBusiness } from '@/lib/auth/dal'
import { REFERRAL_PATH, type ReferralClaimOutcome } from '@/lib/config/referral'
import type { MessageKey } from '@/lib/i18n'
import { allowRequest } from '@/lib/security/rate-limit'
import { claimReferral } from '@/lib/services/referral'
import { referralCodeSchema } from '@/lib/validation/referral'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

const OUTCOME_MESSAGES: Record<Exclude<ReferralClaimOutcome, 'claimed'>, MessageKey> = {
  already: 'refer.claim.already',
  own: 'refer.claim.own',
  invalid: 'refer.claim.invalid',
  too_late: 'refer.claim.tooLate',
  no_shop: 'errors.saveFailed',
}

/**
 * "कोड जतन करा" (competitor features stage 3): the shop types the code of the shop that told it about DukaanSathi.
 * Only the database decides (referral_claim(): once, never its own, before the Automatic setup fee is paid). Nothing is rewarded
 * here; the signed payment webhook rewards the other shop when this one pays.
 */
export async function claimReferralAction(input: unknown): Promise<ActionResult> {
  const parsed = referralCodeSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('referral_claim'))) return { ok: false, error: 'errors.rateLimited' }
  const outcome = await claimReferral(parsed.data.code)
  if (!outcome) return { ok: false, error: 'errors.saveFailed' }
  if (outcome !== 'claimed') return { ok: false, error: OUTCOME_MESSAGES[outcome] }
  revalidatePath(REFERRAL_PATH)
  return { ok: true, message: 'refer.claim.done' }
}
