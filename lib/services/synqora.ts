import 'server-only'
import { getBusiness, getProfile } from '@/lib/auth/dal'
import type { SalesMode } from '@/lib/config/synqora'
import { listOfferings } from '@/lib/data/offerings'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { buildStudyIntake, type MissingDetail } from '@/lib/synqora/intake'
import type { MarketStudy } from '@/lib/validation/synqora'
import { serverSecret, siteUrl } from '@/services/publishing/env'
import { getSynqoraProvider, getSynqoraProviderId } from '@/services/synqora/provider'
import { SynqoraError } from '@/services/synqora/types'
import { dbError, type ServiceResult } from './errors'

/*
 * "Synqora अभ्यास" (competitor features stage 19; owner's choice 2026-12-14). On the owner's tap, after the consent
 * screen: the request is claimed in the database first (synqora_study_begin: one study per India-time month, one at a
 * time), then ONLY the shop's business details (lib/synqora/intake.ts) are sent to Synqora, signed. When Synqora does
 * not accept the request, the claim is given back (synqora_study_release). Synqora's signed answer arrives later at
 * /api/synqora/callback (finishStudy). No AI runs in DukaanSathi and no credits are used.
 */

/** Whether the study is set up (Synqora's address and shared secret, or the test provider). Off = "लवकरच". */
export const studyAvailable = (): boolean => getSynqoraProviderId() !== null

export type StartStudyResult = ServiceResult<{ id: string }> & { nextAt?: string; missing?: MissingDetail[] }

export async function startStudy(salesMode: SalesMode): Promise<StartStudyResult> {
  const provider = getSynqoraProvider()
  if (!provider) return { ok: false, error: 'study.off' }
  const secret = serverSecret()
  if (!secret) {
    log.error('[study] server secret not set')
    return { ok: false, error: 'study.error.synqora' }
  }
  const [business, profile, offerings] = await Promise.all([getBusiness(), getProfile(), listOfferings()])
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  const built = buildStudyIntake(
    business,
    offerings.map((item) => item.name),
    salesMode,
    profile?.preferred_language,
  )
  if (!built.ok) return { ok: false, error: 'study.missing.title', missing: built.missing }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('synqora_study_begin', {
    p_secret: secret,
    p_sales_mode: salesMode,
    p_language: built.intake.language,
  })
  if (error) return dbError(error)
  const claim = (data ?? {}) as { ok?: boolean; id?: string; reason?: string; next_at?: string }
  if (!claim.ok || !claim.id) {
    const reason: MessageKey = claim.reason === 'pending' ? 'study.pending.already' : 'study.month.used'
    return { ok: false, error: reason, nextAt: claim.next_at }
  }

  try {
    await provider.requestStudy({
      requestId: claim.id,
      callbackUrl: `${siteUrl()}/api/synqora/callback`,
      intake: built.intake,
    })
    return { ok: true, data: { id: claim.id } }
  } catch (failure) {
    log.warn('[study] synqora did not accept the request', {
      code: failure instanceof SynqoraError ? failure.code : 'unknown',
    })
    const { error: releaseError } = await supabase.rpc('synqora_study_release', { p_secret: secret, p_id: claim.id })
    if (releaseError) log.error('[study] release failed', releaseError.code)
    return { ok: false, error: 'study.error.synqora' }
  }
}

/**
 * "हा अभ्यास काढून टाका": the study's content is removed in DukaanSathi (the month still counts), and Synqora is asked
 * to forget the request too. A failed request is simply removed.
 */
export async function forgetStudy(id: string): Promise<ServiceResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('synqora_study_forget', { p_id: id })
  if (error) return dbError(error)
  if (!data) return { ok: false, error: 'errors.saveFailed' }
  const provider = getSynqoraProvider()
  if (provider) {
    try {
      await provider.forget(id)
    } catch (failure) {
      // Removed here already; Synqora also removes its copy on its own schedule (docs/SYNQORA_STUDY_API.md).
      log.warn('[study] synqora forget failed', { code: failure instanceof SynqoraError ? failure.code : 'unknown' })
    }
  }
  return { ok: true }
}

export type FinishOutcome = 'saved' | 'not_pending' | 'unknown'

/**
 * Synqora's signed answer (from the callback route, which has no signed-in owner): saved only for a request
 * DukaanSathi made that is still waiting. A study that could not be read marks the request failed (not counted).
 */
export async function finishStudy(requestId: string, study: MarketStudy | null): Promise<FinishOutcome | 'error'> {
  const secret = serverSecret()
  if (!secret) {
    log.error('[study] server secret not set')
    return 'error'
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('synqora_study_finish', {
    p_secret: secret,
    p_id: requestId,
    p_status: study ? 'READY' : 'FAILED',
    p_study: study ?? null,
  })
  if (error) {
    log.error('[study] finish failed', error.code)
    return 'error'
  }
  return (data as FinishOutcome | null) ?? 'error'
}
