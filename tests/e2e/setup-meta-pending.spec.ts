import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Phase 10, Lite launch (owner's decision 2026-12-11): while the Meta app is not Live, Facebook and Instagram say
 * "Waiting for Facebook's approval", never count as Done and do not hold back "All done!". A Manual shop finishes with
 * Google profile + Review QR, gets the Pro switch with "Start Pro", and keeps it.
 *
 * Needs a server with META_APP_LIVE=off (and PUBLISHING_PROVIDER=mock, AI_PROVIDER=mock) and E2E_META_PENDING=1;
 * with E2E_LITE=1 (server with LITE_MODE=on) the Lite home starts the setup. See tests/e2e/README.md.
 */
test.describe.configure({ mode: 'serial', timeout: 180_000 })
test.skip(!hasTestUsers || !process.env.PUBLISHING_SERVER_SECRET, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')
test.skip(!process.env.E2E_META_PENDING, 'Needs a server with META_APP_LIVE=off and E2E_META_PENDING=1 (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const MAPS = 'https://maps.app.goo.gl/e2eShreeGanesh'
const REVIEW = 'https://g.page/r/e2eShreeGanesh/review'
const saved = { timeout: 20_000 }
const PENDING = "Waiting for Facebook's approval"

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

/** The card of one step in "All steps". */
const stepCard = (page: Page, title: string) => page.locator('section[aria-labelledby="steps-title"] li').filter({ has: page.getByText(title, { exact: true }) })

test('Meta not Live: Facebook and Instagram wait for approval; Google + Review QR finish the setup', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  if (!process.env.E2E_LITE) await page.goto('/dashboard/my-dukaan')
  await page.getByRole('link', { name: 'Start the setup' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup$/)
  await page.getByRole('button', { name: 'Choose this way' }).click()

  // Two required steps on Manual; Facebook and Instagram say why they wait, and are neither "Optional" nor Done.
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await expect(page.getByText('0 / 2 steps done').first()).toBeVisible()
  for (const title of ['Facebook Page', 'Instagram']) {
    await expect(stepCard(page, title).getByText(PENDING).first()).toBeVisible()
    await expect(stepCard(page, title).getByText('Optional')).toHaveCount(0)
  }
  await expect(stepCard(page, 'Website').getByText('Optional').first()).toBeVisible()
  // The next step on top is Google, not Facebook.
  await page.locator('section[aria-labelledby="next-title"]').getByRole('link', { name: 'Start' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/google$/)

  // The Facebook page says honestly that approval is pending and the setup can finish without it.
  await page.goto('/dashboard/setup/facebook')
  await expect(page.getByText('Until then, your setup can be finished without this step.', { exact: false })).toBeVisible()

  // Google profile: the Maps link is the proof.
  await page.goto('/dashboard/setup/google')
  await page.getByLabel('Google Maps link').fill(MAPS)
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByText("Your shop's Google Maps link is saved ✓")).toBeVisible(saved)

  // Review QR: the review link.
  await page.goto('/dashboard/setup/review-qr')
  await page.getByLabel('Review link').fill(REVIEW)
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByRole('img', { name: 'QR code for a Google review' })).toBeVisible(saved)

  // All done: Facebook and Instagram are not listed as live; "Start Pro" gives the switch.
  await page.goto('/dashboard/setup')
  await expect(page.getByRole('heading', { name: 'All done!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'See it on Google Maps' })).toHaveAttribute('href', MAPS)
  await expect(page.locator('section[aria-labelledby="finish-title"]').getByText('Facebook Page')).toHaveCount(0)
  await page.getByRole('button', { name: 'Start Pro' }).click()
  await expect(page).toHaveURL(/\/dashboard$/, saved)
  await page.goto('/dashboard/setup')
  await expect(page.getByText('You are in Pro. You can switch Lite | Pro at the top.')).toBeVisible()

  // The finish time is written by the server (setup_mark_finished); nothing was connected.
  const { client } = await apiClientFor(users.a)
  const { data: setup } = await client.from('business_setup').select('setup_path, completed_at').single()
  expect(setup).toMatchObject({ setup_path: 'MANUAL' })
  expect(setup!.completed_at).not.toBeNull()
  expect((await client.from('social_accounts').select('id')).data).toEqual([])

  expect(errors.filter((e) => !e.includes('Failed to load resource'))).toEqual([])
})
