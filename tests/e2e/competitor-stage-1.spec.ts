import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { mockPng } from '../../services/media/providers/mock'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 1 (owner's request 2026-12-12), checked together with Lite:
 *   - WhatsApp Status: the post's picture becomes a full-screen 9:16 status picture (a computer downloads it);
 *     on Pro Home, a post's page and (owner's decision 2026-12-12) the Lite home's today's post.
 *   - 7-day free trial (Pro only): no card, nothing charged, one per shop; Home and Billing show the days left.
 *   - Google profile score on the Google step, from the shop's saved details only; its "Fix" for the Maps link jumps
 *     to the link box on the same page.
 * Runs in Pro (LITE_MODE off) and, with E2E_LITE=1, against a server with LITE_MODE=on (Lite home part only).
 * A trial ending when the free month starts needs a paid Lite order (pgTAP free_month_trial covers it).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const lite = Boolean(process.env.E2E_LITE)
const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }

async function removeFiles(user: typeof users.a) {
  const { client, userId } = await apiClientFor(user)
  const { data } = await client.storage.from('business-media').list(userId, { limit: 1000 })
  const files = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`)
  if (files.length) await client.storage.from('business-media').remove(files)
}

/** Width and height of a JPEG (from its SOF marker). */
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

let contentId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await removeFiles(users.a)
  const a = await resetBusiness(users.a, SHOP, 'grocery')
  // A post marked Ready with the owner's own picture (a wide 4:5 photo, so the status has room above and below).
  const { data: item, error } = await a.client
    .from('content_items')
    .insert({
      business_id: a.businessId,
      title: 'Diwali dry fruits',
      content_type: 'POST',
      language: 'en',
      product_name: 'Dry fruit box',
      generated_copy: { headline: 'Diwali dry fruit boxes', primary_text: 'Fresh boxes at Shree Ganesh Kirana.', short_text: 'Diwali boxes', call_to_action: 'Visit today' },
    } as never)
    .select('id')
    .single()
  expect(error).toBeNull()
  contentId = item!.id
  const ready = await a.client.from('content_items').update({ status: 'READY' } as never).eq('id', contentId)
  expect(ready.error).toBeNull()
  const png = Buffer.from(mockPng(800, 1000, 5))
  const path = `${a.userId}/e2e-status-${Date.now()}.png`
  const up = await a.client.storage.from('business-media').upload(path, png, { contentType: 'image/png' })
  expect(up.error).toBeNull()
  const { error: assetError } = await a.client.from('media_assets').insert({
    owner_id: a.userId,
    business_id: a.businessId,
    content_item_id: contentId,
    asset_type: 'IMAGE',
    source_type: 'UPLOAD',
    status: 'READY',
    storage_path: path,
    mime_type: 'image/png',
    width: 800,
    height: 1000,
    file_size: png.length,
  })
  expect(assetError).toBeNull()
})

test.afterAll(async () => {
  await removeFiles(users.a)
  await cleanupBusinesses(users.a, users.b)
})

/** Tap "Put on WhatsApp Status" (headless browser: no share menu for files, so it downloads) and check the picture. */
async function shareStatus(page: Page, scope: ReturnType<Page['locator']>) {
  const button = scope.getByRole('button', { name: 'Put on WhatsApp Status' })
  await expect(button).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  expect(download.suggestedFilename()).toMatch(/-status\.jpg$/)
  const file = await download.path()
  expect(jpegSize(readFileSync(file!))).toEqual({ width: 1080, height: 1920 })
  await expect(scope.getByText('The status picture was downloaded.', { exact: false })).toBeVisible()
}

test('WhatsApp Status: the post picture becomes a 9:16 status picture', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  // Home's today's post (Lite home in Lite, Pro Home in Pro).
  const today = page.locator('section[aria-labelledby="today-title"]')
  await expect(today.getByText('Diwali dry fruits').first()).toBeVisible()
  await shareStatus(page, today)

  if (!lite) {
    // A post's page.
    await page.goto(`/dashboard/content/${contentId}`)
    await shareStatus(page, page.locator('body'))
  }
  expect(errors).toEqual([])
})

test('Google profile score: from saved details, "Fix" jumps to the Maps link box, score goes up', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/setup')
  await page.getByRole('button', { name: 'Choose this way' }).click()
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await page.goto('/dashboard/setup/google')

  const card = page.locator('section[aria-labelledby="google-health-title"]')
  // Name + type and phone are saved (20); no Maps link, review link, full address, hours, description or photo.
  await expect(card.locator('p.font-display')).toHaveText(/^\s*20\s*\/\s*100\s*$/)
  await expect(card.getByText('Needs work')).toBeVisible()
  // It says where the score comes from: DukaanSathi cannot read the Google profile itself.
  await expect(card.getByText('This score comes from the details you saved in DukaanSathi.', { exact: false })).toBeVisible()
  // The card comes after the step's own work (the Maps link box).
  const order = await page.evaluate(() => {
    const box = document.getElementById('google-link')
    const score = document.querySelector('section[aria-labelledby="google-health-title"]')
    return box && score ? box.compareDocumentPosition(score) & Node.DOCUMENT_POSITION_FOLLOWING : 0
  })
  expect(order).toBeTruthy()
  // "Fix" for the Maps link (worth the most) stays on this page and jumps to the link box.
  const fixMaps = card.locator('li').filter({ hasText: "Your shop's Google Maps link is saved" }).getByRole('link', { name: 'Fix' })
  await expect(fixMaps).toHaveAttribute('href', '#google-link')
  await fixMaps.click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/google#google-link$/)
  await page.getByLabel('Google Maps link').fill('https://maps.app.goo.gl/e2eShreeGanesh')
  await page.getByRole('button', { name: 'Save link' }).click()
  await expect(page.getByText("Your shop's Google Maps link is saved ✓")).toBeVisible(saved)
  await page.reload()
  await expect(page.locator('section[aria-labelledby="google-health-title"] p.font-display')).toHaveText(/^\s*45\s*\/\s*100\s*$/)

  if (!lite) {
    // My Dukaan shows the same score in one line.
    await page.goto('/dashboard/my-dukaan')
    await expect(page.getByText('Google profile score: 45/100')).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('7-day free trial (Pro): no card, days left on Billing and Home, only once', async ({ page }) => {
  test.skip(lite, 'The trial is offered only in Pro (owner\'s decision 2026-12-12)')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/billing')
  await expect(page.getByText('7 days free · no card needed').first()).toBeVisible()
  await page.getByRole('button', { name: 'Try free for 7 days' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('No card or UPI is asked for and no money is taken.', { exact: false })).toBeVisible()
  await dialog.getByRole('button', { name: 'Start free trial' }).click()
  await expect(page.getByText('Your free trial has started.')).toBeVisible(saved)
  await expect(page.getByText(/Free trial: 7 days left \(ends /)).toBeVisible(saved)
  await expect(page.getByText('No card is saved and no money will be taken.', { exact: false })).toBeVisible()
  // No second trial button while trying a plan.
  await expect(page.getByRole('button', { name: 'Try free for 7 days' })).toHaveCount(0)

  // The database: a plain trial row, no payment provider, ends in 7 days.
  const { client, userId } = await apiClientFor(users.a)
  const { data: subs } = await client.from('business_subscriptions').select('provider, status, current_period_start, current_period_end').eq('owner_id', userId)
  expect(subs).toHaveLength(1)
  expect(subs![0]).toMatchObject({ provider: 'trial', status: 'ACTIVE' })
  const days = (new Date(subs![0].current_period_end!).getTime() - new Date(subs![0].current_period_start!).getTime()) / 86_400_000
  expect(days).toBeCloseTo(7, 3)
  // Only once per shop, whatever the browser sends.
  const again = await client.rpc('billing_start_trial', { p_plan_slug: 'growth' })
  expect(again.error?.message).toContain('billing:trial_used')
  // Owners still cannot write subscriptions themselves.
  const forged = await client.from('business_subscriptions').update({ current_period_end: '2030-01-01T00:00:00Z' }).eq('owner_id', userId).select('id')
  expect(forged.data ?? []).toHaveLength(0)

  // Home: how many days are left, and that nothing will be charged.
  await page.goto('/dashboard')
  await expect(page.getByRole('link', { name: /free trial: 7 days left\. Nothing will be charged\./ })).toBeVisible()
  expect(errors).toEqual([])
})
