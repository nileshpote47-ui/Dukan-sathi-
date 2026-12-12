import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 2 (owner's choices 2026-12-12): "दुकानासाठी तयार चित्रं" on Home in Lite and Pro.
 *   - Rate card from the shop's own products and prices; a price changed there is saved to the profile.
 *   - Visiting card from saved details (QR = website, else Google Maps link), shared or printed 10 per A4 page.
 *   - Greetings from the owner-approved list (good morning, festivals, special days).
 *   - A ready WhatsApp message asking for a Google review, with the saved review link.
 * Pictures are drawn in the browser; a headless browser has no share menu for files, so "Share" downloads.
 * Runs in Pro (LITE_MODE off) and, with E2E_LITE=1, against a server with LITE_MODE=on.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const lite = Boolean(process.env.E2E_LITE)
const SHOP = 'Shree Ganesh Kirana'
const REVIEW = 'https://g.page/r/e2eShreeGanesh/review'
const saved = { timeout: 20_000 }

function jpegSize(bytes: Buffer): { width: number; height: number } {
  let i = 2
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('not a JPEG')
    const marker = bytes[i + 1]
    const length = bytes.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xc3) return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) }
    i += 2 + length
  }
  throw new Error('no size in JPEG')
}

const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) })

/** Tap "Share" (downloads in a headless browser) and return the file's bytes and name. */
async function shareDownload(page: Page) {
  const button = page.getByRole('button', { name: 'Share', exact: true })
  await expect(button).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  const bytes = readFileSync((await download.path())!)
  await expect(page.getByText('The picture is saved on your phone. Open WhatsApp to send it.')).toBeVisible()
  return { bytes, name: download.suggestedFilename() }
}

