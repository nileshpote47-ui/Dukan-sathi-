/*
 * Premium AI video (owner's decision, 2026-12-03; one per reel since the owner's request the same day). A clip is an
 * 8-second, 9:16, 720p VISUAL made by Google Veo (the Lite model) from the saved storyboard's scenes; it plays behind
 * every scene without its own picture, and the reel maker adds the owner's text and voice on top.
 * How many a plan gets is plan data (plan_entitlements, feature 'ai_video'); the rest is here.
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
/** metadata.scope of a clip made for the whole reel (older clips were made for one scene and have a scene_id). */
export const AI_CLIP_SCOPE_REEL = 'reel'
/** At most this many scene directions go into one clip's prompt (8 seconds ≈ 2 seconds a shot). */
export const AI_CLIP_MAX_SHOTS = 4
/** Clips live in the reel's own videos folder: <owner_id>/videos/<content_id>/clips/<uuid>.mp4 */
export const AI_CLIP_FOLDER = 'clips'
