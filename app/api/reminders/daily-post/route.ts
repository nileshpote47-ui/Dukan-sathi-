import { NextResponse } from 'next/server'
import { log } from '@/lib/observability/log'
import { runDailyPostReminders } from '@/lib/reminders/daily-post-runner'
import { reminderTestOptions } from '@/lib/reminders/test-clock'
import { safeEqual } from '@/services/publishing/crypto'
import { serverSecret } from '@/services/publishing/env'

/*
 * POST /api/reminders/daily-post — the daily post reminder notifications (competitor features stage 9). Supabase
 * pg_cron calls it (through pg_net) one minute past each India-time hour, only when some owner chose that hour,
 * with "Authorization: Bearer <publishing server secret>". The database checks the secret again.
 */

export const maxDuration = 60

export async function POST(request: Request) {
  const secret = serverSecret()
  const header = request.headers.get('authorization') ?? ''
  if (!secret || !header.startsWith('Bearer ') || !safeEqual(header.slice(7), secret)) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  try {
    const test = await reminderTestOptions(request)
    const result = await runDailyPostReminders(test?.now, test ? { onlyBusinessId: test.businessId } : undefined)
    if (result.shops) log.info('[daily-post] run', result)
    return NextResponse.json({ ok: true, ...result })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
