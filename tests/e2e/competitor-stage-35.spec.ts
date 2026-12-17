import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 35 (owner's choice 2026-12-16, report feature 30): yearly plans, 12 months for the
 * price of 10 (Starter ₹1,990, Growth ₹4,990, Premium ₹9,990 a year; prices are plan data).
 *   - Pricing page (public, also safe on production): the Every month | Every year switch, yearly prices, the deal
 *     and the saving; limits still come every month.
 *   - Billing (Pro, local server with BILLING_PROVIDER=mock): the yearly button opens the test payment with the yearly
 *     price; a failed payment changes nothing.
 *   - With E2E_YEARLY_WAIT=1 the run waits for a TEMP yearly subscription (inserted by the tester, like the Premium
 *     suites) and checks the yearly price and that no other plan can be bought until the year ends.
 * The paid path (webhook notes billing_interval, the yearly amount check, monthly plan cancelled) is covered by
 * pgTAP yearly_plans: production Vault has no mock webhook key, so a mock payment cannot complete against it.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const base = process.env.E2E_BASE_URL ?? ''
const local = !base || /localhost|127\.0\.0\.1/.test(base)
const lite = Boolean(process.env.E2E_LITE)
const SHOP = 'Shree Ganesh Kirana'
let businessId = ''

const card = (page: import('@playwright/test').Page, plan: string) => page.locator(`[aria-label="${plan}"]`)

test('pricing page: every month or every year, yearly prices and the saving', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.goto('/pricing')
  const toggle = page.getByTestId('interval-switch')
  await expect(toggle).toBeVisible()
  await expect(toggle.getByTestId('interval-monthly')).toHaveAttribute('aria-current', 'true')
  await expect(card(page, 'Starter').getByTestId('plan-price')).toHaveText('₹199 / month')
  await expect(page.getByTestId('yearly-offer')).toHaveCount(0)

  await toggle.getByTestId('interval-yearly').click()
  await page.waitForURL(/\/pricing\?yearly=1/)
  await expect(toggle.getByTestId('interval-yearly')).toHaveAttribute('aria-current', 'true')
  await expect(card(page, 'Starter').getByTestId('plan-price')).toHaveText('₹1,990 / year')
  await expect(card(page, 'Growth').getByTestId('plan-price')).toHaveText('₹4,990 / year')
  await expect(card(page, 'Premium').getByTestId('plan-price')).toHaveText('₹9,990 / year')
  const starter = card(page, 'Starter').getByTestId('yearly-offer')
  await expect(starter).toContainText('12 months for the price of 10')
  await expect(starter).toContainText('You save ₹398 a year')
  await expect(starter).toContainText('AI posts and other limits still come every month.')
  await expect(card(page, 'Premium').getByTestId('yearly-offer')).toContainText('You save ₹1,998 a year')
  await expect(card(page, 'Starter')).not.toContainText('free') // the 7-day trial badge belongs to the monthly view
  // Free has no yearly price: it stays as it is.
  await expect(card(page, 'Free').getByTestId('plan-price')).toHaveText('₹0 / month')

  await toggle.getByTestId('interval-monthly').click()
  await page.waitForURL((url) => !url.search.includes('yearly'))
  await expect(card(page, 'Starter').getByTestId('plan-price')).toHaveText('₹199 / month')

  // Marathi words, Western digits.
  await page.context().addCookies([{ name: 'ds_lang', value: 'mr', url: page.url() }])
  await page.goto('/pricing?yearly=1')
  await expect(card(page, 'Starter').getByTestId('yearly-offer')).toContainText('12 महिने, 10 महिन्यांच्या किमतीत')
  await expect(page.getByTestId('interval-switch')).toContainText('दर वर्षी')
  expect(errors).toEqual([])
})

test.describe('billing (Pro, mock payments)', () => {
  test.skip(!local || lite, 'Billing checks run on a local Pro server with BILLING_PROVIDER=mock')

  test.beforeAll(async () => {
    await cleanupBusinesses(users.a, users.b)
    const a = await resetBusiness(users.a, SHOP, 'grocery')
    businessId = a.businessId
  })
  test.afterAll(async () => {
    await cleanupBusinesses(users.a, users.b)
  })

  test('yearly button opens the test payment with the yearly price; a failed payment changes nothing', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a)
    await page.goto('/dashboard/billing')
    await expect(page.getByTestId('interval-switch')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Take Starter for a year' })).toHaveCount(0) // monthly view first

    await page.getByTestId('interval-yearly').click()
    await page.waitForURL(/\/dashboard\/billing\?yearly=1/)
    await expect(card(page, 'Starter').getByTestId('plan-price')).toHaveText('₹1,990 / year')
    await expect(card(page, 'Starter')).toContainText('Every year ₹1,990 is taken on the same date.')
    await expect(page.getByRole('button', { name: 'Choose Starter' })).toHaveCount(0) // monthly buttons wait in the monthly view
    await page.getByRole('button', { name: 'Take Starter for a year' }).click()
    const dialog = page.getByRole('dialog', { name: 'Test payment (no real money)' })
    await expect(dialog.getByRole('button', { name: 'Pay ₹1,990 (test)' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Simulate failed payment' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Payment failed.' })).toBeVisible()

    const { client } = await apiClientFor(users.a)
    const { data: subs } = await client.from('business_subscriptions').select('id').eq('business_id', businessId)
    const { data: payments } = await client.from('billing_payments').select('id').eq('business_id', businessId)
    expect(subs ?? []).toHaveLength(0)
    expect(payments ?? []).toHaveLength(0)
    expect(errors).toEqual([])
  })

  test('on a yearly plan: yearly price shown, no other plan until the year ends', async ({ page }) => {
    test.skip(!process.env.E2E_YEARLY_WAIT, 'Set E2E_YEARLY_WAIT=1 and insert a TEMP yearly subscription when asked')
    test.setTimeout(420_000)
    const { client } = await apiClientFor(users.a)
    console.log(`[e2e] waiting for a yearly subscription for business ${businessId}`)
    await expect
      .poll(async () => (await client.from('business_subscriptions').select('id').eq('business_id', businessId).eq('billing_interval', 'yearly')).data?.length ?? 0, {
        timeout: 360_000,
        intervals: [5_000],
      })
      .toBeGreaterThan(0)

    const errors = trackPageErrors(page)
    await login(page, users.a)
    await page.goto('/dashboard/billing')
    await expect(page.getByTestId('current-price')).toHaveText('₹1,990 / year')
    await expect(card(page, 'Growth')).toContainText('Your yearly plan is on until')
    await expect(page.getByRole('button', { name: /Upgrade to|Choose / })).toHaveCount(0)
    await page.goto('/dashboard/billing?yearly=1')
    await expect(page.getByRole('button', { name: /for a year/ })).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
