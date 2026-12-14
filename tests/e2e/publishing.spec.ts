import { createHmac } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, openFold, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Phase 6 journeys with MOCK social providers (app started with PUBLISHING_PROVIDER=mock,
 * PUBLISHING_SERVER_SECRET, SOCIAL_TOKEN_ENCRYPTION_KEY and META_APP_SECRET — see
 * tests/e2e/README.md). No real platform is called; the mock OAuth "dialog" redirects straight
 * back and captions with [mock:…] markers choose a provider outcome.
 */
test.describe.configure({ mode: 'serial', timeout: 150_000 })
const serverSecret = process.env.PUBLISHING_SERVER_SECRET ?? ''
const metaAppSecret = process.env.META_APP_SECRET ?? ''
test.skip(!hasTestUsers || !serverSecret || !metaAppSecret, 'Set E2E_USER_*, PUBLISHING_SERVER_SECRET and META_APP_SECRET (see tests/e2e/README.md)')
// Every channel and several accounts per post need a Premium plan for user A (see README: E2E_PLAN=premium).
test.skip(process.env.E2E_PLAN !== 'premium', 'Needs a temporary Premium subscription for user A (E2E_PLAN=premium, see README)')

let ids: { aBusiness: string; aUser: string; content: string; draft: string; poster: string }

test.beforeAll(async () => {
  const a = await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
  // The operator adds a temporary Premium subscription for this freshly created shop (README); wait for it.
  console.log(`[e2e] waiting for a Premium subscription for business ${a.businessId}`)
  await expect
    .poll(async () => (await a.client.from('business_subscriptions').select('id').eq('status', 'ACTIVE')).data?.length ?? 0, { timeout: 360_000, intervals: [5_000] })
    .toBeGreaterThan(0)
  const insert = async (title: string, ready: boolean) => {
    const { data } = await a.client
      .from('content_items')
      .insert({ business_id: a.businessId, title, content_type: 'OFFER', product_name: 'Basmati rice', offer_text: '10% off this week', generated_copy: { headline: 'Diwali rice offer', primary_text: 'Fresh basmati rice at our shop.', call_to_action: 'Visit today', hashtags: ['#Diwali', '#Shirur'] } } as never)
      .select('id')
      .single()
    if (ready) await a.client.from('content_items').update({ status: 'READY' } as never).eq('id', data!.id)
    return data!.id as string
  }
  const content = await insert('Diwali rice offer', true)
  const draft = await insert('Draft idea', false)

  // A 4:5 PNG poster for the content (Instagram needs JPEG: the server converts it).
  const png = await sharp({ create: { width: 1080, height: 1350, channels: 3, background: '#0f766e' } }).png().toBuffer()
  const path = `${a.userId}/e2e-poster-${Date.now()}.png`
  const upload = await a.client.storage.from('business-media').upload(path, png, { contentType: 'image/png' })
  expect(upload.error).toBeNull()
  const { data: poster, error } = await a.client
    .from('media_assets')
    .insert({ business_id: a.businessId, owner_id: a.userId, content_item_id: content, asset_type: 'POSTER', source_type: 'TEMPLATE_RENDERED', status: 'READY', storage_path: path, mime_type: 'image/png', width: 1080, height: 1350, file_size: png.length } as never)
    .select('id')
    .single()
  expect(error).toBeNull()
  ids = { aBusiness: a.businessId, aUser: a.userId, content, draft, poster: poster!.id }
})

test.afterAll(async () => {
  for (const user of [users.a, users.b]) {
    const { client, userId } = await apiClientFor(user)
    for (const folder of [userId, `${userId}/publishing`]) {
      const { data } = await client.storage.from('business-media').list(folder)
      const files = (data ?? []).filter((f) => f.id)
      if (files.length) await client.storage.from('business-media').remove(files.map((f) => `${folder}/${f.name}`))
    }
  }
  await cleanupBusinesses(users.a, users.b)
})

