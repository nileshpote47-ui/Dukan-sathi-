import 'server-only'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { serverSecret } from '@/services/publishing/env'
import { getPushProvider } from '@/services/push/service'
import { dailyPostMessage, type DailyPostRow } from './daily-post'
import { pushTargets } from './plan'
import { sendClaimedPush } from './push-send'

/*
 * The hourly daily-post reminder run (competitor features stage 9). pg_cron calls /api/reminders/daily-post one
 * minute past each India-time hour with the server secret, only when some owner chose that hour. For each shop
 * listed by daily_post_due() (chosen hour, a notification phone, not reminded today, nothing published today) the
 * day is claimed first (reminders_begin: once per shop and India-time day), then the notification goes to the
 * owner's phones, then the claim is marked sent/failed/skipped. No retries: tomorrow is another reminder.
 */

const RUN_BUDGET_MS = 50_000

export interface DailyPostRunResult {
  shops: number
  sent: number
  failed: number
}

export async function runDailyPostReminders(now = new Date(), options?: { onlyBusinessId: string | null }): Promise<DailyPostRunResult> {
  const result: DailyPostRunResult = { shops: 0, sent: 0, failed: 0 }
  const secret = serverSecret()
  const push = getPushProvider()
  if (!secret || !push) return result
  const started = Date.now()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('daily_post_due', { p_secret: secret, p_now: now.toISOString() })
  if (error) {
    log.error('[daily-post] due', { code: error.code })
    return result
  }
  // Test mode: only the one test shop (never real shops sharing the database).
  const rows = ((data ?? []) as DailyPostRow[]).filter((row) => !options || row.business_id === options.onlyBusinessId)
  for (const row of rows) {
    if (Date.now() - started > RUN_BUDGET_MS) break // the rest are not reminded this hour
    const targets = pushTargets(row.push)
    const message = dailyPostMessage(row, now)
    if (!targets.length || !message) continue
    const sent = await sendClaimedPush({
      supabase,
      secret,
      push,
      businessId: row.business_id,
      kind: 'daily_post',
      periodEnd: row.day_start,
      targets,
      message,
      logTag: '[daily-post]',
    })
    if (sent === 'already' || sent === 'error') continue // already reminded today, or not claimed
    result.shops++
    if (sent === 'sent') result.sent++
    else result.failed++
  }
  return result
}
