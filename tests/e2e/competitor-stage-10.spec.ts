import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 10 (owner's choice 2026-12-13), in Lite and Pro: "Google review ला उत्तर". The owner
 * pastes a customer's Google review, AI writes a short polite reply from the shop (one AI post credit), and the owner
 * copies it and posts it on Google themselves. Nothing is stored.
 *
 * Needs the app started with AI_PROVIDER=mock. It runs only against a local server: never against production, where
 * AI writing is a paid service.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(baseURL)
test.skip(!hasTestUsers || !local, 'Set E2E_USER_* and run against a local server with AI_PROVIDER=mock (see tests/e2e/README.md)')

const SHOP = 'Shree Ganesh Kirana'

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

async function aiPosts() {
  const { client } = await apiClientFor(users.a)
  const row = ((await client.rpc('billing_usage_summary')).data ?? []).find((r) => r.feature_key === 'ai_text_generation')
  return { used: row?.used ?? -1, reserved: row?.reserved ?? -1 }
}

test('My Dukaan opens the reply page; a reply is written, can be changed and copied, for one AI post', async ({ page, context }) => {
  const errors = trackPageErrors(page)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL).origin })
  await login(page, users.a, '/dashboard/my-dukaan')
  await page.getByRole('main').getByRole('link', { name: 'Reply to Google reviews' }).click()
  await expect(page).toHaveURL(/\/dashboard\/review-reply$/)
  await expect(page.getByRole('heading', { name: 'Reply to a Google review' })).toBeVisible()
  await expect(page.getByText('Uses 1 AI post from your plan. Nothing is posted by the app.')).toBeVisible()

  const before = await aiPosts()
  const form = page.getByTestId('review-reply')

  // Nothing pasted: the owner is told what to do and no AI post is used.
  await form.getByRole('button', { name: 'Write a reply' }).click()
  await expect(form.getByRole('alert')).toHaveText("Paste the customer's review first.")

  await form.getByLabel("Customer's review").fill('Rice was old and the staff did not listen.')
  await form.getByRole('button', { name: '2 stars' }).click()
  await expect(form.getByRole('button', { name: '2 stars' })).toHaveAttribute('aria-pressed', 'true')
  await form.getByText('Name and language (optional)').click()
  await form.getByLabel("Customer's name, as on Google").fill('Ramesh')
  await form.getByRole('button', { name: 'Write a reply' }).click()

  const reply = form.getByLabel('Read it before posting and change anything you like.')
  await expect(reply).toBeVisible()
  await expect(reply).toHaveValue(/^Ramesh, We are sorry about your experience; please talk to us 9876543210\. - Shree Ganesh Kirana/)
  await expect(reply).toBeFocused()
  await expect(form.getByRole('alert')).toHaveCount(0)
  expect(await aiPosts()).toEqual({ used: before.used + 1, reserved: 0 })

  // The owner can change the reply before copying it; the copy is what is on screen.
  await reply.fill('Ramesh ji, sorry. Please call us. - Shree Ganesh Kirana')
  await form.getByRole('button', { name: 'Copy text' }).click()
  await expect(form.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Ramesh ji, sorry. Please call us. - Shree Ganesh Kirana')
  await expect(form.getByRole('listitem')).toHaveText(['Copy the reply.', 'Open your shop on Google Maps and go to Reviews.', 'Under that review, tap "Reply", paste and tap "Post".'])

  // Another reply, in Marathi, for a happy review: no phone number, one more AI post.
  await form.getByRole('button', { name: '5 stars' }).click()
  await form.getByRole('group', { name: 'Language of the reply' }).getByRole('button', { name: 'मराठी' }).click()
  await form.getByRole('button', { name: 'Write another reply' }).click()
  await expect(reply).toHaveValue(/^Ramesh, तुमच्या छान शब्दांसाठी धन्यवाद\. - Shree Ganesh Kirana/)
  expect(await aiPosts()).toEqual({ used: before.used + 2, reserved: 0 })
  expect(errors).toEqual([])
})

test('when AI fails the owner sees a friendly message and the AI post is given back', async ({ page }) => {
  await login(page, users.a, '/dashboard/review-reply')
  const before = await aiPosts()
  const form = page.getByTestId('review-reply')
  await form.getByLabel("Customer's review").fill('Good shop [mock:fail]')
  await form.getByRole('button', { name: 'Write a reply' }).click()
  await expect(form.getByRole('alert')).toHaveText('AI content generation is temporarily unavailable. Please try again.')
  await expect(form.getByLabel('Read it before posting and change anything you like.')).toHaveCount(0)
  expect(await aiPosts()).toEqual(before)
})

test('the ask-for-reviews page leads to the reply page, in Marathi too', async ({ page }) => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  await login(page, users.a, '/dashboard/ready/review')
  await page.getByTestId('review-reply-link').click()
  await expect(page).toHaveURL(/\/dashboard\/review-reply$/)
  await expect(page.getByRole('heading', { name: 'Google review ला उत्तर द्या' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'उत्तर लिहा' })).toBeVisible()
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
})