async function rows(user = users.a) {
  const { client } = await apiClientFor(user)
  const [accounts, jobs, usage, messages, contacts] = await Promise.all([
    client.from('social_accounts').select('id, channel, status, external_account_name, provider').eq('business_id', ids.aBusiness),
    client.from('publishing_jobs').select('id, channel, status, external_post_id, error_code, scheduled_for, publish_mode').eq('business_id', ids.aBusiness).order('created_at'),
    client.rpc('billing_usage_summary'),
    client.from('whatsapp_messages').select('wamid, status, contact_id'),
    client.from('whatsapp_contacts').select('id, name, phone_e164, opted_out_by').eq('business_id', ids.aBusiness),
  ])
  return {
    accounts: accounts.data ?? [],
    jobs: jobs.data ?? [],
    used: (usage.data ?? []).find((u) => u.feature_key === 'social_publishing')?.used ?? 0,
    messages: messages.data ?? [],
    contacts: contacts.data ?? [],
  }
}

const card = (page: Page, name: string) => page.locator(`div[aria-label="${name}"]`)

async function openPublish(page: Page) {
  await page.goto(`/dashboard/content/${ids.content}`)
  // "Publish" opens the quick sheet; every choice is on the full page behind "More options".
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await page.getByRole('dialog', { name: 'Post' }).getByRole('link', { name: 'More options' }).click()
  await expect(page.getByRole('heading', { name: 'Publish “Diwali rice offer”' })).toBeVisible()
}

async function publishTo(page: Page, account: RegExp, opts: { caption?: string; schedule?: string; repeat?: boolean } = {}) {
  await openPublish(page)
  await page.getByRole('checkbox', { name: account }).first().check()
  if (opts.caption !== undefined) {
    await openFold(page, 'publish-text')
    await page.getByLabel('Post text').fill(opts.caption)
  }
  if (opts.schedule) {
    await page.getByRole('radio', { name: 'Schedule' }).check()
    await page.getByLabel('Date and time (India time)').fill(opts.schedule)
  }
  if (opts.repeat) await page.getByRole('checkbox', { name: 'Publish it again anyway' }).check()
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: opts.schedule ? 'Schedule post' : /Publish now|Send now/ }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)
  return new URL(page.url()).searchParams.get('job')!
}

/** India time "YYYY-MM-DDTHH:mm" some minutes from now. */
const istIn = (minutes: number) => new Date(Date.now() + minutes * 60_000 + 5.5 * 3_600_000).toISOString().slice(0, 16)

