import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Phase 10, Stage E: the one-time Lite payment (Automatic setup), the website's paid year and the free Starter month.
 * Runs with BILLING_PROVIDER=mock on the server (no real money; see tests/e2e/README.md).
 *
 * 1. Always: the choice screen shows the price from billing data, "own name — coming soon" and the free month rule;
 *    a failed test payment changes nothing; a Manual shop is offered the move to Automatic; owners cannot write
 *    orders, the Automatic path or the website year themselves.
 * 2. Only with E2E_PAID_WEBHOOKS=1 (the test webhook secret must be in Vault as 'mock_webhook_secret' while it
 *    runs): pay ₹1,049 → the signed "order.paid" webhook sets the Automatic path → the website goes public with a paid
 *    year (₹199 not due yet) → Billing names the one-time payment. The free Starter month itself is checked by the
 *    database tests (lite_payment.test.sql) and unit tests, because finishing needs every step done.
 */
test.describe.configure({ mode: 'serial', timeout: 240_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }
/** A website address no real shop has. */
const SLUG = `e2e-paid-${Date.now().toString(36)}`

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('choice screen: price from billing data, own name coming soon, free month rule; a failed payment changes nothing', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/setup')
  await expect(page.getByRole('heading', { name: 'How do you want to set up?' })).toBeVisible()
  await expect(page.getByText('₹1,049 once')).toBeVisible()
  await expect(page.getByText('Website address: name.dukaansathi.co.in')).toBeVisible()
  await expect(page.getByText('Your own name (like yourshop.com)')).toBeVisible()
  await expect(page.getByText('1 free Starter month after setup (for shops on the Free plan)')).toBeVisible()
  await expect(page.getByText('From year 2: ₹199 a year to keep the website online.')).toBeVisible()

  const pay = page.getByRole('button', { name: 'Pay ₹1,049 and start' })
  await expect(pay).toBeVisible()
  await pay.click()
  await expect(page.getByRole('dialog', { name: 'Test payment (no real money)' })).toBeVisible(saved)
  await page.getByRole('button', { name: 'Simulate failed payment' }).click()
  await expect(page.getByText('Payment failed. No money was taken for this plan. Please try again.')).toBeVisible(saved)

  // Nothing changed: still no path, no order.
  const { client } = await apiClientFor(users.a)
  const { data: setup } = await client.from('business_setup').select('setup_path').maybeSingle()
  expect(setup?.setup_path ?? null).toBeNull()
  // Only this shop's orders: the test user keeps orders of earlier runs whose shop was deleted.
  const { data: business } = await client.from('businesses').select('id').single()
  const { count } = await client.from('billing_orders').select('id', { count: 'exact', head: true }).eq('business_id', business!.id)
  expect(count).toBe(0)
  expect(errors).toEqual([])
})

test('Manual shop is offered Automatic setup; owners cannot write orders, the Automatic path or the website year', async ({ page }) => {
  await login(page, users.a, '/dashboard/setup')
  await page.getByRole('button', { name: 'Choose this way' }).click()
  await expect(page.getByRole('heading', { name: 'My digital setup' })).toBeVisible(saved)
  const offer = page.locator('section#automatic')
  await expect(offer.getByRole('heading', { name: 'Want us to do it for you?' })).toBeVisible()
  await expect(offer.getByText('Move to Automatic setup for ₹1,049 once.', { exact: false })).toBeVisible()
  await expect(offer.getByRole('button', { name: 'Pay ₹1,049 and start' })).toBeVisible()

  const { client, userId } = await apiClientFor(users.a)
  const { data: business } = await client.from('businesses').select('id').single()
  // The Automatic path comes only from the payment webhook.
  const path = await client.from('business_setup').update({ setup_path: 'AUTOMATIC' }).eq('owner_id', userId).select('setup_path')
  expect(path.error ?? (path.data?.length ? 'changed' : null)).not.toBeNull()
  // Orders are written only by the webhook.
  const order = await client.from('billing_orders').insert({
    business_id: business!.id,
    owner_id: userId,
    product_id: '00000000-0000-0000-0000-000000000000',
    provider: 'mock',
    provider_order_id: 'forged',
    amount_paise: 1,
    currency: 'INR',
  } as never)
  expect(order.error).not.toBeNull()
  // The free month cannot be taken without the server secret.
  const grant = await client.rpc('billing_grant_free_month', { p_secret: 'wrong', p_business_id: business!.id })
  expect(grant.error).not.toBeNull()
  // Prices are public data, but read-only.
  const price = await client.from('billing_products').update({ price_paise: 1 }).eq('slug', 'lite-setup').select('id')
  expect(price.error ?? (price.data?.length ? 'changed' : null)).not.toBeNull()
  const { data: products } = await client.from('billing_products').select('slug, price_paise').order('sort_order')
  expect(products).toEqual([
    { slug: 'lite-setup', price_paise: 104900 },
    { slug: 'website-yearly', price_paise: 19900 },
  ])

  // Another owner sees none of it.
  const other = await apiClientFor(users.b)
  const { data: theirs } = await other.client.from('business_setup').select('owner_id')
  expect((theirs ?? []).filter((r) => r.owner_id === userId)).toEqual([])
})

