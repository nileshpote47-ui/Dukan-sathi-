import 'server-only'
import webpush, { WebPushError } from 'web-push'
import { log } from '@/lib/observability/log'
import { isPushEndpoint } from '@/lib/reminders/push-endpoint'
import type { PushPayload, PushProvider, PushResult, PushTarget } from '../types'
import type { VapidKeys } from '../vapid'

/*
 * Web Push through the browser's own push service (Google for Chrome on Android, Apple, Mozilla, Microsoft). The
 * message is encrypted for that one phone (RFC 8291); the push service sees only where it goes and when.
 */

const TTL_SECONDS = 24 * 60 * 60
const TIMEOUT_MS = 10_000

export class WebPushProvider implements PushProvider {
  readonly id = 'web-push' as const

  constructor(private readonly options: { keys: VapidKeys; subject: string }) {}

  async send(target: PushTarget, payload: PushPayload): Promise<PushResult> {
    // Saved addresses were checked already; check again before the server sends anything anywhere.
    if (!isPushEndpoint(target.endpoint)) return { ok: false, gone: true }
    try {
      await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, JSON.stringify(payload), {
        vapidDetails: { subject: this.options.subject, publicKey: this.options.keys.publicKey, privateKey: this.options.keys.privateKey },
        TTL: TTL_SECONDS,
        urgency: 'normal',
        timeout: TIMEOUT_MS,
      })
      return { ok: true }
    } catch (error) {
      const status = error instanceof WebPushError ? error.statusCode : null
      // 404/410: the phone turned notifications off or the address expired. 403: made for other keys.
      const gone = status === 404 || status === 410 || status === 403
      log.warn('[push] send failed', { status: status ?? 'network', gone })
      return { ok: false, gone }
    }
  }
}
