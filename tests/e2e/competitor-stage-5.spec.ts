import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 5 (owner's choice 2026-12-13), in Lite and Pro: "सणाची ऑफर". From 7 days before a
 * festival of the shop's group until the day, Home shows a card and one page gives the festival picture carrying the
 * owner's own offer (post and status sizes), and the offer message sent one customer at a time through wa.me with
 * the stop line. Nothing can be sent without an offer; customers who said no get nothing.
 *
 * The festival window depends on the date. The full journey needs a fixed date: start the app with
 * FESTIVAL_TEST_TODAY=2026-12-20 (ignored on Vercel) and run with E2E_FESTIVAL_TODAY=2026-12-20 (Christmas is 5 days
 * away, New Year 12). Without it (e.g. against production) only the page and the Home card are checked for whatever
 * today is. wa.me is answered locally (nothing leaves the machine). Runs in Pro (LITE_MODE off) and, with
 * E2E_LITE=1, against a server with LITE_MODE=on.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const FIXED = process.env.E2E_FESTIVAL_TODAY === '2026-12-20'
const saved = { timeout: 20_000 }
const OFFER = '10% off on everything till Sunday'
const STOP = "If you don't want these messages, reply STOP."
const WISH_LINE = 'Wishing you and your family happiness, good health and prosperity.'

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

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the page and the Home card follow the festival window for today', async ({ page }) => {
  test.skip(FIXED, 'The fixed-date journey below covers this')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers/festival')
  await expect(page.getByRole('heading', { name: 'Festival offer', level: 1 })).toBeVisible()
  const none = page.getByRole('heading', { name: 'No festival in the next 7 days' })
  const step1 = page.getByRole('heading', { name: '1. Write your offer' })
  await expect(none.or(step1)).toBeVisible()
  const open = await step1.isVisible()
  if (!open) await expect(page.getByText(/^Next festival: .+ This page opens 7 days before it\.$/)).toBeVisible()

  await page.goto('/dashboard')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.locator('section[aria-labelledby="fest-offer-home-title"]')).toHaveCount(open ? 1 : 0)
  expect(errors).toEqual([])
})

test('Home card 5 days before Christmas leads to the offer page; nothing to send without customers', async ({ page }) => {
  test.skip(!FIXED, 'Needs the app started with FESTIVAL_TEST_TODAY=2026-12-20 and E2E_FESTIVAL_TODAY=2026-12-20')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  const card = page.locator('section[aria-labelledby="fest-offer-home-title"]')
  await expect(card.getByRole('heading', { name: 'Festival offer' })).toBeVisible()
  await expect(card.getByText('Christmas • 5 days left')).toBeVisible()
  await card.getByRole('link', { name: 'Make the offer' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/festival\?f=christmas$/)
  await expect(page.getByRole('heading', { name: 'Festival offer', level: 1 })).toBeVisible()
  // Only Christmas is near (New Year is 12 days away): no festival chips.
  await expect(page.getByRole('group', { name: 'Which festival?' })).toHaveCount(0)

  // Without an offer the picture has only the wish.
  await expect(page.getByText('Write your offer above to put it on the picture. For now the picture has only the wish.')).toBeVisible()
  await expect(page.getByRole('img', { name: `Merry Christmas ${WISH_LINE}` })).toBeAttached(saved)

  // No customers yet: a way to add them, no send buttons.
  await expect(page.getByText('No customers saved yet.', { exact: false })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Add customers' })).toHaveAttribute('href', '/dashboard/customers')
  await expect(page.getByRole('link', { name: /on WhatsApp$/ })).toHaveCount(0)

  // The offer goes on the picture, word for word; the status size is full screen.
  await page.getByLabel('Your offer — Christmas').fill(`  ${OFFER}  `)
  await expect(page.getByText('Your offer is on the picture. Pick the size, then share or download.')).toBeVisible()
  await expect(page.getByRole('img', { name: `Merry Christmas ${OFFER}` })).toBeAttached(saved)
  await page.getByRole('button', { name: 'Status (full screen)' }).click()
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-festival-offer\.jpg$/)
  expect(jpegSize(readFileSync((await download.path())!))).toEqual({ width: 1080, height: 1920 })
  expect(errors).toEqual([])
})

test('the offer goes one by one to customers who still want messages, with the stop line', async ({ page }) => {
  test.skip(!FIXED, 'Needs the app started with FESTIVAL_TEST_TODAY=2026-12-20 and E2E_FESTIVAL_TODAY=2026-12-20')
  const errors = trackPageErrors(page)
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('whatsapp_contacts').insert([
    { business_id: shop!.id, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' },
    { business_id: shop!.id, phone_e164: '+919123456789', name: 'Said no', opt_in_source: 'in_person', opted_out_at: new Date().toISOString(), opted_out_by: 'owner' },
  ])
  expect(error).toBeNull()
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))

  // An unknown festival in the link falls back to the near one.
  await login(page, users.a, '/dashboard/customers/festival?f=not-a-festival')
  const offer = page.getByLabel('Your offer — Christmas')
  await offer.fill(`  ${OFFER}  `)
  // The draft stays on this phone.
  await page.reload()
  await expect(offer).toHaveValue(`  ${OFFER}  `)

  const message = `Merry Christmas!\n\n${OFFER}\n\n— ${SHOP}\n\n${STOP}`
  await expect(page.getByText('Your customer will see:')).toBeVisible()
  await expect(page.getByText(`Merry Christmas! ${OFFER} — ${SHOP} ${STOP}`)).toBeVisible()
  await expect(page.getByText('Said no')).toHaveCount(0)
  await expect(page.getByText('0 of 1 done')).toBeVisible()
  const send = page.getByRole('link', { name: 'Send to Asha on WhatsApp' })
  await expect(send).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(message)}`)
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  await popup.close()
  await expect(page.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toContainText('Done')
  await expect(page.getByText('1 of 1 done')).toBeVisible()

  // A changed offer is a new message: the ticks start again. Without an offer nothing can be sent.
  await offer.fill('')
  await expect(page.getByText('Write your offer in step 1 first.')).toBeVisible()
  await expect(page.getByRole('link', { name: /Asha/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeDisabled()
  await offer.fill('Free delivery on Christmas')
  await expect(page.getByRole('link', { name: 'Send to Asha on WhatsApp' })).toBeVisible()
  await expect(page.getByText('0 of 1 done')).toBeVisible()
  expect(errors).toEqual([])
})
