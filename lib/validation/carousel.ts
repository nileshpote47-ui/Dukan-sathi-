import { z } from 'zod'
import { CAROUSEL_ASPECT_RATIOS, CAROUSEL_SLIDES } from '@/lib/config/media'
import { isPosterLayoutSlug } from '@/lib/config/poster-templates'
import { posterTextsSchema } from './media'

/*
 * Carousel input, checked on the server before anything is stored. The browser renders each slide;
 * the server checks the file (size, type) and that pictures and rendered slides are the owner's own.
 */

const template = z.string().max(60).refine(isPosterLayoutSlug)
const aspectRatio = z.enum(CAROUSEL_ASPECT_RATIOS)

/** A slide's texts: like a poster's, but a slide may be a picture with no headline. */
export const carouselTextsSchema = posterTextsSchema.extend({ headline: z.string().trim().max(120) })

const hasSomething = (slide: { texts: { headline: string; body: string }; image_asset_id: string | null }) =>
  Boolean(slide.texts.headline || slide.texts.body || slide.image_asset_id)

/** One rendered slide sent for storing (before the carousel itself is saved). */
export const carouselSlideSpecSchema = z
  .object({
    content_id: z.uuid(),
    template,
    aspect_ratio: aspectRatio,
    index: z.number().int().min(0).max(CAROUSEL_SLIDES.max - 1),
    texts: carouselTextsSchema,
    image_asset_id: z.uuid().nullable(),
  })
  .refine(hasSomething, { message: 'empty', path: ['texts', 'headline'] })

const savedSlideSchema = z
  .object({
    texts: carouselTextsSchema,
    image_asset_id: z.uuid().nullable(),
    /** The rendered slide: the owner's POSTER asset (metadata.kind = 'carousel_slide') of this content. */
    render_id: z.uuid(),
  })
  .refine(hasSomething, { message: 'empty', path: ['texts', 'headline'] })

const slides = z
  .array(savedSlideSchema)
  .min(CAROUSEL_SLIDES.min)
  .max(CAROUSEL_SLIDES.max)
  .refine((list) => new Set(list.map((s) => s.render_id)).size === list.length, { message: 'duplicate' })

/** "Save carousel": the slides in order, each already rendered and stored. */
export const saveCarouselSchema = z.object({ content_id: z.uuid(), template, aspect_ratio: aspectRatio, slides })

/** content_items.carousel as stored (version 1). */
export const savedCarouselSchema = z.object({
  version: z.literal(1),
  template,
  aspect_ratio: aspectRatio,
  slides,
  saved_at: z.iso.datetime({ offset: true }),
})
export type SavedCarousel = z.infer<typeof savedCarouselSchema>
