import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, isHiddenPage, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 22 (owner's choice "ग्राहक यादी CSV", 2026-12-15): "माझे ग्राहक" downloads as a CSV file
 * (made on request for the signed-in owner only), and customers who agreed are added from a CSV file the owner picks:
 * read only on the phone, checked (anyone can be taken out), then saved with how they agreed and one consent tick.
 * Customers already in the list never change; customers marked "No" are never added. Hidden since feature cleanup
 * stage 1.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(isHiddenPage('/dashboard/customers/file'), HIDDEN_FEATURE)

const SHOP = 'Shree Ganesh Kirana'
const FILE_PAGE = '/dashboard/customers/file'
const saved = { timeout: 20_000 }
const BOM = '﻿'
const HEADER = 'Name,Mobile number,Group,Birthday day,Birthday month,Last visit,Wants messages?,How they agreed,Added on'

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

async function download(page: Page, name: RegExp) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name }).click()])
  return { name: file.suggestedFilename(), text: await readFile((await file.path())!, 'utf8') }
}

async function pick(page: Page, name: string, text: string, mimeType = 'text/csv') {
  await page.getByLabel(/^Choose (a CSV|another) file$/).setInputFiles({ name, mimeType, buffer: Buffer.from(text, 'utf8') })
}

test('the file page opens from “My customers”; with nobody yet only the empty sample downloads', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  await page.getByRole('link', { name: /Excel \/ CSV file/ }).click()
  await expect(page).toHaveURL(new RegExp(`${FILE_PAGE}$`))
  await expect(page.getByRole('heading', { level: 1, name: 'Excel / CSV file' })).toBeVisible()
  await expect(page.getByText('Nobody is in your list yet. Add customers first.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Download the list (CSV)' })).toHaveCount(0)
  await expect(page.getByText('Add only customers who agreed to get your offers.')).toBeVisible()

  const sample = await download(page, /Download an empty sample file/)
  expect(sample.name).toBe('customers-sample.csv')
  expect(sample.text).toBe(`${BOM}${HEADER}\r\n`)
  expect(errors).toEqual([])
})

test('the list downloads with the owner’s own words, customers who said no last', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('whatsapp_contacts').insert([
    { business_id: shop!.id, phone_e164: '+919822012345', name: 'Asha, Patil', opt_in_source: 'in_person', customer_group: 'Farmers', birthday_month: 11, birthday_day: 5 },
    { business_id: shop!.id, phone_e164: '+919890011111', name: 'Ravi', opt_in_source: 'whatsapp_message' },
    {
      business_id: shop!.id,
      phone_e164: '+919123456789',
      name: '=Said no',
      opt_in_source: 'paper',
      opted_out_at: new Date().toISOString(),
      opted_out_by: 'owner',
    },
  ])
  expect(error).toBeNull()

  const errors = trackPageErrors(page)
  await login(page, users.a, FILE_PAGE)
  await expect(page.getByText(/^3 customers: name, number, group/)).toBeVisible()
  await expect(page.getByText("This file has your customers' mobile numbers. Keep it safe and do not send it to anyone.")).toBeVisible()
  const list = await download(page, /^Download the list \(CSV\)$/)
  expect(list.name).toMatch(/^customers-\d{4}-\d{2}-\d{2}\.csv$/)
  const lines = list.text.split('\r\n')
  expect(lines[0]).toBe(`${BOM}${HEADER}`)
  expect(lines.slice(1, 4)).toEqual([
    expect.stringMatching(/^"Asha, Patil",98220 12345,Farmers,5,11,,Yes,In person at the shop,\d{4}-\d{2}-\d{2}$/),
    expect.stringMatching(/^Ravi,98900 11111,,,,,Yes,They messaged us on WhatsApp,\d{4}-\d{2}-\d{2}$/),
    // A name that could run as a formula is guarded.
    expect.stringMatching(/^'=Said no,91234 56789,,,,,No,Signed a paper form,\d{4}-\d{2}-\d{2}$/),
  ])
  expect(lines[4]).toBe('')
  expect(errors).toEqual([])
})

