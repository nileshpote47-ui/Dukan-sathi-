import type { EmailMessage, EmailProvider, EmailResult } from '../types'

/** Test sender (EMAIL_PROVIDER=mock, never in production): sends nothing, keeps the last messages for unit tests. */
export const mockOutbox: EmailMessage[] = []

export class MockEmailProvider implements EmailProvider {
  readonly id = 'mock' as const

  async send(message: EmailMessage): Promise<EmailResult> {
    mockOutbox.push(message)
    if (mockOutbox.length > 50) mockOutbox.shift()
    return { ok: true, id: `mock_${mockOutbox.length}` }
  }
}
