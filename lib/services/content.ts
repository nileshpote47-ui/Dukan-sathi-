import 'server-only'
import { MEDIA_BUCKET } from '@/lib/config/media'
import { VOICEOVER_FOLDER } from '@/lib/config/voiceover'
import { removeReelVideos } from './reel-video'
import { log } from '@/lib/observability/log'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import type { ContentStatus } from '@/lib/config/content'
import { statusChangeProblem } from '@/lib/content/status'
import { getContentItem } from '@/lib/data/content'
import { createClient } from '@/lib/supabase/server'
import type { ContentFormOutput } from '@/lib/validation/content'
import { hasGeneratedCopy } from '@/services/ai/output'
import { getAIConfig } from '@/services/ai/provider'
import type { AIContentResponse } from '@/services/ai/types'
import type { Json } from '@/types/database'
import { dbError, type ServiceResult } from './errors'

/** AI metadata is always set by the server from its own configuration, never taken from input. */
function aiMetadata(copy: AIContentResponse | null | undefined) {
  const config = getAIConfig()
  if (!hasGeneratedCopy(copy) || !config) return {}
  return { ai_provider: config.provider, ai_model: config.model, ai_generated_at: new Date().toISOString() }
}

/** generated_copy column value: undefined = leave unchanged, null = clear. */
const copyColumn = (copy: AIContentResponse | null | undefined) =>
  copy === undefined ? undefined : hasGeneratedCopy(copy) ? (copy as Json) : null

/*
 * Content writes. Callers validate input with lib/validation/content.ts first.
 * Ownership always comes from the verified session (never from input), every query
 * also filters by owner_id, and the database enforces RLS and the status lifecycle.
 */

export async function createContentItem(values: ContentFormOutput): Promise<ServiceResult<{ id: string }>> {
  const user = await requireUser()
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_items')
    .insert({
      ...values,
      generated_copy: copyColumn(values.generated_copy),
      ...aiMetadata(values.generated_copy),
      owner_id: user.id,
      business_id: business.id,
      status: 'DRAFT',
    })
    .select('id')
    .single()
  if (error) return dbError(error)
  return { ok: true, data: { id: data.id } }
}

export async function updateContentItem(id: string, values: ContentFormOutput): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_items')
    .update({ ...values, generated_copy: copyColumn(values.generated_copy) })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id')
  if (error) return dbError(error)
  if (!data?.length) return { ok: false, error: 'errors.contentNotFound' }
  return { ok: true }
}

/**
 * Save AI copy on an existing item (edit page). Metadata is refreshed only when the copy
 * was (re)generated, not when the owner only edited the text.
 */
export async function saveGeneratedCopy(id: string, copy: AIContentResponse | null, regenerated: boolean): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const meta = regenerated ? aiMetadata(copy) : {}
  const { data, error } = await supabase
    .from('content_items')
    .update({ generated_copy: copyColumn(copy), ...meta })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id')
  if (error) return dbError(error)
  if (!data?.length) return { ok: false, error: 'errors.contentNotFound' }
  return { ok: true }
}

export async function changeContentStatus(
  id: string,
  to: ContentStatus,
  scheduledForIso: string | null,
): Promise<ServiceResult> {
  const item = await getContentItem(id)
  if (!item) return { ok: false, error: 'errors.contentNotFound' }

  const problem = statusChangeProblem({ ...item, status: item.status as ContentStatus }, to, scheduledForIso)
  if (problem) return { ok: false, error: problem }

  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_items')
    .update({ status: to, ...(to === 'SCHEDULED' ? { scheduled_for: scheduledForIso } : {}) })
    .eq('id', id)
    .eq('owner_id', user.id)
    .eq('status', item.status) // fails safely if someone changed it meanwhile
    .select('id')
  if (error) return dbError(error)
  if (!data?.length) return { ok: false, error: 'errors.invalidTransition' }
  return { ok: true }
}

export async function deleteContentItem(id: string): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  // A reel's rendered videos belong only to that reel (rows and files go first; pictures and posters are kept).
  await removeReelVideos(id)
  const { data, error } = await supabase.from('content_items').delete().eq('id', id).eq('owner_id', user.id).select('id, voiceover')
  if (error) return dbError(error)
  if (!data?.length) return { ok: false, error: 'errors.contentNotFound' }
  // A reel's voiceover file belongs only to that reel: remove it too (pictures and posters are kept).
  const path = (data[0].voiceover as { path?: unknown } | null)?.path
  if (typeof path === 'string' && path.startsWith(`${user.id}/${VOICEOVER_FOLDER}/${id}/`)) {
    const { error: removeError } = await supabase.storage.from(MEDIA_BUCKET).remove([path])
    if (removeError) log.error('[storage] voiceover remove on delete', removeError.message)
  }
  return { ok: true }
}
