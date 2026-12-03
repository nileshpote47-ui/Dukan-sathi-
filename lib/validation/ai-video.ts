import { z } from 'zod'

/** Browser input for an AI clip: only the reel and the scene (the prompt is built on the server from saved data). */
export const startAiClipSchema = z.strictObject({
  content_id: z.uuid(),
  scene_id: z.uuid(),
})
export const aiClipIdSchema = z.uuid()
