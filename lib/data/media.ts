import 'server-only'
import { AI_CLIP_SCOPE_PART } from '@/lib/config/ai-video'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { CAROUSEL_SLIDE_KIND, GENERATION_STALE_MS, MEDIA_BUCKET, REEL_VIDEO_KIND, MEDIA_EXTENSIONS, MEDIA_PAGE_SIZE, SIGNED_URL_TTL_SECONDS, type CarouselAspectRatio, type MediaMimeType, type MediaStatus } from '@/lib/config/media'
import { createClient } from '@/lib/supabase/server'
import { savedCarouselSchema } from '@/lib/validation/carousel'
import { mediaIdSchema, type MediaListParams } from '@/lib/validation/media'
import type { Tables } from '@/types/database'
import { log } from '@/lib/observability/log'

/*
 * Media reads. Every function verifies the signed-in user and filters by owner_id; RLS
 * enforces the same in the database and in storage. Files are private: pages get
 * short-lived signed URLs created on the server for the owner's own files only.
 */

const NOT_CAROUSEL_SLIDE = JSON.stringify({ kind: CAROUSEL_SLIDE_KIND })

export type MediaAsset = Tables<'media_assets'>
export type MediaAssetView = MediaAsset & {
  content: { id: string; title: string } | null
  /** Signed URL for viewing (READY assets only). */
  url: string | null
  /** What the owner should see: a generation stuck in GENERATING counts as FAILED. */
  displayStatus: MediaStatus
}

const COLUMNS = '*, content:content_items(id, title)'

function fail(what: string, error: { code?: string; message: string }): never {
  log.error(`[db] ${what}`, error.code, error.message)
  throw new Error(`Could not load ${what}`)
}

export function displayStatus(asset: Pick<MediaAsset, 'status' | 'created_at'>, now = Date.now()): MediaStatus {
  if (asset.status === 'GENERATING' && now - new Date(asset.created_at).getTime() > GENERATION_STALE_MS) return 'FAILED'
  return asset.status as MediaStatus
}

/** Signed view URLs for many files in one request. */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>()
  if (!paths.length) return urls
  const supabase = await createClient()
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)
  if (error) {
    log.error('[storage] sign', error.message)
    return urls
  }
  for (const entry of data ?? []) if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl)
  return urls
}

async function withUrls(rows: (MediaAsset & { content: { id: string; title: string } | null })[]): Promise<MediaAssetView[]> {
  const urls = await signPaths(rows.filter((r) => r.status === 'READY' && r.storage_path).map((r) => r.storage_path!))
  const now = Date.now()
  return rows.map((r) => ({ ...r, url: r.storage_path ? (urls.get(r.storage_path) ?? null) : null, displayStatus: displayStatus(r, now) }))
}

export async function listMediaAssets(params: MediaListParams): Promise<{ items: MediaAssetView[]; total: number }> {
  const user = await requireUser()
  const supabase = await createClient()
  const from = (params.page - 1) * MEDIA_PAGE_SIZE
  let query = supabase
    .from('media_assets')
    .select(COLUMNS, { count: 'exact' })
    .eq('owner_id', user.id)
    // Carousel slides are shown with their carousel (content page), not one by one in the library.
    .not('metadata', 'cs', NOT_CAROUSEL_SLIDE)
    .order('created_at', { ascending: false })
    .order('id', { ascending: true })
    .range(from, from + MEDIA_PAGE_SIZE - 1)
  if (params.type) query = query.eq('asset_type', params.type)
  const { data, error, count } = await query
  if (error) fail('media', error)
  return { items: await withUrls(data ?? []), total: count ?? 0 }
}

