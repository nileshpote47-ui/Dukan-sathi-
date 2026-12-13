import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { DEFAULT_LANGUAGE } from '@/lib/config/languages'
import { DAILY_POST_HOUR_RANGE, DAILY_POST_HOURS, isDailyPostHour } from '@/lib/config/daily-post'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { presentIdeas } from '@/lib/ideas/present'
import { ideasForToday } from '@/lib/ideas/today'
import { dailyPostMessage, type DailyPostRow } from '@/lib/reminders/daily-post'
import { istDateKey } from '@/lib/utils/datetime'
import { dailyPostSchema } from '@/lib/validation/daily-post'
import { mockPushes } from '@/services/push/providers/mock'

const rpc = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc }) }))

// 2026-12-14 08:10 India time = 02:40 UTC; the India-time day starts at 2026-12-13 18:30 UTC.
const NOW = new Date('2026-12-14T02:40:00Z')
const DAY_START = '2026-12-13T18:30:00+00:00'
const SECRET = 'test-server-secret-0123456789abcdefghijklmnop'
const P256DH = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
const AUTH = 'AuthSecret0123456789ab'
const SHOP = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

const MIGRATION = readdirSync('supabase/migrations').find((f) => f.endsWith('_daily_post_reminder.sql'))

const row = (over: Partial<DailyPostRow> = {}): DailyPostRow => ({
  business_id: SHOP,
  owner_id: '9a111111-1111-1111-1111-111111111111',
  language: 'mr',
  category: 'grocery',
  day_start: DAY_START,
  ready_title: null,
  push: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/phone-ok', p256dh: P256DH, auth: AUTH }],
  ...over,
})

describe('daily post reminder words', () => {
  it('names the ready post, short and tidy, and opens Home', () => {
    const message = dailyPostMessage(row({ ready_title: '  Diwali   offer\n on sweets ' }), NOW)!
    expect(message).toEqual({
      url: '/dashboard',
      tag: 'daily-post',
      lang: 'mr',
      title: mr['daily.push.readyTitle'],
      body: getTranslator('mr')('daily.push.readyBody', { title: 'Diwali offer on sweets' }),
    })
    const long = dailyPostMessage(row({ ready_title: 'x'.repeat(200) }), NOW)!
    expect(long.body.startsWith(`${'x'.repeat(79)}…`)).toBe(true)
  })

  it("gives today's first idea (the same one Home shows) when nothing is ready", () => {
    const t = getTranslator('hi')
    const idea = presentIdeas(ideasForToday(istDateKey(NOW), exampleGroupFor('grocery')), t)[0]
    const message = dailyPostMessage(row({ language: 'hi', ready_title: '' }), NOW)!
    expect(message.title).toBe(hi['daily.push.ideaTitle'])
    expect(message.body).toBe(t('daily.push.ideaBody', { idea: idea.title }))
    expect(message.lang).toBe('hi')
  })

  it('falls back to the default language for an unknown one', () => {
    expect(dailyPostMessage(row({ language: 'xx', ready_title: 'Sale' }), NOW)!.title).toBe(en['daily.push.readyTitle'])
    expect(dailyPostMessage(row({ language: null, ready_title: 'Sale' }), NOW)!.lang).toBe(DEFAULT_LANGUAGE)
  })

  it('has every word in English, Marathi and Hindi, with the same placeholders', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('daily.'))
    expect(keys.length).toBeGreaterThanOrEqual(18)
    for (const hour of DAILY_POST_HOURS) expect(keys).toContain(`daily.hour.${hour}`)
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    for (const dict of [mr, hi] as Record<string, string>[]) {
      for (const key of keys) {
        expect(dict[key], key).toBeTruthy()
        expect(holes(dict[key]), key).toBe(holes((en as Record<string, string>)[key]))
      }
    }
    for (const dict of [en, mr, hi] as Record<string, string>[]) expect(dict['legal.privacy.s6']).toMatch(/Settings/)
  })
})

