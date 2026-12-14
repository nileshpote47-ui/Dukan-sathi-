import { test, expect } from '@playwright/test'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { cleanupBusinesses, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features stage 13: app speed on cheap Android phones and slow internet.
 * - A page carries only the language, not every word: the phone downloads the owner's language once as its own file.
 * - On a slow connection the first visit uses the phone's own fonts; the brand fonts download quietly afterwards
 *   and are used from the next visit. On a normal connection nothing changes.
 */

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  const a = await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  await a.client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', a.userId)
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a)
})

test('Home in Marathi: the words come from the Marathi file, not inside the page; Hindi is never downloaded', async ({ page }) => {
  const errors = trackPageErrors(page)
  const scripts: string[] = []
  page.on('response', async (response) => {
    if (/\.js(\?|$)/.test(response.url())) scripts.push(await response.text().catch(() => ''))
  })
  await login(page, users.a)
  await page.goto('/dashboard')
  // Lite and Pro have different tabs; either way they are in Marathi.
  await expect(page.getByRole('navigation').last()).toContainText(/[\u0900-\u097F]/)
  // The app's part of the page is marked Marathi (the html element stays the site default).
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('div[lang="mr"]').first()).toBeAttached()

  // A word that is not on Home: it is in the Marathi language file, not in the page, and Hindi is not loaded.
  const farWord = mr['nearby.error.google'] ?? ''
  const hindiWord = hi['nearby.error.google'] ?? ''
  expect(farWord.length).toBeGreaterThan(10)
  expect(hindiWord.length).toBeGreaterThan(10)
  const html = await (await page.request.get('/dashboard')).text()
  expect(html).not.toContain(farWord)
  await expect.poll(() => scripts.some((s) => s.includes(farWord))).toBe(true)
  expect(scripts.some((s) => s.includes(hindiWord))).toBe(false)
  expect(errors).toEqual([])
})

test('normal connection: the brand fonts from the first paint', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('html')).toHaveClass(/brand-fonts/)
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/^"?Mukta/)
})

test("slow connection: the phone's fonts first, the brand fonts download afterwards and are used next time", async ({ browser }) => {
  test.setTimeout(120_000)
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = trackPageErrors(page)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 200_000, uploadThroughput: 100_000 })
  await page.goto('/login')
  const effectiveType = await page.evaluate(() => (navigator as unknown as { connection?: { effectiveType?: string } }).connection?.effectiveType ?? '')
  test.skip(!/2g|3g/.test(effectiveType), `this browser does not report a slow connection (${effectiveType || 'none'})`)

  await expect(page.locator('html')).not.toHaveClass(/brand-fonts/)
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).not.toMatch(/Mukta/)
  // Once the page is ready the fonts download quietly; the page itself keeps its fonts.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ds_fonts')), { timeout: 90_000 }).toBe('1')
  await expect(page.locator('html')).not.toHaveClass(/brand-fonts/)

  // Next visit: the fonts are on the phone, so they are used from the first paint.
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/brand-fonts/)
  expect(errors).toEqual([])
  await context.close()
})
