import { createECDH } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { trialReminder } from '@/lib/billing/products'
import { TRIAL_REMINDER_DAYS } from '@/lib/config/billing'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { escapeHtml, reminderEmail } from '@/lib/reminders/email'
import { REMINDER_PATHS, reminderText, reminderTitle } from '@/lib/reminders/messages'
import { dueReminders, plannedDeliveries, pushTargets, type DueRow } from '@/lib/reminders/plan'
import { isPushEndpoint, PUSH_ENDPOINT } from '@/lib/reminders/push-endpoint'
import { readStopToken, stopToken } from '@/lib/reminders/stop-token'
import { pushSubscriptionSchema } from '@/lib/validation/push'
import { mockOutbox } from '@/services/email/providers/mock'
import { getEmailProvider, isTestRecipient, sendEmail } from '@/services/email/service'
import { vapidKeys } from '@/services/push/vapid'

const rpc = vi.fn()
const from = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc, from }) }))

// India time: 2026-12-13 10:00 IST = 04:30 UTC.
const NOW = new Date('2026-12-13T04:30:00Z')
const SECRET = 'test-server-secret-0123456789abcdefghijklmnop'
const P256DH = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
const AUTH = 'AuthSecret0123456789ab'
const OWNER = '7a111111-1111-1111-1111-111111111111'

const row = (over: Partial<DueRow> = {}): DueRow => ({
  business_id: '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  owner_id: OWNER,
  business_name: 'Shree Ganesh <Kirana>',
  language: 'mr',
  email: 'owner@gmail.com',
  reminder_emails: true,
  site_paid_until: null,
  free_month_end: null,
  trial_end: null,
  push: [],
  sent: [],
  ...over,
})

describe('trial reminder (2 days before, last day)', () => {
  it('uses the owner-approved days', () => {
    expect(TRIAL_REMINDER_DAYS).toEqual([2, 0])
  })
  it('starts 2 days before and switches to the last day', () => {
    expect(trialReminder('2026-12-16T06:00:00Z', NOW)).toBeNull() // 3 days left
    expect(trialReminder('2026-12-15T06:00:00Z', NOW)).toMatchObject({ daysLeft: 2, stage: 2 })
    expect(trialReminder('2026-12-14T06:00:00Z', NOW)).toMatchObject({ daysLeft: 1, stage: 2, urgent: true })
    expect(trialReminder('2026-12-13T12:00:00Z', NOW)).toMatchObject({ daysLeft: 0, stage: 0, urgent: true })
  })
  it('says nothing once the trial ended or without a trial', () => {
    expect(trialReminder('2026-12-13T04:00:00Z', NOW)).toBeNull()
    expect(trialReminder(null, NOW)).toBeNull()
  })
})

