import { z } from 'zod'

/** Browser input for saving a rendered reel video: only the item and the path the server handed out. */
export const saveReelVideoSchema = z.strictObject({
  content_id: z.uuid(),
  path: z.string().min(10).max(300),
})
