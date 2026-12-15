import { expect, test } from '@playwright/test'
import { cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 27 (owner's report 2026-12-15, feature 33): "आमची हमी", a public page promising that the
 * shop's customers and money stay the shop's: no commission, no messages from our own number, nothing goes out without
 * the owner, leave any time. Linked from the footer of every public page, the landing page and "माझे ग्राहक". Reads
 * nothing and writes nothing, so it is safe against production.
 */

const SECTIONS_EN = [
  'Your customers are yours',
  'No commission on your sales',
  'We never message your customers from our number',
  'Nothing goes out without you',
  'Leave whenever you want',
]

test('signed out: the promise page is public, in English and Marathi, and linked from the footer and the landing page', async ({ page, context, baseURL }) => {
  const errors = trackPageErrors(page)
  const url = baseURL ?? 'http://localhost:3000'
  await context.addCookies([{ name: 'ds_lang', value: 'en', url }])

  const response = await page.request.get('/promise', { maxRedirects: 0 })
  expect(response.status()).toBe(200)

  await page.goto('/')
  const landing = page.getByRole('link', { name: 'Our promise: your customers stay yours, and no commission on your sales' })
  await expect(landing).toHaveAttribute('href', '/promise')
  await expect(page.getByRole('navigation', { name: 'Policies' }).getByRole('link', { name: 'Our promise', exact: true })).toHaveAttribute('href', '/promise')
  await landing.click()
  await expect(page).toHaveURL(/\/promise$/)

  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1, name: 'Our promise' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(SECTIONS_EN)
  await expect(main.getByText('We take no commission on what you sell.', { exact: false })).toBeVisible()
  await expect(main.getByText('download it as an Excel / CSV file first', { exact: false })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Pricing', exact: true })).toHaveAttribute('href', '/pricing')
  await expect(main.getByRole('link', { name: 'Privacy Policy', exact: true })).toHaveAttribute('href', '/privacy')
  await expect(main.getByRole('link', { name: 'Cancellation & Refund Policy', exact: true })).toHaveAttribute('href', '/refund-policy')

  await context.addCookies([{ name: 'ds_lang', value: 'mr', url }])
  await page.goto('/promise')
  await expect(main.getByRole('heading', { level: 1, name: 'आमची हमी' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'तुमचे ग्राहक तुमचेच' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'तुमच्या विक्रीवर कमिशन नाही' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'धोरणे' }).getByRole('link', { name: 'आमची हमी', exact: true })).toHaveAttribute('href', '/promise')

  // Search engines find it.
  expect(await (await page.request.get('/sitemap.xml')).text()).toContain('/promise')
  expect(errors).toEqual([])
})

test.describe('signed in', () => {
  test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
  test.describe.configure({ mode: 'serial', timeout: 120_000 })

  test.beforeAll(async () => {
    await cleanupBusinesses(users.a, users.b)
    await resetBusiness(users.a, 'Stage 27 Kirana', 'grocery')
  })

  test.afterAll(async () => {
    await cleanupBusinesses(users.a, users.b)
  })

  test('"My customers" links to the promise, which opens with the app logo going back to Home', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard/customers')
    const link = page.getByRole('link', { name: 'Your customers stay yours: read our promise' })
    await expect(link).toHaveAttribute('href', '/promise')
    await link.click()
    await expect(page).toHaveURL(/\/promise$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Our promise' })).toBeVisible()
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveAttribute('href', '/dashboard')
    expect(errors).toEqual([])
  })
})
