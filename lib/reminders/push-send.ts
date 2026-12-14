import 'server-only'
import { log } from '@/lib/observability/log'
import type { createClient } from '@/lib/supabase/server'
import type { PushPayload, PushProvider, PushTarget } from '@/services/push/types'

/*
 * One phone notification for one shop and period, claimed first (shared by the daily post reminder, stage 9, and the
 * weekly summary, stage 18). reminders_begin() records the claim (once per shop, kind and period); then the message
 * goes to each of the owner's phones (a phone the push service says is gone is forgotten), and the claim is marked
 * sent when at least one phone took it, else failed. No retries: the next period is another notification.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>

export type ClaimedPushResult = 'sent' | 'failed' | 'already' | 'error'

export async function sendClaimedPush(input: {
  supabase: Supabase
  secret: string
  push: PushProvider
  businessId: string
  kind: 'daily_post' | 'weekly_summary'
  periodEnd: string
  targets: PushTarget[]
  message: PushPayload
  logTag: string
}): Promise<ClaimedPushResult> {
  const { supabase, secret, push, logTag } = input
  const { data: id, error: beginError } = await supabase.rpc('reminders_begin', {
    p_secret: secret,
    p_business_id: input.businessId,
    p_kind: input.kind,
    p_period_end: input.periodEnd,
    p_stage: 0,
    p_channel: 'push',
  })
  if (beginError) {
    log.error(`${logTag} begin`, { code: beginError.code })
    return 'error'
  }
  if (!id) return 'already'
  let delivered = 0
  for (const target of input.targets) {
    try {
      const sent = await push.send(target, input.message)
      if (sent.ok) delivered++
      if (sent.ok || sent.gone) {
        const { error: resultError } = await supabase.rpc('reminders_push_result', { p_secret: secret, p_endpoint: target.endpoint, p_gone: !sent.ok })
        if (resultError) log.warn(`${logTag} push result`, { code: resultError.code })
      }
    } catch {
      // One phone failing does not stop the others.
    }
  }
  const status = delivered > 0 ? 'sent' : 'failed'
  const { error: finishError } = await supabase.rpc('reminders_finish', { p_secret: secret, p_id: id, p_status: status })
  if (finishError) log.error(`${logTag} finish`, { code: finishError.code })
  return status
}
