import { createHmac, randomUUID } from 'node:crypto'
import { expect, request, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, isHiddenPage, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 19 (owner's choice 2026-12-14): "Synqora अभ्यास", DukaanSathi's side. After a consent
 * screen that shows exactly what is sent, the shop's business details go to Synqora; Synqora's signed answer comes back
 * to /api/synqora/callback; one study per India-time month; the owner can remove it.
 *
 * The full run needs the app started with SYNQORA_PROVIDER=mock, SYNQORA_SHARED_SECRET=<a test value of 32+
 * characters> and PUBLISHING_SERVER_SECRET (the Vault value of publishing_server_secret), and here the same test value
 * as E2E_SYNQORA_SECRET: the test plays Synqora by signing the callback itself. Nothing is sent anywhere. Without
 * E2E_SYNQORA_SECRET only the "Coming soon" page and the closed callback are checked (as on production today).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(isHiddenPage('/dashboard/study'), HIDDEN_FEATURE)

const SECRET = process.env.E2E_SYNQORA_SECRET ?? ''
const SHOP = 'Shree Ganesh Kirana'
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

const signed = (body: string, secret = SECRET, at = Date.now()) => {
  const timestamp = Math.floor(at / 1000)
  return {
    'content-type': 'application/json',
    'x-synqora-timestamp': String(timestamp),
    'x-synqora-signature': `v1=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`,
  }
}

const STUDY = {
  basis: 'estimated',
  localAreaOverview: 'Shirur is a busy taluka town with a weekly market.',
  competitors: [{ name: 'Laxmi Test Stores', kind: 'local_shop', location: 'Main road', strengths: ['Old shop'], weaknesses: ['No delivery'], source: 'playbook' }],
  demandSignals: [{ signal: 'Oil and dry fruit before festivals', level: 'high', evidence: 'Festival season', source: 'https://example.org/demand' }],
  searchInterest: [{ keyword: 'kirana near me', language: 'en', interest: 'medium', note: '' }],
  onlineDemand: 'Some families order online.',
  seasonality: ['Diwali'],
  customerNeeds: ['Home delivery'],
  gaps: [{ gap: 'No WhatsApp orders', impact: 'high', howToFill: 'Share the order link' }],
  opportunities: [{ title: 'Take orders on WhatsApp', description: 'Families like ordering by message.', expectedImpact: 'high', effort: 'low' }],
  risks: ['A big chain may open'],
  sources: ['https://example.org/source', 'javascript:alert(1)'],
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  // The shop's study rows go with the shop (on delete cascade).
  await cleanupBusinesses(users.a, users.b)
})

test.describe('while Synqora is not set up', () => {
  test.skip(Boolean(SECRET), 'This server has the test Synqora')

  test('the page says Coming soon and the callback does not exist', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard/my-dukaan')
    await page.getByRole('link', { name: 'Business study' }).first().click()
    await expect(page).toHaveURL(/\/dashboard\/study$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Study of my business' })).toBeVisible()
    await expect(page.getByTestId('study-off')).toContainText('Coming soon')
    await expect(page.getByTestId('study-consent')).toHaveCount(0)
    const anonymous = await request.newContext({ baseURL })
    const body = JSON.stringify({ requestId: randomUUID(), status: 'failed' })
    expect((await anonymous.post('/api/synqora/callback', { data: body, headers: signed(body, 'any-secret-0123456789abcdefghijklmnop'), maxRedirects: 0 })).status()).toBe(404)
    await anonymous.dispose()
    expect(errors).toEqual([])
  })
})

test.describe('with the test Synqora', () => {
  test.skip(!SECRET, 'Set E2E_SYNQORA_SECRET and start the app with SYNQORA_PROVIDER=mock (see tests/e2e/README.md)')

  test('the callback refuses unsigned answers and requests DukaanSathi never made', async () => {
    const anonymous = await request.newContext({ baseURL })
    const body = JSON.stringify({ requestId: randomUUID(), status: 'failed' })
    expect((await anonymous.post('/api/synqora/callback', { data: body, headers: { 'content-type': 'application/json' }, maxRedirects: 0 })).status()).toBe(401)
    expect((await anonymous.post('/api/synqora/callback', { data: body, headers: signed(body, `${SECRET}-wrong`), maxRedirects: 0 })).status()).toBe(401)
    expect((await anonymous.post('/api/synqora/callback', { data: body, headers: signed(body, SECRET, Date.now() - 10 * 60_000), maxRedirects: 0 })).status()).toBe(401)
    expect((await anonymous.post('/api/synqora/callback', { data: body, headers: signed(body), maxRedirects: 0 })).status()).toBe(404)
    await anonymous.dispose()
  })

  test('asks for the missing details, shows exactly what is sent, and gives a refused request back', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard/my-dukaan')
    await page.getByRole('link', { name: 'Business study' }).first().click()
    await expect(page).toHaveURL(/\/dashboard\/study$/)

    // No description and no pincode yet: links to fill them, then back here.
    const missing = page.getByTestId('study-missing')
    await expect(missing).toBeVisible()
    await expect(missing.getByRole('link', { name: 'Write about your shop' })).toHaveAttribute('href', '/profile/description?back=study')
    await expect(missing.getByRole('link', { name: 'Fill in the address and pincode' })).toHaveAttribute('href', '/profile/address?back=study')

    // Synqora (the test one) refuses this description: the request is given back and nothing is counted.
    const { client, userId } = await apiClientFor(users.a)
    await client.from('businesses').update({ description: 'Groceries and oil [mock:fail]', pincode: '412210', target_customers: 'Families nearby' }).eq('owner_id', userId)
    await page.reload()
    const consent = page.getByTestId('study-consent')
    await expect(consent).toContainText(SHOP)
    await expect(consent).toContainText('412210')
    await expect(consent).toContainText('Families nearby')
    await expect(consent).not.toContainText('9876543210')
    await expect(page.getByTestId('study-never-sent')).toContainText('UPI ID')

    // The consent tick is needed.
    await page.getByTestId('study-start').click()
    await expect(page.getByTestId('study-consent').getByRole('alert')).toContainText('Tick the permission box')
    await page.getByLabel('I allow the details above to be sent to Synqora for the study.').check()
    await page.getByTestId('study-sales-both').click()
    await expect(page.getByTestId('study-sales-both')).toHaveAttribute('aria-checked', 'true')
    await page.getByTestId('study-start').click()
    await expect(page.getByTestId('study-consent').getByRole('alert')).toContainText('Synqora is not answering right now')
    const { data: none } = await client.from('synqora_studies').select('id')
    expect(none).toEqual([])
    expect(errors).toEqual([])
  })

  test('the study comes back signed, is shown with its AI note, and can be removed', async ({ page }) => {
    const errors = trackPageErrors(page)
    const { client, userId } = await apiClientFor(users.a)
    await client.from('businesses').update({ description: 'Daily groceries, grains and oil' }).eq('owner_id', userId)
    await login(page, users.a, '/dashboard/study')
    await page.getByLabel('I allow the details above to be sent to Synqora for the study.').check()
    await page.getByTestId('study-start').click()
    await expect(page.getByTestId('study-pending')).toBeVisible()
    await expect(page.getByTestId('study-consent')).toHaveCount(0)

    const { data: rows } = await client.from('synqora_studies').select('id, status, sales_mode, language')
    expect(rows).toHaveLength(1)
    expect(rows![0]).toMatchObject({ status: 'PENDING', sales_mode: 'offline', language: 'en' })
    const requestId = rows![0].id

    // Synqora answers (signed with the shared secret).
    const synqora = await request.newContext({ baseURL })
    const body = JSON.stringify({ requestId, status: 'ready', study: STUDY })
    expect((await synqora.post('/api/synqora/callback', { data: body, headers: signed(body), maxRedirects: 0 })).status()).toBe(204)
    // The same request cannot be answered twice.
    expect((await synqora.post('/api/synqora/callback', { data: body, headers: signed(body), maxRedirects: 0 })).status()).toBe(409)
    await synqora.dispose()

    await page.reload()
    const view = page.getByTestId('study-view')
    await expect(view).toBeVisible()
    await expect(page.getByTestId('study-ai-note')).toContainText('made this study with AI')
    await expect(page.getByTestId('study-ai-note')).toContainText('Estimated')
    await expect(page.getByTestId('study-opportunities')).toContainText('Take orders on WhatsApp')
    await expect(page.getByTestId('study-gaps')).toContainText('What you can do: Share the order link')
    await page.getByTestId('study-sources').locator('summary').click()
    const link = page.getByTestId('study-sources').getByRole('link')
    await expect(link).toHaveCount(1)
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    await expect(page.getByTestId('study-sources')).toContainText('javascript:alert(1)')
    // One study a month: no new one offered this month.
    await expect(page.getByTestId('study-again')).toHaveCount(0)

    // Remove it: its content goes, the month stays used.
    await page.getByRole('button', { name: 'Remove this study' }).click()
    await expect(page.getByRole('alertdialog')).toContainText('You will not get another study this month')
    await page.getByRole('button', { name: 'Yes, remove' }).click()
    await expect(page.getByTestId('study-used')).toContainText("This month's study is done")
    await expect(page.getByTestId('study-view')).toHaveCount(0)
    const { data: after } = await client.from('synqora_studies').select('status, study')
    expect(after).toEqual([{ status: 'DELETED', study: null }])
    expect(errors).toEqual([])
  })

  test('another owner sees nothing of it', async () => {
    const { client } = await apiClientFor(users.b)
    const { data } = await client.from('synqora_studies').select('id')
    expect(data).toEqual([])
  })
})
