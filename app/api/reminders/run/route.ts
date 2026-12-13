import { NextResponse } from 'next/server'
import { log } from '@/lib/observability/log'
import { runReminders } from '@/lib/reminders/runner'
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
    const test = await testOptions(request)
    const result = await runReminders(test?.now, test ? { onlyBusinessId: test.businessId } : undefined)
    if (result.shops) log.info('[reminders] run', result)
    return NextResponse.json({ ok: true, ...result })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/**
 * Automated tests only (REMINDERS_TEST_CLOCK=1 outside production): a fixed "now" and the ONE test shop to remind.
 * A test server shares the database with real shops, so in this mode no other shop is ever touched (without a valid
 * businessId nothing is sent). Production always uses the real time and all shops.
 */
async function testOptions(request: Request): Promise<{ now: Date | undefined; businessId: string | null } | null> {
  if (process.env.REMINDERS_TEST_CLOCK !== '1' || process.env.VERCEL_ENV === 'production') return null
  try {
    const body = (await request.json()) as { now?: unknown; businessId?: unknown }
    const date = typeof body.now === 'string' ? new Date(body.now) : null
    const businessId = typeof body.businessId === 'string' && UUID.test(body.businessId) ? body.businessId : null
    return { now: date && !Number.isNaN(date.getTime()) ? date : undefined, businessId }
  } catch {
    return { now: undefined, businessId: null }
  }
}
