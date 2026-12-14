import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_LANGUAGE } from '@/lib/config/languages'
import { DASHBOARD_NAV, liteTabFor } from '@/lib/config/navigation'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { WEEK_SUMMARY_PATH } from '@/lib/config/weekly-summary'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { isQuietWeek, lastWeekRange, summaryLines, weeklySummaryMessage, type WeekNumbers, type WeeklySummaryRow } from '@/lib/reminders/weekly-summary'
import { weeklySummarySchema } from '@/lib/validation/weekly-summary'
import { mockPushes } from '@/services/push/providers/mock'

const rpc = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc }) }))

// Monday 2026-12-14 09:23 India time = 03:53 UTC (the cron time). Last week: Monday 7 to Sunday 13 December, India time.
const NOW = new Date('2026-12-14T03:53:00Z')
const WEEK_END = '2026-12-13T18:30:00+00:00'
const SECRET = 'test-server-secret-0123456789abcdefghijklmnop'
const P256DH = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
const AUTH = 'AuthSecret0123456789ab'
const SHOP = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const MIGRATION = readdirSync('supabase/migrations').find((f) => f.endsWith('_weekly_summary.sql'))

const numbers = (over: Partial<WeekNumbers> = {}): WeekNumbers => ({
  has_website: true,
  visits: 7,
  posts_made: 3,
  posts_published: 0,
  new_customers: 2,
  ...over,
})

const row = (over: Partial<WeeklySummaryRow> = {}): WeeklySummaryRow => ({
  business_id: SHOP,
  owner_id: '9a111111-1111-1111-1111-111111111111',
  language: 'mr',
  week_start: '2026-12-06T18:30:00+00:00',
  week_end: WEEK_END,
  push: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/phone-ok', p256dh: P256DH, auth: AUTH }],
  ...numbers(),
  ...over,
})

describe('last week, India time', () => {
  it('is Monday to Sunday before the current India-time week', () => {
    expect(lastWeekRange(NOW)).toEqual({
      from: '2026-12-06T18:30:00.000Z',
      to: '2026-12-13T18:30:00.000Z',
      firstDay: '2026-12-07',
      lastDay: '2026-12-13',
    })
    // Mid-week and the first minute of Monday (India time) give the same week.
    expect(lastWeekRange(new Date('2026-12-16T10:00:00Z')).to).toBe('2026-12-13T18:30:00.000Z')
    expect(lastWeekRange(new Date('2026-12-13T18:30:00Z')).to).toBe('2026-12-13T18:30:00.000Z')
  })

  it('on Sunday night India time is still the week before', () => {
    // Sunday 13 December 23:59 India time = 18:29 UTC.
    expect(lastWeekRange(new Date('2026-12-13T18:29:00Z'))).toEqual({
      from: '2026-11-29T18:30:00.000Z',
      to: '2026-12-06T18:30:00.000Z',
      firstDay: '2026-11-30',
      lastDay: '2026-12-06',
    })
  })

  it('crosses the new year', () => {
    expect(lastWeekRange(new Date('2027-01-04T04:00:00Z'))).toMatchObject({ firstDay: '2026-12-28', lastDay: '2027-01-03' })
  })
})

