import 'server-only'
import { AI_ERROR_MESSAGES } from '@/lib/ai/error-messages'
import { requireUser } from '@/lib/auth/dal'
import { commitUsage, releaseUsage, reserveUsage } from '@/lib/billing/usage'
import { AI_CLIP, AI_CLIP_FOLDER, AI_CLIP_KIND, AI_CLIP_SCOPE_REEL } from '@/lib/config/ai-video'
import { MEDIA_BUCKET, SIGNED_URL_TTL_SECONDS, VIDEO_MIME_TYPE } from '@/lib/config/media'
import type { MessageKey } from '@/lib/i18n'
import { checkClipVideo } from '@/lib/media/video-file'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'
import { AIError } from '@/services/ai/types'
import { getVideoClipProvider } from '@/services/video/provider'
import { buildReelClipPrompt, CLIP_NEGATIVE_PROMPT, type ClipPromptInput } from '@/services/video/prompts'
import { VIDEO_FOLDER } from './reel-video'

/*
 * Premium AI video (Google Veo): one 8-second clip for the whole reel, made from the saved storyboard's scenes; it
 * plays behind every scene without its own picture. A clip takes a minute or two, so it is made asynchronously:
 *   startAiClip: reserve one 'ai_video' credit → ask the provider → record a GENERATING VIDEO asset (kind ai_clip)
 *                with the operation name; any failure releases the credit.
 *   checkAiClip: called by the owner's page every few seconds → one provider check → when ready, the MP4 is checked
 *                by content, stored in the reel's clips folder, the asset becomes READY and the credit is committed;
 *                a failed, blocked or stale clip becomes FAILED and the credit is released.
 * Visuals only: the prompt forbids text/prices/logos; the reel maker adds the owner's text and voice.
 */

interface ClipMeta {
  kind: typeof AI_CLIP_KIND
  operation: string
  usage_id: string
  model: string
  /** 'reel' = made for the whole reel. Older clips were made for one scene (scene_id). */
  scope?: typeof AI_CLIP_SCOPE_REEL
  scene_id?: string
  duration?: number
}

export type ClipView = { id: string; status: 'GENERATING' | 'READY' | 'FAILED'; url: string | null; error?: MessageKey }

export async function startAiClip(input: {
  contentId: string
  businessId: string
  prompt: ClipPromptInput
}): Promise<{ ok: true; data: ClipView } | { ok: false; error: MessageKey }> {
  const user = await requireUser()

  // One clip at a time per reel: a second tap while one is being made shows that one (no second charge).
  const pending = await generatingClip(input.contentId, user.id)
  if (pending) return { ok: true, data: { id: pending, status: 'GENERATING', url: null } }

  const reservation = await reserveUsage('ai_video', { type: 'content_item', id: input.contentId })
  if (!reservation.ok) return reservation

  let started: { operation: string; model: string }
  try {
    started = await getVideoClipProvider().start({ prompt: buildReelClipPrompt(input.prompt), negativePrompt: CLIP_NEGATIVE_PROMPT })
  } catch (error) {
    await releaseUsage(reservation.id)
    const code = error instanceof AIError ? error.code : 'unknown'
    // Provider messages carry no key; they say why (e.g. the model needs a paid plan).
    const cause = error instanceof AIError && error.cause instanceof Error ? error.cause.message : ''
    log.error('[ai-video] start failed', { code, message: error instanceof Error ? error.message.slice(0, 200) : '', cause: cause.slice(0, 300) })
    return { ok: false, error: AI_ERROR_MESSAGES[code] }
  }

  const supabase = await createClient()
  const meta: ClipMeta = { kind: AI_CLIP_KIND, operation: started.operation, usage_id: reservation.id, model: started.model, scope: AI_CLIP_SCOPE_REEL }
  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      business_id: input.businessId,
      owner_id: user.id,
      content_item_id: input.contentId,
      asset_type: 'VIDEO',
      source_type: 'AI_GENERATED',
      status: 'GENERATING',
      provider: 'veo',
      model: started.model.slice(0, 100),
      metadata: meta as unknown as Json,
    })
    .select('id')
    .single()
  if (error || !data) {
    // The clip may still be made at the provider, but nobody can claim it: the owner is not charged.
    await releaseUsage(reservation.id)
    log.error('[ai-video] record failed', { code: error?.code })
    return { ok: false, error: 'errors.saveFailed' }
  }
  log.info('[ai-video] started', { model: started.model })
  return { ok: true, data: { id: data.id, status: 'GENERATING', url: null } }
}

