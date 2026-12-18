import { expect, test, type Page } from '@playwright/test'
import { HIDDEN_PAGES, hiddenPageTarget } from '../../lib/config/hidden'
import { cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Feature cleanup, stages 1 and 3 (owner's choices 2026-12-17): hidden and removed pages send the owner to the page
 * above them, no screen links to them, customer groups, birthdays and last visit stay off the customers page, and the
 * merged sections are tabs of one page. Production-safe: nothing is sent, no AI, no credits.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })

const SHOP = 'Cleanup Check Shop'
const saved = { timeout: 20_000 }

test('hidden and removed pages send the owner to the page above them', async ({ request }) => {
  for (const { path, to } of HIDDEN_PAGES) {
    const answer = await request.get(path, { maxRedirects: 0 })
    expect(answer.status(), path).toBe(307)
    expect(new URL(answer.headers().location, 'http://localhost').pathname, path).toBe(to)
  }
  // A page below a hidden one goes the same way, without its query.
  const deep = await request.get('/dashboard/customers/birthdays/next?day=1', { maxRedirects: 0 })
  expect(deep.status()).toBe(307)
  const target = new URL(deep.headers().location, 'http://localhost')
  expect(target.pathname).toBe('/dashboard/customers')
  expect(target.search).toBe('')
})

/** Every in-app link on the open page that points to a hidden or removed page. */
async function hiddenLinks(page: Page): Promise<string[]> {
  const hrefs = await page.locator('a[href^="/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''))
  return hrefs.filter((href) => hiddenPageTarget(new URL(href, 'http://localhost').pathname) !== null)
}

test.describe('signed in', () => {
  test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

  test.beforeAll(async () => {
    await cleanupBusinesses(users.a, users.b)
    const { client, businessId } = await resetBusiness(users.a, SHOP, 'grocery')
    const { error } = await client.from('whatsapp_contacts').insert([
      { business_id: businessId, phone_e164: '+919822012345', name: 'Asha', opt_in_source: 'in_person' },
    ])
    expect(error).toBeNull()
  })

  test.afterAll(async () => {
    await cleanupBusinesses(users.a, users.b)
  })

  test('no screen links to a hidden page', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard')
    for (const path of ['/dashboard', '/dashboard/my-dukaan', '/dashboard/customers', '/dashboard/ready', '/dashboard/calendar', '/dashboard/accounts']) {
      await page.goto(path)
      await expect(page.getByRole('main')).toBeVisible()
      expect(await hiddenLinks(page), path).toEqual([])
    }
    // Google Business Profile and YouTube are not offered for connecting.
    await page.goto('/dashboard/accounts')
    await expect(page.getByRole('main').getByText('YouTube', { exact: false })).toHaveCount(0)
    await expect(page.getByRole('main').getByText('Google Business Profile', { exact: false })).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('customers: no groups, birthdays or last visit on the screen', async ({ page }) => {
    await login(page, users.a, '/dashboard/customers')
    await expect(page.getByText('Asha').first()).toBeVisible(saved)
    await expect(page.getByRole('button', { name: /Came today/ })).toHaveCount(0)
    await expect(page.getByText('Last came', { exact: false })).toHaveCount(0)
    await expect(page.getByText('Not come for a long time')).toHaveCount(0)
    await expect(page.getByText('Birthday', { exact: false })).toHaveCount(0)
  })

  test('merged sections: posts with photos, numbers with the weekly summary', async ({ page }) => {
    const errors = trackPageErrors(page)
    await login(page, users.a, '/dashboard/content')
    const posts = page.getByRole('navigation', { name: 'My posts' })
    await expect(posts.getByRole('link', { name: 'Posts' })).toHaveAttribute('aria-current', 'page')
    await posts.getByRole('link', { name: 'Photos and videos' }).click()
    await expect(page).toHaveURL(/\/dashboard\/media$/, saved)
    await expect(page.getByRole('navigation', { name: 'My posts' }).getByRole('link', { name: 'Photos and videos' })).toHaveAttribute('aria-current', 'page')

    await page.goto('/dashboard/analytics')
    await page.getByRole('navigation', { name: 'My numbers' }).getByRole('link', { name: 'Weekly summary' }).click()
    await expect(page).toHaveURL(/\/dashboard\/week$/, saved)

    // My Dukaan lists the merged sections once, under the section they joined.
    await page.goto('/dashboard/my-dukaan')
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'My posts' })).toBeVisible()
    await expect(main.getByRole('link', { name: 'Media', exact: true })).toHaveCount(0)
    await expect(main.getByRole('link', { name: 'Weekly summary', exact: true })).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
