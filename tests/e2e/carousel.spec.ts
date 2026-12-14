import { expect, test, type Page } from '@playwright/test'
import { mockPng } from '../../services/media/providers/mock'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, openFold, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Carousels (owner's request, 2026-12-04) with MOCK providers, on the Free plan:
 *   AI points → slides → edit / reorder / photos as slides → save (one saved-poster credit) → content page
 *   → re-open → save again (old slides removed) → publish to Instagram as one carousel post.
 * Needs the app started as in tests/e2e/README.md (AI_PROVIDER=mock, MEDIA_PROVIDER=mock,
 * PUBLISHING_PROVIDER=mock with PUBLISHING_SERVER_SECRET).
 */
test.describe.configure({ mode: 'serial', timeout: 150_000 })
test.skip(!hasTestUsers || !process.env.PUBLISHING_SERVER_SECRET, 'Set E2E_USER_* and PUBLISHING_SERVER_SECRET (see tests/e2e/README.md)')

let ids: { aUser: string; aBusiness: string; carousel: string; post: string }

test.beforeAll(async () => {
  const a = await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  await resetBusiness(users.b, 'B Mobiles', 'mobile_shop')
  const insert = async (row: Record<string, unknown>) => {
    const { data, error } = await a.client.from('content_items').insert(row as never).select('id').single()
    expect(error).toBeNull()
    return data!.id as string
  }
  ids = {
    aUser: a.userId,
    aBusiness: a.businessId,
    carousel: await insert({
      business_id: a.businessId,
      title: 'Diwali rice carousel',
      content_type: 'CAROUSEL',
      product_name: 'Basmati rice',
      price: '₹40/kg',
      generated_copy: {
        headline: 'Diwali rice sale',
        primary_text: 'Fresh rice and sweets at our shop this Diwali.',
        call_to_action: 'Visit today',
        hashtags: ['#Diwali', '#Shirur'],
        slide_points: 'Fresh basmati rice\nSweets 10% off\nOpen till 9 pm',
      },
    }),
    post: await insert({ business_id: a.businessId, title: 'Plain post', content_type: 'POST' }),
  }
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

async function state() {
  const { client } = await apiClientFor(users.a)
  const [item, assets, usage] = await Promise.all([
    client.from('content_items').select('carousel').eq('id', ids.carousel).single(),
    client.from('media_assets').select('id, asset_type, source_type, status, metadata, width, height'),
    client.rpc('billing_usage_summary'),
  ])
  const carousel = item.data?.carousel as { aspect_ratio: string; slides: { render_id: string; image_asset_id: string | null; texts: { headline: string } }[] } | null
  const all = assets.data ?? []
  return {
    carousel,
    slideAssets: all.filter((r) => (r.metadata as { kind?: string } | null)?.kind === 'carousel_slide'),
    photos: all.filter((r) => r.asset_type === 'IMAGE'),
    exports: (usage.data ?? []).find((u) => u.feature_key === 'media_export')?.used ?? 0,
  }
}

/** The saved carousel's slide list on the content page. */
const strip = (page: Page) => page.getByRole('list', { name: 'Slides' }).getByRole('listitem')
/** In the editor: one dot per slide under the swipeable preview. */
const dots = (page: Page) => page.getByRole('group', { name: 'Slides', exact: true }).getByRole('button')
const slideButton = (page: Page, n: number) => page.getByRole('button', { name: `Go to slide ${n}`, exact: true })
/** Swipe the preview picture sideways with a finger-like drag (owner's request: no arrow buttons). */
async function swipe(page: Page, direction: 'left' | 'right') {
  const preview = page.locator('[aria-roledescription="carousel"]')
  await preview.scrollIntoViewIfNeeded()
  const box = (await preview.boundingBox())!
  const y = box.y + box.height / 2
  const [from, to] = direction === 'left' ? [box.x + box.width * 0.8, box.x + box.width * 0.2] : [box.x + box.width * 0.2, box.x + box.width * 0.8]
  await page.mouse.move(from, y)
  await page.mouse.down()
  await page.mouse.move(to, y, { steps: 8 })
  await page.mouse.up()
}

test('carousel: AI points become slides; edit, reorder, photos as slides; save once, re-open, save again', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.goto(`/dashboard/content/${ids.carousel}`)
  await page.getByRole('link', { name: 'Make carousel' }).click()
  await expect(page.getByRole('heading', { name: 'Carousel' })).toBeVisible()
  // Nothing is made just by opening the editor.
  expect((await state()).slideAssets).toHaveLength(0)

  // Cover + one slide per AI point + closing slide; the owner's price is on the cover.
  await expect(dots(page)).toHaveCount(5)
  await expect(page.getByLabel('Slide text')).toHaveValue('Diwali rice sale')
  // The cover's badge is shown (its fold opens when it has text); design, size and shop details are folded.
  await expect(page.getByLabel(/^Offer or price badge/)).toHaveValue('₹40/kg')
  const design = page.getByTestId('carousel-design')
  await expect(design).toContainText('Design, size and shop details')
  await expect(page.getByLabel('Business name')).toBeHidden()
  await design.locator('summary').click()
  await expect(page.getByLabel('Business name')).toHaveValue('Shree Ganesh Kirana')

  // No arrow buttons: the owner swipes the picture itself (or uses the arrow keys); the first slide does not go back.
  await expect(page.getByRole('button', { name: /^(Previous|Next) slide$/ })).toHaveCount(0)
  await expect(page.getByText('Swipe the picture left or right to see the other slides.')).toBeVisible()
  await swipe(page, 'right')
  await expect(page.getByText('Slide 1 of 5')).toBeVisible()
  await swipe(page, 'left')
  await expect(page.getByText('Slide 2 of 5')).toBeVisible()
  await expect(page.getByLabel('Slide text')).toHaveValue('Fresh basmati rice')
  await page.locator('[aria-roledescription="carousel"]').press('ArrowRight')
  await expect(page.getByText('Slide 3 of 5')).toBeVisible()
  await page.locator('[aria-roledescription="carousel"]').press('ArrowLeft')
  await expect(page.getByText('Slide 2 of 5')).toBeVisible()
  await slideButton(page, 5).click()
  await expect(page.getByLabel('Slide text')).toHaveValue('Visit today')

  // All slides at a glance: folded away until opened.
  await expect(page.getByRole('list', { name: 'Slides' })).toHaveCount(0)
  await page.getByRole('button', { name: 'All slides (5)' }).click()
  await expect(strip(page)).toHaveCount(5)
  await strip(page).nth(1).getByRole('button').click()
  await expect(page.getByText('Slide 2 of 5')).toBeVisible()
  await page.getByRole('button', { name: 'All slides (5)' }).click()
  await expect(page.getByRole('list', { name: 'Slides' })).toHaveCount(0)

  // Edit slide 2 and move it one place to the right.
  await slideButton(page, 2).click()
  await page.getByLabel('Slide text').fill('Fresh basmati rice — new crop')
  await page.getByRole('button', { name: 'Move slide right' }).click()
  await expect(page.getByText('Slide 3 of 5')).toBeVisible()
  await expect(page.getByLabel('Slide text')).toHaveValue('Fresh basmati rice — new crop')
  await slideButton(page, 2).click()
  await expect(page.getByLabel('Slide text')).toHaveValue('Sweets 10% off')

  // Two photos at once become two new slides after the current one.
  await page.getByLabel('Add photos as slides').setInputFiles([
    { name: 'shop.png', mimeType: 'image/png', buffer: Buffer.from(mockPng(400, 500, 1)) },
    { name: 'rice.png', mimeType: 'image/png', buffer: Buffer.from(mockPng(400, 500, 2)) },
  ])
  await expect(page.getByText('2 photo slides added.')).toBeVisible({ timeout: 20_000 })
  await expect(dots(page)).toHaveCount(7)
  await expect(page.getByText('Slide 3 of 7')).toBeVisible()
  expect((await state()).photos).toHaveLength(2)

  // An empty slide cannot be saved; remove it.
  // The add buttons sit right under Save carousel.
  const saveBox = (await page.getByRole('button', { name: 'Save carousel' }).boundingBox())!
  const addBox = (await page.getByRole('button', { name: 'Add slide' }).boundingBox())!
  expect(addBox.y).toBeGreaterThan(saveBox.y)
  expect(addBox.y - (saveBox.y + saveBox.height)).toBeLessThan(80)
  await page.getByRole('button', { name: 'Add slide' }).click()
  await expect(dots(page)).toHaveCount(8)
  await page.getByRole('button', { name: 'Save carousel' }).click()
  await expect(page.getByText('This slide is empty. Add text or a picture, or remove it.')).toBeVisible()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(dots(page)).toHaveCount(7)

  // Size: 1:1 and back to 4:5 (the preview is the full-size slide).
  const preview = page.getByRole('img', { name: /^Preview of slide/ })
  await page.getByRole('radio', { name: /^1:1/ }).click()
  await expect(preview).toHaveAttribute('height', '1080')
  await page.getByRole('radio', { name: /^4:5/ }).click()
  await expect(preview).toHaveAttribute('height', '1350')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)

  // Save: every slide is rendered in the browser and stored; the whole carousel uses ONE saved-poster credit.
  const before = await state()
  await page.getByRole('button', { name: 'Save carousel' }).click()
  await page.waitForURL((url) => url.pathname === `/dashboard/content/${ids.carousel}`, { timeout: 60_000 })
  await expect(page.getByText('7 slides · 4:5')).toBeVisible()
  await expect(strip(page)).toHaveCount(7)
  // The slide row scrolls on its own; the page never scrolls sideways on a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  const saved = await state()
  expect(saved.exports).toBe(before.exports + 1)
  expect(saved.carousel?.slides).toHaveLength(7)
  expect(saved.carousel?.slides.map((s) => s.texts.headline).slice(0, 3)).toEqual(['Diwali rice sale', 'Sweets 10% off', ''])
  expect(saved.carousel?.slides[4].texts.headline).toBe('Fresh basmati rice — new crop')
  expect(saved.carousel?.slides.filter((s) => s.image_asset_id).map((s) => s.image_asset_id).sort()).toEqual(saved.photos.map((p) => p.id).sort())
  expect(saved.slideAssets).toHaveLength(7)
  for (const asset of saved.slideAssets) expect(asset).toMatchObject({ asset_type: 'POSTER', source_type: 'TEMPLATE_RENDERED', status: 'READY', width: 1080, height: 1350 })
  expect(saved.slideAssets.map((a) => a.id).sort()).toEqual(saved.carousel!.slides.map((s) => s.render_id).sort())

  // A slide opens as a normal saved picture; the library lists only the owner's photos, not every slide.
  await strip(page).first().getByRole('link').click()
  await page.waitForURL(/\/dashboard\/media\/[0-9a-f-]{36}$/)
  await expect(page.getByText('1080 × 1350 px')).toBeVisible()
  await page.goto('/dashboard/media')
  await expect(page.getByText('2 items')).toBeVisible()

  // Re-open: the saved slides come back; remove one and save again — the old slide files are removed.
  await page.goto(`/dashboard/content/${ids.carousel}`)
  await page.getByRole('link', { name: 'Edit carousel' }).click()
  await expect(dots(page)).toHaveCount(7)
  await slideButton(page, 5).click()
  await expect(page.getByLabel('Slide text')).toHaveValue('Fresh basmati rice — new crop')
  await slideButton(page, 7).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(dots(page)).toHaveCount(6)
  await page.getByRole('button', { name: 'Save carousel' }).click()
  await page.waitForURL((url) => url.pathname === `/dashboard/content/${ids.carousel}`, { timeout: 60_000 })
  await expect(page.getByText('6 slides · 4:5')).toBeVisible()
  const again = await state()
  expect(again.exports).toBe(saved.exports + 1)
  expect(again.carousel?.slides).toHaveLength(6)
  expect(again.slideAssets).toHaveLength(6)
  expect(again.slideAssets.some((a) => saved.slideAssets.some((old) => old.id === a.id))).toBe(false)
  expect(errors).toEqual([])
})

test('carousel publish: Instagram gets every slide as one carousel post (mock), one publishing credit', async ({ page }) => {
  const errors = trackPageErrors(page)
  const { client } = await apiClientFor(users.a)
  await client.from('content_items').update({ status: 'READY' } as never).eq('id', ids.carousel)
  await login(page, users.a)

  // Free plan: connect Instagram (the mock Meta login returns a Page and an Instagram account).
  await page.goto('/dashboard/accounts')
  await page.locator('div[aria-label="Facebook & Instagram"]').getByRole('link', { name: 'Instagram', exact: true }).click()
  await expect(page.getByText('1 account(s) connected.')).toBeVisible()

  await page.goto(`/dashboard/content/${ids.carousel}/publish`)
  // The saved carousel is offered first and chosen by default (the picture choice is folded under the preview).
  await openFold(page, 'publish-media')
  await expect(page.getByRole('radio', { name: 'CAROUSEL 1080×1350' })).toBeChecked()
  await expect(page.getByText('Carousel · 6 slides').first()).toBeVisible()
  await page.getByRole('checkbox', { name: /Instagram/ }).first().check()
  await expect(page.getByRole('list', { name: 'Carousel · 6 slides' }).getByRole('img')).toHaveCount(6)
  await openFold(page, 'publish-text')
  await expect(page.getByLabel('Post text')).toHaveValue(/Diwali rice sale[\s\S]*#Diwali #Shirur/)
  await page.getByRole('checkbox', { name: /I checked this post/ }).check()
  await page.getByRole('button', { name: 'Publish now' }).click()
  await page.waitForURL(/\/dashboard\/publishing\?job=/, { timeout: 60_000 })
  await expect(page.getByText('Published on Instagram.')).toBeVisible()

  const { data: jobs } = await client.from('publishing_jobs').select('channel, status, external_post_id, external_url').eq('business_id', ids.aBusiness)
  expect(jobs).toHaveLength(1)
  // The mock provider fetched all 6 slides as JPEG before answering with a carousel post.
  expect(jobs![0]).toMatchObject({ channel: 'INSTAGRAM', status: 'PUBLISHED' })
  expect(jobs![0].external_post_id).toMatch(/^mock_carousel_/)
  expect(jobs![0].external_url).toContain('/instagram/carousel/')
  const { data: usage } = await client.rpc('billing_usage_summary')
  expect(usage!.find((u) => u.feature_key === 'social_publishing')?.used).toBe(1)
  expect(errors).toEqual([])
})

test('carousel safety: other content types send the owner elsewhere; another owner sees nothing', async ({ page }) => {
  await login(page, users.a)
  await page.goto(`/dashboard/content/${ids.post}/carousel`)
  await expect(page.getByText(/Carousels are made from carousel content/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save carousel' })).toHaveCount(0)

  await page.context().clearCookies()
  await login(page, users.b)
  for (const path of [`/dashboard/content/${ids.carousel}/carousel`, `/dashboard/content/${ids.carousel}`, `/dashboard/content/${ids.carousel}/publish`]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: /not found/i })).toBeVisible()
  }
  const { client } = await apiClientFor(users.b)
  const { data } = await client.from('content_items').select('id, carousel').eq('id', ids.carousel)
  expect(data).toEqual([])
  const { data: slides } = await client.from('media_assets').select('id').eq('content_item_id', ids.carousel)
  expect(slides).toEqual([])
})
