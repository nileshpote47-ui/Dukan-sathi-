import 'server-only'
import { MockDomainProvider } from './providers/mock'
import type { DomainProvider, DomainProviderId } from './types'

/**
 * DOMAIN_PROVIDER = mock (tests only). No real registrar is connected yet (owner's decision 2026-12-11), so
 * outside tests this returns null and the screens show "स्वतःचं नाव — लवकरच".
 */
export function getDomainProviderId(): DomainProviderId | null {
  const chosen = process.env.DOMAIN_PROVIDER?.trim().toLowerCase()
  // The test provider must never serve real users.
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return 'mock'
  return null
}

export function getDomainProvider(): DomainProvider | null {
  return getDomainProviderId() === 'mock' ? new MockDomainProvider() : null
}
