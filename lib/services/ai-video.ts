import 'server-only'
import { AI_ERROR_MESSAGES, aiVideoErrorMessage } from '@/lib/ai/error-messages'
import { requireUser } from '@/lib/auth/dal'
import { commitUsage, releaseUsage, reserveUsage, withUsage } from '@/lib/billing/usage'
import { AI_CLIP, AI_CLIP_FOLDER, AI_CLIP_KIND, AI_CLIP_SCOPE_PART } from '@/lib/config/ai-video'
import { isLanguageCode } from '@/lib/config/languages'
import { MEDIA_BUCKET, SIGNED_URL_TTL_SECONDS, VIDEO_MIME_TYPE } from '@/lib/config/media'
import type { MessageKey } from '@/lib/i18n'
import { buildMarketingContext } from '@/lib/marketing/context'
import { splitIntoParts, storyboardKey } from '@/lib/media/ai-video-parts'
import type { Storyboard } from '@/lib/media/storyboard'
import { checkClipVideo } from '@/lib/media/video-file'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { aiVideoPlanSchema, type AiVideoPlan } from '@/lib/validation/ai-video'
import type { ActionResult } from '@/lib/validation/result'
import type { Json, Tables } from '@/types/database'
import { writeVideoParts } from '@/services/ai/service'
import { AIError, type VideoPartsRequest } from '@/services/ai/types'
import { getVideoClipConfig, getVideoClipProvider } from '@/services/video/provider'
import { buildPartClipPrompt, type ClipPromptInput } from '@/services/video/prompts'
import { deleteMediaAsset } from './media'
import { VIDEO_FOLDER } from './reel-video'

/*
 * Premium AI video (Google Gemini Omni Flash), in PARTS since the owner's request of 2026-12-05: one short video made
 * from the whole storyboard came out rushed, so the reel is split into parts of about 8-10 seconds.
 *   writeAiVideoPlan: one AI writing credit → the SAVED storyboard split into parts (splitIntoParts) → AI rewrites
 *                     each part's scenes into its own visual direction plus a short note for the owner → saved on
 *                     content_items.ai_video_plan; the old parts' videos are removed.
 *   startAiClip:      one part (explicit tap): reserve one 'ai_video' credit → ask the provider → record a GENERATING
 *                     VIDEO asset (kind ai_clip, scope part, part_id); any failure releases the credit. One video
 *                     being made at a time per reel.
 *   checkAiClip:      called by the owner's page every few seconds → one provider check → when ready, the MP4 is
 *                     checked by content and stored, the asset becomes READY, the credit is committed and the part's
 *                     older video is removed; a failed, blocked or stale video becomes FAILED and the credit is released.
 * Visuals only: the prompts forbid text/prices/logos; the reel maker adds the owner's text and voice.
 */

interface ClipMeta {
  kind: typeof AI_CLIP_KIND
  operation: string
  usage_id: string
  model: string
  /** 'part' = made for one AI video part (part_id). Older clips were made for the whole reel or for one scene. */
  scope?: string
  part_id?: string
  scene_id?: string
  duration?: number
}

/** The reel's saved AI video parts, or null. */
export function readAiVideoPlan(raw: unknown): AiVideoPlan | null {
  const parsed = raw ? aiVideoPlanSchema.safeParse(raw) : null
  return parsed?.success ? parsed.data : null
}

/**
 * Write the reel's AI video parts from its SAVED storyboard (explicit tap; one 'ai_text_generation' credit, released
 * if the AI fails). The parts replace any earlier ones, and the earlier parts' videos are removed (they were made
 * for directions that no longer exist). Refused while a part video is being made.
 */
