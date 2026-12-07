'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { authErrorMessage } from '@/lib/auth/errors'
import { createClient } from '@/lib/supabase/server'
import { log } from '@/lib/observability/log'
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, safeNextPath, signupSchema } from '@/lib/validation/auth'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

export type AuthFormState = (ActionResult<{ checkEmail?: string }> & { email?: string }) | null

/** Base URL for links in emails: configured site URL, else the request's own origin. */
async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '')
  const parsed = loginSchema.safeParse({ email, password: formData.get('password') })
  if (!parsed.success) return { ...validationFailure(parsed.error), email }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { ok: false, error: authErrorMessage(error), email }

  redirect(safeNextPath(formData.get('next')))
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '')
  const parsed = signupSchema.safeParse({
    fullName: formData.get('fullName'),
    email,
    password: formData.get('password'),
  })
  if (!parsed.success) return { ...validationFailure(parsed.error), email }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Display name only. Never used for authorization.
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await siteUrl()}/auth/confirm?next=/onboarding`,
    },
  })
  if (error) return { ok: false, error: authErrorMessage(error), email }

  // Email confirmation off: the user is signed in straight away.
  if (data.session) redirect('/onboarding')

  // Email confirmation on: ask them to check their inbox. (Supabase returns the same
  // response for existing emails, so this does not reveal who has an account.)
  return { ok: true, data: { checkEmail: parsed.data.email } }
}

export type ResetFormState = (ActionResult<{ sent?: string; at?: number }> & { email?: string }) | null

/**
 * "Forgot password": Supabase emails a link that signs the owner in on /auth/confirm and opens /reset-password.
 * The answer is the same whether or not the email has an account, so this does not reveal who signed up.
 */
export async function requestPasswordReset(_prev: ResetFormState, formData: FormData): Promise<ResetFormState> {
  const email = String(formData.get('email') ?? '')
  const parsed = forgotPasswordSchema.safeParse({ email })
  if (!parsed.success) return { ...validationFailure(parsed.error), email }

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/confirm?next=/reset-password`,
  })
  if (error) {
    const message = authErrorMessage(error)
    // Too many tries or no connection: say so. Anything else gets the same answer as success.
    if (message === 'errors.rateLimited' || message === 'errors.network') return { ok: false, error: message, email }
    log.warn('[auth] password reset email failed', { code: error.code ?? null, status: error.status ?? null })
  }
  // `at` restarts the "Send again" countdown after every send.
  return { ok: true, data: { sent: parsed.data.email, at: Date.now() } }
}

/** Saves the new password for the owner signed in by the reset link, then opens the dashboard. */
export async function updatePassword(_prev: ResetFormState, formData: FormData): Promise<ResetFormState> {
  const parsed = resetPasswordSchema.safeParse({ password: formData.get('password') })
  if (!parsed.success) return validationFailure(parsed.error)

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { ok: false, error: 'auth.resetLinkExpired' }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { ok: false, error: error.code === 'same_password' ? 'auth.samePassword' : authErrorMessage(error) }

  redirect('/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
