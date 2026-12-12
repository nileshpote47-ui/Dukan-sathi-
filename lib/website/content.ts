import { z } from 'zod'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { LANGUAGE_CODES, DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { WEEKDAYS } from '@/lib/config/opening-hours'
import { WEBSITE_MAX_OFFERINGS } from '@/lib/config/website'
import { isGoogleMapsLink, isGoogleReviewLink } from '@/lib/validation/setup'
import { weeklyHoursSchema } from '@/lib/validation/profile'
import { fullAddress, type PreparedBusiness } from '@/lib/setup/prepared'
import type { Tables } from '@/types/database'

/*
 * What the one-page website shows (Phase 10, Stage D; master prompt 9). Built ONLY from the owner's own profile:
 * no invented facts, prices or offers. The same content renders the preview (with short-lived picture links) and,
 * once the owner approves, is stored as the website's snapshot (with public picture links). Visitors see only the
 * snapshot, read through public_shop_website(); the private businesses row is never read for visitors.
 */

const text = (max: number) => z.string().max(max).nullable()
const httpsUrl = z.string().max(1000).regex(/^https:\/\//).nullable()

export const siteContentSchema = z.object({
  v: z.literal(1),
  name: z.string().min(1).max(200),
  category: z.enum(BUSINESS_CATEGORIES).nullable(),
  tagline: text(200),
  description: text(2000),
  phone: text(20),
  whatsapp: text(20),
  address: text(500),
  mapsUrl: httpsUrl,
  reviewUrl: httpsUrl,
  hours: z.array(z.object({ day: z.enum(WEEKDAYS), open: z.string().max(5), close: z.string().max(5) }).nullable()).length(7).nullable(),
  hoursText: text(500),
  logoUrl: httpsUrl,
  offerings: z
    .array(z.object({ name: z.string().max(80), kind: z.string().max(20), price: text(40), photoUrl: httpsUrl }))
    .max(WEBSITE_MAX_OFFERINGS),
  colors: z.object({ primary: text(9), accent: text(9) }),
  language: z.enum(LANGUAGE_CODES),
})

export type SiteContent = z.infer<typeof siteContentSchema>

export type SiteBusiness = PreparedBusiness &
  Pick<Tables<'businesses'>, 'google_business_url' | 'brand_primary_color' | 'brand_accent_color' | 'content_language'>

export interface SiteOffering {
  name: string
  kind: string
  priceText: string | null
  /** Picture link (signed for the preview, public for the snapshot), or null. */
  photoUrl: string | null
}

const COLOR = /^#[0-9a-fA-F]{6}$/
const clean = (value: string | null | undefined) => value?.trim() || null

/** Builds the page content from the owner's saved profile (pure). */
export function buildSiteContent(input: {
  business: SiteBusiness
  offerings: SiteOffering[]
  logoUrl: string | null
  reviewUrl: string | null
  language: string | null
}): SiteContent {
  const b = input.business
  const weekly = weeklyHoursSchema.safeParse(b.opening_hours_weekly)
  const language: LanguageCode = [b.content_language, input.language].find((code): code is LanguageCode => Boolean(code && isLanguageCode(code))) ?? DEFAULT_LANGUAGE
  return {
    v: 1,
    name: b.business_name.trim(),
    category: (BUSINESS_CATEGORIES as readonly string[]).includes(b.business_category) ? (b.business_category as SiteContent['category']) : null,
    tagline: clean(b.brand_tagline),
    description: clean(b.description),
    phone: clean(b.phone),
    whatsapp: clean(b.whatsapp_number),
    address: fullAddress(b) || null,
    mapsUrl: isGoogleMapsLink(b.google_business_url) ? b.google_business_url : null,
    reviewUrl: isGoogleReviewLink(input.reviewUrl) ? input.reviewUrl : null,
    hours: weekly.success ? WEEKDAYS.map((day) => (weekly.data[day] ? { day, ...weekly.data[day]! } : null)) : null,
    hoursText: weekly.success ? null : clean(b.opening_hours),
    logoUrl: input.logoUrl,
    offerings: input.offerings.slice(0, WEBSITE_MAX_OFFERINGS).map((o) => ({
      name: o.name,
      kind: o.kind,
      price: clean(o.priceText),
      photoUrl: o.photoUrl,
    })),
    colors: {
      primary: b.brand_primary_color && COLOR.test(b.brand_primary_color) ? b.brand_primary_color : null,
      accent: b.brand_accent_color && COLOR.test(b.brand_accent_color) ? b.brand_accent_color : null,
    },
    language,
  }
}

/** A stored snapshot, checked before it is shown (null when it is not one we wrote). */
export function parseSiteContent(value: unknown): SiteContent | null {
  const parsed = siteContentSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** Digits for tel: and wa.me links (Indian numbers get the 91 country code). */
export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return digits.length === 10 ? `91${digits}` : digits
}

/**
 * "WhatsApp वर ऑर्डर करा" on each product or service (competitor features stage 3; every website, owner's decision
 * 2026-12-12): opens WhatsApp with the shop's number and a ready message naming the item. Nothing is ordered or paid
 * through the website; the customer and the shop talk on WhatsApp. No number, no button.
 */
export function orderLink(whatsappOrPhone: string | null, message: string): string | null {
  if (!whatsappOrPhone) return null
  const digits = phoneDigits(whatsappOrPhone)
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null
}
