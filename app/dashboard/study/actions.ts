'use server'

import { revalidatePath } from 'next/cache'
import { getBusiness } from '@/lib/auth/dal'
import { STUDY_PATH } from '@/lib/config/synqora'
import type { MissingDetail } from '@/lib/synqora/intake'
import { allowRequest } from '@/lib/security/rate-limit'
import { forgetStudy, startStudy } from '@/lib/services/synqora'
import { forgetStudySchema, startStudySchema } from '@/lib/validation/synqora'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/*
 * "Synqora अभ्यास" (competitor features stage 19; Lite and Pro, no credits). The session and the shop are checked again
 * on the server in every action. Only how the shop sells and the consent tick come from the browser; what is sent to
 * Synqora is read on the server from the owner's own saved profile.
 */

export type StudyActionResult = ActionResult & { nextAt?: string; missing?: MissingDetail[] }

/** "अभ्यास सुरू करा" (after the consent tick). */
export async function startStudyAction(input: unknown): Promise<StudyActionResult> {
  const parsed = startStudySchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('synqora_study'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await startStudy(parsed.data.salesMode)
  revalidatePath(STUDY_PATH)
  if (!result.ok) return result
  return { ok: true, message: 'study.started' }
}

/** "हा अभ्यास काढून टाका". */
export async function forgetStudyAction(input: unknown): Promise<ActionResult> {
  const parsed = forgetStudySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const business = await getBusiness()
  if (!business) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('synqora_forget'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await forgetStudy(parsed.data.id)
  if (!result.ok) return result
  revalidatePath(STUDY_PATH)
  return { ok: true, message: 'study.forgotten' }
}
