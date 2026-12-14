import 'server-only'
import { getAIProvider } from './provider'
import {
  AIError,
  type AIContentRequest,
  type AIGenerationResult,
  type DescriptionRequest,
  type DescriptionResponse,
  type ReviewReplyRequest,
  type ReviewReplyResponse,
  type SetupQuestionRequest,
  type SetupQuestionResponse,
  type VideoPartsRequest,
  type VideoPartsResponse,
} from './types'
import { log } from '@/lib/observability/log'

/** Rough upper bound for the prompt (input fields are already length-limited by validation). */
const MAX_REQUEST_CHARS = 8_000

/**
 * The one entry point for AI generation. Picks the configured provider, enforces a
 * size limit, makes exactly one call (no automatic retries) and logs only metadata —
 * never prompts, outputs or keys.
 */
export async function generateMarketingContent(request: AIContentRequest): Promise<AIGenerationResult> {
  if (JSON.stringify(request).length > MAX_REQUEST_CHARS) {
    throw new AIError('invalid_request', 'Request too large')
  }

  const provider = getAIProvider()
  const started = Date.now()
  try {
    const content = await provider.generateContent(request)
    log.info('[ai] ok', { provider: provider.id, model: provider.model, type: request.request.type, ms: Date.now() - started })
    return { content, provider: provider.id, model: provider.model }
  } catch (error) {
    const aiError = error instanceof AIError ? error : new AIError('unknown', 'Unexpected AI error', { cause: error })
    log.error('[ai] failed', {
      provider: provider.id,
      model: provider.model,
      type: request.request.type,
      code: aiError.code,
      reason: aiError.message,
      // Provider's short error text (no prompt, output or key) to tell overload from misconfiguration.
      detail: aiError.cause instanceof Error ? aiError.cause.message.slice(0, 300) : undefined,
      ms: Date.now() - started,
    })
    throw aiError
  }
}

/** Upper bound for an AI video parts request (up to 8 scenes of saved storyboard text). */
const MAX_PARTS_REQUEST_CHARS = 12_000

/**
 * The entry point for the reel's AI video parts (owner's request, 2026-12-05): same rules as above — the configured
 * provider, a size limit, exactly one call (no automatic retries), metadata-only logs.
 */
export async function writeVideoParts(request: VideoPartsRequest): Promise<VideoPartsResponse & { provider: string; model: string }> {
  if (!request.parts.length || JSON.stringify(request).length > MAX_PARTS_REQUEST_CHARS) {
    throw new AIError('invalid_request', 'Video parts request is empty or too large')
  }
  const provider = getAIProvider()
  const started = Date.now()
  try {
    const result = await provider.writeVideoParts(request)
    log.info('[ai] ok', { provider: provider.id, model: provider.model, type: 'VIDEO_PARTS', parts: result.parts.length, ms: Date.now() - started })
    return { ...result, provider: provider.id, model: provider.model }
  } catch (error) {
    const aiError = error instanceof AIError ? error : new AIError('unknown', 'Unexpected AI error', { cause: error })
    log.error('[ai] failed', {
      provider: provider.id,
      model: provider.model,
      type: 'VIDEO_PARTS',
      code: aiError.code,
      reason: aiError.message,
      detail: aiError.cause instanceof Error ? aiError.cause.message.slice(0, 300) : undefined,
      ms: Date.now() - started,
    })
    throw aiError
  }
}

/** Upper bound for a description request: the owner's words are at most 1000 characters. */
const MAX_DESCRIPTION_REQUEST_CHARS = 2_000

/**
 * "लिहायला मदत करा" (Phase 10, Stage C; master prompt 7B): tidies the owner's own shop description. Same rules:
 * the configured provider, a size limit, exactly one call (no automatic retries), metadata-only logs.
 * Callers meter it (one ai_text_generation credit) and run it only on the owner's explicit tap.
 */