describe('which reminders are due', () => {
  it('finds website, free month and trial reminders on their days only', () => {
    const due = dueReminders(
      { site_paid_until: '2026-12-20T06:00:00Z', free_month_end: '2026-12-16T06:00:00Z', trial_end: '2026-12-25T06:00:00Z' },
      NOW,
    )
    expect(due.map((d) => [d.kind, d.reminder.stage])).toEqual([
      ['website', 7],
      ['free_month', 3],
    ])
  })

  it('plans email and push for each due reminder', () => {
    const plan = plannedDeliveries(row({ trial_end: '2026-12-14T06:00:00Z', push: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/a', p256dh: P256DH, auth: AUTH }] }), NOW, {
      email: true,
      push: true,
    })
    expect(plan.map((d) => [d.kind, d.channel, d.reminder.stage])).toEqual([
      ['trial', 'email', 2],
      ['trial', 'push', 2],
    ])
  })

  it('skips what was already sent for the same end date, day and channel', () => {
    const sent = [{ kind: 'trial', period_end: '2026-12-14T06:00:00+00:00', stage: 2, channel: 'email' }]
    const plan = plannedDeliveries(row({ trial_end: '2026-12-14T06:00:00Z', sent }), NOW, { email: true, push: true })
    expect(plan).toEqual([])
    // A renewed date (new end) starts again.
    const renewed = plannedDeliveries(row({ trial_end: '2026-12-13T12:00:00Z', sent }), NOW, { email: true, push: true })
    expect(renewed.map((d) => [d.channel, d.reminder.stage])).toEqual([['email', 0]])
  })

  it('sends no email when the owner turned reminder emails off, has no email, or email is not set up', () => {
    const base = { free_month_end: '2026-12-14T06:00:00Z' }
    expect(plannedDeliveries(row({ ...base, reminder_emails: false }), NOW, { email: true, push: true })).toEqual([])
    expect(plannedDeliveries(row({ ...base, email: null }), NOW, { email: true, push: true })).toEqual([])
    expect(plannedDeliveries(row(base), NOW, { email: false, push: true })).toEqual([])
  })

  it('keeps only phones at a known push service with well-formed keys', () => {
    expect(
      pushTargets([
        { endpoint: 'https://fcm.googleapis.com/fcm/send/ok', p256dh: P256DH, auth: AUTH },
        { endpoint: 'https://evil.example/fcm/send/x', p256dh: P256DH, auth: AUTH },
        { endpoint: 'https://fcm.googleapis.com/fcm/send/bad-key', p256dh: 'short', auth: AUTH },
        'junk',
      ]),
    ).toEqual([{ endpoint: 'https://fcm.googleapis.com/fcm/send/ok', p256dh: P256DH, auth: AUTH }])
    expect(pushTargets(null)).toEqual([])
  })
})

describe('push addresses', () => {
  it('accepts the browsers’ push services and nothing else', () => {
    for (const ok of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/QGx',
      'https://wns2-par02p.notify.windows.com/w/?token=abc',
    ])
      expect(isPushEndpoint(ok)).toBe(true)
    for (const bad of [
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://fcm.googleapis.com.evil.example/x',
      'https://evil.example/fcm.googleapis.com/x',
      'https://localhost/x',
      'https://169.254.169.254/latest',
      `https://fcm.googleapis.com/${'a'.repeat(1000)}`,
    ])
      expect(isPushEndpoint(bad)).toBe(false)
  })

  it('matches the database check', () => {
    const sql = readFileSync('supabase/migrations/20261213130550_reminders.sql', 'utf8')
    const hosts = PUSH_ENDPOINT.source.match(/\((.*)\)\\\//)?.[1]
    expect(hosts).toBeTruthy()
    expect(sql.replace(/\\\\/g, '\\')).toContain(hosts!.replace(/\\\//g, '/'))
  })

  it('validates what the browser hands over', () => {
    expect(pushSubscriptionSchema.safeParse({ endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: P256DH, auth: AUTH } }).success).toBe(true)
    expect(pushSubscriptionSchema.safeParse({ endpoint: 'https://evil.example/a', keys: { p256dh: P256DH, auth: AUTH } }).success).toBe(false)
    expect(pushSubscriptionSchema.safeParse({ endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: 'x', auth: AUTH } }).success).toBe(false)
  })
})

describe('reminder words', () => {
  const t = getTranslator('en')
  it('says days, tomorrow and today', () => {
    expect(reminderTitle(t, 'trial', 2)).toBe('Free trial: 2 days left')
    expect(reminderTitle(t, 'trial', 1)).toBe('Free trial ends tomorrow')
    expect(reminderTitle(t, 'free_month', 0)).toBe('Free Starter month ends today')
    expect(reminderTitle(t, 'website', 30)).toBe('Website: 30 days left')
  })
  it('puts the price into the line and opens the right page', () => {
    const text = reminderText(t, 'website', { daysLeft: 7, stage: 7, urgent: true }, '₹199')
    expect(text.body).toContain('₹199')
    expect(text.path).toBe(REMINDER_PATHS.website)
    expect(reminderText(t, 'trial', { daysLeft: 0, stage: 0, urgent: true }, '').path).toBe('/dashboard/billing#plans')
  })
  it('has every new word in Marathi and Hindi', () => {
    const keys = Object.keys(en).filter((k) => /^(remind\.|push\.|reminder\.trial\.|settings\.reminder)/.test(k) || k === 'legal.privacy.s6')
    expect(keys.length).toBeGreaterThan(30)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], `mr ${key}`).toBeTruthy()
      expect(hi[key as keyof typeof hi], `hi ${key}`).toBeTruthy()
    }
  })
})

