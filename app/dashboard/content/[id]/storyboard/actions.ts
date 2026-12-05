'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { withUsage } from '@/lib/billing/usage'
import { getContentItem } from '@/lib/data/content'
import { buildStoryboard, hasReelCopy, type Storyboard } from '@/lib/media/storyboard'
import { partClipSeconds, storyboardKey } from '@/lib/media/ai-video-parts'
import { getBillingOverview } from '@/lib/data/billing'
import { deleteMediaAsset, ownedSceneAssetIds, saveStoryboard as saveStoryboardService } from '@/lib/services/media'
import { getAiClip } from '@/lib/data/media'
import { contentIdSchema } from '@/lib/validation/content'
import { saveStoryboardSchema, storyboardSchema } from '@/lib/validation/media'
import { voiceoverRecordSchema, voiceoverRequestSchema } from '@/lib/validation/voiceover'
import { AI_ERROR_MESSAGES } from '@/lib/ai/error-messages'
import { DEFAULT_LANGUAGE, isLanguageCode } from '@/lib/config/languages'
import { getVoice, voiceFitsLanguage, VOICEOVER_MAX_CHARS, VOICEOVER_MIN_CHARS } from '@/lib/config/voiceover'
import { voiceoverLanguage, voiceoverText } from '@/lib/media/voiceover-text'
import { saveVoiceover } from '@/lib/services/voiceover'
import { AIError } from '@/services/ai/types'
import { isVoiceConfigured } from '@/services/voice/provider'
import { generateVoiceover } from '@/services/voice/service'
import type { ActionResult } from '@/lib/validation/result'
import type { MessageKey } from '@/lib/i18n'
import { generatedCopySchema } from '@/services/ai/output'
import { allowRequest } from '@/lib/security/rate-limit'
import { saveReelVideo, startReelVideoUpload } from '@/lib/services/reel-video'
import { saveReelVideoSchema } from '@/lib/validation/reel-video'
import { checkAiClip, readAiVideoPlan, startAiClip, writeAiVideoPlan, type ClipView } from '@/lib/services/ai-video'
import { aiClipIdSchema, startAiClipSchema, writeAiVideoPartsSchema, type AiVideoPlan } from '@/lib/validation/ai-video'
import { isVideoClipConfigured } from '@/services/video/provider'

/*
 * Reel storyboard actions. The structure is built on the server from the item's SAVED
 * Phase 3 reel copy (never from text sent by the browser). Nothing is saved until the
 * owner reviews and presses Save.
 */

export async function generateStoryboard(contentId: unknown): Promise<ActionResult<{ storyboard: Storyboard }>> {
  const { business } = await requireOnboardedBusiness()
  const id = contentIdSchema.safeParse(contentId)
  if (!id.success) return { ok: false, error: 'errors.contentNotFound' }
  const item = await getContentItem(id.data)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  const copy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  if (!copy.success || !hasReelCopy(copy.data)) return { ok: false, error: 'reel.error.noCopy' }

  // Plan limit (Phase 5): each generated storyboard counts as one reel generation.
  return withUsage('reel_generation', { type: 'content_item', id: item.id }, async () => {
    const storyboard = buildStoryboard({
      title: item.title,
      language: item.language,
      productName: item.product_name,
      businessName: business.business_name,
      copy: copy.data,
    })
    return { ok: true, data: { storyboard } }
  })
}

export async function saveStoryboard(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = saveStoryboardSchema.safeParse(input)
  if (!parsed.success) {
    const durationProblem = parsed.error.issues.some((i) => i.path.includes('total_duration') || i.path.includes('scenes'))
    return { ok: false, error: durationProblem ? 'reel.error.limits' : 'errors.validation' }
  }
  const { content_id, storyboard } = parsed.data
  const item = await getContentItem(content_id)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }

  // Every assigned picture must be one of the owner's own ready pictures.
  const assigned = storyboard.scenes.map((s) => s.asset_id).filter((v): v is string => Boolean(v))
  const owned = await ownedSceneAssetIds(assigned)
  if (assigned.some((assetId) => !owned.has(assetId))) return { ok: false, error: 'media.error.notFound' }

  const result = await saveStoryboardService(content_id, storyboard)
  if (!result.ok) return result
  revalidatePath(`/dashboard/content/${content_id}`)
  return { ok: true, message: 'reel.saved' }
}

