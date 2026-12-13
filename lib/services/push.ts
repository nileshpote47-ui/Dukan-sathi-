import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { PushSubscriptionInput } from '@/lib/validation/push'
import { getPushProvider } from '@/services/push/service'
import { dbError, type ServiceResult } from './errors'

/*
 * Phone notifications for reminders (competitor features stage 7). The only writes to push_subscriptions:
 * saving this phone for the signed-in owner (push_save_subscription adds auth.uid(); a phone used by another
 * account before moves to this one) and forgetting it. Inputs are validated by the caller (lib/validation/push).
 */

export async function savePushSubscription(input: PushSubscriptionInput): Promise<ServiceResult> {
  await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.rpc('push_save_subscription', { p_endpoint: input.endpoint, p_p256dh: input.keys.p256dh, p_auth: input.keys.auth })
  if (error) return dbError(error)
  return { ok: true }
}

/** Forgets one of the owner's phones (row level security: only their own). */
export async function removePushSubscription(endpoint: string): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.from('push_subscriptions').delete().eq('owner_id', user.id).eq('endpoint', endpoint)
  if (error) return dbError(error)
  return { ok: true }
}

/**
 * "Send a test": one notification to one of the owner's own saved phones. A phone whose push service says the
 * address no longer works is forgotten. Not counted anywhere (no credits); limited by the push_test rate limit.
 */
export async function sendTestNotification(endpoint: string, words: { title: string; body: string; lang: string }): Promise<ServiceResult> {
  const user = await requireUser()
  const provider = getPushProvider()
  if (!provider) return { ok: false, error: 'push.notReady' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('push_subscriptions').select('endpoint, p256dh, auth_key').eq('owner_id', user.id).eq('endpoint', endpoint).maybeSingle()
  if (error) return dbError(error)
  if (!data) return { ok: false, error: 'push.testGone' }
  const result = await provider.send(
    { endpoint: data.endpoint, p256dh: data.p256dh, auth: data.auth_key },
    { title: words.title, body: words.body, url: '/dashboard/settings', tag: 'test', lang: words.lang },
  )
  if (result.ok) return { ok: true }
  if (result.gone) {
    const removed = await supabase.from('push_subscriptions').delete().eq('owner_id', user.id).eq('endpoint', endpoint)
    if (removed.error) log.warn('[push] forget gone phone', { code: removed.error.code })
    return { ok: false, error: 'push.testGone' }
  }
  return { ok: false, error: 'push.testFailed' }
}
