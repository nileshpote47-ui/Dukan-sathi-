import { luminance, textOn } from '@/lib/config/brand-kit'
import type { PosterLayoutDefinition } from '@/lib/config/poster-templates'

/*
 * Brand Kit on poster templates (dashboard redesign, owner's request 2026-12-06): every template keeps its
 * shape (picture, decoration, text sizes) and takes the shop's own two colours. Light templates get a white
 * background tinted with the main colour, the main colour on the footer and button, and the second colour
 * on the offer badge; dark templates get the main colour as the background and the second colour on the
 * footer, button and badge. Text colours are picked for contrast, whatever colours the owner chose.
 */

export interface PosterBrand {
  primary: string
  accent: string
}

const hex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')

/** Mix two #rrggbb colours: t = 0 → a, t = 1 → b. */
export function mixColors(a: string, b: string, t: number): string {
  const channel = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16)
  return `#${[1, 3, 5].map((i) => hex(channel(a, i) + (channel(b, i) - channel(a, i)) * t)).join('')}`
}

/** WCAG contrast ratio of two #rrggbb colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const INK = '#17201c'
const INK_MUTED = '#3f4a45'
const PAPER_MUTED = '#e8efe9'

export function brandedLayout(layout: PosterLayoutDefinition, brand: PosterBrand): PosterLayoutDefinition {
  const dark = luminance(layout.colors.background[0]) < 0.3
  if (dark) {
    const text = textOn(brand.primary)
    return {
      ...layout,
      colors: {
        background: [brand.primary, mixColors(brand.primary, '#000000', 0.45)],
        text,
        muted: text === '#ffffff' ? PAPER_MUTED : INK_MUTED,
        accent: brand.accent,
        accentText: textOn(brand.accent),
        badge: brand.accent,
        badgeText: textOn(brand.accent),
      },
    }
  }
  const paper = '#ffffff'
  // A badge in the second colour, unless it would vanish on the white background (e.g. white).
  const badge = contrastRatio(brand.accent, paper) >= 1.5 ? brand.accent : brand.primary
  return {
    ...layout,
    colors: {
      background: [paper, mixColors(brand.primary, paper, 0.9)],
      text: contrastRatio(brand.primary, paper) >= 4.5 ? brand.primary : INK,
      muted: INK_MUTED,
      accent: brand.primary,
      accentText: textOn(brand.primary),
      badge,
      badgeText: textOn(badge),
    },
  }
}
