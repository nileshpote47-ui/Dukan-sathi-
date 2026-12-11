import 'server-only'
import sharp from 'sharp'
import { requireUser } from '@/lib/auth/dal'
import { MEDIA_BUCKET } from '@/lib/config/media'
import { isWebsiteClosed } from '@/lib/billing/products'
import { WEBSITE_BUCKET, WEBSITE_MAX_OFFERINGS, WEBSITE_PICTURE_MAX_BYTES, WEBSITE_PICTURE_MAX_SIDE, type WebsiteTemplate } from '@/lib/config/website'
import { listOfferings } from '@/lib/data/offerings'
import { getSetupState } from '@/lib/data/setup'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { buildSiteContent, type SiteContent } from '@/lib/website/content'
import type { Json } from '@/types/database'
import type { PostgrestError } from '@supabase/supabase-js'
import type { MessageKey } from '@/lib/i18n'
import { dbError, type ServiceResult } from './errors'

/*
 * The one-page website (Phase 10, Stage D; owner's decisions 2026-12-11). Writes go through the owner's session:
 * RLS, the column grants and shop_websites_guard() enforce the same rules (going public needs the Automatic path;
 * owners never close or reopen). The public page reads only the approved snapshot.
 */

/** The website guard's refusals as friendly messages (shop_websites_guard). */
function websiteDbError(error: PostgrestError): { ok: false; error: MessageKey } {
  if (error.message?.includes('website:automatic_only')) return { ok: false, error: 'setup.website.publishSoon' }
  if (error.message?.includes('website:renew')) return { ok: false, error: 'setup.website.renewFirst' }
  return dbError(error)
}

/** Is this address free for the signed-in owner? (Their own address counts as free.) */
export async function isSlugFree(slug: string): Promise<boolean> {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('shop_website_slug_free', { p_slug: slug })
  if (error) {
    log.error('[website] slug check', error.code)
    return false
  }
  return data === true
}

/** Saves the address and the look. Changing them after approval means approving again (the snapshot is cleared). */
export async function saveWebsiteDraft(slug: string, template: WebsiteTemplate): Promise<ServiceResult> {
  const state = await getSetupState()
  if (!state) return { ok: false, error: 'errors.saveFailed' }
  if (state.website?.status === 'CLOSED') return { ok: false, error: 'setup.website.closedNote' }
  if (state.website?.status === 'PUBLISHED' && state.website.slug !== slug) return { ok: false, error: 'setup.website.slugLocked' }
  if (!(await isSlugFree(slug))) return { ok: false, error: 'setup.website.slugTaken' }
  const supabase = await createClient()
  if (!state.website) {
    const { error } = await supabase.from('shop_websites').insert({ business_id: state.business.id, slug, template })
    if (error) return error.code === '23505' ? { ok: false, error: 'setup.website.slugTaken' } : dbError(error)
    return { ok: true }
  }
  const unchanged = state.website.slug === slug && state.website.template === template
  if (unchanged) return { ok: true }
  const changes = state.website.status === 'DRAFT' ? { slug, template, snapshot: null, approved_at: null } : { template }
  const { error } = await supabase.from('shop_websites').update(changes).eq('owner_id', state.business.owner_id)
  if (error) return error.code === '23505' ? { ok: false, error: 'setup.website.slugTaken' } : dbError(error)
  return { ok: true }
}

/** A public copy of one of the owner's pictures: re-encoded (no photo metadata), at most 1200 px, WebP. */
async function publicCopy(ownerId: string, storagePath: string): Promise<{ path: string; url: string } | null> {
  const supabase = await createClient()
  const { data: file, error } = await supabase.storage.from(MEDIA_BUCKET).download(storagePath)
  if (error || !file) return null
  let webp: Buffer
  try {
    webp = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 4096 * 4096 })
      .rotate()
      .resize({ width: WEBSITE_PICTURE_MAX_SIDE, height: WEBSITE_PICTURE_MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer()
  } catch {
    return null
  }
  if (webp.byteLength > WEBSITE_PICTURE_MAX_BYTES) return null
  const path = `${ownerId}/${globalThis.crypto.randomUUID()}.webp`
  const { error: uploadError } = await supabase.storage.from(WEBSITE_BUCKET).upload(path, webp, { contentType: 'image/webp', upsert: false })
  if (uploadError) {
    log.error('[website] picture upload', uploadError.message)
    return null
  }
  return { path, url: supabase.storage.from(WEBSITE_BUCKET).getPublicUrl(path).data.publicUrl }
}

