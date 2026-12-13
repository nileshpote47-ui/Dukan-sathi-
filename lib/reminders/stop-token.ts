import 'server-only'
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'

/*
 * The "stop reminder emails" link (competitor features stage 7). Every reminder email carries a link that turns
 * reminder emails off for that account without signing in (the owner may read the email on another phone). The
 * link names the account and is signed with a key derived from the server secret, so nobody can make a link for
 * someone else's account. It does not expire: an old email's link should still work.
 */

const INFO = 'dukaansathi reminder email stop v1'
const TOKEN = /^([0-9a-f]{32})\.([A-Za-z0-9_-]{22})$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const key = (secret: string) => Buffer.from(hkdfSync('sha256', secret, '', INFO, 32))
const sign = (secret: string, compact: string) => createHmac('sha256', key(secret)).update(compact).digest().subarray(0, 16)

/** The token for an account (owner id), or null for a malformed id. */
export function stopToken(ownerId: string, secret: string): string | null {
  if (!UUID.test(ownerId)) return null
  const compact = ownerId.replace(/-/g, '')
  return `${compact}.${sign(secret, compact).toString('base64url')}`
}

/** The account a token was made for, or null when it is malformed or not signed by us. */
export function readStopToken(token: unknown, secret: string): string | null {
  if (typeof token !== 'string') return null
  const match = TOKEN.exec(token)
  if (!match) return null
  const [, compact, signature] = match
  const given = Buffer.from(signature, 'base64url')
  const expected = sign(secret, compact)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`
}
