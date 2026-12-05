import type { MessageKey } from '@/lib/i18n'
import type { AIErrorCode } from '@/services/ai/types'

/** Friendly message for each AI error code (text and pictures share them). */
export const AI_ERROR_MESSAGES: Record<AIErrorCode, MessageKey> = {
  not_configured: 'ai.error.notConfigured',
  invalid_request: 'ai.error.invalid',
  rate_limited: 'ai.error.rateLimited',
  quota_exceeded: 'ai.error.quota',
  blocked: 'ai.error.blocked',
  timeout: 'ai.error.failed',
  unavailable: 'ai.error.failed',
  invalid_response: 'ai.error.failed',
  empty_response: 'ai.error.failed',
  unknown: 'ai.error.failed',
}

/**
 * AI video: when the video AI is not open for the app's key (it needs Google's paid plan) or the app's limit is used up,
 * the owner did nothing wrong and is not charged, so the video is shown as paused (owner's request, 2026-12-05).
 */
export function aiVideoErrorMessage(code: AIErrorCode, otherwise: MessageKey): MessageKey {
  return code === 'not_configured' || code === 'quota_exceeded' ? 'aiVideo.error.paused' : otherwise
}