/** Removes the owner's website pictures that the current snapshot does not use. */
async function removeUnusedPictures(ownerId: string, keep: Set<string>) {
  const supabase = await createClient()
  const { data } = await supabase.storage.from(WEBSITE_BUCKET).list(ownerId, { limit: 1000 })
  const stale = (data ?? []).map((f) => `${ownerId}/${f.name}`).filter((path) => !keep.has(path))
  if (stale.length) {
    const { error } = await supabase.storage.from(WEBSITE_BUCKET).remove(stale)
    if (error) log.error('[website] picture cleanup', error.message)
  }
}

/**
 * "मंजूर करा": the owner checked the preview. Builds the page from the saved profile, makes public copies of the
 * logo and product pictures and stores it as the snapshot. Nothing becomes public here.
 */
export async function approveWebsite(language: string | null): Promise<ServiceResult> {
  const user = await requireUser()
  const state = await getSetupState()
  if (!state?.website) return { ok: false, error: 'setup.website.saveFirst' }
  if (state.website.status === 'CLOSED') return { ok: false, error: 'setup.website.closedNote' }
  // A website whose paid year ended (Stage E) changes again only after the yearly payment.
  if (isWebsiteClosed(state.website)) return { ok: false, error: 'setup.website.renewFirst' }
  const supabase = await createClient()

  const offerings = (await listOfferings()).slice(0, WEBSITE_MAX_OFFERINGS)
  const assetIds = [state.business.logo_asset_id, ...offerings.map((o) => o.photoAssetId)].filter((id): id is string => Boolean(id))
  const { data: assets } = assetIds.length
    ? await supabase.from('media_assets').select('id, storage_path').eq('owner_id', user.id).eq('status', 'READY').in('id', assetIds)
    : { data: [] }
  const copies = new Map<string, { path: string; url: string }>()
  for (const asset of assets ?? []) {
    if (!asset.storage_path) continue
    const copy = await publicCopy(user.id, asset.storage_path)
    if (copy) copies.set(asset.id, copy)
  }

  const content: SiteContent = buildSiteContent({
    business: state.business,
    offerings: offerings.map((o) => ({ name: o.name, kind: o.kind, priceText: o.priceText, photoUrl: (o.photoAssetId && copies.get(o.photoAssetId)?.url) || null })),
    logoUrl: (state.business.logo_asset_id && copies.get(state.business.logo_asset_id)?.url) || null,
    reviewUrl: state.setup?.google_review_url ?? null,
    language,
  })
  const now = new Date().toISOString()
  const { error } = await supabase
    .from('shop_websites')
    .update({ snapshot: content as unknown as Json, approved_at: now, ...(state.website.status === 'PUBLISHED' ? { published_at: now } : {}) })
    .eq('owner_id', user.id)
  if (error) {
    await supabase.storage.from(WEBSITE_BUCKET).remove([...copies.values()].map((c) => c.path))
    return websiteDbError(error)
  }
  await removeUnusedPictures(user.id, new Set([...copies.values()].map((c) => c.path)))
  return { ok: true }
}

/** "लोकांना दाखवा": only on the Automatic path (checked here and by the database). */
export async function publishWebsite(): Promise<ServiceResult> {
  const user = await requireUser()
  const state = await getSetupState()
  if (!state?.website?.snapshot || !state.website.approved_at) return { ok: false, error: 'setup.website.approveFirst' }
  if (state.summary.path !== 'AUTOMATIC') return { ok: false, error: 'setup.website.publishSoon' }
  if (state.website.status !== 'DRAFT') return { ok: true }
  const supabase = await createClient()
  const { error } = await supabase.from('shop_websites').update({ status: 'PUBLISHED', published_at: new Date().toISOString() }).eq('owner_id', user.id)
  if (error) return websiteDbError(error)
  return { ok: true }
}
