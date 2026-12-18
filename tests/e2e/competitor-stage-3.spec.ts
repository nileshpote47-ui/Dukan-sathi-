import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 3 (owner's choices 2026-12-12), in Lite and Pro:
 *   - "माझे ग्राहक": customers picked from the phone's contacts (one consent tick) or added one by one; "नको" hides them.
 *   - "ग्राहकांना ऑफर पाठवा": one message, sent one customer at a time through wa.me links (nothing sent by the app).
 *   - The website's "WhatsApp वर ऑर्डर करा" on every product or service.
 *   - "UPI पेमेंट QR" for the counter from the saved UPI ID (needs the stage 3 migration).
 *   - "मित्र दुकानदाराला सांगा": the shop's code and link; another shop says who told it (needs the migration).
 * The browser's Contact Picker exists only on phones, so the test gives the page a stand-in that returns fixed
 * contacts. wa.me is answered locally (nothing leaves the machine).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const SLUG = `e2e-ganesh-s3-${Date.now().toString(36)}`
const saved = { timeout: 20_000 }
const STOP = "If you don't want these messages, reply STOP."

const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) })

/** The phone's contact list, as Chrome on Android would return the owner's picks. */
async function phoneContacts(page: Page, contacts: { name?: string[]; tel?: string[] }[]) {
  await page.addInitScript((list) => {
    Object.defineProperty(navigator, 'contacts', { configurable: true, value: { select: async () => list } })
  }, contacts)
}

/** Stage 3 tables exist only after the migration (applied on the owner's yes). */
async function migrationApplied() {
  const { client } = await apiClientFor(users.a)
  const { error } = await client.rpc('referral_summary')
  return !error
}

