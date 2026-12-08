import { z } from 'zod'
import { APP_MODES } from '@/lib/config/modes'

/** The Lite | Pro switch form: the mode, and the page to show afterwards (checked with safeNextPath). */
export const switchModeSchema = z.object({
  mode: z.enum(APP_MODES),
  next: z.string().max(300).optional(),
})
