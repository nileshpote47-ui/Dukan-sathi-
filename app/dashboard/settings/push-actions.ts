'use server'

import { getProfile, requireUser } from '@/lib/auth/dal'
import { getTranslator } from '@/lib/i18n'
import { allowRequest } from '@/lib/security/rate-limit'
import { removePushSubscription, savePushSubscription, sendTestNotification } from '@/lib/services/push'
import { pushEndpointSchema, pushSubscriptionSchema } from '@/lib/validation/push'
import type { ActionResult } from '@/lib/validation/result'

/*
 * Phone notifications in Settings (competitor features stage 7). Each action re-checks the session; the phone's
 * address and keys are validated again on the server, and the database adds the owner (auth.uid()).
 */

export async function savePushSubscriptionAction(input: unknown): Promise<ActionResult> {
  await requireUser()
  const parsed = pushSubscriptionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'push.error' }
  if (!(await allowRequest('push_save'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await savePushSubscription(parsed.data)
  return result.ok ? { ok: true, message: 'push.turnedOn' } : { ok: false, error: 'push.error' }
}

export async function removePushSubscriptionAction(input: unknown): Promise<ActionResult> {
  await requireUser()
  const parsed = pushEndpointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'push.error' }
  const result = await removePushSubscription(parsed.data.endpoint)
  return result.ok ? { ok: true, message: 'push.turnedOff' } : { ok: false, error: 'push.error' }
}

export async function sendTestPushAction(input: unknown): Promise<ActionResult> {
  await requireUser()
  const parsed = pushEndpointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'push.error' }
  if (!(await allowRequest('push_test'))) return { ok: false, error: 'errors.rateLimited' }
  const language = (await getProfile())?.preferred_language ?? 'en'
  const t = getTranslator(language)
  const result = await sendTestNotification(parsed.data.endpoint, { title: 'DukaanSathi', body: t('push.testBody'), lang: language })
  return result.ok ? { ok: true, message: 'push.testSent' } : result
}