/**
 * Read the SAVED storyboard's voiceover lines aloud (owner's own words, word for word) in the language
 * they are written in, with the chosen voice. One explicit tap = one metered voiceover; any failure releases it.
 */
export async function generateVoiceoverAction(input: unknown): Promise<ActionResult<{ createdAt: string }>> {
  await requireOnboardedBusiness()
  const parsed = voiceoverRequestSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const { content_id, voice } = parsed.data
  if (!isVoiceConfigured()) return { ok: false, error: 'voiceover.error.notConfigured' }

  const item = await getContentItem(content_id)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }
  const saved = item.storyboard ? storyboardSchema.safeParse(item.storyboard) : null
  if (!saved?.success) return { ok: false, error: 'voiceover.error.noLines' }
  const text = voiceoverText(saved.data)
  if (text.length < VOICEOVER_MIN_CHARS) return { ok: false, error: 'voiceover.error.noLines' }
  if (text.length > VOICEOVER_MAX_CHARS) return { ok: false, error: 'voiceover.error.tooLong' }
  // The voice speaks the language the lines are written in (falls back to the reel's language).
  const { language } = voiceoverLanguage(text, isLanguageCode(item.language) ? item.language : DEFAULT_LANGUAGE)
  const chosen = getVoice(voice)
  if (!chosen || !voiceFitsLanguage(chosen, language)) return { ok: false, error: 'voiceover.error.voiceLanguage' }
  const previous = voiceoverRecordSchema.safeParse(item.voiceover ?? undefined)

  const result = await withUsage('voiceover', { type: 'content_item', id: item.id }, async (): Promise<ActionResult<{ createdAt: string }>> => {
    let audio: Awaited<ReturnType<typeof generateVoiceover>>
    try {
      audio = await generateVoiceover({ text, language, voice })
    } catch (error) {
      return { ok: false, error: AI_ERROR_MESSAGES[error instanceof AIError ? error.code : 'unknown'] }
    }
    const stored = await saveVoiceover(item.id, audio.bytes, { voice, language, chars: text.length }, previous.success ? previous.data.path : null)
    if (!stored.ok) return stored
    return { ok: true, data: { createdAt: stored.data!.created_at }, message: 'voiceover.ready' }
  })
  if (result.ok) revalidatePath(`/dashboard/content/${item.id}/storyboard`)
  return result
}

/** Step 1 of saving a reel video: a one-time upload link for a new file in the owner's videos folder. */
export async function startReelVideoUploadAction(contentId: unknown): Promise<ActionResult<{ path: string; uploadUrl: string }>> {
  await requireOnboardedBusiness()
  const id = contentIdSchema.safeParse(contentId)
  if (!id.success) return { ok: false, error: 'errors.contentNotFound' }
  const item = await getContentItem(id.data)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }
  if (!(item.storyboard && storyboardSchema.safeParse(item.storyboard).success)) return { ok: false, error: 'reelVideo.error.noStoryboard' }
  if (!(await allowRequest('media_export'))) return { ok: false, error: 'errors.rateLimited' }
  return startReelVideoUpload(item.id)
}

/** Step 2: the server checks the uploaded file by its content and makes it the reel's current video. */
export async function saveReelVideoAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { business } = await requireOnboardedBusiness()
  const parsed = saveReelVideoSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const item = await getContentItem(parsed.data.content_id)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }
  const result = await saveReelVideo({ contentId: item.id, businessId: business.id, path: parsed.data.path })
  if (!result.ok) return result
  revalidatePath(`/dashboard/content/${item.id}/storyboard`)
  revalidatePath(`/dashboard/content/${item.id}`)
  return { ok: true, data: { id: result.data!.id }, message: 'reelVideo.saved' }
}

/** Premium AI video needs the plan's AI videos (Premium) and the video maker set up on the server. */
async function aiVideoAllowed(): Promise<MessageKey | null> {
  if (!isVideoClipConfigured()) return 'aiVideo.error.notConfigured'
  const usage = (await getBillingOverview()).usage.find((row) => row.feature_key === 'ai_video')
  return usage && usage.monthly_limit > 0 ? null : 'aiVideo.premiumOnly'
}

