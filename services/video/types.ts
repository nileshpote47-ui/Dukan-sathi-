/*
 * AI video clip boundary. The app depends only on these types; the Gemini Omni / test providers live in
 * services/video/providers.
 * A clip is made asynchronously: start() returns an operation name, check() is called until the clip is ready.
 * Errors are AIError (services/ai/types.ts), so the same friendly messages apply.
 */
export interface ClipRequest {
  /** Built only by buildPartClipPrompt() (services/video/prompts.ts); what to avoid is written into it. */
  prompt: string
  /** Whole seconds, AI_CLIP.minSeconds-maxSeconds (partClipSeconds()). */
  seconds: number
}

export type ClipStatus = { done: false } | { done: true; bytes: Uint8Array }

export interface VideoClipProvider {
  readonly id: string
  /** Starts one clip (one call, no automatic retries). Returns the provider's operation name and the model used. */
  start(request: ClipRequest): Promise<{ operation: string; model: string }>
  /** One status check; when done, the MP4 bytes. Throws AIError when the clip failed or was blocked. */
  check(operation: string): Promise<ClipStatus>
}