describe('weekly summary words', () => {
  it('shows website visits only with a website, and published posts only when there were some', () => {
    expect(summaryLines(numbers()).map((l) => [l.key, l.value])).toEqual([
      ['visits', 7],
      ['made', 3],
      ['customers', 2],
    ])
    expect(summaryLines(numbers({ has_website: false, posts_published: 4 })).map((l) => l.key)).toEqual(['made', 'published', 'customers'])
  })

  it('says a quiet week honestly', () => {
    expect(isQuietWeek(numbers({ visits: 0, posts_made: 0, new_customers: 0 }))).toBe(true)
    expect(isQuietWeek(numbers({ visits: 0, posts_made: 0, new_customers: 0, posts_published: 1 }))).toBe(false)
    const quiet = weeklySummaryMessage(row({ language: 'mr', has_website: false, visits: 0, posts_made: 0, new_customers: 0 }))
    expect(quiet).toEqual({ title: mr['week.title'], body: mr['week.quiet'], url: WEEK_SUMMARY_PATH, tag: 'weekly-summary', lang: 'mr' })
  })

  it('lists the real numbers in the owner language', () => {
    expect(weeklySummaryMessage(row({ language: 'en' })).body).toBe(`${en['week.visits']}: 7 · ${en['week.made']}: 3 · ${en['week.customers']}: 2`)
    const marathi = weeklySummaryMessage(row({ language: 'mr', visits: 1234 }))
    expect(marathi.title).toBe(mr['week.title'])
    expect(marathi.body).toBe(`${mr['week.visits']}: ${new Intl.NumberFormat('mr-IN').format(1234)} · ${mr['week.made']}: ${new Intl.NumberFormat('mr-IN').format(3)} · ${mr['week.customers']}: ${new Intl.NumberFormat('mr-IN').format(2)}`)
    expect(weeklySummaryMessage(row({ language: 'xx' })).lang).toBe(DEFAULT_LANGUAGE)
    expect(weeklySummaryMessage(row({ language: null })).lang).toBe(DEFAULT_LANGUAGE)
  })

  it('has every word in English, Marathi and Hindi, with the same placeholders', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('week.') || k === 'nav.week')
    expect(keys.length).toBeGreaterThanOrEqual(22)
    // The privacy summary and page say what the Monday notification carries.
    expect(en['legal.privacy.s6']).toMatch(/Monday/)
    expect(mr['legal.privacy.s6']).toMatch(/सोमवारी/)
    expect(hi['legal.privacy.s6']).toMatch(/सोमवार/)
    expect(readFileSync('app/privacy/page.tsx', 'utf8')).toMatch(/every Monday morning/)
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    for (const dict of [mr, hi] as Record<string, string>[]) {
      for (const key of keys) {
        expect(dict[key], key).toBeTruthy()
        expect(holes(dict[key]), key).toBe(holes((en as Record<string, string>)[key]))
      }
    }
  })
})

