import { createHmac, hkdfSync } from 'node:crypto'
import { expect, request, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 7 (owner's decisions 2026-12-13): reminder emails and phone notifications before the
 * website year, the free Starter month or a free trial ends, on the same days as the app's reminders.
 *
 * Needs the app started with EMAIL_PROVIDER=mock, PUSH_PROVIDER=mock, PUBLISHING_SERVER_SECRET (the Vault value of
 * publishing_server_secret) and REMINDERS_TEST_CLOCK=1, and here the same PUBLISHING_SERVER_SECRET and
 * E2E_REMINDERS_TEST_CLOCK=1 (the sending check runs only against such a local server). Nothing is sent
 * for real: the mock sender keeps the email, and in test mode the run touches only the test shop. Phone
 * notifications need a real push service, so only the Settings card is checked here (unit tests cover sending).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
const serverSecret = process.env.PUBLISHING_SERVER_SECRET ?? ''
test.skip(!hasTestUsers || !serverSecret, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
let businessId = ''
let ownerId = ''

/** The "stop reminder emails" link token, made the way lib/reminders/stop-token.ts makes it. */
function stopToken(owner: string, secret: string) {
  const key = Buffer.from(hkdfSync('sha256', secret, '', 'dukaansathi reminder email stop v1', 32))
  const compact = owner.replace(/-/g, '')
  return `${compact}.${createHmac('sha256', key).update(compact).digest().subarray(0, 16).toString('base64url')}`
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const shop = await resetBusiness(users.a, SHOP, 'grocery')
  businessId = shop.businessId
  ownerId = shop.userId
  await shop.client.from('profiles').update({ reminder_emails: true }).eq('user_id', ownerId)
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ reminder_emails: true }).eq('user_id', userId)
  await client.from('push_subscriptions').delete().eq('owner_id', userId)
  await cleanupBusinesses(users.a, users.b)
})

test('the daily run refuses callers without the server secret', async () => {
  const anonymous = await request.newContext({ baseURL })
  expect((await anonymous.post('/api/reminders/run', { maxRedirects: 0 })).status()).toBe(401)
  expect((await anonymous.post('/api/reminders/run', { headers: { Authorization: 'Bearer not-the-secret' }, maxRedirects: 0 })).status()).toBe(401)
  await anonymous.dispose()
})

test('the daily run sends a trial reminder once', async () => {
  // Only against a local server started with REMINDERS_TEST_CLOCK=1: anywhere else the run would use the real time
  // and every real shop.
  test.skip(process.env.E2E_REMINDERS_TEST_CLOCK !== '1' || !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL), 'Local test server with REMINDERS_TEST_CLOCK=1 only')
  const { client } = await apiClientFor(users.a)
  const { error } = await client.rpc('billing_start_trial', { p_plan_slug: 'starter' })
  expect(error, 'the test shop starts its free trial').toBeNull()
  const { data: sub } = await client.from('business_subscriptions').select('current_period_end').eq('business_id', businessId).eq('provider', 'trial').single()
  const oneDayBefore = new Date(Date.parse(sub!.current_period_end!) - 24 * 60 * 60 * 1000).toISOString()

  const anonymous = await request.newContext({ baseURL })
  const run = () =>
    anonymous.post('/api/reminders/run', { headers: { Authorization: `Bearer ${serverSecret}` }, data: { now: oneDayBefore, businessId }, maxRedirects: 0 })
  const first = await run()
  expect(first.status()).toBe(200)
  expect(await first.json()).toMatchObject({ ok: true, shops: 1, email: 1, push: 0, failed: 0 })
  // The same reminder day is never sent twice (shops counts only shops that still had something to send).
  expect(await (await run()).json()).toMatchObject({ ok: true, shops: 0, email: 0, push: 0, failed: 0 })
  // Owners cannot read the sent list.
  const { data: rows } = await client.from('reminder_deliveries' as never).select('*')
  expect(rows ?? []).toEqual([])
  await anonymous.dispose()
})

test('the email link turns reminder emails off after a tap, and Settings turns them on again', async ({ page }) => {
  const errors = trackPageErrors(page)
  const anonymous = await request.newContext({ baseURL })
  // A forged link does nothing.
  expect((await anonymous.post(`/api/reminders/unsubscribe?t=${ownerId.replace(/-/g, '')}.AAAAAAAAAAAAAAAAAAAAAA`)).status()).toBe(400)
  await anonymous.dispose()

  await page.goto('/reminders/stop?t=bad&lang=en')
  await expect(page.getByText('This link does not work')).toBeVisible()

  // Opening the link changes nothing; the button does (signed out, as from another phone).
  await page.goto(`/reminders/stop?t=${stopToken(ownerId, serverSecret)}&lang=mr`)
  await expect(page.getByRole('heading', { name: 'आठवणीचे ईमेल बंद करायचे?' })).toBeVisible()
  const { client } = await apiClientFor(users.a)
  expect((await client.from('profiles').select('reminder_emails').eq('user_id', ownerId).single()).data?.reminder_emails).toBe(true)
  await page.getByRole('button', { name: 'आठवणीचे ईमेल बंद करा' }).click()
  await expect(page.getByText('आठवणीचे ईमेल बंद झाले')).toBeVisible()
  expect((await client.from('profiles').select('reminder_emails').eq('user_id', ownerId).single()).data?.reminder_emails).toBe(false)

  await login(page, users.a, '/dashboard/settings')
  const box = page.getByRole('checkbox', { name: /Email me before my website year/ })
  await expect(box).not.toBeChecked()
  await box.check()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText(/saved/i).first()).toBeVisible()
  await expect
    .poll(async () => (await client.from('profiles').select('reminder_emails').eq('user_id', ownerId).single()).data?.reminder_emails)
    .toBe(true)

  // The phone notifications card is there (its state depends on the browser).
  await expect(page.getByRole('heading', { name: 'Phone notifications' })).toBeVisible()
  await expect(page.getByTestId('push-reminders')).not.toHaveAttribute('data-state', 'checking')
  expect(errors).toEqual([])
})

test('phones are saved only for the signed-in owner, at a known push service', async () => {
  const { client } = await apiClientFor(users.a)
  const key = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
  const { error: bad } = await client.rpc('push_save_subscription', { p_endpoint: 'https://evil.example/x', p_p256dh: key, p_auth: 'AuthSecret0123456789ab' })
  expect(bad).not.toBeNull()
  const { error } = await client.rpc('push_save_subscription', { p_endpoint: 'https://fcm.googleapis.com/fcm/send/e2e-stage-7', p_p256dh: key, p_auth: 'AuthSecret0123456789ab' })
  expect(error).toBeNull()
  const other = await apiClientFor(users.b)
  expect((await other.client.from('push_subscriptions').select('endpoint')).data ?? []).toEqual([])
  await client.from('push_subscriptions').delete().eq('endpoint', 'https://fcm.googleapis.com/fcm/send/e2e-stage-7')
})
