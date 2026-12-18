import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 32 (owner's report feature 11 "जत्रा, उत्सवानुसार offer सूचना"; owner's choice
 * 2026-12-16): "जत्रा / उत्सव ऑफर". The owner notes the shop's own local fair (name in their own words, first and last
 * day); from 7 days before it until its last day the festival-offer maker makes the picture with the owner's offer and
 * the message, sent one customer at a time through wa.me with the stop line; Home shows a card. Dates are relative to
 * India-time today, so this runs on any day, locally and against production. wa.me is answered locally (nothing leaves
 * the machine). Since feature cleanup stage 3 the fair is noted from the Calendar ("My village festival").
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const STOP = "If you don't want these messages, reply STOP."
const WISH_LINE = 'Wishing you and your family happiness, good health and prosperity.'
const OFFER = '5% off on all sweets during the yatra'
const saved = { timeout: 20_000 }

/** The India-time day `days` days from today ("YYYY-MM-DD"; negative = earlier). */
const istDay = (days: number) => new Date(Date.now() + 5.5 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10)

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('whatsapp_contacts').insert([
    { business_id: data!.id, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' },
    { business_id: data!.id, phone_e164: '+919123456789', name: 'Said no', opt_in_source: 'in_person', opted_out_at: new Date().toISOString(), opted_out_by: 'owner' },
  ])
  expect(error).toBeNull()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the owner notes a local fair and makes its offer for customers who still want messages', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  // Feature cleanup stage 3: the local fair lives on the Calendar ("My village festival").
  await login(page, users.a, '/dashboard/calendar')
  const card = page.getByTestId('calendar-local-events')
  await expect(card).toContainText('My village festival')
  await expect(card).toContainText('No festival noted yet.')
  await page.getByTestId('calendar-jatra-link').click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/jatra$/)
  await expect(page.getByRole('link', { name: 'Calendar' }).first()).toHaveAttribute('href', '/dashboard/calendar')
  await expect(page.getByRole('heading', { level: 1, name: 'My village festival' })).toBeVisible()
  await expect(page.getByText("Nothing noted yet. Note your town's fair or festival below.")).toBeVisible()
  // No offer maker before there is a fair in the window.
  await expect(page.getByRole('heading', { name: '1. Write your offer' })).toHaveCount(0)

  // Noted in the owner's own words (spaces tidied); a three-day yatra starting in 3 days.
  const form = page.getByTestId('jatra-add-form')
  await form.getByLabel('Name', { exact: true }).fill('  Khandoba   Yatra ')
  await form.getByLabel('First day').fill(istDay(3))
  await form.getByLabel('Last day').fill(istDay(5))
  await form.getByRole('button', { name: 'Note it' }).click()
  await expect(page.getByText('Noted', { exact: true })).toBeVisible(saved)
  const item = page.getByTestId('jatra-item')
  await expect(item).toHaveCount(1)
  await expect(item).toContainText('Khandoba Yatra')
  await expect(item).toContainText('Offer ready to make • 3 days left')
  await expect(page.getByRole('heading', { name: 'Your fairs and festivals (1)' })).toBeVisible()

  // The offer maker: the approved wish around the owner's name, the usual line until the owner writes an offer.
  await expect(page.getByRole('heading', { name: '1. Write your offer' })).toBeVisible()
  await expect(page.getByRole('img', { name: `Best wishes for Khandoba Yatra ${WISH_LINE}` })).toBeAttached(saved)
  await expect(page.getByRole('link', { name: /on WhatsApp$/ })).toHaveCount(0)
  await page.getByLabel('Your offer — Khandoba Yatra').fill(`  ${OFFER} `)
  await expect(page.getByRole('img', { name: `Best wishes for Khandoba Yatra ${OFFER}` })).toBeAttached(saved)
  const message = `Best wishes for Khandoba Yatra!\n\n${OFFER}\n\n— ${SHOP}\n\n${STOP}`
  await expect(page.getByText(`Best wishes for Khandoba Yatra! ${OFFER} — ${SHOP} ${STOP}`)).toBeVisible()
  await expect(page.getByText('Said no')).toHaveCount(0)
  const send = page.getByRole('link', { name: 'Send to Asha on WhatsApp' })
  await expect(send).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(message)}`)
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  await popup.close()
  await expect(page.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toContainText('Done')

  // The picture is shared or downloaded under its own name.
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-jatra-offer\.jpg$/)

  // The typed offer stays on the phone for this fair after a reload.
  await page.reload()
  await expect(page.getByLabel('Your offer — Khandoba Yatra')).toHaveValue(`  ${OFFER} `)
  expect(errors).toEqual([])
})

test('a later fair waits for its window; the rules are checked', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers/jatra')
  const form = page.getByTestId('jatra-add-form')
  await form.getByLabel('Name', { exact: true }).fill('Bail Pola Bazaar')
  await form.getByLabel('First day').fill(istDay(30))
  await form.getByRole('button', { name: 'Note it' }).click()
  await expect(page.getByText('Noted', { exact: true })).toBeVisible(saved)
  const later = page.getByTestId('jatra-item').filter({ hasText: 'Bail Pola Bazaar' })
  await expect(later).toContainText('The offer can be made in 23 days')
  // Only the fair in the window can get an offer, so there is no "which one?" choice.
  await expect(page.getByRole('group', { name: 'Which fair or festival?' })).toHaveCount(0)
  await expect(page.getByLabel('Your offer — Khandoba Yatra')).toBeVisible()

  // The same fair on the same day once (the database says so).
  await form.getByLabel('Name', { exact: true }).fill('Khandoba Yatra')
  await form.getByLabel('First day').fill(istDay(3))
  await form.getByRole('button', { name: 'Note it' }).click()
  await expect(page.getByText('This fair is already noted on this day.')).toBeVisible(saved)

  // Days that cannot be noted.
  await form.getByLabel('First day').fill(istDay(5))
  await form.getByLabel('Last day').fill(istDay(4))
  await form.getByRole('button', { name: 'Note it' }).click()
  await expect(page.getByText('The last day cannot be before the first day.')).toBeVisible()
  await form.getByLabel('First day').fill(istDay(-3))
  await form.getByLabel('Last day').fill(istDay(-1))
  await form.getByRole('button', { name: 'Note it' }).click()
  await expect(page.getByText('This fair is over. Note one that is coming.')).toBeVisible()
  await expect(page.getByTestId('jatra-item')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('Home shows the nearest fair; the festival page links here; another owner sees nothing', async ({ page, browser }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  const home = page.getByTestId('jatra-home-card')
  await expect(home).toContainText('Fair or festival offer')
  await expect(home).toContainText('Khandoba Yatra • 3 days left')
  await home.getByRole('link', { name: 'Make the offer' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/jatra\?e=[0-9a-f-]{36}$/)
  await expect(page.getByLabel('Your offer — Khandoba Yatra')).toBeVisible()

  await page.goto('/dashboard/customers/festival')
  await expect(page.getByTestId('festival-jatra-link')).toHaveAttribute('href', '/dashboard/customers/jatra')
  expect(errors).toEqual([])

  const other = await browser.newPage()
  await login(other, users.b, '/dashboard/customers/jatra')
  await expect(other.getByText("Nothing noted yet. Note your town's fair or festival below.")).toBeVisible()
  await expect(other.getByText('Khandoba Yatra')).toHaveCount(0)
  await other.close()
})

test('the owner removes a fair, and the Home card goes with it', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers/jatra')
  await page.getByRole('button', { name: 'Remove Khandoba Yatra' }).click()
  await page.getByRole('button', { name: 'Yes, remove' }).click()
  await expect(page.getByText('Removed', { exact: true })).toBeVisible(saved)
  await expect(page.getByTestId('jatra-item')).toHaveCount(1)
  await expect(page.getByText('Khandoba Yatra')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: '1. Write your offer' })).toHaveCount(0)
  await page.goto('/dashboard')
  await expect(page.getByTestId('jatra-home-card')).toHaveCount(0)
  expect(errors).toEqual([])
})
