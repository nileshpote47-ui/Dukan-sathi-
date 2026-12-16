import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 29 (owner's choice "शेतकरी यादी + पीक reminder", 2026-12-16; report features 26 and 27):
 * a farm shop writes its own reminder plan (per crop: after how many days from sowing, which line), notes which crop a
 * customer grows and the day it was sown, and on the right day sends each farmer the reminder one at a time from the
 * owner's own WhatsApp (wa.me, with the stop line). Home shows a card on days with reminders. The app gives no farming
 * advice and sends nothing itself. wa.me is answered locally (nothing leaves the machine). Runs in Pro and, with
 * E2E_LITE=1, against LITE_MODE=on.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Sai Krushi Kendra'
const LINE = 'Fertiliser stock has arrived. Come to the shop.'
const STOP = "If you don't want these messages, reply STOP."
const saved = { timeout: 20_000 }

/** The India-time day `daysAgo` days before today ("YYYY-MM-DD"). */
const istDay = (daysAgo: number) => new Date(Date.now() + 5.5 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10)
/** How the app writes a day in English ("1 Nov 2026"). */
const shown = (day: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

let shop = ''
const ids: Record<string, string> = {}

async function client() {
  return (await apiClientFor(users.a)).client
}

async function cropRows() {
  const { data } = await (await client()).from('customer_crops').select('crop, sown_on, contact_id').order('sown_on')
  return data ?? []
}

async function stepRows() {
  const { data } = await (await client()).from('crop_reminder_steps').select('crop, day_after, message').order('day_after')
  return data ?? []
}

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  shop = (await resetBusiness(users.a, SHOP, 'agriculture_agro_input')).businessId
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  const { data, error } = await (await client())
    .from('whatsapp_contacts')
    .insert([
      { business_id: shop, phone_e164: '+919822012345', name: 'Ramesh', opt_in_source: 'in_person' },
      { business_id: shop, phone_e164: '+919890011111', name: 'Sunil', opt_in_source: 'in_person' },
      { business_id: shop, phone_e164: '+919123456789', name: 'Said no', opt_in_source: 'in_person', opted_out_at: new Date().toISOString(), opted_out_by: 'owner' },
    ])
    .select('id, name')
  expect(error).toBeNull()
  for (const row of data ?? []) ids[row.name!] = row.id
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('the shop writes its own reminder plan: add, preview, refuse a wrong day or a repeat, change', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  const card = page.getByTestId('customers-crops-link')
  await expect(card).toContainText('Farmers and crops')
  await expect(card).toContainText('Crop and sowing day, and your reminder on the right day')
  await card.click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/crops$/)
  await expect(page.getByRole('heading', { name: 'Farmers and crops', level: 1 })).toBeVisible()
  await expect(page.getByText('DukaanSathi gives no farming advice of its own. Every reminder is your own words, from your plan.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'First write your reminder plan' })).toBeVisible()
  await page.getByRole('link', { name: 'My reminder plan' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/crops\/plan$/)
  await expect(page.getByRole('heading', { name: 'My crop reminder plan', level: 1 })).toBeVisible()
  await expect(page.getByText('No reminders yet. Add the first one above.')).toBeVisible()

  const form = page.getByTestId('crop-step-form')
  // A day outside 1–365 is refused before anything is sent.
  await form.getByLabel('Crop').selectOption('cotton')
  await form.getByLabel('Days after sowing').fill('366')
  await form.getByLabel('Your line for the farmer').fill(LINE)
  await form.getByRole('button', { name: 'Save reminder' }).click()
  await expect(form.getByText('Write a day from 1 to 365.')).toBeVisible()
  expect(await stepRows()).toEqual([])

  await form.getByLabel('Days after sowing').fill('45')
  await form.getByRole('button', { name: 'Save reminder' }).click()
  await expect(page.getByText('Reminder saved.')).toBeVisible(saved)
  await expect(page.getByRole('heading', { name: 'Cotton (1)' })).toBeVisible(saved)
  // The preview is the message a farmer gets, with a sample name and the stop line.
  await expect(page.getByTestId('crop-plan-preview')).toHaveText(`Namaste Ramesh! It has been 45 days since your Cotton was planted. ${LINE} — ${SHOP}\n\n${STOP}`)

  // The same crop and day again is refused (the database says so too).
  await form.getByLabel('Crop').selectOption('cotton')
  await form.getByLabel('Days after sowing').fill('45')
  await form.getByLabel('Your line for the farmer').fill('Another line for the same day')
  await form.getByRole('button', { name: 'Save reminder' }).click()
  await expect(page.getByText('This crop already has a reminder on this day. Change that one instead.')).toBeVisible(saved)

  // A second crop, for the "next days" list.
  await form.getByLabel('Crop').selectOption('soybean')
  await form.getByLabel('Days after sowing').fill('3')
  await form.getByLabel('Your line for the farmer').fill('Seed  treatment\nstock is ready.')
  await form.getByRole('button', { name: 'Save reminder' }).click()
  await expect(page.getByRole('heading', { name: 'Soybean (1)' })).toBeVisible(saved)

  // Change a reminder: the line is kept as one tidy line.
  await page.getByRole('button', { name: 'Change the day 3 reminder for Soybean' }).click()
  const edit = page.locator('section[aria-labelledby="plan-soybean"]')
  await edit.getByLabel('Days after sowing').fill('4')
  await edit.getByRole('button', { name: 'Save reminder' }).click()
  await expect(edit.getByText('Day 4')).toBeVisible(saved)
  expect(await stepRows()).toEqual([
    { crop: 'soybean', day_after: 4, message: 'Seed treatment stock is ready.' },
    { crop: 'cotton', day_after: 45, message: LINE },
  ])
  expect(errors).toEqual([])
})

test('crops are noted per farmer; a day after today is refused; a repeat is refused', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  // Each customer row has "Add crop", which opens the crops page on that customer.
  await page.getByRole('listitem', { name: 'Ramesh' }).getByRole('link', { name: 'Add a crop for Ramesh' }).click()
  await expect(page).toHaveURL(new RegExp(`/dashboard/customers/crops\\?customer=${ids.Ramesh}#add$`))
  const form = page.getByTestId('crop-add-form')
  await expect(form.getByLabel('Farmer')).toHaveValue(ids.Ramesh)
  await expect(form.getByText('For an orchard, the day of the bahar or pruning.')).toBeVisible()

  await form.getByLabel('Crop').selectOption('cotton')
  await form.getByLabel('Sowing or planting day').fill(istDay(-1))
  await form.getByRole('button', { name: 'Save crop' }).click()
  await expect(form.getByText('Choose a day from 2020 until today.')).toBeVisible()
  expect(await cropRows()).toEqual([])

  await form.getByLabel('Sowing or planting day').fill(istDay(45))
  await form.getByRole('button', { name: 'Save crop' }).click()
  await expect(page.getByText('Crop saved.')).toBeVisible(saved)
  const farmers = page.getByTestId('crop-farmers')
  await expect(farmers.getByRole('listitem', { name: 'Ramesh' }).getByTestId('crop-line')).toContainText(`Cotton: 45 days since sowing (${shown(istDay(45))})`, saved)

  // The same crop and day again is refused.
  await form.getByLabel('Crop').selectOption('cotton')
  await form.getByLabel('Sowing or planting day').fill(istDay(45))
  await form.getByRole('button', { name: 'Save crop' }).click()
  await expect(page.getByText('This crop with this day is already noted for this customer.')).toBeVisible(saved)

  // Sunil sowed soybean today; the customer who said no has a crop too (reminders never go to them).
  await form.getByLabel('Farmer').selectOption(ids.Sunil)
  await form.getByLabel('Crop').selectOption('soybean')
  await form.getByLabel('Sowing or planting day').fill(istDay(0))
  await form.getByRole('button', { name: 'Save crop' }).click()
  await expect(farmers.getByRole('listitem', { name: 'Sunil' }).getByTestId('crop-line')).toContainText('Soybean: sown today', saved)
  await form.getByLabel('Farmer').selectOption(ids['Said no'])
  await form.getByLabel('Crop').selectOption('cotton')
  await form.getByLabel('Sowing or planting day').fill(istDay(45))
  await form.getByRole('button', { name: 'Save crop' }).click()
  await expect(farmers.getByRole('listitem', { name: 'Said no' })).toContainText('Does not want messages: no reminders go', saved)
  await expect(page.getByRole('heading', { name: 'Farmers (3)' })).toBeVisible()
  expect((await cropRows()).map((r) => `${r.crop}:${r.sown_on}`).sort()).toEqual([`cotton:${istDay(45)}`, `cotton:${istDay(45)}`, `soybean:${istDay(0)}`].sort())
  expect(errors).toEqual([])
})

test('today’s reminders go one at a time from the owner’s WhatsApp, with the stop line; next days are listed', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  await login(page, users.a, '/dashboard/customers')
  await expect(page.getByTestId('customers-crops-link')).toContainText('1 reminders to send today')
  await expect(page.getByRole('listitem', { name: 'Ramesh' }).getByTestId('customer-crops')).toContainText(`Cotton: 45 days since sowing (${shown(istDay(45))})`)

  await page.goto('/dashboard/customers/crops')
  await expect(page.getByText('2 reminders in your plan')).toBeVisible()
  const due = page.getByTestId('crop-reminders')
  await expect(due.getByRole('listitem')).toHaveCount(1)
  await expect(due).toContainText('Cotton · day 45 reminder')
  await expect(due.getByText('Said no')).toHaveCount(0)
  const message = `Namaste Ramesh! It has been 45 days since your Cotton was planted. ${LINE} — ${SHOP}\n\n${STOP}`
  const send = due.getByRole('link', { name: 'Send the reminder to Ramesh' })
  await expect(send).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(message)}`)
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  await popup.close()
  await expect(due.getByRole('link', { name: 'Send the reminder to Ramesh again' })).toContainText('Sent')
  await page.reload()
  await expect(due.getByRole('link', { name: 'Send the reminder to Ramesh again' })).toBeVisible()

  // Sunil's soybean (sown today) gets the day 4 reminder in 4 days.
  const upcoming = page.getByTestId('crop-upcoming')
  await expect(upcoming.getByRole('listitem')).toHaveCount(1)
  await expect(upcoming).toContainText('Sunil')
  await expect(upcoming).toContainText('Soybean · day 4 reminder')
  await expect(upcoming).toContainText(new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${istDay(-4)}T12:00:00Z`)))

  // A reminder stays for 3 days if it was not sent on its day; after that it is gone.
  // (A noted crop is never changed, only removed and noted again: owners have no UPDATE on it.)
  const db = await client()
  const { error: noUpdate } = await db.from('customer_crops').update({ sown_on: istDay(48) }).eq('contact_id', ids.Ramesh)
  expect(noUpdate?.code).toBe('42501')
  async function resow(daysAgo: number) {
    await db.from('customer_crops').delete().eq('contact_id', ids.Ramesh)
    const { error } = await db.from('customer_crops').insert({ contact_id: ids.Ramesh, crop: 'cotton', sown_on: istDay(daysAgo) })
    expect(error).toBeNull()
  }
  await resow(48)
  await page.reload()
  await expect(due).toContainText('3 days late')
  await resow(49)
  await page.reload()
  await expect(page.getByText('No reminders to send today.')).toBeVisible()
  await resow(45)
  expect(errors).toEqual([])
})