test('connect accounts: Meta (Facebook + Instagram), Google Business Profile, YouTube, WhatsApp; bad OAuth state is refused', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto('/dashboard/accounts')
  await expect(page.getByRole('heading', { name: 'Connected accounts' })).toBeVisible()

  await card(page, 'Facebook & Instagram').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  await expect(card(page, 'Facebook & Instagram').getByText('Mock Shop Page', { exact: true })).toBeVisible()
  await expect(card(page, 'Facebook & Instagram').getByText('@mock_shop', { exact: true })).toBeVisible()

  await card(page, 'Google Business Profile').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('1 account(s) connected.')).toBeVisible()
  await card(page, 'YouTube').getByRole('link', { name: 'Connect' }).click()
  await expect(card(page, 'YouTube').getByText('Mock Shop Channel', { exact: true })).toBeVisible()
  await card(page, 'WhatsApp Business').getByRole('button', { name: 'Connect WhatsApp' }).click()
  // The signup is checked and saved on the server, then the page refreshes: about 6 s against the hosted database.
  await expect(card(page, 'WhatsApp Business').getByText('Mock Shop (+91 90000 00000)', { exact: true })).toBeVisible({ timeout: 15_000 })

  const r = await rows()
  expect(r.accounts.map((a) => a.channel).sort()).toEqual(['FACEBOOK', 'GOOGLE_BUSINESS_PROFILE', 'INSTAGRAM', 'WHATSAPP', 'YOUTUBE'])
  expect(r.accounts.every((a) => a.status === 'CONNECTED')).toBe(true)
  // Tokens never reach the browser.
  expect(await page.content()).not.toContain('mock_token_')

  // A callback without a matching state cookie is rejected (CSRF protection).
  await page.goto('/api/social/meta/callback?code=mock_code&state=forged')
  await expect(page.getByText('The connection link expired. Please start again.')).toBeVisible()
  // Refused permissions at the platform.
  await page.goto('/api/social/meta/connect')
  await page.goto('/api/social/meta/callback?error=access_denied&state=x')
  await expect(page.getByRole('alert').filter({ hasText: /expired|cancelled/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('publish now to Instagram: validation, preview, JPEG picture, external id, content PUBLISHED, one credit', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  const before = (await rows()).used

  // Draft content cannot be published.
  await page.goto(`/dashboard/content/${ids.draft}/publish`)
  await expect(page.getByText('Mark the content as Ready before publishing.')).toBeVisible()

  await openPublish(page)
  await page.getByRole('checkbox', { name: /Instagram/ }).first().check()
  // YouTube is listed; it posts only reel videos (this content has a picture).
  await expect(page.getByRole('checkbox', { name: /YouTube/ }).first()).toBeEnabled()
  await expect(page.getByText(/Needs a reel video/)).toBeVisible()
  // Caption pre-filled from the saved AI copy, with hashtags for Instagram (folded under the preview).
  await expect(page.getByTestId('publish-text')).toContainText('Change the post text')
  await openFold(page, 'publish-text')
  await expect(page.getByLabel('Post text')).toHaveValue(/Diwali rice offer[\s\S]*#Diwali #Shirur/)
  await expect(page.getByLabel('Preview').getByText('Fresh basmati rice at our shop.')).toBeVisible()
  // Publishing needs an explicit confirmation.
  await page.getByRole('button', { name: 'Publish now' }).click()
  await expect(page.getByText('Please confirm that you checked the post.')).toBeVisible()

  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Publish now' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)
  await expect(page.getByText('Published on Instagram.')).toBeVisible()
  const published = page.getByRole('listitem').filter({ hasText: 'Diwali rice offer' }).first()
  await expect(published.getByText('Published', { exact: true })).toBeVisible()
  await expect(published.getByRole('link', { name: 'View post' })).toHaveAttribute('href', /^https:\/\/example\.com\/mock\/instagram\//)

  const r = await rows()
  const job = r.jobs.find((j) => j.channel === 'INSTAGRAM')!
  expect(job.status).toBe('PUBLISHED')
  expect(job.external_post_id).toMatch(/^mock_post_/)
  expect(r.used).toBe(before + 1)
  const { client } = await apiClientFor(users.a)
  const { data: content } = await client.from('content_items').select('status').eq('id', ids.content).single()
  expect(content!.status).toBe('PUBLISHED')
  expect(errors).toEqual([])
})

test('duplicates need confirmation; schedule, see it under Scheduled, cancel it', async ({ page }) => {
  await login(page, users.a)
  await openPublish(page)
  await page.getByRole('checkbox', { name: /Instagram/ }).first().check()
  await expect(page.getByText('This content was already published on this account.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publish now' })).toBeDisabled()

  const jobId = await publishTo(page, /Facebook/, { schedule: istIn(90), caption: 'Diwali rice offer this week!' })
  await expect(page.getByText('Scheduled. It will be published at the chosen time.')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Scheduled/ })).toHaveAttribute('aria-current', 'page')
  const scheduled = page.locator(`#job-${jobId}`)
  await expect(scheduled.getByText('Scheduled', { exact: true })).toBeVisible()
  let r = await rows()
  expect(r.jobs.find((j) => j.id === jobId)).toMatchObject({ status: 'QUEUED', publish_mode: 'SCHEDULED' })

  await scheduled.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, cancel' }).click()
  await expect(page.getByText('Post cancelled.')).toBeVisible()
  r = await rows()
  expect(r.jobs.find((j) => j.id === jobId)!.status).toBe('CANCELLED')
})

test('calendar: tap a day, see its posts, schedule a ready post on that day, come back to it', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  const dayKey = (days: number) => new Date(Date.now() + 5.5 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10)
  const tomorrow = dayKey(1)

  // A past day only lists what happened; scheduling is offered from today on.
  await page.goto(`/dashboard/calendar?month=${dayKey(-1).slice(0, 7)}&day=${dayKey(-1)}`)
  await expect(page.getByText('Schedule a post on this day')).toHaveCount(0)

  await page.goto(`/dashboard/calendar?month=${tomorrow.slice(0, 7)}&day=${tomorrow}`)
  // The chooser opens by itself on a day with nothing on it; otherwise one tap opens it.
  // Decide from the panel's own state, not from the list's visibility (a click on an open panel closes it).
  const ready = page.getByRole('list', { name: 'Ready posts' })
  const chooser = page.locator('details').filter({ hasText: 'Schedule a post on this day' })
  await expect(chooser).toBeVisible()
  if ((await chooser.getAttribute('open')) === null) await page.getByText('Schedule a post on this day').click()
  await expect(ready.getByRole('link', { name: /Diwali rice offer/ })).toBeVisible()
  await expect(ready.getByRole('link', { name: /Draft idea/ })).toHaveCount(0) // drafts must be marked ready first
  await ready.getByRole('link', { name: /Diwali rice offer/ }).click()

  // The publish form opens on "Schedule" with that day at 10:00 (India time); the owner picks where and when.
  await expect(page).toHaveURL(new RegExp(`/publish\\?date=${tomorrow}$`))
  await expect(page.getByRole('link', { name: 'Back to calendar' })).toBeVisible()
  // (With several accounts allowed nothing is ticked in advance; "When?" appears once an account is chosen.)
  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  await expect(page.getByRole('radio', { name: 'Schedule' })).toBeChecked()
  await expect(page.getByLabel('Date and time (India time)')).toHaveValue(`${tomorrow}T10:00`)
  await page.getByLabel('Date and time (India time)').fill(`${tomorrow}T11:30`)
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Schedule post' }).click()

  // Back on the same calendar day, with the post on it.
  await page.waitForURL(new RegExp(`/dashboard/calendar\\?month=${tomorrow.slice(0, 7)}&day=${tomorrow}`))
  const day = page.locator('#day')
  await expect(day.getByRole('link', { name: /11:30.*Diwali rice offer/ })).toBeVisible()
  const job = (await rows()).jobs.find((j) => j.status === 'QUEUED' && j.channel === 'FACEBOOK')!
  expect(new Date(job.scheduled_for!).toISOString()).toBe(new Date(`${tomorrow}T11:30:00+05:30`).toISOString())

  // Tidy up for the next tests: cancel it.
  await page.goto(`/dashboard/publishing?job=${job.id}`)
  await page.locator(`#job-${job.id}`).getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, cancel' }).click()
  await expect(page.getByText('Post cancelled.')).toBeVisible()
  expect(errors).toEqual([])
})

