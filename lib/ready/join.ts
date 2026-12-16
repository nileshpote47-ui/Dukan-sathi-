import type { LanguageCode } from '@/lib/config/languages'
import { placeName } from '@/lib/config/places'
import { whatsAppSendLink } from '@/lib/customers/offer'
import type { Translate } from '@/lib/i18n'
import type { PreparedBusiness } from '@/lib/setup/prepared'
import { normalizePhone } from '@/lib/validation/publishing'

/*
 * "ऑफरसाठी जोडा" QR (competitor features stage 4, owner's choice 2026-12-12). Pure. A QR for the counter. Since
 * competitor features stage 33 (owner's request 2026-12-16) it opens the shop's join page (/j/<code>), where the
 * customer types their own number and taps "हो, मला ऑफर पाठवा": they are added to "माझे ग्राहक" by themselves
 * (WhatsApp lets no app read the messages a shop receives, so a WhatsApp message alone can never add anyone). When the
 * join page's address cannot be made, the QR opens WhatsApp with a ready message to the shop's own number as before
 * (stage 4: the owner then adds the customer by hand). The number is the shop's saved WhatsApp, else its phone (the
 * same rule as the website's order button). No number, no QR.
 */

/** The number customers message: the shop's WhatsApp number, else its phone, as +91…; null when neither is usable. */
export function joinNumber(business: Pick<PreparedBusiness, 'whatsapp_number' | 'phone'>): string | null {
  for (const raw of [business.whatsapp_number, business.phone]) {
    const phone = raw?.trim() ? normalizePhone(raw) : null
    if (phone) return phone
  }
  return null
}

/** How the number reads on the picture: Indian mobiles as "98765 43210", other numbers as saved (+…). */
export function displayNumber(phoneE164: string): string {
  const m = /^\+91([6-9]\d{4})(\d{5})$/.exec(phoneE164)
  return m ? `${m[1]} ${m[2]}` : phoneE164
}

/** The QR's content: wa.me with the shop's number and the customer's ready message. */
export function joinLink(phoneE164: string, message: string): string {
  return whatsAppSendLink(phoneE164, message)
}

/** The town under the QR (the number is already printed above it): village, else taluka, else district. */
export function placeLine(business: Pick<PreparedBusiness, 'village' | 'taluka' | 'district'>, language: LanguageCode): string {
  const clean = (value: string | null | undefined) => value?.replace(/\s+/g, ' ').trim() || null
  const district = clean(business.district)
  return clean(business.village) ?? clean(business.taluka) ?? (district ? placeName(district, language) : '')
}

export interface JoinCard {
  shopName: string
  /** The QR's content: the shop's join page, else (no page address) wa.me with the ready message. */
  link: string
  /** True when the QR opens the join page (customers add themselves). */
  joinPage: boolean
  /** What the customer's WhatsApp sends (shown to the owner too). */
  message: string
  /** The pill on the picture, e.g. "ऑफरसाठी स्कॅन करा". */
  title: string
  /** e.g. "WhatsApp: 98765 43210" */
  numberLine: string
  /** e.g. "फोनच्या कॅमेऱ्याने स्कॅन करा आणि तुमचा नंबर द्या" */
  helpLine: string
  footerLine: string
}

/**
 * What the counter picture shows, in the shop's post language (customers read it); null without a number. `joinUrl`
 * is the shop's join page address (stage 33); without it the QR opens WhatsApp as in stage 4.
 */
export function buildJoinCard(
  business: Pick<PreparedBusiness, 'business_name' | 'whatsapp_number' | 'phone' | 'village' | 'taluka' | 'district'>,
  t: Translate,
  language: LanguageCode,
  joinUrl: string | null = null,
): JoinCard | null {
  const phone = joinNumber(business)
  if (!phone) return null
  const shopName = business.business_name.replace(/\s+/g, ' ').trim()
  const message = t('ready.join.message', { shop: shopName })
  return {
    shopName,
    link: joinUrl ?? joinLink(phone, message),
    joinPage: joinUrl !== null,
    message,
    title: t('ready.join.picture.title'),
    numberLine: t('ready.join.picture.number', { number: displayNumber(phone) }),
    helpLine: t(joinUrl ? 'ready.join.picture.helpPage' : 'ready.join.picture.help'),
    footerLine: placeLine(business, language),
  }
}