test('paid: ₹1,049 → Automatic → website public with a paid year; paid once', async ({ page }) => {
  test.skip(process.env.E2E_PAID_WEBHOOKS !== '1', "Needs E2E_PAID_WEBHOOKS=1 and Vault 'mock_webhook_secret' (see tests/e2e/README.md)")
  // Fresh shop on the Free plan, path not chosen yet.
  const shop = await resetBusiness(users.a, SHOP, 'grocery')
  await login(page, users.a, '/dashboard/setup')
  await page.getByRole('button', { name: 'Pay ₹1,049 and start' }).click()
  await page.getByRole('button', { name: 'Pay ₹1,049 (test)' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\?paid=lite-setup/, saved)
  await expect(page.getByText('Automatic setup is on ✓')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('Automatic setup — we do it for you').first()).toBeVisible()

  // Only this shop's rows: the test user keeps payments of earlier runs whose shop was deleted.
  const { client } = await apiClientFor(users.a)
  const { data: orders } = await client.from('billing_orders').select('status, amount_paise').eq('business_id', shop.businessId)
  expect(orders).toEqual([{ status: 'PAID', amount_paise: 104900 }])
  const { data: payments } = await client.from('billing_payments').select('payment_type, status, amount_paise').eq('business_id', shop.businessId)
  expect(payments).toEqual([{ payment_type: 'ONE_TIME', status: 'CAPTURED', amount_paise: 104900 }])

  // A second Lite payment is refused (paid once).
  await page.goto('/dashboard/setup')
  await expect(page.getByRole('button', { name: 'Pay ₹1,049 and start' })).toHaveCount(0)

  // The website can now go public; its paid year starts that day (₹199 not due for a year).
  await page.goto('/dashboard/setup/website')
  await page.getByLabel('Website address').fill(SLUG)
  await expect(page.getByText('This name is free ✓')).toBeVisible(saved)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('link', { name: 'View website' }).click()
  await page.getByRole('button', { name: 'Looks right' }).click()
  await expect(page).toHaveURL(/\/dashboard\/setup\/website$/, saved)
  await expect(page.getByText('The first year is included. It starts the day the website goes online.')).toBeVisible()
  await page.getByRole('button', { name: 'Show it to people' }).click()
  await expect(page.getByText(/Online until .* \(year paid\)/)).toBeVisible(saved)
  await expect(page.getByRole('button', { name: /Pay ₹199/ })).toHaveCount(0)
  const { data: site } = await client.from('shop_websites').select('status, paid_until').single()
  expect(site!.status).toBe('PUBLISHED')
  const days = (Date.parse(site!.paid_until!) - Date.now()) / 86_400_000
  expect(days).toBeGreaterThan(360)
  expect(days).toBeLessThan(367)
  expect((await page.request.get(`/site/${SLUG}`)).status()).toBe(200)

  // Billing names the one-time payment by its product.
  await page.goto('/dashboard/billing')
  // Newest first; the test user's history may also list a payment of an earlier run.
  await expect(page.getByText('Automatic setup · ₹1,049').first()).toBeVisible()
})
