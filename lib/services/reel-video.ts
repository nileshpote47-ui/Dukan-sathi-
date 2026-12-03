import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { AI_CLIP_FOLDER } from '@/lib/config/ai-video'
import { MEDIA_BUCKET, REEL_VIDEO_KIND, VIDEO_MAX_BYTES, VIDEO_MIME_TYPE } from '@/lib/config/media'
import { checkReelVideo, type VideoFileInfo } from '@/lib/media/video-file'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'
import { dbError, type ServiceResult } from './errors'

/*
 * Reel videos (rendered in the owner's browser). The browser never chooses where the file goes or what it is:
 *   1. startReelVideoUpload: the server creates a one-time signed upload link for a new path under
 *      <owner_id>/videos/<content_id>/ (storage RLS also limits MP4 files to that folder);
 *   2. the browser uploads the MP4 straight to storage (too large for a Server Action);
 *   3. saveReelVideo: the server checks the path, the size and the file's own content (MP4, H.264, 9:16, 8–60 s),
 *      records it as the reel's VIDEO asset and removes older videos of the reel (one current video per reel).
 */

export const VIDEO_FOLDER = 'videos'
/** Bytes read from the start of the file to check it (our files keep their index at the start). */
const HEAD_BYTES = 1024 * 1024

const folderOf = (ownerId: string, contentId: string) => `${ownerId}/${VIDEO_FOLDER}/${contentId}`
const pathPattern = (ownerId: string, contentId: string) =>
  new RegExp(`^${ownerId}/${VIDEO_FOLDER}/${contentId}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.mp4$`)

export async function startReelVideoUpload(contentId: string): Promise<ServiceResult<{ path: string; uploadUrl: string }>> {
  const user = await requireUser()
  const supabase = await createClient()
  const path = `${folderOf(user.id, contentId)}/${globalThis.crypto.randomUUID()}.mp4`
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path)
  if (error || !data?.signedUrl) {
    log.error('[storage] video upload link', error?.message)
    return { ok: false, error: 'media.error.uploadFailed' }
  }
  return { ok: true, data: { path, uploadUrl: data.signedUrl } }
}

async function removeFiles(paths: string[]) {
  if (!paths.length) return
  const supabase = await createClient()
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths)
  if (error) log.error('[storage] video remove', error.message)
}

export async function saveReelVideo(input: {
  contentId: string
  businessId: string
  path: string
}): Promise<ServiceResult<{ id: string; info: VideoFileInfo }>> {
  const user = await requireUser()
  if (!pathPattern(user.id, input.contentId).test(input.path)) return { ok: false, error: 'reelVideo.error.invalid' }
  const supabase = await createClient()
  const folder = folderOf(user.id, input.contentId)
  const name = input.path.slice(folder.length + 1)

  const { data: files, error: listError } = await supabase.storage.from(MEDIA_BUCKET).list(folder, { limit: 100 })
  if (listError) {
    log.error('[storage] video list', listError.message)
    return { ok: false, error: 'errors.saveFailed' }
  }
  const file = files?.find((f) => f.name === name)
  const size = Number((file?.metadata as { size?: unknown } | null)?.size ?? 0)
  if (!file) return { ok: false, error: 'reelVideo.error.invalid' }
  if (!size || size > VIDEO_MAX_BYTES) {
    await removeFiles([input.path])
    return { ok: false, error: 'reelVideo.error.tooLarge' }
  }

  // Read the start of the file and check what it really is.
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(input.path, 60)
  let head: Uint8Array | null = null
  if (signed?.signedUrl) {
    const response = await fetch(signed.signedUrl, { headers: { Range: `bytes=0-${HEAD_BYTES - 1}` }, cache: 'no-store' }).catch(() => null)
    if (response?.ok) head = new Uint8Array(await response.arrayBuffer()).subarray(0, HEAD_BYTES)
  }
  if (!head) return { ok: false, error: 'errors.saveFailed' }
  const check = checkReelVideo(head)
  if (!check.ok) {
    log.info('[reel-video] refused', { reason: check.reason })
    await removeFiles([input.path])
    return { ok: false, error: check.reason === 'duration' ? 'reelVideo.error.duration' : 'reelVideo.error.invalid' }
  }

  const { data: row, error } = await supabase
    .from('media_assets')
    .insert({
      business_id: input.businessId,
      content_item_id: input.contentId,
      asset_type: 'VIDEO',
      source_type: 'TEMPLATE_RENDERED',
      status: 'READY',
      storage_path: input.path,
      mime_type: VIDEO_MIME_TYPE,
      width: check.info.width,
      height: check.info.height,
      file_size: size,
      metadata: {
        kind: REEL_VIDEO_KIND,
        duration: check.info.duration,
        video_codec: check.info.videoCodec,
        audio_codec: check.info.audioCodec,
      } as Json,
    })
    .select('id')
    .single()
  if (error || !row) {
    await removeFiles([input.path])
    return error ? dbError(error) : { ok: false, error: 'errors.saveFailed' }
  }

  // One current video per reel: older video rows and any leftover files (e.g. an upload never saved) go.
  const { data: old } = await supabase
    .from('media_assets')
    .delete()
    .eq('owner_id', user.id)
    .eq('content_item_id', input.contentId)
    .eq('asset_type', 'VIDEO')
    .eq('metadata->>kind', REEL_VIDEO_KIND)
    .neq('id', row.id)
    .select('storage_path')
  const keep = new Set([input.path])
  // Files only (the clips/ sub-folder holds the reel's AI clips and is kept).
  const leftovers = [...(old ?? []).map((o) => o.storage_path), ...(files ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`)].filter(
    (p): p is string => Boolean(p) && !keep.has(p!) && p!.startsWith(`${folder}/`),
  )
  await removeFiles([...new Set(leftovers)])
  return { ok: true, data: { id: row.id, info: check.info } }
}

/** Remove all videos of a reel (its reel videos and AI clips, rows and files), e.g. before the reel is deleted. */
export async function removeReelVideos(contentId: string): Promise<void> {
  const user = await requireUser()
  const supabase = await createClient()
  await supabase.from('media_assets').delete().eq('owner_id', user.id).eq('content_item_id', contentId).eq('asset_type', 'VIDEO')
  const folder = folderOf(user.id, contentId)
  for (const dir of [folder, `${folder}/${AI_CLIP_FOLDER}`]) {
    const { data: files } = await supabase.storage.from(MEDIA_BUCKET).list(dir, { limit: 100 })
    await removeFiles((files ?? []).filter((f) => f.id).map((f) => `${dir}/${f.name}`))
  }
}