let migrated = false

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const a = await resetBusiness(users.a, SHOP, 'grocery')
  await a.client.from('business_offerings').insert([
    { business_id: a.businessId, owner_id: a.userId, name: 'Sugar', kind: 'PRODUCT', price_text: '₹44/kg', sort_order: 0 },
    { business_id: a.businessId, owner_id: a.userId, name: 'Tea powder', kind: 'PRODUCT', price_text: null, sort_order: 1 },
  ])
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  migrated = await migrationApplied()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('customers: Home card, picked from the phone with one consent tick, repeats skipped, "said no" kept apart', async ({ page }) => {
  const errors = trackPageErrors(page)
  await phoneContacts(page, [
    { name: ['Ramesh Patil'], tel: ['98220 12345'] },
    { name: ['Sunita'], tel: ['+91 98765-00000'] },
    { name: ['Landline only'], tel: ['020 1234'] },
    { name: ['Ramesh again'], tel: ['9822012345'] },
  ])
  await login(page, users.a, '/dashboard')

  // Home: nobody yet, so the card asks to add customers.
  const card = page.locator('section[aria-labelledby="customers-title"]')
  await expect(card.getByRole('heading', { name: 'Offers for your customers' })).toBeVisible()
  await expect(card.getByText("Save your regular customers' numbers and send them offers on WhatsApp. Free.")).toBeVisible()
  await card.getByRole('link', { name: 'Add customers' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers$/)
  await expect(page.getByRole('heading', { name: 'My customers', level: 1 })).toBeVisible()
  await expect(page.locator('nav a[aria-current="page"]:visible').filter({ hasText: 'My Dukaan' })).toBeVisible()

  // Pick from the phone: the landline is left out, the second Ramesh is the same number.
  await page.getByRole('button', { name: 'Open phone contacts' }).click()
  await expect(page.getByText('Picked: 2')).toBeVisible()
  await expect(page.getByText('1 had no proper mobile number and were left out.')).toBeVisible()
  await page.getByRole('button', { name: 'Save 2 customers' }).click()
  await expect(page.getByText('Confirm the customer agreed to receive messages.')).toBeVisible()
  await page.getByRole('checkbox', { name: `All these customers agreed to get offers and news from ${SHOP} on WhatsApp.` }).check()
  await page.getByRole('button', { name: 'Save 2 customers' }).click()
  await expect(page.getByText('2 customers saved.')).toBeVisible(saved)
  await expect(page.getByRole('listitem', { name: 'Ramesh Patil' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Sunita' })).toBeVisible()

  // Picking the same people again adds nobody twice.
  await page.getByRole('button', { name: 'Open phone contacts' }).click()
  await page.getByRole('checkbox', { name: /All these customers agreed/ }).check()
  await page.getByRole('button', { name: 'Save 2 customers' }).click()
  await expect(page.getByText('0 customers saved. 2 were already in your list.')).toBeVisible(saved)

  // One by one, then that customer says "no".
  await page.getByText('Add one customer').click()
  await page.getByLabel('Name').fill('Said no later')
  await page.getByLabel('WhatsApp number').fill('91234 56789')
  await page.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  await page.getByRole('button', { name: 'Add customer' }).click()
  await expect(page.getByRole('listitem', { name: 'Said no later' })).toBeVisible(saved)
  await page.getByRole('listitem', { name: 'Said no later' }).getByRole('button', { name: 'Stop messages' }).click()
  await expect(page.getByRole('listitem', { name: 'Said no later' }).getByText('Said no')).toBeVisible(saved)
  await expect(page.getByRole('heading', { name: 'Customer list · offers can go to 2' })).toBeVisible()

  const { client } = await apiClientFor(users.a)
  const { data: rows } = await client.from('whatsapp_contacts').select('name, phone_e164, opt_in_source, opted_out_at').order('name')
  expect(rows!.map((r) => [r.name, r.phone_e164, r.opt_in_source, Boolean(r.opted_out_at)])).toEqual([
    ['Ramesh Patil', '+919822012345', 'in_person', false],
    ['Said no later', '+919123456789', 'in_person', true],
    ['Sunita', '+919876500000', 'in_person', false],
  ])

  // My Dukaan lists the page.
  await page.goto('/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'My customers' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers$/)
  expect(errors).toEqual([])
})

test('a phone without the contact list adds customers one by one', async ({ page }) => {
  await login(page, users.a, '/dashboard/customers')
  await expect(page.getByText("This phone or browser can't open your contacts.", { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open phone contacts' })).toHaveCount(0)
})

test('send an offer: ready lines, the stop line always added, one wa.me link per customer, ticks kept on the phone', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  await login(page, users.a, '/dashboard')
  const card = page.locator('section[aria-labelledby="customers-title"]')
  await expect(card.getByText('2 customers said yes to getting your offers on WhatsApp.')).toBeVisible()
  await card.getByRole('link', { name: 'Send an offer' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/send$/)
  await expect(page.getByRole('heading', { name: 'Send an offer', level: 1 })).toBeVisible()

  // Only customers who still want messages; nothing can be sent before writing.
  await expect(page.getByText('Ramesh Patil')).toBeVisible()
  await expect(page.getByText('Said no later')).toHaveCount(0)
  await expect(page.getByText('Write the message first.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send' }).first()).toBeDisabled()

  await page.getByRole('textbox', { name: 'Message' }).fill('Diwali offer: 10% off')
  await page.getByRole('button', { name: "Today's prices" }).click()
  const message = `Diwali offer: 10% off\n\nToday's prices:\n• Sugar: ₹44/kg`
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(message)
  const text = `${message}\n\n${STOP}`
  await expect(page.getByText('Your customer will see:')).toBeVisible()
  const ramesh = page.getByRole('link', { name: 'Send to Ramesh Patil on WhatsApp' })
  await expect(ramesh).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(text)}`)
  await expect(page.getByText('0 of 2 done')).toBeVisible()

  const [popup] = await Promise.all([page.waitForEvent('popup'), ramesh.click()])
  await popup.close()
  await expect(page.getByRole('link', { name: 'Open WhatsApp for Ramesh Patil again' })).toContainText('Done')
  await expect(page.getByText('1 of 2 done')).toBeVisible()

  // The draft and the ticks stay on this phone; a changed message starts the ticks again.
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(message)
  await expect(page.getByText('1 of 2 done')).toBeVisible()
  await page.getByRole('textbox', { name: 'Message' }).fill(`${message}!`)
  await expect(page.getByText('0 of 2 done')).toBeVisible()
  await page.getByRole('textbox', { name: 'Message' }).fill(message)
  await expect(page.getByText('1 of 2 done')).toBeVisible()
  await page.getByRole('button', { name: 'Start again from the top' }).click()
  await expect(page.getByText('0 of 2 done')).toBeVisible()
  expect(errors).toEqual([])
})

test("another owner cannot see this shop's customers", async () => {
  const { client } = await apiClientFor(users.b)
  expect((await client.from('whatsapp_contacts').select('id')).data).toEqual([])
})

test('website: every product has "Order on WhatsApp" with the item in the message', async ({ page }) => {
  await login(page, users.a, '/dashboard/setup')
  await page.getByRole('button', { name: 'Choose this way' }).click()
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  await page.goto('/dashboard/setup/website')
  await page.getByLabel('Website address').fill(SLUG)
  await expect(page.getByText('This name is free ✓')).toBeVisible(saved)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('link', { name: 'View website' }).click()
  await expect(page.getByText('This is how your website will look')).toBeVisible()
  for (const item of ['Sugar', 'Tea powder']) {
    const order = page.getByRole('link', { name: `Order ${item} on WhatsApp` })
    await expect(order).toContainText('Order on WhatsApp')
    await expect(order).toHaveAttribute('href', `https://wa.me/919876543210?text=${encodeURIComponent(`Hello ${SHOP}, I want to order: ${item}`)}`)
    await expect(order).toHaveAttribute('target', '_blank')
  }
})

test('UPI payment QR: saved in the profile, checked with ₹1, shared, printed, removed', async ({ page }) => {
  test.skip(!migrated, 'Needs the stage 3 migration (applied on the owner’s yes)')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready')
  // Feature cleanup stage 3: the UPI QR is a tab of the QR stand tile.
  await page.getByRole('main').getByRole('link', { name: /QR stand/ }).click()
  await page.getByRole('navigation', { name: 'Ready pictures for your shop' }).getByRole('link', { name: 'UPI QR' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/upi$/)
  await expect(page.getByRole('heading', { name: 'UPI payment QR', level: 1 })).toBeVisible()
  await expect(page.getByText('DukaanSathi never touches the money.', { exact: false })).toBeVisible()

  await page.getByLabel('UPI ID').fill('not an id')
  await page.getByRole('button', { name: 'Save UPI ID' }).click()
  await expect(page.getByText("This doesn't look like a UPI ID.", { exact: false })).toBeVisible()
  await page.getByLabel('UPI ID').fill(' Shree.Ganesh@YBL ')
  await page.getByRole('button', { name: 'Save UPI ID' }).click()
  await expect(page.getByText('UPI ID saved.')).toBeVisible(saved)

  await expect(page.getByRole('heading', { name: 'Check it first with ₹1' })).toBeVisible()
  await expect(page.getByText('UPI ID: shree.ganesh@ybl', { exact: false })).toBeVisible()
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-upi-qr\.png$/)
  expect(pngSize(readFileSync((await download.path())!))).toEqual({ width: 1080, height: 1350 })

  await page.getByRole('link', { name: 'Print on A4' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/upi\/print$/)
  await expect(page.getByRole('img', { name: 'UPI payment QR for shree.ganesh@ybl' })).toBeAttached(saved)
  await page.goBack()

  const { client } = await apiClientFor(users.a)
  expect((await client.from('businesses').select('upi_id').single()).data!.upi_id).toBe('shree.ganesh@ybl')
  const b = await apiClientFor(users.b)
  const { data: changed } = await b.client.from('businesses').update({ upi_id: 'thief@ybl' }).neq('owner_id', b.userId).select('id')
  expect(changed ?? []).toEqual([])

  await page.getByText('Change UPI ID').click()
  await page.getByRole('button', { name: 'Remove UPI ID' }).click()
  await expect(page.getByText('UPI ID removed.')).toBeVisible(saved)
  await expect(page.getByRole('heading', { name: 'Save your UPI ID' })).toBeVisible()
  expect((await client.from('businesses').select('upi_id').single()).data!.upi_id).toBeNull()
  expect(errors).toEqual([])
})

test('referral: the code and link, rules from the database, a told shop saves who told it', async ({ page, browser }) => {
  test.skip(!migrated, 'Needs the stage 3 migration (applied on the owner’s yes)')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'Tell a shop' }).click()
  await expect(page).toHaveURL(/\/dashboard\/refer$/)
  await expect(page.getByRole('heading', { name: 'Tell a shop', level: 1 })).toBeVisible()
  await expect(page.getByText('When a shop you told pays the ₹1,049 setup, you get 20 free AI posts.')).toBeVisible()
  await expect(page.getByText('Up to 5 times a year.')).toBeVisible()
  await expect(page.getByText('If they pay in the last 10 days of the month, the posts are for next month.', { exact: false })).toBeVisible()

  const a = await apiClientFor(users.a)
  const { data: codeRow } = await a.client.from('referral_codes').select('code').single()
  const code = codeRow!.code
  expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
  await expect(page.getByText(code, { exact: true })).toBeVisible()
  const share = page.getByRole('link', { name: 'Send on WhatsApp' })
  expect(decodeURIComponent((await share.getAttribute('href'))!.replace('https://wa.me/?text=', ''))).toMatch(new RegExp(`/r/${code}$`))

  // A shop cannot use its own code; a wrong code is explained.
  await page.getByLabel('Their code').fill(code)
  await page.getByRole('button', { name: 'Save code' }).click()
  await expect(page.getByText('This is your own code. Type the code of the shop that told you.')).toBeVisible(saved)
  await page.getByLabel('Their code').fill('abc')
  await page.getByRole('button', { name: 'Save code' }).click()
  await expect(page.getByText('This code is not right. It has 6 letters and numbers, e.g. K7P2QX.')).toBeVisible()

  // A visitor who opens the link keeps the code on the phone and goes to sign-up.
  const visitor = await browser.newContext()
  const guest = await visitor.newPage()
  await guest.goto(`/r/${code.toLowerCase()}`)
  await expect(guest).toHaveURL(/\/signup$/)
  const cookie = (await visitor.cookies()).find((c) => c.name === 'ds_ref')
  expect(cookie).toMatchObject({ value: code, httpOnly: true, sameSite: 'Lax' })
  // A broken link goes to the home page and keeps nothing.
  const other = await browser.newContext()
  const otherPage = await other.newPage()
  await otherPage.goto('/r/nope')
  await expect(otherPage).toHaveURL(/\/$/)
  expect((await other.cookies()).find((c) => c.name === 'ds_ref')).toBeUndefined()
  await other.close()

  // The same link opened by a signed-in shop saves who told it, once.
  await login(guest, users.b, `/r/${code}`)
  await guest.goto(`/r/${code}`)
  await expect(guest).toHaveURL(/\/dashboard\/refer$/)
  await expect(guest.getByText('The shop that told you about DukaanSathi is saved. Thank you!')).toBeVisible()
  await expect(guest.getByLabel('Their code')).toHaveCount(0)
  expect((await visitor.cookies()).find((c) => c.name === 'ds_ref')).toBeUndefined()
  await visitor.close()

  // The shop that told sees it joined (not paid yet); nobody else can see or write referrals.
  const { data: summary } = await a.client.rpc('referral_summary')
  expect(summary![0]).toMatchObject({ joined: 1, paid: 0, rewarded_this_year: 0, bonus_credits: 20, max_per_year: 5 })
  await page.reload()
  await expect(page.locator('section[aria-labelledby="refer-counts"]').getByText('1', { exact: true }).first()).toBeVisible()
  const b = await apiClientFor(users.b)
  const { data: bCodes } = await b.client.from('referral_codes').select('code')
  expect(bCodes!.map((r) => r.code)).not.toContain(code)
  const { error: writeError } = await b.client.from('referrals').update({ status: 'REWARDED' }).eq('code', code).select('id')
  expect(writeError).not.toBeNull()
  expect(errors).toEqual([])
})
