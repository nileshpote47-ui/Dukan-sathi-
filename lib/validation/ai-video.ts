import { z } from 'zod'
import { AI_VIDEO_PARTS } from '@/lib/config/ai-video'

/** Browser input to write the reel's AI video parts: only the reel (everything else comes from saved data). */
export const writeAiVideoPartsSchema = z.strictObject({
  content_id: z.uuid(),
})

/** Browser input to make one part's video: the reel and the part (its direction is read from the saved parts). */
export const startAiClipSchema = z.strictObject({
  content_id: z.uuid(),
  part_id: z.uuid(),
})
export const aiClipIdSchema = z.uuid()

/** One AI video part as stored on content_items.ai_video_plan. */
export const aiVideoPartSchema = z.object({
  id: z.uuid(),
  /** The part's scenes, in order (storyboard scene ids). */
  scene_ids: z.array(z.uuid()).min(1).max(AI_VIDEO_PARTS.maxParts),
  /** Planned seconds from the start of the reel. */
  start: z.number().min(0).max(120),
  end: z.number().min(0).max(120),
  /** For the owner, in the reel's language. */
  summary: z.string().trim().min(1).max(AI_VIDEO_PARTS.summaryMax + 1),
  /** For the video maker, in English (visuals only). */
  prompt: z.string().trim().min(1).max(AI_VIDEO_PARTS.promptMax + 1),
})

/** The reel's AI video parts (content_items.ai_video_plan), written only by lib/services/ai-video.ts. */
export const aiVideoPlanSchema = z.object({
  version: z.literal(1),
  /** storyboardKey() of the saved storyboard the parts were written from. */
  key: z.string().min(1).max(64),
  written_at: z.iso.datetime(),
  look: z.string().max(AI_VIDEO_PARTS.lookMax + 1),
  parts: z.array(aiVideoPartSchema).min(1).max(AI_VIDEO_PARTS.maxParts),
})
export type AiVideoPlan = z.infer<typeof aiVideoPlanSchema>
export type AiVideoPart = z.infer<typeof aiVideoPartSchema>