export async function writeAiVideoPlan(input: {
  item: Pick<Tables<'content_items'>, 'id' | 'title' | 'product_name' | 'language'>
  storyboard: Storyboard
  business: Tables<'businesses'>
  profile: Pick<Tables<'profiles'>, 'preferred_language'> | null
}): Promise<ActionResult<AiVideoPlan>> {
  const user = await requireUser()
  const { item, storyboard } = input
  if (await generatingClip(item.id, user.id)) return { ok: false, error: 'aiVideo.error.busy' }

  const planned = splitIntoParts(storyboard.scenes)
  const scenes = new Map(storyboard.scenes.map((s) => [s.id, s]))
  const context = buildMarketingContext(input.business, input.profile)
  const request: VideoPartsRequest = {
    context,
    reel: { title: item.title, product: item.product_name ?? undefined, language: isLanguageCode(item.language) ? item.language : context.preferences.language },
    parts: planned.map((part) => ({
      seconds: part.end - part.start,
      scenes: part.sceneIds.map((id) => scenes.get(id)!).map((s) => ({ onScreenText: s.on_screen_text, voiceover: s.voiceover_text, visual: s.visual_prompt })),
    })),
  }

  const written = await withUsage('ai_text_generation', { type: 'content_item', id: item.id }, async () => {
    try {
      const result = await writeVideoParts(request)
      return { ok: true, data: result }
    } catch (error) {
      return { ok: false, error: AI_ERROR_MESSAGES[error instanceof AIError ? error.code : 'unknown'] }
    }
  })
  if (!written.ok || !written.data) return { ok: false, error: written.ok ? 'ai.error.failed' : written.error }

  const plan = aiVideoPlanSchema.safeParse({
    version: 1,
    key: storyboardKey(storyboard.scenes),
    written_at: new Date().toISOString(),
    look: written.data.look,
    parts: planned.map((part, i) => ({
      id: globalThis.crypto.randomUUID(),
      scene_ids: part.sceneIds,
      start: part.start,
      end: part.end,
      summary: written.data!.parts[i].summary,
      prompt: written.data!.parts[i].prompt,
    })),
  })
  if (!plan.success) {
    log.error('[ai-video] parts invalid', { issues: plan.error.issues.length })
    return { ok: false, error: 'ai.error.invalid' }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_items')
    .update({ ai_video_plan: plan.data as unknown as Json })
    .eq('id', item.id)
    .eq('owner_id', user.id)
    .eq('content_type', 'REEL')
    .select('id')
  if (error || !data?.length) {
    log.error('[ai-video] save parts', { code: error?.code })
    return { ok: false, error: 'errors.saveFailed' }
  }
  await removeClips(item.id, user.id, (meta) => meta.scope === AI_CLIP_SCOPE_PART)
  log.info('[ai-video] parts written', { parts: plan.data.parts.length })
  return { ok: true, data: plan.data }
}

/** Remove this reel's finished (not GENERATING) AI clips that match. */
async function removeClips(contentId: string, ownerId: string, match: (meta: Partial<ClipMeta>, id: string) => boolean) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('media_assets')
    .select('id, metadata')
    .eq('owner_id', ownerId)
    .eq('content_item_id', contentId)
    .eq('asset_type', 'VIDEO')
    .eq('metadata->>kind', AI_CLIP_KIND)
    .neq('status', 'GENERATING')
  for (const row of data ?? []) {
    if (match((row.metadata ?? {}) as Partial<ClipMeta>, row.id)) await deleteMediaAsset(row.id)
  }
}

export type ClipView = { id: string; status: 'GENERATING' | 'READY' | 'FAILED'; url: string | null; error?: MessageKey }

export async function startAiClip(input: {
  contentId: string
  businessId: string
  partId: string
  prompt: ClipPromptInput
}): Promise<{ ok: true; data: ClipView } | { ok: false; error: MessageKey }> {
  const user = await requireUser()

  // One video at a time per reel: a second tap while one is being made shows that one (no second charge).
  const pending = await generatingClip(input.contentId, user.id)
  if (pending) return { ok: true, data: { id: pending, status: 'GENERATING', url: null } }

  const reservation = await reserveUsage('ai_video', { type: 'content_item', id: input.contentId })
  if (!reservation.ok) return reservation

  let started: { operation: string; model: string }
  try {
    started = await getVideoClipProvider().start({ prompt: buildPartClipPrompt(input.prompt), seconds: input.prompt.seconds })
  } catch (error) {
    await releaseUsage(reservation.id)
    const code = error instanceof AIError ? error.code : 'unknown'
    // Provider messages carry no key; they say why (e.g. the model needs a paid plan).
    const cause = error instanceof AIError && error.cause instanceof Error ? error.cause.message : ''
    log.error('[ai-video] start failed', { code, message: error instanceof Error ? error.message.slice(0, 200) : '', cause: cause.slice(0, 300) })
    return { ok: false, error: aiVideoErrorMessage(code, AI_ERROR_MESSAGES[code]) }
  }

  const supabase = await createClient()
  const meta: ClipMeta = { kind: AI_CLIP_KIND, operation: started.operation, usage_id: reservation.id, model: started.model, scope: AI_CLIP_SCOPE_PART, part_id: input.partId }
  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      business_id: input.businessId,
      owner_id: user.id,
      content_item_id: input.contentId,
      asset_type: 'VIDEO',
      source_type: 'AI_GENERATED',
      status: 'GENERATING',
      provider: getVideoClipConfig()?.provider ?? 'omni',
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
  log.info('[ai-video] started', { model: started.model, part: input.prompt.part })
  return { ok: true, data: { id: data.id, status: 'GENERATING', url: null } }
}

/** A video of this reel still being made (not yet stale), if any. */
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
    return fail(id, user.id, meta.usage_id, code, code === 'blocked' ? 'aiVideo.error.blocked' : aiVideoErrorMessage(code, 'aiVideo.error.failed'))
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
  // One video per part: the part's older video (if any) is removed.
  if (meta.part_id && asset.content_item_id) await removeClips(asset.content_item_id, user.id, (m, other) => other !== id && m.part_id === meta.part_id)
  log.info('[ai-video] ready', { seconds: checked.info.duration })
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS)
  return { id, status: 'READY', url: signed?.signedUrl ?? null }
}
