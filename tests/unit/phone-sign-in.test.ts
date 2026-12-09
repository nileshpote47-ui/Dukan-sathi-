import { describe, expect, it } from 'vitest'
import { signInMethod } from '@/components/forms/sign-in-methods'
import { authErrorMessage } from '@/lib/auth/errors'
import { displayMobile, localMobileDigits, normalizeIndianMobile } from '@/lib/auth/phone'
import { isPhoneLoginOn, limitSubject } from '@/lib/auth/phone-login'
import { SIGN_IN_CODE_LIMITS } from '@/lib/config/rate-limits'
import { addEmailSchema, phoneSendSchema, phoneVerifySchema } from '@/lib/validation/auth'
import { decodeMessage } from '@/lib/validation/fields'
import type { AuthError } from '@supabase/supabase-js'

describe('Indian mobile numbers', () => {
  it('accepts the ways owners type their number', () => {
    for (const typed of ['9876543210', '98765 43210', '+91 98765 43210', '+91-98765-43210', '919876543210', '09876543210', '(98765) 43210']) {
      expect(normalizeIndianMobile(typed), typed).toBe('+919876543210')
    }
  })

  it('refuses numbers that are not Indian mobiles', () => {
    for (const typed of ['', '12345', '5876543210', '98765432101', '+1 415 555 0100', '020 2345 6789', 'abcdefghij', '+92 98765 43210']) {
      expect(normalizeIndianMobile(typed), typed).toBeNull()
    }
  })

  it('shows numbers the way people read them, with or without "+"', () => {
    expect(displayMobile('+919876543210')).toBe('+91 98765 43210')
    expect(displayMobile('919876543210')).toBe('+91 98765 43210')
    expect(displayMobile(null)).toBeNull()
    expect(displayMobile('14155550100')).toBe('14155550100')
    expect(localMobileDigits('919876543210')).toBe('9876543210')
    expect(localMobileDigits('14155550100')).toBeNull()
    expect(localMobileDigits(null)).toBeNull()
  })
})

describe('sign-in validation', () => {
  it('normalizes the number before a code is sent', () => {
    expect(phoneSendSchema.parse({ phone: ' 98765 43210 ' })).toEqual({ phone: '+919876543210' })
    const bad = phoneSendSchema.safeParse({ phone: '12345' })
    expect(bad.success).toBe(false)
    expect(decodeMessage(bad.error?.issues[0]?.message).key).toBe('auth.phone.invalid')
    expect(decodeMessage(phoneSendSchema.safeParse({ phone: '' }).error?.issues[0]?.message).key).toBe('validation.required')
  })

  it('needs exactly six digits for the code (spaces are ignored)', () => {
    expect(phoneVerifySchema.parse({ phone: '9876543210', code: '123 456' })).toEqual({ phone: '+919876543210', code: '123456' })
    for (const code of ['12345', '1234567', 'abcdef', '']) {
      const result = phoneVerifySchema.safeParse({ phone: '9876543210', code })
      expect(result.success, code).toBe(false)
    }
  })

  it('adding an email needs a valid email and an 8+ character password', () => {
    expect(addEmailSchema.safeParse({ email: 'Owner@Example.com ', password: 'longenough' }).data).toEqual({ email: 'owner@example.com', password: 'longenough' })
    expect(addEmailSchema.safeParse({ email: 'not-an-email', password: 'longenough' }).success).toBe(false)
    expect(addEmailSchema.safeParse({ email: 'owner@example.com', password: 'short' }).success).toBe(false)
  })
})

describe('mobile sign-in switch and choice', () => {
  it('reads PHONE_LOGIN strictly', () => {
    expect(isPhoneLoginOn('on')).toBe(true)
    expect(isPhoneLoginOn(' TRUE ')).toBe(true)
    expect(isPhoneLoginOn('1')).toBe(true)
    for (const value of [undefined, '', 'off', 'yes', '0', 'false']) expect(isPhoneLoginOn(value), String(value)).toBe(false)
  })

  it('mobile is the default once it is on; email otherwise or when asked for', () => {
    expect(signInMethod(undefined, true)).toBe('phone')
    expect(signInMethod('email', true)).toBe('email')
    expect(signInMethod(undefined, false)).toBe('email')
    expect(signInMethod('phone', false)).toBe('email')
  })
})

describe('sign-in code limits', () => {
  it('stores only keyed hashes, different for a number and an address', () => {
    const secret = 'x'.repeat(40)
    const number = limitSubject(secret, 'number', '+919876543210')
    expect(number).toMatch(/^[0-9a-f]{64}$/)
    expect(number).not.toContain('9876543210')
    expect(limitSubject(secret, 'number', '+919876543210')).toBe(number)
    expect(limitSubject(secret, 'address', '+919876543210')).not.toBe(number)
    expect(limitSubject('y'.repeat(40), 'number', '+919876543210')).not.toBe(number)
  })

  it('fit the database function rules and stay strict enough to stop SMS pumping', () => {
    for (const [action, { limit, windowSeconds }] of Object.entries(SIGN_IN_CODE_LIMITS)) {
      expect(action).toMatch(/^[a-z_]{1,40}$/)
      expect(limit).toBeGreaterThanOrEqual(1)
      expect(limit).toBeLessThanOrEqual(1000)
      expect(windowSeconds).toBeGreaterThanOrEqual(60)
      expect(windowSeconds).toBeLessThanOrEqual(172800)
    }
    expect(SIGN_IN_CODE_LIMITS.code_send_number.limit).toBeLessThanOrEqual(5)
    expect(SIGN_IN_CODE_LIMITS.code_send_number_day.limit).toBeLessThanOrEqual(10)
  })
})

describe('friendly messages for mobile sign-in errors', () => {
  const error = (code: string) => ({ code, name: 'AuthApiError', status: 400, message: 'raw' }) as unknown as AuthError
  it('never shows raw errors', () => {
    expect(authErrorMessage(error('otp_expired'))).toBe('auth.phone.codeWrong')
    expect(authErrorMessage(error('sms_send_failed'))).toBe('auth.phone.sendFailed')
    expect(authErrorMessage(error('phone_provider_disabled'))).toBe('auth.phone.sendFailed')
    expect(authErrorMessage(error('over_sms_send_rate_limit'))).toBe('auth.phone.tooMany')
    expect(authErrorMessage(error('phone_exists'))).toBe('auth.phone.taken')
    expect(authErrorMessage(error('reauthentication_needed'))).toBe('auth.reauthNeeded')
  })

  it('says plainly when a password appears in a known leak (leaked password protection)', () => {
    const weak = (reasons: string[]) => ({ ...error('weak_password'), name: 'AuthWeakPasswordError', reasons }) as unknown as AuthError
    expect(authErrorMessage(weak(['pwned']))).toBe('errors.leakedPassword')
    expect(authErrorMessage(weak(['length', 'pwned']))).toBe('errors.leakedPassword')
    expect(authErrorMessage(weak(['length']))).toBe('errors.weakPassword')
    expect(authErrorMessage(error('weak_password'))).toBe('errors.weakPassword')
  })
})