describe('weekly summary wiring', () => {
  it('is on by default, counted once per shop and week, and sent on Monday morning India time', () => {
    expect(MIGRATION).toBeTruthy()
    const sql = readFileSync(`supabase/migrations/${MIGRATION}`, 'utf8')
    expect(sql).toContain('weekly_summary boolean not null default true')
    expect(sql).toContain("'weekly_summary'")
    expect(sql).toMatch(/publishing_assert_server\(p_secret\)/)
    // 03:53 UTC on Monday = 09:23 India time.
    expect(sql).toContain("cron.schedule('weekly-summary', '53 3 * * 1'")
  })

  it('takes only on or off from Settings, with a rate limit', () => {
    expect(weeklySummarySchema.safeParse({ on: true }).success).toBe(true)
    expect(weeklySummarySchema.safeParse({ on: false }).success).toBe(true)
    for (const bad of [{}, { on: 'true' }, { on: 1 }, { on: null }]) expect(weeklySummarySchema.safeParse(bad).success).toBe(false)
    expect(RATE_LIMITS.weekly_summary_save.limit).toBeGreaterThan(0)
    const action = readFileSync('app/dashboard/settings/weekly-summary-actions.ts', 'utf8')
    expect(action).toContain('requireUser')
    expect(action).toContain("allowRequest('weekly_summary_save')")
    expect(action).not.toMatch(/owner_id|user_id/)
  })

  it('has a cron route that is public to the proxy but secret-checked', () => {
    expect(PUBLIC_ROUTES).toContain('/api/reminders/weekly-summary')
    expect(existsSync('app/api/reminders/weekly-summary/route.ts')).toBe(true)
    const route = readFileSync('app/api/reminders/weekly-summary/route.ts', 'utf8')
    expect(route).toContain('safeEqual')
    expect(route).toContain('status: 401')
  })

  it('opens from My Dukaan (Lite and Pro) and from Settings', () => {
    const entry = DASHBOARD_NAV.find((item) => item.href === WEEK_SUMMARY_PATH)
    expect(entry).toMatchObject({ labelKey: 'nav.week', comingSoon: false })
    expect(liteTabFor(WEEK_SUMMARY_PATH)).toBe('/dashboard/my-dukaan')
    expect(readFileSync('components/lite/lite-my-dukaan.tsx', 'utf8')).toContain('WEEK_SUMMARY_PATH')
    expect(readFileSync('app/dashboard/settings/page.tsx', 'utf8')).toContain('id="weekly-summary"')
    expect(readFileSync('app/dashboard/week/page.tsx', 'utf8')).not.toContain('proOnly')
  })

  it('keeps dictionaries out of the browser and push keys out of the logs', () => {
    const choice = readFileSync('app/dashboard/settings/weekly-summary-choice.tsx', 'utf8')
    expect(choice.startsWith("'use client'")).toBe(true)
    expect(choice).not.toMatch(/^import (?!type )[^\n]*from '@\/lib\/i18n'$|lib\/i18n\/messages|lib\/reminders\/weekly-summary'/m)
    for (const file of ['lib/reminders/weekly-summary-runner.ts', 'lib/reminders/push-send.ts']) {
      const code = readFileSync(file, 'utf8')
      expect(code, file).not.toMatch(/log\.\w+\([^)]*(endpoint|p256dh|auth\b|secret)/)
    }
  })
})

describe('weekly summary run', () => {
  const saved = { ...process.env }
  beforeEach(() => {
    rpc.mockReset()
    process.env.PUBLISHING_SERVER_SECRET = SECRET
    process.env.PUSH_PROVIDER = 'mock'
    delete process.env.VERCEL_ENV
    mockPushes.length = 0
  })
  afterEach(() => {
    process.env = { ...saved }
  })

  it('claims the week, sends to each phone, forgets a gone phone and marks it sent', async () => {
    const due = row({
      push: [
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-ok', p256dh: P256DH, auth: AUTH },
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-gone', p256dh: P256DH, auth: AUTH },
      ],
    })
    const calls: [string, Record<string, unknown>][] = []
    rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      calls.push([name, args])
      if (name === 'weekly_summary_due') return { data: [due, row({ business_id: '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', push: [] })], error: null }
      if (name === 'reminders_begin') return { data: 'claim-1', error: null }
      return { data: null, error: null }
    })
    const { runWeeklySummaries } = await import('@/lib/reminders/weekly-summary-runner')
    expect(await runWeeklySummaries(NOW)).toEqual({ shops: 1, sent: 1, failed: 0 })
    expect(calls[0]).toEqual(['weekly_summary_due', { p_secret: SECRET, p_now: NOW.toISOString() }])
    expect(calls.filter(([n]) => n === 'reminders_begin').map(([, a]) => a)).toEqual([
      { p_secret: SECRET, p_business_id: SHOP, p_kind: 'weekly_summary', p_period_end: WEEK_END, p_stage: 0, p_channel: 'push' },
    ])
    expect(calls.filter(([n]) => n === 'reminders_push_result').map(([, a]) => [a.p_endpoint, a.p_gone])).toEqual([
      ['https://fcm.googleapis.com/fcm/send/phone-ok', false],
      ['https://fcm.googleapis.com/fcm/send/phone-gone', true],
    ])
    expect(calls.filter(([n]) => n === 'reminders_finish').map(([, a]) => [a.p_id, a.p_status])).toEqual([['claim-1', 'sent']])
    expect(mockPushes).toHaveLength(1)
    expect(mockPushes[0].payload).toMatchObject({ title: mr['week.title'], url: WEEK_SUMMARY_PATH, tag: 'weekly-summary' })
  })

  it('sends nothing for a week already claimed, and marks failed when no phone took it', async () => {
    rpc.mockImplementation(async (name: string) => (name === 'weekly_summary_due' ? { data: [row()], error: null } : { data: null, error: null }))
    const { runWeeklySummaries } = await import('@/lib/reminders/weekly-summary-runner')
    expect(await runWeeklySummaries(NOW)).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(mockPushes).toHaveLength(0)
    expect(rpc).not.toHaveBeenCalledWith('reminders_finish', expect.anything())

    rpc.mockReset()
    rpc.mockImplementation(async (name: string) => {
      if (name === 'weekly_summary_due')
        return { data: [row({ push: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/phone-gone', p256dh: P256DH, auth: AUTH }] })], error: null }
      if (name === 'reminders_begin') return { data: 'claim-2', error: null }
      return { data: null, error: null }
    })
    expect(await runWeeklySummaries(NOW)).toEqual({ shops: 1, sent: 0, failed: 1 })
    expect(rpc).toHaveBeenCalledWith('reminders_finish', { p_secret: SECRET, p_id: 'claim-2', p_status: 'failed' })
  })

  it('touches only the test shop in test mode, and nothing without the server secret', async () => {
    rpc.mockImplementation(async (name: string) => (name === 'weekly_summary_due' ? { data: [row()], error: null } : { data: 'claim', error: null }))
    const { runWeeklySummaries } = await import('@/lib/reminders/weekly-summary-runner')
    expect(await runWeeklySummaries(NOW, { onlyBusinessId: null })).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(await runWeeklySummaries(NOW, { onlyBusinessId: SHOP })).toEqual({ shops: 1, sent: 1, failed: 0 })
    delete process.env.PUBLISHING_SERVER_SECRET
    rpc.mockClear()
    expect(await runWeeklySummaries(NOW)).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(rpc).not.toHaveBeenCalled()
  })
})
