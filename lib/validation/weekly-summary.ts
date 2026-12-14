import { z } from 'zod'

/*
 * The weekly summary switch in Settings (competitor features stage 18): on or off. The owner is never taken from
 * here; the profile row is the signed-in owner's own (row level security).
 */
export const weeklySummarySchema = z.object({ on: z.boolean() })

export type WeeklySummaryInput = z.infer<typeof weeklySummarySchema>
