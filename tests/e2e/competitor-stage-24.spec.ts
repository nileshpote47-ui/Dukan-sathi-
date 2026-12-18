import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 24 (from the owner's report 2026-12-15, feature 3): "QR स्टँड". The shop's UPI, Google
 * review and "ऑफरसाठी जोडा" QR codes together on one A4 sheet, only from what the shop saved; the owner picks which
 * to keep, then shares, downloads or prints it. Nothing is generated, stored or sent and no credit is used. Since
 * feature cleanup stage 3 the UPI, review and join tools are tabs of the QR stand tile.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const REVIEW = 'https://g.page/r/stage24test/review'
const saved = { timeout: 20_000 }
const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) })

let businessId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  businessId = (await resetBusiness(users.a, SHOP, 'grocery')).businessId
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('without any saved detail the stand says what to save first; the print page goes back', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  await client.from('businesses').update({ phone: null, whatsapp_number: null }).eq('id', businessId)

  await login(page, users.a, '/dashboard/ready')
  const tile = page.getByRole('main').getByRole('link', { name: /QR stand/ })
  await expect(tile).toHaveAttribute('href', '/dashboard/ready/stand')
  await tile.click()
  await expect(page.getByRole('heading', { name: 'QR stand', level: 1 })).toBeVisible()
  await expect(page.getByTestId('stand-none')).toHaveText('No QR code can be made yet.')
  const missing = page.getByTestId('stand-missing')
  await expect(missing.getByRole('heading', { name: 'Save one of these first' })).toBeVisible()
  await expect(missing.getByRole('link', { name: 'Save your UPI ID' })).toHaveAttribute('href', '/dashboard/ready/upi')
  await expect(missing.getByRole('link', { name: 'Save your Google review link' })).toHaveAttribute('href', '/dashboard/setup/review-qr')
  await expect(missing.getByRole('link', { name: 'Add your WhatsApp number' })).toHaveAttribute('href', '/profile/contact?back=stand')
  await expect(page.getByRole('img', { name: `QR stand of ${SHOP}` })).toHaveCount(0)

  await page.goto('/dashboard/ready/stand/print')
  await expect(page).toHaveURL(/\/dashboard\/ready\/stand$/)
  expect(errors).toEqual([])
})

test('with the number only: one big QR, and the other two are offered', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  await client.from('businesses').update({ phone: '9876543210' }).eq('id', businessId)

  await login(page, users.a, '/dashboard/ready/stand')
  await expect(page.getByRole('img', { name: `QR stand of ${SHOP}` })).toBeVisible(saved)
  // One QR: nothing to choose.
  await expect(page.getByText('Which QR codes?')).toHaveCount(0)
  const missing = page.getByTestId('stand-missing')
  await expect(missing.getByRole('heading', { name: 'Add more QR codes' })).toBeVisible()
  await expect(missing.getByRole('link')).toHaveCount(2)
  await expect(page.getByRole('link', { name: 'Print on A4' })).toHaveAttribute('href', '/dashboard/ready/stand/print?show=join')
  expect(errors).toEqual([])
})

test('all three: choose which to keep (at least one), download the A4 picture and print it', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  const { error: upiError } = await client.from('businesses').update({ upi_id: 'ganesh@okaxis' }).eq('id', businessId)
  expect(upiError).toBeNull()
  const { error: setupError } = await client.from('business_setup').insert({ business_id: businessId, setup_path: 'MANUAL', google_review_url: REVIEW })
  expect(setupError).toBeNull()

  await login(page, users.a, '/dashboard/ready/stand')
  await expect(page.getByTestId('stand-missing')).toHaveCount(0)
  const group = page.getByRole('group', { name: 'Which QR codes?' })
  const pay = group.getByRole('button', { name: 'UPI payment' })
  const review = group.getByRole('button', { name: 'Google review' })
  const join = group.getByRole('button', { name: 'Join for offers' })
  for (const chip of [pay, review, join]) await expect(chip).toHaveAttribute('aria-pressed', 'true')
  const print = page.getByRole('link', { name: 'Print on A4' })
  await expect(print).toHaveAttribute('href', '/dashboard/ready/stand/print?show=pay,review,join')

  await review.click()
  await expect(review).toHaveAttribute('aria-pressed', 'false')
  await expect(print).toHaveAttribute('href', '/dashboard/ready/stand/print?show=pay,join')
  await pay.click()
  // The last QR cannot be taken off.
  await join.click()
  await expect(join).toHaveAttribute('aria-pressed', 'true')
  await expect(print).toHaveAttribute('href', '/dashboard/ready/stand/print?show=join')
  await review.click()
  await pay.click()
  await expect(print).toHaveAttribute('href', '/dashboard/ready/stand/print?show=pay,review,join')

  // Download (the share button falls back to a download where the phone cannot share files).
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-qr-stand\.png$/)
  expect(pngSize(readFileSync((await download.path())!))).toEqual({ width: 1240, height: 1754 })

  await print.click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/stand\/print\?show=pay,review,join$/)
  await expect(page.getByRole('img', { name: `QR stand of ${SHOP}` })).toBeAttached(saved)
  await expect(page.getByRole('button', { name: /Print/ })).toBeVisible()
  // A broken address prints every QR the shop has.
  await page.goto('/dashboard/ready/stand/print?show=<b>')
  await expect(page.getByRole('img', { name: `QR stand of ${SHOP}` })).toBeAttached(saved)
  expect(errors).toEqual([])
})

test('another owner sees only their own details; signed out asks for sign-in', async ({ page, browser }) => {
  const errors = trackPageErrors(page)
  await login(page, users.b, '/dashboard/ready/stand')
  // Owner B saved a phone only (resetBusiness): one QR for their own shop, nothing of shop A.
  await expect(page.getByRole('img', { name: 'QR stand of Other Shop' })).toBeVisible(saved)
  await expect(page.getByText('Which QR codes?')).toHaveCount(0)
  await expect(page.getByTestId('stand-missing').getByRole('link')).toHaveCount(2)
  expect(errors).toEqual([])

  const fresh = await browser.newContext()
  const signedOut = await fresh.newPage()
  await signedOut.goto('/dashboard/ready/stand/print?show=pay')
  await expect(signedOut).toHaveURL(/\/login\?next=/)
  await fresh.close()
})

test('in Marathi: the page words and the picture in the post language', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  await login(page, users.a, '/dashboard/ready/stand')
  await expect(page.getByRole('heading', { name: 'QR स्टँड', level: 1 })).toBeVisible()
  await expect(page.getByRole('group', { name: 'कोणते QR हवेत?' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'A4 वर छापा' })).toBeVisible()
  await expect(page.getByRole('img', { name: `${SHOP} चा QR स्टँड` })).toBeVisible(saved)
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  expect(errors).toEqual([])
})