test('Premium: one post goes to Facebook and Instagram at once (up to 4 accounts)', async ({ page }) => {
  await login(page, users.a)
  await openPublish(page)
  await expect(page.getByText('accounts in one post: up to 4.')).toBeVisible()
  // Nothing is ticked in advance when several accounts are allowed.
  await expect(page.getByRole('checkbox', { name: /Facebook/ }).first()).not.toBeChecked()
  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  await page.getByRole('checkbox', { name: /Instagram/ }).first().check()
  await openFold(page, 'publish-text')
  await page.getByLabel('Caption for Facebook').fill('Diwali rice offer this week! (Facebook)')
  await page.getByLabel('Caption for Instagram').fill('Diwali rice offer this week! #Diwali')
  await page.getByRole('radio', { name: 'Schedule' }).check()
  await page.getByLabel('Date and time (India time)').fill(istIn(120))
  const repeat = page.getByRole('checkbox', { name: 'Publish it again anyway' })
  if (await repeat.isVisible()) await repeat.check()
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Schedule post' }).click()
  await page.waitForURL(/\/dashboard\/publishing/)
  const r = await rows()
  const scheduled = r.jobs.filter((j) => j.status === 'QUEUED' && j.publish_mode === 'SCHEDULED')
  expect(scheduled.map((j) => j.channel).sort()).toEqual(['FACEBOOK', 'INSTAGRAM'])
  // Cancel them so the later tests start from a clean schedule.
  const { client } = await apiClientFor(users.a)
  for (const job of scheduled) expect((await client.rpc('publishing_cancel_job', { p_job_id: job.id })).error).toBeNull()
})

