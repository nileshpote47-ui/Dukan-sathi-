'use server'

import { revalidatePath } from 'next/cache'
import type { PhoneCodeState, PhoneVerifyState } from '@/app/(auth)/actions'
import { requireUser } from '@/lib/auth/dal'
import { authErrorMessage } from '@/lib/auth/errors'
import { mayCheckCode, maySendCode, phoneLoginReady } from '@/lib/auth/phone-login'
import { requestSiteUrl } from '@/lib/auth/site-url'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { addEmailSchema, phoneSendSchema, phoneVerifySchema } from '@/lib/validation/auth'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/*
 * "One person, one account" (master prompt section 5): an owner adds the other sign-in method to the
 * SAME account in Settings. Supabase links it to the signed-in user; an email or number that already
 * belongs to another account is refused, so no second account is ever made.
 */

export type AddEmailState = (ActionResult<{ sentTo: string }> & { email?: string }) | null

/** A mobile-only owner adds an email and a password to sign in with it. The email counts once its link is opened. */
export async function addEmailAction(_prev: AddEmailState, formData: FormData): Promise<AddEmailState> {
  const user = await requireUser()
  const email = String(formData.get('email') ?? '')
  if (user.email) return { ok: false, error: 'settings.account.emailAlreadyAdded', email }
  const parsed = addEmailSchema.safeParse({ email, password: formData.get('password') })
  if (!parsed.success) return { ...validationFailure(parsed.error), email }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email, password: parsed.data.password },
    { emailRedirectTo: `${await requestSiteUrl()}/auth/confirm?next=/dashboard/settings` },
  )
  if (error) {
    log.warn('[settings] add email failed', { code: error.code ?? null, status: error.status ?? null })
    return { ok: false, error: authErrorMessage(error), email }
  }
  return { ok: true, data: { sentTo: parsed.data.email } }
}

/** An email owner adds a mobile number: Supabase sends a code to it (same limits as sign-in). */
export async function addPhoneAction(_prev: PhoneCodeState, formData: FormData): Promise<PhoneCodeState> {
  const user = await requireUser()
  const phone = String(formData.get('phone') ?? '')
  if (user.phone) return { ok: false, error: 'settings.account.phoneAlreadyAdded', phone }
  if (!phoneLoginReady()) return { ok: false, error: 'auth.phone.unavailable', phone }
  const parsed = phoneSendSchema.safeParse({ phone })
  if (!parsed.success) return { ...validationFailure(parsed.error), phone }

  const gate = await maySendCode(parsed.data.phone)
  if (gate !== 'ok') return { ok: false, error: gate === 'limited' ? 'auth.phone.tooMany' : 'auth.phone.sendFailed', phone }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ phone: parsed.data.phone })
  if (error) {
    log.warn('[settings] add phone failed', { code: error.code ?? null, status: error.status ?? null })
    return { ok: false, error: authErrorMessage(error), phone }
  }
  return { ok: true, data: { sent: parsed.data.phone, at: Date.now() } }
}

/** The code from the SMS confirms the new number on the same account. */
export async function verifyAddedPhoneAction(_prev: PhoneVerifyState, formData: FormData): Promise<PhoneVerifyState> {
  await requireUser()
  if (!phoneLoginReady()) return { ok: false, error: 'auth.phone.unavailable' }
  const parsed = phoneVerifySchema.safeParse({ phone: formData.get('phone'), code: formData.get('code') })
  if (!parsed.success) return validationFailure(parsed.error)

  const gate = await mayCheckCode(parsed.data.phone)
  if (gate !== 'ok') return { ok: false, error: gate === 'limited' ? 'auth.phone.tooManyTries' : 'errors.generic' }

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ phone: parsed.data.phone, token: parsed.data.code, type: 'phone_change' })
  if (error) return { ok: false, error: authErrorMessage(error) }

  revalidatePath('/dashboard/settings')
  return { ok: true, message: 'settings.account.phoneAdded' }
}
