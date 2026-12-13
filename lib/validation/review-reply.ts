import { z } from 'zod'
import { LANGUAGE_CODES } from '@/lib/config/languages'
import { REVIEW_NAME_MAX, REVIEW_TEXT_MAX } from '@/lib/config/review-reply'
import { msg } from './fields'

/** "उत्तर लिहा": the review as pasted, the optional stars and name, and the reply's language. */
export const reviewReplySchema = z.object({
  review: z
    .string()
    .transform((value) => value.replace(/\r/g, '').trim())
    .pipe(z.string().min(3, msg('reviewReply.error.short')).max(REVIEW_TEXT_MAX, msg('reviewReply.error.long'))),
  stars: z.union([z.null(), z.number().int().min(1).max(5)]).optional(),
  customerName: z
    .string()
    .transform((value) => value.replace(/\s+/g, ' ').trim())
    .pipe(z.string().max(REVIEW_NAME_MAX, msg('errors.validation')))
    .optional(),
  language: z.enum(LANGUAGE_CODES),
})

export type ReviewReplyInput = z.infer<typeof reviewReplySchema>