test('quick publish sheet: weekly posting time, then Facebook and Instagram together with their own text in the next free slot', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  const tomorrow = new Date(Date.now() + 5.5 * 3_600_000 + 86_400_000).toISOString().slice(0, 10)
  const weekday = ((new Date(`${tomorrow}T00:00:00Z`).getUTCDay() + 6) % 7) + 1 // ISO: 1 = Monday

  // Premium posts to several accounts: Facebook and Instagram start chosen, WhatsApp (shared from the phone) does not.
  // No weekly posting time yet: "Next free slot" cannot be chosen and points to the calendar.
  await page.goto(`/dashboard/content/${ids.content}`)
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  let sheet = page.getByRole('dialog', { name: 'Post' })
  await expect(sheet.getByRole('button', { name: /^Facebook/, pressed: true })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /^Instagram/, pressed: true })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /^WhatsApp/, pressed: false })).toBeVisible()
  await expect(sheet.getByRole('radio', { name: 'Next free slot' })).toBeDisabled()
  await sheet.getByRole('link', { name: 'Set posting times' }).click()

  // Calendar: add "every <tomorrow's weekday> 10:15"; the week shows it as a free time.
  await expect(page).toHaveURL(/\/dashboard\/calendar$/)
  const times = page.getByRole('region', { name: 'Weekly posting times' })
  await expect(times.getByRole('button', { name: 'Use these times' })).toBeVisible()
  await times.getByLabel('Day', { exact: true }).selectOption(String(weekday))
  await times.getByLabel('Time', { exact: true }).fill('10:15')
  await times.getByRole('button', { name: 'Add time' }).click()
  await expect(page.getByText('Posting time saved.')).toBeVisible()
  await expect(times.getByRole('listitem')).toHaveCount(1)
  await page.goto(`/dashboard/calendar?week=${tomorrow}`)
  await expect(page.getByRole('list', { name: /^Week of/ }).getByRole('link', { name: /10:15.*Free/ })).toBeVisible()

  // The sheet: each platform has its own text (Instagram keeps the hashtags; the owner changes Facebook's), then the next free slot.
  await page.goto(`/dashboard/content/${ids.content}`)
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  sheet = page.getByRole('dialog', { name: 'Post' })
  await sheet.getByRole('tab', { name: 'Instagram' }).click()
  await expect(sheet.getByLabel('Text for Instagram')).toHaveValue(/#Diwali/)
  await sheet.getByRole('tab', { name: 'Facebook' }).click()
  await sheet.getByLabel('Text for Facebook').fill('Diwali rice offer this week! (from the sheet)')
  await sheet.getByRole('radio', { name: 'Next free slot' }).click()
  await expect(sheet.getByText(/^Goes out \S+, \d+ \S+, 10:15 am$/i)).toBeVisible()
  const repeat = sheet.getByRole('checkbox', { name: /Publish it again anyway/ })
  if (await repeat.isVisible()) await repeat.check()
  await sheet.getByRole('checkbox', { name: /I checked this post/ }).check()
  await sheet.getByRole('button', { name: 'Schedule post' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)

  const { client } = await apiClientFor(users.a)
  const { data: jobs } = await client.from('publishing_jobs').select('id, channel, caption, scheduled_for').eq('business_id', ids.aBusiness).eq('status', 'QUEUED')
  expect((jobs ?? []).map((j) => j.channel).sort()).toEqual(['FACEBOOK', 'INSTAGRAM'])
  const at = new Date(`${tomorrow}T10:15:00+05:30`).toISOString()
  expect((jobs ?? []).every((j) => new Date(j.scheduled_for!).toISOString() === at)).toBe(true)
  expect(jobs!.find((j) => j.channel === 'FACEBOOK')!.caption).toBe('Diwali rice offer this week! (from the sheet)')
  expect(jobs!.find((j) => j.channel === 'INSTAGRAM')!.caption).toContain('#Diwali')

  // The week now shows that time as planned.
  await page.goto(`/dashboard/calendar?week=${tomorrow}`)
  await expect(page.getByRole('list', { name: /^Week of/ }).getByText(/10:15.*Planned/)).toBeVisible()

  // Tidy up: cancel the posts and remove the posting time.
  for (const job of jobs!) expect((await client.rpc('publishing_cancel_job', { p_job_id: job.id })).error).toBeNull()
  await page.goto('/dashboard/calendar')
  await times.getByRole('button', { name: /^Remove / }).click()
  await expect(page.getByText('Posting time removed.')).toBeVisible()
  await expect(times.getByRole('button', { name: 'Use these times' })).toBeVisible()
  expect(errors).toEqual([])
})

