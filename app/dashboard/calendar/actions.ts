'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { SUGGESTED_SLOTS } from '@/lib/calendar/slots'
import { allowRequest } from '@/lib/security/rate-limit'
import { addPostingSlots, removePostingSlot } from '@/lib/services/posting-slots'
import { postingSlotSchema, slotIdSchema } from '@/lib/validation/posting-slots'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/* Calendar › weekly posting slots. Each action re-checks the session; the business comes from it. */

const refresh = () => revalidatePath('/dashboard/calendar')

export async function addPostingSlotAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  if (!(await allowRequest('posting_slots'))) return { ok: false, error: 'errors.rateLimited' }
  const parsed = postingSlotSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const result = await addPostingSlots([parsed.data])
  if (!result.ok) return result
  refresh()
  return { ok: true, message: 'slots.added' }
}

/** Fill in the suggested evening times (only the ones the owner does not have yet). */
export async function addSuggestedSlotsAction(): Promise<ActionResult> {
  await requireOnboardedBusiness()
  if (!(await allowRequest('posting_slots'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addPostingSlots([...SUGGESTED_SLOTS])
  if (!result.ok) return result
  refresh()
  return { ok: true, message: 'slots.added' }
}

export async function removePostingSlotAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = slotIdSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const result = await removePostingSlot(parsed.data.id)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: 'slots.removed' }
}
