import { expect, request, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 9 (owner's choice 2026-12-13): the daily post reminder. The owner picks an India-time
 * hour in Settings; once a day at that hour their phones get one notification (today's ready post, else today's
 * idea), not on a day they already published.
 *
 * Needs the app started with PUSH_PROVIDER=mock, PUBLISHING_SERVER_SECRET (the Vault value of
 * publishing_server_secret) and REMINDERS_TEST_CLOCK=1, and here the same PUBLISHING_SERVER_SECRET and
 * E2E_REMINDERS_TEST_CLOCK=1 (the sending check runs only against such a local server). Nothing is sent for real:
 * the mock sender keeps the notification, and in test mode the run touches only the test shop.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
const serverSecret = process.env.PUBLISHING_SERVER_SECRET ?? ''
test.skip(!hasTestUsers || !serverSecret, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const PHONE = 'https://fcm.googleapis.com/fcm/send/e2e-stage-9'
const KEY = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
let businessId = ''
let ownerId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const shop = await resetBusiness(users.a, SHOP, 'grocery')
  businessId = shop.businessId
  ownerId = shop.userId
  await shop.client.from('profiles').update({ daily_post_hour: null }).eq('user_id', ownerId)
  await shop.client.from('push_subscriptions').delete().eq('owner_id', ownerId)
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ daily_post_hour: null }).eq('user_id', userId)
  await client.from('push_subscriptions').delete().eq('owner_id', userId)
  await cleanupBusinesses(users.a, users.b)
})

test('the hourly run refuses callers without the server secret', async () => {
  const anonymous = await request.newContext({ baseURL })
  expect((await anonymous.post('/api/reminders/daily-post', { maxRedirects: 0 })).status()).toBe(401)
  expect((await anonymous.post('/api/reminders/daily-post', { headers: { Authorization: 'Bearer not-the-secret' }, maxRedirects: 0 })).status()).toBe(401)
  await anonymous.dispose()
})

test('Home offers the reminder, Settings saves a time and turns it off', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  const link = page.getByTestId('daily-post-link')
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(/\/dashboard\/settings#daily-post$/)

  const card = page.getByTestId('daily-post')
  await expect(card).toHaveAttribute('data-hour', 'off')
  await expect(page.getByRole('heading', { name: 'Daily post reminder' })).toBeVisible()
  const group = page.getByRole('group', { name: 'Daily post reminder' })
  await group.getByRole('button', { name: '6 pm' }).click()
  await expect(card).toHaveAttribute('data-hour', '18')
  await expect(group.getByRole('button', { name: '6 pm' })).toHaveAttribute('aria-pressed', 'true')
  await expect(card.getByText('On: every day at 6 pm.')).toBeVisible()
  // No phone has notifications on yet, so the owner is told.
  await expect(card.getByText(/Turn on phone notifications above/)).toBeVisible()
  const { client } = await apiClientFor(users.a)
  expect((await client.from('profiles').select('daily_post_hour').eq('user_id', ownerId).single()).data?.daily_post_hour).toBe(18)

  // With a time chosen, Home no longer asks.
  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('daily-post-link')).toHaveCount(0)

  await page.goto('/dashboard/settings')
  await page.getByRole('group', { name: 'Daily post reminder' }).getByRole('button', { name: 'Off' }).click()
  await expect(page.getByTestId('daily-post')).toHaveAttribute('data-hour', 'off')
  await expect
    .poll(async () => (await client.from('profiles').select('daily_post_hour').eq('user_id', ownerId).single()).data?.daily_post_hour)
    .toBeNull()

  // The database takes only real hours.
  const { error } = await client.from('profiles').update({ daily_post_hour: 3 }).eq('user_id', ownerId)
  expect(error).not.toBeNull()
  expect(errors).toEqual([])
})

test('the hourly run reminds the test shop once a day, at its hour', async () => {
  test.skip(process.env.E2E_REMINDERS_TEST_CLOCK !== '1' || !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL), 'Local test server with REMINDERS_TEST_CLOCK=1 only')
  const { client } = await apiClientFor(users.a)
  expect((await client.rpc('push_save_subscription', { p_endpoint: PHONE, p_p256dh: KEY, p_auth: 'AuthSecret0123456789ab' })).error).toBeNull()
  expect((await client.from('profiles').update({ daily_post_hour: 8 }).eq('user_id', ownerId)).error).toBeNull()

  const anonymous = await request.newContext({ baseURL })
  const run = (now: string) =>
    anonymous.post('/api/reminders/daily-post', { headers: { Authorization: `Bearer ${serverSecret}` }, data: { now, businessId }, maxRedirects: 0 })
  // 10:10 India time: not the chosen hour.
  expect(await (await run('2026-12-14T04:40:00Z')).json()).toMatchObject({ ok: true, shops: 0, sent: 0, failed: 0 })
  // 8:10 India time: one notification.
  const first = await run('2026-12-14T02:40:00Z')
  expect(first.status()).toBe(200)
  expect(await first.json()).toMatchObject({ ok: true, shops: 1, sent: 1, failed: 0 })
  // Never twice on the same day.
  expect(await (await run('2026-12-14T02:50:00Z')).json()).toMatchObject({ ok: true, shops: 0, sent: 0, failed: 0 })
  // Without a shop named, test mode touches nothing.
  const none = await anonymous.post('/api/reminders/daily-post', {
    headers: { Authorization: `Bearer ${serverSecret}` },
    data: { now: '2026-12-15T02:40:00Z' },
    maxRedirects: 0,
  })
  expect(await none.json()).toMatchObject({ ok: true, shops: 0, sent: 0 })
  // Owners cannot read the sent list.
  expect((await client.from('reminder_deliveries' as never).select('*')).data ?? []).toEqual([])
  await anonymous.dispose()
})