test('Home shows the crop reminder card on a day with reminders; another shop sees nothing', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  const card = page.getByTestId('crop-home-card')
  await expect(card.getByRole('heading', { name: 'Crop reminders to send today' })).toBeVisible()
  await expect(card).toContainText('1 reminders are ready: Ramesh')
  await expect(card).not.toContainText('Said no')
  await card.getByRole('link', { name: 'Send reminders' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/crops$/)

  // Another owner cannot read or change this shop's crops or plan.
  const b = (await apiClientFor(users.b)).client
  expect((await b.from('customer_crops').select('id')).data).toEqual([])
  expect((await b.from('crop_reminder_steps').select('id')).data).toEqual([])
  const { error } = await b.from('customer_crops').insert({ contact_id: ids.Sunil, crop: 'onion', sown_on: istDay(1) })
  expect(error).not.toBeNull()
  expect(errors).toEqual([])
})

test('a grocery shop with no crops sees no crop card; removing a crop or a reminder clears the reminders', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.b, '/dashboard/customers')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('customers-crops-link')).toHaveCount(0)
  await expect(page.getByTestId('crop-home-card')).toHaveCount(0)
  await page.context().clearCookies()

  await login(page, users.a, '/dashboard/customers/crops')
  const ramesh = page.getByTestId('crop-farmers').getByRole('listitem', { name: 'Ramesh' })
  await ramesh.getByRole('button', { name: 'Remove Cotton of Ramesh' }).click()
  await ramesh.getByRole('button', { name: 'Yes, remove' }).click()
  await expect(page.getByText('Crop removed.')).toBeVisible(saved)
  await expect(page.getByTestId('crop-farmers').getByRole('listitem', { name: 'Ramesh' })).toHaveCount(0, saved)
  await expect(page.getByText('No reminders to send today.')).toBeVisible()

  await page.goto('/dashboard/customers/crops/plan')
  await page.getByRole('button', { name: 'Remove the day 45 reminder for Cotton' }).click()
  await page.getByRole('button', { name: 'Yes, remove' }).click()
  await expect(page.getByText('Reminder removed.')).toBeVisible(saved)
  await expect(page.getByRole('heading', { name: 'Cotton (1)' })).toHaveCount(0, saved)
  expect(await stepRows()).toEqual([{ crop: 'soybean', day_after: 4, message: 'Seed treatment stock is ready.' }])

  await page.goto('/dashboard')
  await expect(page.getByTestId('crop-home-card')).toHaveCount(0)
  expect(errors).toEqual([])
})
