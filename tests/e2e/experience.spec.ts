import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, openFold, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * UX refresh, stage 1: the dashboard composer (one sentence → draft + AI copy, mock AI),
 * "Write with AI" on the content page, grouped navigation and the attention bell.
 * Dashboard redesign (2026-12-06), Create: draft cards, chat-style changes, voice typing, Brand Kit posters.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')

test.beforeAll(async () => {
  await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
})
test.afterAll(async () => {
  // The Brand Kit test saves a poster: remove the stored file too (rows go with the business).
  const { client, userId } = await apiClientFor(users.a)
  const { data } = await client.storage.from('business-media').list(userId)
  const files = (data ?? []).filter((f) => f.id)
  if (files.length) await client.storage.from('business-media').remove(files.map((f) => `${userId}/${f.name}`))
  await cleanupBusinesses(users.a)
})

test('dashboard composer: example sentence → Marathi offer with AI copy, owner words kept', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  await page.getByRole('navigation').last().getByRole('link', { name: 'Create' }).click()
  await expect(page.getByRole('heading', { name: 'What shall we make today: a reel, a poster or a WhatsApp status?', level: 1 })).toBeVisible()
  await expect(page.getByText(/AI posts left this month/)).toBeVisible()

  // One writing box and one "Make it" button (Stage F): type and language are folded under one "Change" row.
  const options = page.getByRole('button', { name: /^Make it as\b/ })
  await expect(options).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: 'Reel', exact: true })).toHaveCount(0)
  const make = page.getByRole('button', { name: 'Make it', exact: true })
  // Nothing written yet: "Make it" still answers a tap, says what to do and puts the cursor in the box.
  await make.click()
  await expect(page.getByRole('alert').filter({ hasText: 'First write or say one line: what do you want to tell your customers?' })).toBeVisible()
  await expect(page.getByLabel('What do you want to post?')).toBeFocused()
  await expect(page.getByLabel('What do you want to post?')).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Diwali offer' }).click()
  await expect(page.getByLabel('What do you want to post?')).toHaveValue('20% off all dry fruits for Diwali, cashews ₹899/kg')
  await expect(page.getByRole('button', { name: 'Diwali offer' })).toHaveCount(0) // examples step aside once the box has words
  await expect(page.getByText('First write or say one line')).toHaveCount(0) // the note goes away once there are words
  await expect(options).toContainText('Offer')
  await options.click()
  for (const choice of ['Reel', 'Poster', 'WhatsApp']) await expect(page.getByRole('button', { name: choice, exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Make it as' }).getByRole('button', { name: 'Offer' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /मराठी/ }).click()
  await expect(options).toContainText('मराठी')
  await make.click()

  // The new draft opens on the drafts screen, at the top, with its chat ready below it.
  await page.waitForURL(/\/dashboard\/create\/drafts\?draft=[0-9a-f-]{36}#draft-[0-9a-f-]{36}$/)
  await expect(page.getByText('Your post is ready. Check it, edit if needed, then publish.')).toBeVisible()
  const card = page.getByRole('region', { name: 'Your drafts' }).getByRole('article').first()
  await expect(card.getByRole('heading', { name: '20% off all dry fruits for Diwali' })).toBeVisible()
  await expect(card.getByText('Just made')).toBeVisible()
  await expect(card.getByText('मराठी')).toBeVisible()
  await expect(card.getByLabel('What should change?')).toBeVisible()
  await expect(card.getByRole('link', { name: 'Create poster' })).toHaveAttribute('href', /\/dashboard\/content\/[0-9a-f-]{36}\/poster$/)

  await card.getByRole('link', { name: 'Open' }).click()
  await expect(page.getByRole('heading', { name: '20% off all dry fruits for Diwali', level: 1 })).toBeVisible()
  await expect(page.getByText('20% off all dry fruits for Diwali, cashews ₹899/kg')).toBeVisible() // description, as typed
  expect(errors).toEqual([])
})

test('ideas for today fill the composer; Home shows the new post ready to send and this week\'s real numbers', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  // Home: the AI draft made in the test above is today's post, with "Post now" and "Edit".
  const today = page.getByRole('region', { name: "Today's ready post" })
  await expect(today.getByText('20% off all dry fruits for Diwali').first()).toBeVisible()
  await expect(today.getByText('Offer', { exact: true })).toBeVisible()
  await today.getByRole('button', { name: 'Post now' }).click()
  const sheet = page.getByRole('dialog', { name: 'Post' })
  await expect(sheet.getByRole('link', { name: 'More options' })).toHaveAttribute('href', /\/dashboard\/content\/[0-9a-f-]{36}\/publish$/)
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(today.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', /\/dashboard\/content\/[0-9a-f-]{36}$/)
  const week = page.getByRole('region', { name: 'This week' })
  await expect(week.getByRole('list', { name: '1 made · 0 published' }).getByRole('listitem')).toHaveCount(7)

  await page.goto('/dashboard/create')
  const ideas = page.getByRole('region', { name: 'Ideas for today' })
  await expect(ideas).toBeVisible()
  const cards = ideas.getByRole('button')
  expect(await cards.count()).toBeGreaterThanOrEqual(2)
  await expect(ideas.getByText('For your shop').first()).toBeVisible() // grocery ideas for this shop
  const card = cards.last()
  const brief = (await card.locator('span').last().textContent())!.trim()
  await card.click()
  await expect(page.getByLabel('What do you want to post?')).toHaveValue(brief)
  await expect(page.getByLabel('What do you want to post?')).toBeFocused()

  expect(errors).toEqual([])
})

test('Create: draft cards with a chat-style change, undo, and one AI post per change', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a)
  // Create links to the drafts screen, which has the drafts and the month's AI posts left.
  await page.goto('/dashboard/create')
  await page.getByRole('link', { name: /Your drafts/ }).click()
  await expect(page).toHaveURL(/\/dashboard\/create\/drafts$/)
  const drafts = page.getByRole('region', { name: 'Your drafts' })
  await expect(drafts.getByRole('link', { name: 'See all drafts' })).toHaveAttribute('href', '/dashboard/content?status=DRAFT')
  const card = drafts.getByRole('article', { name: '20% off all dry fruits for Diwali' })
  const text = card.locator('[aria-live="polite"]').first()
  const original = (await text.textContent())!
  const quota = page.getByText(/AI posts left this month/)
  const before = Number((await quota.textContent())!.match(/(\d+) of/)![1])

  await card.getByRole('button', { name: 'Change it with a message' }).click()
  await expect(card.getByText('Each change uses 1 AI post from your plan.')).toBeVisible()
  await card.getByRole('button', { name: 'Make it shorter' }).click()
  await expect(card.getByText('Done. The draft is updated.')).toBeVisible({ timeout: 30_000 })
  // "Changing…" goes away with the answer, not after the page refresh.
  await expect(card.getByText('Changing…')).toHaveCount(0, { timeout: 500 })
  const thread = card.getByRole('list', { name: 'Change it with a message' })
  await expect(thread.getByRole('listitem').first()).toHaveText('You: Make it shorter')
  await expect(text).not.toHaveText(original)
  expect((await text.textContent())!.length).toBeLessThan(original.length)
  await expect(quota).toContainText(`${before - 1} of`) // one AI post used

  // Undo brings the earlier text back (no AI post used), and it is saved: the same after a reload.
  await card.getByRole('button', { name: 'Undo' }).click()
  await expect(card.getByText('The earlier text is back.')).toBeVisible()
  await expect(text).toHaveText(original)
  await expect(card.getByRole('button', { name: 'Undo' })).toHaveCount(0)
  await page.reload()
  await expect(drafts.getByRole('article', { name: '20% off all dry fruits for Diwali' }).locator('[aria-live="polite"]').first()).toHaveText(original)
  await expect(quota).toContainText(`${before - 1} of`)

  // A typed change: too short is refused in the browser; Enter sends.
  await card.getByRole('button', { name: 'Change it with a message' }).click()
  const box = card.getByLabel('What should change?')
  await box.fill('लहान कर')
  await box.press('Enter')
  await expect(card.getByText('Done. The draft is updated.')).toBeVisible({ timeout: 30_000 })
  await expect(box).toHaveValue('')
  await expect(quota).toContainText(`${before - 2} of`)
  expect(errors).toEqual([])
})

