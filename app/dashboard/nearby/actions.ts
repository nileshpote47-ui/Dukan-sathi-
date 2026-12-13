'use server'

import { revalidatePath } from 'next/cache'
import { getBusiness } from '@/lib/auth/dal'
import type { Comparison } from '@/lib/nearby/compare'
import { allowRequest } from '@/lib/security/rate-limit'
import { compareNearby, findMyShop, saveMyShop } from '@/lib/services/nearby'
import { chooseShopSchema } from '@/lib/validation/nearby'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import type { PlaceCandidate } from '@/services/places/types'

/*
 * Comparing the shop with nearby shops on Google (competitor features stage 8; Lite and Pro, no credits).
 * The session and the shop are checked again on the server in every action; Google is asked only on the owner's tap.
 */

export type NearbyActionResult<T> = ActionResult<T> & { nextAt?: string }

/** "Google वर माझं दुकान शोधा". */
export async function findMyShopAction(): Promise<NearbyActionResult<{ candidates: PlaceCandidate[] }>> {
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('nearby_find'))) return { ok: false, error: 'errors.rateLimited' }
  return findMyShop()
}

/** "हे माझं दुकान" (a place ID), or "दुसरं दुकान निवडा" (null). */
export async function chooseMyShopAction(input: unknown): Promise<ActionResult> {
  const parsed = chooseShopSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('nearby_choose'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await saveMyShop(parsed.data.placeId)
  if (!result.ok) return result
  revalidatePath('/dashboard/nearby')
  return { ok: true, message: parsed.data.placeId ? 'nearby.find.saved' : 'nearby.find.forgotten' }
}

/** "तुलना पाहा" (once a month). */
export async function compareNearbyAction(): Promise<NearbyActionResult<Comparison & { noKind: boolean }>> {
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('nearby_compare'))) return { ok: false, error: 'errors.rateLimited' }
  return compareNearby()
}
