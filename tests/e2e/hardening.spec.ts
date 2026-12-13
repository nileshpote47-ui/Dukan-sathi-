import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, users } from './helpers'

/*
 * Phase 8: production hardening checks that run against any build — health check, search
 * engine files, security headers, forged webhooks, signed-out access and ID manipulation.
 */

test('health check answers without secrets', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toContain('no-store')
  const body = await response.json()
  expect(body).toMatchObject({ status: 'ok', checks: { app: 'ok', database: 'ok' } })
  expect(JSON.stringify(body)).not.toMatch(/key|secret|token|supabase\.co/i)
})

test('security headers on pages', async ({ request }) => {
  const headers = (await request.get('/')).headers()
  expect(headers['strict-transport-security']).toContain('max-age=')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['x-powered-by']).toBeUndefined()
})

test('robots, sitemap, icon and landing page are launch-ready', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  for (const path of ['/dashboard', '/admin', '/onboarding', '/api/']) expect(robots).toContain(`Disallow: ${path}`)
  expect(robots).toContain('Sitemap:')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('/pricing')
  expect(sitemap).not.toMatch(/dashboard|admin|onboarding/)
  for (const path of ['/icon.png', '/favicon.ico', '/apple-icon.png', '/opengraph-image.png', '/brand/app-icon-512.png']) {
    expect((await request.get(path)).status(), path).toBe(200)
  }
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.name).toBe('Dukaan Sathi')
  // Installable as an app: its own window, plus maskable icons for the phone's icon shape.
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/dashboard', scope: '/' })
  expect(manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes} ${icon.purpose}`)).toEqual([
    '192x192 any',
    '512x512 any',
    '192x192 maskable',
    '512x512 maskable',
  ])
  for (const icon of manifest.icons as { src: string }[]) expect((await request.get(icon.src)).status(), icon.src).toBe(200)

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText(/coming soon/i)).toHaveCount(0)
  expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBe('Dukaan Sathi')
  expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toContain('/opengraph-image.png')
  await expect(page.getByRole('link', { name: 'Dukaan Sathi' }).first().locator('img')).toBeVisible()
})

test('policy pages the payment provider checks are public and linked from the footer', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('navigation', { name: 'Policies' })
  const pages = [
    ['About us', '/about', 'About us'],
    ['Pricing', '/pricing', null],
    ['Contact us', '/contact', 'Contact us'],
    ['Terms', '/terms', 'Terms of Service'],
    ['Privacy Policy', '/privacy', 'Privacy Policy'],
    ['Cancellation & Refund Policy', '/refund-policy', 'Cancellation & Refund Policy'],
    ['Shipping & Delivery Policy', '/shipping-policy', 'Shipping & Delivery Policy'],
  ] as const
  for (const [link, path, heading] of pages) {
    await expect(footer.getByRole('link', { name: link, exact: true })).toHaveAttribute('href', path)
    const response = await page.request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(200)
    if (heading) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }
  }
  await page.goto('/contact')
  await expect(page.getByText('Email', { exact: true })).toBeVisible()
})

test('public pages follow the visitor language; policy pages keep the English legal text', async ({ page, context, baseURL }) => {
  // Phase 10, Stage B: About and Contact are translated; policy pages add a Marathi summary above the binding English text.
  await context.addCookies([{ name: 'ds_lang', value: 'mr', url: baseURL ?? 'http://localhost:3000' }])
  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 1, name: 'आमच्याबद्दल' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'मुख्य मजकुरावर जा' })).toBeFocused()

  await page.goto('/privacy')
  await expect(page.getByRole('heading', { level: 1, name: 'गोपनीयता धोरण' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'थोडक्यात (मराठीत)' })).toBeVisible()
  await expect(page.getByText('खाली इंग्रजीत दिलेला पूर्ण मजकूरच अधिकृत')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What we collect' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'धोरणे' }).getByRole('link', { name: 'आमच्याबद्दल' })).toHaveAttribute('href', '/about')
})

test('forged or unsigned webhooks and scheduler calls are refused', async ({ request }) => {
  const runner = await request.post('/api/publishing/run', { headers: { authorization: 'Bearer guessed' } })
  expect(runner.status()).toBe(401)
  expect((await request.post('/api/publishing/run')).status()).toBe(401)

  const meta = await request.post('/api/webhooks/meta', { data: { object: 'whatsapp_business_account', entry: [] }, headers: { 'x-hub-signature-256': 'sha256=00' } })
  expect([401, 503]).toContain(meta.status())

  const billing = await request.post('/api/billing/webhooks/razorpay', {
    data: { event: 'subscription.activated' },
    headers: { 'x-razorpay-signature': 'forged', 'x-razorpay-event-id': 'evt_forged_phase8' },
  })
  expect([401, 503]).toContain(billing.status())
  expect((await request.post('/api/billing/webhooks/unknown', { data: {} })).status()).toBe(404)
})

test('signed-out visitors cannot reach private pages or APIs', async ({ request }) => {
  for (const path of ['/dashboard', '/dashboard/content', '/dashboard/billing', '/dashboard/analytics', '/admin', '/onboarding', '/api/social/meta/connect']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(307)
    expect(response.headers()['location'], path).toContain('/login')
  }
})

test.describe('with test users', () => {
  test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
  test.describe.configure({ mode: 'serial' })
  let bItem: { id: string }
  let bUserId: string

  test.beforeAll(async () => {
    await resetBusiness(users.a, 'Hardening A Kirana', 'grocery')
    const b = await resetBusiness(users.b, 'Hardening B Mobiles', 'mobile_shop')
    const { data } = await b.client.from('content_items').insert({ business_id: b.businessId, title: 'B private offer', content_type: 'OFFER' } as never).select('id').single()
    bItem = data as { id: string }
    bUserId = b.userId
  })

  test.afterAll(async () => {
    await cleanupBusinesses(users.a, users.b)
  })

  test('malformed and foreign IDs show not found, never an error page or another owner’s data', async ({ page }) => {
    // With Lite on (E2E_LITE=1, as in production) a Lite owner meets the Pro gate before any post is looked up.
    const answer = process.env.E2E_LITE ? /not found|this is in pro/i : /not found/i
    await login(page, users.a)
    for (const path of ['/dashboard/content/not-a-uuid', '/dashboard/content/00000000-0000-0000-0000-000000000000', '/dashboard/media/not-a-uuid', "/dashboard/content/1'%20or%201=1--"]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: answer }).first(), path).toBeVisible()
    }
    await page.goto(`/dashboard/content/${bItem.id}`)
    await expect(page.getByRole('heading', { name: answer }).first()).toBeVisible()
    await expect(page.getByText('B private offer')).toHaveCount(0)
    // A signed-in owner calling another owner's rows through the API gets nothing back.
    const a = await apiClientFor(users.a)
    expect((await a.client.from('content_items').select('id').eq('id', bItem.id)).data).toEqual([])
    const update = await a.client.from('content_items').update({ title: 'hijacked' } as never).eq('owner_id', bUserId).select('id')
    expect(update.data ?? []).toEqual([])
    const remove = await a.client.from('content_items').delete().eq('id', bItem.id).select('id')
    expect(remove.data ?? []).toEqual([])
  })
})
