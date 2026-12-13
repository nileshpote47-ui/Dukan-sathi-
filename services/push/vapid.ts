import 'server-only'
import { createECDH, hkdfSync } from 'node:crypto'

/*
 * The app's Web Push key pair (VAPID, RFC 8292), derived from the server secret so there is no extra secret to keep:
 * the private key never leaves the server; the public key is given to the browser when the owner turns
 * notifications on (it is public by design). Changing the server secret changes the keys, and phones then have to
 * turn notifications on again (the push services answer "gone" and the old addresses are removed).
 */

export interface VapidKeys {
  /** Uncompressed P-256 public key, base64url (what PushManager.subscribe() takes). */
  publicKey: string
  /** 32-byte private key, base64url. */
  privateKey: string
}

const cache = new Map<string, VapidKeys>()

export function vapidKeys(secret: string): VapidKeys {
  const known = cache.get(secret)
  if (known) return known
  // A random 32-byte value is a valid P-256 private key except with negligible probability; try the next one if not.
  for (let counter = 0; counter < 8; counter++) {
    const privateKey = Buffer.from(hkdfSync('sha256', secret, 'dukaansathi', `web push vapid v1 ${counter}`, 32))
    try {
      const ecdh = createECDH('prime256v1')
      ecdh.setPrivateKey(privateKey)
      const keys = { publicKey: ecdh.getPublicKey().toString('base64url'), privateKey: privateKey.toString('base64url') }
      cache.clear()
      cache.set(secret, keys)
      return keys
    } catch {
      // not a valid key for the curve: next counter
    }
  }
  throw new Error('Could not derive push keys')
}
