import { NextResponse } from 'next/server'
import { log } from '@/lib/observability/log'
import { runReminders } from '@/lib/reminders/runner'
import { reminderTestOptions } from '@/lib/reminders/test-clock'
import { safeEqual } from '@/services/publishing/crypto'
import { serverSecret } from '@/services/publishing/env'

/*
 * POST /api/reminders/run — the daily reminder emails and phone notifications (competitor features stage 7).
 * Supabase pg_cron calls it (through pg_net) once a day, only when some shop has a reminder window open, with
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
    const result = await runReminders(test?.now, test ? { onlyBusinessId: test.businessId } : undefined)
    if (result.shops) log.info('[reminders] run', result)
    return NextResponse.json({ ok: true, ...result })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
