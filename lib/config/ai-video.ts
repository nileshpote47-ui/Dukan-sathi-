/*
 * Premium AI video (owner's decision, 2026-12-03). Since the owner's request of 2026-12-05 a reel's AI video is made
 * in PARTS of about 8-10 seconds: AI first writes, from the saved storyboard, what each part shows (its own visual
 * direction, not the storyboard copied), then the owner makes the parts' videos one by one. Each part video is a
 * 9:16, 720p VISUAL as long as its part (3-10 s), made by Google Gemini Omni Flash through the Gemini API (Google shut
 * Veo down on the Gemini API on 2026-10-22); it plays behind that part's scenes without their own picture, muted,
 * and the reel maker adds the owner's text and voice on top.
 * How many videos a plan gets is plan data (plan_entitlements, feature 'ai_video'); the rest is here.
 */

/** VIDEO_PROVIDER = omni | mock (unset = omni when GEMINI_API_KEY is set). */
export const VIDEO_PROVIDERS = ['omni', 'mock'] as const
export type VideoProviderId = (typeof VIDEO_PROVIDERS)[number]

/** Gemini API video model (VIDEO_MODEL overrides it). Paid tier only: about $0.07 a second at 720p. */
export const DEFAULT_VIDEO_MODEL = 'gemini-omni-1.2-flash'

export const AI_CLIP = {
  /** A part's video is as long as the part, within what the model makes (whole seconds). */
  minSeconds: 3,
  maxSeconds: 10,
  /** Used only when a stored clip's own length cannot be read. */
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
 * How a reel is split into AI video parts: whole scenes, about 8-10 seconds a part (each part's video is made as long
 * as the part; a shorter video plays a little slower and a longer part holds its last frame). A reel has at most 8
 * scenes, so at most 8 parts. Text limits for what AI writes per part.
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
