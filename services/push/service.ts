import 'server-only'
import { serverSecret, siteUrl } from '@/services/publishing/env'
import { MockPushProvider } from './providers/mock'
import { WebPushProvider } from './providers/web-push'
import type { PushProvider } from './types'
import { vapidKeys } from './vapid'

/*
 * The only way the app sends phone notifications (competitor features stage 7: reminders). Needs the server secret
 * (PUBLISHING_SERVER_SECRET), from which the push keys are derived. PUSH_PROVIDER=mock for tests (refused in
 * production).
 */

export function getPushProvider(): PushProvider | null {
  const secret = serverSecret()
  if (!secret) return null
  if (process.env.PUSH_PROVIDER?.trim() === 'mock' && process.env.VERCEL_ENV !== 'production') return new MockPushProvider()
  // The push services want an https: (or mailto:) contact; a local test server's http address is not one.
  const site = siteUrl()
  return new WebPushProvider({ keys: vapidKeys(secret), subject: site.startsWith('https://') ? site : 'https://dukaansathi.co.in' })
}

/** The public key the browser needs to turn notifications on, or null when phone notifications cannot be sent. */
export function pushPublicKey(): string | null {
  const secret = serverSecret()
  return secret ? vapidKeys(secret).publicKey : null
}
