import 'server-only'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { serverSecret } from '@/services/publishing/env'
import { readStopToken } from './stop-token'

/** True for a "stop" link the server made. Only checks the signature: changes nothing. */
export function isStopLink(token: unknown): boolean {
  const secret = serverSecret()
  return Boolean(secret && readStopToken(token, secret))
}

/**
 * Turns reminder emails off for the account a "stop" link was made for (competitor features stage 7). No sign-in
 * is needed: the link is signed by the server, and the database checks the server secret (reminders_email_off).
 * Returns false for a link that is not ours or when the database cannot be reached.
 */
export async function stopReminderEmails(token: unknown): Promise<boolean> {
  const secret = serverSecret()
  const ownerId = secret ? readStopToken(token, secret) : null
  if (!secret || !ownerId) return false
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('reminders_email_off', { p_secret: secret, p_owner_id: ownerId })
  if (error) {
    log.error('[reminders] email off', { code: error.code })
    return false
  }
  return data === true
}
