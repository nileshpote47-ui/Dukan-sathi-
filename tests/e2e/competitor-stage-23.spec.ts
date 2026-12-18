import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 23 (from the owner's report 2026-12-15, features 12 and 38): "Google review मागा, एका
 * टॅपने". The saved review link goes one customer at a time from the owner's own WhatsApp (wa.me): to the customer at
 * the counter by a typed number (never stored) and to the customers in "माझे ग्राहक" who still want messages. Every
 * customer is asked the same way (Google's rule). Nothing is stored or sent by the app and no credit is used. Since
 * feature cleanup stage 3 it is a tab of the QR stand tile.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const REVIEW = 'https://g.page/r/stage23test/review'

let businessId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  businessId = (await resetBusiness(users.a, SHOP, 'grocery')).businessId
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

async function saveReviewLink() {
  const { client } = await apiClientFor(users.a)
  const { error } = await client.from('business_setup').insert({ business_id: businessId, setup_path: 'MANUAL', google_review_url: REVIEW })
  expect(error).toBeNull()
}

test('"My customers" links to asking for a review; without a saved link the page asks for it first', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  const card = page.getByTestId('customers-review-link')
  await expect(card).toContainText('Ask for a Google review')
  await expect(card).toHaveAttribute('href', '/dashboard/ready/review')
  await card.click()
  await expect(page).toHaveURL(/\/dashboard\/ready\/review$/)
  await expect(page.getByText('Save your Google review link first')).toBeVisible()
  await expect(page.getByTestId('review-now')).toHaveCount(0)
  await expect(page.getByTestId('review-list')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the rule, one tap to the customer at the counter (number never kept), and an empty customer list', async ({ page }) => {
  const errors = trackPageErrors(page)
  await saveReviewLink()
  await login(page, users.a, '/dashboard/ready/review')

  // Neutral words: everyone is asked the same way.
  await expect(page.getByText('Send it to your customers. Reviews help new customers find your shop and trust it.')).toBeVisible()
  await expect(page.getByTestId('review-rule')).toHaveText(/Ask every customer the same way\. Do not ask only happy customers/)
  const message = page.getByLabel('Message (you can change it)')
  await expect(message).toHaveValue(new RegExp(`Thank you for visiting ${SHOP}\\. Please share your experience with a review on Google\\.`))
  await expect(message).not.toHaveValue(/liked/)

  const now = page.getByTestId('review-now')
  const number = now.getByLabel("Customer's mobile number")
  await expect(now.getByRole('button', { name: 'Send to this number' })).toHaveAttribute('aria-disabled', 'true')
  await number.fill('12345')
  await number.blur()
  await expect(now.getByRole('alert')).toHaveText('Type a 10-digit Indian mobile number.')
  await expect(number).toHaveAttribute('aria-invalid', 'true')

  await number.fill('098220 12345')
  await expect(now.getByRole('alert')).toHaveCount(0)
  const send = now.getByRole('link', { name: 'Send to this number' })
  const href = await send.getAttribute('href')
  expect(href).toMatch(/^https:\/\/wa\.me\/919822012345\?text=/)
  expect(decodeURIComponent(href!.split('?text=')[1])).toBe(await message.inputValue())

  // WhatsApp itself is not opened in the test: the page it would open is answered locally.
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/plain', body: 'WhatsApp' }))
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  expect(decodeURIComponent(popup.url())).toContain(REVIEW)
  await popup.close()
  // The number is cleared for the next customer and was never stored on the phone.
  await expect(number).toHaveValue('')
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))
  expect(stored).not.toContain('9822012345')

  // No customers yet: the list says so and leads to "My customers".
  const list = page.getByTestId('review-list')
  await expect(list.getByText('No customers in your list yet.')).toBeVisible()
  await expect(list.getByRole('link', { name: 'Add customers' })).toHaveAttribute('href', '/dashboard/customers')
  expect(errors).toEqual([])
})

test('one at a time to customers who still want messages, with the words the owner left', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  const { error } = await client.from('whatsapp_contacts').insert([
    { business_id: businessId, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' },
    { business_id: businessId, phone_e164: '+919765432109', name: 'Ravi', opt_in_source: 'in_person' },
    { business_id: businessId, phone_e164: '+919123456789', name: 'Said no', opt_in_source: 'in_person', opted_out_at: new Date().toISOString(), opted_out_by: 'owner' },
  ])
  expect(error).toBeNull()

  await login(page, users.a, '/dashboard/ready/review')
  const list = page.getByTestId('review-list')
  await expect(list.getByRole('heading', { name: 'Send to my customers' })).toBeVisible()
  await expect(list.getByText('Asha', { exact: true })).toBeVisible()
  await expect(list.getByText('Ravi', { exact: true })).toBeVisible()
  await expect(list.getByText('Said no')).toHaveCount(0)
  await expect(list.getByText('0 of 2 done')).toBeVisible()

  const message = page.getByLabel('Message (you can change it)')
  await message.fill(`Namaste! Please share your experience on Google: ${REVIEW}`)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/plain', body: 'WhatsApp' }))
  const [popup] = await Promise.all([page.waitForEvent('popup'), list.getByRole('link', { name: 'Send to Asha on WhatsApp' }).click()])
  expect(popup.url()).toMatch(/^https:\/\/wa\.me\/919822012345\?text=/)
  expect(decodeURIComponent(popup.url())).toContain(`Namaste! Please share your experience on Google: ${REVIEW}`)
  // No STOP line or offer is added to a review request: the same words go to everyone.
  expect(decodeURIComponent(popup.url())).not.toMatch(/STOP|offer/i)
  await popup.close()
  await expect(list.getByText('1 of 2 done')).toBeVisible()
  await expect(list.getByRole('link', { name: 'Open WhatsApp for Asha again' })).toBeVisible()

  // The tick stays on this phone after a reload, and the page itself stores nothing on the server.
  await page.reload()
  await message.fill(`Namaste! Please share your experience on Google: ${REVIEW}`)
  await expect(list.getByText('1 of 2 done')).toBeVisible()
  expect(errors).toEqual([])
})

test('in Marathi: the rule and the neutral words', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  await login(page, users.a, '/dashboard/ready/review')
  await expect(page.getByTestId('review-rule')).toHaveText(/सगळ्या ग्राहकांना सारखंच विचारा/)
  await expect(page.getByText('हा मेसेज ग्राहकांना पाठवा.', { exact: false })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'आत्ता आलेल्या ग्राहकाला पाठवा' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'माझ्या ग्राहकांना पाठवा' })).toBeVisible()
  await expect(page.getByLabel('मेसेज (हवा तर बदला)')).toHaveValue(/तुमचा अनुभव Google वर review देऊन सांगा/)
  await expect(page.locator('body')).not.toContainText('समाधानी')
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  expect(errors).toEqual([])
})
