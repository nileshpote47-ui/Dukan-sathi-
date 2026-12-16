'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROP_PLAN_PATH, CROPS_PATH } from '@/lib/config/crops'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { allowRequest } from '@/lib/security/rate-limit'
import { addCropStep, addCustomerCrop, removeCropStep, removeCustomerCrop, updateCropStep } from '@/lib/services/crops'
import { cropAddSchema, cropIdSchema, cropStepSchema, cropStepUpdateSchema } from '@/lib/validation/crops'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/*
 * Farmers' crops and the shop's crop reminder plan (competitor features stage 29, Lite and Pro, every plan). Every
 * action re-checks the session and validates on the server; ownership comes from the session, never from the form.
 * Nothing is sent to customers: reminders go one farmer at a time from the owner's own WhatsApp (wa.me).
 */

function revalidateCrops() {
  revalidatePath(CROPS_PATH)
  revalidatePath(CROP_PLAN_PATH)
  revalidatePath(CUSTOMERS_PATH)
  revalidatePath('/dashboard')
}

/** A crop and its sowing day noted for one of the owner's customers. */
export async function addCropAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = cropAddSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customer_crop'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addCustomerCrop(parsed.data)
  revalidateCrops()
  return result.ok ? { ok: true, message: 'crops.add.saved' } : result
}

export async function removeCropAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = cropIdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('customer_crop'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await removeCustomerCrop(parsed.data.id)
  revalidateCrops()
  return result.ok ? { ok: true, message: 'crops.removed' } : result
}

/** A reminder added to the shop's plan (the owner's own line). */
export async function addCropStepAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = cropStepSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('crop_plan'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addCropStep(parsed.data)
  revalidateCrops()
  return result.ok ? { ok: true, message: 'crops.plan.saved' } : result
}

export async function updateCropStepAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = cropStepUpdateSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('crop_plan'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateCropStep(parsed.data)
  revalidateCrops()
  return result.ok ? { ok: true, message: 'crops.plan.saved' } : result
}

export async function removeCropStepAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = cropIdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('crop_plan'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await removeCropStep(parsed.data.id)
  revalidateCrops()
  return result.ok ? { ok: true, message: 'crops.plan.removed' } : result
}
