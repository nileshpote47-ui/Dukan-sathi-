import 'server-only'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { MAX_POSTING_SLOTS } from '@/lib/calendar/slots'
import { createClient } from '@/lib/supabase/server'
import type { PostingSlotInput } from '@/lib/validation/posting-slots'
import { dbError, type ServiceResult } from './errors'

/*
 * Weekly posting slot writes. Callers validate with lib/validation/posting-slots.ts first. The business is
 * resolved from the session; row level security, the composite foreign key and the posting_slots_limit
 * trigger check ownership and the limit again in the database.
 */

/** Add slots, skipping ones the owner already has. */
export async function addPostingSlots(slots: PostingSlotInput[]): Promise<ServiceResult> {
  const user = await requireUser()
  const business = await getBusiness()
  if (!business) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data: existing, error: readError } = await supabase.from('posting_slots').select('weekday, slot_time').eq('owner_id', user.id)
  if (readError) return dbError(readError)
  const have = new Set((existing ?? []).map((s) => `${s.weekday}|${s.slot_time.slice(0, 5)}`))
  const fresh = slots.filter((s, i) => !have.has(`${s.weekday}|${s.time}`) && slots.findIndex((x) => x.weekday === s.weekday && x.time === s.time) === i)
  if (!fresh.length) return { ok: false, error: 'slots.error.exists' }
  if ((existing?.length ?? 0) + fresh.length > MAX_POSTING_SLOTS) return { ok: false, error: 'slots.error.limit' }
  const { error } = await supabase
    .from('posting_slots')
    .insert(fresh.map((s) => ({ business_id: business.id, weekday: s.weekday, slot_time: s.time })))
  if (error) return error.message.includes('posting slot limit') ? { ok: false, error: 'slots.error.limit' } : dbError(error)
  return { ok: true }
}

export async function removePostingSlot(id: string): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.from('posting_slots').delete().eq('owner_id', user.id).eq('id', id)
  return error ? dbError(error) : { ok: true }
}
