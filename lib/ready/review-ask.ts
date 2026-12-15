import { normalizeIndianMobile } from '@/lib/auth/phone'
import { whatsAppSendLink } from '@/lib/customers/offer'

/*
 * "Google review मागा, एका टॅपने" (competitor features stage 23, from the owner's report "DukaanSathi + Synqora: अंतिम
 * अहवाल", features 12 and 38). Pure: the review message goes from the owner's own WhatsApp, one customer at a time,
 * through a wa.me link (no WhatsApp API, nothing sent by the app, no cost). Google forbids asking only happy customers
 * or giving anything for a review, so the same message goes to every customer the owner picks.
 */

/** The "पाठवलं" ticks for the review message, kept only on the owner's phone (removed on Log out). */
export const REVIEW_SENT_KEY = 'ds-review-sent'

/**
 * The wa.me link for the customer standing at the counter: their typed mobile number (Indian mobiles only, as
 * everywhere in the app) with the message. Null until the number is a real mobile or while there is no message. The
 * number is never stored.
 */
export function reviewSendLink(typedNumber: string, text: string): string | null {
  const phone = normalizeIndianMobile(typedNumber)
  const message = text.trim()
  return phone && message ? whatsAppSendLink(phone, message) : null
}