test('customers who agreed are added from a file after the owner checks them', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, FILE_PAGE)

  // A real Excel file is not read; the owner is told to save it as CSV.
  await pick(page, 'customers.xlsx', 'PK\u0003\u0004 not csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  await expect(page.locator('p[role="alert"]')).toHaveText('This is an Excel file. Save it as “CSV” in Excel or Google Sheets and choose that file.')
  await pick(page, 'empty.csv', 'Name,Mobile\nTotal,\n')
  await expect(page.locator('p[role="alert"]')).toHaveText('No new customer to add was found in this file.')

  const file = [
    'Name;Mobile;Group;Birthday day;Birthday month;Wants messages?',
    'Asha again;98220 12345;Milk buyers;;;Yes', // already in the list: never changed
    'Kiran;098505 11111;farmers;12;3;Yes', // joins the shop's "Farmers"
    'Sunil;+91 98505 22222;Milk buyers;;;', // a new group
    'Bad number;12345;;;;',
    'Ganesh;9850533333;;;;No', // said no
    'Kiran twice;9850511111;;;;', // repeated
    `Long group;9850544444;${'x'.repeat(31)};;;`,
    'Wrong birthday;9850555555;;31;2;',
    ';9850566666;;;;', // no name: the number is the name
  ].join('\r\n')
  await pick(page, 'old list.csv', file)
  const notes = page.getByRole('list', { name: 'About the file' })
  await expect(notes.getByRole('listitem')).toHaveText([
    '1 rows had no proper mobile number (row 5) and were left out.',
    '1 numbers were in the file more than once; each was taken once.',
    '1 customers are already in your list. Nothing about them changes.',
    '1 customers are marked “No” (no messages), so they were not added.',
    '1 customers have a group name longer than 30 letters; they will be added without a group.',
    "1 customers' birthdays could not be read; they will be added without one.",
  ])
  const found = page.getByRole('list', { name: /^Ready to add: \d+ customers$/ })
  await expect(found).toHaveAccessibleName('Ready to add: 5 customers')
  await expect(found.getByRole('listitem')).toHaveCount(5)
  const kiran = found.getByRole('listitem', { name: 'Kiran' })
  await expect(kiran.getByText('Group: Farmers')).toBeVisible()
  await expect(kiran.getByText('12 March')).toBeVisible()
  await expect(found.getByRole('listitem', { name: 'Sunil' }).getByText('Group: Milk buyers')).toBeVisible()
  await expect(found.getByRole('listitem', { name: '+919850566666' })).toBeVisible()

  // The owner takes one out.
  await found.getByRole('button', { name: 'Remove Wrong birthday' }).click()
  await expect(found.getByRole('listitem')).toHaveCount(4)
  await expect(found).toHaveAccessibleName('Ready to add: 4 customers')
  await page.getByLabel('How did they agree?').selectOption('paper')

  // Nothing is saved without the tick.
  await page.getByRole('button', { name: 'Add 4 customers' }).click()
  await expect(page.getByText('Confirm the customer agreed to receive messages.')).toBeVisible()
  await page.getByRole('checkbox', { name: `All these customers agreed to get offers and news from ${SHOP} on WhatsApp.` }).check()
  await page.getByRole('button', { name: 'Add 4 customers' }).click()
  await expect(page.getByText('4 new customers added.')).toBeVisible(saved)
  await expect(page.getByRole('list', { name: /^Ready to add/ })).toHaveCount(0)
  await expect(page.getByText(/^7 customers: name, number, group/)).toBeVisible(saved)

  const a = await apiClientFor(users.a)
  const { data: rows } = await a.client
    .from('whatsapp_contacts')
    .select('name, phone_e164, customer_group, birthday_day, birthday_month, opt_in_source, opted_out_at')
    .order('phone_e164')
  expect(rows).toEqual([
    { name: '=Said no', phone_e164: '+919123456789', customer_group: null, birthday_day: null, birthday_month: null, opt_in_source: 'paper', opted_out_at: expect.any(String) },
    { name: 'Asha, Patil', phone_e164: '+919822012345', customer_group: 'Farmers', birthday_day: 5, birthday_month: 11, opt_in_source: 'in_person', opted_out_at: null },
    { name: 'Kiran', phone_e164: '+919850511111', customer_group: 'Farmers', birthday_day: 12, birthday_month: 3, opt_in_source: 'paper', opted_out_at: null },
    { name: 'Sunil', phone_e164: '+919850522222', customer_group: 'Milk buyers', birthday_day: null, birthday_month: null, opt_in_source: 'paper', opted_out_at: null },
    { name: 'Long group', phone_e164: '+919850544444', customer_group: null, birthday_day: null, birthday_month: null, opt_in_source: 'paper', opted_out_at: null },
    { name: '+919850566666', phone_e164: '+919850566666', customer_group: null, birthday_day: null, birthday_month: null, opt_in_source: 'paper', opted_out_at: null },
    { name: 'Ravi', phone_e164: '+919890011111', customer_group: null, birthday_day: null, birthday_month: null, opt_in_source: 'whatsapp_message', opted_out_at: null },
  ])

  // The same file again: only the customer the owner took out is new.
  await pick(page, 'old list.csv', file)
  await expect(found).toHaveAccessibleName('Ready to add: 1 customers')
  await expect(found.getByRole('listitem')).toHaveText([/^Wrong birthday/])
  await expect(page.getByRole('list', { name: 'About the file' }).getByRole('listitem').nth(2)).toHaveText(
    '5 customers are already in your list. Nothing about them changes.',
  )
  // Its own download reads back with nobody new.
  const list = await download(page, /^Download the list \(CSV\)$/)
  await pick(page, 'customers.csv', list.text)
  await expect(page.locator('p[role="alert"]')).toHaveText('No new customer to add was found in this file.')
  await expect(page.getByRole('list', { name: 'About the file' }).getByRole('listitem')).toHaveText([
    '7 customers are already in your list. Nothing about them changes.',
  ])
  expect(errors).toEqual([])
})