export async function polishBusinessDescription(request: DescriptionRequest): Promise<DescriptionResponse & { provider: string; model: string }> {
  if (!request.text.trim() || JSON.stringify(request).length > MAX_DESCRIPTION_REQUEST_CHARS) {
    throw new AIError('invalid_request', 'Description request is empty or too large')
  }
  const provider = getAIProvider()
  const started = Date.now()
  try {
    const result = await provider.polishDescription(request)
    log.info('[ai] ok', { provider: provider.id, model: provider.model, type: 'DESCRIPTION', ms: Date.now() - started })
    return { ...result, provider: provider.id, model: provider.model }
  } catch (error) {
    const aiError = error instanceof AIError ? error : new AIError('unknown', 'Unexpected AI error', { cause: error })
    log.error('[ai] failed', {
      provider: provider.id,
      model: provider.model,
      type: 'DESCRIPTION',
      code: aiError.code,
      reason: aiError.message,
      detail: aiError.cause instanceof Error ? aiError.cause.message.slice(0, 300) : undefined,
      ms: Date.now() - started,
    })
    throw aiError
  }
}

const MAX_SETUP_QUESTION_REQUEST_CHARS = 6_000

/**
 * "मला समजलं नाही, विचारा" (Phase 10, Stage D; owner's request 2026-12-08): a short, simple answer about one setup step.
 * Only from setup screens, on an explicit tap, after the per-shop question limit (setup_question_begin). One call, no
 * automatic retries; logs only metadata (never the question or the answer).
 */
export async function answerSetupQuestion(
  request: SetupQuestionRequest,
): Promise<SetupQuestionResponse & { provider: string; model: string }> {
  if (!request.question.trim() || JSON.stringify(request).length > MAX_SETUP_QUESTION_REQUEST_CHARS) {
    throw new AIError('invalid_request', 'Setup question is empty or too large')
  }
  const provider = getAIProvider()
  const started = Date.now()
  try {
    const result = await provider.answerSetupQuestion(request)
    log.info('[ai] ok', { provider: provider.id, model: provider.model, type: 'SETUP_ANSWER', ms: Date.now() - started })
    return { ...result, provider: provider.id, model: provider.model }
  } catch (error) {
    const aiError = error instanceof AIError ? error : new AIError('unknown', 'Unexpected AI error', { cause: error })
    log.error('[ai] failed', {
      provider: provider.id,
      model: provider.model,
      type: 'SETUP_ANSWER',
      code: aiError.code,
      reason: aiError.message,
      detail: aiError.cause instanceof Error ? aiError.cause.message.slice(0, 300) : undefined,
      ms: Date.now() - started,
    })
    throw aiError
  }
}

const MAX_REVIEW_REPLY_REQUEST_CHARS = 4_000

/**
 * "Google review ला उत्तर" (competitor features stage 10, owner's choice 2026-12-13): a short, polite reply to one
 * customer review the owner pasted. Only from the review reply page, on an explicit tap, metered (one
 * ai_text_generation credit) by the caller. One call, no automatic retries; logs only metadata (never the review or
 * the reply). Nothing is stored.
 */
export async function writeReviewReply(request: ReviewReplyRequest): Promise<ReviewReplyResponse & { provider: string; model: string }> {
  if (!request.review.trim() || JSON.stringify(request).length > MAX_REVIEW_REPLY_REQUEST_CHARS) {
    throw new AIError('invalid_request', 'Review is empty or too large')
  }
  const provider = getAIProvider()
  const started = Date.now()
  try {
    const result = await provider.writeReviewReply(request)
    log.info('[ai] ok', { provider: provider.id, model: provider.model, type: 'REVIEW_REPLY', ms: Date.now() - started })
    return { ...result, provider: provider.id, model: provider.model }
  } catch (error) {
    const aiError = error instanceof AIError ? error : new AIError('unknown', 'Unexpected AI error', { cause: error })
    log.error('[ai] failed', {
      provider: provider.id,
      model: provider.model,
      type: 'REVIEW_REPLY',
      code: aiError.code,
      reason: aiError.message,
      detail: aiError.cause instanceof Error ? aiError.cause.message.slice(0, 300) : undefined,
      ms: Date.now() - started,
    })
    throw aiError
  }
}
