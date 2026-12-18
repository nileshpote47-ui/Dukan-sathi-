import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { festivalsForOffer } from '@/lib/customers/festival-offer'
import { getTranslator } from '@/lib/i18n'
import { posterOccasions } from '@/lib/ready/festival-posters'
import { occasionLabel } from '@/lib/ready/greeting'
import { istDateKey } from '@/lib/utils/datetime'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 25 (from the owner's report 2026-12-15, feature 37): "सणांचे पोस्टर". Every festival
 * and special day of the next year with a ready design in three looks, the shop's name, phone and logo filled in,
 * drawn on the phone and shared or downloaded. No AI, no credits, nothing stored. The list depends on today's date,
 * so the expected order is worked out here with the same pure function (India time). To check the festival offer
 * link, start the app with FESTIVAL_TEST_TODAY=2026-12-20 (ignored on Vercel) and run with
 * E2E_FESTIVAL_TODAY=2026-12-20 (Christmas is 5 days away). One tile with the greetings since feature cleanup stage 3.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }
const tEn = getTranslator('en')
const tMr = getTranslator('mr')

/** Width and height from a JPEG's frame header. */
function jpegSize(bytes: Buffer) {
  let i = 2
  while (i < bytes.length) {
    const marker = bytes[i + 1]
    const length = bytes.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xc3) return { width: bytes.readUInt16BE(i + 7), height: bytes.readUInt16BE(i + 5) }
    i += 2 + length
  }
  return null
}

const today = () => process.env.E2E_FESTIVAL_TODAY ?? istDateKey(new Date())
// resetBusiness saves a Maharashtra shop.
const occasions = () => posterOccasions(today(), true)

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the tile opens the soonest occasion; designs, sizes and the download work', async ({ page }) => {
  const errors = trackPageErrors(page)
  const list = occasions()
  expect(list.length).toBeGreaterThan(0)
  const first = list[0]
  const firstLabel = occasionLabel(first.occasion, tEn)

  await login(page, users.a, '/dashboard/ready')
  // Feature cleanup stage 3: festival posters and greetings are one tile; it opens the posters.
  const tile = page.getByRole('main').getByRole('link', { name: /Festivals and greetings/ })
  await expect(tile).toHaveAttribute('href', '/dashboard/ready/festivals')
  await tile.click()
  await expect(page.getByRole('heading', { name: 'Festival posters', level: 1 })).toBeVisible()
  await expect(page.getByTestId('poster-name')).toHaveText(firstLabel)
  const when = first.daysLeft === 0 ? 'today' : `${first.daysLeft} days left`
  await expect(page.getByText(new RegExp(`· ${when}$`)).first()).toBeVisible()
  await expect(page.getByRole('img', { name: `Poster for ${firstLabel}` })).toBeVisible(saved)

  // Three designs; one at a time.
  const designs = page.getByRole('group', { name: 'Design' })
  const festive = designs.getByRole('button', { name: 'Festival colours' })
  const light = designs.getByRole('button', { name: 'Light' })
  const brand = designs.getByRole('button', { name: "My shop's colours" })
  await expect(festive).toHaveAttribute('aria-pressed', 'true')
  await light.click()
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await expect(festive).toHaveAttribute('aria-pressed', 'false')
  await brand.click()
  await expect(brand).toHaveAttribute('aria-pressed', 'true')

  // Download (the share button falls back to a download where the phone cannot share files): post, then status.
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [post] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(post.suggestedFilename()).toBe('Shree-Ganesh-Kirana-festival-poster.jpg')
  expect(jpegSize(readFileSync((await post.path())!))).toEqual({ width: 1080, height: 1350 })

  await page.getByRole('button', { name: 'Status (full screen)' }).click()
  await expect(share).toBeEnabled(saved)
  await expect.poll(async () => {
    const [status] = await Promise.all([page.waitForEvent('download'), share.click()])
    return jpegSize(readFileSync((await status.path())!))
  }, saved).toEqual({ width: 1080, height: 1920 })
  expect(errors).toEqual([])
})