describe('daily post reminder settings', () => {
  it('offers only India-time hours the database accepts', () => {
    for (const hour of DAILY_POST_HOURS) {
      expect(hour).toBeGreaterThanOrEqual(DAILY_POST_HOUR_RANGE.min)
      expect(hour).toBeLessThanOrEqual(DAILY_POST_HOUR_RANGE.max)
      expect(isDailyPostHour(hour)).toBe(true)
    }
    expect(isDailyPostHour(9)).toBe(false)
    expect(isDailyPostHour('8')).toBe(false)
    expect(MIGRATION).toBeTruthy()
    const sql = readFileSync(`supabase/migrations/${MIGRATION}`, 'utf8')
    expect(sql).toContain(`daily_post_hour between ${DAILY_POST_HOUR_RANGE.min} and ${DAILY_POST_HOUR_RANGE.max}`)
    expect(sql).toContain("'daily_post'")
    expect(sql).toContain("cron.schedule('daily-post-reminder', '31 * * * *'")
    expect(sql).toMatch(/publishing_assert_server\(p_secret\)/)
  })

  it('accepts a listed hour or off, nothing else', () => {
    expect(dailyPostSchema.safeParse({ hour: 8 }).success).toBe(true)
    expect(dailyPostSchema.safeParse({ hour: null }).success).toBe(true)
    for (const bad of [{ hour: 9 }, { hour: 8.5 }, { hour: '8' }, {}, { hour: 25 }]) expect(dailyPostSchema.safeParse(bad).success).toBe(false)
  })

  it('has a rate limit and a cron route that is public to the proxy but secret-checked', () => {
    expect(RATE_LIMITS.daily_post_save.limit).toBeGreaterThan(0)
    expect(PUBLIC_ROUTES).toContain('/api/reminders/daily-post')
    expect(existsSync('app/api/reminders/daily-post/route.ts')).toBe(true)
    const route = readFileSync('app/api/reminders/daily-post/route.ts', 'utf8')
    expect(route).toContain('safeEqual')
    expect(route).toContain('status: 401')
  })
})

describe('daily post reminder run', () => {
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

  it('claims the day, sends to each phone, forgets a gone phone and marks it sent', async () => {
    const due = row({
      ready_title: 'Diwali offer',
      push: [
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-ok', p256dh: P256DH, auth: AUTH },
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-gone', p256dh: P256DH, auth: AUTH },
      ],
    })
    const calls: [string, Record<string, unknown>][] = []
    rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      calls.push([name, args])
      if (name === 'daily_post_due') return { data: [due, row({ business_id: '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', push: [] })], error: null }
      if (name === 'reminders_begin') return { data: 'claim-1', error: null }
      return { data: null, error: null }
    })
    const { runDailyPostReminders } = await import('@/lib/reminders/daily-post-runner')
    expect(await runDailyPostReminders(NOW)).toEqual({ shops: 1, sent: 1, failed: 0 })
    expect(calls[0]).toEqual(['daily_post_due', { p_secret: SECRET, p_now: NOW.toISOString() }])
    expect(calls.filter(([n]) => n === 'reminders_begin').map(([, a]) => a)).toEqual([
      { p_secret: SECRET, p_business_id: SHOP, p_kind: 'daily_post', p_period_end: DAY_START, p_stage: 0, p_channel: 'push' },
    ])
    expect(calls.filter(([n]) => n === 'reminders_push_result').map(([, a]) => [a.p_endpoint, a.p_gone])).toEqual([
      ['https://fcm.googleapis.com/fcm/send/phone-ok', false],
      ['https://fcm.googleapis.com/fcm/send/phone-gone', true],
    ])
    expect(calls.filter(([n]) => n === 'reminders_finish').map(([, a]) => [a.p_id, a.p_status])).toEqual([['claim-1', 'sent']])
    expect(mockPushes).toHaveLength(1)
    expect(mockPushes[0].payload.title).toBe(mr['daily.push.readyTitle'])
  })

  it('sends nothing for a day already claimed, and marks failed when no phone took it', async () => {
    rpc.mockImplementation(async (name: string) => {
      if (name === 'daily_post_due') return { data: [row()], error: null }
      return { data: null, error: null }
    })
    const { runDailyPostReminders } = await import('@/lib/reminders/daily-post-runner')
    expect(await runDailyPostReminders(NOW)).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(mockPushes).toHaveLength(0)
    expect(rpc).not.toHaveBeenCalledWith('reminders_finish', expect.anything())

    rpc.mockReset()
    rpc.mockImplementation(async (name: string) => {
      if (name === 'daily_post_due')
        return { data: [row({ push: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/phone-gone', p256dh: P256DH, auth: AUTH }] })], error: null }
      if (name === 'reminders_begin') return { data: 'claim-2', error: null }
      return { data: null, error: null }
    })
    expect(await runDailyPostReminders(NOW)).toEqual({ shops: 1, sent: 0, failed: 1 })
    expect(rpc).toHaveBeenCalledWith('reminders_finish', { p_secret: SECRET, p_id: 'claim-2', p_status: 'failed' })
  })

  it('touches only the test shop in test mode, and nothing without the server secret', async () => {
    rpc.mockImplementation(async (name: string) => (name === 'daily_post_due' ? { data: [row()], error: null } : { data: 'claim', error: null }))
    const { runDailyPostReminders } = await import('@/lib/reminders/daily-post-runner')
    expect(await runDailyPostReminders(NOW, { onlyBusinessId: null })).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(await runDailyPostReminders(NOW, { onlyBusinessId: SHOP })).toEqual({ shops: 1, sent: 1, failed: 0 })
    delete process.env.PUBLISHING_SERVER_SECRET
    rpc.mockClear()
    expect(await runDailyPostReminders(NOW)).toEqual({ shops: 0, sent: 0, failed: 0 })
    expect(rpc).not.toHaveBeenCalled()
  })
})
