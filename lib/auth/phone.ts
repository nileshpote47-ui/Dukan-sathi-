/**
 * Indian mobile numbers for sign-in (Phase 10, Stage C). Pure helpers, safe on server and client.
 * Sign-in accepts Indian mobiles only (+91, 10 digits starting 6–9): the SMS route, its cost and
 * TRAI DLT registration are for India.
 */

/** Seconds before "send the code again" opens. Matches Supabase's minimum gap between codes to one number. */
export const OTP_RESEND_SECONDS = 60
export const OTP_LENGTH = 6

/** "98765 43210", "+91-98765-43210", "09876543210", "919876543210" → "+919876543210"; anything else → null. */
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '')
  const match = /^(?:\+?91|0)?([6-9][0-9]{9})$/.exec(digits)
  return match ? `+91${match[1]}` : null
}

/** "+919876543210" or "919876543210" (as Supabase stores it) → "+91 98765 43210". Other values are returned as they are. */
export function displayMobile(phone: string | null | undefined): string | null {
  if (!phone) return null
  const match = /^\+?91([6-9][0-9]{4})([0-9]{5})$/.exec(phone)
  return match ? `+91 ${match[1]} ${match[2]}` : phone
}

/** The 10 local digits of an Indian mobile ("+919876543210" → "9876543210"), e.g. to prefill a form. */
export function localMobileDigits(phone: string | null | undefined): string | null {
  const match = phone ? /^\+?91([6-9][0-9]{9})$/.exec(phone) : null
  return match ? match[1] : null
}
