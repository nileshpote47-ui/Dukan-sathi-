'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth/dal'
import { allowRequest } from '@/lib/security/rate-limit'
import { updateProfile } from '@/lib/services/business'
import { dailyPostSchema } from '@/lib/validation/daily-post'
import type { ActionResult } from '@/lib/validation/result'

/*
 * "रोज पोस्टची आठवण" in Settings (competitor features stage 9): the owner picks the India-time hour of the daily
 * notification, or turns it off. Re-checks the session and the choice on the server; the profile row is the
 * signed-in owner's own (row level security). Nothing is sent from here.
 */
export async function saveDailyPostHourAction(input: unknown): Promise<ActionResult> {
  await requireUser()
  const parsed = dailyPostSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('daily_post_save'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateProfile({ daily_post_hour: parsed.data.hour })
  if (!result.ok) return result
  revalidatePath('/dashboard', 'layout')
  return { ok: true, message: parsed.data.hour === null ? 'daily.turnedOff' : 'daily.saved' }
}
