import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { CAROUSEL_SLIDE_KIND, MEDIA_BUCKET } from '@/lib/config/media'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { SavedCarousel } from '@/lib/validation/carousel'
import type { Json } from '@/types/database'
import { dbError, type ServiceResult } from './errors'

/*
 * Carousel writes. Each slide is rendered in the owner's browser and stored first (storeMedia, a POSTER asset with
 * metadata.kind = 'carousel_slide' on this content); saving the carousel then records the slides in order on
 * content_items.carousel and removes this content's slide files that are no longer used (older versions and
 * slides of a save that did not finish). Every query is filtered by the verified owner; RLS enforces the same.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>

async function slideAssets(supabase: Supabase, ownerId: string, contentId: string) {
  const { data, error } = await supabase
    .from('media_assets')
    .select('id, storage_path, status')
    .eq('owner_id', ownerId)
    .eq('content_item_id', contentId)
    .eq('asset_type', 'POSTER')
    .eq('metadata->>kind', CAROUSEL_SLIDE_KIND)
  if (error) log.error('[carousel] list slides', error.code, error.message)
  return data ?? []
}

async function removeAssets(supabase: Supabase, ownerId: string, assets: { id: string; storage_path: string | null }[]) {
  if (!assets.length) return
  const { error } = await supabase
    .from('media_assets')
    .delete()
    .eq('owner_id', ownerId)
    .in(
      'id',
      assets.map((a) => a.id),
    )
  if (error) {
    log.error('[carousel] remove slides', error.code, error.message)
    return
  }
  const paths = assets.map((a) => a.storage_path).filter((p): p is string => Boolean(p))
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove(paths)
    if (storageError) log.error('[carousel] remove slide files', storageError.message)
  }
}

/** Save the carousel on the owner's CAROUSEL content item. Every slide must be a stored slide of this content. */
export async function saveCarouselRecord(contentId: string, carousel: SavedCarousel): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const stored = await slideAssets(supabase, user.id, contentId)
  const ready = new Set(stored.filter((a) => a.status === 'READY').map((a) => a.id))
  if (!carousel.slides.every((slide) => ready.has(slide.render_id))) return { ok: false, error: 'media.error.notFound' }

  const { data, error } = await supabase
    .from('content_items')
    .update({ carousel: carousel as unknown as Json })
    .eq('id', contentId)
    .eq('owner_id', user.id)
    .eq('content_type', 'CAROUSEL')
    .select('id')
  if (error) return dbError(error)
  if (!data?.length) return { ok: false, error: 'errors.contentNotFound' }

  const used = new Set(carousel.slides.map((s) => s.render_id))
  await removeAssets(
    supabase,
    user.id,
    stored.filter((a) => !used.has(a.id)),
  )
  return { ok: true }
}

/**
 * Remove stored slides that the saved carousel does not use (a save the plan limit refused, or the owner left
 * halfway). Slides of the saved carousel are always kept.
 */
export async function discardUnusedSlides(contentId: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  const user = await requireUser()
  const supabase = await createClient()
  const { data: item } = await supabase.from('content_items').select('carousel').eq('id', contentId).eq('owner_id', user.id).maybeSingle()
  const saved = (item?.carousel as { slides?: { render_id?: unknown }[] } | null)?.slides ?? []
  const keep = new Set(saved.map((s) => s.render_id))
  const wanted = new Set(ids)
  const stored = await slideAssets(supabase, user.id, contentId)
  await removeAssets(
    supabase,
    user.id,
    stored.filter((a) => wanted.has(a.id) && !keep.has(a.id)),
  )
}
