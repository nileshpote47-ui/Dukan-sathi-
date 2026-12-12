import { OFFER_MESSAGE_MAX } from '@/lib/config/customers'
import { RATE_CARD_MAX_ITEMS } from '@/lib/config/ready'

/*
 * "ग्राहकांना ऑफर पाठवा" (competitor features stage 3). Pure: the message the owner writes, with the line that tells
 * customers how to stop messages always added at the end, and the wa.me link that opens WhatsApp on the owner's phone
 * with that message for one customer. The app sends nothing itself. The ready pieces the owner can add are built
 * only from the shop's saved details (prices, open website): no invented offers or prices.
 */

/** The message as customers get it: the owner's words, then the stop line. Empty while the owner has written nothing. */
export function offerText(body: string, optOutLine: string): string {
  const words = body.trim().slice(0, OFFER_MESSAGE_MAX)
  return words ? `${words}\n\n${optOutLine.trim()}` : ''
}

/** wa.me wants the full number with the country code, digits only. */
export function whatsAppSendLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

/** Today's prices from the shop's own products and services (only those with a price, in the owner's order). */
export function priceLines(items: readonly { name: string; price: string | null }[], heading: string): string | null {
  const rows = items
    .map((item) => ({ name: item.name.replace(/\s+/g, ' ').trim(), price: (item.price ?? '').replace(/\s+/g, ' ').trim() }))
    .filter((item) => item.name && item.price)
    .slice(0, RATE_CARD_MAX_ITEMS)
  if (rows.length === 0) return null
  return [heading.trim(), ...rows.map((row) => `• ${row.name}: ${row.price}`)].join('\n')
}

/** Adds a ready piece to what the owner already wrote (on a new line), within the message limit. */
export function appendPiece(body: string, piece: string): string {
  const current = body.replace(/\s+$/, '')
  const next = current ? `${current}\n\n${piece.trim()}` : piece.trim()
  return next.slice(0, OFFER_MESSAGE_MAX)
}

/**
 * A short fingerprint of the message: the "पाठवलं" ticks on the owner's phone belong to one message, and start
 * again when the message changes.
 */
export function messageKey(text: string): string {
  let hash = 5381
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
  return (hash >>> 0).toString(36)
}
