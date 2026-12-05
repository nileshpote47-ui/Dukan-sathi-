/*
 * Premium AI video (owner's decision, 2026-12-03). Since the owner's request of 2026-12-05 a reel's AI video is made
 * in PARTS of about 8-10 seconds: AI first writes, from the saved storyboard, what each part shows (its own visual
 * direction, not the storyboard copied), then the owner makes the parts' videos one by one. Each part video is an
 * 8-second, 9:16, 720p VISUAL made by Google Veo (the Lite model); it plays behind that part's scenes without their
 * own picture, and the reel maker adds the owner's text and voice on top.
 * How many videos a plan gets is plan data (plan_entitlements, feature 'ai_video'); the rest is here.
 */

/** VIDEO_PROVIDER = veo | mock (unset = veo when GEMINI_API_KEY is set). */
export const VIDEO_PROVIDERS = ['veo', 'mock'] as const
export type VideoProviderId = (typeof VIDEO_PROVIDERS)[number]

/**
 * Veo model: VIDEO_MODEL when set; otherwise the app asks the Gemini API for its video models and picks the Lite
 * model (Google renames preview models, so the id is discovered rather than hard-coded).
 */
export const VEO_MODEL_PREFERENCE = ['lite', 'fast'] as const
/** Tried when the model list shows no Lite/Fast model (Google then says why, e.g. a key without the paid tier). */
export const VEO_FALLBACK_MODEL = 'veo-3.1-lite-generate-preview'

export const AI_CLIP = {
  seconds: 8,
  aspectRatio: '9:16',
  resolution: '720p',
  /** A clip still "GENERATING" after this long is treated as failed and its credit is released. */
  staleMs: 10 * 60 * 1000,
  /** How often the page asks for the result. */
  pollMs: 8000,
} as const

/** metadata.kind on media_assets for AI clips (reel videos are 'reel_video'). */
export const AI_CLIP_KIND = 'ai_clip'
/** metadata.scope of a part video (older clips were made for one scene and have a scene_id). */
export const AI_CLIP_SCOPE_PART = 'part'

/**
 * How a reel is split into AI video parts: whole scenes, about 8-10 seconds a part (a video is 8 seconds; a part
 * up to 10 s plays it a little slower, a longer part holds its last frame). A reel has at most 8 scenes, so at
 * most 8 parts. Text limits for what AI writes per part.
 */
export const AI_VIDEO_PARTS = {
  maxSeconds: 10,
  maxParts: 8,
  /** A part video is never played slower than this (a longer part holds the last frame). */
  minRate: 0.75,
  lookMax: 300,
  summaryMax: 160,
  promptMax: 700,
} as const

/** Clips live in the reel's own videos folder: <owner_id>/videos/<content_id>/clips/<uuid>.mp4 */
export const AI_CLIP_FOLDER = 'clips'
