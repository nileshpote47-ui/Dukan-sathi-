'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH, FESTIVAL_OFFER_PATH } from '@/lib/config/customers'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { allowRequest } from '@/lib/security/rate-limit'
import { addLocalEvent, removeLocalEvent } from '@/lib/services/local-events'
import { localEventAddSchema, localEventIdSchema } from '@/lib/validation/local-events'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32, Lite and Pro, every plan). Every action re-checks the session and
 * validates on the server; ownership comes from the session, never from the form. Nothing is sent to customers.
 */

function revalidateEvents() {
  revalidatePath(LOCAL_EVENTS_PATH)
  revalidatePath(FESTIVAL_OFFER_PATH)
  revalidatePath(CUSTOMERS_PATH)
  revalidatePath('/dashboard')
}

/** A local fair or festival noted: its name in the owner's own words, its first and last day. */
export async function addLocalEventAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = localEventAddSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('local_event'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addLocalEvent(parsed.data)
  revalidateEvents()
  return result.ok ? { ok: true, message: 'jatra.add.saved' } : result
}

export async function removeLocalEventAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = localEventIdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('local_event'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await removeLocalEvent(parsed.data.id)
  revalidateEvents()
  return result.ok ? { ok: true, message: 'jatra.removed' } : result
}
