import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, profileJourney, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 26 (from the owner's report 2026-12-15, feature 1): the optional "WhatsApp Business"
 * step in the setup journey. A written guide (checked against WhatsApp's own help pages), the shop's details and two
 * ready messages to copy, and the shop's WhatsApp number saved on the profile's contact question, which comes straight
 * back to the step. Done only when the number is saved; never required, so the step count does not change. Nothing is
 * sent and no credit is used. Saving the number through the one-question profile needs a server with LITE_MODE=on
 * (E2E_PROFILE_JOURNEY=1); with META_APP_LIVE off (as production) also set E2E_META_PENDING=1.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const PHONE = '9876543210'
const saved = { timeout: 20_000 }
// Required steps on Manual: Google profile and Review QR, plus Facebook and Instagram once the Meta app is Live.
const REQUIRED = process.env.E2E_META_PENDING ? 2 : 4

let businessId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  const shop = await resetBusiness(users.a, SHOP, 'grocery')
  businessId = shop.businessId
  // The path is chosen first; the owner may choose Manual themselves.
  const { error } = await shop.client.from('business_setup').insert({ business_id: businessId, setup_path: 'MANUAL' })
  expect(error).toBeNull()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

/** The card of one step in "All steps". */
const stepCard = (page: Page, title: string) => page.locator('section[aria-labelledby="steps-title"] li').filter({ has: page.getByText(title, { exact: true }) })

test('WhatsApp Business is an optional step: guide, details and ready messages to copy, then the number makes it Done', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/setup')

  // Listed last, as optional; it is not counted among the required steps.
  await expect(page.getByText(`0 / ${REQUIRED} steps done`).first()).toBeVisible(saved)
  const card = stepCard(page, 'WhatsApp Business')
  await expect(card.getByText('Optional').first()).toBeVisible()
  await expect(page.locator('section[aria-labelledby="steps-title"] li').last()).toContainText('WhatsApp Business')

  await page.goto('/dashboard/setup/whatsapp')
  await expect(page.getByRole('heading', { name: 'WhatsApp Business', level: 1 })).toBeVisible()
  await expect(page.getByText('WhatsApp Business is the free WhatsApp app made for shops.')).toBeVisible()
  await expect(page.getByText('Optional', { exact: true }).first()).toBeVisible()

  // The written guide, with the date it was checked; it never asks for the code.
  await expect(page.getByText('How to do it — step by step')).toBeVisible()
  await expect(page.getByText('Checked on', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Type them only inside WhatsApp — never tell them to anyone, not even us.')).toBeVisible()

  // The shop's own details and the two ready messages, only with the shop's name.
  await expect(page.getByRole('main').getByText(SHOP, { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ready messages for WhatsApp Business' })).toBeVisible()
  await expect(page.getByText(`Namaste! Welcome to ${SHOP}. Tell us what you need and we will reply soon.`)).toBeVisible()
  await expect(page.getByText('Thank you for your message. The shop is closed right now; we will reply as soon as we open.')).toBeVisible()

  // Saving the number goes to the contact question and comes straight back.
  const save = page.getByRole('link', { name: 'Save WhatsApp number' })
  await expect(save).toHaveAttribute('href', '/profile/contact?back=whatsapp')
  if (profileJourney) {
    // The one-question profile pages exist only with LITE_MODE=on (as on production).
    await save.click()
    await expect(page).toHaveURL(/\/profile\/contact\?back=whatsapp$/)
    await expect(page.getByRole('checkbox', { name: 'WhatsApp is on this number too' })).toBeChecked()
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page).toHaveURL(/\/dashboard\/setup\/whatsapp$/, saved)
  } else {
    const { client } = await apiClientFor(users.a)
    await client.from('businesses').update({ whatsapp_number: PHONE }).eq('id', businessId)
    await page.reload()
  }

  await expect(page.getByText(`Your shop's WhatsApp number is saved: ${PHONE}`)).toBeVisible(saved)
  await expect(page.getByText('Done').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Change number' })).toHaveAttribute('href', '/profile/contact?back=whatsapp')

  // Done on the list, and still not counted: the required steps are unchanged.
  await page.goto('/dashboard/setup')
  await expect(stepCard(page, 'WhatsApp Business').getByText('Done').first()).toBeVisible(saved)
  await expect(page.getByText(`0 / ${REQUIRED} steps done`).first()).toBeVisible()

  const { client } = await apiClientFor(users.a)
  const { data } = await client.from('businesses').select('whatsapp_number').eq('id', businessId).single()
  expect(data?.whatsapp_number).toBe(PHONE)
  expect(errors).toEqual([])
})

test('"I\'ll do it later" puts the step off without calling it Done; "I\'ll do it now" brings it back', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  await client.from('businesses').update({ whatsapp_number: null }).eq('id', businessId)

  await login(page, users.a, '/dashboard/setup/whatsapp')
  await expect(page.getByRole('link', { name: 'Save WhatsApp number' })).toBeVisible(saved)
  await page.getByRole('button', { name: "I'll do it later" }).click()
  await expect(page.getByRole('button', { name: "I'll do it now" })).toBeVisible(saved)
  await expect(page.getByText('Later').first()).toBeVisible()

  await page.goto('/dashboard/setup')
  await expect(stepCard(page, 'WhatsApp Business').getByText('Later').first()).toBeVisible(saved)
  await expect(stepCard(page, 'WhatsApp Business').getByText('Done')).toHaveCount(0)

  await page.goto('/dashboard/setup/whatsapp')
  await page.getByRole('button', { name: "I'll do it now" }).click()
  await expect(page.getByRole('button', { name: "I'll do it later" })).toBeVisible(saved)
  const { data } = await client.from('business_setup').select('later_steps').eq('business_id', businessId).single()
  expect(data?.later_steps).toEqual([])
  expect(errors).toEqual([])
})

test('in Marathi: the step, the guide and the ready messages', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  try {
    await login(page, users.a, '/dashboard/setup/whatsapp')
    await expect(page.getByRole('heading', { name: 'WhatsApp Business', level: 1 })).toBeVisible(saved)
    await expect(page.getByText('WhatsApp Business हे दुकानांसाठी बनवलेलं मोफत WhatsApp ॲप आहे.')).toBeVisible()
    await expect(page.getByText('ते अंक फक्त WhatsApp मध्येच टाका', { exact: false })).toBeVisible()
    await expect(page.getByText(`नमस्कार! ${SHOP} मध्ये आपलं स्वागत. काय हवं ते लिहा, आम्ही लवकरच उत्तर देतो.`)).toBeVisible()
    await expect(page.getByText('मेसेजबद्दल धन्यवाद. दुकान आत्ता बंद आहे; उघडल्यावर लगेच उत्तर देतो.')).toBeVisible()
    await expect(page.getByRole('link', { name: /WhatsApp नंबर/ })).toHaveAttribute('href', '/profile/contact?back=whatsapp')
    expect(errors).toEqual([])
  } finally {
    await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  }
})
