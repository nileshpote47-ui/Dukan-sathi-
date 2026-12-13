/** One email to one owner (competitor features stage 7: reminder emails). */
export interface EmailMessage {
  to: string
  subject: string
  html: string
  text: string
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>
  /** Same key = the provider sends it once (a repeated request within its window is not sent again). */
  idempotencyKey?: string
}

export type EmailResult = { ok: true; id: string | null } | { ok: false; reason: 'skipped' | 'failed' }

export type EmailProviderId = 'resend' | 'mock'

export interface EmailProvider {
  readonly id: EmailProviderId
  send(message: EmailMessage): Promise<EmailResult>
}