test('the list: soonest first, show all, pick one; an address opens one occasion', async ({ page }) => {
  const errors = trackPageErrors(page)
  const list = occasions()
  const labels = list.map((o) => occasionLabel(o.occasion, tEn))

  await login(page, users.a, '/dashboard/ready/festivals')
  await expect(page.getByRole('heading', { name: 'Which festival?' })).toBeVisible()
  const items = page.getByTestId('poster-list').getByRole('button')
  await expect(items).toHaveCount(Math.min(6, list.length))
  await expect(items.first()).toHaveAttribute('aria-pressed', 'true')
  for (let i = 0; i < Math.min(6, list.length); i++) await expect(items.nth(i)).toContainText(labels[i])

  if (list.length > 6) {
    await page.getByRole('button', { name: `Show all (${list.length})` }).click()
    await expect(items).toHaveCount(list.length)
    await items.last().click()
    await expect(items.last()).toHaveAttribute('aria-pressed', 'true')
    await expect(items.first()).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByTestId('poster-name')).toHaveText(labels[labels.length - 1])
    await expect(page.getByRole('img', { name: `Poster for ${labels[labels.length - 1]}` })).toBeVisible(saved)
    await page.getByRole('button', { name: 'Show fewer' }).click()
    await expect(items).toHaveCount(6)
  }

  // ?o= opens that occasion, with the whole list shown when it is further down.
  const later = list[list.length - 1]
  await page.goto(`/dashboard/ready/festivals?o=${later.id}`)
  await expect(page.getByTestId('poster-name')).toHaveText(labels[labels.length - 1])
  await expect(items).toHaveCount(list.length)
  // An unknown one is ignored.
  await page.goto('/dashboard/ready/festivals?o=<b>')
  await expect(page.getByTestId('poster-name')).toHaveText(labels[0])
  expect(errors).toEqual([])
})

test('the greetings page links here, and a near festival links to its offer page', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready/greeting')
  const link = page.getByTestId('greeting-library-link')
  await expect(link).toHaveAttribute('href', '/dashboard/ready/festivals')
  await expect(link).toContainText('Posters for every festival of the year')
  await link.click()
  await expect(page.getByRole('heading', { name: 'Festival posters', level: 1 })).toBeVisible()

  const near = new Set<string>(festivalsForOffer(today(), exampleGroupFor('grocery')).map((f) => f.slug))
  if (process.env.E2E_FESTIVAL_TODAY === '2026-12-20') expect([...near]).toEqual(['christmas'])
  const festivals = occasions().filter((o) => o.occasion.kind === 'festival')
  const offer = page.getByRole('link', { name: 'Send an offer for this festival to customers' })
  for (const item of festivals.slice(0, 3)) {
    await page.goto(`/dashboard/ready/festivals?o=${item.id}`)
    await expect(page.getByTestId('poster-name')).toHaveText(occasionLabel(item.occasion, tEn))
    const slug = item.occasion.kind === 'festival' ? item.occasion.slug : ''
    if (near.has(slug)) await expect(offer).toHaveAttribute('href', `/dashboard/customers/festival?f=${slug}`)
    else await expect(offer).toHaveCount(0)
  }
  // Special days never have an offer link.
  const day = occasions().find((o) => o.occasion.kind === 'day')
  if (day) {
    await page.goto(`/dashboard/ready/festivals?o=${day.id}`)
    await expect(page.getByTestId('poster-name')).toHaveText(occasionLabel(day.occasion, tEn))
    await expect(offer).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test("another owner's poster carries their own shop; signed out asks for sign-in", async ({ page, browser }) => {
  const errors = trackPageErrors(page)
  await login(page, users.b, '/dashboard/ready/festivals')
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toBe('Other-Shop-festival-poster.jpg')
  expect(errors).toEqual([])

  const fresh = await browser.newContext()
  const signedOut = await fresh.newPage()
  await signedOut.goto('/dashboard/ready/festivals')
  await expect(signedOut).toHaveURL(/\/login\?next=/)
  await fresh.close()
})

test('in Marathi: the page words, the designs and the occasion names', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  const firstLabel = occasionLabel(occasions()[0].occasion, tMr)
  try {
    await login(page, users.a, '/dashboard/ready/festivals')
    await expect(page.getByRole('heading', { name: 'सणांचे पोस्टर', level: 1 })).toBeVisible()
    const designs = page.getByRole('group', { name: 'डिझाइन' })
    for (const name of ['सणाचे रंग', 'हलका', 'माझ्या दुकानाचे रंग']) await expect(designs.getByRole('button', { name, exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'कोणता सण?' })).toBeVisible()
    await expect(page.getByTestId('poster-name')).toHaveText(firstLabel)
    await expect(page.getByRole('img', { name: `${firstLabel} चं पोस्टर` })).toBeVisible(saved)
    await expect(page.getByRole('button', { name: 'शेअर करा', exact: true })).toBeEnabled(saved)
  } finally {
    await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  }
  expect(errors).toEqual([])
})
