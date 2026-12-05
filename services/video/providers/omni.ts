import { AI_CLIP } from '@/lib/config/ai-video'
import { VIDEO_MAX_BYTES } from '@/lib/config/media'
import { log } from '@/lib/observability/log'
import { toAIError } from '@/services/ai/providers/gemini'
import { AIError } from '@/services/ai/types'
import type { ClipRequest, ClipStatus, VideoClipProvider } from '../types'

/**
 * Google Gemini Omni Flash through the Gemini API's Interactions endpoint, with the same key as the text AI
 * (GEMINI_API_KEY). Google shut Veo down on the Gemini API on 2026-10-22; Omni Flash is its replacement there.
 * Everything Omni-specific stays here. One clip per tap, no automatic retries: start() creates a background
 * interaction, check() reads it once.
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta'
/** Pins the Interactions API behaviour this code was written against. */
const API_REVISION = '2026-05-20'

/** The key goes in a header, never in a URL that could be logged. */
const headers = (apiKey: string) => ({ 'content-type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': API_REVISION })

interface InteractionError {
  code?: string
  message?: string
}
interface VideoContent {
  type?: string
  data?: string
  uri?: string
}
interface Interaction {
  id?: unknown
  status?: unknown
  errors?: InteractionError[]
  steps?: { type?: string; content?: (VideoContent & { text?: string })[] }[]
  output_video?: VideoContent
}

/** Google's refusal on a plan without the paid tier (or no quota) reads like this; the owner then sees "paused". */
const NO_PAID_TIER = /limit:\s*0(?!\d)|billing|paid tier|free tier|not available on (the )?free|FAILED_PRECONDITION/i
const SAFETY = /safety|blocked|prohibited|policy|responsible ai|\bRAI\b|filtered|sensitive/i

/** An HTTP refusal as an AIError, with Google's reason logged (model and message only, never the key). */
async function refused(res: Response, model: string, step: 'start' | 'check'): Promise<AIError> {
  const detail = (await res.text().catch(() => '')).slice(0, 400)
  log.warn(`[ai-video] Omni ${step} refused`, { status: res.status, model, detail: detail.slice(0, 300) })
  if ((res.status === 429 || res.status === 400 || res.status === 403) && NO_PAID_TIER.test(detail)) {
    return new AIError('quota_exceeded', 'The video model needs the Gemini API paid tier for this key', { cause: new Error(detail) })
  }
  if (res.status === 400 && SAFETY.test(detail)) return new AIError('blocked', 'The video model refused the prompt', { cause: new Error(detail) })
  return toAIError(Object.assign(new Error(detail), { status: res.status }))
}

/** A failed interaction's errors as an AIError. */
function failedInteraction(errors: InteractionError[] | undefined): AIError {
  const text = (errors ?? []).map((e) => `${e.code ?? ''} ${e.message ?? ''}`).join('; ').slice(0, 300)
  if (SAFETY.test(text)) return new AIError('blocked', `Omni refused the clip: ${text.slice(0, 160)}`)
  // A finished interaction will not change: a busy-quota failure ends this clip ('unavailable', try again later).
  if (/RESOURCE_EXHAUSTED|quota|rate.?limit|too many/i.test(text)) {
    return new AIError(NO_PAID_TIER.test(text) ? 'quota_exceeded' : 'unavailable', `Omni quota: ${text.slice(0, 160)}`)
  }
  return new AIError('unavailable', `Omni failed: ${text.slice(0, 160) || 'no reason given'}`)
}

/** The generated video in a finished interaction (REST: steps[].content[] of type "video"). */
function findVideo(interaction: Interaction): VideoContent | null {
  if (interaction.output_video?.data || interaction.output_video?.uri) return interaction.output_video
  for (const step of interaction.steps ?? []) {
    for (const part of step.content ?? []) if (part.type === 'video' && (part.data || part.uri)) return part
  }
  return null
}

export class OmniClipProvider implements VideoClipProvider {
  readonly id = 'omni'

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async start({ prompt, seconds }: ClipRequest) {
    const duration = Math.min(AI_CLIP.maxSeconds, Math.max(AI_CLIP.minSeconds, Math.round(seconds)))
    const body = {
      model: this.model,
      input: prompt,
      response_format: { type: 'video', aspect_ratio: AI_CLIP.aspectRatio, resolution: AI_CLIP.resolution, duration: `${duration}s` },
      // Runs on Google's side; the page asks for the result every few seconds (check()).
      background: true,
    }
    let res: Response
    try {
      res = await fetch(`${GEMINI_API_BASE}/interactions`, {
        method: 'POST',
        headers: headers(this.apiKey),
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      })
    } catch (error) {
      throw toAIError(error)
    }
    if (!res.ok) throw await refused(res, this.model, 'start')
    const interaction = (await res.json().catch(() => null)) as Interaction | null
    if (!interaction || typeof interaction.id !== 'string' || !interaction.id) throw new AIError('invalid_response', 'Omni returned no interaction')
    if (interaction.status === 'failed' || interaction.status === 'cancelled') throw failedInteraction(interaction.errors)
    return { operation: interaction.id, model: this.model }
  }

  async check(id: string): Promise<ClipStatus> {
    let res: Response
    try {
      // A finished interaction carries the video inline (base64), so allow time for a few MB.
      res = await fetch(`${GEMINI_API_BASE}/interactions/${encodeURIComponent(id)}`, {
        headers: headers(this.apiKey),
        cache: 'no-store',
        signal: AbortSignal.timeout(60_000),
      })
    } catch (error) {
      throw toAIError(error)
    }
    if (!res.ok) throw await refused(res, this.model, 'check')
    const interaction = (await res.json().catch(() => null)) as Interaction | null
    if (!interaction) throw new AIError('invalid_response', 'Omni returned an unreadable interaction')
    if (interaction.status === 'in_progress') return { done: false }
    if (interaction.status === 'failed' || interaction.status === 'cancelled') throw failedInteraction(interaction.errors)

    const video = findVideo(interaction)
    if (!video) {
      // Finished without a video: Google says why in its own text (logged, never shown to the owner).
      const said = (interaction.steps ?? []).flatMap((s) => s.content ?? []).map((c) => c.text ?? '').join(' ').trim()
      log.warn('[ai-video] Omni returned no video', { status: String(interaction.status), said: said.slice(0, 200) })
      throw SAFETY.test(said) ? new AIError('blocked', 'Omni refused the clip') : new AIError('empty_response', 'Omni returned no video')
    }

    let bytes: Uint8Array
    if (video.data) {
      bytes = new Uint8Array(Buffer.from(video.data, 'base64'))
    } else {
      const file = await fetch(video.uri!, { headers: { 'x-goog-api-key': this.apiKey }, cache: 'no-store', signal: AbortSignal.timeout(60_000) }).catch(
        (e) => {
          throw toAIError(e)
        },
      )
      // The file may still be processing on Google's side: ask again on the next check.
      if (!file.ok) return { done: false }
      bytes = new Uint8Array(await file.arrayBuffer())
    }
    if (!bytes.length || bytes.length > VIDEO_MAX_BYTES) throw new AIError('invalid_response', 'Omni clip has an unexpected size')
    return { done: true, bytes }
  }
}
