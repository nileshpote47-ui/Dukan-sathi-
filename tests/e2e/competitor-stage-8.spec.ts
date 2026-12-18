import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, isHiddenPage, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 8 (owner's decisions 2026-12-13), in Lite and Pro: comparing the shop with nearby shops
 * on Google. The owner finds their shop on Google once ("This is my shop"; only the place ID is kept), then once per
 * India-time month sees its stars and reviews next to the same kind of shops within 2 km (5 km when fewer than 3 are
 * found), with "Google Maps" next to the list. Nothing from Google is stored.
 *
 * Needs the stage 8 migration (applied on the owner's yes) and a local server with PLACES_PROVIDER=mock: Google is
 * never called by tests. Against a server without a Google key (production until the owner adds one), set
 * E2E_PLACES_OFF=1: only the "Coming soon" check runs.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_A_* and E2E_USER_B_* (see tests/e2e/README.md)')
test.skip(isHiddenPage('/dashboard/nearby'), HIDDEN_FEATURE)

const SHOP = 'Shree Ganesh Kirana'
const placesOff = process.env.E2E_PLACES_OFF === '1'
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(baseURL)
const saved = { timeout: 20_000 }
// The test provider's places (services/places/providers/mock.ts).
const MOCK_OWN_PLACE_ID = 'ChIJmockOwnShop00000001'
const MOCK_GONE_PLACE_ID = 'ChIJmockPlaceIsGone000Gone'

/** The column exists only after the stage 8 migration. */
async function migrationApplied() {
  const { client } = await apiClientFor(users.a)
  const { error } = await client.from('businesses').select('google_place_id').limit(1)
  return !error
}

/** The 1st of next month in India time, as the page shows it. */
function nextMonthLabel() {
  const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date()).split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)))
}

let migrated = false

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Nowhere Shop', 'grocery')
  migrated = await migrationApplied()
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('without a Google key the page says Coming soon', async ({ page }) => {
  test.skip(!placesOff, 'Runs against a server without a Google Places key (E2E_PLACES_OFF=1)')
  await login(page, users.a, '/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'Compare with nearby shops' }).click()
  await expect(page).toHaveURL(/\/dashboard\/nearby$/)
  await expect(page.getByText('Coming soon: comparing with nearby shops on Google.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Find my shop on Google' })).toHaveCount(0)
})

