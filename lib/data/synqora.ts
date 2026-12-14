import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { StudyRow, StudyStatus } from '@/lib/synqora/month'
import { parseStoredStudy, type MarketStudy } from '@/lib/validation/synqora'

export interface ReadyStudy {
  id: string
  requestedAt: string
  finishedAt: string | null
  study: MarketStudy | null
}

export interface StudyPageData {
  /** The owner's latest request (any status), for this month's state. */
  latest: StudyRow | null
  /** The owner's latest study that came back (it may be from an earlier month). */
  ready: ReadyStudy | null
}

/** The signed-in owner's study rows for the study page. Only the owner's own rows are visible (RLS). */
export async function getStudyPage(): Promise<StudyPageData> {
  const user = await requireUser()
  const supabase = await createClient()
  const [latest, ready] = await Promise.all([
    supabase
      .from('synqora_studies')
      .select('id, status, requested_at')
      .eq('owner_id', user.id)
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('synqora_studies')
      .select('id, requested_at, finished_at, study')
      .eq('owner_id', user.id)
      .eq('status', 'READY')
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])
  if (latest.error || ready.error) {
    log.error('[study] load failed', latest.error?.code ?? ready.error?.code)
    throw new Error('Could not load the study')
  }
  return {
    latest: latest.data ? { id: latest.data.id, status: latest.data.status as StudyStatus, requestedAt: latest.data.requested_at } : null,
    ready: ready.data
      ? { id: ready.data.id, requestedAt: ready.data.requested_at, finishedAt: ready.data.finished_at, study: parseStoredStudy(ready.data.study) }
      : null,
  }
}
