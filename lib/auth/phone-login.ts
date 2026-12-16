import 'server-only'
import { createHmac } from 'node:crypto'
import { headers } from 'next/headers'
import { SIGN_IN_CODE_LIMITS, type SignInCodeLimit } from '@/lib/config/rate-limits'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { serverSecret } from '@/services/publishing/env'

/**
 * Mobile number sign-in (Phase 10, Stage C; master prompt section 5).
 *
 * PHONE_LOGIN is a server switch: it goes on only after the owner has set up an SMS provider in
 * Supabase Auth and finished TRAI DLT registration (sender ID and the OTP template). Until then the
 * "मोबाईल नंबरने" choice shows "Coming soon". The code limits need the server secret, so without it
 * mobile sign-in stays off too (an SMS must never go out unlimited).
 */
export function isPhoneLoginOn(value: string | undefined): boolean {
  return ['on', '1', 'true'].includes(value?.trim().toLowerCase() ?? '')
}

export function phoneLoginReady(): boolean {
  return isPhoneLoginOn(process.env.PHONE_LOGIN) && serverSecret() !== null
}

/** Keyed hash of a number or address, so the limit table never holds either. */
export function limitSubject(secret: string, kind: 'number' | 'address', value: string): string {
  return createHmac('sha256', secret).update(`sign-in:${kind}:${value}`).digest('hex')
}

/** The visitor's network address as Vercel passes it (first entry of x-forwarded-for). */
export async function visitorAddress(): Promise<string> {
  const h = await headers()
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || h.get('x-real-ip')?.trim() || 'unknown'
}

/** 'ok': go ahead · 'limited': too many for now · 'unavailable': the limits could not be checked (nothing is sent). */
export type CodeGate = 'ok' | 'limited' | 'unavailable'

async function hit(secret: string, limit: SignInCodeLimit, subject: string): Promise<CodeGate> {
  const { limit: max, windowSeconds } = SIGN_IN_CODE_LIMITS[limit]
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('auth_rate_hit', {
    p_secret: secret,
    p_action: limit,
    p_subject: subject,
    p_limit: max,
    p_window_seconds: windowSeconds,
  })
  if (error) {
    // Fails closed, unlike the per-user limiter: an unchecked request could send paid SMS without end.
    log.error('[auth] sign-in code limit check failed', { limit, code: error.code })
    return 'unavailable'
  }
  if (data !== true) log.warn('[auth] sign-in code limited', { limit })
  return data === true ? 'ok' : 'limited'
}

const combine = (results: CodeGate[]): CodeGate =>
  results.includes('unavailable') ? 'unavailable' : results.includes('limited') ? 'limited' : 'ok'

/** May a code be sent to this number now? Counts the number (15 min and day) and the visitor's address. */
export async function maySendCode(phone: string): Promise<CodeGate> {
  const secret = serverSecret()
  if (!secret) return 'unavailable'
  const number = limitSubject(secret, 'number', phone)
  const address = limitSubject(secret, 'address', await visitorAddress())
  // Every limit is counted, even after one says no, so a blocked script keeps paying into all of them.
  const results = await Promise.all([
    hit(secret, 'code_send_number', number),
    hit(secret, 'code_send_number_day', number),
    hit(secret, 'code_send_address', address),
  ])
  return combine(results)
}

/** May another code be checked for this number now? */
export async function mayCheckCode(phone: string): Promise<CodeGate> {
  const secret = serverSecret()
  if (!secret) return 'unavailable'
  return hit(secret, 'code_check_number', limitSubject(secret, 'number', phone))
}
