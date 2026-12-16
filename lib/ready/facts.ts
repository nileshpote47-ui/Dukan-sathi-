import type { OfferingKind } from '@/lib/config/offerings'
import { RATE_CARD_MAX_ITEMS, type RateCardTitle } from '@/lib/config/ready'
import type { MessageKey, Translate } from '@/lib/i18n'
import type { LanguageCode } from '@/lib/config/languages'
import { placeName } from '@/lib/config/places'
import type { PreparedBusiness } from '@/lib/setup/prepared'
import { isGoogleMapsLink } from '@/lib/validation/setup'
import type { CardLine, RateRow } from '@/lib/ready/layouts'
import { isBusinessCategory } from '@/lib/config/categories'

/*
 * What the ready pictures show (competitor features stage 2). Pure, built ONLY from the shop's saved details:
 * no invented facts, prices or offers. An empty field is left out (the page links to where it is filled in).
 */

const clean = (value: string | null | undefined) => value?.replace(/\s+/g, ' ').trim() || null
const digits = (value: string | null) => (value ?? '').replace(/\D/g, '').slice(-10)

// ---------------------------------------------------------------------------------------------------------------
// Rate card

export interface RateItem {
  id: string
  name: string
  kind: OfferingKind
  /** The owner's own price words, or '' when there is none yet. */
  price: string
}

/** Ticked at first: the first products/services that have a price, in the owner's order (at most the limit). */
export function defaultRateSelection(items: RateItem[]): string[] {
  return items.filter((i) => i.price.trim()).slice(0, RATE_CARD_MAX_ITEMS).map((i) => i.id)
}

/** "सेवा आणि दर" when most of the list is services, else "आजचे भाव". */
export function defaultRateTitle(items: RateItem[]): RateCardTitle {
  const services = items.filter((i) => i.kind === 'SERVICE').length
  return items.length > 0 && services * 2 > items.length ? 'services' : 'today'
}

/** The rows drawn: ticked items that have a price, in the owner's order, at most the limit. */
export function rateRows(items: RateItem[], selected: readonly string[]): RateRow[] {
  const ticked = new Set(selected)
  return items
    .filter((i) => ticked.has(i.id) && i.price.trim())
    .slice(0, RATE_CARD_MAX_ITEMS)
    .map((i) => ({ name: i.name.trim(), price: i.price.trim() }))
}

// ---------------------------------------------------------------------------------------------------------------
// Visiting card

export type CardQrKind = 'website' | 'maps'

export interface VisitingCardFacts {
  name: string
  phone: string | null
  /** Left out when it is the same number as the phone. */
  whatsapp: string | null
  address: string | null
  /** The QR opens the shop's website while it is open to visitors, else its Google Maps link; none without either. */
  qr: { url: string; kind: CardQrKind } | null
}

/**
 * The shop's address for customers, in the picture's language: street, village, taluka, district and PIN. District
 * names from the pick-list are shown in that language; the state is left out (customers are local).
 */
export function cardAddress(business: Pick<PreparedBusiness, 'address_line' | 'village' | 'taluka' | 'district' | 'pincode'>, language: LanguageCode): string | null {
  const district = clean(business.district)
  const parts = [clean(business.address_line), clean(business.village), clean(business.taluka), district ? placeName(district, language) : null]
  const unique = parts.filter((p, i): p is string => Boolean(p) && parts.findIndex((q) => q?.toLowerCase() === p!.toLowerCase()) === i)
  return clean([unique.join(', '), clean(business.pincode)].filter(Boolean).join(' '))
}

export function visitingCardFacts(
  business: PreparedBusiness & { google_business_url: string | null },
  links: { websiteUrl: string | null },
  language: LanguageCode = 'en',
): VisitingCardFacts {
  const phone = clean(business.phone)
  const whatsapp = clean(business.whatsapp_number)
  const maps = isGoogleMapsLink(business.google_business_url) ? business.google_business_url : null
  return {
    name: business.business_name.trim(),
    phone,
    whatsapp: whatsapp && digits(whatsapp) !== digits(phone) ? whatsapp : null,
    address: cardAddress(business, language),
    qr: links.websiteUrl ? { url: links.websiteUrl, kind: 'website' } : maps ? { url: maps, kind: 'maps' } : null,
  }
}

/** What the visiting card draws: words in the shop's post language, from saved details only. */
export interface VisitingCardData {
  name: string
  /** The shop type, or null. */
  category: string | null
  lines: CardLine[]
  /** The QR opens this link (website, else Google Maps); null = no QR. */
  qrUrl: string | null
  qrLabel: string | null
}

/** A detail the card leaves out because it is not saved yet; the page links to where it is filled in. */
export type CardMissing = 'contact' | 'address' | 'qr'

export function buildVisitingCard(
  business: PreparedBusiness & { google_business_url: string | null },
  websiteUrl: string | null,
  t: Translate,
  language: LanguageCode,
): { card: VisitingCardData; missing: CardMissing[] } {
  const facts = visitingCardFacts(business, { websiteUrl }, language)
  const lines: CardLine[] = []
  if (facts.phone) lines.push({ label: t('ready.card.phone'), value: facts.phone })
  if (facts.whatsapp) lines.push({ label: t('ready.card.whatsapp'), value: facts.whatsapp })
  if (facts.address) lines.push({ label: t('ready.card.address'), value: facts.address, maxLines: 3 })
  const missing: CardMissing[] = []
  if (!facts.phone) missing.push('contact')
  if (!facts.address) missing.push('address')
  if (!facts.qr) missing.push('qr')
  return {
    card: {
      name: facts.name,
      category: isBusinessCategory(business.business_category) ? t(`category.${business.business_category}` as MessageKey) : null,
      lines,
      qrUrl: facts.qr?.url ?? null,
      qrLabel: facts.qr ? t(facts.qr.kind === 'website' ? 'ready.card.qr.website' : 'ready.card.qr.maps') : null,
    },
    missing,
  }
}

/** The second footer line of a rate card or greeting: the phone, else the village/town. */
export function footerLine(business: Pick<PreparedBusiness, 'phone' | 'village' | 'taluka' | 'district'>, t: Translate, language: LanguageCode = 'en'): string {
  const phone = clean(business.phone)
  if (phone) return t('ready.footer.phone', { phone })
  const district = clean(business.district)
  return clean(business.village) ?? clean(business.taluka) ?? (district ? placeName(district, language) : '')
}

/**
 * A short, safe file name: the shop's name in Latin letters and what the picture is. Names in Devanagari become
 * "dukaan" (some phones and browsers drop non-Latin download names).
 */
export function readyFileName(shopName: string, kind: 'rate-card' | 'visiting-card' | 'greeting' | 'upi-qr' | 'join-qr' | 'qr-stand' | 'birthday' | 'festival-offer' | 'festival-poster' | 'jatra-offer', extension: 'jpg' | 'png'): string {
  const base = shopName
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '')
  return `${base || 'dukaan'}-${kind}.${extension}`
}

// ---------------------------------------------------------------------------------------------------------------
// Review message

/** The ready WhatsApp message asking a customer for a Google review, with the owner's saved review link. */
export function reviewMessage(t: Translate, shopName: string, link: string): string {
  return t('ready.review.message', { shop: shopName.trim(), link })
}
