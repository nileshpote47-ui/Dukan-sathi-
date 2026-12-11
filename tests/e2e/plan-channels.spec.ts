import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, users } from './helpers'

/*
 * Channels per plan (owner's decisions), on the Free plan with MOCK social providers (PUBLISHING_PROVIDER=mock):
 * Free connects one Facebook Page and one Instagram account (one per channel, Phase 10 Stage D) and nothing else.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers || !process.env.PUBLISHING_SERVER_SECRET, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')

test.beforeAll(async () => {
  await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
})
test.afterAll(async () => {
  await cleanupBusinesses(users.b)
})

const card = (page: import('@playwright/test').Page, name: string) => page.locator(`div[aria-label="${name}"]`)

test('Free plan: one Facebook Page and one Instagram account; other channels name the plans that include them', async ({ page }) => {
  await login(page, users.b)
  await page.goto('/dashboard/accounts')
  const meta = card(page, 'Facebook & Instagram')
  await expect(meta.getByText('Free plan: one Facebook Page and one Instagram account. Connect one at a time.')).toBeVisible()
  await expect(meta.getByRole('link', { name: 'Instagram', exact: true })).toBeVisible()
  await expect(meta.getByRole('link', { name: 'Facebook', exact: true })).toBeVisible()
  await expect(card(page, 'WhatsApp Business').getByText('Available on: Growth, Premium.')).toBeVisible()
  await expect(card(page, 'YouTube').getByText('Available on: Growth, Premium.')).toBeVisible()
  await expect(card(page, 'Google Business Profile').getByText('Available on: Starter, Growth, Premium.')).toBeVisible()
  await expect(card(page, 'WhatsApp Business').getByRole('button', { name: 'Connect WhatsApp' })).toHaveCount(0)

  // Connect Instagram first (the mock Meta login returns a Page and an Instagram account; only Instagram is kept).
  await meta.getByRole('link', { name: 'Instagram', exact: true }).click()
  await expect(page.getByText('1 account(s) connected.')).toBeVisible()
  const { client } = await apiClientFor(users.b)
  const channels = async () => ((await client.from('social_accounts').select('channel, status').order('channel')).data ?? []).map((a) => `${a.channel}:${a.status}`)
  expect(await channels()).toEqual(['INSTAGRAM:CONNECTED'])
  // Only Facebook is still offered.
  await expect(meta.getByRole('link', { name: 'Instagram', exact: true })).toHaveCount(0)
  await expect(meta.getByRole('link', { name: 'Facebook', exact: true })).toBeVisible()

  // The server refuses a second Instagram account and other channels even when the links are typed by hand.
  await page.goto('/api/social/meta/connect?only=INSTAGRAM')
  await expect(page.getByText('Your plan allows no more connected accounts. Remove one first or see plans.')).toBeVisible()
  await page.goto('/api/social/youtube/connect')
  await expect(page.getByText('Your plan does not include this channel.')).toBeVisible()
  expect(await channels()).toEqual(['INSTAGRAM:CONNECTED'])

  // Then the Facebook Page: both places are used, nothing more is offered.
  await page.goto('/dashboard/accounts')
  await meta.getByRole('link', { name: 'Facebook', exact: true }).click()
  await expect(page.getByText('1 account(s) connected.')).toBeVisible()
  expect(await channels()).toEqual(['FACEBOOK:CONNECTED', 'INSTAGRAM:CONNECTED'])
  await expect(meta.getByText('Free plan: one Facebook Page and one Instagram account. To connect a different one, remove the connected one first.')).toBeVisible()
  await expect(meta.getByRole('link', { name: 'Facebook', exact: true })).toHaveCount(0)
  await page.goto('/api/social/meta/connect?only=FACEBOOK')
  await expect(page.getByText('Your plan allows no more connected accounts. Remove one first or see plans.')).toBeVisible()
  expect(await channels()).toEqual(['FACEBOOK:CONNECTED', 'INSTAGRAM:CONNECTED'])

  // Pricing lists the channels and accounts per plan.
  await page.goto('/pricing')
  await expect(page.getByText('Channels: Instagram, Facebook').first()).toBeVisible()
  await expect(page.getByText('Connected accounts: 2').first()).toBeVisible()
  await expect(page.getByText('1 account each on Facebook and Instagram').first()).toBeVisible()
})
