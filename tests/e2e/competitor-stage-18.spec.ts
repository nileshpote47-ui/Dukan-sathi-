import { expect, request, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 18 (owner's choice 2026-12-14): the weekly summary. Every Monday morning (India time)
 * the owner's phones get last week's real numbers (website visitors, new posts, new customers); /dashboard/week shows
 * the same numbers. On by default; Settings turns it off.
 *
 * The sending check needs the app started with PUSH_PROVIDER=mock, PUBLISHING_SERVER_SECRET (the Vault value of
 * publishing_server_secret) and REMINDERS_TEST_CLOCK=1, and here the same PUBLISHING_SERVER_SECRET and
 * E2E_REMINDERS_TEST_CLOCK=1. Nothing is sent for real: the mock sender keeps the notification, and in test mode the
 * run touches only the test shop.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
const serverSecret = process.env.PUBLISHING_SERVER_SECRET ?? ''
test.skip(!hasTestUsers || !serverSecret, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const PHONE = 'https://fcm.googleapis.com/fcm/send/e2e-stage-18'
const KEY = 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123'
let businessId = ''
let ownerId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const shop = await resetBusiness(users.a, SHOP, 'grocery')
  businessId = shop.businessId
  ownerId = shop.userId
  await shop.client.from('profiles').update({ weekly_summary: true }).eq('user_id', ownerId)
  await shop.client.from('push_subscriptions').delete().eq('owner_id', ownerId)
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ weekly_summary: true }).eq('user_id', userId)
  await client.from('push_subscriptions').delete().eq('owner_id', userId)
  await cleanupBusinesses(users.a, users.b)
})

test('the Monday run refuses callers without the server secret', async () => {
  const anonymous = await request.newContext({ baseURL })
  expect((await anonymous.post('/api/reminders/weekly-summary', { maxRedirects: 0 })).status()).toBe(401)
  expect((await anonymous.post('/api/reminders/weekly-summary', { headers: { Authorization: 'Bearer not-the-secret' }, maxRedirects: 0 })).status()).toBe(401)
  await anonymous.dispose()
})

test('the week page shows last week honestly, and Settings turns the Monday summary off and on', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/my-dukaan')
  // My Dukaan opens the page (Lite and Pro).
  await page.getByRole('link', { name: 'Weekly summary' }).first().click()
  await expect(page).toHaveURL(/\/dashboard\/week$/)
  await expect(page.getByRole('heading', { level: 1, name: "Last week's summary" })).toBeVisible()
  const summary = page.getByTestId('week-summary')
  // The shop was made today, so last week was quiet: no website line, zeros, and the honest note.
  await expect(summary.getByTestId('week-visits')).toHaveCount(0)
  await expect(summary.getByTestId('week-published')).toHaveCount(0)
  await expect(summary.getByTestId('week-made')).toContainText('0')
  await expect(summary.getByTestId('week-customers')).toContainText('0')
  await expect(summary.getByText(/Last week was quiet/)).toBeVisible()
  // No phone has notifications on, so the page offers the Monday notification.
  await page.getByTestId('week-get-on-phone').click()
  await expect(page).toHaveURL(/\/dashboard\/settings#weekly-summary$/)

  const card = page.getByTestId('weekly-summary')
  await expect(card).toHaveAttribute('data-on', 'on')
  await expect(page.getByRole('heading', { name: 'Weekly summary every Monday' })).toBeVisible()
  await expect(card.getByText('On: every Monday morning.')).toBeVisible()
  await expect(card.getByText(/Turn on phone notifications above/)).toBeVisible()

  const group = page.getByRole('group', { name: 'Weekly summary every Monday' })
  await group.getByRole('button', { name: 'Off' }).click()
  await expect(card).toHaveAttribute('data-on', 'off')
  await expect(card.getByText('Off. The Monday summary will not come.')).toBeVisible()
  const { client } = await apiClientFor(users.a)
  await expect.poll(async () => (await client.from('profiles').select('weekly_summary').eq('user_id', ownerId).single()).data?.weekly_summary).toBe(false)

  await group.getByRole('button', { name: 'On' }).click()
  await expect(card).toHaveAttribute('data-on', 'on')
  await expect.poll(async () => (await client.from('profiles').select('weekly_summary').eq('user_id', ownerId).single()).data?.weekly_summary).toBe(true)
  expect(errors).toEqual([])
})