test('a file cannot make more than 20 groups', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  // Farmers and Milk buyers + 18 = 20 groups.
  const { error } = await a.client.from('whatsapp_contacts').insert(
    Array.from({ length: 18 }, (_, i) => ({
      business_id: shop!.id,
      phone_e164: `+9197000000${String(i).padStart(2, '0')}`,
      name: `Group customer ${i + 1}`,
      opt_in_source: 'in_person',
      customer_group: `Group ${i + 1}`,
    })),
  )
  expect(error).toBeNull()

  await login(page, users.a, FILE_PAGE)
  await pick(page, 'groups.csv', 'Name,Mobile,Group\nNew one,9850577777,Brand new\nOld one,9850588888,group 3\n')
  await expect(page.locator('p[role="alert"]')).toHaveText(
    'This file has 1 new groups. A shop can have at most 20 groups (you have 20). Use fewer groups in the file and choose it again.',
  )
  await expect(page.getByRole('button', { name: /^Add \d+ customers$/ })).toHaveCount(0)
  // A group the shop has still works.
  await pick(page, 'groups.csv', 'Name,Mobile,Group\nOld one,9850588888,group 3\n')
  await page.getByRole('checkbox', { name: /agreed to get offers/ }).check()
  await page.getByRole('button', { name: 'Add 1 customers' }).click()
  await expect(page.getByText('1 new customers added.')).toBeVisible(saved)
  const { data } = await a.client.from('whatsapp_contacts').select('customer_group').eq('phone_e164', '+919850588888').single()
  expect(data?.customer_group).toBe('Group 3')
})

test('a full list (500) takes nobody more from a file', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { count } = await a.client.from('whatsapp_contacts').select('id', { count: 'exact', head: true })
  const { error } = await a.client.from('whatsapp_contacts').insert(
    Array.from({ length: 500 - (count ?? 0) }, (_, i) => ({
      business_id: shop!.id,
      phone_e164: `+91960000${String(i).padStart(4, '0')}`,
      name: `Customer ${i + 1}`,
      opt_in_source: 'in_person',
    })),
  )
  expect(error).toBeNull()

  await login(page, users.a, FILE_PAGE)
  await expect(page.getByText(/^500 customers: name, number, group/)).toBeVisible()
  await pick(page, 'more.csv', 'Name,Mobile\nOne more,9850599999\n')
  await expect(page.locator('p[role="alert"]')).toHaveText('“My customers” can hold at most 500 customers. The list is full, so no more can be added.')
  await expect(page.getByRole('list', { name: 'About the file' }).getByRole('listitem')).toHaveText([
    'Your list can hold at most 500 customers, so 1 more from the file were not taken.',
  ])
})

test('another owner downloads only their own list, and nobody signed out gets a file', async ({ page, browser }) => {
  const b = await apiClientFor(users.b)
  expect((await b.client.from('whatsapp_contacts').select('id')).data).toEqual([])
  await login(page, users.b, FILE_PAGE)
  await expect(page.getByText('Nobody is in your list yet. Add customers first.')).toBeVisible()
  const response = await page.request.get('/dashboard/customers/file/download')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/csv')
  expect(response.headers()['cache-control']).toContain('no-store')
  expect(await response.text()).toBe(`${BOM}${HEADER}\r\n`)

  const signedOut = await browser.newContext()
  const anon = await signedOut.request.get('/dashboard/customers/file/download', { maxRedirects: 0 })
  expect(anon.headers()['content-type'] ?? '').not.toContain('text/csv')
  expect([307, 401]).toContain(anon.status())
  await signedOut.close()
})
