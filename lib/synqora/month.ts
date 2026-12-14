import { SYNQORA_STUDY_LIMITS } from '@/lib/config/synqora'

/*
 * Where the owner stands this month with the study (competitor features stage 19), from their latest study row. The
 * same rules as synqora_study_begin(), which decides for real: one study per India-time calendar month; a failed or
 * lost request is not counted; a removed study is.
 */

export type StudyStatus = 'PENDING' | 'READY' | 'FAILED' | 'DELETED'

export interface StudyRow {
  id: string
  status: StudyStatus
  requestedAt: string
}

export type StudyState =
  | { kind: 'none' }
  | { kind: 'pending'; id: string }
  | { kind: 'ready'; id: string }
  | { kind: 'failed'; id: string }
  | { kind: 'used'; nextAt: string }

const IST_OFFSET_MS = 330 * 60 * 1000

/** The first moment of this India-time month and of the next one (as UTC instants). */
export function istMonthBounds(now: Date): { start: Date; next: Date } {
  const local = new Date(now.getTime() + IST_OFFSET_MS)
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - IST_OFFSET_MS
  const next = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1) - IST_OFFSET_MS
  return { start: new Date(start), next: new Date(next) }
}

export function studyState(latest: StudyRow | null, now: Date = new Date()): StudyState {
  if (!latest) return { kind: 'none' }
  const requested = new Date(latest.requestedAt)
  const { start, next } = istMonthBounds(now)
  if (latest.status === 'PENDING') {
    // Given up after 2 hours (the next ask marks it failed); the owner may ask again.
    const stale = now.getTime() - requested.getTime() > SYNQORA_STUDY_LIMITS.pendingHours * 3600 * 1000
    return stale ? { kind: 'failed', id: latest.id } : { kind: 'pending', id: latest.id }
  }
  if (latest.status === 'READY') return { kind: 'ready', id: latest.id }
  if (latest.status === 'FAILED') return { kind: 'failed', id: latest.id }
  return requested >= start ? { kind: 'used', nextAt: next.toISOString() } : { kind: 'none' }
}

/** Whether the owner may ask for a study now (a ready study from an earlier month may be replaced by a new one). */
export function canAskAgain(latest: StudyRow | null, now: Date = new Date()): boolean {
  const state = studyState(latest, now)
  if (state.kind === 'pending' || state.kind === 'used') return false
  if (state.kind === 'ready' && latest) return new Date(latest.requestedAt) < istMonthBounds(now).start
  return true
}
