import { NextResponse } from 'next/server'
import { log } from '@/lib/observability/log'
import { reminderTestOptions } from '@/lib/reminders/test-clock'
import { runWeeklySummaries } from '@/lib/reminders/weekly-summary-runner'
import { safeEqual } from '@/services/publishing/crypto'
import { serverSecret } from '@/services/publishing/env'

/*
 * POST /api/reminders/weekly-summary — last week's numbers as a phone notification (competitor features stage 18).
 * Supabase pg_cron calls it (through pg_net) on Monday at 09:23 India time, only when some owner can get it, with
 * "Authorization: Bearer <publishing server secret>". The database checks the secret again.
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
    const result = await runWeeklySummaries(test?.now, test ? { onlyBusinessId: test.businessId } : undefined)
    if (result.shops) log.info('[weekly-summary] run', result)
    return NextResponse.json({ ok: true, ...result })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
