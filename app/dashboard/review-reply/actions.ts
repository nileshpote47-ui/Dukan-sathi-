'use server'

import { getBusiness } from '@/lib/auth/dal'
import { AI_ERROR_MESSAGES } from '@/lib/ai/error-messages'
import { withUsage } from '@/lib/billing/usage'
import { log } from '@/lib/observability/log'
import { formatLocation } from '@/lib/utils/business'
import { reviewReplySchema } from '@/lib/validation/review-reply'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import { writeReviewReply } from '@/services/ai/service'
import { AIError } from '@/services/ai/types'

/*
 * "उत्तर लिहा" on the review reply page (competitor features stage 10, owner's choice 2026-12-13; Lite and Pro).
 * The session and the shop are checked again here; only the pasted review, the optional stars and name, and the shop's
 * own saved details go to the AI. One AI writing credit (reserved, then kept on success or given back on failure), no
 * automatic retries. The review and the reply are never stored or logged: the reply goes back to the owner's screen,
 * and the owner posts it on Google themselves.
 */
export async function writeReviewReplyAction(input: unknown): Promise<ActionResult<{ reply: string }>> {
  const parsed = reviewReplySchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return { ok: false, error: 'errors.saveFailed' }
  const phone = business.phone?.trim() || business.whatsapp_number?.trim() || undefined

  // withUsage also applies the burst limit for AI writing before it reserves the credit.
  return withUsage('ai_text_generation', { type: 'review_reply', id: business.id }, async () => {
    try {
      const result = await writeReviewReply({
        shop: { name: business.business_name, category: business.business_category, location: formatLocation(business) || undefined, phone },
        review: parsed.data.review,
        stars: parsed.data.stars ?? undefined,
        customerName: parsed.data.customerName || undefined,
        language: parsed.data.language,
      })
      return { ok: true, data: { reply: result.reply } }
    } catch (error) {
      const code = error instanceof AIError ? error.code : 'unknown'
      log.error('[review-reply] failed', code)
      return { ok: false, error: AI_ERROR_MESSAGES[code] }
    }
  })
}
