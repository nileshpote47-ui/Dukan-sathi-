import { z } from 'zod'
import { OTP_LENGTH, normalizeIndianMobile } from '@/lib/auth/phone'
import { msg, requiredText } from './fields'

const email = z
  .string(msg('validation.required'))
  .trim()
  .toLowerCase()
  .min(1, msg('validation.required'))
  .pipe(z.email(msg('validation.email')))

export const loginSchema = z.object({
  email,
  password: z.string(msg('validation.required')).min(1, msg('validation.required')),
})

const newPassword = z
  .string(msg('validation.required'))
  .min(8, msg('validation.tooShort', { min: 8 }))
  .max(72, msg('validation.tooLong', { max: 72 }))

export const signupSchema = z.object({
  fullName: requiredText(2, 100),
  email,
  password: newPassword,
})

/** "Forgot password": the account email that gets a reset link. */
export const forgotPasswordSchema = z.object({ email })

/** New password after opening the reset link (same rule as at sign-up). */
export const resetPasswordSchema = z.object({ password: newPassword })

/** Indian mobile for sign-in, stored and sent as "+91XXXXXXXXXX". */
const mobile = z
  .string(msg('validation.required'))
  .trim()
  .min(1, msg('validation.required'))
  .transform((value, ctx) => {
    const phone = normalizeIndianMobile(value)
    if (!phone) ctx.addIssue({ code: 'custom', message: msg('auth.phone.invalid') })
    return phone ?? ''
  })

const otpCode = z
  .string(msg('validation.required'))
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().length(OTP_LENGTH, msg('auth.phone.codeLength', { length: OTP_LENGTH })))

/** "मोबाईल नंबरने": the number that gets a 6-digit code by SMS. */
export const phoneSendSchema = z.object({ phone: mobile })

/** The code from the SMS, for the number it was sent to. */
export const phoneVerifySchema = z.object({ phone: mobile, code: otpCode })

/** A phone-only owner adds an email (and a password to sign in with it) in Settings. */
export const addEmailSchema = z.object({ email, password: newPassword })

export type LoginInput = z.input<typeof loginSchema>
export type SignupInput = z.input<typeof signupSchema>

/** Only allow redirects to paths inside this app (prevents open redirects). */
export function safeNextPath(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback
  }
  return value
}
