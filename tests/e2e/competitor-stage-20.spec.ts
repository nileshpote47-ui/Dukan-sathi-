import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 20 (owner's choice 2026-12-15): "WhatsApp वस्तूंची यादी" on the ready tools (Lite and
 * Pro). A numbered WhatsApp message of the shop's own products and services with the owner's own prices: shared or
 * copied from the owner's phone, or sent to customers who agreed, one at a time (with the stop line). Nothing is
 * stored or sent by the app and no credit is used. A tab next to the rate card picture (feature cleanup stage 3).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const SHOP = 'Shree Ganesh Kirana'
const STOP = "If you don't want these messages, reply STOP."
const ORDER = 'To order, send the item number and how much you want (for example: 2 - 3).'

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the list is a tab next to the rate card picture; an empty list points to the products step', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready')
  // Feature cleanup stage 3: the rate card picture and the WhatsApp list are one tile with two tabs.
  const tile = page.getByRole('main').getByRole('link', { name: /Rate card/ })
  await expect(tile).toHaveAttribute('href', '/dashboard/ready/rate-card')
  await tile.click()
  const tab = page.getByRole('navigation', { name: 'Ready pictures for your shop' }).getByRole('link', { name: 'WhatsApp list' })
  await expect(tab).toHaveAttribute('href', '/dashboard/ready/list')
  await tab.click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/list$/)
  await expect(page.getByRole('heading', { name: 'WhatsApp list', level: 1 })).toBeVisible()
  await expect(page.getByText('Your list of products is empty')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Add products' })).toHaveAttribute('href', '/profile/offerings?back=list')
  expect(errors).toEqual([])
})

test('numbered list from the shop’s own items and prices: untick, heading, order line, copy, send to customers who agreed', async ({ page, context }) => {
  const errors = trackPageErrors(page)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL).origin })
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('business_offerings').insert([
    { business_id: shop!.id, owner_id: a.userId, name: 'Sugar', kind: 'PRODUCT', price_text: '₹44/kg', sort_order: 0 },
    { business_id: shop!.id, owner_id: a.userId, name: 'Tea powder', kind: 'PRODUCT', price_text: null, sort_order: 1 },
    { business_id: shop!.id, owner_id: a.userId, name: 'Home delivery', kind: 'SERVICE', price_text: '₹20', sort_order: 2 },
  ])
  expect(error).toBeNull()
  const { error: contactsError } = await a.client.from('whatsapp_contacts').insert([
    { business_id: shop!.id, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' },
    { business_id: shop!.id, phone_e164: '+919123456789', name: 'Said no', opt_in_source: 'in_person', opted_out_at: new Date().toISOString(), opted_out_by: 'owner' },
  ])
  expect(contactsError).toBeNull()

  await login(page, users.a, '/dashboard/ready/list')
  const preview = page.getByTestId('item-list-preview')
  // Every item is ticked at first; products first, then services, numbered across both; no price is invented.
  await expect(preview).toHaveText(
    new RegExp(
      [
        `^\\*${SHOP}\\*`,
        "Today's prices \\(.+2026\\)",
        '',
        '\\*Items\\*',
        '1\\. Sugar — ₹44/kg',
        '2\\. Tea powder',
        '',
        '\\*Services\\*',
        '3\\. Home delivery — ₹20',
        '',
        ORDER.replace(/[().]/g, '\\$&'),
        'Call: 9876543210$',
      ].join('\\n'),
    ),
  )
  await expect(page.getByText('3 in the list')).toBeVisible()
  await expect(page.getByRole('main').getByText('No price', { exact: true })).toBeVisible()

  // Untick tea: the numbers close up. Another heading. Without the order line.
  await page.getByRole('checkbox', { name: 'Tea powder' }).uncheck()
  await page.getByRole('button', { name: 'Price list' }).click()
  await page.getByRole('checkbox', { name: 'Add the line on how to order' }).uncheck()
  const expected = `*${SHOP}*\nPrice list\n\n*Items*\n1. Sugar — ₹44/kg\n\n*Services*\n2. Home delivery — ₹20\n\nCall: 9876543210`
  await expect(preview).toHaveText(expected)
  await expect(page.getByText('2 in the list')).toBeVisible()

  // Copy: exactly what is on screen.
  await page.getByRole('button', { name: 'Copy text' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected)

  // Customers: only the one who still wants messages, with the stop line added.
  const send = page.getByRole('link', { name: 'Send to Asha on WhatsApp' })
  await expect(send).toBeVisible()
  await expect(page.getByText('Said no')).toHaveCount(0)
  const href = (await send.getAttribute('href'))!
  expect(href.startsWith('https://wa.me/919822012345?text=')).toBe(true)
  expect(decodeURIComponent(href.split('?text=')[1])).toBe(`${expected}\n\n${STOP}`)

  // Tick all again, then untick everything: nothing to share or send.
  await page.getByRole('button', { name: 'Tick all' }).click()
  await expect(page.getByText('3 in the list')).toBeVisible()
  await page.getByRole('button', { name: 'Untick all' }).click()
  await expect(page.getByText('0 in the list')).toBeVisible()
  await expect(page.getByText('Tick at least one item for the list.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy text' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Send to Asha on WhatsApp/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Tick all' }).click()
  await expect(page.getByText('3 in the list')).toBeVisible()

  // Prices are changed on the rate card; the list of items in the products step (and back here).
  await expect(page.getByRole('link', { name: 'Change prices' })).toHaveAttribute('href', '/dashboard/ready/rate-card')
  await expect(page.getByRole('link', { name: 'Add or change items' })).toHaveAttribute('href', '/profile/offerings?back=list')
  // Fits a phone screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  expect(errors).toEqual([])
})

test('another owner sees only their own (empty) list', async ({ page }) => {
  await login(page, users.b, '/dashboard/ready/list')
  await expect(page.getByText('Your list of products is empty')).toBeVisible()
  await expect(page.getByText('Sugar')).toHaveCount(0)
  await expect(page.getByText('Asha')).toHaveCount(0)
})

test('signed out: the page asks for sign-in', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${baseURL}/dashboard/ready/list`)
  await expect(page).toHaveURL(/\/login/)
  await context.close()
})
