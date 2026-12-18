import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, isHiddenPage, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 4 (owner's choices 2026-12-12):
 *   - "ऑफरसाठी जोडा" QR: a counter QR that opens WhatsApp with "please send me your offers" to the shop's own number,
 *     shared as a picture or printed on A4. No number, no QR.
 *   - Customer birthdays (needs the stage 4 migration): day and month only, saved when adding or changing a customer;
 *     a Home card on the day; the birthdays page with one wa.me wish per customer (no stop line), one picture for
 *     everyone and the next 7 days. Customers who said no get nothing.
 * wa.me is answered locally (nothing leaves the machine). Birthdays are hidden since feature cleanup stage 1: their tests
 * run again when the owner shows them.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }
const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) })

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

/** Today and tomorrow in India time, as the app counts birthdays. */
function istDays() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const [y, m, d] = today.split('-').map(Number)
  const next = new Date(Date.UTC(y, m - 1, d + 1))
  return { today: { month: m, day: d }, tomorrow: { month: next.getUTCMonth() + 1, day: next.getUTCDate() } }
}
const label = ({ month, day }: { month: number; day: number }) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, day)))

/** The birthday columns exist only after the stage 4 migration (applied on the owner's yes). */
async function migrationApplied() {
  const { client } = await apiClientFor(users.a)
  const { error } = await client.from('whatsapp_contacts').select('birthday_month').limit(1)
  return !error
}

async function pickBirthday(scope: ReturnType<Page['locator']>, b: { month: number; day: number } | null) {
  await scope.getByLabel('Day', { exact: true }).selectOption(b ? String(b.day) : '')
  await scope.getByLabel('Month', { exact: true }).selectOption(b ? String(b.month) : '')
}

let migrated = false

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  migrated = await migrationApplied()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('join QR: a ready tool that opens the shop\'s join page, shared as a picture and printed on A4', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/ready')
  // Feature cleanup stage 3: the join QR is a tab of the QR stand tile.
  await page.getByRole('main').getByRole('link', { name: /QR stand/ }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/stand$/)
  await page.getByRole('navigation', { name: 'Ready pictures for your shop' }).getByRole('link', { name: 'Join for offers' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/join$/)
  await expect(page.getByRole('heading', { name: 'QR to join for offers', level: 1 })).toBeVisible()

  // Since stage 33 the QR opens the shop's join page, where customers add themselves (tests/e2e/competitor-stage-33.spec.ts).
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
  await expect(page.getByText('They type their mobile number (and their name, if they like) and tap "Yes, send me offers".')).toBeVisible()
  await expect(page.getByTestId('join-open-page')).toHaveAttribute('href', /\/j\/[A-HJ-NP-Z2-9]{8}$/)

  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-join-qr\.png$/)
  expect(pngSize(readFileSync((await download.path())!))).toEqual({ width: 1080, height: 1350 })

  await page.getByRole('link', { name: 'Print on A4' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/join\/print$/)
  await expect(page.getByRole('img', { name: `QR to join ${SHOP}'s WhatsApp offers` })).toBeAttached(saved)
  await page.goBack()

  await page.getByRole('link', { name: 'Open My customers' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers$/)
  // "माझे ग्राहक" leads back to the QR.
  const grow = page.locator('section[aria-labelledby="grow-title"]')
  await expect(grow.getByRole('heading', { name: 'Get more customers' })).toBeVisible()
  await grow.getByRole('link', { name: 'Open the QR' }).click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/join$/)
  expect(errors).toEqual([])
})

