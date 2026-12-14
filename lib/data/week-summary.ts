import 'server-only'
import { cache } from 'react'
import { getBusiness } from '@/lib/auth/dal'
import { log } from '@/lib/observability/log'
import { lastWeekRange, type WeekNumbers } from '@/lib/reminders/weekly-summary'
import { createClient } from '@/lib/supabase/server'

/*
 * "आठवड्याचा हिशोब" (competitor features stage 18): last week's numbers of the signed-in owner's own shop, from
 * week_summary() (security invoker: row level security keeps it to the owner's own rows) — the same numbers as the
 * Monday notification. Null when there is no shop or the read failed (the page then says it could not load).
 */

export interface LastWeekSummary extends WeekNumbers {
  firstDay: string
  lastDay: string
}

export const getLastWeekSummary = cache(async (): Promise<LastWeekSummary | null> => {
  const business = await getBusiness()
  if (!business) return null
  const range = lastWeekRange(new Date())
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('week_summary', { p_business_id: business.id, p_from: range.from, p_to: range.to })
  const row = data?.[0]
  if (error || !row) {
    if (error) log.error('[week-summary] read', error.code)
    return null
  }
  return { ...row, firstDay: range.firstDay, lastDay: range.lastDay }
})
