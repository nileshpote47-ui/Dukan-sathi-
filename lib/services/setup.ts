import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import type { SetupStep } from '@/lib/config/setup'
import { getSetupState } from '@/lib/data/setup'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { TablesUpdate } from '@/types/database'
import { isMetaAppLive, serverSecret } from '@/services/publishing/env'
import { updateProfile } from './business'
import { dbError, type ServiceResult } from './errors'

/*
 * Setup journey writes (Phase 10, Stage D). Callers validate with lib/validation/setup.ts first. Each function
 * resolves the signed-in owner itself; RLS, the column grants and the business_setup_guard trigger enforce the
 * same rules in the database (owners may choose only MANUAL; AUTOMATIC comes only from the Stage E payment).
 */

type SetupChanges = Pick<TablesUpdate<'business_setup'>, 'setup_path' | 'later_steps' | 'google_submitted_at' | 'google_review_url'>

/** Writes to the owner's setup row, creating it first when needed. */
async function writeSetup(changes: SetupChanges): Promise<ServiceResult> {
  const user = await requireUser()
  const state = await getSetupState()
  if (!state) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  if (!state.setup) {
    const { error } = await supabase.from('business_setup').insert({ business_id: state.business.id, ...changes })
    if (!error) return { ok: true }
    // Created meanwhile by another tab: fall through to an update.
    if (error.code !== '23505') return dbError(error)
  }
  const { data, error } = await supabase.from('business_setup').update(changes).eq('owner_id', user.id).select('business_id')
  if (error) {
    if (error.message?.includes('setup:path')) return { ok: false, error: 'setup.choice.automaticSoon' }
    return dbError(error)
  }
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** "मॅन्युअल सेटअप — मी स्वतः करतो". Never moves an owner away from a paid Automatic setup. */
export async function chooseManualSetup(): Promise<ServiceResult> {
  const state = await getSetupState()
  if (state?.setup?.setup_path === 'AUTOMATIC') return { ok: false, error: 'setup.choice.automaticSoon' }
  if (state?.setup?.setup_path === 'MANUAL') return { ok: true }
  return writeSetup({ setup_path: 'MANUAL' })
}

/** "नंतर करतो" on a step (or undo it). Later never counts as done. */
export async function setStepLater(step: SetupStep, later: boolean): Promise<ServiceResult> {
  const state = await getSetupState()
  const current = new Set(state?.setup?.later_steps ?? [])
  if (later) current.add(step)
  else current.delete(step)
  return writeSetup({ later_steps: [...current] })
}

/** The owner says the Google profile was sent for Google's check ("Google तपासत आहे"), or takes it back. */
export async function markGoogleSubmitted(submitted: boolean): Promise<ServiceResult> {
  return writeSetup({ google_submitted_at: submitted ? new Date().toISOString() : null })
}

/** The shop's Google Maps link (already checked to be Google's). Saved on the business: it is the shop's link. */
export async function saveGoogleMapsLink(link: string | null): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('businesses').update({ google_business_url: link }).eq('owner_id', user.id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** The Google review link the Review QR is made from (already checked to be Google's). */
export async function saveReviewLink(link: string | null): Promise<ServiceResult> {
  return writeSetup({ google_review_url: link })
}

/**
 * The owner saw "सगळं तयार!" and moves to Pro (master prompt 6). Only when the setup is really complete
 * (checked here again, from saved state). The finish mark keeps the Lite | Pro switch for good (decision 4), so
 * owners cannot write it: only setup_mark_finished() with the server secret, after this check.
 */
export async function finishSetup(): Promise<ServiceResult<{ freeMonthEndsAt: string | null }>> {
  const state = await getSetupState()
  if (!state?.summary.complete) return { ok: false, error: 'setup.finish.notYet' }
  if (!state.summary.celebrated) {
    const marked = await markFinished()
    if (!marked.ok) return marked
  }
  const mode = await updateProfile({ preferred_mode: 'PRO' })
  if (!mode.ok) log.error('[setup] Pro not saved after finishing', mode.error)
  const freeMonthEndsAt = state.summary.path === 'AUTOMATIC' ? await grantFreeMonth(state.business.id) : null
  return { ok: true, data: { freeMonthEndsAt } }
}

/** Writes business_setup.completed_at through the server-only database function (owners cannot write it). */
async function markFinished(): Promise<ServiceResult> {
  const secret = serverSecret()
  if (!secret) {
    log.error('[setup] finish skipped: server secret not set')
    return { ok: false, error: 'errors.saveFailed' }
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('setup_mark_finished', { p_secret: secret })
  return error ? dbError(error) : { ok: true }
}

/**
 * The free Starter month (Phase 10, Stage E; owner's decision 2026-12-11): given once, when an Automatic setup is
 * finished, only to a shop on the Free plan. The database decides (billing_grant_free_month: the shop's own paid
 * Lite order, setup complete, no paid plan, never twice). It is server-only through the server secret because the
 * app has no service-role key. It never creates or changes a Razorpay subscription; finishing never fails because
 * of it. Returns when the month ends, or null when it was not given now.
 */
async function grantFreeMonth(businessId: string): Promise<string | null> {
  const secret = serverSecret()
  if (!secret) {
    log.warn('[billing] free month skipped: server secret not set')
    return null
  }
  const supabase = await createClient()
  // While the Meta app is not Live, Facebook and Instagram are not required (owner's decision 2026-12-11).
  const { data, error } = await supabase.rpc('billing_grant_free_month', { p_secret: secret, p_business_id: businessId, p_social_required: isMetaAppLive() })
  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    log.error('[billing] free month grant', error?.code)
    return null
  }
  const result = data as { granted?: boolean; ends_at?: string; reason?: string }
  if (result.granted && result.ends_at) {
    log.info('[billing] free month granted')
    return result.ends_at
  }
  if (result.reason !== 'already') log.info('[billing] free month not given', { reason: result.reason })
  return null
}

export type QuestionTicket = { ok: true; id: string; remaining: number } | { ok: false; error: 'setup.ask.limitDay' | 'setup.ask.limitMinute' | 'errors.saveFailed' }

/** Counts one AI answer against the shop's limits (setup_question_begin, per IST day and per minute). */
export async function beginSetupQuestion(topic: string, limits: { perDay: number; perMinute: number }): Promise<QuestionTicket> {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('setup_question_begin', { p_step: topic, p_day_limit: limits.perDay, p_minute_limit: limits.perMinute })
  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    log.error('[setup] question begin', error?.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  const result = data as { ok?: boolean; id?: string; reason?: string; remaining?: number }
  if (result.ok && result.id) return { ok: true, id: result.id, remaining: Math.max(0, result.remaining ?? 0) }
  return { ok: false, error: result.reason === 'minute' ? 'setup.ask.limitMinute' : 'setup.ask.limitDay' }
}

/** Gives the question back when the AI could not answer, so a failure does not use one up. */
export async function releaseSetupQuestion(id: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('setup_question_release', { p_id: id })
  if (error) log.error('[setup] question release', error.code)
}