/** A clip of this reel still being made (not yet stale), if any. */
async function generatingClip(contentId: string, ownerId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('media_assets')
    .select('id, created_at')
    .eq('owner_id', ownerId)
    .eq('content_item_id', contentId)
    .eq('asset_type', 'VIDEO')
    .eq('status', 'GENERATING')
    .eq('metadata->>kind', AI_CLIP_KIND)
    .order('created_at', { ascending: false })
    .limit(1)
  const row = data?.[0]
  return row && Date.now() - Date.parse(row.created_at) < AI_CLIP.staleMs ? row.id : null
}

async function fail(id: string, ownerId: string, usageId: string, reason: string, error: MessageKey): Promise<ClipView> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('media_assets')
    .update({ status: 'FAILED' })
    .eq('id', id)
    .eq('owner_id', ownerId)
    .eq('status', 'GENERATING')
    .select('id')
  // Only the call that moved it to FAILED releases the credit (two pages polling never release twice).
  if (data?.length) await releaseUsage(usageId)
  log.info('[ai-video] failed', { reason })
  return { id, status: 'FAILED', url: null, error }
}

export async function checkAiClip(id: string): Promise<ClipView | null> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data: asset } = await supabase
    .from('media_assets')
    .select('id, status, storage_path, metadata, created_at, content_item_id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .eq('asset_type', 'VIDEO')
    .maybeSingle()
  const meta = (asset?.metadata ?? {}) as Partial<ClipMeta>
  if (!asset || meta.kind !== AI_CLIP_KIND || !meta.operation || !meta.usage_id) return null

  if (asset.status === 'READY' && asset.storage_path) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(asset.storage_path, SIGNED_URL_TTL_SECONDS)
    return { id, status: 'READY', url: signed?.signedUrl ?? null }
  }
  if (asset.status !== 'GENERATING') return { id, status: 'FAILED', url: null, error: 'aiVideo.error.failed' }
  if (Date.now() - Date.parse(asset.created_at) > AI_CLIP.staleMs) return fail(id, user.id, meta.usage_id, 'stale', 'aiVideo.error.failed')

  let status
  try {
    status = await getVideoClipProvider().check(meta.operation)
  } catch (error) {
    const code = error instanceof AIError ? error.code : 'unknown'
    // A temporary problem reaching the provider: try again on the next check (the stale limit still applies).
    if (code === 'timeout' || code === 'rate_limited') return { id, status: 'GENERATING', url: null }
    return fail(id, user.id, meta.usage_id, code, code === 'blocked' ? 'aiVideo.error.blocked' : 'aiVideo.error.failed')
  }
  if (!status.done) return { id, status: 'GENERATING', url: null }

  const checked = checkClipVideo(status.bytes)
  if (!checked.ok) return fail(id, user.id, meta.usage_id, `file:${checked.reason}`, 'aiVideo.error.failed')

  const path = `${user.id}/${VIDEO_FOLDER}/${asset.content_item_id}/${AI_CLIP_FOLDER}/${globalThis.crypto.randomUUID()}.mp4`
  const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, status.bytes, { contentType: VIDEO_MIME_TYPE, upsert: false })
  if (uploadError) {
    log.error('[ai-video] upload', uploadError.message)
    return { id, status: 'GENERATING', url: null }
  }
  const { data: updated } = await supabase
    .from('media_assets')
    .update({
      status: 'READY',
      storage_path: path,
      mime_type: VIDEO_MIME_TYPE,
      width: checked.info.width,
      height: checked.info.height,
      file_size: status.bytes.length,
      metadata: { ...meta, duration: checked.info.duration } as unknown as Json,
    })
    .eq('id', id)
    .eq('owner_id', user.id)
    .eq('status', 'GENERATING')
    .select('id')
  if (!updated?.length) {
    // Another check finished first: keep its file, drop this copy.
    await supabase.storage.from(MEDIA_BUCKET).remove([path])
    return checkAiClip(id)
  }
  await commitUsage(meta.usage_id)
  log.info('[ai-video] ready', { seconds: checked.info.duration })
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS)
  return { id, status: 'READY', url: signed?.signedUrl ?? null }
}
