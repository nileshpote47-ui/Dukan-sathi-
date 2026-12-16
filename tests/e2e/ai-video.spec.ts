import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, openFold, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Premium AI video in parts (owner's request, 2026-12-05) with the MOCK AI writer and MOCK video provider
 * (AI_PROVIDER=mock, VIDEO_PROVIDER=mock). AI writes the parts (about 8-10 s of whole scenes each) from the SAVED
 * storyboard for one 'ai_text_generation' credit; the owner makes each part's video one by one ('ai_video', given back
 * when it fails); a part's video plays behind its scenes without a picture and goes into the reel MP4. When the
 * storyboard changes, the parts are written again. Needs E2E_PLAN=premium (temporary Premium subscription for user A,
 * see README); user B (Free) sees that AI video is a Premium feature.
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
      .insert({ business_id: businessId, title: 'Cashew reel', content_type: 'REEL', language: 'en', product_name: 'Cashews', storyboard: storyboard(visuals) } as never)
      .select('id')
      .single()
    expect(error).toBeNull()
    return data!.id as string
  }
  // The AI writer fails on the first try (not charged).
  reelId = await insert(a.client, a.businessId, ['Close-up of cashews in a steel bowl', 'Shop counter [mock:parts-fail]', 'Farmer at the counter'])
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

async function used(feature = 'ai_video') {
  const { client } = await apiClientFor(users.a)
  const row = ((await client.rpc('billing_usage_summary')).data ?? []).find((r) => r.feature_key === feature)
  return { used: row?.used ?? -1, reserved: row?.reserved ?? -1, limit: row?.monthly_limit ?? -1 }
}

async function clipsOf(id: string) {
  const { client } = await apiClientFor(users.a)
  const { data } = await client
    .from('media_assets')
    .select('id, status, storage_path, mime_type, width, height, metadata')
    .eq('asset_type', 'VIDEO')
    .eq('content_item_id', id)
    .eq('metadata->>kind', 'ai_clip')
  return data ?? []
}

async function planOf(id: string) {
  const { client } = await apiClientFor(users.a)
  const { data } = await client.from('content_items').select('ai_video_plan').eq('id', id).single()
  return data!.ai_video_plan as { key: string; parts: { id: string; scene_ids: string[]; start: number; end: number; summary: string; prompt: string }[] } | null
}

async function setScenes(visuals: string[]) {
  const { client } = await apiClientFor(users.a)
  const { error } = await client.from('content_items').update({ storyboard: storyboard(visuals) } as never).eq('id', reelId)
  expect(error).toBeNull()
}

