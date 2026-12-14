import { expect, test, type Page } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 14 (owner's choice 2026-12-14): on "Google review ला उत्तर" the owner can read the
 * customer's review aloud instead of pasting it. The phone's own speech typing is replaced here by a fake one (no real
 * voice, nothing sent anywhere); the reply is written by AI_PROVIDER=mock, so this runs only against a local server.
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
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
  await cleanupBusinesses(users.a, users.b)
})

/** A fake speech recogniser: it "hears" `window.fakeSaid` in the language it was started with. */
async function fakeSpeech(page: Page) {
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
        const w = window as unknown as { heardLangs: string[]; fakeSaid: string }
        w.heardLangs = [...(w.heardLangs ?? []), this.lang]
        setTimeout(() => {
          this.onresult?.({ results: [{ isFinal: true, 0: { transcript: w.fakeSaid } }] })
          setTimeout(() => this.onend?.(), 200)
        }, 200)
      }
      stop() {
        this.onend?.()
      }
      abort() {}
    }
    const w = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown; fakeSaid: string }
    w.fakeSaid = 'very fresh vegetables'
    w.SpeechRecognition = w.webkitSpeechRecognition = FakeRecognition
  })
}

const heardLangs = (page: Page) => page.evaluate(() => (window as unknown as { heardLangs?: string[] }).heardLangs ?? [])

test('the owner reads the review aloud: the words go into the box after what is typed, in the chosen language', async ({ page }) => {
  const errors = trackPageErrors(page)
  await fakeSpeech(page)
  await login(page, users.a, '/dashboard/review-reply')
  const form = page.getByTestId('review-reply')
  const box = form.getByLabel("Customer's review")
  const voice = form.getByTestId('review-voice')
  await expect(voice.getByText('Or tap the mic and read the review aloud')).toBeVisible()
  const reading = voice.getByRole('group', { name: 'Reading in' })
  // The app's language is chosen at first.
  await expect(reading.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')

  await box.fill('Good shop')
  await voice.getByRole('button', { name: 'Speak' }).click()
  await expect(box).toHaveValue('Good shop very fresh vegetables')
  await expect(voice.getByRole('button', { name: 'Speak' })).toHaveAttribute('aria-pressed', 'false')

  // A Marathi review: pick मराठी and read again; it is added after what is already there.
  await reading.getByRole('button', { name: 'मराठी' }).click()
  await expect(reading.getByRole('button', { name: 'मराठी' })).toHaveAttribute('aria-pressed', 'true')
  // The reply's own language (folded) is a separate choice and stays as it was.
  await form.getByText('Name and language (optional)').click()
  await expect(form.getByRole('group', { name: 'Language of the reply' }).getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => ((window as unknown as { fakeSaid: string }).fakeSaid = 'भाजी ताजी होती'))
  await voice.getByRole('button', { name: 'Speak' }).click()
  await expect(box).toHaveValue('Good shop very fresh vegetables भाजी ताजी होती')
  expect(await heardLangs(page)).toEqual(['en-IN', 'mr-IN'])

  // The spoken review is written back like a pasted one.
  await form.getByRole('button', { name: '5 stars' }).click()
  await form.getByRole('button', { name: 'Write a reply' }).click()
  await expect(form.getByLabel('Read it before posting and change anything you like.')).toHaveValue(/Shree Ganesh Kirana/)
  expect(errors).toEqual([])
})

test('a phone that cannot turn speech into text shows no microphone; pasting still works', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>
    delete w.SpeechRecognition
    delete w.webkitSpeechRecognition
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true })
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true })
  })
  await login(page, users.a, '/dashboard/review-reply')
  const form = page.getByTestId('review-reply')
  await expect(form.getByLabel("Customer's review")).toBeVisible()
  await expect(form.getByTestId('review-voice')).toHaveCount(0)
  await expect(form.getByRole('button', { name: 'Speak' })).toHaveCount(0)
})

test('in Marathi the microphone line is in Marathi and Marathi is chosen for reading', async ({ page }) => {
  const { client, userId } = await apiClientFor(users.a)
  await client.from('profiles').update({ preferred_language: 'mr' }).eq('user_id', userId)
  await fakeSpeech(page)
  await login(page, users.a, '/dashboard/review-reply')
  const voice = page.getByTestId('review-voice')
  await expect(voice.getByText('किंवा माईक दाबा आणि review मोठ्याने वाचा')).toBeVisible()
  await expect(voice.getByRole('group', { name: 'वाचायची भाषा' }).getByRole('button', { name: 'मराठी' })).toHaveAttribute('aria-pressed', 'true')
  await voice.getByRole('button', { name: 'बोला' }).click()
  await expect(page.getByTestId('review-reply').getByLabel('ग्राहकाचा review')).toHaveValue('very fresh vegetables')
  expect(await heardLangs(page)).toEqual(['mr-IN'])
  await client.from('profiles').update({ preferred_language: 'en' }).eq('user_id', userId)
})
