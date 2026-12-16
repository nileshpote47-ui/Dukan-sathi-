import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { LOCAL_EVENTS_MAX } from '@/lib/config/local-events'
import type { LocalEvent } from '@/lib/customers/local-events'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { istDateKey } from '@/lib/utils/datetime'

/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32), read-only and only the owner's own rows (DAL + owner filter +
 * RLS). Home must never break: any error gives an empty list.
 */

/** The shop's local fairs and festivals that are not over yet (India time), soonest first. */
export const listLocalEvents = cache(async (): Promise<LocalEvent[]> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('local_events')
    .select('id, name, starts_on, ends_on')
    .eq('owner_id', user.id)
    .gte('ends_on', istDateKey(new Date()))
    .order('starts_on')
    .order('name')
    .limit(LOCAL_EVENTS_MAX)
  if (error) {
    log.error('[local-events] list', error.code)
    return []
  }
  return (data ?? []).map((row) => ({ id: row.id, name: row.name, startsOn: row.starts_on, endsOn: row.ends_on }))
})
