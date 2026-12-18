import { expect, test } from '@playwright/test'
import { cleanupBusinesses, hasTestUsers, login, resetBusiness, users } from './helpers'

/*
 * Mobile number sign-in (Phase 10, Stage C).
 * - Runs against a server with PHONE_LOGIN off (production today): mobile shows "Coming soon".
 * - E2E_PHONE_LOGIN=1: the server runs with PHONE_LOGIN=on and the server secret (code limits).
 * - E2E_TEST_PHONE + E2E_TEST_OTP: a Supabase Auth TEST number with a fixed code (no SMS is sent).
 *   Never put a real number here.
 */
const phoneOn = Boolean(process.env.E2E_PHONE_LOGIN)
const testPhone = process.env.E2E_TEST_PHONE
const testCode = process.env.E2E_TEST_OTP

test('log in offers mobile number first and email second', async ({ page }) => {
  await page.goto('/login')
  const choices = page.getByRole('navigation', { name: 'How do you want to sign in?' })
  await expect(choices).toBeVisible()
  await expect(choices.getByText('With mobile number')).toBeVisible()
  if (phoneOn) {
    await expect(choices.getByRole('link', { name: 'With mobile number' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByLabel('Mobile number')).toBeVisible()
    await choices.getByRole('link', { name: 'With email' }).click()
    await expect(page).toHaveURL(/[?&]with=email/)
  } else {
    // Not set up yet: no link, an honest "Coming soon", and the email form is open.
    await expect(choices.getByText('Coming soon')).toBeVisible()
    await expect(choices.getByRole('link', { name: 'With mobile number' })).toHaveCount(0)
    await expect(choices.getByRole('link', { name: 'With email' })).toHaveAttribute('aria-current', 'page')
  }
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('the choice keeps where the owner was going', async ({ page }) => {
  await page.goto('/login?next=%2Fdashboard%2Fbusiness')
  const email = page.getByRole('navigation', { name: 'How do you want to sign in?' }).getByRole('link', { name: 'With email' })
  await expect(email).toHaveAttribute('href', /next=%2Fdashboard%2Fbusiness/)
})

test('sign up shows the same two choices', async ({ page }) => {
  await page.goto('/signup')
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'How do you want to sign in?' }).getByText('With email')).toBeVisible()
})

test('a wrong mobile number gets a clear message and no code is sent', async ({ page }) => {
  test.skip(!phoneOn, 'Needs a server with PHONE_LOGIN=on (E2E_PHONE_LOGIN=1)')
  await page.goto('/login')
  await page.getByLabel('Mobile number').fill('12345')
  await page.getByRole('button', { name: 'Send code' }).click()
  await expect(page.getByText('Enter a 10-digit Indian mobile number')).toBeVisible()
  await expect(page.getByText('Enter the code from the SMS')).toHaveCount(0)
})

test('an owner signs in with a Supabase test number and its fixed code', async ({ page }) => {
  test.skip(!phoneOn || !testPhone || !testCode, 'Needs PHONE_LOGIN=on and a Supabase test number (E2E_TEST_PHONE, E2E_TEST_OTP)')
  await page.goto('/login')
  await page.getByLabel('Mobile number').fill(testPhone!)
  await page.getByRole('button', { name: 'Send code' }).click()
  await expect(page.getByRole('heading', { name: 'Enter the code from the SMS' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: /Send again in \d+ s/ })).toBeDisabled()
  // Six digits go ahead by themselves.
  await page.getByLabel('6-digit code').fill(testCode!)
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 })
})

test('Settings shows both sign-in methods of the one account', async ({ page }) => {
  test.skip(!hasTestUsers, 'Needs E2E test users')
  await resetBusiness(users.a, 'Shree Ganesh Kirana', 'grocery')
  try {
    await login(page, users.a, '/dashboard/settings')
    await expect(page.getByText(users.a.email)).toBeVisible()
    await expect(page.getByText('Not added')).toBeVisible()
    if (phoneOn) {
      await page.getByRole('button', { name: 'Add mobile number' }).click()
      await expect(page.getByLabel('Mobile number')).toBeVisible()
      await page.getByRole('button', { name: 'Cancel' }).click()
    } else {
      // The account card comes first (phone notifications also say "Coming soon" on a server without the secret).
      await expect(page.locator('#main').getByText('Coming soon').first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Add mobile number' })).toHaveCount(0)
    }
    // The account already has an email: nothing to add there, and the email updates choice stays.
    await expect(page.getByRole('button', { name: 'Add email' })).toHaveCount(0)
    await expect(page.getByText('Email me occasional product updates')).toBeVisible()
  } finally {
    await cleanupBusinesses(users.a)
  }
})
