import 'server-only'

/*
 * Automated tests only (REMINDERS_TEST_CLOCK=1 outside production): a fixed "now" and the ONE test shop to remind,
 * read from the run request's body. A test server shares the database with real shops, so in this mode no other
 * shop is ever touched (without a valid businessId nothing is sent). Production always uses the real time and all
 * shops. Used by /api/reminders/run (stage 7), /api/reminders/daily-post (stage 9) and /api/reminders/weekly-summary
 * (stage 18).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function reminderTestOptions(request: Request): Promise<{ now: Date | undefined; businessId: string | null } | null> {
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
