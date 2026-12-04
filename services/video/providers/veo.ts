import { GenerateVideosOperation, GoogleGenAI } from '@google/genai'
import { AI_CLIP, VEO_FALLBACK_MODEL, VEO_MODEL_PREFERENCE } from '@/lib/config/ai-video'
import { log } from '@/lib/observability/log'
import { VIDEO_MAX_BYTES } from '@/lib/config/media'
import { toAIError } from '@/services/ai/providers/gemini'
import { AIError } from '@/services/ai/types'
import type { ClipRequest, ClipStatus, VideoClipProvider } from '../types'

/**
 * Google Veo through the Gemini Developer API (@google/genai), with the same key as the text AI (GEMINI_API_KEY).
 * Everything Veo-specific stays here. One clip per tap, no automatic retries.
 */

/** Gemini Developer API (the same API and key as the text AI). */
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta'

let discovered: string | null = null

/** VIDEO_MODEL, or the Lite (then Fast) Veo model this key can use, found once per server instance. */
async function resolveModel(client: GoogleGenAI, configured: string | null): Promise<string> {
  if (configured) return configured
  if (discovered) return discovered
  const names: string[] = []
  try {
    const pager = await client.models.list({ config: { pageSize: 100 } })
    for await (const model of pager) {
      const name = (model.name ?? '').replace(/^models\//, '')
      const actions = model.supportedActions ?? []
      if (name.includes('veo') && (!actions.length || actions.includes('predictLongRunning'))) names.push(name)
    }
  } catch (error) {
    throw toAIError(error)
  }
  // Newest first, stable before preview, then the preferred tier (Lite, then Fast).
  names.sort((a, b) => Number(a.includes('preview')) - Number(b.includes('preview')) || b.localeCompare(a))
  for (const tier of VEO_MODEL_PREFERENCE) {
    const match = names.find((n) => n.includes(tier))
    if (match) return (discovered = match)
  }
  // Not listed for this key: try the Lite model anyway, so Google's own answer (e.g. "paid tier only") is logged.
  log.warn('[ai-video] no Veo Lite/Fast model listed', { found: names.join(', ').slice(0, 300) || 'none' })
  return VEO_FALLBACK_MODEL
}

export class VeoClipProvider implements VideoClipProvider {
  readonly id = 'veo'
  private readonly client: GoogleGenAI

  constructor(
    private readonly apiKey: string,
    private readonly configuredModel: string | null,
  ) {
    this.client = new GoogleGenAI({ apiKey })
  }

  /**
   * Starts a clip with the Gemini API's own `predictLongRunning` endpoint. The SDK's generateVideos() now runs only on
   * Vertex AI ("This method is only supported by the Gemini Enterprise Agent Platform"), so the start is a plain
   * request with the same key; checking the operation still goes through the SDK, which supports the Gemini API.
   */
  async start({ prompt, negativePrompt }: ClipRequest) {
    const model = await resolveModel(this.client, this.configuredModel)
    const body = {
      instances: [{ prompt }],
      parameters: {
        aspectRatio: AI_CLIP.aspectRatio,
        resolution: AI_CLIP.resolution,
        durationSeconds: AI_CLIP.seconds,
        ...(negativePrompt ? { negativePrompt } : {}),
      },
    }
    let res: Response
    try {
      res = await fetch(`${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:predictLongRunning`, {
        method: 'POST',
        // The key goes in a header, never in a URL that could be logged.
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      })
    } catch (error) {
      throw toAIError(error)
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      log.warn('[ai-video] Veo start refused', { status: res.status, model, detail: detail.slice(0, 300) })
      throw toAIError({ status: res.status })
    }
    const operation = (await res.json().catch(() => null)) as { name?: unknown } | null
    if (!operation || typeof operation.name !== 'string' || !operation.name) throw new AIError('invalid_response', 'Veo returned no operation')
    return { operation: operation.name, model }
  }

  async check(name: string): Promise<ClipStatus> {
    const pending = new GenerateVideosOperation()
    pending.name = name
    let operation: GenerateVideosOperation
    try {
      operation = await this.client.operations.getVideosOperation({ operation: pending, config: { httpOptions: { timeout: 20_000 } } })
    } catch (error) {
      throw toAIError(error)
    }
    if (!operation.done) return { done: false }
    if (operation.error) throw new AIError('unavailable', `Veo failed: ${JSON.stringify(operation.error).slice(0, 160)}`)
    const response = operation.response
    const video = response?.generatedVideos?.[0]?.video
    if (!video) {
      if (response?.raiMediaFilteredCount) throw new AIError('blocked', `Veo filtered the clip: ${(response.raiMediaFilteredReasons ?? []).join('; ').slice(0, 160)}`)
      throw new AIError('empty_response', 'Veo returned no video')
    }
    if (video.videoBytes) return { done: true, bytes: new Uint8Array(Buffer.from(video.videoBytes, 'base64')) }
    if (!video.uri) throw new AIError('empty_response', 'Veo returned no video link')

    // The file link needs the key (sent as a header, never in a URL that could be logged).
    const res = await fetch(video.uri, { headers: { 'x-goog-api-key': this.apiKey }, cache: 'no-store', signal: AbortSignal.timeout(60_000) }).catch((e) => {
      throw toAIError(e)
    })
    if (!res.ok) throw new AIError('unavailable', `Veo download failed (${res.status})`)
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (!bytes.length || bytes.length > VIDEO_MAX_BYTES) throw new AIError('invalid_response', 'Veo clip has an unexpected size')
    return { done: true, bytes }
  }
}
