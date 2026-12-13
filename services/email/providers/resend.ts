import 'server-only'
import { log } from '@/lib/observability/log'
import type { EmailMessage, EmailProvider, EmailResult } from '../types'

/*
 * Resend (https://resend.com/docs/api-reference/emails/send-email): the same sending service and verified domain
 * (dukaansathi.co.in) as the sign-in emails. The key (RESEND_API_KEY) is server-only and never logged; neither is
 * the address an email goes to.
 */

const ENDPOINT = 'https://api.resend.com/emails'
const TIMEOUT_MS = 15_000

export class ResendEmailProvider implements EmailProvider {
  readonly id = 'resend' as const

  constructor(private readonly options: { apiKey: string; from: string; replyTo?: string }) {}

  async send(message: EmailMessage): Promise<EmailResult> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.options.apiKey}`,
      'Content-Type': 'application/json',
    }
    if (message.idempotencyKey) headers['Idempotency-Key'] = message.idempotencyKey
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          from: this.options.from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
          headers: message.headers,
          ...(this.options.replyTo ? { reply_to: this.options.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) {
        log.warn('[email] send refused', { provider: this.id, status: response.status })
        return { ok: false, reason: 'failed' }
      }
      const body = (await response.json().catch(() => null)) as { id?: unknown } | null
      return { ok: true, id: typeof body?.id === 'string' ? body.id : null }
    } catch (error) {
      log.warn('[email] send failed', { provider: this.id, reason: error instanceof Error ? error.name : 'unknown' })
      return { ok: false, reason: 'failed' }
    }
  }
}
