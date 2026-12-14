import { createHmac, timingSafeEqual } from 'node:crypto'
import { SYNQORA_SIGNATURE_MAX_AGE_SECONDS } from '@/lib/config/synqora'

/*
 * Signing between DukaanSathi and Synqora (competitor features stage 19; docs/SYNQORA_STUDY_API.md). Both sides keep
 * the same shared secret (SYNQORA_SHARED_SECRET, server-only). Every request and callback carries
 *   X-Synqora-Timestamp: <unix seconds>
 *   X-Synqora-Signature: v1=<hex HMAC-SHA256 of "<timestamp>.<raw body>">
 * and is refused when the time is more than 5 minutes away from now or the signature does not match.
 */

export function signBody(secret: string, timestamp: number, body: string): string {
  return `v1=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`
}

/** Headers for a signed request from DukaanSathi. */
export function signedHeaders(secret: string, body: string, now: number = Date.now()): Record<string, string> {
  const timestamp = Math.floor(now / 1000)
  return { 'x-synqora-timestamp': String(timestamp), 'x-synqora-signature': signBody(secret, timestamp, body) }
}

export type SignatureCheck = { ok: true } | { ok: false; reason: 'missing' | 'stale' | 'mismatch' }

/** Checks a signed callback from Synqora (the raw body, exactly as received). */
export function verifySignature(
  secret: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  body: string,
  now: number = Date.now(),
): SignatureCheck {
  if (!timestampHeader || !signatureHeader || !/^\d{1,12}$/.test(timestampHeader)) return { ok: false, reason: 'missing' }
  const timestamp = Number(timestampHeader)
  if (Math.abs(Math.floor(now / 1000) - timestamp) > SYNQORA_SIGNATURE_MAX_AGE_SECONDS) return { ok: false, reason: 'stale' }
  const given = Buffer.from(signatureHeader.trim())
  const expected = Buffer.from(signBody(secret, timestamp, body))
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: 'mismatch' }
  return { ok: true }
}
