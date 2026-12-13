import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import { monthRangeIso, parseYearMonth } from '@/lib/utils/datetime'

export interface NearbyMonth {
  /** When this month's comparison was made (India time month), or null when it is still open. */
  comparedAt: string | null
  /** The 1st of next month, India time: when the next comparison opens. */
  nextAt: string
}

/** Whether the signed-in owner already compared this month. Only the owner's own rows are visible (RLS). */
export async function getNearbyMonth(now: Date = new Date()): Promise<NearbyMonth> {
  const user = await requireUser()
  const supabase = await createClient()
  const { start, end } = monthRangeIso(parseYearMonth(undefined, now))
  const { data, error } = await supabase
    .from('nearby_checks')
    .select('checked_at')
    .eq('owner_id', user.id)
    .eq('kind', 'compare')
    .gte('checked_at', start)
    .order('checked_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error('Could not load nearby checks')
  return { comparedAt: data?.checked_at ?? null, nextAt: end }
}
