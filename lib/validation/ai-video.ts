import { z } from 'zod'

/** Browser input for the reel's AI video: only the reel (the prompt is built on the server from saved data). */
export const startAiClipSchema = z.strictObject({
  content_id: z.uuid(),
})
export const aiClipIdSchema = z.uuid()
