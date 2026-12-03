/*
 * AI video clip boundary. The app depends only on these types; Veo / test providers live in services/video/providers.
 * A clip is made asynchronously: start() returns an operation name, check() is called until the clip is ready.
 * Errors are AIError (services/ai/types.ts), so the same friendly messages apply.
 */
export interface ClipRequest {
  /** Built only by buildClipPrompt() (services/video/prompts.ts). */
  prompt: string
  /** CLIP_NEGATIVE_PROMPT (services/video/prompts.ts). */
  negativePrompt: string
}

export type ClipStatus = { done: false } | { done: true; bytes: Uint8Array }

export interface VideoClipProvider {
  readonly id: string
  /** Starts one clip (one call, no automatic retries). Returns the provider's operation name and the model used. */
  start(request: ClipRequest): Promise<{ operation: string; model: string }>
  /** One status check; when done, the MP4 bytes. Throws AIError when the clip failed or was blocked. */
  check(operation: string): Promise<ClipStatus>
}
