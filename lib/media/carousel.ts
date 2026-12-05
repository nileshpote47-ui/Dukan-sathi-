import { CAROUSEL_SLIDES, type CarouselAspectRatio } from '@/lib/config/media'
import { missingOwnerFacts } from '@/lib/content/owner-facts'
import { posterDefaults } from '@/lib/media/poster-defaults'
import type { PosterTexts } from '@/lib/media/poster-layout'
import { savedCarouselSchema } from '@/lib/validation/carousel'
import type { AIContentResponse } from '@/services/ai/types'

/*
 * Starting point for a carousel, built only from the owner's own data (no AI call here): the saved
 * AI copy (cover line, one point per slide, call to action), the content request and the business
 * profile. Cover → one slide per point → closing slide with the call to action. The owner's product,
 * offer and price always appear word for word (on the cover when no other slide already shows them).
 */

export interface CarouselSlideDraft {
  /** Stable key in the editor (the rendered slide's id once saved). */
  id: string
  texts: PosterTexts
  imageId: string | null
}

export interface CarouselDraft {
  template: string
  aspectRatio: CarouselAspectRatio
  slides: CarouselSlideDraft[]
}

type DefaultsInput = Parameters<typeof posterDefaults>

const newId = () => globalThis.crypto.randomUUID()

/** Points from the AI copy (one per line), or the owner's description split into sentences. */
export function slidePoints(copy: AIContentResponse | null, description: string | null | undefined): string[] {
  const fromCopy = (copy?.slide_points ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (fromCopy.length) return fromCopy
  return (description ?? '')
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1)
    .slice(0, 4)
}

export function carouselDefaults(item: DefaultsInput[0], copy: AIContentResponse | null, business: DefaultsInput[2]): CarouselDraft {
  const poster = posterDefaults(item, copy, business)
  const shared = { businessName: poster.texts.businessName, footer: poster.texts.footer }
  const blank: PosterTexts = { headline: '', body: '', badge: '', cta: '', ...shared }
  // Room for the cover and the closing slide.
  const points = slidePoints(copy, item.description).slice(0, CAROUSEL_SLIDES.max - 2)
  const headline = poster.texts.headline
  const badge = poster.texts.badge
  const facts = missingOwnerFacts(item, [headline, badge, ...points].join('\n'))
    .map((fact) => fact.value)
    .join('\n')

  const slides: CarouselSlideDraft[] = [
    { id: newId(), imageId: null, texts: { ...blank, headline, badge, body: facts.slice(0, 400) } },
    ...points.map((point) => ({ id: newId(), imageId: null, texts: { ...blank, headline: point.slice(0, 120) } })),
    { id: newId(), imageId: null, texts: { ...blank, headline: poster.texts.cta || poster.texts.businessName } },
  ]
  return { template: poster.template, aspectRatio: '4:5', slides }
}

/** Re-open a saved carousel in the editor (null when the stored value is not a valid carousel). */
export function carouselFromSaved(value: unknown): CarouselDraft | null {
  const parsed = savedCarouselSchema.safeParse(value)
  if (!parsed.success) return null
  return {
    template: parsed.data.template,
    aspectRatio: parsed.data.aspect_ratio,
    slides: parsed.data.slides.map((slide) => ({ id: slide.render_id, texts: slide.texts, imageId: slide.image_asset_id })),
  }
}

/** Move a slide one place left (-1) or right (+1); out-of-range moves change nothing. */
export function moveSlide<T>(slides: T[], index: number, step: -1 | 1): T[] {
  const target = index + step
  if (index < 0 || index >= slides.length || target < 0 || target >= slides.length) return slides
  const next = [...slides]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
