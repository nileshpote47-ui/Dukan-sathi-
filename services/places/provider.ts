import 'server-only'
import type { PlacesProviderId } from '@/lib/config/nearby'
import { GooglePlacesProvider } from './providers/google'
import { MockPlacesProvider } from './providers/mock'
import type { PlacesProvider } from './types'

/**
 * PLACES_PROVIDER = google | mock; unset = google when GOOGLE_PLACES_API_KEY is set, otherwise the comparison is off
 * (the page says "लवकरच"). The test provider never serves real users.
 */
export function getPlacesProviderId(): PlacesProviderId | null {
  const chosen = process.env.PLACES_PROVIDER?.trim().toLowerCase() || (process.env.GOOGLE_PLACES_API_KEY ? 'google' : '')
  if (chosen === 'google') return process.env.GOOGLE_PLACES_API_KEY ? 'google' : null
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return 'mock'
  return null
}

export function getPlacesProvider(): PlacesProvider | null {
  const id = getPlacesProviderId()
  if (!id) return null
  return id === 'google' ? new GooglePlacesProvider({ apiKey: process.env.GOOGLE_PLACES_API_KEY }) : new MockPlacesProvider()
}