test("the numbers are the shop's own, counted from what the owner made", async () => {
  const a = await apiClientFor(users.a)
  const b = await resetBusiness(users.b, 'Other Shop', 'grocery')
  expect((await a.client.from('content_items').insert({ business_id: businessId, title: 'Diwali sweets', content_type: 'POST' } as never)).error).toBeNull()
  expect(
    (await a.client.from('whatsapp_contacts').insert({ business_id: businessId, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' })).error,
  ).toBeNull()
  const now = Date.now()
  const range = { p_from: new Date(now - 60 * 60 * 1000).toISOString(), p_to: new Date(now + 60 * 60 * 1000).toISOString() }
  const mine = await a.client.rpc('week_summary', { p_business_id: businessId, ...range })
  expect(mine.error).toBeNull()
  expect(mine.data).toEqual([{ has_website: false, visits: 0, posts_made: 1, posts_published: 0, new_customers: 1 }])
  // Another owner sees only zeros for this shop (row level security).
  const theirs = await b.client.rpc('week_summary', { p_business_id: businessId, ...range })
  expect(theirs.data).toEqual([{ has_website: false, visits: 0, posts_made: 0, posts_published: 0, new_customers: 0 }])
  // Only the server may list who is due.
  expect((await a.client.rpc('weekly_summary_due', { p_secret: 'not-the-secret' })).error).not.toBeNull()
  await cleanupBusinesses(users.b)
})

test('the Monday run sends the test shop its summary once a week', async () => {
  test.skip(process.env.E2E_REMINDERS_TEST_CLOCK !== '1' || !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL), 'Local test server with REMINDERS_TEST_CLOCK=1 only')
  const { client } = await apiClientFor(users.a)
  expect((await client.rpc('push_save_subscription', { p_endpoint: PHONE, p_p256dh: KEY, p_auth: 'AuthSecret0123456789ab' })).error).toBeNull()

  const anonymous = await request.newContext({ baseURL })
  const run = (now: string, shop: string | null = businessId) =>
    anonymous.post('/api/reminders/weekly-summary', {
      headers: { Authorization: `Bearer ${serverSecret}` },
      data: shop ? { now, businessId: shop } : { now },
      maxRedirects: 0,
    })
  // Monday 14 December, 09:23 India time: the shop did not exist last week, so nothing.
  expect(await (await run('2026-12-14T03:53:00Z')).json()).toMatchObject({ ok: true, shops: 0, sent: 0, failed: 0 })
  // Monday 21 December: this week becomes last week, one notification.
  const first = await run('2026-12-21T03:53:00Z')
  expect(first.status()).toBe(200)
  expect(await first.json()).toMatchObject({ ok: true, shops: 1, sent: 1, failed: 0 })
  // Never twice for the same week.
  expect(await (await run('2026-12-21T05:00:00Z')).json()).toMatchObject({ ok: true, shops: 0, sent: 0, failed: 0 })
  // Turned off: nothing the next Monday.
  expect((await client.from('profiles').update({ weekly_summary: false }).eq('user_id', ownerId)).error).toBeNull()
  expect(await (await run('2026-12-28T03:53:00Z')).json()).toMatchObject({ ok: true, shops: 0, sent: 0 })
  expect((await client.from('profiles').update({ weekly_summary: true }).eq('user_id', ownerId)).error).toBeNull()
  // Without a shop named, test mode touches nothing.
  expect(await (await run('2026-12-28T03:53:00Z', null)).json()).toMatchObject({ ok: true, shops: 0, sent: 0 })
  // Owners cannot read the sent list.
  expect((await client.from('reminder_deliveries' as never).select('*')).data ?? []).toEqual([])
  await anonymous.dispose()
})
