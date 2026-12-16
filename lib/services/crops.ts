import 'server-only'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { CropAddInput, CropStepInput, CropStepUpdateInput } from '@/lib/validation/crops'

/*
 * Farmers' crops and the shop's crop reminder plan (competitor features stage 29, owner's choice 2026-12-16). Writes
 * only the signed-in owner's own rows (owner_id from the session; RLS and the (contact_id, owner_id) foreign key check
 * it again). The database also refuses a sowing day after today, more than 5 crops per customer and more than 12
 * reminders per crop; those refusals read as their rule, never as a raw error. Nothing here sends anything.
 */

type Result = { ok: true } | { ok: false; error: MessageKey }

async function ownerContext() {
  const user = await requireUser()
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return null
  return { user, business }
}

/** A refused write reads as the rule it broke. */
function writeError(error: { code?: string; message?: string }, fallback: MessageKey = 'errors.saveFailed'): MessageKey {
  const message = error.message ?? ''
  if (error.code === '23505') return message.includes('crop_reminder_steps') ? 'crops.plan.duplicate' : 'crops.add.duplicate'
  if (error.code === '23514' && message.includes('at most 5 crops')) return 'crops.add.tooMany'
  if (error.code === '23514' && message.includes('at most 12 reminders')) return 'crops.plan.tooMany'
  if (error.code === '23514' && message.includes('sowing day')) return 'crops.add.dayInvalid'
  if (error.code === '23503') return 'crops.add.customerRequired'
  return fallback
}

/** A crop noted for one of the owner's customers. */
export async function addCustomerCrop(input: CropAddInput): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data: contact, error: findError } = await supabase
    .from('whatsapp_contacts')
    .select('id')
    .eq('owner_id', ctx.user.id)
    .eq('id', input.contactId)
    .maybeSingle()
  if (findError) {
    log.error('[crops] find customer', findError.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  if (!contact) return { ok: false, error: 'crops.add.customerRequired' }
  const { error } = await supabase
    .from('customer_crops')
    .insert({ owner_id: ctx.user.id, contact_id: contact.id, crop: input.crop, sown_on: input.sownOn })
  if (error) {
    const key = writeError(error)
    if (key === 'errors.saveFailed') log.error('[crops] add', error.code)
    return { ok: false, error: key }
  }
  return { ok: true }
}

/** A crop removed from a customer (a changed crop is removed and noted again). */
export async function removeCustomerCrop(id: string): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('customer_crops').delete().eq('owner_id', ctx.user.id).eq('id', id).select('id')
  if (error) {
    log.error('[crops] remove', error.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  return data && data.length > 0 ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** A reminder added to the shop's plan: the owner's own line for this crop, this many days after sowing. */
export async function addCropStep(input: CropStepInput): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { error } = await supabase.from('crop_reminder_steps').insert({
    business_id: ctx.business.id,
    owner_id: ctx.user.id,
    crop: input.crop,
    day_after: input.dayAfter,
    message: input.message,
  })
  if (error) {
    const key = writeError(error)
    if (key === 'errors.saveFailed') log.error('[crops] add step', error.code)
    return { ok: false, error: key }
  }
  return { ok: true }
}

/** A reminder's day or line changed (its crop stays). */
export async function updateCropStep(input: CropStepUpdateInput): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('crop_reminder_steps')
    .update({ day_after: input.dayAfter, message: input.message })
    .eq('owner_id', ctx.user.id)
    .eq('id', input.id)
    .select('id')
  if (error) {
    const key = writeError(error)
    if (key === 'errors.saveFailed') log.error('[crops] update step', error.code)
    return { ok: false, error: key }
  }
  return data && data.length > 0 ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** A reminder removed from the shop's plan. */
export async function removeCropStep(id: string): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('crop_reminder_steps').delete().eq('owner_id', ctx.user.id).eq('id', id).select('id')
  if (error) {
    log.error('[crops] remove step', error.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  return data && data.length > 0 ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}
