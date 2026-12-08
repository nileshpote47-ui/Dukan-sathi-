'use server'

import { redirect } from 'next/navigation'
import { authErrorMessage } from '@/lib/auth/errors'
import { mayCheckCode, maySendCode, phoneLoginReady } from '@/lib/auth/phone-login'
import { requestSiteUrl } from '@/lib/auth/site-url'
import { createClient } from '@/lib/supabase/server'
import { log } from '@/lib/observability/log'
import {
  forgotPasswordSchema,
  loginSchema,
  phoneSendSchema,
  phoneVerifySchema,
  resetPasswordSchema,
  safeNextPath,
  signupSchema,
} from '@/lib/validation/auth'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

export type AuthFormState = (ActionResult<{ checkEmail?: string }> & { email?: string }) | null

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
      emailRedirectTo: `${await requestSiteUrl()}/auth/confirm?next=/onboarding`,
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
    redirectTo: `${await requestSiteUrl()}/auth/confirm?next=/reset-password`,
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

export type PhoneCodeState = (ActionResult<{ sent: string; at: number }> & { phone?: string }) | null

/**
 * "मोबाईल नंबरने", step 1: Supabase sends a 6-digit code by SMS. The same step signs in an existing owner
 * and creates the account of a new one (one person, one account per number). Off until PHONE_LOGIN is on.
 */
export async function sendPhoneCode(_prev: PhoneCodeState, formData: FormData): Promise<PhoneCodeState> {
  const phone = String(formData.get('phone') ?? '')
  if (!phoneLoginReady()) return { ok: false, error: 'auth.phone.unavailable', phone }
  const parsed = phoneSendSchema.safeParse({ phone })
  if (!parsed.success) return { ...validationFailure(parsed.error), phone }

  const gate = await maySendCode(parsed.data.phone)
  if (gate !== 'ok') return { ok: false, error: gate === 'limited' ? 'auth.phone.tooMany' : 'auth.phone.sendFailed', phone }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data.phone, options: { shouldCreateUser: true, channel: 'sms' } })
  if (error) {
    log.warn('[auth] sign-in code not sent', { code: error.code ?? null, status: error.status ?? null })
    return { ok: false, error: authErrorMessage(error), phone }
  }
  // `at` restarts the "send again" countdown after every send.
  return { ok: true, data: { sent: parsed.data.phone, at: Date.now() } }
}

export type PhoneVerifyState = ActionResult<null> | null

/** Step 2: the code from the SMS signs the owner in. */
export async function verifyPhoneCode(_prev: PhoneVerifyState, formData: FormData): Promise<PhoneVerifyState> {
  if (!phoneLoginReady()) return { ok: false, error: 'auth.phone.unavailable' }
  const parsed = phoneVerifySchema.safeParse({ phone: formData.get('phone'), code: formData.get('code') })
  if (!parsed.success) return validationFailure(parsed.error)

  const gate = await mayCheckCode(parsed.data.phone)
  if (gate !== 'ok') return { ok: false, error: gate === 'limited' ? 'auth.phone.tooManyTries' : 'errors.generic' }

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ phone: parsed.data.phone, token: parsed.data.code, type: 'sms' })
  if (error) return { ok: false, error: authErrorMessage(error) }

  redirect(safeNextPath(formData.get('next')))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