test('Create: voice typing in the owner\'s language adds to what is already written', async ({ page }) => {
  // The phone's speech recognition, faked: it "hears" one Marathi sentence and remembers the language asked for.
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = ''
      interimResults = false
      continuous = false
      maxAlternatives = 1
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        ;(window as unknown as { heardLang: string }).heardLang = this.lang
        setTimeout(() => {
          this.onresult?.({ results: [{ isFinal: true, 0: { transcript: 'दिवाळी ऑफर' } }] })
          setTimeout(() => this.onend?.(), 300)
        }, 300)
      }
      stop() {
        this.onend?.()
      }
      abort() {}
    }
    const w = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown }
    w.SpeechRecognition = w.webkitSpeechRecognition = FakeRecognition
  })
  await login(page, users.a)
  await page.goto('/dashboard/create')
  const brief = page.getByLabel('What do you want to post?')
  await page.getByRole('button', { name: /^Make it as\b/ }).click()
  await page.getByRole('button', { name: /मराठी/ }).click()
  await brief.fill('काजू ₹899/kg')
  const mic = page.getByRole('button', { name: 'Speak' }).first()
  await mic.click()
  await expect(page.getByRole('button', { name: 'Stop listening' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Listening… speak now')).toBeVisible()
  await expect(brief).toHaveValue('काजू ₹899/kg दिवाळी ऑफर')
  await expect(page.getByRole('button', { name: 'Speak' }).first()).toHaveAttribute('aria-pressed', 'false')
  expect(await page.evaluate(() => (window as unknown as { heardLang: string }).heardLang)).toBe('mr-IN')
})

test('Create: poster templates take the Brand Kit colours (on by default once chosen, can be turned off)', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: business } = await a.client.from('businesses').select('id').eq('owner_id', a.userId).single()
  const businessId = (business as { id: string }).id
  const { error: brandError } = await a.client.from('businesses').update({ brand_primary_color: '#1e3a8a', brand_accent_color: '#facc15' } as never).eq('id', businessId)
  expect(brandError).toBeNull()
  const { data } = await a.client
    .from('content_items')
    .insert({ business_id: businessId, title: 'Brand poster', content_type: 'OFFER', offer_text: '10% off', generated_copy: { headline: 'Big savings', primary_text: 'Come today.' } } as never)
    .select('id')
    .single()
  const id = (data as { id: string }).id

  await login(page, users.a)
  await page.goto(`/dashboard/content/${id}/poster`)
  await openFold(page, 'poster-design')
  const toggle = page.getByRole('checkbox', { name: /Use my brand colours and logo/ })
  await expect(toggle).toBeChecked()
  await expect(page.getByRole('link', { name: 'Change colours or logo' })).toHaveAttribute('href', '/dashboard/my-dukaan#brand-kit')
  const preview = page.getByRole('img', { name: 'Poster preview' })
  await expect(preview).toHaveAttribute('data-ready', 'true')
  // The footer band (bottom-left corner) is drawn in the poster's button colour: the shop's main colour.
  const footer = () =>
    preview.evaluate((canvas: HTMLCanvasElement) => {
      const [r, g, b] = canvas.getContext('2d')!.getImageData(4, canvas.height - 4, 1, 1).data
      return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    })
  await expect.poll(footer).toBe('#1e3a8a')
  await toggle.uncheck()
  await expect.poll(footer).toBe('#ea580c') // the "Special offer" template's own orange
  await toggle.check()
  await expect.poll(footer).toBe('#1e3a8a')

  await page.getByRole('button', { name: 'Save poster' }).click()
  await page.waitForURL(/\/dashboard\/media\/[0-9a-f-]{36}$/)
  const { data: saved } = await a.client.from('media_assets').select('metadata').eq('content_item_id', id).eq('asset_type', 'POSTER').single()
  expect((saved as { metadata: { brand: boolean } }).metadata.brand).toBe(true)
  // "Make another version" of this poster re-opens it with the Brand Kit on.
  await page.goto(`/dashboard/content/${id}/poster?from=${page.url().split('/').pop()}`)
  await openFold(page, 'poster-design')
  await expect(page.getByRole('checkbox', { name: /Use my brand colours and logo/ })).toBeChecked()
})

test('content page: Write with AI fills copy in place, without going through Edit', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: business } = await a.client.from('businesses').select('id').eq('owner_id', a.userId).single()
  const { data } = await a.client
    .from('content_items')
    .insert({ business_id: (business as { id: string }).id, title: 'Fresh vegetables daily', content_type: 'POST', description: 'Fresh vegetables every morning' } as never)
    .select('id')
    .single()
  await login(page, users.a)
  await page.goto(`/dashboard/content/${(data as { id: string }).id}`)
  await expect(page.getByText('No AI content yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Write with AI' }).click()
  await expect(page.getByText('No AI content yet.')).toHaveCount(0, { timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Write with AI' })).toHaveCount(0)
})

test('grouped navigation, business card and attention bell', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 })
  await login(page, users.a)
  const nav = page.getByRole('navigation', { name: 'Menu' })
  for (const group of ['Create content', 'Reach customers', 'Shop and plan']) await expect(nav.getByText(group, { exact: true })).toBeVisible()
  await expect(nav.getByRole('link', { name: /Shree Ganesh Kirana/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nothing needs your attention' }).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
})