/** One asset (with a view URL and a download URL), or null if missing / not yours. */
export const getMediaAsset = cache(async (id: string): Promise<(MediaAssetView & { downloadUrl: string | null }) | null> => {
  if (!mediaIdSchema.safeParse(id).success) return null
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('media_assets').select(COLUMNS).eq('id', id).eq('owner_id', user.id).maybeSingle()
  if (error) fail('media', error)
  if (!data) return null
  const [view] = await withUrls([data])
  let downloadUrl: string | null = null
  if (data.status === 'READY' && data.storage_path) {
    const ext = MEDIA_EXTENSIONS[data.mime_type as MediaMimeType] ?? 'png'
    const name = `dukaan-sathi-${data.asset_type.toLowerCase()}-${data.id.slice(0, 8)}.${ext}`
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(data.storage_path, SIGNED_URL_TTL_SECONDS, { download: name })
    downloadUrl = signed?.signedUrl ?? null
  }
  return { ...view, downloadUrl }
})

/** Ready pictures (IMAGE) for the picture pickers, newest first. */
export async function listPictures(limit = 30): Promise<MediaAssetView[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select(COLUMNS)
    .eq('owner_id', user.id)
    .eq('asset_type', 'IMAGE')
    .eq('status', 'READY')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) fail('pictures', error)
  return withUrls(data ?? [])
}

/** The shop's own photos (the owner's uploads), newest first: shown behind reel scenes that have no picture. */
export async function listShopPhotos(limit = 8): Promise<MediaAssetView[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select(COLUMNS)
    .eq('owner_id', user.id)
    .eq('asset_type', 'IMAGE')
    .eq('source_type', 'UPLOAD')
    .eq('status', 'READY')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) fail('shop photos', error)
  return withUrls(data ?? [])
}

/** Ready media made for one content item. */
export async function listMediaForContent(contentId: string, limit = 12): Promise<MediaAssetView[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select(COLUMNS)
    .eq('owner_id', user.id)
    .eq('content_item_id', contentId)
    .eq('status', 'READY')
    .not('metadata', 'cs', NOT_CAROUSEL_SLIDE)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) fail('content media', error)
  return withUrls(data ?? [])
}

/** Signed URLs for specific owned, ready assets (e.g. pictures referenced by a storyboard). */
export async function getAssetUrls(ids: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids)].filter((id) => mediaIdSchema.safeParse(id).success)
  if (!unique.length) return {}
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select('id, storage_path')
    .eq('owner_id', user.id)
    .eq('status', 'READY')
    .in('id', unique)
  if (error) fail('media urls', error)
  const urls = await signPaths((data ?? []).map((r) => r.storage_path!).filter(Boolean))
  const result: Record<string, string> = {}
  for (const row of data ?? []) {
    const url = row.storage_path && urls.get(row.storage_path)
    if (url) result[row.id] = url
  }
  return result
}

export interface ReelVideoView {
  id: string
  url: string
  downloadUrl: string | null
  createdAt: string
  duration: number | null
  audioCodec: string | null
  fileSize: number | null
}

/** The current rendered video of one of the owner's reels (newest READY VIDEO asset), with signed links. */
export async function getReelVideo(contentId: string): Promise<ReelVideoView | null> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select('id, storage_path, created_at, metadata, file_size')
    .eq('owner_id', user.id)
    .eq('content_item_id', contentId)
    .eq('asset_type', 'VIDEO')
    .eq('metadata->>kind', REEL_VIDEO_KIND)
    .eq('status', 'READY')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) fail('reel video', error)
  if (!data?.storage_path) return null
  const [view, download] = await Promise.all([
    supabase.storage.from(MEDIA_BUCKET).createSignedUrl(data.storage_path, SIGNED_URL_TTL_SECONDS),
    supabase.storage.from(MEDIA_BUCKET).createSignedUrl(data.storage_path, SIGNED_URL_TTL_SECONDS, { download: `dukaan-sathi-reel-${data.id.slice(0, 8)}.mp4` }),
  ])
  if (!view.data?.signedUrl) return null
  const meta = (data.metadata ?? {}) as { duration?: unknown; audio_codec?: unknown }
  return {
    id: data.id,
    url: view.data.signedUrl,
    downloadUrl: download.data?.signedUrl ?? null,
    createdAt: data.created_at,
    duration: typeof meta.duration === 'number' ? meta.duration : null,
    audioCodec: typeof meta.audio_codec === 'string' ? meta.audio_codec : null,
    fileSize: data.file_size,
  }
}