test.describe('with the test provider', () => {
  test.skip(() => placesOff || !local, 'Needs a local server with PLACES_PROVIDER=mock')

  test('find the shop, choose it, compare once this month, then choose again', async ({ page }) => {
    test.skip(!migrated, 'Needs the stage 8 migration (applied on the owner’s yes)')
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard/my-dukaan')
    await page.getByRole('main').getByRole('link', { name: 'Compare with nearby shops' }).click()
    await expect(page).toHaveURL(/\/dashboard\/nearby$/)
    await expect(page.getByRole('heading', { name: 'Compare with nearby shops', level: 1 })).toBeVisible()

    // Finding: the shop's own name and town, then the owner picks.
    await expect(page.getByRole('heading', { name: 'Find your shop on Google' })).toBeVisible()
    await expect(page.getByText(`${SHOP}, Shirur, Pune, Maharashtra`, { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Find my shop on Google' }).click()
    const candidates = page.getByTestId('nearby-candidates')
    await expect(candidates.getByText('Which one is your shop?')).toBeVisible(saved)
    await expect(candidates.getByText('Google Maps', { exact: true })).toHaveAttribute('translate', 'no')
    await expect(candidates.getByRole('listitem')).toHaveCount(2)
    await page.getByRole('button', { name: 'None of these is my shop' }).click()
    await expect(page.getByText('Your shop was not found on Google.', { exact: false })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open the Google step' })).toHaveAttribute('href', '/dashboard/setup/google')

    // "None of these" only explains; the list is still there to pick from.
    await page.getByRole('button', { name: 'Find my shop on Google' }).click()
    const mine = page.getByRole('listitem').filter({ hasText: 'Test shop on Google' })
    await mine.getByRole('button', { name: 'This is my shop' }).click(saved)
    await expect(page.getByText('Saved. This is your shop on Google.')).toBeVisible(saved)
    await expect(page.getByText('Your shop on Google is chosen.')).toBeVisible(saved)

    // Only the place ID is kept.
    const a = await apiClientFor(users.a)
    const { data: shop } = await a.client.from('businesses').select('google_place_id').eq('owner_id', a.userId).single()
    expect(shop?.google_place_id).toBe(MOCK_OWN_PLACE_ID)

    // The owner is told first that the list shows once.
    await expect(page.getByText('You can see this list once a month.', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Show the comparison' }).click()
    const list = page.getByTestId('nearby-list')
    // Within 2 km only one other shop: the search widened to 5 km. Most reviews first; the owner's shop is marked.
    await expect(list.getByText('4 shops like yours within 5 km. Most reviews first.')).toBeVisible(saved)
    await expect(list.getByRole('listitem')).toHaveCount(5)
    await expect(list.getByRole('listitem').locator('span.font-semibold.break-words')).toHaveText([
      'Sai Test Traders',
      'Laxmi Test Stores',
      'Test shop on Google',
      'Om Test Mart',
      'New Test Corner',
    ])
    const own = list.locator('li[data-own]')
    await expect(own).toHaveCount(1)
    await expect(own.getByText('Your shop')).toBeVisible()
    await expect(own.getByText('4.2 stars')).toBeVisible()
    await expect(own.getByText('18 reviews')).toBeVisible()
    await expect(list.getByRole('listitem').filter({ hasText: 'New Test Corner' }).getByText('No stars yet')).toBeVisible()
    const link = list.getByRole('link', { name: 'Open Sai Test Traders on Google Maps' })
    await expect(link).toHaveAttribute('href', 'https://maps.google.com/?cid=5')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    await expect(list.getByText('Google Maps', { exact: true })).toHaveAttribute('translate', 'no')
    await expect(list.getByText("Stars and reviews are Google's, as they are today. We do not keep them.")).toBeVisible()
    await expect(page.getByRole('link', { name: 'Put the Review QR at your counter' })).toHaveAttribute('href', '/dashboard/setup/review-qr')
    await expect(page.getByRole('link', { name: 'Send the review message to your customers' })).toHaveAttribute('href', '/dashboard/ready/review')

    // One comparison counted this month; nothing else from Google stored.
    const { data: checks } = await a.client.from('nearby_checks').select('kind')
    expect(checks?.filter((c) => c.kind === 'compare')).toHaveLength(1)

    // Back again: this month's comparison is done.
    await page.reload()
    await expect(page.getByText(`You have seen this month's comparison. The next one opens on ${nextMonthLabel()}.`)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show the comparison' })).toHaveCount(0)

    // Choosing again forgets the place.
    await page.getByRole('button', { name: 'Not my shop? Choose again' }).click()
    await expect(page.getByText('Removed. Find your shop again.')).toBeVisible(saved)
    await expect(page.getByRole('button', { name: 'Find my shop on Google' })).toBeVisible(saved)
    const { data: after } = await a.client.from('businesses').select('google_place_id').eq('owner_id', a.userId).single()
    expect(after?.google_place_id).toBeNull()
    expect(errors).toEqual([])
  })

  test('a shop Google does not find, and a chosen place Google no longer knows', async ({ page }) => {
    test.skip(!migrated, 'Needs the stage 8 migration (applied on the owner’s yes)')
    await login(page, users.b, '/dashboard/nearby')
    await page.getByRole('button', { name: 'Find my shop on Google' }).click()
    await expect(page.getByText('Your shop was not found on Google.', { exact: false })).toBeVisible(saved)

    const b = await apiClientFor(users.b)
    const { error } = await b.client.from('businesses').update({ google_place_id: MOCK_GONE_PLACE_ID }).eq('owner_id', b.userId)
    expect(error).toBeNull()
    await page.reload()
    await page.getByRole('button', { name: 'Show the comparison' }).click()
    await expect(page.getByText('Google no longer shows the shop you chose.', { exact: false })).toBeVisible(saved)
    await expect(page.getByRole('button', { name: 'Find my shop on Google' })).toBeVisible(saved)
    // The place is forgotten and this month's comparison is given back.
    const { data: shop } = await b.client.from('businesses').select('google_place_id').eq('owner_id', b.userId).single()
    expect(shop?.google_place_id).toBeNull()
    const { data: checks } = await b.client.from('nearby_checks').select('kind')
    expect(checks?.filter((c) => c.kind === 'compare')).toHaveLength(0)
  })

  test('owners cannot write or reset their own count, and see only their own searches', async () => {
    test.skip(!migrated, 'Needs the stage 8 migration (applied on the owner’s yes)')
    const a = await apiClientFor(users.a)
    const b = await apiClientFor(users.b)
    const { data: biz } = await b.client.from('businesses').select('id').eq('owner_id', b.userId).single()
    const insert = await b.client.from('nearby_checks').insert({ business_id: biz!.id, owner_id: b.userId, kind: 'compare' })
    expect(insert.error).not.toBeNull()
    const begin = await b.client.rpc('nearby_begin', { p_secret: 'not-the-secret', p_kind: 'compare' })
    expect(begin.error).not.toBeNull()
    const { data: aChecks } = await a.client.from('nearby_checks').select('id')
    expect(aChecks?.length ?? 0).toBeGreaterThan(0)
    const { data: seenByB } = await b.client.from('nearby_checks').select('owner_id')
    expect((seenByB ?? []).every((row) => row.owner_id === b.userId)).toBe(true)
    const release = await b.client.rpc('nearby_release', { p_secret: 'not-the-secret', p_id: aChecks![0].id })
    expect(release.error).not.toBeNull()
  })
})
