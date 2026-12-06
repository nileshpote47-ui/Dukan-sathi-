import { z } from 'zod'
import { msg } from './fields'

/* Weekly posting slots (India time). The server re-validates; ownership comes from the session. */

export const postingSlotSchema = z.object({
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: z.coerce.number().int().min(1, msg('slots.error.day')).max(7, msg('slots.error.day')),
  /** "HH:MM", 24-hour India time. */
  time: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, msg('slots.error.time')),
})
export type PostingSlotInput = z.infer<typeof postingSlotSchema>

export const slotIdSchema = z.object({ id: z.uuid() })
