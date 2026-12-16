import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { JOIN_RESULTS, type JoinOutcome, type JoinResult } from '@/lib/config/join'
import { mayJoin } from '@/lib/customers/join-limits'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { JoinShopInput } from '@/lib/validation/join'
import { serverSecret } from '@/services/publishing/env'

/*
 * The shop's join page (competitor features stage 33). A customer's yes is saved ONLY by customer_join() with the
 * server secret, after this server's own limits; it adds the customer to that shop's list as 'qr_join' and never
 * changes a customer already there. The owner makes a new code only for their own shop (join_link_my_code()).
 * Nothing here is logged about the customer (no number, name, address or code).
 */

const isJoinResult = (value: unknown): value is JoinResult => typeof value === 'string' && (JOIN_RESULTS as readonly string[]).includes(value)

/** The customer's yes from the join page. */
export async function joinShop(input: JoinShopInput): Promise<JoinOutcome> {
  const secret = serverSecret()
  if (!secret) return 'unavailable'
  const gate = await mayJoin(secret, input.code, input.phone)
  if (gate !== 'ok') return gate
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('customer_join', {
    p_secret: secret,
    p_code: input.code,
    p_phone: input.phone,
    p_name: input.name || null,
  })
  if (error || !isJoinResult(data)) {
    log.error('[join] save failed', { code: error?.code })
    return 'unavailable'
  }
  return data
}

/** A new join code for the owner's shop: the old QR stops working. */
export async function renewJoinCode(): Promise<{ ok: true } | { ok: false }> {
  await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.rpc('join_link_my_code', { p_new: true })
  if (error) {
    log.error('[join] renew', error.code)
    return { ok: false }
  }
  return { ok: true }
}
