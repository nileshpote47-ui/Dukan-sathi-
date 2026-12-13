import { z } from 'zod'
import { isDailyPostHour } from '@/lib/config/daily-post'
import { msg } from './fields'

/*
 * The daily post reminder time in Settings (competitor features stage 9): one of DAILY_POST_HOURS, or null for off.
 * The owner is never taken from here; the profile row is the signed-in owner's own (row level security).
 */
export const dailyPostSchema = z.object({
  hour: z.union([z.null(), z.number().int().refine(isDailyPostHour, msg('errors.validation'))]),
})

export type DailyPostInput = z.infer<typeof dailyPostSchema>
