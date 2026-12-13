import { NextResponse } from 'next/server'
import { stopReminderEmails } from '@/lib/reminders/stop'

/*
 * POST /api/reminders/unsubscribe?t=<token> — one-click unsubscribe (RFC 8058) from a reminder email's
 * List-Unsubscribe header: mail apps POST here when the owner taps "Unsubscribe". Only POST turns emails off (link
 * checkers open links with GET); the link in the email body opens /reminders/stop, which asks first.
 */

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('t')
  const ok = await stopReminderEmails(token)
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 })
}
