import 'server-only'
import type { TranslateProviderId } from '@/lib/config/translate'
import { MockTranslateProvider } from './providers/mock'
import { SarvamTranslateProvider } from './providers/sarvam'
import type { TranslateProvider } from './types'

/** TRANSLATE_PROVIDER = sarvam | mock; unset = sarvam when SARVAM_API_KEY is set, otherwise translation is off. */
export function getTranslateProviderId(): TranslateProviderId | null {
  const chosen = process.env.TRANSLATE_PROVIDER?.trim().toLowerCase() || (process.env.SARVAM_API_KEY ? 'sarvam' : '')
  if (chosen === 'sarvam') return process.env.SARVAM_API_KEY ? 'sarvam' : null
  // The test provider must never serve real users.
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return 'mock'
  return null
}

export function getTranslateProvider(): TranslateProvider | null {
  const id = getTranslateProviderId()
  if (!id) return null
  return id === 'sarvam' ? new SarvamTranslateProvider({ apiKey: process.env.SARVAM_API_KEY }) : new MockTranslateProvider()
}
