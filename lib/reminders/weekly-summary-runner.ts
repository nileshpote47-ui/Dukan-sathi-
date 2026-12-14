import 'server-only'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { serverSecret } from '@/services/publishing/env'
import { getPushProvider } from '@/services/push/service'
import { pushTargets } from './plan'
import { sendClaimedPush } from './push-send'
import { weeklySummaryMessage, type WeeklySummaryRow } from './weekly-summary'

/*
 * The Monday weekly summary run (competitor features stage 18). pg_cron calls /api/reminders/weekly-summary on Monday
 * at 09:23 India time with the server secret. For each shop listed by weekly_summary_due() (summary on, a notification
 * phone, not sent this week) the week is claimed first (reminders_begin: once per shop and week), then last week's
 * numbers go to the owner's phones. No retries: next Monday is another summary.
 */

const RUN_BUDGET_MS = 50_000

export interface WeeklySummaryRunResult {
  shops: number
  sent: number
  failed: number
}

export async function runWeeklySummaries(now = new Date(), options?: { onlyBusinessId: string | null }): Promise<WeeklySummaryRunResult> {
  const result: WeeklySummaryRunResult = { shops: 0, sent: 0, failed: 0 }
  const secret = serverSecret()
  const push = getPushProvider()
  if (!secret || !push) return result
  const started = Date.now()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('weekly_summary_due', { p_secret: secret, p_now: now.toISOString() })
  if (error) {
    log.error('[weekly-summary] due', { code: error.code })
    return result
  }
  // Test mode: only the one test shop (never real shops sharing the database).
  const rows = ((data ?? []) as WeeklySummaryRow[]).filter((row) => !options || row.business_id === options.onlyBusinessId)
  for (const row of rows) {
    if (Date.now() - started > RUN_BUDGET_MS) break // the rest get no summary this week
    const targets = pushTargets(row.push)
    if (!targets.length) continue
    const sent = await sendClaimedPush({
      supabase,
      secret,
      push,
      businessId: row.business_id,
      kind: 'weekly_summary',
      periodEnd: row.week_end,
      targets,
      message: weeklySummaryMessage(row),
      logTag: '[weekly-summary]',
    })
    if (sent === 'already' || sent === 'error') continue
    result.shops++
    if (sent === 'sent') result.sent++
    else result.failed++
  }
  return result
}