/**
 * Premium AI video, step 1 (owner's request, 2026-12-05): AI rewrites the SAVED storyboard into parts of about 8-10
 * seconds, each with its own visual direction (explicit tap; one AI writing credit, released if it fails). Writing
 * them again replaces the parts and removes their videos.
 */
export async function writeAiVideoPartsAction(input: unknown): Promise<ActionResult<AiVideoPlan>> {
  const { business, profile } = await requireOnboardedBusiness()
  const parsed = writeAiVideoPartsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const refused = await aiVideoAllowed()
  if (refused) return { ok: false, error: refused }
  const item = await getContentItem(parsed.data.content_id)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }
  const saved = item.storyboard ? storyboardSchema.safeParse(item.storyboard) : null
  if (!saved?.success) return { ok: false, error: 'aiVideo.error.saveFirst' }
  const result = await writeAiVideoPlan({ item, storyboard: saved.data, business, profile })
  if (!result.ok) return result
  revalidatePath(`/dashboard/content/${item.id}/storyboard`)
  revalidatePath('/dashboard/media')
  return { ok: true, data: result.data, message: 'aiVideo.parts.written' }
}

/**
 * Premium AI video, step 2: one part's video, as long as the part (explicit tap; one 'ai_video' credit, released if it
 * fails).
 * The prompt is built on the server from the saved parts, which must still match the saved storyboard.
 */
export async function startAiClipAction(input: unknown): Promise<ActionResult<ClipView>> {
  const { business } = await requireOnboardedBusiness()
  const parsed = startAiClipSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!isVideoClipConfigured()) return { ok: false, error: 'aiVideo.error.notConfigured' }
  const item = await getContentItem(parsed.data.content_id)
  if (!item || item.content_type !== 'REEL') return { ok: false, error: 'errors.contentNotFound' }
  if (item.status === 'ARCHIVED') return { ok: false, error: 'errors.archivedReadOnly' }
  const saved = item.storyboard ? storyboardSchema.safeParse(item.storyboard) : null
  if (!saved?.success) return { ok: false, error: 'aiVideo.error.saveFirst' }
  const plan = readAiVideoPlan(item.ai_video_plan)
  if (!plan) return { ok: false, error: 'aiVideo.error.writeFirst' }
  if (plan.key !== storyboardKey(saved.data.scenes)) return { ok: false, error: 'aiVideo.error.partsOld' }
  const index = plan.parts.findIndex((p) => p.id === parsed.data.part_id)
  if (index < 0) return { ok: false, error: 'aiVideo.error.partsOld' }
  const result = await startAiClip({
    contentId: item.id,
    businessId: business.id,
    partId: plan.parts[index].id,
    prompt: {
      subject: item.product_name || item.title,
      look: plan.look,
      direction: plan.parts[index].prompt,
      part: index + 1,
      parts: plan.parts.length,
      seconds: partClipSeconds(plan.parts[index]),
      businessCategory: business.business_category,
      location: business.village || business.district || null,
    },
  })
  if (!result.ok) return result
  return { ok: true, data: result.data }
}

/** Remove one part's AI video (its scenes go back to the shop's photos). */
export async function removeAiClipAction(id: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = aiClipIdSchema.safeParse(id)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const clip = await getAiClip(parsed.data)
  if (!clip || clip.status === 'GENERATING') return { ok: false, error: 'media.error.notFound' }
  const result = await deleteMediaAsset(clip.id)
  if (!result.ok) return result
  revalidatePath(`/dashboard/content/${clip.contentId}/storyboard`)
  revalidatePath('/dashboard/media')
  return { ok: true, message: 'aiVideo.removed' }
}

/** One status check of an AI clip (stores it and charges the credit when ready; releases it if it failed). */
export async function checkAiClipAction(id: unknown): Promise<ActionResult<ClipView>> {
  await requireOnboardedBusiness()
  const parsed = aiClipIdSchema.safeParse(id)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const view = await checkAiClip(parsed.data)
  if (!view) return { ok: false, error: 'media.error.notFound' }
  if (view.status === 'READY') revalidatePath('/dashboard/media')
  return { ok: true, data: view }
}
