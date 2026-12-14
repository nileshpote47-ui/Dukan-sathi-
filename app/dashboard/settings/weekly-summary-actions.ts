'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth/dal'
import { allowRequest } from '@/lib/security/rate-limit'
import { updateProfile } from '@/lib/services/business'
import { weeklySummarySchema } from '@/lib/validation/weekly-summary'
import type { ActionResult } from '@/lib/validation/result'

/*
 * "दर सोमवारी आठवड्याचा हिशोब" in Settings (competitor features stage 18): the owner turns the Monday notification on or
 * off. Re-checks the session and the choice on the server; the profile row is the signed-in owner's own (row level
 * security). Nothing is sent from here.
 */
export async function saveWeeklySummaryAction(input: unknown): Promise<ActionResult> {
  await requireUser()
  const parsed = weeklySummarySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('weekly_summary_save'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateProfile({ weekly_summary: parsed.data.on })
  if (!result.ok) return result
  revalidatePath('/dashboard', 'layout')
  return { ok: true, message: parsed.data.on ? 'week.settings.saved' : 'week.settings.turnedOff' }
}