test('join QR: a shop without a number is asked to add one first', async ({ page }) => {
  const b = await apiClientFor(users.b)
  const { error } = await b.client.from('businesses').update({ phone: null, whatsapp_number: null }).eq('owner_id', b.userId)
  expect(error).toBeNull()
  await login(page, users.b, '/dashboard/ready/join')
  await expect(page.getByRole('heading', { name: 'Add your WhatsApp number first' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Add number' })).toHaveAttribute('href', '/profile/contact?back=join')
  await page.goto('/dashboard/ready/join/print')
  await expect(page).toHaveURL(/\/dashboard\/ready\/join$/)
})

test('birthdays: day and month only, checked, saved when adding and changing a customer', async ({ page }) => {
  test.skip(!migrated, 'Needs the stage 4 migration (applied on the owner’s yes)')
  test.skip(isHiddenPage('/dashboard/customers/birthdays'), HIDDEN_FEATURE)
  const errors = trackPageErrors(page)
  const { today, tomorrow } = istDays()
  await login(page, users.a, '/dashboard/customers')

  const add = page.locator('details').filter({ hasText: 'Add one customer' })
  await add.getByText('Add one customer').click()
  await expect(add.getByText('Only the day and month. The year is not asked.')).toBeVisible()
  await add.getByLabel('Name').fill('Asha')
  await add.getByLabel('WhatsApp number').fill('98220 12345')
  await add.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  // One part only, then a date that doesn't exist.
  await add.getByLabel('Day', { exact: true }).selectOption('15')
  await add.getByRole('button', { name: 'Add customer' }).click()
  await expect(add.getByText('Choose both the day and the month.')).toBeVisible()
  await pickBirthday(add, { month: 4, day: 31 })
  await add.getByRole('button', { name: 'Add customer' }).click()
  await expect(add.getByText("This date doesn't exist. Check the day and month.")).toBeVisible()
  await pickBirthday(add, today)
  await add.getByRole('button', { name: 'Add customer' }).click()
  const asha = page.getByRole('listitem', { name: 'Asha' })
  await expect(asha.getByText(`Birthday: ${label(today)}`)).toBeVisible(saved)
  await expect(page.getByRole('link', { name: 'Birthday today: Asha. Send wishes' })).toBeVisible()

  // A customer without a birthday, then given one (tomorrow) by changing them. The form stays open for the next
  // customer and comes back empty, birthday included.
  await expect(add.getByLabel('Name')).toHaveValue('')
  await expect(add.getByLabel('Day', { exact: true })).toHaveValue('')
  await expect(add.getByLabel('Month', { exact: true })).toHaveValue('')
  await add.getByLabel('Name').fill('Ravi')
  await add.getByLabel('WhatsApp number').fill('98765 00000')
  await add.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  await add.getByRole('button', { name: 'Add customer' }).click()
  const ravi = page.getByRole('listitem', { name: 'Ravi' })
  await expect(ravi).toBeVisible(saved)
  await expect(ravi.getByText(/^Birthday:/)).toHaveCount(0)
  await ravi.getByText('Change name, group, birthday or last visit').click()
  await ravi.getByLabel('Name').fill('Ravi Jadhav')
  await pickBirthday(ravi, tomorrow)
  await ravi.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved.')).toBeVisible(saved)
  const raviJadhav = page.getByRole('listitem', { name: 'Ravi Jadhav' })
  await expect(raviJadhav.getByText(`Birthday: ${label(tomorrow)}`)).toBeVisible(saved)

  // A customer who said no keeps their birthday but gets no wishes.
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error: insertError } = await a.client.from('whatsapp_contacts').insert({
    business_id: shop!.id,
    phone_e164: '+919123456789',
    name: 'Said no',
    opt_in_source: 'in_person',
    opted_out_at: new Date().toISOString(),
    opted_out_by: 'owner',
    birthday_month: today.month,
    birthday_day: today.day,
  })
  expect(insertError).toBeNull()

  const { data: rows } = await a.client.from('whatsapp_contacts').select('name, birthday_month, birthday_day').order('name')
  expect(rows).toEqual([
    { name: 'Asha', birthday_month: today.month, birthday_day: today.day },
    { name: 'Ravi Jadhav', birthday_month: tomorrow.month, birthday_day: tomorrow.day },
    { name: 'Said no', birthday_month: today.month, birthday_day: today.day },
  ])
  // The database refuses impossible dates too.
  const { error: badDate } = await a.client.from('whatsapp_contacts').update({ birthday_month: 2, birthday_day: 30 }).eq('name', 'Asha')
  expect(badDate?.code).toBe('23514')
  expect(errors).toEqual([])
})

test('birthdays: Home card on the day, one wish per customer, one picture, the next days', async ({ page }) => {
  test.skip(!migrated, 'Needs the stage 4 migration (applied on the owner’s yes)')
  test.skip(isHiddenPage('/dashboard/customers/birthdays'), HIDDEN_FEATURE)
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  await login(page, users.a, '/dashboard')

  const card = page.locator('section[aria-labelledby="bday-home-title"]')
  await expect(card.getByRole('heading', { name: 'Birthday today' })).toBeVisible()
  await expect(card.getByText('Asha', { exact: true })).toBeVisible()
  await expect(card.getByText('Said no')).toHaveCount(0)
  await card.getByRole('link', { name: 'Send wishes' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/birthdays$/)
  await expect(page.getByRole('heading', { name: 'Customer birthdays', level: 1 })).toBeVisible()

  const todaySection = page.locator('section[aria-labelledby="bday-today"]')
  await expect(todaySection.getByText('Said no')).toHaveCount(0)
  const wish = `Happy birthday, Asha! Wishing you a happy, healthy year ahead. — ${SHOP}`
  await expect(todaySection.getByText(wish)).toBeVisible()
  expect(wish).not.toContain('STOP')
  const send = todaySection.getByRole('link', { name: 'Send birthday wishes to Asha on WhatsApp' })
  await expect(send).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(wish)}`)
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  await popup.close()
  await expect(todaySection.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toContainText('Done')
  await page.reload()
  await expect(todaySection.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toBeVisible()

  // One picture for everyone, without any customer's name.
  const picture = page.locator('section[aria-labelledby="bday-picture"]')
  await expect(picture.getByRole('img', { name: `Birthday wishes picture from ${SHOP}` })).toBeAttached(saved)
  const share = picture.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled(saved)
  const [download] = await Promise.all([page.waitForEvent('download'), share.click()])
  expect(download.suggestedFilename()).toMatch(/-birthday\.jpg$/)
  expect(jpegSize(readFileSync((await download.path())!))).toEqual({ width: 1080, height: 1350 })

  const upcoming = page.locator('section[aria-labelledby="bday-upcoming"]')
  await expect(upcoming.getByRole('heading', { name: 'Next 7 days' })).toBeVisible()
  await expect(upcoming.getByText('Ravi Jadhav')).toBeVisible()
  await expect(upcoming.getByText('Tomorrow')).toBeVisible()
  await expect(upcoming.getByText('Asha')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('birthdays: removed by clearing both pickers; another owner sees and changes nothing', async ({ page }) => {
  test.skip(!migrated, 'Needs the stage 4 migration (applied on the owner’s yes)')
  test.skip(isHiddenPage('/dashboard/customers/birthdays'), HIDDEN_FEATURE)
  const b = await apiClientFor(users.b)
  expect((await b.client.from('whatsapp_contacts').select('id')).data).toEqual([])
  const { data: changed } = await b.client.from('whatsapp_contacts').update({ birthday_month: 1, birthday_day: 1 }).neq('owner_id', b.userId).select('id')
  expect(changed ?? []).toEqual([])

  await login(page, users.a, '/dashboard/customers')
  const asha = page.getByRole('listitem', { name: 'Asha' })
  await asha.getByText('Change name, group, birthday or last visit').click()
  await pickBirthday(asha, null)
  await asha.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved.')).toBeVisible(saved)
  await expect(asha.getByText(/^Birthday:/)).toHaveCount(0, saved)
  await expect(page.getByRole('link', { name: /^Birthday today:/ })).toHaveCount(0)
  const a = await apiClientFor(users.a)
  expect((await a.client.from('whatsapp_contacts').select('birthday_month, birthday_day').eq('name', 'Asha').single()).data).toEqual({
    birthday_month: null,
    birthday_day: null,
  })

  // With nobody's birthday today, Home shows no card.
  await page.goto('/dashboard')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.locator('section[aria-labelledby="bday-home-title"]')).toHaveCount(0)
})
