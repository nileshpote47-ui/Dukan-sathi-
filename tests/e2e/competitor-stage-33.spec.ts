import { expect, test, type Browser } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 33 (owner's request 2026-12-16): a customer who scans the shop's "join for offers" QR is
 * added to "माझे ग्राहक" by themselves. WhatsApp gives the app no incoming messages, so the QR opens the shop's join
 * page (/j/<code>, signed out): the customer types their own number and taps "Yes, send me offers", and the server
 * adds them as a QR join. Runs locally (joining needs the server secret) and against production; every run uses fresh
 * random test numbers in the test shop only, removed afterwards. wa.me is never opened.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }
const randomMobile = () => `9${Math.floor(100_000_000 + Math.random() * 899_999_999)}`
const NEW = randomMobile()
const SAID_NO = randomMobile()
let joinPath = ''
/** customer_join needs the server secret: production has it; a local server only when the runner has it too. */
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.E2E_BASE_URL ?? 'http://localhost:3000')
const canJoin = !local || Boolean(process.env.PUBLISHING_SERVER_SECRET)
const NO_SECRET = 'A local server needs PUBLISHING_SERVER_SECRET (see tests/e2e/README.md); production has it'

async function customerPage(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } })
  return { context, page: await context.newPage() }
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const { client, businessId } = await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  const { error } = await client.from('whatsapp_contacts').insert({
    business_id: businessId,
    phone_e164: `+91${SAID_NO}`,
    name: 'Said no',
    opt_in_source: 'in_person',
    opted_out_at: new Date().toISOString(),
    opted_out_by: 'customer',
  })
  expect(error).toBeNull()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the owner sees how the QR works and the page their customers see', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready/join')
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
  await expect(page.getByText('The customer scans the QR. Your shop\'s page opens on their phone.')).toBeVisible()
  await expect(page.getByText('They appear in "My customers" at once, marked "Joined by scanning your QR". Send them offers from there.')).toBeVisible()
  await expect(page.getByTestId('join-count')).toHaveText('Joined through this QR so far: 0')
  const open = page.getByTestId('join-open-page')
  await expect(open).toHaveText('See the page your customers see')
  const href = (await open.getAttribute('href'))!
  expect(href).toMatch(/\/j\/[A-HJ-NP-Z2-9]{8}$/)
  joinPath = new URL(href).pathname
  // The same code comes back on the next visit, and the QR stand uses it too.
  await page.reload()
  await expect(page.getByTestId('join-open-page')).toHaveAttribute('href', href)
  expect(errors).toEqual([])
})

test('a customer scans the QR, gives their number and is added to the list by themselves', async ({ browser }) => {
  test.skip(!canJoin, NO_SECRET)
  const { context, page } = await customerPage(browser)
  const errors = trackPageErrors(page)
  await page.goto(joinPath)
  await expect(page.getByTestId('join-shop')).toHaveText(SHOP)
  await expect(page.getByText('Shirur', { exact: true })).toBeVisible()
  await expect(page.getByText('Get offers and news from this shop on WhatsApp')).toBeVisible()
  await expect(page.getByText(`When you tap the button, your number goes only to ${SHOP}'s customer list.`, { exact: false })).toBeVisible()
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex')

  // A wrong number is caught before anything is saved.
  await page.getByLabel('Your WhatsApp number').fill('12345')
  await page.getByRole('button', { name: 'Yes, send me offers' }).click()
  await expect(page.getByTestId('join-problem')).toHaveText('Type a 10-digit Indian mobile number.', saved)

  await page.getByLabel('Your WhatsApp number').fill(`0${NEW.slice(0, 5)} ${NEW.slice(5)}`)
  await page.getByLabel('Your name (if you like)').fill('  Ramesh   Patil ')
  await page.getByRole('button', { name: 'Yes, send me offers' }).click()
  const done = page.getByTestId('join-done')
  await expect(done).toContainText('Thank you! You are on the list', saved)
  await expect(done).toContainText(`${SHOP} can now send you offers on WhatsApp.`)
  await expect(page.getByTestId('join-hello')).toHaveAttribute(
    'href',
    `https://wa.me/919876543210?text=${encodeURIComponent(`Hello ${SHOP}, please send me your offers on WhatsApp.`)}`,
  )
  expect(errors).toEqual([])

  // Joining again, and a customer who said "no", get the same answer; nothing about them changes.
  for (const number of [NEW, SAID_NO]) {
    await page.goto(joinPath)
    await page.getByLabel('Your WhatsApp number').fill(number)
    await page.getByLabel('Your name (if you like)').fill('Someone else')
    await page.getByRole('button', { name: 'Yes, send me offers' }).click()
    await expect(page.getByTestId('join-done')).toBeVisible(saved)
  }

  // A script filling the hidden field is told "joined", but nothing is saved.
  await page.goto(joinPath)
  const bot = randomMobile()
  await page.getByLabel('Your WhatsApp number').fill(bot)
  await page.locator('input[name="website"]').evaluate((input) => ((input as HTMLInputElement).value = 'https://spam.example'))
  await page.getByRole('button', { name: 'Yes, send me offers' }).click()
  await expect(page.getByTestId('join-done')).toBeVisible(saved)
  await context.close()

  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('whatsapp_contacts').select('phone_e164, name, opt_in_source, opted_out_at').order('phone_e164')
  const rows = Object.fromEntries((data ?? []).map((row) => [row.phone_e164, row]))
  expect(Object.keys(rows).sort()).toEqual([`+91${NEW}`, `+91${SAID_NO}`].sort())
  expect(rows[`+91${NEW}`]).toMatchObject({ name: 'Ramesh Patil', opt_in_source: 'qr_join', opted_out_at: null })
  expect(rows[`+91${SAID_NO}`]).toMatchObject({ name: 'Said no', opt_in_source: 'in_person' })
  expect(rows[`+91${SAID_NO}`].opted_out_at).not.toBeNull()
})

test('the owner finds the customer in "My customers" and can stop an old QR', async ({ page, browser }) => {
  test.skip(!canJoin, NO_SECRET)
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  await expect(page.getByText('Ramesh Patil')).toBeVisible()
  await expect(page.getByText('Joined by scanning your QR', { exact: false })).toBeVisible()

  await page.goto('/dashboard/ready/join')
  await expect(page.getByTestId('join-count')).toHaveText('Joined through this QR so far: 1')
  await page.getByTestId('join-new').click()
  await page.getByTestId('join-new-confirm').click()
  await expect(page.getByText('New QR ready. Print it and put it up.')).toBeVisible(saved)
  await expect(page.getByTestId('join-open-page')).not.toHaveAttribute('href', new RegExp(`${joinPath}$`), saved)
  const fresh = new URL((await page.getByTestId('join-open-page').getAttribute('href'))!).pathname
  expect(fresh).toMatch(/^\/j\/[A-HJ-NP-Z2-9]{8}$/)
  expect(errors).toEqual([])

  const { context, page: customer } = await customerPage(browser)
  await customer.goto(joinPath)
  await expect(customer.getByTestId('join-gone')).toContainText('This QR no longer works')
  await expect(customer.getByText('Ask the shop for their new QR.')).toBeVisible()
  await customer.goto('/j/not-a-code')
  await expect(customer.getByTestId('join-gone')).toBeVisible()
  await customer.goto(fresh)
  await expect(customer.getByTestId('join-shop')).toHaveText(SHOP)
  await context.close()
})