export interface AiClipView {
  id: string
  status: 'GENERATING' | 'READY' | 'FAILED'
  url: string | null
  sceneId: string | null
  /** Made for this AI video part (AiVideoPart.id). */
  partId: string | null
}

/** A reel's AI clips (newest first), with view links for the ready ones. */
export async function listAiClips(contentId: string): Promise<AiClipView[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('media_assets')
    .select('id, status, storage_path, metadata, created_at')
    .eq('owner_id', user.id)
    .eq('content_item_id', contentId)
    .eq('asset_type', 'VIDEO')
    .eq('metadata->>kind', 'ai_clip')
    .order('created_at', { ascending: false })
    .limit(30)
  if (error) fail('ai clips', error)
  const urls = await signPaths((data ?? []).filter((r) => r.status === 'READY' && r.storage_path).map((r) => r.storage_path!))
  return (data ?? []).map((r) => ({
    id: r.id,
    status: r.status as AiClipView['status'],
    url: r.storage_path ? (urls.get(r.storage_path) ?? null) : null,
    sceneId: ((r.metadata ?? {}) as { scene_id?: string }).scene_id ?? null,
    partId: ((r.metadata ?? {}) as { scope?: string; part_id?: string }).scope === AI_CLIP_SCOPE_PART ? (((r.metadata ?? {}) as { part_id?: string }).part_id ?? null) : null,
  }))
}

/** A part's current video: its newest one that is ready or still being made (clips are newest first). */
export const currentPartClip = (clips: AiClipView[], partId: string): AiClipView | null =>
  clips.find((c) => c.partId === partId && c.status !== 'FAILED') ?? null

/** The ready videos of a reel's AI video parts, with the scenes each plays behind (for the preview and the reel video). */
export const readyPartClips = (parts: { id: string; scene_ids: string[] }[], clips: AiClipView[]): { clipId: string; sceneIds: string[]; url: string }[] =>
  parts.flatMap((p) => {
    const clip = currentPartClip(clips, p.id)
    return clip?.status === 'READY' && clip.url ? [{ clipId: clip.id, sceneIds: p.scene_ids, url: clip.url }] : []
  })

/** One of the owner's AI clips (any reel), for removing it. */
export async function getAiClip(id: string): Promise<{ id: string; status: string; contentId: string | null } | null> {
  if (!mediaIdSchema.safeParse(id).success) return null
  const user = await requireUser()
  const supabase = await createClient()
  const { data } = await supabase
    .from('media_assets')
    .select('id, status, content_item_id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .eq('asset_type', 'VIDEO')
    .eq('metadata->>kind', 'ai_clip')
    .maybeSingle()
  return data ? { id: data.id, status: data.status, contentId: data.content_item_id } : null
}

/** Which of the owner's assets are videos (AI clips used as scene backgrounds). */
export async function videoAssetIds(ids: string[]): Promise<string[]> {
  const unique = [...new Set(ids)].filter((id) => mediaIdSchema.safeParse(id).success)
  if (!unique.length) return []
  const user = await requireUser()
  const supabase = await createClient()
  const { data } = await supabase.from('media_assets').select('id').eq('owner_id', user.id).eq('asset_type', 'VIDEO').in('id', unique)
  return (data ?? []).map((r) => r.id)
}

export interface CarouselView {
  template: string
  aspectRatio: CarouselAspectRatio
  savedAt: string
  /** Rendered slides in order (url null when a slide file is missing). */
  slides: { id: string; url: string | null; imageId: string | null }[]
}

/** The saved carousel of a content item with signed links to its rendered slides (null when none is saved). */
export async function getCarouselView(carousel: unknown): Promise<CarouselView | null> {
  const parsed = savedCarouselSchema.safeParse(carousel)
  if (!parsed.success) return null
  const urls = await getAssetUrls(parsed.data.slides.map((s) => s.render_id))
  return {
    template: parsed.data.template,
    aspectRatio: parsed.data.aspect_ratio,
    savedAt: parsed.data.saved_at,
    slides: parsed.data.slides.map((s) => ({ id: s.render_id, url: urls[s.render_id] ?? null, imageId: s.image_asset_id })),
  }
}
