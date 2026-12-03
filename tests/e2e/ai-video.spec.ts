import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Premium AI video with the MOCK video provider (VIDEO_PROVIDER=mock): one 8-second clip for the whole reel, made from
 * the saved scenes, one 'ai_video' credit (released when it fails), behind every scene without a picture, and the
 * reel MP4 made with it. Needs E2E_PLAN=premium (temporary Premium subscription for user A, see README); user B (Free) sees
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

const scenesOf = (page: Page) => page.getByRole('list', { name: 'Scenes' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: /^Scene \d+/ }) })

async function used() {
  const { client } = await apiClientFor(users.a)
  const row = ((await client.rpc('billing_usage_summary')).data ?? []).find((r) => r.feature_key === 'ai_video')
  return { used: row?.used ?? -1, reserved: row?.reserved ?? -1, limit: row?.monthly_limit ?? -1 }
}

test('Premium: one AI video for the whole reel → behind every scene without a picture → reel MP4 made with it; a refused video is not charged', async ({ page }) => {
  const errors = trackPageErrors(page)
  expect(await used()).toMatchObject({ used: 0, limit: 12 })
  await login(page, users.a)
  await page.goto(`/dashboard/content/${reelId}/storyboard`)

  // One button below the storyboard (not one per scene).
  const panel = page.getByRole('region', { name: 'AI video for the whole reel' })
  await expect(panel.getByText('12 of 12 AI videos left this month')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Make AI video for this reel (8 s)' })).toHaveCount(1)
  await expect(scenesOf(page).first().getByRole('button', { name: /Make AI video/ })).toHaveCount(0)

  // The saved scenes include one the AI refuses → nothing charged.
  await panel.getByRole('button', { name: 'Make AI video for this reel (8 s)' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make AI video' }).click()
  await expect(panel.getByText(/The AI could not make this video/)).toBeVisible({ timeout: 60_000 })
  await expect.poll(async () => (await used()).reserved, { timeout: 15_000 }).toBe(0)
  expect((await used()).used).toBe(0)

  // The owner changes that scene's "what to show" and saves; the video is made from the saved scenes.
  const { client } = await apiClientFor(users.a)
  await client.from('content_items').update({ storyboard: storyboard(['Close-up of cashews in a steel bowl', 'Shop counter', 'Farmer at the counter']) } as never).eq('id', reelId)
  await page.reload()
  await panel.getByRole('button', { name: 'Make AI video for this reel (8 s)' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make AI video' }).click()
  await expect(page.getByText('AI video is ready. It now plays behind your scenes.')).toBeVisible({ timeout: 60_000 })
  await expect(panel.getByText('In use behind your scenes (preview and reel video).')).toBeVisible({ timeout: 15_000 })
  await expect(panel.getByText('11 of 12 AI videos left this month')).toBeVisible()
  await expect(page.getByText("Scenes without a picture show the reel's AI video.")).toBeVisible()
  // The preview plays it behind the scenes.
  await expect(page.getByRole('img', { name: 'Reel preview' }).locator('video')).toHaveCount(1)
  expect(await used()).toMatchObject({ used: 1, reserved: 0 })

  const { data: clips } = await client.from('media_assets').select('id, status, storage_path, mime_type, width, height, metadata').eq('asset_type', 'VIDEO').eq('content_item_id', reelId)
  const ready = clips!.filter((c) => c.status === 'READY')
  expect(ready).toHaveLength(1)
  expect(ready[0]).toMatchObject({ mime_type: 'video/mp4', width: 720, height: 1280, metadata: { kind: 'ai_clip', scope: 'reel' } })
  expect(ready[0].storage_path).toMatch(new RegExp(`/videos/${reelId}/clips/[0-9a-f-]{36}\\.mp4$`))
  expect(clips!.filter((c) => c.status === 'FAILED')).toHaveLength(1)
  // The storyboard itself is unchanged (the reel's AI video is not a scene picture).
  const { data: item } = await client.from('content_items').select('storyboard').eq('id', reelId).single()
  expect((item!.storyboard as { scenes: { asset_id: string | null }[] }).scenes.every((s) => s.asset_id === null)).toBe(true)

  // The reel video is made with it; making the video keeps the AI video.
  await page.getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText(/Your video \(\d+ s\)/)).toBeVisible({ timeout: 90_000 })
  const { data: after } = await client.from('media_assets').select('metadata, status').eq('asset_type', 'VIDEO').eq('content_item_id', reelId)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'reel_video')).toHaveLength(1)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'ai_clip' && r.status === 'READY')).toHaveLength(1)

  // Removing it brings back the shop photos (the credit is not given back).
  await panel.getByRole('button', { name: 'Remove AI video' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove AI video' }).click()
  await expect(page.getByText('AI video removed.')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Make AI video for this reel (8 s)' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Reel preview' }).locator('video')).toHaveCount(0)
  expect((await client.from('media_assets').select('id').eq('id', ready[0].id)).data).toEqual([])
  expect((await used()).used).toBe(1)

  // The AI video is never offered as a post on its own.
  await client.from('content_items').update({ status: 'READY' } as never).eq('id', reelId)
  await page.goto('/dashboard/accounts')
  await page.locator('div[aria-label="Facebook & Instagram"]').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  await page.goto(`/dashboard/content/${reelId}/publish`)
  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  await expect(page.getByRole('group', { name: 'Picture or reel video' }).locator('video')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('Free plan: AI video is shown as a Premium feature; other owners cannot see clips', async ({ page }) => {
  await login(page, users.b)
  await page.goto(`/dashboard/content/${bReelId}/storyboard`)
  // Shown once below the storyboard.
  await expect(page.getByText('AI video for reels: Premium plan.')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Make AI video/ })).toHaveCount(0)
  // Nobody can claim another owner's clip either.
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('media_assets').select('id').eq('asset_type', 'VIDEO').limit(1)
  const b = await apiClientFor(users.b)
  expect((await b.client.from('media_assets').select('id').in('id', (data ?? []).map((r) => r.id))).data).toEqual([])
})
