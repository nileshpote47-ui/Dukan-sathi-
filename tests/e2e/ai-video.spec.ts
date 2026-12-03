import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Premium AI video clips with the MOCK video provider (VIDEO_PROVIDER=mock): an 8-second clip for a storyboard scene,
 * one 'ai_video' credit per clip (released when it fails), the clip as the scene's moving background, and the reel MP4
 * made with it. Needs E2E_PLAN=premium (temporary Premium subscription for user A, see README); user B (Free) sees
 * that AI video is a Premium feature.
 */
test.describe.configure({ mode: 'serial', timeout: 180_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(process.env.E2E_PLAN !== 'premium', 'Needs a temporary Premium subscription for user A (E2E_PLAN=premium, see README)')

let reelId = ''
let bReelId = ''

const scene = (n: number, visual: string) => ({
  id: crypto.randomUUID(),
  scene_type: n === 0 ? 'TEXT' : 'IMAGE',
  duration_seconds: 4,
  on_screen_text: `Scene ${n + 1} text`,
  voiceover_text: '',
  visual_prompt: visual,
  transition: 'fade',
  asset_id: null,
})
const storyboard = (visuals: string[]) => ({ version: 1, title: 'Cashew reel', hook: 'Fresh cashews', language: 'en', total_duration: 12, scenes: visuals.map((v, i) => scene(i, v)) })

test.beforeAll(async () => {
  test.setTimeout(420_000)
  const a = await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  const b = await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
  console.log(`[e2e] waiting for a Premium subscription for business ${a.businessId}`)
  await expect
    .poll(async () => (await a.client.from('business_subscriptions').select('id').eq('status', 'ACTIVE')).data?.length ?? 0, { timeout: 360_000, intervals: [5_000] })
    .toBeGreaterThan(0)
  const insert = async (client: typeof a.client, businessId: string, visuals: string[]) => {
    const { data, error } = await client
      .from('content_items')
      .insert({ business_id: businessId, title: 'Cashew reel', content_type: 'REEL', product_name: 'Cashews', storyboard: storyboard(visuals) } as never)
      .select('id')
      .single()
    expect(error).toBeNull()
    return data!.id as string
  }
  reelId = await insert(a.client, a.businessId, ['Close-up of cashews in a steel bowl', '[mock:blocked] something the AI refuses', 'Shop counter'])
  bReelId = await insert(b.client, b.businessId, ['Phones on a shelf', 'Counter', 'Shop front'])
})

test.afterAll(async () => {
  const { client, userId } = await apiClientFor(users.a)
  for (const folder of [`${userId}/videos/${reelId}`, `${userId}/videos/${reelId}/clips`]) {
    const { data } = await client.storage.from('business-media').list(folder)
    const files = (data ?? []).filter((f) => f.id)
    if (files.length) await client.storage.from('business-media').remove(files.map((f) => `${folder}/${f.name}`))
  }
  await cleanupBusinesses(users.a, users.b)
})

const scenesOf = (page: Page) => page.getByRole('list', { name: 'Scenes' }).getByRole('listitem').filter({ has: page.getByRole('heading', { name: /^Scene \d+$/ }) })

async function used() {
  const { client } = await apiClientFor(users.a)
  const row = ((await client.rpc('billing_usage_summary')).data ?? []).find((r) => r.feature_key === 'ai_video')
  return { used: row?.used ?? -1, reserved: row?.reserved ?? -1, limit: row?.monthly_limit ?? -1 }
}

test('Premium: AI video for a scene → scene background → saved → reel MP4 made with it; a refused clip is not charged', async ({ page }) => {
  const errors = trackPageErrors(page)
  expect(await used()).toMatchObject({ used: 0, limit: 12 })
  await login(page, users.a)
  await page.goto(`/dashboard/content/${reelId}/storyboard`)

  // Scene 1: open its picture section and make the clip.
  const first = scenesOf(page).first()
  await first.getByText('Add a picture to this scene').click()
  await expect(first.getByText('12 of 12 AI videos left this month')).toBeVisible()
  await first.getByRole('button', { name: 'Make AI video (8 s)' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make AI video' }).click()
  await expect(page.getByText('AI video is ready and added to the scene. Save the storyboard.')).toBeVisible({ timeout: 60_000 })
  await expect(first.getByText('11 of 12 AI videos left this month')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Reel preview' }).locator('video')).toHaveCount(1)

  // Scene 2: the AI refuses it → failed, credit released.
  const second = scenesOf(page).nth(1)
  await second.getByText('Add a picture to this scene').click()
  await second.getByRole('button', { name: 'Make AI video (8 s)' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make AI video' }).click()
  await expect(second.getByText(/The AI could not make a video for this scene/)).toBeVisible({ timeout: 60_000 })
  await expect.poll(async () => (await used()).used, { timeout: 15_000 }).toBe(1)
  expect((await used()).reserved).toBe(0)

  // Save: the scene now uses the clip.
  await page.getByRole('button', { name: 'Save storyboard' }).click()
  await expect(page.getByText('Storyboard saved.')).toBeVisible()
  const { client } = await apiClientFor(users.a)
  const { data: clips } = await client.from('media_assets').select('id, status, storage_path, mime_type, width, height, metadata').eq('asset_type', 'VIDEO').eq('content_item_id', reelId)
  const ready = clips!.filter((c) => c.status === 'READY')
  expect(ready).toHaveLength(1)
  expect(ready[0]).toMatchObject({ mime_type: 'video/mp4', width: 720, height: 1280, metadata: { kind: 'ai_clip' } })
  expect(ready[0].storage_path).toMatch(new RegExp(`/videos/${reelId}/clips/[0-9a-f-]{36}\\.mp4$`))
  expect(clips!.filter((c) => c.status === 'FAILED')).toHaveLength(1)
  const { data: item } = await client.from('content_items').select('storyboard').eq('id', reelId).single()
  expect((item!.storyboard as { scenes: { asset_id: string | null }[] }).scenes[0].asset_id).toBe(ready[0].id)

  // The reel video is made with the clip as scene 1's background; making it keeps the clip.
  await page.getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText(/Your video \(\d+ s\)/)).toBeVisible({ timeout: 90_000 })
  const { data: after } = await client.from('media_assets').select('metadata, status').eq('asset_type', 'VIDEO').eq('content_item_id', reelId)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'reel_video')).toHaveLength(1)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'ai_clip' && r.status === 'READY')).toHaveLength(1)

  // The clip is not offered as a post on its own.
  await client.from('content_items').update({ status: 'READY' } as never).eq('id', reelId)
  await page.goto('/dashboard/accounts')
  await page.locator('div[aria-label="Facebook & Instagram"]').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  await page.goto(`/dashboard/content/${reelId}/publish`)
  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  // Only the reel video is offered (the AI clip has no text and is never posted alone).
  await expect(page.getByRole('group', { name: 'Picture or reel video' }).locator('video')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('Free plan: AI video is shown as a Premium feature; other owners cannot see clips', async ({ page }) => {
  await login(page, users.b)
  await page.goto(`/dashboard/content/${bReelId}/storyboard`)
  const first = scenesOf(page).first()
  await first.getByText('Add a picture to this scene').click()
  await expect(first.getByText('AI video for scenes: Premium plan.')).toBeVisible()
  await expect(first.getByRole('button', { name: 'Make AI video (8 s)' })).toHaveCount(0)
  // Nobody can claim another owner's clip either.
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('media_assets').select('id').eq('asset_type', 'VIDEO').limit(1)
  const b = await apiClientFor(users.b)
  expect((await b.client.from('media_assets').select('id').in('id', (data ?? []).map((r) => r.id))).data).toEqual([])
})
