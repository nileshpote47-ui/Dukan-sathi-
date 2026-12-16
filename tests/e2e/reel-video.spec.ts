import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, openFold, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Reel video (MP4) made in the browser from the saved storyboard, then published as a Reel / Short with MOCK
 * providers (PUBLISHING_PROVIDER=mock, VOICE_PROVIDER=mock). Headless Chromium has an H.264 encoder but no AAC
 * encoder, so voiced videos here carry Opus sound — which also exercises the "Instagram needs AAC" rule.
 *   Free plan (default): make, remake with voiceover, security, publish a Facebook Reel.
 *   E2E_PLAN=premium (temporary Premium subscription for user A, see README): Facebook Reel + YouTube Short at once,
 *   Instagram refuses the Opus sound.
 */
test.describe.configure({ mode: 'serial', timeout: 180_000 })
test.skip(!hasTestUsers || !process.env.PUBLISHING_SERVER_SECRET, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')
const premium = process.env.E2E_PLAN === 'premium'

let reelId = ''
let businessId = ''

const scene = (n: number, type: string, text: string, voice: string) => ({
  id: crypto.randomUUID(),
  scene_type: type,
  duration_seconds: 4,
  on_screen_text: text,
  voiceover_text: voice,
  visual_prompt: 'Inside the shop',
  transition: n === 2 ? 'cut' : 'fade',
  asset_id: null,
})

test.beforeAll(async () => {
  test.setTimeout(420_000)
  const a = await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
  businessId = a.businessId
  if (premium) {
    console.log(`[e2e] waiting for a Premium subscription for business ${a.businessId}`)
    await expect
      .poll(async () => (await a.client.from('business_subscriptions').select('id').eq('status', 'ACTIVE')).data?.length ?? 0, { timeout: 360_000, intervals: [5_000] })
      .toBeGreaterThan(0)
  }
  const storyboard = {
    version: 1,
    title: 'Diwali reel',
    hook: 'दिवाळी ऑफर!',
    language: 'mr',
    total_duration: 12,
    scenes: [
      scene(0, 'TEXT', 'दिवाळी ऑफर! काजू ₹899/kg', 'दिवाळीसाठी खास ऑफर, काजू ₹899 किलो'),
      scene(1, 'IMAGE', 'ताजे ड्राय फ्रूट्स', 'ताजे आणि स्वच्छ ड्राय फ्रूट्स'),
      scene(2, 'CTA', 'आजच भेट द्या', 'आजच दुकानात या'),
    ],
  }
  const { data, error } = await a.client
    .from('content_items')
    .insert({ business_id: a.businessId, title: 'Diwali reel', content_type: 'REEL', language: 'mr', product_name: 'Cashews', storyboard, generated_copy: { reel_hook: 'दिवाळी ऑफर!', reel_script: 'काजू ₹899 किलो.', call_to_action: 'आजच भेट द्या', primary_text: 'Diwali cashew offer at Shree Ganesh Kirana' } } as never)
    .select('id')
    .single()
  expect(error).toBeNull()
  reelId = data!.id
  const ready = await a.client.from('content_items').update({ status: 'READY' } as never).eq('id', reelId).select('status')
  expect(ready.error).toBeNull()
  expect(ready.data).toEqual([{ status: 'READY' }])
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  for (const folder of [`${userId}/videos/${reelId}`, `${userId}/voiceovers/${reelId}`, `${userId}/publishing`]) {
    const { data } = await client.storage.from('business-media').list(folder)
    const files = (data ?? []).filter((f) => f.id)
    if (files.length) await client.storage.from('business-media').remove(files.map((f) => `${folder}/${f.name}`))
  }
  await cleanupBusinesses(users.a, users.b)
})

async function videos() {
  const { client, userId } = await apiClientFor(users.a)
  const { data } = await client.from('media_assets').select('id, asset_type, status, storage_path, mime_type, width, height, file_size, metadata').eq('asset_type', 'VIDEO')
  const files = (await client.storage.from('business-media').list(`${userId}/videos/${reelId}`)).data ?? []
  return { rows: data ?? [], files: files.map((f) => `${userId}/videos/${reelId}/${f.name}`) }
}

async function makeVideo(page: Page, label: 'Make video' | 'Make video again') {
  await page.getByRole('button', { name: label }).click()
  await expect(page.getByText(/Making the video… \d+%|Saving the video…|Checking the video…/).first()).toBeVisible()
  await expect(page.getByText('Your reel video is ready.').or(page.getByText(/Your video \(\d+ s\)/))).toBeVisible({ timeout: 90_000 })
}

test('make the reel video from the saved storyboard, then again with the voiceover (one current video)', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto(`/dashboard/content/${reelId}/storyboard`)
  await expect(page.getByRole('heading', { name: 'Reel video (MP4)' })).toBeVisible()
  // Voice and music sit in the video card, folded, right above "Make video" (stage 34).
  await expect(page.getByTestId('voice-fold')).toContainText('Optional · a natural Indian voice reads your lines')
  await expect(page.getByTestId('music-fold')).toBeVisible()

  await makeVideo(page, 'Make video')
  await expect(page.getByLabel('Reel video')).toBeVisible()
  await expect(page.getByText('Your video (12 s)')).toBeVisible()
  let v = await videos()
  expect(v.rows).toHaveLength(1)
  expect(v.rows[0]).toMatchObject({ status: 'READY', mime_type: 'video/mp4', width: 720, height: 1280, metadata: { kind: 'reel_video', duration: 12, video_codec: 'avc1', audio_codec: null } })
  expect(v.rows[0].storage_path).toMatch(new RegExp(`/videos/${reelId}/[0-9a-f-]{36}\\.mp4$`))
  expect(v.files).toEqual([v.rows[0].storage_path])
  const first = v.rows[0].storage_path
  await expect(page.getByRole('link', { name: 'Download MP4' })).toBeVisible()

  // Voiceover (mock), then a new video with the voice: the old video and its file are replaced.
  // The main button is now "Publish as Reel / Short"; the voice is folded above it, making the video again below it.
  await expect(page.getByRole('link', { name: 'Publish as Reel / Short' })).toBeVisible()
  await page.getByTestId('voice-fold').locator('summary').click()
  await page.getByRole('button', { name: 'Make voiceover' }).click()
  await expect(page.getByLabel('Reel voiceover')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('voice-fold')).toContainText(/Voice added · /)
  await makeVideo(page, 'Make video again')
  await expect.poll(async () => (await videos()).rows[0]?.storage_path, { timeout: 30_000 }).not.toBe(first)
  v = await videos()
  expect(v.rows).toHaveLength(1)
  expect(v.files).toEqual([v.rows[0].storage_path])
  // Chromium has no AAC encoder: Opus sound, and the page says Instagram needs another browser.
  expect(v.rows[0].metadata).toMatchObject({ audio_codec: 'Opus' })
  await expect(page.getByText(/could not add the sound in the format Instagram needs/)).toBeVisible()

  // The video is listed with the reel's media and in the media library.
  await page.goto(`/dashboard/content/${reelId}`)
  await expect(page.getByLabel('Posters & media').locator('video')).toHaveCount(1)
  await page.goto('/dashboard/media?type=VIDEO')
  await expect(page.locator('video')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('security: another owner cannot read the video, and a forged path is refused', async ({ page }) => {
  const v = await videos()
  const b = await apiClientFor(users.b)
  expect((await b.client.storage.from('business-media').download(v.rows[0].storage_path!)).error).not.toBeNull()
  expect((await b.client.from('media_assets').select('id').eq('asset_type', 'VIDEO')).data).toEqual([])
  // B cannot put an MP4 into A's folder, nor outside their own videos/publishing folders.
  const mp4 = new Uint8Array([0, 0, 0, 16, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 0, 0])
  const aUser = v.rows[0].storage_path!.split('/')[0]
  expect((await b.client.storage.from('business-media').upload(`${aUser}/videos/${reelId}/x.mp4`, mp4, { contentType: 'video/mp4' })).error).not.toBeNull()
  expect((await b.client.storage.from('business-media').upload(`${b.userId}/x.mp4`, mp4, { contentType: 'video/mp4' })).error).not.toBeNull()
  // B's page for A's reel is "not found".
  await login(page, users.b)
  await page.goto(`/dashboard/content/${reelId}/storyboard`)
  await expect(page.getByRole('heading', { name: /not found/i })).toBeVisible()
})

const card = (page: Page, name: string) => page.locator(`div[aria-label="${name}"]`)

test('Free plan: publish the video as a Facebook Reel', async ({ page }) => {
  test.skip(premium, 'Free plan test')
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto('/dashboard/accounts')
  await card(page, 'Facebook & Instagram').getByRole('link', { name: 'Facebook', exact: true }).click()
  await expect(page.getByText('1 account(s) connected.')).toBeVisible()

  await page.goto(`/dashboard/content/${reelId}/publish`)
  await openFold(page, 'publish-media')
  await expect(page.getByRole('group', { name: 'Picture or reel video' })).toBeVisible()
  await expect(page.getByLabel('Preview').locator('video')).toBeVisible()
  await openFold(page, 'publish-text')
  await page.getByLabel('Post text').fill('Diwali cashew offer — ₹899/kg')
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Publish now' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)
  await expect(page.getByText('Published on Facebook.')).toBeVisible()

  const { client } = await apiClientFor(users.a)
  const { data: jobs } = await client.from('publishing_jobs').select('channel, status, external_post_id, external_url, media_asset_id, metadata').eq('business_id', businessId)
  const v = await videos()
  expect(jobs).toHaveLength(1)
  expect(jobs![0]).toMatchObject({ channel: 'FACEBOOK', status: 'PUBLISHED', media_asset_id: v.rows[0].id })
  expect(jobs![0].external_post_id).toMatch(/^mock_reel_/)
  expect(jobs![0].external_url).toContain('/facebook/reel/')
  expect(jobs![0].metadata).toMatchObject({ media_kind: 'video' })
  expect(errors).toEqual([])
})

test('Premium: Facebook Reel + YouTube Short in one post; Instagram refuses Opus sound', async ({ page }) => {
  test.skip(!premium, 'Needs E2E_PLAN=premium (temporary Premium subscription, see README)')
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto('/dashboard/accounts')
  await card(page, 'Facebook & Instagram').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  await card(page, 'YouTube').getByRole('link', { name: 'Connect' }).click()
  await expect(card(page, 'YouTube').getByText('Mock Shop Channel', { exact: true })).toBeVisible()

  await page.goto(`/dashboard/content/${reelId}/publish`)
  // Instagram: the video's Opus sound is refused before anything is sent.
  await page.getByRole('checkbox', { name: /Instagram/ }).first().check()
  await expect(page.getByText(/Instagram cannot use this video's sound/)).toBeVisible()
  await page.getByRole('checkbox', { name: /Instagram/ }).first().uncheck()

  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  await page.getByRole('checkbox', { name: /YouTube/ }).first().check()
  await expect(page.getByText(/YouTube keeps videos uploaded by new apps private/)).toBeVisible()
  await openFold(page, 'publish-text')
  for (const field of await page.getByLabel(/Post text/).all()) await field.fill('Diwali cashew offer ₹899/kg')
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Publish now' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/)

  const { client } = await apiClientFor(users.a)
  await expect
    .poll(async () => ((await client.from('publishing_jobs').select('channel, status').eq('business_id', businessId)).data ?? []).map((j) => `${j.channel}:${j.status}`).sort(), { timeout: 30_000 })
    .toEqual(['FACEBOOK:PUBLISHED', 'YOUTUBE:PUBLISHED'])
  const { data: yt } = await client.from('publishing_jobs').select('external_url').eq('channel', 'YOUTUBE').single()
  expect(yt!.external_url).toContain('/youtube/reel/')
  expect(errors).toEqual([])
})
