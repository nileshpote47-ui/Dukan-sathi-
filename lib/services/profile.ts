import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'
import type { OfferingPrices, OfferingValues, WeeklyHours } from '@/lib/validation/profile'
import { dbError, type ServiceResult } from './errors'

/*
 * Lite business profile writes (Phase 10, Stage C): products/services and weekly opening hours.
 * Callers validate with lib/validation/profile.ts first. Each function resolves the signed-in owner itself;
 * RLS, the composite foreign key and the business_offerings_guard trigger (max 50, own READY photo) enforce
 * the same rules in the database.
 */

export async function saveWeeklyHours(hours: WeeklyHours): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('businesses')
    .update({ opening_hours_weekly: hours as unknown as Json })
    .eq('owner_id', user.id)
    .select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

export async function addOffering(businessId: string, values: OfferingValues): Promise<ServiceResult<{ id: string }>> {
  const user = await requireUser()
  const supabase = await createClient()
  const { count } = await supabase.from('business_offerings').select('id', { count: 'exact', head: true }).eq('owner_id', user.id)
  const { data, error } = await supabase
    .from('business_offerings')
    .insert({
      business_id: businessId,
      name: values.name,
      kind: values.kind,
      price_text: values.price_text,
      photo_asset_id: values.photo_asset_id,
      sort_order: Math.min(count ?? 0, 1000),
    })
    .select('id')
    .single()
  if (error) {
    if (error.message?.includes('offerings:limit')) return { ok: false, error: 'profile.offerings.limit' }
    if (error.message?.includes('offerings:photo')) return { ok: false, error: 'media.error.notFound' }
    return dbError(error)
  }
  return { ok: true, data: { id: data.id } }
}

/**
 * New prices from the rate card (competitor features stage 2): only `price_text` of the owner's own products and
 * services changes (RLS and the column grant allow nothing else). Every id must be one of the owner's.
 */
export async function updateOfferingPrices(prices: OfferingPrices): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  for (const { id, price_text } of prices) {
    const { data, error } = await supabase.from('business_offerings').update({ price_text }).eq('owner_id', user.id).eq('id', id).select('id')
    if (error) return dbError(error)
    if (!data?.length) return { ok: false, error: 'errors.saveFailed' }
  }
  return { ok: true }
}

export async function removeOffering(id: string): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('business_offerings').delete().eq('owner_id', user.id).eq('id', id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** The shop's UPI ID (or none), for the counter QR (competitor features stage 3). Only this column changes. */
export async function saveUpiId(upiId: string | null): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('businesses').update({ upi_id: upiId }).eq('owner_id', user.id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