describe('reminder email', () => {
  const t = getTranslator('mr')
  const text = reminderText(t, 'free_month', { daysLeft: 3, stage: 3, urgent: false }, '₹299')
  const email = reminderEmail({
    t,
    language: 'mr',
    text,
    line: t('remind.email.freeMonth', { shop: 'Shree <b>Ganesh</b>', date: '16 डिसेंबर, 2026' }),
    appUrl: 'https://dukaansathi.co.in/dashboard/billing',
    stopUrl: 'https://dukaansathi.co.in/reminders/stop?t=abc&lang=mr',
    shopName: 'Shree <b>Ganesh</b>',
  })
  it('escapes the shop name and keeps the words', () => {
    expect(escapeHtml(`<a href="x">'&`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;')
    expect(email.html).not.toContain('<b>Ganesh</b>')
    expect(email.html).toContain('Shree &lt;b&gt;Ganesh&lt;/b&gt;')
    expect(email.html).toContain('lang="mr"')
    expect(email.html).toContain(text.title)
    expect(email.html).toContain('₹299')
  })
  it('has the button and the stop link in both versions', () => {
    expect(email.html).toContain('href="https://dukaansathi.co.in/dashboard/billing"')
    expect(email.html).toContain('href="https://dukaansathi.co.in/reminders/stop?t=abc&amp;lang=mr"')
    expect(email.text).toContain('https://dukaansathi.co.in/reminders/stop?t=abc&lang=mr')
    expect(email.text).toContain(t('remind.email.stop'))
    expect(email.subject).toContain(text.title)
  })
})

describe('stop link', () => {
  it('names the account and cannot be forged', () => {
    const token = stopToken(OWNER, SECRET)!
    expect(readStopToken(token, SECRET)).toBe(OWNER)
    expect(readStopToken(token, `${SECRET}-other`)).toBeNull()
    const other = stopToken('7b222222-2222-2222-2222-222222222222', SECRET)!
    // The other account's id with this account's signature does not work.
    expect(readStopToken(`${other.split('.')[0]}.${token.split('.')[1]}`, SECRET)).toBeNull()
    expect(readStopToken('junk', SECRET)).toBeNull()
    expect(readStopToken(undefined, SECRET)).toBeNull()
    expect(stopToken('not-a-uuid', SECRET)).toBeNull()
  })

  it('the stop page tells a link we made from one we did not, without changing anything', async () => {
    vi.stubEnv('PUBLISHING_SERVER_SECRET', SECRET)
    const { isStopLink } = await import('@/lib/reminders/stop')
    rpc.mockClear()
    expect(isStopLink(stopToken(OWNER, SECRET))).toBe(true)
    expect(isStopLink(stopToken(OWNER, `${SECRET}-other`))).toBe(false)
    expect(isStopLink('bad')).toBe(false)
    expect(isStopLink(undefined)).toBe(false)
    expect(rpc).not.toHaveBeenCalled()
    vi.stubEnv('PUBLISHING_SERVER_SECRET', '')
    expect(isStopLink(stopToken(OWNER, SECRET))).toBe(false)
    vi.unstubAllEnvs()
  })
})

describe('email sender', () => {
  const saved = { ...process.env }
  afterEach(() => {
    process.env = { ...saved }
  })
  it('never sends real email to test addresses', () => {
    for (const address of ['e2e-owner-a@dukaansathi-e2e.test', 'a@shop.local', 'x@example.com', 'x@mail.example.org', 'x@foo.invalid', 'nobody'])
      expect(isTestRecipient(address)).toBe(true)
    expect(isTestRecipient('owner@gmail.com')).toBe(false)
  })
  it('is off without a key, mock only outside production', () => {
    delete process.env.RESEND_API_KEY
    delete process.env.EMAIL_PROVIDER
    expect(getEmailProvider()).toBeNull()
    process.env.EMAIL_PROVIDER = 'mock'
    expect(getEmailProvider()?.id).toBe('mock')
    process.env.VERCEL_ENV = 'production'
    expect(getEmailProvider()).toBeNull()
    process.env.RESEND_API_KEY = 'test-key-not-real'
    expect(getEmailProvider()?.id).toBe('resend')
  })
  it('skips test addresses for a real sender without calling it', async () => {
    const send = vi.fn()
    const result = await sendEmail({ id: 'resend', send }, { to: 'e2e-owner-a@dukaansathi-e2e.test', subject: 's', html: 'h', text: 't' })
    expect(result).toEqual({ ok: false, reason: 'skipped' })
    expect(send).not.toHaveBeenCalled()
  })
  it('sends to Resend with the idempotency key and unsubscribe headers', async () => {
    process.env.RESEND_API_KEY = 'test-key-not-real'
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: 'em_1' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    try {
      const provider = getEmailProvider()!
      const result = await sendEmail(provider, {
        to: 'owner@gmail.com',
        subject: 'Subject',
        html: '<p>x</p>',
        text: 'x',
        headers: { 'List-Unsubscribe': '<https://dukaansathi.co.in/api/reminders/unsubscribe?t=a>' },
        idempotencyKey: 'reminder-1',
      })
      expect(result).toEqual({ ok: true, id: 'em_1' })
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
      expect(url).toBe('https://api.resend.com/emails')
      expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('reminder-1')
      const body = JSON.parse(String(init.body))
      expect(body.to).toEqual(['owner@gmail.com'])
      expect(body.from).toContain('@dukaansathi.co.in')
      expect(body.headers['List-Unsubscribe']).toContain('/api/reminders/unsubscribe')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('push keys', () => {
  it('derives a stable P-256 key pair from the server secret', () => {
    const keys = vapidKeys(SECRET)
    expect(vapidKeys(SECRET)).toEqual(keys)
    const publicKey = Buffer.from(keys.publicKey, 'base64url')
    expect(publicKey.length).toBe(65)
    expect(publicKey[0]).toBe(4)
    const ecdh = createECDH('prime256v1')
    ecdh.setPrivateKey(Buffer.from(keys.privateKey, 'base64url'))
    expect(ecdh.getPublicKey().toString('base64url')).toBe(keys.publicKey)
    expect(vapidKeys(`${SECRET}-other`).publicKey).not.toBe(keys.publicKey)
  })
})

describe('daily reminder run', () => {
  const saved = { ...process.env }
  beforeEach(() => {
    rpc.mockReset()
    from.mockReset()
    process.env.PUBLISHING_SERVER_SECRET = SECRET
    process.env.EMAIL_PROVIDER = 'mock'
    process.env.PUSH_PROVIDER = 'mock'
    process.env.NEXT_PUBLIC_SITE_URL = 'https://dukaansathi.co.in'
    delete process.env.VERCEL_ENV
    mockOutbox.length = 0
    from.mockImplementation((table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: table === 'billing_products' ? { price_paise: 19900, currency: 'INR' } : { price_paise: 29900, currency: 'INR' }, error: null }),
        }),
      }),
    }))
  })
  afterEach(() => {
    process.env = { ...saved }
  })

  it('claims each reminder, sends it, marks it sent and forgets a gone phone', async () => {
    const due = row({
      free_month_end: '2026-12-16T06:00:00Z',
      push: [
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-ok', p256dh: P256DH, auth: AUTH },
        { endpoint: 'https://fcm.googleapis.com/fcm/send/phone-gone', p256dh: P256DH, auth: AUTH },
      ],
    })
    const calls: [string, Record<string, unknown>][] = []
    rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      calls.push([name, args])
      if (name === 'reminders_due') return { data: [due, row({ business_id: '7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' })], error: null }
      if (name === 'reminders_begin') return { data: `id-${args.p_channel}`, error: null }
      return { data: null, error: null }
    })
    const { runReminders } = await import('@/lib/reminders/runner')
    const result = await runReminders(NOW)
    expect(result).toEqual({ shops: 1, email: 1, push: 1, failed: 0 })
    expect(calls.filter(([n]) => n === 'reminders_begin').map(([, a]) => [a.p_kind, a.p_stage, a.p_channel])).toEqual([
      ['free_month', 3, 'email'],
      ['free_month', 3, 'push'],
    ])
    expect(calls.filter(([n]) => n === 'reminders_finish').map(([, a]) => [a.p_id, a.p_status])).toEqual([
      ['id-email', 'sent'],
      ['id-push', 'sent'],
    ])
    expect(calls.filter(([n]) => n === 'reminders_push_result').map(([, a]) => [a.p_endpoint, a.p_gone])).toEqual([
      ['https://fcm.googleapis.com/fcm/send/phone-ok', false],
      ['https://fcm.googleapis.com/fcm/send/phone-gone', true],
    ])
    const email = mockOutbox.at(-1)!
    expect(email.to).toBe('owner@gmail.com')
    expect(email.subject).toContain('मोफत Starter महिना')
    expect(email.html).toContain('₹299') // the Starter price, written the way the app writes it in Marathi (Western digits)
    expect(email.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    const token = /\/api\/reminders\/unsubscribe\?t=([^>]+)>/.exec(email.headers!['List-Unsubscribe'])![1]
    expect(readStopToken(token, SECRET)).toBe(OWNER)
    expect(email.idempotencyKey).toBe('reminder-id-email')
  })

  it('sends nothing for a day already claimed', async () => {
    rpc.mockImplementation(async (name: string) => {
      if (name === 'reminders_due') return { data: [row({ trial_end: '2026-12-13T12:00:00Z' })], error: null }
      if (name === 'reminders_begin') return { data: null, error: null }
      return { data: null, error: null }
    })
    const { runReminders } = await import('@/lib/reminders/runner')
    expect(await runReminders(NOW)).toEqual({ shops: 1, email: 0, push: 0, failed: 0 })
    expect(mockOutbox).toHaveLength(0)
    expect(rpc).not.toHaveBeenCalledWith('reminders_finish', expect.anything())
  })

  it('touches only the test shop in test mode, and nothing without the server secret', async () => {
    rpc.mockImplementation(async (name: string) => (name === 'reminders_due' ? { data: [row({ trial_end: '2026-12-13T12:00:00Z' })], error: null } : { data: 'id', error: null }))
    const { runReminders } = await import('@/lib/reminders/runner')
    expect(await runReminders(NOW, { onlyBusinessId: null })).toEqual({ shops: 0, email: 0, push: 0, failed: 0 })
    delete process.env.PUBLISHING_SERVER_SECRET
    rpc.mockClear()
    expect(await runReminders(NOW)).toEqual({ shops: 0, email: 0, push: 0, failed: 0 })
    expect(rpc).not.toHaveBeenCalled()
  })
})
