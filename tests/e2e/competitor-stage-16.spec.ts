import { expect, test, type Browser } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 16 (owner's choice 2026-12-14): "Website ला किती लोक आले". A shop's website counts one
 * visit per phone per India-time day (the owner's phone, opened from the app, never) and shows the owner today, the
 * last 7 days and this month. Nothing about the visitor is stored.
 *
 * Always: a draft website counts nothing and shows no card; the shop address sends POST /visit to the counting route
 * (locally, through <slug>.localhost). With E2E_VISITS_SLUG: the address of a PUBLISHED website of test user A,
 * prepared by whoever runs the tests (tests/e2e/README.md), so real visits are counted and shown; that shop is not reset.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

const BASE = new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3000')
const LOCAL = BASE.hostname === 'localhost'
const PUBLISHED = process.env.E2E_VISITS_SLUG ?? ''
const DRAFT = `e2e-draft-${Date.now().toString(36)}`
const shopOrigin = (slug: string) => `${BASE.protocol}//${slug}.${BASE.host}`

test.afterAll(async () => {
  await cleanupBusinesses(users.b)
})

async function todayVisits(slug: string) {
  const { client } = await apiClientFor(users.a)
  const { data: site } = await client.from('shop_websites').select('business_id, status').eq('slug', slug).single()
  expect(site?.status, 'E2E_VISITS_SLUG must be a published website of test user A').toBe('PUBLISHED')
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const { data } = await client.from('shop_website_visits').select('visits').eq('business_id', site!.business_id).eq('day', day).maybeSingle()
  return data?.visits ?? 0
}

/** Opens the shop website in a fresh phone (its own storage), waits for the page, and says whether it was counted. */
async function openAsVisitor(browser: Browser, slug: string, path = '/') {
  const context = await browser.newContext({ ...test.info().project.use })
  const page = await context.newPage()
  const posts: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/visit') posts.push(r.url())
  })
  const errors = trackPageErrors(page)
  await page.goto(`${shopOrigin(slug)}${path}`)
  await page.waitForLoadState('networkidle')
  return { context, page, posts, errors }
}

test('a draft website counts nothing and shows no card; the shop address reaches the counter', async ({ page, request }) => {
  const { client, businessId } = await resetBusiness(users.b, 'Om Sai Mobiles', 'mobile_shop')

  // The owner has a website address saved, not online yet (a draft).
  const { error } = await client.from('shop_websites').insert({ business_id: businessId, slug: DRAFT })
  expect(error).toBeNull()
  await login(page, users.b, '/dashboard/my-dukaan')

  // Nobody can count a draft, and the owner sees no numbers for it.
  const { data: counted } = await client.rpc('website_count_visit', { p_slug: DRAFT })
  expect(counted).toBe(false)
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByTestId('website-visits')).toHaveCount(0)
  const { count } = await client.from('shop_website_visits').select('*', { count: 'exact', head: true })
  expect(count).toBe(0)

  // The counting route answers the same way for any address and never says more.
  expect((await request.post(`/api/site-visit/${DRAFT}`)).status()).toBe(204)
  expect((await request.post('/api/site-visit/NOT_A_SHOP')).status()).toBe(204)

  // Locally the shop address works too: POST /visit is counted (here: nothing, it is a draft); GET /visit is the page.
  // (The browser itself resolves <slug>.localhost, so the page does these requests.)
  // A deployed site's shop subdomains are not reachable from every test machine: that part runs only locally.
  if (!LOCAL) {
    test.info().annotations.push({ type: 'note', description: 'Shop address part checked only on a local server' })
    return
  }
  expect((await page.goto(`${shopOrigin(DRAFT)}/visit`))?.status()).toBe(404)
  expect(await page.evaluate(async () => (await fetch('/visit', { method: 'POST' })).status)).toBe(204)
  expect(await page.evaluate(async () => (await fetch('/visit', { method: 'POST' })).status)).toBe(204)
  const { count: after } = await client.from('shop_website_visits').select('*', { count: 'exact', head: true })
  expect(after).toBe(0)
})

test('a published website: one phone once a day, the owner never; the owner sees the numbers', async ({ browser, page }) => {
  test.skip(!PUBLISHED, 'Set E2E_VISITS_SLUG to a published website of test user A (tests/e2e/README.md)')
  const before = await todayVisits(PUBLISHED)

  // A customer's phone opens the website: counted once.
  const first = await openAsVisitor(browser, PUBLISHED)
  await expect.poll(() => first.posts.length).toBe(1)
  await expect.poll(() => todayVisits(PUBLISHED)).toBe(before + 1)
  // The same phone again today: not counted again.
  await first.page.reload()
  await first.page.waitForLoadState('networkidle')
  expect(first.posts.length).toBe(1)
  expect(first.errors).toEqual([])
  await first.context.close()

  // The owner opens it from the app: never counted, and the mark leaves the address bar at once.
  const owner = await openAsVisitor(browser, PUBLISHED, '/?from=owner')
  await expect.poll(() => new URL(owner.page.url()).search).toBe('')
  await owner.page.goto(shopOrigin(PUBLISHED))
  await owner.page.waitForLoadState('networkidle')
  expect(owner.posts).toEqual([])
  await owner.context.close()

  // Another customer's phone: counted.
  const second = await openAsVisitor(browser, PUBLISHED)
  await expect.poll(() => second.posts.length).toBe(1)
  await second.context.close()
  await expect.poll(() => todayVisits(PUBLISHED)).toBe(before + 2)

  // The owner sees today's number on My Dukaan, with the open and share buttons.
  await login(page, users.a, '/dashboard/my-dukaan')
  const card = page.getByTestId('website-visits')
  await expect(card.getByRole('heading', { name: 'How many people saw your website' })).toBeVisible()
  await expect(card.getByTestId('visits-today')).toContainText(String(before + 2))
  await expect(card.getByRole('link', { name: 'Open website' })).toHaveAttribute('href', `https://${PUBLISHED}.dukaansathi.co.in/?from=owner`)
  await expect(card.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/)

  // Marathi.
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  try {
    await page.reload()
    await expect(page.getByRole('heading', { name: 'तुमची वेबसाइट किती लोकांनी पाहिली' })).toBeVisible()
    await expect(page.getByText('मागचे ७ दिवस')).toBeVisible()
  } finally {
    await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  }
})
