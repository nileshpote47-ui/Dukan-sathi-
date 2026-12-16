import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 31 (owner's choice "पिकं CSV फाइलमध्ये", 2026-12-16): a farm shop's customer file has a
 * crops column after the last visit ("Cotton 2026-06-15; Soybean 2026-07-01"), and customers new to the list bring
 * their crops from a picked file (read only on the phone; crops the app cannot read are counted and left out;
 * customers already in the list never change). Other shops' files stay as before. Runs in Pro and, with E2E_LITE=1,
 * against LITE_MODE=on.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Krishi Seva Kendra'
const FILE_PAGE = '/dashboard/customers/file'
const saved = { timeout: 20_000 }
const BOM = '﻿'
const HEADER = 'Name,Mobile number,Group,Birthday day,Birthday month,Last visit,Wants messages?,How they agreed,Added on'
const FARM_HEADER = 'Name,Mobile number,Group,Birthday day,Birthday month,Last visit,Crops,Wants messages?,How they agreed,Added on'
let shop = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  shop = (await resetBusiness(users.a, SHOP, 'agriculture_agro_input')).businessId
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

async function download(page: Page, name: RegExp) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name }).click()])
  return { name: file.suggestedFilename(), text: await readFile((await file.path())!, 'utf8') }
}

test('a farm shop’s file has the crops column; other shops’ files do not', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: asha, error } = await a.client
    .from('whatsapp_contacts')
    .insert({ business_id: shop, phone_e164: '+919822012345', name: 'Asha Patil', opt_in_source: 'in_person', last_visit_on: '2026-12-01' })
    .select('id')
    .single()
  expect(error).toBeNull()
  const crops = await a.client.from('customer_crops').insert([
    { contact_id: asha!.id, crop: 'soybean', sown_on: '2026-07-01' },
    { contact_id: asha!.id, crop: 'cotton', sown_on: '2026-06-15' },
  ])
  expect(crops.error).toBeNull()

  const errors = trackPageErrors(page)
  await login(page, users.a, FILE_PAGE)
  await expect(page.getByText(/^Crops: write the crop and its sowing or planting day/)).toBeVisible()
  const list = await download(page, /^Download the list \(CSV\)$/)
  const lines = list.text.split('\r\n')
  expect(lines[0]).toBe(`${BOM}${FARM_HEADER}`)
  expect(lines[1]).toMatch(/^Asha Patil,98220 12345,,,,2026-12-01,Cotton 2026-06-15; Soybean 2026-07-01,Yes,In person at the shop,\d{4}-\d{2}-\d{2}$/)
  const sample = await download(page, /Download an empty sample file/)
  expect(sample.text).toBe(`${BOM}${FARM_HEADER}\r\n`)
  expect(errors).toEqual([])
})

test('a shop that is not a farm shop and noted no crops keeps the file as before', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.b, FILE_PAGE)
  await expect(page.getByText(/^Crops: write the crop/)).toHaveCount(0)
  const sample = await download(page, /Download an empty sample file/)
  expect(sample.text).toBe(`${BOM}${HEADER}\r\n`)
  expect(errors).toEqual([])
})

test('new customers bring their crops from a file; unreadable crops and customers already in the list are left out', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, FILE_PAGE)
  const file = [
    'Name,Mobile number,Crops',
    'Asha again,98220 12345,Tur 2026-06-20', // already in the list: nothing changes, not even her crops
    'Kiran,9850511111,Cotton 2026-06-15; गहू 15-11-2026',
    'Sunil,9850522222,Apple 2026-06-01', // not a crop the app knows: Sunil is added without it
  ].join('\r\n')
  await page.getByLabel(/^Choose (a CSV|another) file$/).setInputFiles({ name: 'farmers.csv', mimeType: 'text/csv', buffer: Buffer.from(file, 'utf8') })

  const notes = page.getByRole('list', { name: 'About the file' })
  await expect(notes.getByRole('listitem')).toHaveText([
    '1 customers are already in your list. Nothing about them changes.',
    '1 crops could not be read (write the crop and the day like “Cotton 2026-06-15”, not after today, up to 5 per customer); the customers will be added without them.',
  ])
  const found = page.getByRole('list', { name: 'Ready to add: 2 customers' })
  const kiran = found.getByRole('listitem', { name: 'Kiran' })
  await expect(kiran.getByTestId('file-crop')).toHaveText([/^Cotton · 15 Jun\w* 2026$/, /^Wheat · 15 Nov\w* 2026$/])
  await expect(found.getByRole('listitem', { name: 'Sunil' }).getByTestId('file-crop')).toHaveCount(0)

  await page.getByRole('checkbox', { name: `All these customers agreed to get offers and news from ${SHOP} on WhatsApp.` }).check()
  await page.getByRole('button', { name: 'Add 2 customers' }).click()
  await expect(page.getByText('2 new customers added. 2 crops noted.')).toBeVisible(saved)

  const a = await apiClientFor(users.a)
  const { data: rows } = await a.client.from('customer_crops').select('crop, sown_on, whatsapp_contacts(name)').order('sown_on')
  expect(rows?.map((r) => [(r.whatsapp_contacts as { name: string } | null)?.name, r.crop, r.sown_on])).toEqual([
    ['Asha Patil', 'cotton', '2026-06-15'],
    ['Kiran', 'cotton', '2026-06-15'],
    ['Asha Patil', 'soybean', '2026-07-01'],
    ['Kiran', 'wheat', '2026-11-15'],
  ])

  // The crops page lists the new farmer with the crops from the file.
  await page.goto('/dashboard/customers/crops')
  await expect(page.getByText('Kiran', { exact: true }).first()).toBeVisible()
  expect(errors).toEqual([])
})