test('failures: rejection and permission problems use no credit; expired access → reconnect; explicit retry; temporary limits retry later', async ({ page }) => {
  await login(page, users.a)
  const before = (await rows()).used

  let jobId = await publishTo(page, /Google Business Profile/, { caption: 'Open on Sunday [mock:reject]' })
  await expect(page.locator(`#job-${jobId}`).getByText('The platform did not accept this post. Change the text and try again.')).toBeVisible()
  await expect(page.locator(`#job-${jobId}`).getByRole('button', { name: 'Try again' })).toHaveCount(0)

  jobId = await publishTo(page, /Facebook/, { caption: 'Big sale [mock:expired]' })
  await expect(page.locator(`#job-${jobId}`).getByText('Access to this account has expired. Reconnect the account, then try again.')).toBeVisible()
  await expect(page.locator(`#job-${jobId}`).getByRole('link', { name: 'Reconnect account' })).toBeVisible()
  expect((await rows()).accounts.find((a) => a.channel === 'FACEBOOK')!.status).toBe('EXPIRED')

  // An expired account must be reconnected before it can publish again.
  await page.goto('/dashboard/accounts')
  await expect(page.getByText('Needs reconnect')).toBeVisible()
  await card(page, 'Facebook & Instagram').getByRole('link', { name: 'Reconnect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  expect((await rows()).accounts.find((a) => a.channel === 'FACEBOOK')!.status).toBe('CONNECTED')

  // A permission problem fails; the owner retries explicitly and every attempt is recorded.
  jobId = await publishTo(page, /Facebook/, { caption: 'Big sale [mock:permission]' })
  const failed = page.locator(`#job-${jobId}`)
  await expect(failed.getByText(/not allowed to post here/)).toBeVisible()
  await failed.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Trying again…')).toBeVisible()
  await expect(page.locator(`#job-${jobId}`).getByText('Attempts: 2', { exact: false })).toBeVisible()
  expect((await rows()).jobs.find((j) => j.id === jobId)!.status).toBe('FAILED')

  // A temporary rate limit is queued for a limited automatic retry.
  jobId = await publishTo(page, /Facebook/, { caption: 'Weekend offer [mock:rate_limit]' })
  await expect(page.locator(`#job-${jobId}`).getByText(/Will try again automatically/)).toBeVisible()
  expect((await rows()).used).toBe(before)
})

test('WhatsApp: opted-in customers only, approved template, per-recipient results, signed status webhooks and STOP', async ({ page, request }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto('/dashboard/accounts/whatsapp')
  await expect(page.getByRole('heading', { name: 'WhatsApp customers' })).toBeVisible()

  // Consent is required.
  await page.getByLabel('Name').fill('Ravi')
  await page.getByLabel('WhatsApp number').fill('98765 43210')
  await page.getByRole('button', { name: 'Add customer' }).click()
  await expect(page.getByText('Confirm the customer agreed to receive messages.')).toBeVisible()
  await page.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  await page.getByRole('button', { name: 'Add customer' }).click()
  await expect(page.getByRole('listitem', { name: 'Ravi' })).toBeVisible()
  for (const [name, phone] of [['Sunita', '98765 00000'], ['Opted out', '91234 56789']]) {
    await page.getByLabel('Name').fill(name)
    await page.getByLabel('WhatsApp number').fill(phone)
    await page.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
    await page.getByRole('button', { name: 'Add customer' }).click()
    await expect(page.getByRole('listitem', { name })).toBeVisible()
  }
  await page.getByRole('listitem', { name: 'Opted out' }).getByRole('button', { name: 'Stop messages' }).click()
  await expect(page.getByRole('listitem', { name: 'Opted out' }).getByText('Stopped')).toBeVisible()

  await openPublish(page)
  await page.getByRole('checkbox', { name: /WhatsApp/ }).first().check()
  await page.getByLabel('Approved message template').selectOption({ label: 'festival_offer (en)' })
  await expect(page.getByLabel('Value for {{1}}')).not.toHaveValue('')
  // Customers who opted out are not offered.
  await expect(page.getByRole('checkbox', { name: /Opted out/ })).toHaveCount(0)
  await page.getByRole('checkbox', { name: /Select all/ }).check()
  await expect(page.getByLabel('Preview').getByText(/Hello! /)).toBeVisible()
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Send now' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)
  const jobId = new URL(page.url()).searchParams.get('job')!
  await expect(page.locator(`#job-${jobId}`).getByText('1 sent · 0 delivered · 0 read · 1 failed')).toBeVisible()

  // Meta status webhook (signed with the app secret) and a STOP reply from Ravi.
  const { messages } = await rows()
  const wamid = messages.find((m) => m.wamid)!.wamid!
  const body = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{ id: '100000000000001', changes: [{ field: 'messages', value: {
      metadata: { phone_number_id: '100000000000002' },
      statuses: [{ id: wamid, status: 'delivered', timestamp: '1', recipient_id: '919876543210' }],
      messages: [{ from: '919876543210', type: 'text', text: { body: 'STOP' } }],
    } }] }],
  })
  const signature = `sha256=${createHmac('sha256', metaAppSecret).update(body).digest('hex')}`
  const send = (sig: string) => request.post('/api/webhooks/meta', { data: Buffer.from(body), headers: { 'content-type': 'application/json', 'x-hub-signature-256': sig } })
  expect((await send('sha256=' + '0'.repeat(64))).status()).toBe(401)
  expect((await send(signature)).status()).toBe(200)
  expect((await send(signature)).status()).toBe(200) // duplicate delivery
  const after = await rows()
  expect(after.messages.find((m) => m.wamid === wamid)!.status).toBe('DELIVERED')
  expect(after.contacts.find((c) => c.name === 'Ravi')!.opted_out_by).toBe('customer')
  await page.reload()
  await expect(page.locator(`#job-${jobId}`).getByText('1 sent · 1 delivered · 0 read · 1 failed')).toBeVisible()
  expect(errors).toEqual([])
})

