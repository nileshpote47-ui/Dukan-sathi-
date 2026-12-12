import { expect, test, type Page } from '@playwright/test'
import { mockPng } from '../../services/media/providers/mock'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Phase 10, Stage D: the setup journey. The owner chooses Manual (Automatic needs the Stage E payment: see
 * stage-e-payments.spec.ts), then: Google profile (sent → "Google is checking" → Maps link = Done), Review QR (review link → QR,
 * download, print), Facebook and Instagram (mock Meta login, Free plan: one of each), the one-page website (address,
 * look, preview, approval; showing it to people is not possible on Manual) and "All done!".
 * "I don't understand, ask" answers with the MOCK AI. Another owner can read none of it.
 *
 * Needs PUBLISHING_PROVIDER=mock and AI_PROVIDER=mock on the server (see tests/e2e/README.md). Runs in Pro (LITE_MODE
 * off); with E2E_LITE=1 (server with LITE_MODE=on) the Lite home starts the setup and "Start Pro" opens Pro.
 */
test.describe.configure({ mode: 'serial', timeout: 240_000 })
test.skip(!hasTestUsers || !process.env.PUBLISHING_SERVER_SECRET, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')
test.skip(Boolean(process.env.E2E_META_PENDING), 'Counts Facebook and Instagram as steps: run against a server with the Meta app Live or mock publishing')

const SHOP = 'Shree Ganesh Kirana'
const MAPS = 'https://maps.app.goo.gl/e2eShreeGanesh'
const REVIEW = 'https://g.page/r/e2eShreeGanesh/review'
/** A website address no real shop has. */
const SLUG = `e2e-ganesh-${Date.now().toString(36)}`
const saved = { timeout: 20_000 }

async function removeFiles(user: typeof users.a) {
  const { client, userId } = await apiClientFor(user)
  for (const bucket of ['shop-websites', 'business-media']) {
    const { data } = await client.storage.from(bucket).list(userId, { limit: 1000 })
    const files = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`)
    if (files.length) await client.storage.from(bucket).remove(files)
  }
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await removeFiles(users.a)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  await removeFiles(users.a)
  await cleanupBusinesses(users.a, users.b)
})

/** The card of one step in "All steps". */
const stepCard = (page: Page, title: string) => page.locator('section[aria-labelledby="steps-title"] li').filter({ has: page.getByText(title, { exact: true }) })

test('Manual setup: every step with its true status, then "All done!"', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  if (process.env.E2E_LITE) {
    await page.getByRole('link', { name: 'Start the setup' }).click()
  } else {
    // Pro: from My Dukaan.
    await page.goto('/dashboard/my-dukaan')
    await page.getByRole('link', { name: 'Start the setup' }).click()
  }

  // 1. The honest choice: Automatic is paid once (Stage E; "coming soon" while online payment is off), Manual is free.
  await expect(page).toHaveURL(/\/dashboard\/setup$/)
  await expect(page.getByRole('heading', { name: 'How do you want to set up?' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Pay ₹1,049 and start' }).or(page.getByText('Automatic setup starts after payment — that is coming soon.')),
  ).toBeVisible()
  await expect(page.getByText('₹1,049 once')).toBeVisible()
  // A step page cannot be opened before the choice.
  await page.goto('/dashboard/setup/google')
  await expect(page).toHaveURL(/\/dashboard\/setup$/)
  await page.getByRole('button', { name: 'Choose this way' }).click()

  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await expect(page.getByText('0 / 4 steps done').first()).toBeVisible()
  await expect(stepCard(page, 'Website').getByText('Optional').first()).toBeVisible()
  // The next step is on top.
  await page.locator('section[aria-labelledby="next-title"]').getByRole('link', { name: 'Start' }).click()

  // 2. Google profile: the shop's details to copy, "sent" → being checked, Maps link → Done.
  await expect(page).toHaveURL(/\/dashboard\/setup\/google$/)
  await expect(page.getByRole('heading', { name: 'Google profile', level: 1 })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Shop name' }).getByText(SHOP, { exact: true })).toBeVisible()
  await expect(page.getByText('How to do it — step by step')).toBeVisible()
  await page.getByRole('button', { name: 'Yes, I sent it to Google' }).click()
  await expect(page.getByText('Google is checking').first()).toBeVisible(saved)
  const mapsBox = page.getByLabel('Google Maps link')
  await mapsBox.fill('https://example.com/maps/shop')
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByText('This does not look like a Google Maps link.', { exact: false })).toBeVisible()
  await mapsBox.fill(MAPS)
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByText("Your shop's Google Maps link is saved ✓")).toBeVisible(saved)

  // "I don't understand, ask": a short answer from the guide (mock AI), and how many are left today.
  await page.getByRole('button', { name: "I don't understand, ask" }).click()
  await expect(page.getByText('Never write a password or the code from your phone here.')).toBeVisible()
  await page.getByLabel('What did you not understand?').fill('How do I verify my shop?')
  await page.getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(page.getByText('Simple answer')).toBeVisible(saved)
  await expect(page.getByText('You can ask 9 more questions today.')).toBeVisible()

  // 3. Review QR: the review link makes the QR; download it (PNG and SVG) and open the print card.
  await page.goto('/dashboard/setup/review-qr')
  await page.getByLabel('Review link').fill(MAPS.replace('maps.app.goo.gl', 'evil.example.com'))
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByText('This does not look like a Google review link.', { exact: false })).toBeVisible()
  await page.getByLabel('Review link').fill(REVIEW)
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByRole('img', { name: 'QR code for a Google review' })).toBeVisible(saved)
  const png = await page.request.get('/api/setup/review-qr?format=png')
  expect(png.status()).toBe(200)
  expect(png.headers()['content-type']).toBe('image/png')
  expect(png.headers()['cache-control']).toContain('no-store')
  const svg = await page.request.get('/api/setup/review-qr?format=svg')
  expect(svg.headers()['content-type']).toContain('image/svg+xml')
  expect(await svg.text()).not.toMatch(/<script/i)
  await page.getByRole('link', { name: 'Print' }).click()
  await expect(page.getByText('Tell others about your visit on Google')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print' })).toBeVisible()

  // 4. Instagram "later" never counts as done; then Facebook and Instagram with the mock Meta login.
  await page.goto('/dashboard/setup/instagram')
  await page.getByRole('button', { name: "I'll do it later" }).click()
  await expect(page.getByRole('button', { name: "I'll do it now" })).toBeVisible(saved)
  await page.goto('/dashboard/setup')
  await expect(stepCard(page, 'Instagram').getByText('Later').first()).toBeVisible()
  await expect(page.getByText('2 / 4 steps done').first()).toBeVisible()

  await page.goto('/dashboard/setup/facebook')
  await expect(page.getByText('We never ask for your password.', { exact: false })).toBeVisible()
  await page.getByRole('link', { name: 'Connect Facebook Page' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/facebook\?connected=1/, saved)
  await expect(page.getByText('Connected ✓ Mock Shop Page')).toBeVisible()
  await page.goto('/dashboard/setup/instagram')
  await page.getByRole('link', { name: 'Connect Instagram' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/instagram\?connected=1/, saved)
  await expect(page.getByText('Connected ✓ @mock_shop')).toBeVisible()
  const { client } = await apiClientFor(users.a)
  expect(((await client.from('social_accounts').select('channel, status').order('channel')).data ?? []).map((a) => `${a.channel}:${a.status}`)).toEqual([
    'FACEBOOK:CONNECTED',
    'INSTAGRAM:CONNECTED',
  ])

  // 5. The optional website: a logo, an address and a look, the preview, approval. Not public on Manual.
  if (!process.env.E2E_LITE) {
    await page.goto('/dashboard/my-dukaan')
    await page.getByRole('main').getByLabel('Upload logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(mockPng(300, 300, 1)) })
    await expect(page.getByText('Logo saved.')).toBeVisible(saved)
  }
  await page.goto('/dashboard/setup/website')
  const address = page.getByLabel('Website address')
  await expect(address).toHaveValue('shree-ganesh-kirana')
  await address.fill('admin')
  await expect(page.getByText('3 to 40 letters or numbers; no - at the start or end.')).toBeVisible()
  await address.fill(SLUG)
  await expect(page.getByText('This name is free ✓')).toBeVisible(saved)
  await page.locator('fieldset').getByText('Bright', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Bright' })).toBeChecked()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('link', { name: 'View website' })).toBeVisible(saved)
  await page.getByRole('link', { name: 'View website' }).click()
  await expect(page.getByText('This is how your website will look')).toBeVisible()
  await expect(page.getByRole('heading', { name: SHOP }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Looks right' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/website$/, saved)
  await expect(page.getByText('Showing the website to people comes with Automatic setup.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'See Automatic setup' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show it to people' })).toHaveCount(0)
  // The approved page is a frozen snapshot with a public copy of the logo; nobody can see it while it is a draft.
  const { data: site } = await client.from('shop_websites').select('slug, status, template, approved_at, snapshot').single()
  expect(site).toMatchObject({ slug: SLUG, status: 'DRAFT', template: 'bright' })
  const snapshot = site!.snapshot as { name: string; logoUrl: string | null; reviewUrl: string | null; mapsUrl: string | null }
  expect(snapshot).toMatchObject({ name: SHOP, reviewUrl: REVIEW, mapsUrl: MAPS })
  if (!process.env.E2E_LITE) expect(snapshot.logoUrl).toContain('/storage/v1/object/public/shop-websites/')
  expect((await page.request.get(`/site/${SLUG}`)).status()).toBe(404)
  const { data: visible } = await client.rpc('public_shop_website', { p_slug: SLUG })
  expect(visible ?? []).toHaveLength(0)

  // 6. All done: what is live, then the move to Pro.
  await page.goto('/dashboard/setup')
  await expect(page.getByRole('heading', { name: 'All done!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'See it on Google Maps' })).toHaveAttribute('href', MAPS)
  await expect(page.getByText('Mock Shop Page')).toBeVisible()
  await page.getByRole('button', { name: 'Start Pro' }).click()
  await expect(page).toHaveURL(/\/dashboard$/, saved)
  await page.goto('/dashboard/setup')
  await expect(page.getByText('You are in Pro. You can switch Lite | Pro at the top.')).toBeVisible()
  const { data: setup } = await client.from('business_setup').select('setup_path, later_steps, google_submitted_at, completed_at').single()
  expect(setup).toMatchObject({ setup_path: 'MANUAL' })
  expect(setup!.completed_at).not.toBeNull()

  expect(errors.filter((e) => !e.includes('Failed to load resource'))).toEqual([])
})

test("another owner cannot read or change this owner's setup", async ({ page }) => {
  await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
  const { client } = await apiClientFor(users.b)
  expect((await client.from('business_setup').select('business_id')).data).toEqual([])
  expect((await client.from('shop_websites').select('business_id')).data).toEqual([])
  const { data: owners } = await client.from('shop_websites').update({ status: 'PUBLISHED' }).eq('slug', SLUG).select('business_id')
  expect(owners ?? []).toEqual([])
  // B has no review link: no QR.
  await login(page, users.b, '/dashboard')
  expect((await page.request.get('/api/setup/review-qr?format=png')).status()).toBe(404)
  // B's website address check sees A's address as taken.
  await page.goto('/dashboard/setup')
  await page.getByRole('button', { name: 'Choose this way' }).click()
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await page.goto('/dashboard/setup/website')
  await page.getByLabel('Website address').fill(SLUG)
  await expect(page.getByText('Someone already has this name. Choose another.')).toBeVisible(saved)
})
