import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { nextFreeSlot, slotTime, sortSlots, type PostingSlot, type SlotOccurrence } from '@/lib/calendar/slots'
import { PUBLISHING_LIMITS } from '@/lib/config/publishing'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/** The owner's weekly posting slots, Monday first. */
export const listPostingSlots = cache(async (): Promise<PostingSlot[]> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('posting_slots').select('id, weekday, slot_time').eq('owner_id', user.id)
  if (error) {
    log.error('[slots] list', error.code)
    return []
  }
  return sortSlots((data ?? []).map((s) => ({ id: s.id, weekday: s.weekday, time: slotTime(s.slot_time) })))
})

/** Times already planned between two moments: posts waiting to go out and content planned for a date. */
export async function listBusyTimes(startIso: string, endIso: string): Promise<string[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const [jobs, items] = await Promise.all([
    supabase
      .from('publishing_jobs')
      .select('scheduled_for')
      .eq('owner_id', user.id)
      .in('status', ['QUEUED', 'SENDING', 'PUBLISHED'])
      .gte('scheduled_for', startIso)
      .lt('scheduled_for', endIso),
    supabase.from('content_items').select('scheduled_for').eq('owner_id', user.id).eq('status', 'SCHEDULED').gte('scheduled_for', startIso).lt('scheduled_for', endIso),
  ])
  if (jobs.error) log.error('[slots] busy jobs', jobs.error.code)
  if (items.error) log.error('[slots] busy items', items.error.code)
  return [...(jobs.data ?? []), ...(items.data ?? [])].flatMap((r) => (r.scheduled_for ? [r.scheduled_for] : []))
}

/** "Next free slot" for the publish sheet: the owner's next weekly slot with nothing planned near it. */
export async function getNextFreeSlot(now = new Date()): Promise<SlotOccurrence | null> {
  const slots = await listPostingSlots()
  if (!slots.length) return null
  const busy = await listBusyTimes(new Date(now.getTime() - 3_600_000).toISOString(), new Date(now.getTime() + (PUBLISHING_LIMITS.maxDaysAhead + 1) * 86_400_000).toISOString())
  return nextFreeSlot(slots, busy, now)
}
