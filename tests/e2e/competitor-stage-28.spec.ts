import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, customerExtrasShown, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 28 (owner's choice "ग्राहकाची शेवटची भेट", 2026-12-16; report feature 16): on "माझे
 * ग्राहक" the owner taps "आज आले" when a customer comes (or sets the day in the edit form); each customer shows when
 * they last came, and customers who have not come for 30 days show together and can be sent an offer one at a time
 * from the owner's own WhatsApp. The day travels in the customer file too. Only a date is kept; nothing is sent by the
 * app. Hidden since feature cleanup stage 1.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(!customerExtrasShown, HIDDEN_FEATURE)

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }

/** The India-time day `daysAgo` days before today ("YYYY-MM-DD"). */
const istDay = (daysAgo: number) => new Date(Date.now() + 5.5 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10)
/** How the app writes a day in English ("1 Nov 2026"). */
const shown = (day: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

async function shopId() {
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('businesses').select('id').single()
  return { client: a.client, id: data!.id as string }
}

async function lastVisits() {
  const { client } = await shopId()
  const { data } = await client.from('whatsapp_contacts').select('name, last_visit_on').order('name')
  return Object.fromEntries((data ?? []).map((row) => [row.name, row.last_visit_on]))
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  const { client, id } = await shopId()
  const { error } = await client.from('whatsapp_contacts').insert([
    { business_id: id, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person', last_visit_on: istDay(45) },
    { business_id: id, phone_e164: '+919890011111', name: 'Ravi', opt_in_source: 'in_person' },
    { business_id: id, phone_e164: '+919850511111', name: 'Meena', opt_in_source: 'in_person', last_visit_on: istDay(1) },
    {
      business_id: id,
      phone_e164: '+919123456789',
      name: 'Said no',
      opt_in_source: 'in_person',
      opted_out_at: new Date().toISOString(),
      opted_out_by: 'owner',
      last_visit_on: istDay(60),
    },
  ])
  expect(error).toBeNull()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('each customer shows the last visit; those away 30 days show together with an offer button', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  await expect(page.getByText('When a customer comes to the shop, tap “Came today”. Then you can see who has not come for a long time.')).toBeVisible()

  const asha = page.getByRole('listitem', { name: 'Asha' })
  await expect(asha.getByTestId('customer-last-visit')).toHaveText(`Last came: 45 days ago (${shown(istDay(45))})Not come for a long time`)
  await expect(page.getByRole('listitem', { name: 'Meena' }).getByTestId('customer-last-visit')).toHaveText('Last came: yesterday')
  await expect(page.getByRole('listitem', { name: 'Ravi' }).getByTestId('customer-last-visit')).toHaveCount(0)

  // Only customers who still want messages are counted in the banner; the chip counts everyone away.
  const banner = page.getByTestId('customers-away-banner')
  await expect(banner).toHaveText('1 customers have not come for 30 days or more. Invite them back with an offer.')
  await banner.click()
  await expect(page).toHaveURL(/\/dashboard\/customers\?away=1/)
  const chips = page.getByRole('navigation', { name: 'Show a group' })
  await expect(chips.getByRole('link', { name: 'Not come in 30+ days (2)' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Customers whose last noted visit was 30 or more days ago. Customers whose visits you have not noted are not here.')).toBeVisible()
  const list = page.getByRole('list').filter({ has: page.getByRole('listitem', { name: 'Said no' }) })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByTestId('customers-away-banner')).toHaveCount(0)
  const send = page.getByRole('link', { name: 'Send them an offer (1)' })
  await expect(send).toHaveAttribute('href', '/dashboard/customers/send?away=1')

  // "Came today": Asha is no longer away.
  await page.getByRole('button', { name: 'Asha came today' }).click()
  await expect(page.getByText('Today’s visit noted.').or(page.getByText("Today's visit noted."))).toBeVisible(saved)
  await expect(list.getByRole('listitem')).toHaveCount(1, saved)
  await expect(chips.getByRole('link', { name: 'Not come in 30+ days (1)' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Send them an offer/ })).toHaveCount(0)
  await chips.getByRole('link', { name: /^Everyone \(4\)$/ }).click()
  await expect(asha.getByTestId('customer-last-visit')).toHaveText('Last came: today', saved)
  await expect(page.getByRole('button', { name: 'Asha came today' })).toHaveCount(0)
  await expect(page.getByTestId('customers-away-banner')).toHaveCount(0)
  expect((await lastVisits()).Asha).toBe(istDay(0))
  expect(errors).toEqual([])
})

test('the day can be set, refused after today, and removed in the edit form', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  const ravi = page.getByRole('listitem', { name: 'Ravi' })
  await ravi.getByText('Change name, group, birthday or last visit').click()
  const date = ravi.getByLabel('Last came to the shop')
  await expect(date).toHaveValue('')
  await expect(ravi.getByText('The day this customer last came to your shop. Leave it empty if you do not know.')).toBeVisible()

  // A day after today is refused (the phone's date picker stops it too; the server and database check again).
  await date.fill(istDay(-2))
  await ravi.getByRole('button', { name: 'Save' }).click()
  await expect(ravi.getByText('Choose a day from 2020 until today.')).toBeVisible()
  expect((await lastVisits()).Ravi).toBeNull()

  await date.fill(istDay(40))
  await ravi.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved.')).toBeVisible(saved)
  await expect(ravi.getByTestId('customer-last-visit')).toHaveText(`Last came: 40 days ago (${shown(istDay(40))})Not come for a long time`, saved)
  await expect(page.getByTestId('customers-away-banner')).toHaveText('1 customers have not come for 30 days or more. Invite them back with an offer.')
  expect((await lastVisits()).Ravi).toBe(istDay(40))

  // Removed: the customer is no longer counted as away (an unknown visit is never "away").
  await ravi.getByText('Change name, group, birthday or last visit').click()
  await expect(ravi.getByLabel('Last came to the shop')).toHaveValue(istDay(40))
  await ravi.getByRole('button', { name: 'Remove the date' }).click()
  await expect(ravi.getByLabel('Last came to the shop')).toHaveValue('')
  await ravi.getByRole('button', { name: 'Save' }).click()
  await expect(ravi.getByTestId('customer-last-visit')).toHaveCount(0, saved)
  await expect(page.getByTestId('customers-away-banner')).toHaveCount(0)
  expect((await lastVisits()).Ravi).toBeNull()
  expect(errors).toEqual([])
})

test('the offer page opens on the customers away; the other chips still work', async ({ page }) => {
  const { client } = await shopId()
  await client.from('whatsapp_contacts').update({ last_visit_on: istDay(31) }).eq('phone_e164', '+919850511111')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers/send?away=1')
  const away = page.getByRole('button', { name: 'Not come in 30+ days (1)' })
  await expect(away).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Meena', { exact: true })).toBeVisible()
  await expect(page.getByText('Asha', { exact: true })).toHaveCount(0)
  // Customers who said no are never on a send list.
  await expect(page.getByText('Said no', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: /^Everyone \(3\)$/ }).click()
  await expect(page.getByText('Asha', { exact: true })).toBeVisible()
  await expect(page.getByText('Ravi', { exact: true })).toBeVisible()
  await expect(away).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})

test('the customer file carries the last visit both ways', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers/file')
  const response = await page.request.get('/dashboard/customers/file/download')
  expect(response.status()).toBe(200)
  const lines = (await response.text()).split('\r\n')
  expect(lines[0]).toBe('﻿Name,Mobile number,Group,Birthday day,Birthday month,Last visit,Wants messages?,How they agreed,Added on')
  expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^Meena,98505 11111,,,,${istDay(31)},Yes,`)))
  expect(lines).toContainEqual(expect.stringMatching(/^Ravi,98900 11111,,,,,Yes,/))

  const file = ['Name,Mobile,Last visit', `Kiran,9850522222,05-11-2026`, `Sunil,9850533333,${istDay(-3)}`, 'Ganesh,9850544444,'].join('\r\n')
  await page.getByLabel(/^Choose (a CSV|another) file$/).setInputFiles({ name: 'list.csv', mimeType: 'text/csv', buffer: Buffer.from(file, 'utf8') })
  await expect(page.getByRole('list', { name: 'About the file' }).getByRole('listitem')).toHaveText([
    "1 customers' last visit could not be read (write it like 2026-12-16 or 16-12-2026, not after today); they will be added without one.",
  ])
  const found = page.getByRole('list', { name: 'Ready to add: 3 customers' })
  await expect(found.getByRole('listitem', { name: 'Kiran' }).getByText('Last came: 5 Nov 2026')).toBeVisible()
  await expect(found.getByRole('listitem', { name: 'Sunil' }).getByText(/^Last came/)).toHaveCount(0)
  await page.getByRole('checkbox', { name: `All these customers agreed to get offers and news from ${SHOP} on WhatsApp.` }).check()
  await page.getByRole('button', { name: 'Add 3 customers' }).click()
  await expect(page.getByText('3 new customers added.')).toBeVisible(saved)
  const visits = await lastVisits()
  expect(visits.Kiran).toBe('2026-11-05')
  expect(visits.Sunil).toBeNull()
  expect(visits.Ganesh).toBeNull()
  expect(errors).toEqual([])
})

test('another owner never sees or changes these visits', async () => {
  const b = await apiClientFor(users.b)
  const { data } = await b.client.from('whatsapp_contacts').select('id').eq('phone_e164', '+919822012345')
  expect(data).toEqual([])
  const { data: changed } = await b.client.from('whatsapp_contacts').update({ last_visit_on: istDay(5) }).eq('phone_e164', '+919822012345').select('id')
  expect(changed ?? []).toEqual([])
  expect((await lastVisits()).Asha).toBe(istDay(0))
})
