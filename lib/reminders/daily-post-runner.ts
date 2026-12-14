import 'server-only'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { serverSecret } from '@/services/publishing/env'
import { getPushProvider } from '@/services/push/service'
import { dailyPostMessage, type DailyPostRow } from './daily-post'
import { pushTargets } from './plan'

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
    const { data: id, error: beginError } = await supabase.rpc('reminders_begin', {
      p_secret: secret,
      p_business_id: row.business_id,
      p_kind: 'daily_post',
      p_period_end: row.day_start,
      p_stage: 0,
      p_channel: 'push',
    })
    if (beginError) {
      log.error('[daily-post] begin', { code: beginError.code })
      continue
    }
    if (!id) continue // already reminded today
    result.shops++
    let delivered = 0
    for (const target of targets) {
      try {
        const sent = await push.send(target, message)
        if (sent.ok) delivered++
        if (sent.ok || sent.gone) {
          const { error: resultError } = await supabase.rpc('reminders_push_result', { p_secret: secret, p_endpoint: target.endpoint, p_gone: !sent.ok })
          if (resultError) log.warn('[daily-post] push result', { code: resultError.code })
        }
      } catch {
        // One phone failing does not stop the others.
      }
    }
    const status = delivered > 0 ? 'sent' : 'failed'
    if (status === 'sent') result.sent++
    else result.failed++
    const { error: finishError } = await supabase.rpc('reminders_finish', { p_secret: secret, p_id: id, p_status: status })
    if (finishError) log.error('[daily-post] finish', { code: finishError.code })
  }
  return result
}
