'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { withUsage } from '@/lib/billing/usage'
import { ASPECT_RATIOS, CAROUSEL_SLIDE_KIND, CAROUSEL_SLIDES } from '@/lib/config/media'
import { getContentItem } from '@/lib/data/content'
import type { MessageKey } from '@/lib/i18n'
import { validateImage, type ImageProblem } from '@/lib/media/image-file'
import { allowRequest } from '@/lib/security/rate-limit'
import { discardUnusedSlides, saveCarouselRecord } from '@/lib/services/carousel'
import { ownedPictureIds, storeMedia } from '@/lib/services/media'
import { carouselSlideSpecSchema, saveCarouselSchema } from '@/lib/validation/carousel'
import type { ActionResult } from '@/lib/validation/result'

/*
 * Carousel actions. The owner's browser renders each slide (same drawing code as posters) and stores it with
 * saveCarouselSlide, one request per slide (each file stays under the request size limit); saveCarousel then
 * records the slides in order. The session, the content item (the owner's own CAROUSEL), every picture and
 * every rendered slide are checked on the server. A saved carousel counts as one saved design (media_export);
 * nothing is charged if saving fails.
 */

const FILE_PROBLEMS: Record<ImageProblem, MessageKey> = {
  empty: 'media.error.notImage',
  notImage: 'media.error.notImage',
  tooLarge: 'media.error.tooLarge',
  dimensions: 'media.error.dimensions',
}

async function carouselItem(contentId: string) {
  const item = await getContentItem(contentId)
  return item && item.content_type === 'CAROUSEL' ? item : null
}

/** Store one rendered slide (not yet part of the saved carousel). */
export async function saveCarouselSlide(formData: FormData): Promise<ActionResult<{ id: string }>> {
  await requireOnboardedBusiness()
  let rawSpec: unknown
  try {
    rawSpec = JSON.parse(String(formData.get('spec') ?? ''))
  } catch {
    return { ok: false, error: 'errors.validation' }
  }
  const spec = carouselSlideSpecSchema.safeParse(rawSpec)
  if (!spec.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('carousel_slide'))) return { ok: false, error: 'errors.rateLimited' }
  if (!(await carouselItem(spec.data.content_id))) return { ok: false, error: 'errors.contentNotFound' }
  const pictureId = spec.data.image_asset_id
  if (pictureId && !(await ownedPictureIds([pictureId])).has(pictureId)) return { ok: false, error: 'media.error.notFound' }

  const file = formData.get('file')
  if (!(file instanceof Blob)) return { ok: false, error: 'media.error.notImage' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const checked = validateImage(bytes)
  if (!checked.ok) return { ok: false, error: FILE_PROBLEMS[checked.problem] }
  // Every slide is exactly the carousel's size, rendered as PNG or JPEG.
  const expected = ASPECT_RATIOS[spec.data.aspect_ratio]
  if (checked.info.width !== expected.width || checked.info.height !== expected.height || checked.info.mimeType === 'image/webp') {
    return { ok: false, error: 'media.error.dimensions' }
  }

  const { content_id, ...metadata } = spec.data
  const result = await storeMedia({
    bytes,
    info: checked.info,
    assetType: 'POSTER',
    sourceType: 'TEMPLATE_RENDERED',
    contentItemId: content_id,
    metadata: { kind: CAROUSEL_SLIDE_KIND, ...metadata },
  })
  if (!result.ok || !result.data) return result.ok ? { ok: false, error: 'errors.saveFailed' } : result
  return { ok: true, data: { id: result.data.id } }
}

/** Save the carousel: the stored slides in order (charged once as a saved design). */
export async function saveCarousel(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = saveCarouselSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'carousel.error.slides' }
  const { content_id, template, aspect_ratio, slides } = parsed.data
  if (!(await carouselItem(content_id))) return { ok: false, error: 'errors.contentNotFound' }
  const pictures = [...new Set(slides.map((s) => s.image_asset_id).filter((id): id is string => Boolean(id)))]
  const owned = await ownedPictureIds(pictures)
  if (pictures.some((id) => !owned.has(id))) return { ok: false, error: 'media.error.notFound' }

  const result = await withUsage('media_export', { type: 'content_item', id: content_id }, () =>
    saveCarouselRecord(content_id, { version: 1, template, aspect_ratio, slides, saved_at: new Date().toISOString() }),
  )
  if (!result.ok) {
    // Not saved (for example the plan limit): the slides stored for this save are removed again.
    await discardUnusedSlides(
      content_id,
      slides.map((s) => s.render_id),
    )
    return result
  }
  revalidatePath(`/dashboard/content/${content_id}`)
  revalidatePath('/dashboard/media')
  return { ok: true, message: 'carousel.saved' }
}

/** Remove slides stored for a save that did not finish (a later slide failed to upload). */
export async function discardCarouselSlides(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = z.object({ content_id: z.uuid(), ids: z.array(z.uuid()).max(CAROUSEL_SLIDES.max) }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await carouselItem(parsed.data.content_id))) return { ok: false, error: 'errors.contentNotFound' }
  await discardUnusedSlides(parsed.data.content_id, parsed.data.ids)
  return { ok: true }
}
