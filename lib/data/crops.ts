import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { CROP_KINDS, CROP_STEPS_PER_CROP_MAX, CROPS_PER_CUSTOMER_MAX, isCropKind } from '@/lib/config/crops'
import { CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { dueReminders, type CropReminder, type CropStep, type CustomerCrop } from '@/lib/customers/crops'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { istDateKey } from '@/lib/utils/datetime'

/*
 * Farmers' crops and the shop's crop reminder plan (competitor features stage 29), read-only and only the owner's own
 * rows (DAL + owner filter + RLS). Home must never break: any error gives an empty list.
 */

/** Every crop noted for the owner's customers, newest sowing first. */
export const listCustomerCrops = cache(async (): Promise<CustomerCrop[]> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('customer_crops')
    .select('id, contact_id, crop, sown_on')
    .eq('owner_id', user.id)
    .order('sown_on', { ascending: false })
    .limit(CUSTOMER_LIST_MAX * CROPS_PER_CUSTOMER_MAX)
  if (error) {
    log.error('[crops] list', error.code)
    return []
  }
  return (data ?? []).flatMap((row) => (isCropKind(row.crop) ? [{ id: row.id, contactId: row.contact_id, crop: row.crop, sownOn: row.sown_on }] : []))
})

/** The shop's reminder plan, by crop and day. */
export const listCropSteps = cache(async (): Promise<CropStep[]> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('crop_reminder_steps')
    .select('id, crop, day_after, message')
    .eq('owner_id', user.id)
    .order('crop')
    .order('day_after')
    .limit(CROP_STEPS_PER_CROP_MAX * CROP_KINDS.length)
  if (error) {
    log.error('[crops] steps', error.code)
    return []
  }
  return (data ?? []).flatMap((row) => (isCropKind(row.crop) ? [{ id: row.id, crop: row.crop, dayAfter: row.day_after, message: row.message }] : []))
})

export interface DueCropReminder extends CropReminder {
  name: string | null
  phone: string
}

/**
 * Reminders to send today (and the last CROP_REMINDER_LATE_DAYS days), only to customers who still want messages, for
 * the Home card and the crops page.
 */
export const getDueCropReminders = cache(async (now: Date = new Date()): Promise<DueCropReminder[]> => {
  const [crops, steps] = await Promise.all([listCustomerCrops(), listCropSteps()])
  if (crops.length === 0 || steps.length === 0) return []
  const due = dueReminders(crops, steps, istDateKey(now))
  if (due.length === 0) return []
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('whatsapp_contacts')
    .select('id, name, phone_e164')
    .eq('owner_id', user.id)
    .is('opted_out_at', null)
    .in('id', [...new Set(due.map((r) => r.crop.contactId))])
  if (error) {
    log.error('[crops] due customers', error.code)
    return []
  }
  const customers = new Map((data ?? []).map((row) => [row.id, row]))
  return due.flatMap((reminder) => {
    const customer = customers.get(reminder.crop.contactId)
    return customer ? [{ ...reminder, name: customer.name, phone: customer.phone_e164 }] : []
  })
})

/** Whether the shop has noted any crop or written any reminder (shows the crops card on the customers page). */
export async function hasCropData(): Promise<boolean> {
  const [crops, steps] = await Promise.all([listCustomerCrops(), listCropSteps()])
  return crops.length > 0 || steps.length > 0
}
