import type { PushPayload, PushProvider, PushResult, PushTarget } from '../types'

/**
 * Test sender (PUSH_PROVIDER=mock, never in production): sends nothing and keeps the last notifications for unit
 * tests. An address containing "gone" answers like a phone that turned notifications off.
 */
export const mockPushes: { target: PushTarget; payload: PushPayload }[] = []

export class MockPushProvider implements PushProvider {
  readonly id = 'mock' as const

  async send(target: PushTarget, payload: PushPayload): Promise<PushResult> {
    if (target.endpoint.includes('gone')) return { ok: false, gone: true }
    mockPushes.push({ target, payload })
    if (mockPushes.length > 50) mockPushes.shift()
    return { ok: true }
  }
}
