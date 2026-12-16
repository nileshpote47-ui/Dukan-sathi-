import { z } from 'zod'
import { LOCAL_EVENT_NAME_MAX, LOCAL_EVENT_NAME_MIN } from '@/lib/config/local-events'
import { cleanEventName, eventRangeProblem } from '@/lib/customers/local-events'
import { istDateKey } from '@/lib/utils/datetime'
import { msg } from './messages'

/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32). Checked again on the server and mirrored by the database checks
 * (one line of 2–40 letters; at most 15 days; not over; at most 366 days ahead, India time).
 */

/** The owner's own words, tidied to one line exactly as they are saved. */
const name = z
  .string(msg('validation.required'))
  .transform(cleanEventName)
  .pipe(
    z
      .string()
      .min(1, msg('validation.required'))
      .min(LOCAL_EVENT_NAME_MIN, msg('validation.tooShort', { min: LOCAL_EVENT_NAME_MIN }))
      .max(LOCAL_EVENT_NAME_MAX, msg('validation.tooLong', { max: LOCAL_EVENT_NAME_MAX })),
  )

const day = z.string(msg('jatra.add.dayInvalid')).trim()

/** A local fair or festival: its name, its first day and its last day (empty = a one-day event). */
export const localEventAddSchema = z
  .object({
    name,
    startsOn: day.min(1, msg('jatra.add.dayInvalid')),
    endsOn: day.optional(),
  })
  .transform(({ name, startsOn, endsOn }) => ({ name, startsOn, endsOn: endsOn || startsOn }))
  .superRefine((event, ctx) => {
    const problem = eventRangeProblem(event.startsOn, event.endsOn, istDateKey(new Date()))
    if (problem) ctx.addIssue({ code: 'custom', path: [problem.field], message: msg(problem.key) })
  })
export type LocalEventAddInput = z.infer<typeof localEventAddSchema>

export const localEventIdSchema = z.object({ id: z.uuid() })