test('Premium: AI writes the parts → the owner makes part 1, then part 2 → videos behind their scenes → reel MP4; failures are not charged', async ({ page }) => {
  const errors = trackPageErrors(page)
  expect(await used()).toMatchObject({ used: 0, limit: 12 })
  const writes = (await used('ai_text_generation')).used
  await login(page, users.a)
  await page.goto(`/dashboard/content/${reelId}/storyboard`)

  // AI video is folded under the scenes ("Optional"); before the parts are written: how many parts this reel needs,
  // and one button (not one per scene).
  const fold = page.getByTestId('ai-video-fold')
  await expect(fold).toContainText('Optional · a moving AI video behind your scenes')
  await fold.locator('summary').click()
  const panel = page.getByRole('region', { name: 'AI video for the reel (in parts)' })
  await expect(panel.getByText('Your reel is 12 seconds long, so its AI video is made in 2 part(s) of about 8–10 seconds.', { exact: false })).toBeVisible()
  await expect(panel.getByRole('button', { name: /Make part/ })).toHaveCount(0)
  await expect(scenesOf(page).first().getByRole('button', { name: /AI video/ })).toHaveCount(0)

  // The AI writer fails → a friendly message, nothing charged, nothing saved.
  await panel.getByRole('button', { name: 'Write AI video parts' }).click()
  await expect(panel.getByRole('alert')).toBeVisible({ timeout: 30_000 })
  expect(await used('ai_text_generation')).toMatchObject({ used: writes, reserved: 0 })
  expect(await planOf(reelId)).toBeNull()

  // The owner fixes the scenes (one the video AI refuses) and saves; AI writes the parts from the saved scenes.
  await setScenes(['Close-up of cashews in a steel bowl', '[mock:blocked] something the AI refuses', 'Shop counter'])
  await page.reload()
  await fold.locator('summary').click()
  await panel.getByRole('button', { name: 'Write AI video parts' }).click()
  await expect(page.getByText('The AI video parts are written. Now make the video for part 1.')).toBeVisible({ timeout: 30_000 })
  expect(await used('ai_text_generation')).toMatchObject({ used: writes + 1, reserved: 0 })
  const list = panel.getByRole('list', { name: 'AI video parts' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  const part1 = list.getByRole('listitem', { name: 'Part 1', exact: true })
  const part2 = list.getByRole('listitem', { name: 'Part 2', exact: true })
  await expect(part1).toContainText('0–4 s · scene 1')
  await expect(part1).toContainText('Part 1: Scene 1 text')
  await expect(part2).toContainText('4–12 s · scenes 2–3')
  await expect(part2).toContainText('Part 2: Scene 2 text')
  await expect(panel.getByText('12 of 12 AI videos left this month')).toBeVisible()

  // Saved on the reel: each part is whole scenes of at most 10 s, with its own direction for the video AI.
  const first = await planOf(reelId)
  expect(first!.parts.map((p) => [p.start, p.end, p.scene_ids.length])).toEqual([
    [0, 4, 1],
    [4, 12, 2],
  ])
  expect(first!.parts[1].prompt).toContain('[mock:blocked]')

  // Part 1 first; the page then asks for part 2.
  await part1.getByRole('button', { name: 'Make part 1 video' }).click()
  await expect(page.getByRole('dialog', { name: 'Make the video for part 1?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText('Part 1 video is ready. Now make the video for part 2.')).toBeVisible({ timeout: 60_000 })
  await expect(part1.getByRole('button', { name: 'Make part 1 again' })).toBeVisible({ timeout: 15_000 })
  await expect(part1.locator('video')).toHaveCount(1)
  expect(await used()).toMatchObject({ used: 1, reserved: 0 })

  // Part 2's scenes are refused by the video AI → not charged.
  await part2.getByRole('button', { name: 'Make part 2 video' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make video' }).click()
  await expect(panel.getByText(/The AI could not make this video/)).toBeVisible({ timeout: 60_000 })
  await expect(panel.getByText('11 of 12 AI videos left this month')).toBeVisible()
  await expect.poll(async () => (await used()).reserved, { timeout: 15_000 }).toBe(0)
  expect((await used()).used).toBe(1)

  // The owner changes the scenes after the parts were written → the parts must be written again first.
  await setScenes(['Close-up of cashews in a steel bowl', 'Shop counter', 'Farmer at the counter'])
  await page.reload()
  await fold.locator('summary').click()
  await expect(panel.getByText('You changed the storyboard after the parts were written.', { exact: false })).toBeVisible()
  await expect(part1.getByRole('button', { name: 'Make part 1 again' })).toBeDisabled()
  await expect(part2.getByRole('button', { name: 'Make part 2 video' })).toBeDisabled()
  await panel.getByRole('button', { name: 'Write the parts again' }).click()
  // Part 1 has a video, so the owner is asked first.
  await page.getByRole('dialog', { name: 'Write the AI video parts again?' }).getByRole('button', { name: 'Write the parts again' }).click()
  await expect(page.getByText('The AI video parts are written. Now make the video for part 1.')).toBeVisible({ timeout: 30_000 })
  expect(await used('ai_text_generation')).toMatchObject({ used: writes + 2, reserved: 0 })
  await expect(panel.getByText('You changed the storyboard', { exact: false })).toHaveCount(0)
  await expect(part1.locator('video')).toHaveCount(0)
  // The old parts' videos (and the refused one) are removed; the plan is new.
  expect(await clipsOf(reelId)).toEqual([])
  const plan = await planOf(reelId)
  expect(plan!.key).not.toBe(first!.key)
  expect(plan!.parts.map((p) => p.id)).not.toContain(first!.parts[0].id)

  // Part 1, then part 2.
  await part1.getByRole('button', { name: 'Make part 1 video' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText('Part 1 video is ready. Now make the video for part 2.')).toBeVisible({ timeout: 60_000 })
  await expect(part2.getByRole('button', { name: 'Make part 2 video' })).toBeEnabled({ timeout: 15_000 })
  await part2.getByRole('button', { name: 'Make part 2 video' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText("All parts' videos are ready. They now play behind your scenes.")).toBeVisible({ timeout: 60_000 })
  await expect(part2.locator('video')).toHaveCount(1, { timeout: 15_000 })
  await expect(panel.getByText('9 of 12 AI videos left this month')).toBeVisible()
  expect(await used()).toMatchObject({ used: 3, reserved: 0 })

  // One current video per part, stored with its part.
  const ready = (await clipsOf(reelId)).filter((c) => c.status === 'READY')
  expect(ready).toHaveLength(2)
  for (const clip of ready) {
    expect(clip).toMatchObject({ mime_type: 'video/mp4', width: 720, height: 1280, metadata: { kind: 'ai_clip', scope: 'part' } })
    expect(clip.storage_path).toMatch(new RegExp(`/videos/${reelId}/clips/[0-9a-f-]{36}\\.mp4$`))
  }
  expect(ready.map((c) => (c.metadata as { part_id: string }).part_id).sort()).toEqual(plan!.parts.map((p) => p.id).sort())

  // Both play behind their scenes in the preview; the storyboard itself is unchanged.
  await expect(page.getByText('Scenes without a picture show the AI video of their part.')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Reel preview' }).locator('video')).toHaveCount(2)
  const { client } = await apiClientFor(users.a)
  const { data: item } = await client.from('content_items').select('storyboard').eq('id', reelId).single()
  expect((item!.storyboard as { scenes: { asset_id: string | null }[] }).scenes.every((s) => s.asset_id === null)).toBe(true)

  // The reel video is made with them; making the video keeps the parts' videos.
  await page.getByRole('button', { name: 'Make video' }).click()
  await expect(page.getByText(/Your video \(\d+ s\)/)).toBeVisible({ timeout: 90_000 })
  const { data: after } = await client.from('media_assets').select('metadata, status').eq('asset_type', 'VIDEO').eq('content_item_id', reelId)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'reel_video')).toHaveLength(1)
  expect(after!.filter((r) => (r.metadata as { kind?: string }).kind === 'ai_clip' && r.status === 'READY')).toHaveLength(2)

  // Removing part 2's video brings back the shop photos there (the credit is not given back).
  await part2.getByRole('button', { name: 'Remove AI video' }).click()
  await page.getByRole('dialog', { name: "Remove this part's video?" }).getByRole('button', { name: 'Remove AI video' }).click()
  await expect(page.getByText('AI video removed.')).toBeVisible()
  await expect(part2.getByRole('button', { name: 'Make part 2 video' })).toBeVisible()
  // Once the reel video exists the scene preview is folded (stage 34): open it to see the parts' videos.
  await openFold(page, 'scene-preview')
  await expect(page.getByRole('img', { name: 'Reel preview' }).locator('video')).toHaveCount(1)
  expect((await clipsOf(reelId)).filter((c) => c.status === 'READY')).toHaveLength(1)
  expect((await used()).used).toBe(3)

  // The parts' videos are never offered as a post on their own.
  await client.from('content_items').update({ status: 'READY' } as never).eq('id', reelId)
  await page.goto('/dashboard/accounts')
  await page.locator('div[aria-label="Facebook & Instagram"]').getByRole('link', { name: 'Connect' }).click()
  await expect(page.getByText('2 account(s) connected.')).toBeVisible()
  await page.goto(`/dashboard/content/${reelId}/publish`)
  await page.getByRole('checkbox', { name: /Facebook/ }).first().check()
  await openFold(page, 'publish-media')
  await expect(page.getByRole('group', { name: 'Picture or reel video' }).locator('video')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('Free plan: AI video is shown as a Premium feature; other owners cannot see the parts or their videos', async ({ page }) => {
  await login(page, users.b)
  await page.goto(`/dashboard/content/${bReelId}/storyboard`)
  // Shown once below the storyboard.
  await expect(page.getByText('AI video for reels: Premium plan.')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Write AI video parts|Make part/ })).toHaveCount(0)
  // Nobody can read another owner's parts or claim their videos.
  const a = await apiClientFor(users.a)
  const { data } = await a.client.from('media_assets').select('id').eq('asset_type', 'VIDEO').limit(5)
  const b = await apiClientFor(users.b)
  expect((await b.client.from('media_assets').select('id').in('id', (data ?? []).map((r) => r.id))).data).toEqual([])
  expect((await b.client.from('content_items').select('ai_video_plan').eq('id', reelId)).data).toEqual([])
})