let offeringIds: string[] = []

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('Home shows the ready pictures card; it opens the four tools', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  const card = page.locator('section[aria-labelledby="ready-title"]')
  await expect(card.getByRole('heading', { name: 'Ready pictures for your shop' })).toBeVisible()
  for (const name of ['Rate card', 'Visiting card', 'Greetings', 'Ask for reviews']) await expect(card.getByRole('link', { name })).toBeVisible()
  await card.getByRole('link', { name: 'See all' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready$/)
  await expect(page.getByRole('heading', { name: 'Ready pictures for your shop', level: 1 })).toBeVisible()
  await expect(page.getByText('No credits used.', { exact: false })).toBeVisible()
  // The ready pages belong to the Home tab (Lite: "My setup"; Pro: "Home").
  await expect(page.locator('nav a[aria-current="page"]:visible').filter({ hasText: lite ? 'My setup' : 'Home' })).toBeVisible()

  // My Dukaan has one line (Lite) or one tile (Pro) for it.
  await page.goto('/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'Ready pictures' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready$/)
  expect(errors).toEqual([])
})

test('Rate card: empty list points to the products step', async ({ page }) => {
  await login(page, users.a, '/dashboard/ready/rate-card')
  await expect(page.getByText('Your list of products is empty')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Add products' })).toHaveAttribute('href', '/profile/offerings?back=rates')
})

test('Rate card: tick items, change a price, save it to the profile, share post and status sizes', async ({ page }) => {
  const errors = trackPageErrors(page)
  const a = await apiClientFor(users.a)
  const { data: business } = await a.client.from('businesses').select('id').single()
  const { data: rows, error } = await a.client
    .from('business_offerings')
    .insert([
      { business_id: business!.id, owner_id: a.userId, name: 'Sugar', kind: 'PRODUCT', price_text: '₹44/kg', sort_order: 0 },
      { business_id: business!.id, owner_id: a.userId, name: 'Tea powder', kind: 'PRODUCT', price_text: null, sort_order: 1 },
      { business_id: business!.id, owner_id: a.userId, name: 'Basmati rice', kind: 'PRODUCT', price_text: '₹90/kg', sort_order: 2 },
    ])
    .select('id, name')
  expect(error).toBeNull()
  offeringIds = rows!.map((r) => r.id)

  await login(page, users.a, '/dashboard/ready/rate-card')
  await expect(page.getByRole('img', { name: 'Rate card picture' })).toBeVisible()
  await expect(page.getByText('2 / 12 on the picture')).toBeVisible()
  // Tea has no price yet: it cannot be ticked until a price is written.
  const teaPrice = page.getByLabel('Price of Tea powder')
  await teaPrice.fill('₹120 for 250 g')
  await expect(page.getByText('3 / 12 on the picture')).toBeVisible()
  await expect(page.getByText('Prices you changed are not saved yet.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Save prices' }).click()
  await expect(page.getByText('Prices saved in your profile ✓')).toBeVisible(saved)
  await expect(page.getByText('Prices you changed are not saved yet.', { exact: false })).toHaveCount(0)
  const { data: tea } = await a.client.from('business_offerings').select('price_text').eq('name', 'Tea powder').single()
  expect(tea!.price_text).toBe('₹120 for 250 g')

  // Headings and sizes.
  await page.getByRole('button', { name: 'Price list' }).click()
  const post = await shareDownload(page)
  expect(post.name).toMatch(/-rate-card\.jpg$/)
  expect(jpegSize(post.bytes)).toEqual({ width: 1080, height: 1350 })
  await page.getByRole('button', { name: 'Status (full screen)' }).click()
  const status = await shareDownload(page)
  expect(jpegSize(status.bytes)).toEqual({ width: 1080, height: 1920 })

  // "Add or change items" opens the products step and comes back here.
  await expect(page.getByRole('link', { name: 'Add or change items' })).toHaveAttribute('href', '/profile/offerings?back=rates')
  expect(errors).toEqual([])
})

test('Rate card prices: another owner cannot change this shop\'s prices', async () => {
  const b = await apiClientFor(users.b)
  const { data } = await b.client.from('business_offerings').update({ price_text: '₹1' }).eq('id', offeringIds[0]).select('id')
  expect(data ?? []).toHaveLength(0)
  const a = await apiClientFor(users.a)
  const { data: sugar } = await a.client.from('business_offerings').select('price_text').eq('id', offeringIds[0]).single()
  expect(sugar!.price_text).toBe('₹44/kg')
})

test('Visiting card: from saved details, lists what is missing, PNG and an A4 sheet of 10', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready/visiting-card')
  await expect(page.getByRole('img', { name: `Visiting card of ${SHOP}` })).toBeVisible()
  // No address line saved beyond the village, no Maps link and no public website: the QR is missing.
  const missing = page.locator('section[aria-labelledby="card-missing"]')
  await expect(missing.getByRole('link', { name: 'Google Maps link (for the QR code)' })).toHaveAttribute('href', '/dashboard/setup/google')
  await expect(missing.getByRole('link', { name: 'Phone number' })).toHaveCount(0)
  const card = await shareDownload(page)
  expect(card.name).toMatch(/-visiting-card\.png$/)
  expect(pngSize(card.bytes)).toEqual({ width: 1050, height: 680 })

  await page.getByRole('link', { name: 'Print 10 cards on one page' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/visiting-card\/print$/)
  await expect(page.locator('.print-sheet img')).toHaveCount(10, saved)
  await expect(page.getByRole('button', { name: 'Print' })).toBeVisible()
  expect(errors).toEqual([])
})

test('Greetings: today\'s good morning line, another line, share', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready/greeting')
  const chips = page.getByRole('group', { name: 'Choose a greeting' })
  await chips.getByRole('button', { name: 'Good morning' }).click()
  const picture = page.locator('canvas[role="img"]')
  const before = await picture.getAttribute('aria-label')
  expect(before).toMatch(/^Good morning /)
  await page.getByRole('button', { name: 'Another line' }).click()
  await expect(picture).not.toHaveAttribute('aria-label', before!)
  const greeting = await shareDownload(page)
  expect(greeting.name).toMatch(/-greeting\.jpg$/)
  expect(jpegSize(greeting.bytes)).toEqual({ width: 1080, height: 1350 })
  expect(errors).toEqual([])
})

test('Review message: needs the saved review link, then a ready WhatsApp message (also on the Review QR step)', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready/review')
  await expect(page.getByText('Save your Google review link first')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Save review link' })).toHaveAttribute('href', '/dashboard/setup/review-qr')

  // Save the link the normal way (setup path first).
  await page.goto('/dashboard/setup')
  await page.getByRole('button', { name: 'Choose this way' }).click()
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await page.goto('/dashboard/setup/review-qr')
  await page.getByLabel('Review link').fill(REVIEW)
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByRole('img', { name: 'QR code for a Google review' })).toBeVisible(saved)
  await expect(page.getByRole('heading', { name: 'Ask customers on WhatsApp' })).toBeVisible()

  await page.goto('/dashboard/ready/review')
  const message = page.getByLabel('Message (you can change it)')
  await expect(message).toHaveValue(new RegExp(`Thank you for visiting ${SHOP}\\.[\\s\\S]*${REVIEW.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`))
  await message.fill(`Thanks! ${REVIEW}`)
  // WhatsApp itself is not opened in the test: the page it would open is answered locally.
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/plain', body: 'WhatsApp' }))
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Send on WhatsApp' }).click()])
  expect(decodeURIComponent(popup.url())).toContain(`Thanks! ${REVIEW}`)
  await popup.close()
  expect(errors).toEqual([])
})
