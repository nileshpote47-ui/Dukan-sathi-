import { BRAND_COLORS } from '@/lib/config/site'

/*
 * Brand Kit (dashboard redesign, owner's request 2026-12-06): the shop's logo and two colours,
 * set on My Dukaan and used by poster templates. Colours are stored as lower-case #rrggbb
 * (database check constraints businesses_brand_*_color_check).
 */

export const HEX_COLOR = /^#[0-9a-f]{6}$/

/** Ready-made choices; the owner can also pick any colour. Each main colour keeps white text readable. */
export const BRAND_PRIMARY_PRESETS = ['#023f2e', '#0b6447', '#1e3a8a', '#7c2d12', '#9d174d', '#5b21b6', '#1f2937', '#9a3412'] as const
/** Second colours: bright highlights for offers, badges and borders. */
export const BRAND_ACCENT_PRESETS = ['#fe9f07', '#facc15', '#f97316', '#ef4444', '#22c55e', '#06b6d4', '#ec4899', '#ffffff'] as const

/** Used until the owner chooses their own: the Dukaan Sathi colours. */
export const DEFAULT_BRAND = { primary: BRAND_COLORS.green, accent: BRAND_COLORS.saffron } as const

/** Logo files: shown small, so they are kept small (PNG keeps a see-through background). */
export const LOGO_MAX_SIZE = 512

export interface BrandKit {
  primary: string
  accent: string
  /** Signed link to the logo picture (short-lived), or null. */
  logoUrl: string | null
  logoAssetId: string | null
  /** The owner chose the colours (false = the default colours are shown). */
  custom: boolean
}

/** The colours to use, falling back to the defaults when unset or invalid. */
export function brandColors(business: { brand_primary_color: string | null; brand_accent_color: string | null }) {
  const primary = business.brand_primary_color && HEX_COLOR.test(business.brand_primary_color) ? business.brand_primary_color : DEFAULT_BRAND.primary
  const accent = business.brand_accent_color && HEX_COLOR.test(business.brand_accent_color) ? business.brand_accent_color : DEFAULT_BRAND.accent
  return { primary, accent, custom: Boolean(business.brand_primary_color || business.brand_accent_color) }
}

/** Relative luminance (WCAG) of a #rrggbb colour. */
export function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Readable text colour on a background: white on dark colours, near-black on light ones. */
export const textOn = (hex: string) => (luminance(hex) > 0.4 ? '#17201c' : '#ffffff')
