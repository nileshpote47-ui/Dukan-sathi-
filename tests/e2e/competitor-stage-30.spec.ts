import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, isHiddenPage, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 30 (owner's choice 2026-12-16; report feature 19 "30 ते 60 दिवस न आलेल्यांना परत या"):
 * from "माझे ग्राहक", the customers who have not come for 30 days get a ready "come back" message by name, with the
 * owner's own optional line and the stop line, sent one at a time from the owner's own WhatsApp (wa.me is answered
 * locally: nothing leaves the machine). The number of days is shown to the owner only. Hidden since feature cleanup
 * stage 1.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(isHiddenPage('/dashboard/customers/comeback'), HIDDEN_FEATURE)

const SHOP = 'Shree Ganesh Kirana'
const STOP = "If you don't want these messages, reply STOP."
const HELLO = 'We have not seen you for a while. Do come to the shop soon, we look forward to seeing you.'

/** The India-time day `daysAgo` days before today ("YYYY-MM-DD"). */
const istDay = (daysAgo: number) => new Date(Date.now() + 5.5 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10)

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('businesses').select('id').single()
  const id = data!.id as string
  const { error } = await a.client.from('whatsapp_contacts').insert([
    { business_id: id, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person', last_visit_on: istDay(45) },
    { business_id: id, phone_e164: '+919890011111', name: 'Ravi', opt_in_source: 'in_person' },
    { business_id: id, phone_e164: '+919850511111', name: 'Meena', opt_in_source: 'in_person', last_visit_on: istDay(1) },
    { business_id: id, phone_e164: '+919850522222', name: 'Kiran', opt_in_source: 'in_person', last_visit_on: istDay(70), customer_group: 'Farmers' },
    { business_id: id, phone_e164: '+919850533333', name: null, opt_in_source: 'in_person', last_visit_on: istDay(35) },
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

test('customers away 30+ days get a ready message by name, one at a time, with the stop line', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  await login(page, users.a, '/dashboard/customers?away=1')
  // The offer stays next to it; only customers who still want messages are counted.
  await expect(page.getByRole('link', { name: 'Send them an offer (3)' })).toBeVisible()
  await page.getByRole('link', { name: 'Send a come back message (3)' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\/comeback$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Come back message' })).toBeVisible()

  // The shortest time away first; the days are for the owner only. Not Meena (yesterday), Ravi (no visit noted) or
  // the customer who said no.
  const rows = page.getByTestId('customer-send-list').getByRole('listitem')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toContainText('+919850533333 · not come for 35 days')
  await expect(rows.nth(1)).toContainText('Asha')
  await expect(rows.nth(1)).toContainText('not come for 45 days')
  await expect(rows.nth(2)).toContainText('Kiran')
  await expect(page.getByText('Said no')).toHaveCount(0)
  await expect(page.getByText('Meena')).toHaveCount(0)

  // Without a line: the greeting, the shop, the stop line. The preview is greeted by name.
  const preview = page.getByTestId('comeback-preview')
  await expect(preview).toHaveText(`Hello Asha! ${HELLO}\n\n— ${SHOP}\n\n${STOP}`)
  const asha = page.getByRole('link', { name: 'Send to Asha on WhatsApp' })
  await expect(asha).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(`Hello Asha! ${HELLO}\n\n— ${SHOP}\n\n${STOP}`)}`)

  // The owner's line goes in word for word; a customer without a name is greeted without one.
  await page.getByLabel('An offer or new stock (one line)').fill('  10% off   everything this week ')
  const withLine = (hello: string) => `${hello} ${HELLO}\n\n10% off everything this week\n\n— ${SHOP}\n\n${STOP}`
  await expect(preview).toHaveText(withLine('Hello Asha!'))
  await expect(asha).toHaveAttribute('href', `https://wa.me/919822012345?text=${encodeURIComponent(withLine('Hello Asha!'))}`)
  await expect(page.getByRole('link', { name: 'Send to +919850533333 on WhatsApp' })).toHaveAttribute(
    'href',
    `https://wa.me/919850533333?text=${encodeURIComponent(withLine('Hello!'))}`,
  )
  // No number of days or date goes in a message.
  expect(new URL((await asha.getAttribute('href')) ?? '').searchParams.get('text')).not.toMatch(/\b45\b|days ago/)

  const [popup] = await Promise.all([page.waitForEvent('popup'), asha.click()])
  await popup.close()
  await expect(page.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toContainText('Done')
  await expect(page.getByText('1 of 3 done')).toBeVisible()
  // The line and the tick stay on this phone.
  await page.reload()
  await expect(page.getByLabel('An offer or new stock (one line)')).toHaveValue('  10% off   everything this week ')
  await expect(page.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toBeVisible()

  // A group chip shows one group at a time (no "away" chip: everyone here is away).
  await expect(page.getByRole('button', { name: /^Not come in/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Farmers (1)' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('Kiran')
  expect(errors).toEqual([])
})

test('with nobody away the page says how to note visits; another shop sees only its own', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.b, '/dashboard/customers/comeback')
  await expect(page.getByText('No customers away for 30+ days')).toBeVisible()
  await expect(page.getByText('Asha')).toHaveCount(0)
  await page.getByRole('link', { name: 'Open my customers' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers#list-title$/)
  expect(errors).toEqual([])
})
