import 'server-only'
import { createHmac } from 'node:crypto'
import { visitorAddress } from '@/lib/auth/phone-login'
import { JOIN_LIMITS, type JoinLimit } from '@/lib/config/rate-limits'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/*
 * Limits for the shop's join page (competitor features stage 33): counted before anything is saved, per network
 * address, per number and per shop, through auth_rate_hit() with keyed hashes only (the table never holds an address,
 * a number or a code), failing closed like the sign-in code limits.
 */

export type JoinGate = 'ok' | 'limited' | 'unavailable'

/** Keyed hash of an address, number or code, so the limit table never holds any of them. */
export function joinLimitSubject(secret: string, kind: 'address' | 'number' | 'shop', value: string): string {
  return createHmac('sha256', secret).update(`join:${kind}:${value}`).digest('hex')
}

async function hit(secret: string, limit: JoinLimit, subject: string): Promise<JoinGate> {
  const { limit: max, windowSeconds } = JOIN_LIMITS[limit]
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('auth_rate_hit', {
    p_secret: secret,
    p_action: limit,
    p_subject: subject,
    p_limit: max,
    p_window_seconds: windowSeconds,
  })
  if (error) {
    log.error('[join] limit check failed', { limit, code: error.code })
    return 'unavailable'
  }
  if (data !== true) log.warn('[join] limited', { limit })
  return data === true ? 'ok' : 'limited'
}

/** May this number join this shop's list now, from this network address? Every limit is counted. */
export async function mayJoin(secret: string, code: string, phone: string): Promise<JoinGate> {
  const address = joinLimitSubject(secret, 'address', await visitorAddress())
  const number = joinLimitSubject(secret, 'number', phone)
  const shop = joinLimitSubject(secret, 'shop', code)
  const results = await Promise.all([
    hit(secret, 'join_address', address),
    hit(secret, 'join_address_day', address),
    hit(secret, 'join_number', number),
    hit(secret, 'join_shop_day', shop),
  ])
  return results.includes('unavailable') ? 'unavailable' : results.includes('limited') ? 'limited' : 'ok'
}