test('security: other owners see nothing; the browser cannot publish, read tokens or run the scheduler', async ({ page, request }) => {
  const b = await apiClientFor(users.b)
  const [accounts, jobs, creds] = await Promise.all([
    b.client.from('social_accounts').select('id'),
    b.client.from('publishing_jobs').select('id'),
    b.client.from('social_account_credentials' as never).select('*'),
  ])
  expect(accounts.data).toEqual([])
  expect(jobs.data).toEqual([])
  expect(creds.error).not.toBeNull()

  const a = await apiClientFor(users.a)
  const { data: own } = await a.client.from('publishing_jobs').select('id').limit(1)
  // Owner A cannot forge a publication or change a job directly.
  const forged = await a.client.from('publishing_jobs').update({ status: 'PUBLISHED' } as never).eq('id', own![0].id).select('id')
  expect(forged.error ?? (forged.data?.length === 0 ? 'no rows' : null)).not.toBeNull()
  const { data: account } = await a.client.from('social_accounts').select('id').limit(1).single()
  const noSecret = await a.client.rpc('publishing_create_job', {
    p_secret: 'not-the-secret-not-the-secret-not-the', p_content_id: ids.content, p_account_id: account!.id, p_scheduled_for: null,
    p_caption: 'x', p_media_asset_id: null, p_media_url: 'https://evil.example/x.jpg', p_media_path: null, p_payload: {}, p_metadata: {}, p_allow_repeat: true,
  })
  expect(noSecret.error?.message).toContain('publishing:forbidden')
  const read = await a.client.rpc('publishing_get_credentials', { p_secret: 'guess-guess-guess-guess-guess-guess-1', p_account_id: account!.id })
  expect(read.error).not.toBeNull()

  // Scheduler endpoint: secret required.
  expect((await request.post('/api/publishing/run')).status()).toBe(401)
  expect((await request.post('/api/publishing/run', { headers: { authorization: 'Bearer wrong' } })).status()).toBe(401)

  // Owner B cannot open owner A's publish page.
  await login(page, users.b)
  await page.goto(`/dashboard/content/${ids.content}/publish`)
  await expect(page.getByRole('heading', { name: 'Content not found' })).toBeVisible()
  await expect(page.getByText('Diwali rice offer')).toHaveCount(0)
})

test('disconnect cancels scheduled posts; pages fit a phone screen', async ({ page }) => {
  await login(page, users.a)
  const jobId = await publishTo(page, /Instagram/, { schedule: istIn(120), repeat: true })
  await expect(page.locator(`#job-${jobId}`).getByText('Scheduled', { exact: true })).toBeVisible()
  for (const path of ['/dashboard/publishing', `/dashboard/content/${ids.content}/publish`, '/dashboard/accounts', '/dashboard/accounts/whatsapp']) {
    await page.goto(path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  }

  await page.goto('/dashboard/accounts')
  const ig = card(page, 'Facebook & Instagram').getByRole('listitem').filter({ hasText: '@mock_shop' })
  await ig.getByRole('button', { name: 'Disconnect' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Disconnect' }).click()
  await expect(page.getByText('Account disconnected.')).toBeVisible()
  await expect(card(page, 'Facebook & Instagram').getByText('@mock_shop', { exact: true })).toHaveCount(0)
  const r = await rows()
  expect(r.accounts.find((a) => a.channel === 'INSTAGRAM')!.status).toBe('DISCONNECTED')
  expect(r.jobs.find((j) => j.id === jobId)!.status).toBe('CANCELLED')
})
