import { expect, test, type Page } from '@playwright/test'
import { mockPng } from '../../services/media/providers/mock'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, profileJourney, trackPageErrors, users } from './helpers'

/*
 * The profile journey (Phase 10, Stage C) in the one app for every owner (feature cleanup stage 3, owner's choice
 * 2026-12-17): a new owner answers one question per screen (name → category → phone → address → language → photo →
 * description → products → hours → preview), then gets the full menu, Home's "आता हे करूया" card with the next step
 * and no Pro gate; one answer can still be changed and comes straight back.
 *
 * Needs a server started with LITE_MODE=on (as production; the setting now only chooses this sign-up) and
 * AI_PROVIDER=mock / MEDIA_PROVIDER=mock, and E2E_PROFILE_JOURNEY=1 here. Test users start without a business.
 */
test.describe.configure({ mode: 'serial' })
test.skip(!hasTestUsers || !profileJourney, 'Needs test users and a server with LITE_MODE=on (E2E_PROFILE_JOURNEY=1)')

const SHOP = 'Shree Ganesh Kirana'
/** Each step saves on the server before the next screen opens. */
const saved = { timeout: 20_000 }
const next = (page: Page, label = 'Next') => page.getByRole('button', { name: label, exact: true }).click()

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('a new owner fills the shop profile one question per screen', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard')
  // No shop yet: the dashboard sends the owner to the first question.
  await expect(page).toHaveURL(/\/profile\/name$/, saved)
  await expect(page.getByText('Step 1 of 9')).toBeVisible()
  await expect(page.getByRole('heading', { name: "What is your shop's name?" })).toBeVisible()
  await expect(page.getByRole('link', { name: "I'll do it later" })).toHaveCount(0)

  await next(page)
  await expect(page.getByText('This field is required.')).toBeVisible()
  await page.getByLabel('Business name').fill(SHOP)
  await next(page)

  await expect(page).toHaveURL(/\/profile\/category\?name=/, saved)
  await page.getByText('Grocery', { exact: true }).click()
  await next(page)

  await expect(page).toHaveURL(/\/profile\/contact$/, saved)
  await page.getByLabel('Phone number').fill('98765 43210')
  await expect(page.getByLabel('WhatsApp is on this number too')).toBeChecked()
  await next(page)

  await expect(page).toHaveURL(/\/profile\/address$/, saved)
  await expect(page.getByLabel('State')).toHaveValue('Maharashtra')
  await page.getByLabel('District').selectOption('Pune')
  await page.getByLabel('Village / town').fill('Shirur')
  await next(page)

  await expect(page).toHaveURL(/\/profile\/language$/, saved)
  await page.getByText('मराठी', { exact: true }).click()
  await next(page)

  // The rest is in Marathi, and the shop is now set up (the owner could close the journey here).
  await expect(page).toHaveURL(/\/profile\/photo$/, saved)
  await expect(page.getByText('पायरी 6 / 9')).toBeVisible()
  await expect(page.getByRole('link', { name: 'बंद करा' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'नंतर करतो' })).toBeVisible()
  await page.getByLabel('फोटो निवडा').setInputFiles({ name: 'shop.png', mimeType: 'image/png', buffer: Buffer.from(mockPng(600, 400, 3)) })
  await expect(page.getByText('फोटो सेव्ह झाला.')).toBeVisible(saved)
  await next(page, 'पुढे')

  await expect(page).toHaveURL(/\/profile\/description$/, saved)
  const about = page.getByLabel('तुमच्या व्यवसायाबद्दल')
  await about.fill('  ताजा किराणा   आणि घरपोच सेवा  ')
  await page.getByRole('button', { name: 'लिहायला मदत करा' }).click()
  await expect(about).toHaveValue('ताजा किराणा आणि घरपोच सेवा.', saved)
  await expect(page.getByText('नीट केलं.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'माझे शब्द परत आणा' }).click()
  await expect(about).toHaveValue('  ताजा किराणा   आणि घरपोच सेवा  ')
  await about.fill('ताजा किराणा आणि घरपोच सेवा.')
  await next(page, 'पुढे')

  await expect(page).toHaveURL(/\/profile\/offerings$/, saved)
  await page.getByLabel('नाव').fill('बासमती तांदूळ')
  await page.getByLabel('किंमत').fill('₹90 / किलो')
  await page.getByRole('button', { name: 'यादीत टाका' }).click()
  await expect(page.getByText('तुमची यादी (1 / 50)')).toBeVisible(saved)
  await expect(page.getByText('वस्तू · ₹90 / किलो')).toBeVisible()
  // Typed but not added: "पुढे" adds it too.
  await page.getByLabel('नाव').fill('साखर')
  await next(page, 'पुढे')

  await expect(page).toHaveURL(/\/profile\/hours$/, saved)
  await page.getByLabel('रवि उघडं').uncheck({ force: true })
  await page.getByLabel('सोम: उघडण्याची वेळ').fill('10:00')
  await page.getByLabel('सोम: बंद होण्याची वेळ').fill('09:00')
  await next(page, 'पुढे')
  await expect(page.getByText('बंद होण्याची वेळ उघडण्याच्या वेळेनंतर हवी.')).toBeVisible(saved)
  await page.getByLabel('सोम: बंद होण्याची वेळ').fill('20:00')
  await page.getByRole('button', { name: 'सगळ्या दिवसांना हीच वेळ' }).click()
  await next(page, 'पुढे')

  await expect(page).toHaveURL(/\/profile\/preview$/, saved)
  await expect(page.getByRole('heading', { name: 'तुमची डिजिटल ओळख अशी दिसेल' })).toBeVisible()
  await expect(page.getByRole('heading', { name: SHOP })).toBeVisible()
  await expect(page.getByText('बासमती तांदूळ')).toBeVisible()
  await expect(page.getByText('साखर')).toBeVisible()
  await expect(page.getByText('ताजा किराणा आणि घरपोच सेवा.')).toBeVisible()

  // "बदला" opens one question and comes straight back.
  await page.getByRole('link', { name: 'बदला: पत्ता' }).click()
  await expect(page).toHaveURL(/\/profile\/address\?back=preview$/, saved)
  await expect(page.getByRole('link', { name: 'नंतर करतो' })).toHaveCount(0)
  await page.getByLabel('गाव / शहर').fill('Shirur Gaon')
  await next(page, 'पुढे')
  await expect(page).toHaveURL(/\/profile\/preview$/, saved)
  await expect(page.getByText('Shirur Gaon', { exact: false })).toBeVisible()

  await page.getByRole('button', { name: 'बरोबर आहे, पुढे चला' }).click()
  await expect(page).toHaveURL(/\/dashboard$/, saved)
  await expect(page.getByTestId('setup-next-card').getByText('तुमच्या दुकानाची माहिती पूर्ण झाली.')).toBeVisible(saved)
  expect(errors).toEqual([])
})

test('one app: the full menu, the next step on Home, no Lite | Pro switch and no Pro gate', async ({ page }) => {
  await login(page, users.a, '/dashboard')
  const tabs = page.getByRole('navigation').last()
  await expect(tabs.getByRole('link')).toHaveText(['होम', 'तयार करा', 'कॅलेंडर', 'माझं दुकान'])
  // The details are complete, so Home's card points to the setup journey.
  const card = page.getByTestId('setup-next-card')
  await expect(card.getByRole('heading', { name: 'आता हे करूया' })).toBeVisible()
  await expect(card.getByRole('link', { name: 'सेटअप सुरू करा' })).toHaveAttribute('href', '/dashboard/setup')
  await expect(page.getByRole('button', { name: 'Pro', exact: true })).toHaveCount(0)

  // Former Pro screens open for every owner.
  await page.goto('/dashboard/calendar')
  await expect(page.getByRole('heading', { name: 'हे Pro मध्ये आहे' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'कॅलेंडर' }).first()).toBeVisible()

  // Help is in the menu.
  await page.goto('/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'मदत' }).click()
  await expect(page).toHaveURL(/\/dashboard\/help$/)
  await expect(page.getByRole('heading', { name: 'मदत' }).first()).toBeVisible()
})

test('My Dukaan edits the details; one question still comes straight back', async ({ page }) => {
  await login(page, users.a, '/dashboard/my-dukaan')
  await expect(page.getByRole('heading', { name: SHOP })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'माहिती बदला' }).first()).toHaveAttribute('href', '/dashboard/business/edit')
  await page.goto('/profile/hours?back=shop')
  await expect(page.getByLabel('रवि उघडं')).not.toBeChecked()
  await next(page, 'पुढे')
  await expect(page).toHaveURL(/\/dashboard\/my-dukaan$/, saved)
})

test("another owner cannot see or add to this shop's products", async () => {
  const a = await apiClientFor(users.a)
  const { data: mine } = await a.client.from('business_offerings').select('id, business_id')
  expect(mine?.length).toBe(2)
  const b = await apiClientFor(users.b)
  const { data: seen } = await b.client.from('business_offerings').select('id')
  expect(seen).toEqual([])
  const { error } = await b.client
    .from('business_offerings')
    .insert({ business_id: mine![0].business_id, owner_id: b.userId, name: 'Fake', kind: 'PRODUCT', sort_order: 0 })
  expect(error).not.toBeNull()
})
