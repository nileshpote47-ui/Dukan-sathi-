'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { readyToolPath } from '@/lib/config/ready'
import { allowRequest } from '@/lib/security/rate-limit'
import { renewJoinCode } from '@/lib/services/join'
import type { ActionResult } from '@/lib/validation/result'

/*
 * "ऑफरसाठी जोडा" QR (competitor features stage 33): a new join code for the owner's own shop (the old QR stops).
 * The session is re-checked; the shop comes only from the session.
 */
export async function renewJoinQrAction(): Promise<ActionResult> {
  await requireOnboardedBusiness()
  if (!(await allowRequest('join_link_new'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await renewJoinCode()
  revalidatePath(readyToolPath('join'))
  revalidatePath(readyToolPath('stand'))
  return result.ok ? { ok: true, message: 'ready.join.newDone' } : { ok: false, error: 'errors.generic' }
}
