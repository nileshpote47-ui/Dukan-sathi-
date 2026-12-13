import 'server-only'
import { istDateKey } from '@/lib/utils/datetime'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Today's India-time day key for "सणाची ऑफर". Automated tests may fix it with FESTIVAL_TEST_TODAY=YYYY-MM-DD so the
 * festival window can be tested on any date; it is ignored on every Vercel deployment (preview and production).
 */
export function festivalToday(now: Date = new Date()): string {
  const fixed = process.env.FESTIVAL_TEST_TODAY
  if (fixed && DAY_KEY.test(fixed) && !process.env.VERCEL) return fixed
  return istDateKey(now)
}
