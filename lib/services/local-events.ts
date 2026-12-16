import 'server-only'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { LocalEventAddInput } from '@/lib/validation/local-events'

/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32). Writes only the signed-in owner's own rows for their own shop
 * (owner_id from the session; RLS and the (business_id, owner_id) foreign key check it again). The database also
 * refuses an event that is over, more than 366 days ahead, longer than 15 days, or the 21st not over yet; those
 * refusals read as their rule, never as a raw error. An event is never changed: it is removed and noted again.
 */

type Result = { ok: true } | { ok: false; error: MessageKey }

async function ownerContext() {
  const user = await requireUser()
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return null
  return { user, business }
}

/** A refused write reads as the rule it broke. */
function writeError(error: { code?: string; message?: string }): MessageKey {
  const message = error.message ?? ''
  if (error.code === '23505') return 'jatra.add.duplicate'
  if (error.code === '23514') {
    if (message.includes('at most 20 local events')) return 'jatra.add.tooMany'
    if (message.includes('is over')) return 'jatra.add.over'
    if (message.includes('366 days ahead')) return 'jatra.add.tooFar'
    if (message.includes('local_events_days_check')) return 'jatra.add.tooLong'
  }
  return 'errors.saveFailed'
}

/** A local fair or festival noted for the owner's shop. */
export async function addLocalEvent(input: LocalEventAddInput): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { error } = await supabase.from('local_events').insert({
    business_id: ctx.business.id,
    owner_id: ctx.user.id,
    name: input.name,
    starts_on: input.startsOn,
    ends_on: input.endsOn,
  })
  if (error) {
    const key = writeError(error)
    if (key === 'errors.saveFailed') log.error('[local-events] add', error.code)
    return { ok: false, error: key }
  }
  return { ok: true }
}

/** A local event removed (a changed one is removed and noted again). */
export async function removeLocalEvent(id: string): Promise<Result> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('local_events').delete().eq('owner_id', ctx.user.id).eq('id', id).select('id')
  if (error) {
    log.error('[local-events] remove', error.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  return data && data.length > 0 ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}
