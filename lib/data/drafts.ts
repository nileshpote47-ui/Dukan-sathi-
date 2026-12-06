import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { isContentType, type ContentType } from '@/lib/config/content'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'
import type { AIContentResponse } from '@/services/ai/types'

/*
 * Create › "Your drafts" (dashboard redesign, owner's request 2026-12-06): the owner's newest drafts, read
 * from the database, so the same drafts show on every phone they sign in to. Autopilot posts are left out:
 * they are approved one by one on the Autopilot page.
 */

export interface DraftCardData {
  id: string
  title: string
  contentType: ContentType
  language: LanguageCode
  updatedAt: string
  /** The saved AI text, or null when the draft has none yet. */
  copy: AIContentResponse | null
  /** The owner's own words (shown while there is no AI text). */
  description: string | null
}

export const DRAFTS_ON_CREATE = 6

export async function listDrafts(limit = DRAFTS_ON_CREATE): Promise<DraftCardData[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_items')
    .select('id, title, content_type, language, updated_at, generated_copy, description')
    .eq('owner_id', user.id)
    .eq('status', 'DRAFT')
    .order('updated_at', { ascending: false })
    .limit(limit + 10)
  // A convenience list: on a read error Create still works (the composer and the full list stay available).
  if (error) {
    log.error('[drafts] list', error.code)
    return []
  }
  const rows = data ?? []
  const ids = rows.map((row) => row.id)
  const autopilot = ids.length ? await supabase.from('autopilot_posts').select('content_item_id').in('content_item_id', ids) : null
  if (autopilot?.error) log.error('[drafts] autopilot', autopilot.error.code)
  const skip = new Set((autopilot?.data ?? []).map((row) => row.content_item_id))

  return rows
    .filter((row) => !skip.has(row.id) && isContentType(row.content_type))
    .slice(0, limit)
    .map((row) => {
      const copy = generatedCopySchema.safeParse(row.generated_copy ?? undefined)
      return {
        id: row.id,
        title: row.title,
        contentType: row.content_type as ContentType,
        language: isLanguageCode(row.language) ? row.language : DEFAULT_LANGUAGE,
        updatedAt: row.updated_at,
        copy: copy.success && hasGeneratedCopy(copy.data) ? copy.data : null,
        description: row.description,
      }
    })
}
