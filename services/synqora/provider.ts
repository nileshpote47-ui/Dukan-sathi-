import 'server-only'
import type { SynqoraProviderId } from '@/lib/config/synqora'
import { HttpSynqoraProvider } from './providers/http'
import { MockSynqoraProvider } from './providers/mock'
import type { SynqoraProvider } from './types'

/*
 * SYNQORA_PROVIDER = http | mock; unset = http when SYNQORA_URL and SYNQORA_SHARED_SECRET are both set, otherwise the
 * study is off (the page says "लवकरच"). Both providers need the shared secret, because the callback route checks
 * Synqora's signature with it. The test provider never serves real users. SYNQORA_URL must be https (a local
 * http://localhost Synqora is allowed outside production).
 */

/** Synqora's address, checked (no path, query or credentials), or null. */
export function synqoraBaseUrl(): string | null {
  const raw = process.env.SYNQORA_URL?.trim()
  if (!raw) return null
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.username || url.password || url.search || url.hash) return null
  const local = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
  if (url.protocol !== 'https:' && !(local && process.env.VERCEL_ENV !== 'production')) return null
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

/** The shared secret (server-only), when it is long enough to be a real secret. */
export function synqoraSecret(): string | null {
  const secret = process.env.SYNQORA_SHARED_SECRET?.trim()
  return secret && secret.length >= 32 ? secret : null
}

export function getSynqoraProviderId(): SynqoraProviderId | null {
  if (!synqoraSecret()) return null
  const chosen = process.env.SYNQORA_PROVIDER?.trim().toLowerCase() || (synqoraBaseUrl() ? 'http' : '')
  if (chosen === 'http') return synqoraBaseUrl() ? 'http' : null
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return 'mock'
  return null
}

export function getSynqoraProvider(): SynqoraProvider | null {
  const id = getSynqoraProviderId()
  if (!id) return null
  if (id === 'mock') return new MockSynqoraProvider()
  return new HttpSynqoraProvider({ baseUrl: synqoraBaseUrl() as string, secret: synqoraSecret() as string })
}
