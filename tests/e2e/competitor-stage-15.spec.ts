import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 15 (owner's choice 2026-12-14): "Net गेलं तरी लिहिलेलं जपणं". The net is cut with
 * Playwright's offline switch. Nothing is ever sent in these tests (no AI, no credit, nothing saved): every send is
 * tried only while offline, which the app refuses before calling the server. Runs in Pro and, with E2E_LITE=1, in Lite
 * (Create is a Pro screen, so that test runs only in Pro; the profile journey opens only in Lite).
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
const lite = Boolean(process.env.E2E_LITE)

const SHOP = 'Shree Ganesh Kirana'
let businessId = ''

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  ;({ businessId } = await resetBusiness(users.a, SHOP, 'grocery'))
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  await cleanupBusinesses(users.a, users.b)
})

/** Page errors other than the browser's own "no internet" line for loads it could not make while offline. */
const realErrors = (errors: string[]) => errors.filter((e) => !e.includes('net::ERR_INTERNET_DISCONNECTED'))

async function goOffline(context: BrowserContext, page: Page) {
  await context.setOffline(true)
  await expect(page.getByTestId('offline-bar')).toHaveText('No internet right now. Nothing can be sent until the net is back.')
}

async function goOnline(context: BrowserContext, page: Page) {
  await context.setOffline(false)
  await expect(page.getByTestId('offline-bar')).toHaveCount(0)
  await expect(page.getByTestId('online-again')).toHaveText('The net is back.')
}

test('Create: the words survive a reload, nothing is sent without a net, and "Remove it" empties the box', async ({ page, context }) => {
  test.skip(lite, 'Create is a Pro screen')
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/create')
  const box = page.getByLabel('What do you want to post?')
  await box.fill('Diwali offer: 10% off on dry fruits')
  // Kept per shop, in this browser only.
  const kept = await page.evaluate((key) => window.localStorage.getItem(key), `ds-draft:create:${businessId}`)
  expect(JSON.parse(kept ?? 'null')).toBe('Diwali offer: 10% off on dry fruits')

  await page.reload()
  await expect(box).toHaveValue('Diwali offer: 10% off on dry fruits')
  await expect(page.getByTestId('draft-restored')).toContainText('Brought back what you wrote last time on this phone.')

  // No net: the bar shows, the note says the words are kept, and "Make it" sends nothing.
  let actionCalls = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.headers()['next-action']) actionCalls++
  })
  await goOffline(context, page)
  await expect(page.getByTestId('draft-kept')).toHaveText('What you wrote is kept on this phone.')
  await page.getByRole('button', { name: 'Make it', exact: true }).click()
  await expect(page.getByText('No internet, so nothing was sent. Everything is still here: tap again when the net is back.')).toBeVisible()
  await expect(box).toHaveValue('Diwali offer: 10% off on dry fruits')
  expect(actionCalls).toBe(0)

  await goOnline(context, page)
  await expect(page.getByTestId('draft-restored')).toBeVisible()
  await page.getByRole('button', { name: 'Remove it' }).click()
  await expect(box).toHaveValue('')
  await page.reload()
  await expect(box).toHaveValue('')
  await expect(page.getByTestId('draft-restored')).toHaveCount(0)

  // No post was made by any of this.
  const { client } = await apiClientFor(users.a)
  const { count } = await client.from('content_items').select('id', { count: 'exact', head: true }).eq('business_id', businessId)
  expect(count).toBe(0)
  expect(realErrors(errors)).toEqual([])
})

test('Review reply: the review is kept only in this tab, and nothing is sent without a net', async ({ page, context }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/review-reply')
  const form = page.getByTestId('review-reply')
  const box = form.getByLabel("Customer's review")
  await box.fill('Very good shop, fresh vegetables every day.')
  expect(await page.evaluate((key) => window.localStorage.getItem(key), `ds-draft:review:${businessId}`)).toBeNull()

  await page.reload()
  await expect(box).toHaveValue('Very good shop, fresh vegetables every day.')
  await expect(form.getByTestId('draft-restored')).toBeVisible()

  // Another tab does not get it (session storage is per tab).
  const other = await context.newPage()
  await other.goto('/dashboard/review-reply')
  await expect(other.getByTestId('review-reply').getByLabel("Customer's review")).toHaveValue('')
  await other.close()

  await goOffline(context, page)
  await form.getByRole('button', { name: 'Write a reply' }).click()
  await expect(form.getByText('No internet, so nothing was sent. Everything is still here: tap again when the net is back.')).toBeVisible()
  await expect(box).toHaveValue('Very good shop, fresh vegetables every day.')
  await goOnline(context, page)

  await form.getByRole('button', { name: 'Remove it' }).click()
  await expect(box).toHaveValue('')
  expect(realErrors(errors)).toEqual([])
})

test('Profile description: kept until saved, and nothing is saved without a net', async ({ page, context }) => {
  test.skip(!lite, 'The one-question-per-screen profile opens only with LITE_MODE=on')
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto('/profile/description')
  const box = page.getByLabel('About your business')
  await box.fill('Family kirana shop since 1998 near the bus stand.')
  await page.reload()
  await expect(box).toHaveValue('Family kirana shop since 1998 near the bus stand.')
  await expect(page.getByTestId('draft-restored')).toBeVisible()

  await goOffline(context, page)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('No internet, so nothing was sent. Everything is still here: tap again when the net is back.')).toBeVisible()
  await expect(box).toHaveValue('Family kirana shop since 1998 near the bus stand.')
  await goOnline(context, page)

  // Nothing was saved while offline.
  const { client } = await apiClientFor(users.a)
  const { data } = await client.from('businesses').select('description').eq('id', businessId).single()
  expect(data?.description ?? null).toBeNull()

  await page.getByRole('button', { name: 'Remove it' }).click()
  await expect(box).toHaveValue('')
  expect(realErrors(errors)).toEqual([])
})

test('Marathi words for the bar and the kept-words note', async ({ page, context }) => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  await login(page, users.a, '/dashboard/review-reply')
  const box = page.getByTestId('review-reply').locator('textarea').first()
  await box.fill('छान दुकान')
  await context.setOffline(true)
  await expect(page.getByTestId('offline-bar')).toHaveText('आत्ता नेट नाही. नेट येईपर्यंत काहीही पाठवता येणार नाही.')
  await expect(page.getByTestId('draft-kept')).toHaveText('तुम्ही लिहिलेलं या फोनवर जपून ठेवलं आहे.')
  await context.setOffline(false)
  await expect(page.getByTestId('online-again')).toHaveText('नेट परत आलं.')
  await box.fill('')
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
})
