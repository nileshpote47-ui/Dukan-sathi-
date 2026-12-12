'use server'

import { revalidatePath } from 'next/cache'
import { getBusiness } from '@/lib/auth/dal'
import { allowRequest } from '@/lib/security/rate-limit'
import { updateOfferingPrices } from '@/lib/services/profile'
import { offeringPricesSchema } from '@/lib/validation/profile'
import type { ActionResult } from '@/lib/validation/result'

/**
 * "भाव जतन करा" on the rate card (competitor features stage 2; owner's decision 2026-12-12: new prices are saved
 * to the shop's products and services, so the rate card and the website use the same prices). Only the price words
 * change; the session and the owner are checked again here, the ids must be the owner's own (RLS).
 */
export async function saveRatePricesAction(input: unknown): Promise<ActionResult> {
  const parsed = offeringPricesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  if (!(await allowRequest('rate_card_prices'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateOfferingPrices(parsed.data)
  if (!result.ok) return result
  revalidatePath('/dashboard/ready', 'layout')
  revalidatePath('/dashboard/my-dukaan')
  revalidatePath('/profile', 'layout')
  return { ok: true, message: 'ready.rate.saved' }
}
